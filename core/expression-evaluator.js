'use strict';
const config = require('../config');
const N = require('./engines/numeric');
const M = require('./engines/matrix');
const modulo = require('../utils/modulo');
const AST = require('./ast');
const { ZError } = require('../utils/guard');
const { clean: tidy, trigZero } = require('./precision/ops');
const isDecimal = value => value instanceof N.Decimal;
const toNumber = value => isDecimal(value) ? value.toNumber() : Number(value);
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = -MAX_SAFE_BIGINT;
/** BigInt → Number bila aman, selain itu tetap BigInt (tidak pernah memotong presisi). */
const shrink = (value) => (value <= MAX_SAFE_BIGINT && value >= MIN_SAFE_BIGINT ? Number(value) : value);
const isSafeIntNumber = (value) => typeof value === 'number' && Number.isSafeInteger(value);
/** Nilai yang tidak boleh dipaksa ke Number: BigInt dan Decimal. */
const isExactValue = (value) => typeof value === 'bigint' || isDecimal(value);
/** Nilai yang TIDAK dapat bertahan dalam Number: BigInt di luar rentang aman, atau Decimal dengan > 15 digit signifikan. */
const exceedsNumber = (value) => (typeof value === 'bigint' ? (value > MAX_SAFE_BIGINT || value < MIN_SAFE_BIGINT)
  : isDecimal(value) ? (value.c < 0n ? -value.c : value.c).toString().length > 15 || (value.c < 0n ? -value.c : value.c) > MAX_SAFE_BIGINT : false);
