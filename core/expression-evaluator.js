'use strict';
const config = require('../config');
const N = require('./engines/numeric');
const M = require('./engines/matrix');
const modulo = require('../utils/modulo');
const AST = require('./ast');
const { ZError } = require('../utils/guard');
const isDecimal = value => value instanceof N.Decimal;
const toNumber = value => isDecimal(value) ? value.toNumber() : Number(value);
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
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
const TRIG_IN = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const TRIG_OUT = new Set(['asin', 'acos', 'atan']);
/** Argumen dianggap radian bila memuat pi/tau atau penanda __rad (mis. sin(pi/6), sin(1 rad)). */
function isRadianArg(node) {
  let rad = false;
  AST.walk(node, (n) => { if ((n.type === 'Variable' && ['pi', 'tau'].includes(n.name.toLowerCase())) || (n.type === 'FunctionCall' && n.name === '__rad')) rad = true; });
  return rad;
}
const tidy = (v) => (typeof v !== 'number' || !Number.isFinite(v) ? v : Math.abs(v) < 1e-12 ? 0 : parseFloat(v.toPrecision(12)));
function evaluate(ast, context = {}, depth = 0) {
  const max = config.get().limits.recursionDepth;
  if (depth > max) throw new ZError(`Evaluasi melewati kedalaman ${max}`);
  const ev = (n) => evaluate(n, context, depth + 1);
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
      const a=ev(ast.left),b=ev(ast.right);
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
          case '+':v=Array.isArray(a)&&Array.isArray(b)?M.add(a,b):isDecimal(a)||isDecimal(b)?N.Decimal.from(a).add(b):a+b;break;
          case '-':v=Array.isArray(a)&&Array.isArray(b)?M.sub(a,b):isDecimal(a)||isDecimal(b)?N.Decimal.from(a).sub(b):a-b;break;
          case '*':v=Array.isArray(a)&&Array.isArray(b)?M.mul(a,b):isDecimal(a)||isDecimal(b)?N.Decimal.from(a).mul(b):a*b;if(typeof v==='number'&&v===0&&a!==0&&b!==0)throw new ZError('Perkalian mengalami underflow di luar rentang Number');break;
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
      const deg = context.angle === 'deg';
      if (TRIG_IN.has(ast.name) && deg && ast.args[0] && !isRadianArg(ast.args[0])) args[0] = toNumber(args[0]) * Math.PI / 180;
      if (decimalOps.has(ast.name))v=fn(...args);else if(['fact','comb','perm','gcd','lcm'].includes(ast.name))v=fn(...args);else if(['det','rank','transpose','inv','inverse','rref','gauss','gaussian','lu','solve','eigenvalues','eigenvectors'].includes(ast.name))v=fn(args.map(value => Array.isArray(value) ? value : toNumber(value)));else if(['sum','mean','avg'].includes(ast.name))v=fn(...args);else v=fn(...args.map(toNumber));
      if (TRIG_IN.has(ast.name)) v = tidy(v);
      if (TRIG_OUT.has(ast.name)) v = tidy(deg ? v * 180 / Math.PI : v);
      break;
    }
    case 'MatrixExpression': v=ast.rows.map(r=>r.map(value => toNumber(ev(value)))); M.validate(v); return v;
    case 'Equation': { const a=ev(ast.left),b=ev(ast.right); return { type:'equation', left:a, right:b, residual:isDecimal(a)||isDecimal(b)?N.Decimal.from(a).sub(b):a-b }; }
    case 'Comparison': { const a=ev(ast.left),b=ev(ast.right), c=isDecimal(a)||isDecimal(b)?N.Decimal.from(a).compare(b):a===b?0:a<b?-1:1; return ({'==':c===0,'!=':c!==0,'<':c<0,'>':c>0,'<=':c<=0,'>=':c>=0})[ast.operator]; }
    default: throw new ZError(`AST tidak dikenal: ${ast.type}`);
  }
  if(typeof v==='number'&&!Number.isFinite(v))throw new ZError('Hasil perhitungan tidak finite (overflow/domain error)');
  return v;
}
function format(value, digits=12){if(Array.isArray(value)){if(value.length&&Array.isArray(value[0]))return value.map(r=>`[ ${r.map(x=>format(x,digits)).join(', ')} ]`).join('\n');return `[ ${value.map(x=>format(x,digits)).join(', ')} ]`;}if(value&&value.type==='equation')return `${format(value.left,digits)} = ${format(value.right,digits)} (residual ${format(value.residual,digits)})`;if(typeof value==='number')return Number(value.toPrecision(digits)).toString();if(typeof value==='bigint')return value.toString();if(value instanceof N.Decimal)return value.toString();if(value&&typeof value==='object')return JSON.stringify(value,(k,v)=>typeof v==='bigint'?v.toString():v);return String(value);}
module.exports={evaluate,format,BUILTINS};
