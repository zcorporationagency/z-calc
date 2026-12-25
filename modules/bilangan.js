'use strict';
/** Teori bilangan & basis: sisa pembagian, biner/oktal/heksadesimal, bilangan prima, faktor prima, fibonacci, faktorial. */
const { ZError } = require('../utils/guard');
const N = require('../core/engines/numeric');
const Big = require('./lib/bigint-combinatorics');
const fmt = require('../utils/format');

const BASES = { desimal: 10, biner: 2, oktal: 8, heksadesimal: 16, hex: 16 };
const BASE_NAMES = '(desimal|biner|oktal|heksadesimal|hex)';
const DIGITS = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i };
const sup = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const show = (v) => fmt.num(v, { digits: 15, thousands: true });

const RE = {
  sisa: /\bsisa\s+(?:pembagian\s+)?(-?\d+)\s+(?:oleh|dibagi(?:\s+oleh)?|:|\/)\s*(-?\d+)/i,
  baseLong: new RegExp(`\\b${BASE_NAMES}\\s+([+-]?[0-9a-f]+)\\s+(?:ke|menjadi|dalam)\\s+(?:bilangan\\s+)?${BASE_NAMES}\\b`, 'i'),
  baseShort: new RegExp(`^(?:ubah\\s+|konversi(?:kan)?\\s+)?([+-]?\\d+)\\s+(?:ke|menjadi|dalam)\\s+(?:bilangan\\s+)?(biner|oktal|heksadesimal|hex)$`, 'i'),
  baseCmd: /^(biner|oktal|heksadesimal|hex)\s+([+-]?\d+)$/i,
  prima: /^(?:apakah\s+)?(\d+)\s+(?:adalah\s+)?(?:bilangan\s+)?prima$|^(?:cek\s+)?(?:bilangan\s+)?prima\s+(\d+)$/i,
  faktorPrima: /\bfaktor(?:isasi)?\s+prima\s+(?:dari\s+)?(\d+)/i,
  fib: /^(?:bilangan\s+)?fibonacci\s+(?:ke-?\s*)?(\d+)$|^fib\s+(\d+)$/i,
  fakt: /^faktorial\s+(\d+)$/i,
  faktor: /^faktor\s+(\d+)$/i,
  multiDiscrete: /^(fpb|kpk)\s+([\d,\s]+(?:dan\s+[\d,\s]+)?)$/i,
};

function toBase(value, base) { return value.toString(base).toUpperCase(); }

function divisionSteps(v, base) {
  if (v === 0n) return ['0 → 0'];
  const negative = v < 0n;
  const steps = []; let x = negative ? -v : v;
  while (x > 0n && steps.length < 14) { const r = x % BigInt(base); steps.push(`${x} ÷ ${base} = ${x / BigInt(base)} sisa ${r.toString(base).toUpperCase()}`); x /= BigInt(base); }
  if (x > 0n) steps.push('…');
  else steps.push('Baca sisa dari bawah ke atas');
  if (negative) steps.push('Pertahankan tanda negatif pada hasil konversi');
  return steps;
}

function isPrime(n) {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) if (n % i === 0 || n % (i + 2) === 0) return false;
  return true;
}

function multiDiscreteMatch(text) {
  const match = RE.multiDiscrete.exec(String(text).trim());
  if (!match) return null;
  // A comma immediately followed by a digit is ambiguous with Indonesian
  // decimal notation (e.g. `1,5`), so require a space after list commas.
  if (/\d,\d/.test(match[2])) return null;
  const count = (match[2].match(/\d+/g) || []).length;
  // Keep the legacy two-number syntax (e.g. `fpb 12 18`) on its original
  // output contract; use this extension for 3+ values or explicit separators.
  return count >= 3 || /,\s+|\bdan\b/i.test(match[2]) ? match : null;
}
const test = (t) => RE.sisa.test(t) || RE.baseLong.test(t) || RE.baseShort.test(t) || RE.baseCmd.test(t) || RE.prima.test(t) || RE.faktorPrima.test(t) || RE.fib.test(t) || RE.fakt.test(t) || RE.faktor.test(t) || Boolean(multiDiscreteMatch(t));

