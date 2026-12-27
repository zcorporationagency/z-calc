'use strict';
const cfg = require('../../config');
const { ZError } = require('../../utils/guard');
const absBig = (n) => n < 0n ? -n : n;
function gcd(a, b) { a = absBig(BigInt(a)); b = absBig(BigInt(b)); while (b) [a,b] = [b,a%b]; return assertBigIntSize(a); }
function lcm(a,b) { a=BigInt(a); b=BigInt(b); return a===0n||b===0n?0n:assertBigIntSize(absBig((a/gcd(a,b))*b)); }
class Decimal {
  constructor(coefficient, scale = 0) { this.c = BigInt(coefficient); this.s = Number(scale); if(!Number.isSafeInteger(this.s)||this.s<0||this.s>cfg.get().limits.decimalDigits)throw new ZError('Skala desimal melewati batas konfigurasi'); this.assertSize(); this.normalize(); }
  assertSize() { if (absBig(this.c).toString().length > cfg.get().limits.decimalDigits) throw new ZError('Digit hasil desimal melewati batas konfigurasi'); }
  normalize() { while (this.s > 0 && this.c % 10n === 0n) { this.c /= 10n; this.s--; } this.assertSize(); return this; }
  static from(v) {
    if (v instanceof Decimal) return new Decimal(v.c, v.s);
    if (typeof v === 'bigint') return new Decimal(v, 0);
    if (typeof v === 'number' && Number.isInteger(v) && !Number.isSafeInteger(v)) throw new ZError('Integer Number di luar rentang aman; gunakan BigInt atau string desimal agar digit tidak hilang');
    // Number non-bulat membawa derau biner (0.1*3 → 0.30000000000000004; 33.3/100 → 0.33299999999999996).
    // 15 digit signifikan adalah batas yang dijamin round-trip untuk double, jadi derau 16-17 digit dibuang.
    if (typeof v === 'number' && Number.isFinite(v) && !Number.isInteger(v)) v = Number(v.toPrecision(15));
    const str = String(v).toLowerCase(); if(str.length>cfg.get().limits.decimalDigits)throw new ZError('Digit desimal melewati batas konfigurasi'); const m = str.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/);
    if (!m || (!m[2] && !m[3])) throw new TypeError(`Desimal tidak valid: ${v}`);
    const frac = m[3] || '', exp = Number(m[4] || 0); if(!Number.isSafeInteger(exp)||Math.abs(exp)>cfg.get().limits.decimalExponent)throw new ZError('Eksponen desimal melewati batas konfigurasi'); let digits = (m[2] || '0') + frac; let scale = frac.length - exp;
    let c = BigInt((m[1] === '-' ? '-' : '') + (digits || '0'));
    if (scale < 0) { c *= 10n ** BigInt(-scale); scale = 0; }
    return new Decimal(c, scale);
  }
  align(b) { b=Decimal.from(b); const s=Math.max(this.s,b.s); return [this.c*10n**BigInt(s-this.s),b.c*10n**BigInt(s-b.s),s]; }
  add(b) { const [a,x,s]=this.align(b); return new Decimal(a+x,s); }
  sub(b) { const [a,x,s]=this.align(b); return new Decimal(a-x,s); }
  mul(b) { b=Decimal.from(b); return new Decimal(this.c*b.c,this.s+b.s); }
  div(b, places) { b=Decimal.from(b); if (b.c===0n) throw new ZError('Pembagian dengan nol'); if (places === undefined) { const base = cfg.get().precision.decimalPlaces; const magnitude = (absBig(this.c).toString().length - this.s) - (absBig(b.c).toString().length - b.s); places = Math.min(cfg.get().limits.decimalDigits, Math.max(base, base - magnitude)); } if(!Number.isInteger(places)||places<0||places>cfg.get().limits.decimalDigits)throw new ZError('Presisi pembagian desimal di luar batas konfigurasi'); const scale=places; const n=this.c*10n**BigInt(scale+b.s); const d=b.c*10n**BigInt(this.s); let q=n/d; const rem=n%d; if(absBig(rem)*2n>=absBig(d))q+=((n<0n)!==(d<0n))?-1n:1n; return new Decimal(q,scale); }
  compare(b) { const [a,x]=this.align(b); return a<x?-1:a>x?1:0; }
  toString() { const neg=this.c<0n, raw=absBig(this.c).toString().padStart(this.s+1,'0'); const s=this.s?raw.slice(0,-this.s)+'.'+raw.slice(-this.s):raw; return (neg?'-':'')+s; }
  toNumber() { return Number(this.toString()); }
  toJSON() { return { $type: 'Decimal', value: this.toString() }; }
}
function factorial(n) { if(typeof n==='number'&&(!Number.isSafeInteger(n)||!Number.isFinite(n)))throw new ZError('Faktorial hanya menerima integer aman'); try{n=BigInt(n);}catch{throw new ZError('Faktorial hanya menerima integer');} if (n<0n) throw new ZError('Faktorial tidak terdefinisi untuk bilangan negatif'); if(n>BigInt(cfg.get().limits.bigIntFactorial||10000)) throw new ZError(`Faktorial BigInt dibatasi sampai ${cfg.get().limits.bigIntFactorial||10000}!`); let r=1n; for(let i=2n;i<=n;i++) r*=i; return r; }
function isInteger(v) { return Number.isSafeInteger(v); }
function assertFinite(v, label='hasil') { if (!Number.isFinite(v)) throw new ZError(`${label} tidak finite`); return v; }
function sqrt(v, tolerance = cfg.get().precision.tolerance) { if(typeof v!=='number'||!Number.isFinite(v))throw new ZError('Akar kuadrat memerlukan bilangan real finite'); if(v<0) throw new ZError('Akar kuadrat real tidak terdefinisi untuk bilangan negatif'); if(v===0)return 0; if(!(tolerance>0)||!Number.isFinite(tolerance))throw new ZError('Toleransi akar kuadrat harus positif dan finite'); let x=v>1?v:1; for(let i=0;i<cfg.get().precision.maxIterations;i++){const nx=(x+v/x)/2;if(Math.abs(nx-x)<=tolerance*Math.abs(nx))return nx;x=nx;} throw new ZError('Konvergensi akar kuadrat tidak tercapai'); }
function nthRoot(v,n) {
  if(typeof v!=='number'||!Number.isFinite(v))throw new ZError('Akar pangkat memerlukan bilangan real finite');
  if(!Number.isSafeInteger(n)||n===0) throw new ZError('Indeks akar harus integer aman dan bukan nol');
  if(v<0&&Math.abs(n)%2===0) throw new ZError('Akar genap bilangan negatif bukan real');
  const result=v<0?-Math.pow(-v,1/n):Math.pow(v,1/n);
  if(!Number.isFinite(result))throw new ZError('Akar pangkat menghasilkan overflow');
  if(result===0&&v!==0)throw new ZError('Akar pangkat mengalami underflow');
  return result;
}
function pow(a,b) {
  if(typeof a!=='number'||typeof b!=='number'||!Number.isFinite(a)||!Number.isFinite(b)) throw new ZError('Pangkat membutuhkan basis dan eksponen real finite');
  const r=Math.pow(a,b);
  if(Number.isNaN(r)) throw new ZError('Pangkat menghasilkan bilangan non-real');
  if(!Number.isFinite(r)) throw new ZError('Pangkat berada di luar rentang numerik yang didukung');
  if(r===0&&a!==0&&b>0)throw new ZError('Pangkat mengalami underflow di luar rentang Number');
  return r;
}
function bigintPow(base, exponent) {
  base = BigInt(base); exponent = BigInt(exponent);
  if (exponent < 0n) throw new ZError('Pangkat BigInt harus non-negatif');
  const limit = BigInt(cfg.get().limits.decimalDigits);
  if (exponent > limit) throw new ZError('Eksponen BigInt melewati batas konfigurasi');
  if (base === 0n || base === 1n || base === -1n || exponent === 0n) return base ** exponent;
  const digits = absBig(base).toString().length;
  if (BigInt(Math.max(0, digits - 1)) * exponent + 1n > BigInt(cfg.get().limits.bigIntDigits)) throw new ZError('Hasil pangkat BigInt melewati batas digit konfigurasi');
  const result = base ** exponent;
  if (absBig(result).toString().length > cfg.get().limits.bigIntDigits) throw new ZError('Hasil pangkat BigInt melewati batas digit konfigurasi');
  return result;
}
function assertBigIntSize(value) { value = BigInt(value); if (absBig(value).toString().length > cfg.get().limits.bigIntDigits) throw new ZError('Hasil BigInt melewati batas digit konfigurasi'); return value; }
function toBigIntExact(value) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  throw new ZError('Operasi BigInt hanya menerima BigInt atau integer Number yang aman');
}
function log(x,base=Math.E) {
  if(!Number.isFinite(x)||!Number.isFinite(base)||x<=0||base<=0||base===1) throw new ZError('Log memerlukan x>0, basis>0 dan basis≠1 dengan nilai finite');
  const stableLog = value => Math.abs(value - 1) < 0.5 ? Math.log1p(value - 1) : Math.log(value);
  return assertFinite(stableLog(x) / stableLog(base), 'Logaritma');
}
function floorDiv(n, d) { const q=n/d, r=n%d; return r!==0n&&((n<0n)!==(d<0n))?q-1n:q; }
function roundDecimal(value, places = 0) {
  if (!Number.isInteger(places) || Math.abs(places) > 1000) throw new ZError('Jumlah digit pembulatan harus integer antara -1000 dan 1000');
  const d = Decimal.from(value);
  const numerator = d.c * 10n ** BigInt(Math.max(places, 0));
  const denominator = 10n ** BigInt(d.s + Math.max(-places, 0));
  const rounded = floorDiv(2n * numerator + denominator, 2n * denominator);
  return places >= 0 ? new Decimal(rounded, places) : new Decimal(rounded * 10n ** BigInt(-places), 0);
}
module.exports = { Decimal, gcd, lcm, factorial, isInteger, assertFinite, sqrt, nthRoot, pow, bigintPow, toBigIntExact, assertBigIntSize, log, roundDecimal };