/** Bandingkan dua skalar tanpa kehilangan presisi (BigInt/Decimal/Number boleh bercampur). */
function compareValues(a, b) {
  if (isExactValue(a) || isExactValue(b)) return N.Decimal.from(a).compare(b);
  return a === b ? 0 : a < b ? -1 : 1;
}
/** Integer Number aman: hitung dengan BigInt bila hasil Number akan melewati 2^53. */
function exactIntegerOp(operator, a, b) {
  const x = BigInt(a), y = BigInt(b);
  return shrink(N.assertBigIntSize(operator === '+' ? x + y : operator === '-' ? x - y : x * y));
}
const floorDiv = (n, d) => { const q = n / d; return (n % d !== 0n && (n < 0n) !== (d < 0n)) ? q - 1n : q; };
/** Fungsi yang harus tetap eksak untuk BigInt/Decimal (sebelumnya dipaksa lewat toNumber → kehilangan digit). */
const EXACT_FUNCTIONS = Object.freeze({
  abs: (x) => (typeof x === 'bigint' ? (x < 0n ? -x : x) : new N.Decimal(x.c < 0n ? -x.c : x.c, x.s)),
  sign: (x) => (typeof x === 'bigint' ? (x > 0n ? 1 : x < 0n ? -1 : 0) : (x.c > 0n ? 1 : x.c < 0n ? -1 : 0)),
  min: (...a) => a.reduce((best, value) => (compareValues(value, best) < 0 ? value : best)),
  max: (...a) => a.reduce((best, value) => (compareValues(value, best) > 0 ? value : best)),
  floor: (x) => { const d = N.Decimal.from(x); return shrink(floorDiv(d.c, 10n ** BigInt(d.s))); },
  ceil: (x) => { const d = N.Decimal.from(x); return shrink(-floorDiv(-d.c, 10n ** BigInt(d.s))); },
  trunc: (x) => { const d = N.Decimal.from(x); return shrink(d.c / 10n ** BigInt(d.s)); },
  round: (x, digits) => {
    const d = N.Decimal.from(x);
    const places = digits === undefined ? 0 : Number(digits);
    if (!Number.isInteger(places) || Math.abs(places) > 1000) throw new ZError('Jumlah digit round() harus integer antara -1000 dan 1000');
    // Math.round: setengah dibulatkan ke arah +∞ → floor(x·10^p + 1/2), dihitung eksak sebagai pecahan BigInt.
    const num = d.c * 10n ** BigInt(Math.max(places, 0));
    const den = 10n ** BigInt(d.s + Math.max(-places, 0));
    const r = floorDiv(2n * num + den, 2n * den);
    if (digits === undefined) return shrink(r);
    return places >= 0 ? new N.Decimal(r, places) : new N.Decimal(r * 10n ** BigInt(-places), 0);
  },
});
function integerBigInt(value, label = 'Argumen') {
  if (typeof value === 'bigint') return value;
  if (Number.isSafeInteger(value)) return BigInt(value);
  if (isDecimal(value)) {
    const divisor = 10n ** BigInt(value.s);
    if (value.c % divisor === 0n) return value.c / divisor;
  }
  throw new ZError(`${label} harus berupa integer eksak (Number aman, Decimal integer, atau BigInt)`);
}
function exactCombinations(n, k) {
  n = integerBigInt(n, 'n'); k = integerBigInt(k, 'k');
  if (n < 0n || k < 0n || k > n) throw new ZError('Kombinasi butuh bilangan bulat dengan 0 ≤ k ≤ n');
  const count = k > n - k ? n - k : k;
  if (count > BigInt(config.get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah kombinasi melewati batas ${config.get().limits.bigIntFactorial}`);
  let result = 1n;
  for (let i = 1n; i <= count; i++) result = N.assertBigIntSize((result * (n - count + i)) / i);
  return result <= MAX_SAFE_BIGINT ? Number(result) : result;
}
function exactPermutations(n, k) {
  n = integerBigInt(n, 'n'); k = integerBigInt(k, 'k');
  if (n < 0n || k < 0n || k > n) throw new ZError('Permutasi butuh bilangan bulat dengan 0 ≤ k ≤ n');
  if (k > BigInt(config.get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah permutasi melewati batas ${config.get().limits.bigIntFactorial}`);
  let result = 1n;
  for (let i = 0n; i < k; i++) result = N.assertBigIntSize(result * (n - i));
  return result <= MAX_SAFE_BIGINT ? Number(result) : result;
}
function exactGcd(...values) {
  if (values.length < 2) throw new ZError('gcd membutuhkan sedikitnya dua bilangan bulat');
  const gcd2 = (left, right) => {
    let a = left < 0n ? -left : left, b = right < 0n ? -right : right;
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
  };
  const result = values.map((value, index) => integerBigInt(value, `Argumen gcd ke-${index + 1}`)).reduce(gcd2);
  return result <= MAX_SAFE_BIGINT ? Number(result) : result;
}
function exactLcm(...values) {
  if (values.length < 2) throw new ZError('lcm membutuhkan sedikitnya dua bilangan bulat');
  const gcd2 = (left, right) => {
    let a = left < 0n ? -left : left, b = right < 0n ? -right : right;
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
  };
  const result = values.map((value, index) => integerBigInt(value, `Argumen lcm ke-${index + 1}`)).reduce((left, right) => {
    if (left === 0n || right === 0n) return 0n;
    const product = (left / gcd2(left, right)) * right;
    return N.assertBigIntSize(product < 0n ? -product : product);
  });
  return result <= MAX_SAFE_BIGINT && result >= -MAX_SAFE_BIGINT ? Number(result) : result;
}
function addValues(values) {
  if (values.some(isDecimal) || (values.some(value => typeof value === 'bigint') && values.some(value => typeof value === 'number' && !Number.isSafeInteger(value)))) {
    return values.reduce((sum, value) => N.Decimal.from(sum).add(value), N.Decimal.from(0));
  }
  if (values.some(value => typeof value === 'bigint')) {
    return values.reduce((sum, value) => N.assertBigIntSize(sum + N.toBigIntExact(value)), 0n);
  }
  if (values.every(isSafeIntNumber)) return shrink(values.reduce((sum, value) => sum + BigInt(value), 0n));
  return values.reduce((sum, value) => sum + value, 0);
}
function meanValues(values) {
  if (!values.length) return NaN;
  const total = addValues(values);
  return isDecimal(total) || typeof total === 'bigint' ? N.Decimal.from(total).div(values.length) : total / values.length;
}
function decimalPower(base, exponent) {
  const power = toNumber(exponent);
  if (!Number.isFinite(power)) throw new ZError('Eksponen harus finite');
  if (!Number.isSafeInteger(power)) return N.pow(toNumber(base), power);
  if (Math.abs(power) > 10000) throw new ZError('Eksponen desimal melewati batas 10000');
  let n = Math.abs(power), factor = N.Decimal.from(base), result = N.Decimal.from(1);
  while (n > 0) {
    if (n % 2) result = result.mul(factor);
    n = Math.floor(n / 2);
    if (n) factor = factor.mul(factor);
  }
  return power < 0 ? N.Decimal.from(1).div(result) : result;
}
const BUILTINS = Object.freeze({
  sin: Math.sin, cos: Math.cos, tan: (x) => { if(Math.abs(Math.cos(x))<1e-12)throw new ZError('tan tidak terdefinisi saat cos(x)=0'); return Math.tan(x); }, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sqrt: N.sqrt, cbrt: Math.cbrt, abs: Math.abs, log: (x) => { if (!(x > 0)) throw new ZError('log hanya terdefinisi untuk bilangan positif'); return Math.log10(x); }, log10: Math.log10, log2: Math.log2,
  ln: (x) => { if (!(x > 0)) throw new ZError('ln hanya terdefinisi untuk bilangan positif'); return Math.log(x); }, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, min: Math.min, max: Math.max,
  round: (x, d) => (d === undefined ? Math.round(x) : +(Math.round(+(`${x}e${d}`)) + `e-${d}`)),
  trunc: Math.trunc, sign: Math.sign, hypot: Math.hypot, __rad: (x) => x,
  sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  root: (n, x) => { if (!Number.isInteger(n) || n < 1) throw new ZError('Indeks akar harus bilangan bulat positif'); if (x < 0) { if (n % 2 === 1) return -Math.pow(-x, 1 / n); throw new ZError('Akar genap dari bilangan negatif tidak real'); } return Math.pow(x, 1 / n); },
  logb: (b, x) => { if (!(b > 0) || b === 1) throw new ZError('Basis logaritma harus > 0 dan ≠ 1'); if (!(x > 0)) throw new ZError('Logaritma hanya untuk bilangan positif'); return Math.log(x) / Math.log(b); },
  gcd: exactGcd,
  lcm: exactLcm,
  comb: exactCombinations,
  perm: exactPermutations,
  sum: (...a) => addValues(a), mean: (...a) => meanValues(a), avg: (...a) => meanValues(a),
  fib: (n) => { if (!Number.isInteger(n) || n < 0 || n > 1000) throw new ZError('fib(n) butuh bilangan bulat 0..1000'); let a = 0n, b = 1n; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a > BigInt(Number.MAX_SAFE_INTEGER) ? a : Number(a); },
  pow: N.pow, fact: x => N.factorial(integerBigInt(x, 'Faktorial')),
  decadd: (a, b) => N.Decimal.from(a).add(b), decsub: (a, b) => N.Decimal.from(a).sub(b),
  decmul: (a, b) => N.Decimal.from(a).mul(b), decdiv: (a, b, places) => N.Decimal.from(a).div(b, places === undefined ? undefined : Number(places)),
  det: ([a]) => M.determinant(a), rank: ([a]) => M.rank(a), transpose: ([a]) => M.transpose(a), inv: ([a]) => M.inverse(a), inverse: ([a]) => M.inverse(a),
  rref: ([a]) => M.rref(a).matrix, gauss: ([a]) => M.gaussianElimination(a), gaussian: ([a]) => M.gaussianElimination(a),
  lu: ([a]) => M.lu(a), solve: ([a,b]) => M.solve(a, Array.isArray(b) && b.length === 1 && Array.isArray(b[0]) ? b[0] : b),
  eigenvalues: ([a]) => M.eigenvalues(a), eigenvectors: ([a]) => M.eigenvectors(a)
});
/** Jumlah argumen yang diterima fungsi bawaan [min, maks]. Mencegah argumen berlebih diabaikan diam-diam (mis. log(8,2)). */
const ARITY = Object.freeze({
  ...Object.fromEntries(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sec', 'csc', 'cot', 'sinh', 'cosh', 'tanh', 'sqrt', 'cbrt', 'abs', 'log', 'log10', 'log2', 'ln', 'exp', 'floor', 'ceil', 'trunc', 'sign', 'fact', 'fib', '__rad',
    'det', 'rank', 'transpose', 'inv', 'inverse', 'rref', 'gauss', 'gaussian', 'lu', 'eigenvalues', 'eigenvectors'].map((name) => [name, [1, 1]])),
  ...Object.fromEntries(['root', 'logb', 'comb', 'perm', 'pow', 'decadd', 'decsub', 'decmul', 'solve'].map((name) => [name, [2, 2]])),
  round: [1, 2], decdiv: [2, 3],
  ...Object.fromEntries(['min', 'max', 'hypot', 'sum', 'mean', 'avg'].map((name) => [name, [1, Infinity]])),
});
const ARITY_HINTS = Object.freeze({
  log: 'log(x) adalah logaritma basis 10. Untuk basis lain gunakan logb(basis, x), mis. logb(2, 8).',
  root: 'Format: root(n, x), mis. root(3, 27) untuk akar pangkat 3 dari 27.',
  logb: 'Format: logb(basis, x), mis. logb(2, 8).',
});
function assertArity(name, count) {
  const range = ARITY[name];
  if (!range || (count >= range[0] && count <= range[1])) return;
  const expected = range[0] === range[1] ? `${range[0]}` : range[1] === Infinity ? `minimal ${range[0]}` : `${range[0]}–${range[1]}`;
  throw new ZError(`Fungsi ${name}() menerima ${expected} argumen, tetapi diberi ${count}`, ARITY_HINTS[name] || `Periksa jumlah argumen untuk ${name}().`);
}
const TRIG_IN = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const TRIG_OUT = new Set(['asin', 'acos', 'atan']);
/** Argumen dianggap radian bila memuat pi/tau atau penanda __rad (mis. sin(pi/6), sin(1 rad)). */
function isRadianArg(node) {
  let rad = false;
  AST.walk(node, (n) => { if ((n.type === 'Variable' && ['pi', 'tau'].includes(n.name.toLowerCase())) || (n.type === 'FunctionCall' && n.name === '__rad')) rad = true; });
  return rad;
}
function evaluate(ast, context = {}, depth = 0) {
  const max = config.get().limits.recursionDepth;
  if (depth > max) throw new ZError(`Evaluasi melewati kedalaman ${max}`);
  const ev = (n) => evaluate(n, context, depth + 1);
  if (depth === 0) {
    // lazy require: exact.js bergantung pada AST/pecahan, dipakai hanya di akar pohon
    const rational = require('./precision/rational').tryRational(ast);
    if (rational !== undefined) return rational;
  }
  let v;
  switch (ast.type) {
    case 'NumberLiteral': {
      if (!ast.unit && /[.eE]/.test(ast.raw || '')) v = N.Decimal.from(ast.raw);
      else if (!ast.unit && /^\d+$/.test(ast.raw || '') && !Number.isSafeInteger(ast.value)) v = N.assertBigIntSize(BigInt(ast.raw));
      else v = ast.value;
      break;
    }
    case 'Variable': {
      const k = ast.name.toLowerCase();
      if (k === 'pi') return Math.PI; if (k === 'e') return Math.E; if (k === 'tau') return Math.PI * 2;
      if (k === 'ans' && context.ans !== undefined) return context.ans;
      if (context.variables && Object.prototype.hasOwnProperty.call(context.variables, k)) return context.variables[k];
      throw new ZError(`Variabel "${k}" belum didefinisikan`, 'Gunakan x = nilai untuk menyimpan variabel');
    }
    case 'UnaryExpression': { const x=ev(ast.argument); v=isDecimal(x)?(ast.operator==='-'?N.Decimal.from(0).sub(x):x):ast.operator==='-'?-x:x; break; }
    case 'BinaryExpression': {
      let a=ev(ast.left),b=ev(ast.right);
      // BigInt berdampingan dengan Number pecahan/non-aman (mis. 10/100 = 0.1): naikkan ke Decimal, jangan crash.
      if (typeof a==='bigint'||typeof b==='bigint') {
        if (typeof a==='number'&&Number.isFinite(a)&&!Number.isSafeInteger(a)) a=N.Decimal.from(a);
        if (typeof b==='number'&&Number.isFinite(b)&&!Number.isSafeInteger(b)) b=N.Decimal.from(b);
      }
      const hasBigInt=typeof a==='bigint'||typeof b==='bigint';
      if (hasBigInt && !(isDecimal(a)||isDecimal(b))) {
        const x=N.toBigIntExact(a), y=N.toBigIntExact(b);
        switch(ast.operator){
          case '+':v=N.assertBigIntSize(x+y);break;
          case '-':v=N.assertBigIntSize(x-y);break;
          case '*':v=N.assertBigIntSize(x*y);break;
          case '/':
            if(y===0n)throw new ZError('Pembagian dengan nol');
            v=N.Decimal.from(x).div(N.Decimal.from(y));
            break;
          case '%':if(y===0n)throw new ZError('Modulo dengan nol');v=modulo(x,y);break;
          case '^':
            if (y < 0n) {
              if (x === 0n) throw new ZError('Nol tidak dapat dipangkatkan dengan bilangan negatif');
              v=N.Decimal.from(1).div(N.Decimal.from(N.bigintPow(x,-y)));
            } else v=N.bigintPow(x,y);
            break;
          default:throw new ZError(`Operator tidak didukung: ${ast.operator}`);
        }
      } else {
        switch(ast.operator){
          case '+':v=Array.isArray(a)&&Array.isArray(b)?M.add(a,b):isExactValue(a)||isExactValue(b)?N.Decimal.from(a).add(b):a+b;if(isSafeIntNumber(a)&&isSafeIntNumber(b)&&!Number.isSafeInteger(v))v=exactIntegerOp('+',a,b);break;
          case '-':v=Array.isArray(a)&&Array.isArray(b)?M.sub(a,b):isExactValue(a)||isExactValue(b)?N.Decimal.from(a).sub(b):a-b;if(isSafeIntNumber(a)&&isSafeIntNumber(b)&&!Number.isSafeInteger(v))v=exactIntegerOp('-',a,b);break;
          case '*':v=Array.isArray(a)&&Array.isArray(b)?M.mul(a,b):isExactValue(a)||isExactValue(b)?N.Decimal.from(a).mul(b):a*b;if(isSafeIntNumber(a)&&isSafeIntNumber(b)&&!Number.isSafeInteger(v))v=exactIntegerOp('*',a,b);if(typeof v==='number'&&v===0&&a!==0&&b!==0)throw new ZError('Perkalian mengalami underflow di luar rentang Number');break;
          case '/':if(isDecimal(b)?b.compare(0)===0:b===0)throw new ZError('Pembagian dengan nol');v=isDecimal(a)||isDecimal(b)?N.Decimal.from(a).div(b):a/b;if(typeof v==='number'&&v===0&&a!==0)throw new ZError('Pembagian mengalami underflow di luar rentang Number');break;
          case '%':
            if(isDecimal(a)||isDecimal(b))throw new ZError('Modulo tidak mendukung nilai Decimal');
            if(b===0)throw new ZError('Modulo dengan nol');
            v=modulo(a,b);break;
          case '^': {
            {
              let x, y;
              try { x = N.toBigIntExact(a); y = N.toBigIntExact(b); }
              catch { x = null; y = null; }
              if (x !== null && y !== null) {
                if (y >= 0n) {
                  const exact = N.bigintPow(x, y);
                  v = exact <= MAX_SAFE_BIGINT && exact >= -MAX_SAFE_BIGINT ? Number(exact) : exact;
                } else {
                  if (x === 0n) throw new ZError('Nol tidak dapat dipangkatkan dengan bilangan negatif');
                  const reciprocal = N.Decimal.from(1).div(N.Decimal.from(N.bigintPow(x, -y)));
                  const approximation = reciprocal.toNumber();
                  v = Number.isFinite(approximation) && (approximation !== 0 || reciprocal.compare(0) === 0) ? approximation : reciprocal;
                }
                break;
              }
            }
            v = isDecimal(a) || isDecimal(b) ? decimalPower(a, b) : N.pow(a, b);
            break;
          }
          default:throw new ZError(`Operator tidak didukung: ${ast.operator}`);
        }
      }
      break;
    }
    case 'FunctionCall': {
      const decimalOps = new Set(['decadd','decsub','decmul','decdiv']);
      const args=decimalOps.has(ast.name)?ast.args.map(n=>n.type==='NumberLiteral'&&!n.unit?n.raw:ev(n)):ast.args.map(ev); const userFn = context.functions && Object.prototype.hasOwnProperty.call(context.functions, ast.name) ? context.functions[ast.name] : undefined; const builtinFn = Object.prototype.hasOwnProperty.call(BUILTINS, ast.name) ? BUILTINS[ast.name] : undefined; const fn = userFn || builtinFn;
      if(!fn)throw new ZError(`Fungsi "${ast.name}" tidak tersedia`);
      if (!userFn) assertArity(ast.name, args.length);
      const deg = context.angle === 'deg';
      const trigInput = TRIG_IN.has(ast.name) ? toNumber(args[0]) : undefined;
      const trigRadians = TRIG_IN.has(ast.name) && (isRadianArg(ast.args[0]) || !deg);
      if (TRIG_IN.has(ast.name) && deg && ast.args[0] && !isRadianArg(ast.args[0])) args[0] = trigInput * Math.PI / 180;
      if (decimalOps.has(ast.name))v=fn(...args);
      else if(!userFn&&Object.prototype.hasOwnProperty.call(EXACT_FUNCTIONS,ast.name)&&args.some(exceedsNumber))v=EXACT_FUNCTIONS[ast.name](...args.map(arg=>typeof arg==='number'&&!Number.isSafeInteger(arg)&&Number.isFinite(arg)?N.Decimal.from(arg):arg));
      else if(['fact','comb','perm','gcd','lcm'].includes(ast.name))v=fn(...args);else if(['det','rank','transpose','inv','inverse','rref','gauss','gaussian','lu','solve','eigenvalues','eigenvectors'].includes(ast.name))v=fn(args.map(value => Array.isArray(value) ? value : toNumber(value)));else if(['sum','mean','avg'].includes(ast.name))v=fn(...args);else v=fn(...args.map(toNumber));
      if (TRIG_IN.has(ast.name)) v = trigZero(ast.name, tidy(v), trigInput, trigRadians);
      if (TRIG_OUT.has(ast.name)) v = tidy(deg ? v * 180 / Math.PI : v);
      break;
    }
    case 'MatrixExpression': v=ast.rows.map(r=>r.map(value => toNumber(ev(value)))); M.validate(v); return v;
    case 'Equation': { const a=ev(ast.left),b=ev(ast.right); return { type:'equation', left:a, right:b, residual:isExactValue(a)||isExactValue(b)?N.Decimal.from(a).sub(b):a-b }; }
    case 'Comparison': { const a=ev(ast.left),b=ev(ast.right), c=compareValues(a,b); return ({'==':c===0,'!=':c!==0,'<':c<0,'>':c>0,'<=':c<=0,'>=':c>=0})[ast.operator]; }
    default: throw new ZError(`AST tidak dikenal: ${ast.type}`);
  }
  if(typeof v==='number'&&!Number.isFinite(v))throw new ZError('Hasil perhitungan tidak finite (overflow/domain error)');
  return v;
}
function format(value, digits=12){if(Array.isArray(value)){if(value.length&&Array.isArray(value[0]))return value.map(r=>`[ ${r.map(x=>format(x,digits)).join(', ')} ]`).join('\n');return `[ ${value.map(x=>format(x,digits)).join(', ')} ]`;}if(value&&value.type==='equation')return `${format(value.left,digits)} = ${format(value.right,digits)} (residual ${format(value.residual,digits)})`;if(typeof value==='number')return Number.isSafeInteger(value)?String(value):Number(value.toPrecision(digits)).toString();if(typeof value==='bigint')return value.toString();if(value instanceof N.Decimal)return value.toString();if(value&&typeof value==='object')return JSON.stringify(value,(k,v)=>typeof v==='bigint'?v.toString():v);return String(value);}
module.exports={evaluate,format,BUILTINS};