module.exports = {
  name: 'bilangan',
  description: 'Sisa pembagian, FPB/KPK multi-bilangan, konversi basis, bilangan prima, faktor prima, fibonacci, faktorial',
  keywords: [],
  patterns: [{ re: { test }, w: 40 }],
  formulas: { sisa: 'a = b × q + r, 0 ≤ r < |b|', basis: 'bagi berulang dengan basis, baca sisa dari bawah' },
  note: 'Teori bilangan',
  solve(input) {
    let m;
    if ((m = multiDiscreteMatch(input))) {
      const operation = m[1].toLowerCase();
      const values = [...m[2].matchAll(/\d+/g)].map((item) => BigInt(item[0]));
      if (values.length < 2 || values.length > 20) throw new ZError(`${operation.toUpperCase()} membutuhkan 2–20 bilangan bulat positif`);
      if (values.some((value) => value <= 0n || value > BigInt(Number.MAX_SAFE_INTEGER))) throw new ZError('FPB/KPK hanya menerima integer positif yang aman');
      const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
      const result = values.reduce((a, b) => operation === 'fpb' ? gcd(a, b) : a / gcd(a, b) * b);
      N.assertBigIntSize(result);
      const fn = operation === 'fpb' ? 'gcd' : 'lcm';
      const args = values.map(String);
      return { formula: [operation === 'fpb' ? 'FPB = faktor persekutuan terbesar seluruh bilangan' : 'KPK = kelipatan persekutuan terkecil seluruh bilangan'], subst: `${operation.toUpperCase()}(${args.join(', ')})`, steps: [`Bilangan: ${args.join(', ')}`, `${operation.toUpperCase()} = ${result}`], result, label: operation.toUpperCase(), resultLines: [`${operation.toUpperCase()}(${args.join(', ')}) = ${result}`], verificationSpec: { kind: 'numeric-substitution', input: `${fn}(${args.join(',')})` } };
    }
    if ((m = RE.sisa.exec(input))) {
      const a = N.assertBigIntSize(BigInt(m[1])), b = N.assertBigIntSize(BigInt(m[2]));
      if (b === 0n) throw new ZError('Pembagi tidak boleh 0');
      const ab = b < 0n ? -b : b;
      const r = ((a % ab) + ab) % ab, q = (a - r) / b;
      return { formula: ['a = b × q + r'], subst: `${a} ÷ ${b}`, steps: [`${a} ÷ ${b} → hasil bagi ${q}`, `sisa = ${a} − ${b} × ${q} = ${r}`], result: Big.compact(r), label: 'sisa', verificationSpec: { kind: 'integer-remainder', context: { a: String(a), b: String(b) } } };
    }
    const conv = (m = RE.baseLong.exec(input)) ? { from: BASES[m[1].toLowerCase()], text: m[2], to: BASES[m[3].toLowerCase()] }
      : (m = RE.baseShort.exec(input)) ? { from: 10, text: m[1], to: BASES[m[2].toLowerCase()] }
        : (m = RE.baseCmd.exec(input)) ? { from: 10, text: m[2], to: BASES[m[1].toLowerCase()] } : null;
    if (conv) {
      const negative = conv.text.startsWith('-');
      const digits = conv.text.replace(/^[+-]/, '');
      if (!DIGITS[conv.from].test(digits)) throw new ZError(`"${conv.text}" bukan bilangan basis ${conv.from}`, conv.from === 2 ? 'Biner hanya memakai 0 dan 1' : undefined);
      const magnitude = conv.from === 10 ? BigInt(digits) : BigInt(`0${{ 2: 'b', 8: 'o', 16: 'x' }[conv.from]}${digits}`);
      const v = negative ? -magnitude : magnitude;
      const s = toBase(v, conv.to);
      const steps = conv.to === 10 ? [`${conv.text} (basis ${conv.from}) = ${v}`] : divisionSteps(v, conv.to);
      return { formula: ['Bagi berulang dengan basis tujuan, baca sisa dari bawah ke atas'], subst: `${conv.text} (basis ${conv.from}) → basis ${conv.to}`, steps, result: v, resultLines: [s], notes: [`${v} (desimal) = ${s} (basis ${conv.to})`], verificationSpec: { kind: 'integer-base', context: { sourceText: conv.text, from: conv.from, to: conv.to, output: s } } };
    }
    if ((m = RE.prima.exec(input))) {
      const v = Number(m[1] || m[2]);
      if (v > 1e12) throw new ZError('Angka terlalu besar untuk uji prima (maks 10¹²)');
      const p = isPrime(v);
      return { formula: ['Uji pembagi sampai √n'], subst: `${v}`, steps: [`√${v} ≈ ${show(Math.sqrt(v))}`, p ? `Tidak ada pembagi selain 1 dan ${v}` : v < 2 ? 'Prima harus ≥ 2' : 'Ada pembagi lain selain 1 dan dirinya'], result: p ? 1 : 0, resultLines: [`${v} ${p ? 'adalah' : 'bukan'} bilangan prima`], verificationSpec: { kind: 'integer-prime', context: { n: String(v) } } };
    }
    if ((m = RE.faktorPrima.exec(input))) {
      let v = Number(m[1]); const orig = v;
      if (v < 2) throw new ZError('Faktorisasi prima butuh bilangan ≥ 2');
      if (v > 1e12) throw new ZError('Angka terlalu besar (maks 10¹²)');
      const f = [];
      for (let d = 2; d * d <= v; d += d === 2 ? 1 : 2) { let c = 0; while (v % d === 0) { v /= d; c++; } if (c) f.push([d, c]); }
      if (v > 1) f.push([v, 1]);
      const text = f.map(([p, c]) => (c > 1 ? `${p}${sup(c)}` : String(p))).join(' × ');
      return { formula: ['Bagi dengan bilangan prima terkecil secara berulang'], subst: `${orig}`, steps: [`${orig} = ${f.map(([p, c]) => Array(c).fill(p).join(' × ')).join(' × ')}`], result: orig, resultLines: [`${orig} = ${text}`], verificationSpec: { kind: 'integer-factorization', context: { n: String(orig), factors: f.map(([prime, exponent]) => [String(prime), exponent]) } } };
    }
    if ((m = RE.fib.exec(input))) {
      const k = Number(m[1] || m[2]);
      if (k > 5000) throw new ZError('n terlalu besar (maks 5000)');
      let a = 0n, b = 1n; for (let i = 0; i < k; i++) [a, b] = [b, a + b];
      return { formula: ['F(0)=0, F(1)=1, F(n)=F(n−1)+F(n−2)'], subst: `F(${k})`, steps: [`F(${k}) = ${a}`], result: a, label: `F(${k})`, resultLines: [`F(${k}) = ${a}`], verificationSpec: { kind: 'integer-fibonacci', context: { n: String(k) } } };
    }
    if ((m = RE.fakt.exec(input))) {
      const k = Number(m[1]);
      if (k > 3000) throw new ZError('n terlalu besar (maks 3000)');
      let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i;
      return { formula: ['n! = 1 × 2 × … × n'], subst: `${k}!`, steps: [`${k}! = ${r}`], result: r, label: `${k}!`, resultLines: [`${k}! = ${r}`], verificationSpec: { kind: 'integer-factorial', context: { n: String(k) } } };
    }
    if ((m = RE.faktor.exec(input))) {
      const v = Number(m[1]);
      if (v < 1) throw new ZError('Faktor hanya untuk bilangan bulat ≥ 1');
      if (v > 1e12) throw new ZError('Angka terlalu besar (maks 10¹²)');
      const low = [], high = [];
      for (let d = 1; d * d <= v; d++) if (v % d === 0) { low.push(d); if (d * d !== v) high.unshift(v / d); }
      const list = [...low, ...high];
      return { formula: ['Semua bilangan yang membagi habis n'], subst: `${v}`, steps: [`Ada ${list.length} faktor`], result: list.length, resultLines: [list.join(', ')], verificationSpec: { kind: 'integer-divisors', context: { n: String(v), divisors: list.map(String) } } };
    }
    throw new ZError('Soal bilangan belum dikenali');
  },
};
