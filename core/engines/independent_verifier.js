'use strict';
const parser = require('../expr-parser');
const AST = require('../ast');
const config = require('../../config');
const polynomialCompleteness = require('./polynomial_completeness');
const verificationPolicy = require('./verification_policy');

const STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  APPROXIMATE: 'APPROXIMATE',
  // Deprecated aliases remain exported for consumers that still inspect older runs.
  INCOMPLETE: 'INCOMPLETE',
  UNVERIFIED: 'UNVERIFIED',
  CALCULATION_OK: 'CALCULATION_OK',
  PARTIAL: 'PARTIAL',
  PRECISION_LIMITED: 'PRECISION_LIMITED',
  FAILED: 'FAILED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
});
const points = [0.371, 0.793, 1.317, 2.119, -0.619];
const numeric = value => value && typeof value.toNumber === 'function' ? value.toNumber() : Number(value);
const absTol = verificationPolicy.DEFAULT_TOLERANCE.absolute;
const relTol = verificationPolicy.DEFAULT_TOLERANCE.relative;
const { POLICY } = require('../precision/precision_policy');

function result(status, method, residual, tolerance, reason) {
  return { status, method, residual: Number.isFinite(residual) ? residual : null, tolerance, reason };
}
function normalizeReferenceExpression(input) {
  const superscripts = { '⁰':'0', '¹':'1', '²':'2', '³':'3', '⁴':'4', '⁵':'5', '⁶':'6', '⁷':'7', '⁸':'8', '⁹':'9' };
  return String(input).replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (match) => `^${[...match].map(char => superscripts[char]).join('')}`)
    .replace(/[−–—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/');
}
function parseExpression(input) {
  return parser.parse(normalizeReferenceExpression(input), { functions: new Set([...Object.keys(REF_FUNCTIONS), 'solve']), units: true });
}
function finite(value) { return typeof value === 'number' && Number.isFinite(value); }

// Reference evaluator kecil yang terpisah dari expression-evaluator.js.
// Jika bentuk ekspresi tidak didukung di sini, statusnya UNVERIFIED (bukan VERIFIED).
const REF_FUNCTIONS = Object.freeze({
  sin: x => Math.sin(x), cos: x => Math.cos(x),
  tan: x => { if (Math.abs(Math.cos(x)) < 1e-12) throw new Error('tan tidak terdefinisi'); return Math.tan(x); },
  asin: x => Math.asin(x), acos: x => Math.acos(x), atan: x => Math.atan(x),
  sqrt: x => { if (x < 0) throw new Error('akar real tidak terdefinisi untuk bilangan negatif'); return Math.sqrt(x); },
  cbrt: Math.cbrt, abs: Math.abs,
  log: x => { if (x <= 0) throw new Error('logaritma hanya untuk bilangan positif'); return Math.log10(x); },
  log10: x => { if (x <= 0) throw new Error('logaritma hanya untuk bilangan positif'); return Math.log10(x); },
  log2: x => { if (x <= 0) throw new Error('logaritma hanya untuk bilangan positif'); return Math.log2(x); },
  ln: x => { if (x <= 0) throw new Error('logaritma hanya untuk bilangan positif'); return Math.log(x); },
  exp: Math.exp, floor: Math.floor, ceil: Math.ceil,
  round: (value, digits = 0) => {
    if (!Number.isInteger(digits) || Math.abs(digits) > 100) throw new Error('presisi round tidak didukung verifier');
    const factor = 10 ** digits;
    const scaled = value * factor;
    if (!Number.isFinite(scaled) || factor === 0) throw new Error('skala round di luar rentang verifier');
    return Math.round(scaled) / factor;
  },
  trunc: Math.trunc, sign: Math.sign, min: Math.min, max: Math.max, hypot: Math.hypot,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sec: x => 1 / Math.cos(x), csc: x => 1 / Math.sin(x), cot: x => 1 / Math.tan(x),
  root: (n, x) => { if (!Number.isInteger(n) || n < 1) throw new Error('indeks akar tidak valid'); if (x < 0 && n % 2 === 0) throw new Error('akar genap bilangan negatif bukan real'); return x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n); },
  logb: (base, x) => { if (base <= 0 || base === 1 || x <= 0) throw new Error('basis atau argumen logaritma tidak valid'); return Math.log(x) / Math.log(base); },
  __rad: x => x,
  sum: (...values) => values.reduce((a, b) => a + b, 0),
  mean: (...values) => values.reduce((a, b) => a + b, 0) / values.length,
  avg: (...values) => values.reduce((a, b) => a + b, 0) / values.length,
  pow: (a, b) => Math.pow(a, b),
  comb: (n, k) => {
    if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) throw new Error('kombinasi tidak valid');
    const count = Math.min(k, n - k);
    let out = 1;
    for (let i = 1; i <= count; i++) out *= (n - count + i) / i;
    return out;
  },
  perm: (n, k) => {
    if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) throw new Error('permutasi tidak valid');
    let out = 1;
    for (let i = 0; i < k; i++) out *= n - i;
    return out;
  },
  fact: n => { if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('faktorial tidak didukung di verifier'); let out = 1; for (let i = 2; i <= n; i++) out *= i; return out; },
  gcd: (...values) => values.reduce((a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }),
  lcm: (...values) => values.reduce((a, b) => { if (!a || !b) return 0; let x = Math.abs(a), y = Math.abs(b); while (y) [x, y] = [y, x % y]; return Math.abs(a * b) / x; }),
  decadd: (a, b) => a + b, decsub: (a, b) => a - b, decmul: (a, b) => a * b, decdiv: (a, b) => { if (!b) throw new Error('pembagian dengan nol'); return a / b; },
  det: referenceDeterminant, rank: referenceMatrixRank,
});
function referenceMatrixRank(input) {
  if (!Array.isArray(input) || !input.length || !Array.isArray(input[0]) || !input[0].length) throw new Error('matriks referensi tidak valid');
  const width = input[0].length;
  if (input.some(row => !Array.isArray(row) || row.length !== width || row.some(value => !finite(value)))) throw new Error('matriks referensi tidak valid');
  const matrix = input.map(row => row.slice());
  let rank = 0;
  const tolerance = 1e-10 * Math.max(...matrix.map(row => Math.max(...row.map(Math.abs))));
  for (let column = 0; column < width && rank < matrix.length; column++) {
    let pivot = rank;
    for (let row = rank + 1; row < matrix.length; row++) if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    if (Math.abs(matrix[pivot][column]) <= tolerance) continue;
    [matrix[rank], matrix[pivot]] = [matrix[pivot], matrix[rank]];
    const divisor = matrix[rank][column];
    for (let row = rank + 1; row < matrix.length; row++) {
      const factor = matrix[row][column] / divisor;
      for (let j = column; j < width; j++) matrix[row][j] -= factor * matrix[rank][j];
    }
    rank++;
  }
  return rank;
}
function polynomialDegree(node, variable = 'x') {
  switch (node.type) {
    case 'NumberLiteral': return 0;
    case 'Variable': if (node.name === variable) return 1; throw new Error(`Variabel ${node.name} tidak didukung dalam polinomial referensi`);
    case 'UnaryExpression': return polynomialDegree(node.argument, variable);
    case 'BinaryExpression': {
      const left = polynomialDegree(node.left, variable), right = polynomialDegree(node.right, variable);
      if (node.operator === '+' || node.operator === '-') return Math.max(left, right);
      if (node.operator === '*') return left + right;
      if (node.operator === '/' && right === 0) return left;
      if (node.operator === '^' && node.right.type === 'NumberLiteral' && Number.isInteger(node.right.value) && node.right.value >= 0) return left * node.right.value;
      throw new Error('Bentuk bukan polinomial yang didukung');
    }
    default: throw new Error('AST bukan polinomial real');
  }
}
function verifyPolynomialIdentity(original, factored) {
  const originalAst=parseExpression(original), factorAst=parseExpression(factored);
  const degreeOriginal=polynomialDegree(originalAst), degreeFactored=polynomialDegree(factorAst);
  if (degreeOriginal > 2 || degreeFactored > 2) throw new Error('Verifier faktorisasi saat ini hanya memeriksa polinomial sampai derajat 2');
  const points=[-1.371,0.217,2.683];
  let maxResidual=0,maxLimit=0;
  for(const x of points) {
    const a=evaluateReference(originalAst,{variables:{x}}), b=evaluateReference(factorAst,{variables:{x}});
    const compared=closeNumber(a,b,2e-9,2e-9);
    maxResidual=Math.max(maxResidual,compared.residual);maxLimit=Math.max(maxLimit,compared.limit);
    if(!compared.ok) return {ok:false,residual:maxResidual,limit:maxLimit,degreeOriginal,degreeFactored};
  }
  return {ok:true,residual:maxResidual,limit:maxLimit,degreeOriginal,degreeFactored};
}

function referenceMatrixOperation(operator, left, right) {
  const valid = matrix => Array.isArray(matrix) && matrix.length > 0 && Array.isArray(matrix[0]) && matrix[0].length > 0 &&
    matrix.every(row => Array.isArray(row) && row.length === matrix[0].length && row.every(finite));
  if (!valid(left) || !valid(right)) throw new Error('Matriks referensi harus berupa matriks numerik finite');
  const rowsA=left.length, colsA=left[0].length, rowsB=right.length, colsB=right[0].length;
  if (operator === '+' || operator === '-') {
    if (rowsA !== rowsB || colsA !== colsB) throw new Error('Dimensi matriks untuk penjumlahan/pengurangan tidak sama');
    return left.map((row,i)=>row.map((value,j)=>operator==='+' ? value+right[i][j] : value-right[i][j]));
  }
  if (operator === '*') {
    if (colsA !== rowsB) throw new Error('Dimensi matriks untuk perkalian tidak cocok');
    const output=Array.from({length:rowsA},()=>Array(colsB).fill(0));
    for(let i=0;i<rowsA;i++) for(let j=0;j<colsB;j++) {
      let sum=0, correction=0;
      for(let k=0;k<colsA;k++) { const term=left[i][k]*right[k][j]-correction; const next=sum+term; correction=(next-sum)-term; sum=next; }
      output[i][j]=sum;
    }
    return output;
  }
  throw new Error(`Operator matriks ${operator} belum didukung verifier`);
}
function compareMatrices(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length || actual.some((row,i)=>!Array.isArray(row)||row.length!==expected[i].length)) return { ok:false, residual:Infinity, limit:0 };
  let maxResidual=0,maxLimit=0;
  for(let i=0;i<expected.length;i++) for(let j=0;j<expected[i].length;j++) {
    const cmp=closeNumber(actual[i][j],expected[i][j],1e-10,1e-9);
    maxResidual=Math.max(maxResidual,cmp.residual);maxLimit=Math.max(maxLimit,cmp.limit);
    if(!cmp.ok) return {ok:false,residual:maxResidual,limit:maxLimit};
  }
  return {ok:true,residual:maxResidual,limit:maxLimit};
}

function referenceDeterminant(input) {
  if (!Array.isArray(input) || !input.length || input.some(row => !Array.isArray(row) || row.length !== input.length || row.some(value => !finite(value)))) throw new Error('determinan membutuhkan matriks persegi finite');
  const matrix = input.map(row => row.slice());
  let sign = 1, determinant = 1;
  for (let column = 0; column < matrix.length; column++) {
    let pivot = column;
    for (let row = column + 1; row < matrix.length; row++) if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) pivot = row;
    if (matrix[pivot][column] === 0) return 0;
    if (pivot !== column) { [matrix[pivot], matrix[column]] = [matrix[column], matrix[pivot]]; sign *= -1; }
    const divisor = matrix[column][column];
    determinant *= divisor;
    for (let row = column + 1; row < matrix.length; row++) {
      const factor = matrix[row][column] / divisor;
      for (let j = column + 1; j < matrix.length; j++) matrix[row][j] -= factor * matrix[column][j];
    }
  }
  return sign * determinant;
}
const REF_TRIG_IN = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const REF_TRIG_OUT = new Set(['asin', 'acos', 'atan']);
function hasRadianMarker(node) {
  let found = false;
  AST.walk(node, child => {
    if ((child.type === 'Variable' && ['pi', 'tau'].includes(child.name.toLowerCase())) ||
        (child.type === 'FunctionCall' && child.name === '__rad')) found = true;
  });
  return found;
}
function evaluateReference(node, context = {}, depth = 0, callStack = []) {
  if (depth > 128) throw new Error('kedalaman verifikasi terlampaui');
  const evaluate = child => evaluateReference(child, context, depth + 1, callStack);
  let value;
  switch (node.type) {
    case 'NumberLiteral': value = node.value; break;
    case 'Variable': {
      const name = node.name.toLowerCase();
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'tau') return 2 * Math.PI;
      if (name === 'ans' && context.ans !== undefined) return numeric(context.ans);
      if (context.variables && Object.prototype.hasOwnProperty.call(context.variables, name)) return numeric(context.variables[name]);
      throw new Error(`Variabel ${name} belum didefinisikan untuk verifikasi`);
    }
    case 'UnaryExpression': {
      const operand = evaluate(node.argument);
      value = node.operator === '-' ? -operand : +operand;
      break;
    }
    case 'BinaryExpression': {
      const left = evaluate(node.left), right = evaluate(node.right);
      switch (node.operator) {
        case '+': value = left + right; break;
        case '-': value = left - right; break;
        case '*': value = left * right; break;
        case '/': if (right === 0) throw new Error('pembagian dengan nol'); value = left / right; break;
        case '%': {
          if (right === 0) throw new Error('modulo dengan nol');
          const modulus = Math.abs(right);
          value = left % modulus;
          if (value < 0) value += modulus;
          break;
        }
        case '^': value = Math.pow(left, right); break;
        default: throw new Error(`operator ${node.operator} tidak didukung verifier`);
      }
      break;
    }
    case 'FunctionCall': {
      const fn = REF_FUNCTIONS[node.name];
      const args = node.args.map(evaluate);
      if (!fn) {
        const definitions = context.userFunctions || {};
        const definition = definitions[node.name];
        if (!definition || !Array.isArray(definition.params) || typeof definition.body !== 'string') {
          throw new Error(`Fungsi ${node.name} tidak didukung verifikasi independen`);
        }
        if (callStack.includes(node.name)) throw new Error(`Rekursi fungsi ${node.name} tidak didukung verifier`);
        if (args.length !== definition.params.length) throw new Error(`Jumlah argumen fungsi ${node.name} tidak cocok`);
        const body = parser.parse(definition.body, { functions: new Set([...Object.keys(REF_FUNCTIONS), ...Object.keys(definitions)]), units: true });
        const variables = { ...(context.variables || {}) };
        definition.params.forEach((parameter, index) => { variables[String(parameter).toLowerCase()] = args[index]; });
        value = evaluateReference(body, { ...context, variables }, depth + 1, [...callStack, node.name]);
        break;
      }
      const deg = context.angle === 'deg';
      if (REF_TRIG_IN.has(node.name) && deg && node.args[0] && !hasRadianMarker(node.args[0])) args[0] = args[0] * Math.PI / 180;
      value = fn(...args);
      if (REF_TRIG_OUT.has(node.name) && deg) value = value * 180 / Math.PI;
      break;
    }
    case 'MatrixExpression': return node.rows.map(row => row.map(evaluate));
    case 'Comparison': {
      const left = evaluate(node.left), right = evaluate(node.right);
      value = ({ '==': left === right, '!=': left !== right, '<': left < right, '>': left > right, '<=': left <= right, '>=': left >= right })[node.operator];
      break;
    }
    default: throw new Error(`Bentuk ${node.type} belum didukung verifikasi independen`);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('hasil referensi bukan bilangan finite');
  return value;
}
function referenceAdaptiveSimpson(ast, variable, a, b, options = {}) {
  if (![a, b].every(Number.isFinite)) throw new Error('Batas integral referensi harus finite');
  if (a === b) return { value: 0, error: 0, converged: true, evaluations: 0 };
  const tolerance = options.tolerance || 1e-9;
  const maxDepth = Number.isInteger(options.maxDepth) ? options.maxDepth : 18;
  let evaluations = 0;
  const f = x => {
    if (++evaluations > 20000) throw new Error('Anggaran evaluasi integral independen terlampaui');
    const value = evaluateReference(ast, { variables: { [variable]: x }, angle: options.angle });
    if (!finite(value)) throw new Error('Integran referensi bukan bilangan finite');
    return value;
  };
  const simpson = (lo, hi, flo, fmid, fhi) => (hi - lo) * (flo + 4 * fmid + fhi) / 6;
  const mid = (a + b) / 2;
  const fa = f(a), fm = f(mid), fb = f(b);
  const whole = simpson(a, b, fa, fm, fb);
  function recurse(lo, hi, flo, fmid, fhi, estimate, tol, depth) {
    const m = (lo + hi) / 2, lm = (lo + m) / 2, rm = (m + hi) / 2;
    const flm = f(lm), frm = f(rm);
    const left = simpson(lo, m, flo, flm, fmid);
    const right = simpson(m, hi, fmid, frm, fhi);
    const delta = left + right - estimate;
    if (Math.abs(delta) <= 15 * tol) return { value: left + right + delta / 15, error: Math.abs(delta) / 15, converged: true };
    if (depth <= 0) return { value: left + right + delta / 15, error: Math.abs(delta) / 15, converged: false };
    const leftResult = recurse(lo, m, flo, flm, fmid, left, tol / 2, depth - 1);
    const rightResult = recurse(m, hi, fmid, frm, fhi, right, tol / 2, depth - 1);
    return { value: leftResult.value + rightResult.value, error: leftResult.error + rightResult.error, converged: leftResult.converged && rightResult.converged };
  }
  const integrated = recurse(a, b, fa, fm, fb, whole, tolerance, maxDepth);
  return { ...integrated, evaluations };
}

const complex = (re, im = 0) => ({ re, im });
const cAdd = (a, b) => complex(a.re + b.re, a.im + b.im);
const cSub = (a, b) => complex(a.re - b.re, a.im - b.im);
const cMul = (a, b) => complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cAbs = value => Math.hypot(value.re, value.im);
function complexEvaluate(node, variables = {}) {
  switch (node.type) {
    case 'NumberLiteral': return complex(node.value);
    case 'Variable': {
      const name = node.name.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(variables, name)) {
        const value = variables[name];
        if (value && typeof value === 'object' && finite(value.re) && finite(value.im)) return complex(value.re, value.im);
        const real = numeric(value);
        if (finite(real)) return complex(real);
      }
      if (name === 'pi') return complex(Math.PI);
      if (name === 'e') return complex(Math.E);
      if (name === 'tau') return complex(2 * Math.PI);
      throw new Error(`Variabel ${name} tidak tersedia untuk verifikasi kompleks`);
    }
    case 'UnaryExpression': {
      const value = complexEvaluate(node.argument, variables);
      return node.operator === '-' ? complex(-value.re, -value.im) : value;
    }
    case 'BinaryExpression': {
      const a = complexEvaluate(node.left, variables), b = complexEvaluate(node.right, variables);
      if (node.operator === '+') return cAdd(a, b);
      if (node.operator === '-') return cSub(a, b);
      if (node.operator === '*') return cMul(a, b);
      if (node.operator === '/') {
        const denominator = b.re * b.re + b.im * b.im;
        if (denominator === 0) throw new Error('Pembagian kompleks dengan nol');
        return complex(
          (a.re * b.re + a.im * b.im) / denominator,
          (a.im * b.re - a.re * b.im) / denominator,
        );
      }
      if (node.operator === '^' && b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 100) {
        if (b.re < 0) {
          const positive = complexEvaluate({
            type: 'BinaryExpression', operator: '^', left: node.left,
            right: { type: 'NumberLiteral', value: -b.re },
          }, variables);
          const denominator = positive.re ** 2 + positive.im ** 2;
          if (denominator === 0) throw new Error('Pangkat negatif dari nol');
          return complex(positive.re / denominator, -positive.im / denominator);
        }
        let out = complex(1), factor = a, exponent = b.re;
        while (exponent > 0) {
          if (exponent % 2) out = cMul(out, factor);
          exponent = Math.floor(exponent / 2);
          if (exponent) factor = cMul(factor, factor);
        }
        return out;
      }
      throw new Error('Operator tidak didukung pada verifikasi kompleks');
    }
    default: throw new Error('Bentuk ekspresi tidak didukung pada verifikasi kompleks');
  }
}


function closeNumber(actual, expected, abs = POLICY.verifier.closeAbsolute, rel = POLICY.verifier.closeRelative) {
  return verificationPolicy.compareNumbers(actual, expected, { absolute: abs, relative: rel });
}
function kahanSum(values) {
  let sum = 0, correction = 0;
  for (const value of values) {
    const next = sum + value;
    correction += Math.abs(sum) >= Math.abs(value) ? (sum - next) + value : (value - next) + sum;
    sum = next;
  }
  return sum + correction;
}
function referenceStatistics(values, sample = false) {
  if (!Array.isArray(values) || !values.length || values.length > 100000 || values.some(v => !finite(v))) throw new Error('Data statistik referensi tidak valid');
  // Welford pada selisih terhadap data pertama (digit kecil tidak hilang); dinormalisasi agar tidak overflow.
  const anchor = values.every(v => Number.isFinite(v - values[0])) ? values[0] : 0;
  const scale = values.reduce((largest, value) => Math.max(largest, Math.abs(value - anchor)), 0);
  let normalizedMean = 0, m2 = 0;
  if (scale !== 0) {
    for (let i = 0; i < values.length; i++) {
      const normalized = (values[i] - anchor) / scale;
      const delta = normalized - normalizedMean;
      normalizedMean += delta / (i + 1);
      m2 += delta * (normalized - normalizedMean);
    }
  }
  const direct = kahanSum(values) / values.length;
  const mean = Number.isFinite(direct) ? direct : anchor + normalizedMean * scale;
  if (sample && values.length < 2) throw new Error('Varians sampel butuh minimal dua data');
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : sorted[middle - 1] / 2 + sorted[middle] / 2;
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  let maxCount = 0; for (const count of counts.values()) if (count > maxCount) maxCount = count;
  const mode = maxCount <= 1 ? [] : [...counts].filter(([, count]) => count === maxCount).map(([v]) => v).sort((a, b) => a - b);
  const min = sorted[0], max = sorted[sorted.length - 1];
  const variance = scale === 0 ? 0 : (m2 / (values.length - (sample ? 1 : 0))) * scale * scale;
  return { sum: kahanSum(values), mean, median, modus: mode, varians: variance, stdev: Math.sqrt(variance), min, max, range: max - min };
}
function referenceBivariate(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y) || x.length !== y.length || x.length < 2 || x.length > 100000 || x.some(v => !finite(v)) || y.some(v => !finite(v))) throw new Error('Data bivariate referensi tidak valid');
  // Online co-moment (Welford bivariate), bukan implementasi scaled two-pass produksi.
  let mx = 0, my = 0, m2x = 0, co = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - mx, dy = y[i] - my;
    mx += dx / (i + 1); my += dy / (i + 1);
    m2x += dx * (x[i] - mx);
    co += dx * (y[i] - my);
  }
  const varianceX = m2x / x.length, covariance = co / x.length;
  if (varianceX === 0) throw new Error('Varians X nol');
  let m2y = 0;
  for (const value of y) m2y += (value - my) ** 2;
  const varianceY = m2y / y.length;
  const correlation = varianceY === 0 ? NaN : covariance / Math.sqrt(varianceX * varianceY);
  const slope = co / m2x;
  const intercept = my - slope * mx;
  return { covariance, correlation, slope, intercept, r: correlation, rSquared: correlation * correlation };
}
function logGammaReference(z) {
  const coefficients = [676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-0.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGammaReference(1-z);
  z -= 1; let x=0.99999999999980993;
  for (let i=0;i<coefficients.length;i++) x += coefficients[i]/(z+i+1);
  const t=z+coefficients.length-0.5;
  return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x);
}

function referenceNormalCdf(z) {
  // Composite Simpson integration of the normal density, independent from production erf approximation.
  if (!finite(z)) throw new Error('z bukan finite');
  if (z === 0) return 0.5;
  if (Math.abs(z) > 3) {
    // Ekor: φ(a)·∫₀^∞ e^(-at - t²/2) dt, tanpa mengurangkan dua angka yang hampir sama.
    const a = Math.abs(z), width = 40 / a, n = 2000, step = width / n;
    const f = t => Math.exp(-a * t - 0.5 * t * t);
    let total = f(0) + f(width);
    for (let i = 1; i < n; i++) total += (i % 2 ? 4 : 2) * f(i * step);
    const tail = Math.exp(-0.5 * a * a) / Math.sqrt(2 * Math.PI) * total * step / 3;
    return z < 0 ? tail : 1 - tail;
  }
  const sign = z < 0 ? -1 : 1, end = Math.min(Math.abs(z), 9), steps = Math.max(256, Math.ceil(end * 1024 / 9) * 2);
  const h = end / steps;
  const density = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  let sum = density(0) + density(end);
  for (let i = 1; i < steps; i++) sum += (i % 2 ? 4 : 2) * density(i * h);
  const area = sum * h / 3;
  const cdf = 0.5 + sign * area;
  return Math.min(1, Math.max(0, cdf));
}
function referenceLogChoose(n, k) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(k) || n < 0 || k < 0 || k > n || n > 20000) throw new Error('Parameter kombinasi binomial tidak didukung verifier');
  const m = Math.min(k, n - k);
  let out = 0;
  for (let i = 1; i <= m; i++) out += Math.log(n - m + i) - Math.log(i);
  return out;
}
function referenceBinomialPmf(n, k, p) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(k) || n < 0 || k < 0 || k > n || n > 20000 || !finite(p) || p < 0 || p > 1) throw new Error('Parameter binomial tidak valid untuk verifier');
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(referenceLogChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}
function referenceBinomialCdf(n, k, p) {
  if (!Number.isSafeInteger(n) || n < 0 || n > 20000 || !Number.isSafeInteger(k) || !finite(p) || p < 0 || p > 1) throw new Error('Parameter CDF binomial tidak valid untuk verifier');
  if (k < 0) return 0;
  if (k >= n) return 1;
  // Start at the mode to avoid underflow from (1-p)^n when p is large.
  const mode = Math.min(n, Math.floor((n + 1) * p));
  let pm = referenceBinomialPmf(n, mode, p);
  if (pm === 0) throw new Error('Probabilitas mode underflow; CDF tidak dapat diverifikasi aman');
  const terms = new Array(n + 1); terms[mode] = pm;
  for (let i = mode; i > 0; i--) terms[i - 1] = terms[i] * (i / (n - i + 1)) * ((1 - p) / p);
  for (let i = mode; i < n; i++) terms[i + 1] = terms[i] * ((n - i) / (i + 1)) * (p / (1 - p));
  return Math.min(1, Math.max(0, kahanSum(terms.slice(0, k + 1))));
}
function referenceGeometry(family, shape, goal, p) {
  const v = key => { const x = p[key]; if (!finite(x) || x < 0) throw new Error(`Parameter geometri ${key} tidak valid`); return x; };
  const pi = Math.PI;
  if (family === '2d') {
    switch (shape) {
      case 'persegi': return goal === 'luas' ? v('s') ** 2 : 4 * v('s');
      case 'persegi_panjang': return goal === 'luas' ? v('p') * v('l') : 2 * (v('p') + v('l'));
      case 'segitiga_siku': return goal === 'luas' ? v('a') * v('t') / 2 : v('a') + v('t') + Math.hypot(v('a'), v('t'));
      case 'segitiga_sama_sisi': return goal === 'luas' ? Math.sqrt(3) * v('s') ** 2 / 4 : 3 * v('s');
      case 'segitiga': {
        if (goal === 'keliling') return v('a') + v('b') + v('c');
        if (finite(p.t)) return v('a') * v('t') / 2;
        const a = v('a'), b = v('b'), c = v('c'), semi = (a + b + c) / 2;
        if (semi < Math.max(a, b, c)) throw new Error('Sisi segitiga tidak memenuhi pertidaksamaan segitiga');
        return Math.sqrt(semi * (semi-a) * (semi-b) * (semi-c));
      }
      case 'lingkaran': return goal === 'luas' ? pi * v('r') ** 2 : 2 * pi * v('r');
      case 'trapesium': return goal === 'luas' ? (v('a') + v('b')) * v('t') / 2 : v('a') + v('b') + v('c') + v('d');
      case 'belah_ketupat': return goal === 'luas' ? v('d1') * v('d2') / 2 : finite(p.s) ? 4 * v('s') : 4 * Math.hypot(v('d1') / 2, v('d2') / 2);
      case 'jajar_genjang': return goal === 'luas' ? v('a') * v('t') : 2 * (v('a') + v('b'));
      case 'layang_layang': return goal === 'luas' ? v('d1') * v('d2') / 2 : 2 * (v('a') + v('b'));
      case 'elips': return goal === 'luas' ? pi * v('a') * v('b') : pi * (3 * (v('a') + v('b')) - Math.sqrt((3 * v('a') + v('b')) * (v('a') + 3 * v('b'))));
      case 'segi_enam': return goal === 'luas' ? 3 * Math.sqrt(3) * v('s') ** 2 / 2 : 6 * v('s');
    }
  }
  if (family === '3d') {
    switch (shape) {
      case 'kubus': return goal === 'volume' ? v('s') ** 3 : 6 * v('s') ** 2;
      case 'balok': return goal === 'volume' ? v('p') * v('l') * v('t') : 2 * (v('p')*v('l') + v('p')*v('t') + v('l')*v('t'));
      case 'tabung': return goal === 'volume' ? pi * v('r') ** 2 * v('t') : 2 * pi * v('r') * (v('r') + v('t'));
      case 'kerucut': return goal === 'volume' ? pi * v('r') ** 2 * v('t') / 3 : pi * v('r') * (v('r') + (finite(p.s) ? v('s') : Math.hypot(v('r'), v('t'))));
      case 'bola': return goal === 'volume' ? 4 * pi * v('r') ** 3 / 3 : 4 * pi * v('r') ** 2;
      case 'prisma': {
        if (goal === 'volume') return v('a') * v('ta') * v('t') / 2;
        const perimeter = finite(p.b) && finite(p.c)
          ? v('a') + v('b') + v('c')
          : v('a') + 2 * Math.hypot(v('a') / 2, v('ta'));
        if (goal === 'selimut') return perimeter * v('t');
        return v('a') * v('ta') + perimeter * v('t');
      }
      case 'limas': return goal === 'volume' ? v('s') ** 2 * v('t') / 3 : v('s') ** 2 + 2 * v('s') * Math.hypot(v('s') / 2, v('t'));
    }
  }
  throw new Error(`Geometri ${family}/${shape}/${goal} belum didukung verifier`);
}
function referenceDate(text) {
  const date = new Date(text);
  if (!Number.isFinite(date.getTime())) throw new Error('Tanggal referensi tidak valid');
  return date;
}
function referenceAddMonths(base, amount) {
  const date = new Date(base.getTime());
  const originalDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + amount);
  const last = new Date(date.getTime());
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(originalDay, last.getUTCDate()));
  return date;
}
function referenceCalendar(operation, context) {
  const dayMs = 86400000;
  if (operation === 'weekday') return referenceDate(context.date).getUTCDay();
  if (operation === 'date-diff') {
    const a = referenceDate(context.start), b = referenceDate(context.end);
    return Math.abs(Math.round((b.getTime() - a.getTime()) / dayMs));
  }
  if (operation === 'date-shift') {
    const base = referenceDate(context.base);
    const amount = Number(context.amount), sign = Number(context.sign);
    if (!Number.isSafeInteger(amount) || amount < 0 || ![-1, 1].includes(sign)) throw new Error('Parameter pergeseran tanggal tidak valid');
    let shifted;
    switch (String(context.unit)) {
      case 'hari': shifted = new Date(base.getTime() + sign * amount * dayMs); break;
      case 'minggu': shifted = new Date(base.getTime() + sign * amount * 7 * dayMs); break;
      case 'bulan': shifted = referenceAddMonths(base, sign * amount); break;
      case 'tahun': shifted = referenceAddMonths(base, sign * amount * 12); break;
      default: throw new Error('Satuan pergeseran tanggal tidak dikenal');
    }
    if (!Number.isFinite(shifted.getTime())) throw new Error('Tanggal hasil di luar kalender');
    return Math.round((shifted.getTime() - base.getTime()) / dayMs);
  }
  if (operation === 'age-years') {
    const birth = referenceDate(context.birth), today = referenceDate(context.today);
    if (birth > today) throw new Error('Tanggal lahir berada di masa depan');
    let years = today.getUTCFullYear() - birth.getUTCFullYear();
    // Match the documented solver policy: a 29-Feb anniversary clamps to 28-Feb
    // in non-leap years (the same rule used by referenceAddMonths).
    if (referenceAddMonths(birth, years * 12) > today) years--;
    return years;
  }
  throw new Error(`Operasi kalender ${operation} belum didukung verifier`);
}
const REFERENCE_UNIT_FACTORS = Object.freeze({
  panjang: { Mm:1e6, km:1000, hm:100, dam:10, m:1, dm:0.1, cm:0.01, mm:0.001, um:1e-6, nm:1e-9, mi:1609.344, yd:0.9144, ft:0.3048, in:0.0254 },
  massa: { ton:1000, kwintal:100, kg:1, hg:0.1, dag:0.01, g:0.001, mg:1e-6, lb:0.45359237, oz:0.028349523125 },
  waktu: { ms:0.001, detik:1, menit:60, jam:3600, hari:86400, minggu:604800, tahun:31557600 },
  sudut: { rad:1, deg:Math.PI/180, grad:Math.PI/200, putaran:2*Math.PI },
  luas: { m2:1, km2:1e6, cm2:1e-4, ha:1e4, are:100 },
  volume: { l:1, ml:0.001, m3:1000, cm3:0.001, gal:3.785411784, cup_us:0.2365882365 },
  kecepatan: { 'm/s':1, 'km/jam':1/3.6, mph:0.44704, knot:0.514444 },
  data: { bit:0.125, byte:1, kb:1024, mb:1048576, gb:1073741824, tb:1099511627776, kib:1024, mib:1048576, gib:1073741824, tib:1099511627776 },
  energi: { j:1, kj:1000, mj:1e6, mJ:1e-3, cal:4.184, kcal:4184, wh:3600, kwh:3.6e6, ev:1.602176634e-19 },
  daya: { w:1, kw:1000, mw:1e6, mW:1e-3, hp:745.6998715822702 },
  tekanan: { pa:1, kpa:1000, mpa:1e6, mPa:1e-3, bar:100000, mbar:100, atm:101325, mmhg:133.322387415, psi:6894.757293168 },
  gaya: { n:1, kn:1000, mn:1e6, mN:1e-3, dyn:1e-5, lbf:4.4482216152605 },
  frekuensi: { hz:1, khz:1e3, mhz:1e6, mHz:1e-3, ghz:1e9 },
});
function referenceUnitConversion(context) {
  const { category, from, to } = context;
  const value = Number(context.value);
  if (!Number.isFinite(value)) throw new Error('Nilai konversi bukan finite');
  if (category === 'suhu') {
    const toC = { c:x=>x, f:x=>(x-32)*5/9, k:x=>x-273.15, r:x=>x*5/4 };
    const fromC = { c:x=>x, f:x=>x*9/5+32, k:x=>x+273.15, r:x=>x*4/5 };
    if (!toC[from] || !fromC[to]) throw new Error('Skala suhu tidak dikenal');
    return fromC[to](toC[from](value));
  }
  const factors = REFERENCE_UNIT_FACTORS[category];
  if (!factors || !Object.prototype.hasOwnProperty.call(factors, from) || !Object.prototype.hasOwnProperty.call(factors, to)) throw new Error('Satuan konversi referensi tidak dikenal');
  return value * factors[from] / factors[to];
}
function referenceTrigonometry(context) {
  const aliases = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
  const fn = aliases[String(context.fn || '').toLowerCase()] || String(context.fn || '').toLowerCase();
  const x = Number(context.x), radians = Boolean(context.radians);
  if (!Number.isFinite(x)) throw new Error('Argumen trigonometri bukan finite');
  const angle = radians ? x : x * Math.PI / 180;
  switch (fn) {
    case 'sin': return Math.sin(angle);
    case 'cos': return Math.cos(angle);
    case 'tan': if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error('Tangen tidak terdefinisi'); return Math.tan(angle);
    case 'sec': if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error('Sekan tidak terdefinisi'); return 1 / Math.cos(angle);
    case 'csc': if (Math.abs(Math.sin(angle)) < 1e-12) throw new Error('Kosekan tidak terdefinisi'); return 1 / Math.sin(angle);
    case 'cot': if (Math.abs(Math.sin(angle)) < 1e-12) throw new Error('Kotangen tidak terdefinisi'); return Math.cos(angle) / Math.sin(angle);
    case 'asin': if (x < -1 || x > 1) throw new Error('Domain arcsin tidak valid'); { const v=Math.asin(x); return radians ? v : v*180/Math.PI; }
    case 'acos': if (x < -1 || x > 1) throw new Error('Domain arccos tidak valid'); { const v=Math.acos(x); return radians ? v : v*180/Math.PI; }
    case 'atan': { const v=Math.atan(x); return radians ? v : v*180/Math.PI; }
    default: throw new Error(`Fungsi trigonometri ${fn} belum didukung verifier`);
  }
}
function referenceAnnuity(context) {
  const principal = Number(context.principal), annualRate = Number(context.annualRate), payments = Number(context.payments);
  if (![principal, annualRate, payments].every(Number.isFinite) || principal <= 0 || annualRate < 0 || !Number.isSafeInteger(payments) || payments < 1) throw new Error('Parameter anuitas tidak valid');
  const monthlyRate = annualRate / 100 / 12;
  const raw = monthlyRate === 0
    ? principal / payments
    : principal * monthlyRate / (-Math.expm1(-payments * Math.log1p(monthlyRate)));
  if (!Number.isFinite(raw) || !Number.isFinite(raw * 100)) throw new Error('Cicilan anuitas di luar rentang referensi');
  return Math.round(raw * 100) / 100;
}

/* ------------------------------------------------------------------ referensi keuangan eksak
 * Pecahan BigInt {n, d} (d > 0). Sengaja tidak memakai kelas Decimal milik modul keuangan agar pembanding
 * tetap independen; hasil uang dibandingkan SAMA PERSIS dalam sen (tanpa toleransi floating point). */
const FIN_MAX_TEXT = 5000;
function finGcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; }
function finReduce(f) { const g = finGcd(f.n, f.d); return { n: f.n / g, d: f.d / g }; }
function finRational(value, label) {
  const text = String(value).trim();
  if (text.length > FIN_MAX_TEXT) throw new Error(`${label} terlalu panjang untuk verifier`);
  const m = text.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!m || (!m[2] && !m[3])) throw new Error(`${label} bukan bilangan desimal yang valid`);
  const frac = m[3] || '', exponent = Number(m[4] || 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > FIN_MAX_TEXT) throw new Error(`${label} memiliki eksponen di luar batas verifier`);
  let n = BigInt((m[2] || '0') + frac) * (m[1] === '-' ? -1n : 1n), d = 10n ** BigInt(frac.length);
  if (exponent > 0) n *= 10n ** BigInt(exponent); else if (exponent < 0) d *= 10n ** BigInt(-exponent);
  return finReduce({ n, d });
}
const finMul = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
const finAdd = (a, b) => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
const finSub = (a, b) => ({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
const finPercent = (rate) => ({ n: rate.n, d: rate.d * 100n });
const finFromCents = (cents) => ({ n: cents, d: 100n });
const FIN_ONE = { n: 1n, d: 1n };
/** Sen (BigInt), pembulatan setengah ke atas; hanya nilai non-negatif yang bermakna untuk nota. */
function finCents(value) {
  if (value.n < 0n) throw new Error('Nilai uang negatif tidak didukung verifier keuangan');
  return (2n * value.n * 100n + value.d) / (2n * value.d);
}
function referenceFinanceExact(context) {
  const operation = String(context.operation || '');
  const rational = (key) => {
    const value = finRational(context[key], key);
    if (value.n < 0n) throw new Error(`${key} tidak boleh negatif`);
    return value;
  };
  switch (operation) {
    case 'tax-only': return { cents: finCents(finMul(rational('price'), finPercent(rational('taxRate')))) };
    case 'tax-total': {
      const price = rational('price');
      const tax = finCents(finMul(price, finPercent(rational('taxRate'))));
      return { cents: finCents(finAdd(price, finFromCents(tax))) };
    }
    case 'discount': {
      const price = rational('price'), rate = rational('discountRate');
      if (rate.n > 100n * rate.d) throw new Error('Diskon di atas 100%');
      const cut = finCents(finMul(price, finPercent(rate)));
      return { cents: finCents(finSub(price, finFromCents(cut))) };
    }
    case 'discount-then-tax': {
      const price = rational('price'), discountRate = rational('discountRate'), taxRate = rational('taxRate');
      if (discountRate.n > 100n * discountRate.d) throw new Error('Diskon di atas 100%');
      const cut = finCents(finMul(price, finPercent(discountRate)));
      const discounted = finCents(finSub(price, finFromCents(cut)));
      const tax = finCents(finMul(finFromCents(discounted), finPercent(taxRate)));
      return { cents: finCents(finAdd(finFromCents(discounted), finFromCents(tax))), assumptions: { order: 'discount-then-tax', taxBase: 'post-discount-price' } };
    }
    case 'discount-tiered': {
      const price = rational('price');
      const rates = Array.isArray(context.discountRates) ? context.discountRates.map((value) => finRational(value, 'discountRate')) : [];
      if (rates.length < 2 || rates.length > 10 || rates.some(rate => rate.n < 0n || rate.n > 100n * rate.d)) throw new Error('Diskon bertingkat tidak valid');
      let cents = finCents(price);
      for (const rate of rates) {
        const cut = finCents(finMul(finFromCents(cents), finPercent(rate)));
        cents = finCents(finSub(finFromCents(cents), finFromCents(cut)));
      }
      return { cents, assumptions: { order: 'sequential', discounts: rates.length } };
    }
    case 'price-change-sequence': {
      const price = rational('price');
      const changes = Array.isArray(context.changes) ? context.changes : [];
      if (changes.length < 2 || changes.length > 10) throw new Error('Urutan perubahan harga tidak valid');
      let cents = finCents(price);
      for (const item of changes) {
        const rate = finRational(item.rate, 'rate');
        if (rate.n < 0n || (item.direction === 'turun' && rate.n > 100n * rate.d) || !['naik', 'turun'].includes(item.direction)) throw new Error('Tahap perubahan harga tidak valid');
        const delta = finCents(finMul(finFromCents(cents), finPercent(rate)));
        cents = item.direction === 'naik' ? cents + delta : cents - delta;
      }
      return { cents, assumptions: { order: 'sequential' } };
    }
    case 'tax-inclusive': {
      const gross = rational('gross'), rate = rational('taxRate');
      const factor = { n: 100n * rate.d, d: 100n * rate.d + rate.n };
      if (gross.n < 0n || rate.n < 0n) throw new Error('Harga termasuk pajak/tarif tidak valid');
      return { cents: finCents(finMul(gross, factor)), assumptions: { interpretation: 'gross-includes-tax' } };
    }
    case 'down-payment': {
      const total = rational('total'), rate = rational('downPaymentRate');
      if (rate.n > 100n * rate.d) throw new Error('Persentase DP di atas 100%');
      const totalCents = finCents(total);
      const down = finCents(finMul(finFromCents(totalCents), finPercent(rate)));
      return { cents: totalCents - down, assumptions: { result: 'remaining-balance', downPaymentCents: String(down) } };
    }
    case 'simple-interest': {
      const principal = rational('principal'), rate = rational('annualRate'), years = rational('years');
      return { cents: finCents(finMul(principal, finAdd(FIN_ONE, finMul(finPercent(rate), years)))) };
    }
    case 'compound-interest': {
      const principal = rational('principal'), rate = rational('annualRate'), years = rational('years');
      const base = finReduce(finAdd(FIN_ONE, finPercent(rate)));
      if (years.d !== 1n) {
        // Lama investasi pecahan: pangkat tak rasional → referensi floating point (≈15 digit), bukan perbandingan sen eksak.
        const value = Number(principal.n) / Number(principal.d) * Math.pow(Number(base.n) / Number(base.d), Number(years.n) / Number(years.d));
        if (!Number.isFinite(value)) throw new Error('Nilai akhir di luar rentang referensi');
        return { approx: Math.round(value * 100) / 100 };
      }
      if (years.n > 100000n) throw new Error('Lama investasi di luar batas verifier eksak');
      const t = Number(years.n);
      if ((base.n.toString().length + base.d.toString().length) * t > config.get().limits.bigIntDigits) throw new Error('Pangkat majemuk melewati batas digit verifier');
      return { cents: finCents(finMul(principal, { n: base.n ** years.n, d: base.d ** years.n })) };
    }
    case 'annuity': {
      const principal = rational('principal'), rate = rational('annualRate');
      const payments = Number(context.payments);
      if (!Number.isSafeInteger(payments) || payments < 1 || principal.n === 0n) throw new Error('Parameter anuitas tidak valid');
      if (payments > 1200) return { approx: referenceAnnuity({ principal: Number(principal.n) / Number(principal.d), annualRate: Number(rate.n) / Number(rate.d), payments }) };
      const i = { n: rate.n, d: rate.d * 1200n }; // bunga tahunan (%) → per bulan (pecahan)
      const count = BigInt(payments);
      if (i.n === 0n) return { cents: finCents({ n: principal.n, d: principal.d * count }) };
      const growth = (i.d + i.n) ** count, base = i.d ** count;
      return { cents: finCents({ n: principal.n * i.n * growth, d: principal.d * i.d * (growth - base) }) };
    }
    default: throw new Error(`Operasi keuangan ${operation || '(kosong)'} belum didukung verifier`);
  }
}

function referenceWordProblem(operation, p) {
  const n = key => { const value = Number(p[key]); if (!Number.isFinite(value)) throw new Error(`Givens ${key} tidak valid`); return value; };
  switch (operation) {
    case 'ratio-share': { const a=n('a'), b=n('b'), total=n('total'), pick=String(p.pick); if (a < 0 || b < 0 || a+b <= 0 || total < 0) throw new Error('Rasio tidak valid'); return total * (pick === 'b' ? b : a) / (a+b); }
    case 'pythagoras-hypotenuse': return Math.hypot(n('a'), n('b'));
    case 'pythagoras-leg': { const c=n('c'), a=n('a'); if (c <= a || a < 0) throw new Error('Sisi miring harus lebih panjang dari sisi tegak'); return Math.sqrt((c-a)*(c+a)); }
    case 'circle-area': return n('pi') * n('r') * n('r');
    case 'circle-circumference': return 2 * n('pi') * n('r');
    case 'map-real-km': return n('mapCm') * n('scale') / 100000;
    case 'map-distance-cm': return n('realKm') * 100000 / n('scale');
    case 'travel-time': return n('distance') / n('speed');
    case 'travel-distance': return n('speed') * n('time');
    case 'travel-speed': return n('distance') / n('time');
    case 'purchase-total': return n('quantity') * n('unitPrice');
    case 'work-together': return n('a') * n('b') / (n('a') + n('b'));
    case 'meeting-time': return n('distance') / (n('v1') + n('v2'));
    case 'kpk-story': {
      const gcd = (a,b) => { while (b) [a,b] = [b,a%b]; return Math.abs(a); };
      return p.values.map(Number).reduce((a,b) => Math.abs(a / gcd(a,b) * b));
    }
    case 'fpb-story': {
      const gcd = (a,b) => { while (b) [a,b] = [b,a%b]; return Math.abs(a); };
      return gcd(n('a'),n('b'));
    }
    case 'flow-time': return n('volume') / n('rate');
    case 'percent-of': return n('total') * n('percent') / 100;
    case 'percent-change-absolute': return Math.abs((n('after') - n('before')) / n('before') * 100);
    case 'percent-part': return n('part') / n('total') * 100;
    case 'ratio-number-of-groups': return n('total') / (n('a') + n('b')) * (String(p.pick) === 'b' ? n('b') : n('a'));
    default: throw new Error(`Operasi soal cerita ${operation} belum didukung verifier`);
  }
}

function bigintDigits(value) {
  const digits = (value < 0n ? -value : value).toString().length;
  if (digits > config.get().limits.bigIntDigits) throw new Error('Hasil BigInt melewati batas digit verifier');
  return value;
}
function evaluateIntegerReferenceAst(node) {
  switch (node && node.type) {
    case 'NumberLiteral': {
      const raw = String(node.raw ?? '');
      if (node.unit || !/^\d+$/.test(raw)) throw new Error('AST bukan ekspresi integer murni');
      return bigintDigits(BigInt(raw));
    }
    case 'UnaryExpression': {
      const value = evaluateIntegerReferenceAst(node.argument);
      if (node.operator === '-') return -value;
      if (node.operator === '+') return value;
      throw new Error(`Operator unary ${node.operator} tidak didukung untuk BigInt`);
    }
    case 'BinaryExpression': {
      const a = evaluateIntegerReferenceAst(node.left);
      const b = evaluateIntegerReferenceAst(node.right);
      if (node.operator === '+') return bigintDigits(a + b);
      if (node.operator === '-') return bigintDigits(a - b);
      if (node.operator === '*') return bigintDigits(a * b);
      if (node.operator === '%') {
        if (b === 0n) throw new Error('Modulo dengan nol');
        return bigintDigits(((a % (b < 0n ? -b : b)) + (b < 0n ? -b : b)) % (b < 0n ? -b : b));
      }
      if (node.operator === '^') {
        if (b < 0n || b > 10000n) throw new Error('Eksponen integer di luar batas verifier');
        if (a !== 0n && a !== 1n && a !== -1n) {
          const minDigits = BigInt(Math.max(0, (a < 0n ? -a : a).toString().length - 1)) * b + 1n;
          if (minDigits > BigInt(config.get().limits.bigIntDigits)) throw new Error('Hasil pangkat melewati batas digit verifier');
        }
        return bigintDigits(a ** b);
      }
      throw new Error(`Operator ${node.operator} belum didukung verifier integer`);
    }
    case 'FunctionCall': {
      const args = node.args.map(evaluateIntegerReferenceAst);
      const gcd = (x, y) => { x = x < 0n ? -x : x; y = y < 0n ? -y : y; while (y) [x, y] = [y, x % y]; return x; };
      if (node.name === 'sum') return bigintDigits(args.reduce((a, b) => a + b, 0n));
      if (node.name === 'abs' && args.length === 1) return args[0] < 0n ? -args[0] : args[0];
      if (node.name === 'sign' && args.length === 1) return args[0] > 0n ? 1n : args[0] < 0n ? -1n : 0n;
      if (node.name === 'min' && args.length >= 1) return args.reduce((a, b) => (b < a ? b : a));
      if (node.name === 'max' && args.length >= 1) return args.reduce((a, b) => (b > a ? b : a));
      if (node.name === 'gcd' && args.length >= 2) return args.reduce(gcd);
      if (node.name === 'lcm' && args.length >= 2) return args.reduce((a, b) => a === 0n || b === 0n ? 0n : bigintDigits((a / gcd(a, b)) * b));
      if (node.name === 'fact' && args.length === 1) {
        if (args[0] < 0n || args[0] > BigInt(config.get().limits.bigIntFactorial || 10000)) throw new Error('Argumen faktorial di luar batas verifier');
        let result = 1n; for (let i = 2n; i <= args[0]; i++) result = bigintDigits(result * i); return result;
      }
      if (node.name === 'comb' && args.length === 2) {
        const [n, k] = args;
        if (n < 0n || k < 0n || k > n) throw new Error('Argumen kombinasi tidak valid');
        const count = k > n - k ? n - k : k;
        if (count > BigInt(config.get().limits.bigIntFactorial || 10000)) throw new Error('Langkah kombinasi melewati batas verifier');
        let value = 1n; for (let i = 1n; i <= count; i++) value = bigintDigits(value * (n - count + i) / i); return value;
      }
      if (node.name === 'perm' && args.length === 2) {
        const [n, k] = args;
        if (n < 0n || k < 0n || k > n || k > BigInt(config.get().limits.bigIntFactorial || 10000)) throw new Error('Argumen permutasi tidak valid atau melewati batas verifier');
        let value = 1n; for (let i = 0n; i < k; i++) value = bigintDigits(value * (n - i)); return value;
      }
      if (node.name === 'fib' && args.length === 1) {
        const n = args[0]; if (n < 0n || n > 5000n) throw new Error('Indeks Fibonacci di luar batas verifier');
        let a = 0n, b = 1n; for (let i = 0n; i < n; i++) { [a, b] = [b, bigintDigits(a + b)]; } return a;
      }
      if (node.name === 'pow' && args.length === 2) {
        const [base, exponent] = args;
        if (exponent < 0n || exponent > 10000n) throw new Error('Eksponen integer di luar batas verifier');
        if (base !== 0n && base !== 1n && base !== -1n) {
          const minDigits = BigInt(Math.max(0, (base < 0n ? -base : base).toString().length - 1)) * exponent + 1n;
          if (minDigits > BigInt(config.get().limits.bigIntDigits)) throw new Error('Hasil pangkat melewati batas digit verifier');
        }
        return bigintDigits(base ** exponent);
      }
      throw new Error(`Fungsi ${node.name} belum didukung verifier integer`);
    }
    default: throw new Error(`Bentuk AST ${node && node.type} bukan ekspresi integer yang didukung`);
  }
}
function rationalPair(n, d = 1n) {
  if (d === 0n) throw new Error('Penyebut rasional tidak boleh nol');
  if (d < 0n) { n = -n; d = -d; }
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
  const g = gcd(n, d);
  return { n: bigintDigits(n / g), d: bigintDigits(d / g) };
}
function evaluateRationalReferenceAst(node) {
  switch (node && node.type) {
    case 'NumberLiteral': {
      if (node.unit) throw new Error('Satuan tidak termasuk aritmetika rasional murni');
      const raw = String(node.raw ?? '');
      const match = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
      if (!match) throw new Error('Literal rasional tidak didukung');
      const fraction = match[3] || '';
      const numerator = BigInt(`${match[1]}${match[2]}${fraction}`);
      return rationalPair(numerator, 10n ** BigInt(fraction.length));
    }
    case 'UnaryExpression': {
      const value = evaluateRationalReferenceAst(node.argument);
      return node.operator === '-' ? rationalPair(-value.n, value.d) : node.operator === '+' ? value : (() => { throw new Error('Operator unary rasional tidak didukung'); })();
    }
    case 'BinaryExpression': {
      const a = evaluateRationalReferenceAst(node.left), b = evaluateRationalReferenceAst(node.right);
      if (node.operator === '+') return rationalPair(a.n * b.d + b.n * a.d, a.d * b.d);
      if (node.operator === '-') return rationalPair(a.n * b.d - b.n * a.d, a.d * b.d);
      if (node.operator === '*') return rationalPair(a.n * b.n, a.d * b.d);
      if (node.operator === '/') return rationalPair(a.n * b.d, a.d * b.n);
      if (node.operator === '^') {
        if (b.d !== 1n || b.n < -128n || b.n > 128n) throw new Error('Pangkat rasional harus integer dalam rentang -128..128');
        if (b.n >= 0n) return rationalPair(a.n ** b.n, a.d ** b.n);
        if (a.n === 0n) throw new Error('Nol tidak dapat dipangkatkan dengan eksponen negatif');
        return rationalPair(a.d ** (-b.n), a.n ** (-b.n));
      }
      throw new Error(`Operator ${node.operator} tidak didukung pada verifier rasional`);
    }
    case 'FunctionCall': {
      if (node.name !== 'abs' || node.args.length !== 1) throw new Error(`Fungsi ${node.name} tidak didukung pada verifier rasional`);
      const value = evaluateRationalReferenceAst(node.args[0]);
      return rationalPair(value.n < 0n ? -value.n : value.n, value.d);
    }
    default: throw new Error(`Bentuk AST ${node && node.type} bukan ekspresi rasional yang didukung`);
  }
}
function estimatePolynomialDegree(node, variable = 'x') {
  if (!node) return null;
  if (node.type === 'NumberLiteral') return node.unit ? null : 0;
  if (node.type === 'Variable') return node.name.toLowerCase() === variable.toLowerCase() ? 1 : (['pi', 'e', 'tau'].includes(node.name.toLowerCase()) ? 0 : null);
  if (node.type === 'UnaryExpression') return estimatePolynomialDegree(node.argument, variable);
  if (node.type === 'Equation') {
    const left = estimatePolynomialDegree(node.left, variable), right = estimatePolynomialDegree(node.right, variable);
    return left === null || right === null ? null : Math.max(left, right);
  }
  if (node.type === 'BinaryExpression') {
    const left = estimatePolynomialDegree(node.left, variable), right = estimatePolynomialDegree(node.right, variable);
    if (left === null || right === null) return null;
    if (node.operator === '+' || node.operator === '-') return Math.max(left, right);
    if (node.operator === '*') return left + right;
    if (node.operator === '/') return right === 0 ? left : null;
    if (node.operator === '^' && node.right.type === 'NumberLiteral' && /^\d+$/.test(String(node.right.raw || ''))) {
      const exponent = Number(node.right.raw);
      return Number.isSafeInteger(exponent) && exponent <= 100 ? left * exponent : null;
    }
    return null;
  }
  return null;
}

function polynomialCoefficients(node, variable = 'x') {
  const constant = value => Number.isFinite(value) ? [value, 0, 0] : null;
  const add = (a, b, sign = 1) => a && b ? a.map((value, index) => value + sign * b[index]) : null;
  const multiply = (a, b) => {
    if (!a || !b) return null;
    const out = [0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out[i + j] += a[i] * b[j];
    if (out.slice(3).some(value => value !== 0)) return null;
    return out.slice(0, 3).every(Number.isFinite) ? out.slice(0, 3) : null;
  };
  const scale = (a, factor) => a && Number.isFinite(factor) ? a.map(value => value * factor) : null;
  switch (node && node.type) {
    case 'NumberLiteral':
      return node.unit ? null : constant(Number(node.raw));
    case 'Variable': {
      const name = String(node.name || '').toLowerCase();
      if (name === String(variable).toLowerCase()) return [0, 1, 0];
      if (name === 'pi') return constant(Math.PI);
      if (name === 'e') return constant(Math.E);
      if (name === 'tau') return constant(2 * Math.PI);
      return null;
    }
    case 'UnaryExpression': {
      const value = polynomialCoefficients(node.argument, variable);
      return node.operator === '-' ? scale(value, -1) : node.operator === '+' ? value : null;
    }
    case 'Equation': {
      const left = polynomialCoefficients(node.left, variable);
      const right = polynomialCoefficients(node.right, variable);
      return add(left, right, -1);
    }
    case 'BinaryExpression': {
      const left = polynomialCoefficients(node.left, variable);
      const right = polynomialCoefficients(node.right, variable);
      if (!left || !right) return null;
      if (node.operator === '+') return add(left, right);
      if (node.operator === '-') return add(left, right, -1);
      if (node.operator === '*') return multiply(left, right);
      if (node.operator === '/') {
        if (right[1] !== 0 || right[2] !== 0 || right[0] === 0) return null;
        return scale(left, 1 / right[0]);
      }
      if (node.operator === '^' && right[1] === 0 && right[2] === 0 && Number.isInteger(right[0]) && right[0] >= 0 && right[0] <= 2) {
        let value = [1, 0, 0];
        for (let i = 0; i < right[0]; i++) value = multiply(value, left);
        return value;
      }
      return null;
    }
    default: return null;
  }
}
/** Polinomial ≤2 bersuku besar: sisa sebesar galat pembulatan suku-sukunya bukan berarti akarnya salah. */
function withinRoundoff(ast, variable, root, compared) {
  const l = polynomialCoefficients(ast.left, variable), r = polynomialCoefficients(ast.right, variable);
  if (!l || !r) return compared;
  const scale = [0, 1, 2].reduce((sum, k) => sum + (Math.abs(l[k] || 0) + Math.abs(r[k] || 0)) * Math.abs(root) ** k, 0);
  const limit = Math.max(compared.limit, 8 * Number.EPSILON * scale);
  return Number.isFinite(limit) && compared.residual <= limit ? { ...compared, limit, ok: true } : compared;
}
function expectedPolynomialRoots(coefficients) {
  if (!Array.isArray(coefficients) || coefficients.length !== 3 || coefficients.some(value => !Number.isFinite(value))) return null;
  const [c, b, a] = coefficients;
  if (a === 0 && b === 0) return null;
  if (a === 0) {
    const root = -c / b;
    return Number.isFinite(root) ? { degree: 1, real: [root], complex: [{ re: root, im: 0 }] } : null;
  }
  const discriminant = b * b - 4 * a * c;
  if (!Number.isFinite(discriminant)) return null;
  const epsilon = Number.EPSILON * 16 * Math.max(Number.MIN_VALUE, Math.abs(b * b), Math.abs(4 * a * c));
  if (discriminant < -epsilon) {
    const re = -b / (2 * a), im = Math.sqrt(-discriminant) / (2 * Math.abs(a));
    return [re, im].every(Number.isFinite) ? { degree: 2, real: [], complex: [{ re, im }, { re, im: -im }] } : null;
  }
  if (Math.abs(discriminant) <= epsilon) {
    const root = -b / (2 * a);
    return Number.isFinite(root) ? { degree: 2, real: [root], complex: [{ re: root, im: 0 }] } : null;
  }
  const squareRoot = Math.sqrt(discriminant);
  const q = -0.5 * (b + (b < 0 ? -squareRoot : squareRoot));
  const roots = q === 0 ? [(-b - squareRoot) / (2 * a), (-b + squareRoot) / (2 * a)] : [q / a, c / q];
  const unique = [...new Set(roots)].sort((x, y) => x - y);
  return unique.every(Number.isFinite) ? { degree: 2, real: unique, complex: unique.map(re => ({ re, im: 0 })) } : null;
}
function compareRealRootSets(actual, expected, tolerance = POLICY.verifier.rootSet) {
  const a = actual.map(numeric).sort((x, y) => x - y);
  const e = expected.slice().sort((x, y) => x - y);
  if (a.length !== e.length) return { ok: false, residual: null, limit: tolerance, reason: `Jumlah akar berbeda: ditemukan ${a.length}, referensi ${e.length}` };
  let residual = 0, limit = tolerance;
  for (let i = 0; i < a.length; i++) {
    const allowed = Math.max(tolerance, tolerance * Math.max(1, Math.abs(a[i]), Math.abs(e[i])));
    const delta = Math.abs(a[i] - e[i]);
    residual = Math.max(residual, delta); limit = Math.max(limit, allowed);
    if (delta > allowed) return { ok: false, residual, limit, reason: `Akar ${a[i]} tidak cocok dengan referensi ${e[i]}` };
  }
  return { ok: true, residual, limit, reason: 'Seluruh akar real cocok dengan himpunan akar kuadrat independen' };
}
function compareComplexRootSets(actual, expected, tolerance = POLICY.verifier.rootSet) {
  const sort = roots => roots.slice().sort((a, b) => a.re - b.re || a.im - b.im);
  const a = sort(actual), e = sort(expected);
  if (a.length !== e.length) return { ok: false, residual: null, limit: tolerance, reason: `Jumlah akar kompleks berbeda: ditemukan ${a.length}, referensi ${e.length}` };
  let residual = 0, limit = tolerance;
  for (let i = 0; i < a.length; i++) {
    const delta = Math.hypot(a[i].re - e[i].re, a[i].im - e[i].im);
    const allowed = Math.max(tolerance, tolerance * Math.max(1, Math.hypot(a[i].re, a[i].im), Math.hypot(e[i].re, e[i].im)));
    residual = Math.max(residual, delta); limit = Math.max(limit, allowed);
    if (delta > allowed) return { ok: false, residual, limit, reason: 'Akar kompleks tidak cocok dengan himpunan akar referensi' };
  }
  return { ok: true, residual, limit, reason: 'Seluruh akar kompleks cocok dengan himpunan akar independen' };
}

function verify(input = {}) {
  const started = Date.now();
  const timeout = config.get().limits.verifierTimeoutMs || 1500;
  const kind = String(input.kind || '');
  const context = input.context || {};
  const toleranceCandidate = context.tolerance || {
    absolute: context.absoluteTolerance === undefined ? absTol : context.absoluteTolerance,
    relative: context.relativeTolerance === undefined ? relTol : context.relativeTolerance,
  };
  const normalizedTolerance = verificationPolicy.normalizeTolerance(toleranceCandidate);
  if (!normalizedTolerance.ok) {
    return result(STATUS.UNVERIFIED, 'invalid-tolerance-policy', null, null, normalizedTolerance.reason);
  }
  const tolerance = normalizedTolerance.value;
  try {
    let out;
    if (kind === 'range' || kind === 'bounded-value') {
      const answer = Array.isArray(input.answer) ? input.answer : [input.answer];
      const checked = verificationPolicy.checkRange(answer, context.range || context, tolerance);
      if (!checked.bounds) {
        return result(STATUS.UNVERIFIED, 'independent-range-check', null, tolerance, checked.reason);
      }
      out = result(checked.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-range-invariant', checked.residual, checked.limit,
        checked.ok ? checked.reason : `${checked.reason} Batas yang diizinkan: ${checked.bounds.min ?? '−∞'} sampai ${checked.bounds.max ?? '+∞'}.`);
      out.checked = checked.checked;
      out.range = checked.bounds;
      out.violations = checked.violations;
    } else if (kind === 'limit-infinity') {
      const expression = String(context.expression || '');
      const variable = String(context.variable || 'x');
      const sign = context.sign === -1 ? -1 : 1;
      if (!expression || !/^[a-z_]\w*$/i.test(variable)) return result(STATUS.UNVERIFIED, 'independent-limit-input', null, tolerance, 'Ekspresi limit atau nama variabel tidak valid');
      const ast = parseExpression(expression);
      const magnitudes = [1e4, 1e6, 1e8, 1e10];
      const samples = magnitudes.map(magnitude => evaluateReference(ast, { variables: { [variable]: sign * magnitude }, angle: context.angle || 'rad' }));
      if (samples.some(value => !finite(value))) return result(STATUS.UNVERIFIED, 'independent-limit-sampling', null, tolerance, 'Sampel limit tak hingga tidak finite');
      const expected = samples[samples.length - 1];
      const stability = Math.abs(samples[samples.length - 1] - samples[samples.length - 2]);
      const actual = numeric(input.answer);
      if (!finite(actual)) return result(STATUS.UNVERIFIED, 'independent-limit-sampling', null, tolerance, 'Hasil limit bukan bilangan finite');
      const residual = Math.abs(expected - actual);
      const limit = Math.max(context.absoluteTolerance || 5e-7, (context.relativeTolerance || 1e-7) * Math.max(1, Math.abs(expected), Math.abs(actual)), stability * 5);
      const stable = stability <= Math.max(1e-6, Math.abs(expected) * 1e-6);
      out = result(stable && residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'independent-large-argument-sampling', residual, limit, stable && residual <= limit ? 'Limit cocok dengan sampel referensi pada empat skala besar' : 'Sampel limit tak hingga belum stabil atau tidak cocok');
      out.referenceSamples = samples.length;
    } else if (kind === 'integer-prime') {
      const raw = String(context.n ?? '');
      if (!/^\d+$/.test(raw) || raw.length > 13) throw new Error('Parameter prima tidak valid atau di luar batas verifier');
      const n = BigInt(raw);
      if (n > 1000000000000n) throw new Error('Uji prima referensi dibatasi sampai 10^12');
      let prime = n >= 2n;
      if (prime && n % 2n === 0n) prime = n === 2n;
      if (prime && n % 3n === 0n) prime = n === 3n;
      for (let d = 5n; prime && d * d <= n; d += 6n) {
        if (n % d === 0n || n % (d + 2n) === 0n) prime = false;
      }
      const expected = prime ? 1 : 0;
      const actual = numeric(input.answer);
      if (![actual, expected].every(Number.isFinite)) return result(STATUS.UNVERIFIED, 'independent-primality-trial-division', null, 0, 'Hasil uji prima bukan angka finite');
      const ok = actual === expected;
      out = result(ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-primality-trial-division', ok ? 0 : 1, 0, ok ? 'Status prima cocok dengan uji pembagi independen sampai akar kuadrat' : 'Status prima tidak cocok dengan uji pembagi independen');
    } else if (kind === 'integer-expression') {
      const expected = evaluateIntegerReferenceAst(input.ast);
      const actualText = String(input.answer);
      if (!/^-?\d+$/.test(actualText)) return result(STATUS.UNVERIFIED, 'independent-bigint-expression', null, 0, 'Jawaban integer tidak memiliki representasi desimal yang valid');
      const actual = BigInt(actualText);
      const ok = actual === expected;
      out = result(ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-bigint-expression', ok ? 0 : 1, 0, ok ? 'Ekspresi integer cocok dengan evaluator BigInt independen' : `Hasil berbeda dari referensi BigInt (${expected})`);
    } else if (kind === 'rational-expression') {
      const expected = evaluateRationalReferenceAst(input.ast);
      const answer = rationalPair(BigInt(context.answerNumerator), BigInt(context.answerDenominator));
      const ok = answer.n === expected.n && answer.d === expected.d;
      out = result(ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-rational-expression', ok ? 0 : 1, 0, ok ? `Nilai rasional eksak cocok: ${expected.n}/${expected.d}` : `Pecahan berbeda dari referensi eksak (${expected.n}/${expected.d})`);
      out.exact = { numerator: expected.n.toString(), denominator: expected.d.toString() };
    } else if (kind === 'integer-sequence' || kind === 'integer-combinatorics'  || kind === 'integer-discrete' || kind === 'integer-remainder' || kind === 'integer-factorization' || kind === 'integer-divisors' || kind === 'integer-fibonacci' || kind === 'integer-factorial' || kind === 'integer-base') {
      const asBigInt = (value, label) => {
        if (!/^-?\d+$/.test(String(value))) throw new Error(`${label} bukan integer desimal yang valid`);
        const parsed = BigInt(value);
        if (parsed.toString().replace('-', '').length > config.get().limits.bigIntDigits) throw new Error(`${label} melewati batas digit verifier`);
        return parsed;
      };
      const safePower = (base, exponent) => {
        if (exponent < 0n || exponent > 2000n) throw new Error('Eksponen sequence di luar batas verifier');
        if (base === 0n || base === 1n || base === -1n || exponent === 0n) return base ** exponent;
        const digits = (base < 0n ? -base : base).toString().length;
        const maxDigits = BigInt(config.get().limits.bigIntDigits);
        if (BigInt(Math.max(0, digits - 1)) * exponent + 1n > maxDigits) throw new Error('Hasil pangkat melewati batas digit verifier');
        const value = base ** exponent;
        if ((value < 0n ? -value : value).toString().length > Number(maxDigits)) throw new Error('Hasil pangkat melewati batas digit verifier');
        return value;
      };
      const answer = asBigInt(input.answer, 'Jawaban');
      let expected;
      let extraCheck = true;
      let method = 'independent-bigint-reference';
      let detail = 'Hasil cocok dengan rumus referensi BigInt independen';
      if (kind === 'integer-remainder') {
        const a = asBigInt(context.a, 'Bilangan yang dibagi'), b = asBigInt(context.b, 'Pembagi');
        if (b === 0n) throw new Error('Pembagi nol tidak valid');
        const modulus = b < 0n ? -b : b;
        expected = ((a % modulus) + modulus) % modulus;
        method = 'independent-euclidean-remainder';
        detail = 'Sisa Euclidean cocok dengan perhitungan BigInt independen';
      } else if (kind === 'integer-discrete') {
        const a = asBigInt(context.a, 'a'), b = asBigInt(context.b, 'b');
        const operation = String(context.operation || '');
        const gcd = (x, y) => { x = x < 0n ? -x : x; y = y < 0n ? -y : y; while (y) [x, y] = [y, x % y]; return x; };
        if (operation === 'gcd') expected = gcd(a, b);
        else if (operation === 'lcm') expected = (a === 0n || b === 0n) ? 0n : (a / gcd(a, b) * b < 0n ? -(a / gcd(a, b) * b) : a / gcd(a, b) * b);
        else throw new Error('Operasi bilangan diskrit tidak didukung verifier');
        method = `independent-bigint-${operation}`;
        detail = `${operation.toUpperCase()} cocok dengan algoritma Euclid referensi independen`;
      } else if (kind === 'integer-factorization' || kind === 'integer-divisors') {
        const n = asBigInt(context.n, 'Bilangan');
        if (n < 1n || n > 1000000000000n) throw new Error('Faktorisasi/faktor dibatasi untuk 1 ≤ n ≤ 10^12');
        const factors = [];
        let remaining = n;
        for (let d = 2n; d * d <= remaining; d += d === 2n ? 1n : 2n) {
          if (remaining % d !== 0n) continue;
          let exponent = 0;
          while (remaining % d === 0n) { remaining /= d; exponent++; }
          factors.push([d, exponent]);
        }
        if (remaining > 1n) factors.push([remaining, 1]);
        if (kind === 'integer-factorization') {
          const supplied = Array.isArray(context.factors) ? context.factors.map(pair => [asBigInt(pair[0], 'Faktor prima'), Number(pair[1])]) : [];
          extraCheck = supplied.length === factors.length && supplied.every((pair, i) => pair[0] === factors[i][0] && pair[1] === factors[i][1]);
          expected = n;
          method = 'independent-prime-factorization-trial-division';
          detail = 'Hasil dan daftar faktor prima cocok dengan faktorisasi trial-division independen';
        } else {
          const divisors = [];
          for (let d = 1n; d * d <= n; d++) if (n % d === 0n) { divisors.push(d); if (d * d !== n) divisors.push(n / d); }
          divisors.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
          const supplied = Array.isArray(context.divisors) ? context.divisors.map(v => asBigInt(v, 'Faktor')) : [];
          extraCheck = supplied.length === divisors.length && supplied.every((value, i) => value === divisors[i]);
          expected = BigInt(divisors.length);
          method = 'independent-positive-divisors-enumeration';
          detail = 'Jumlah dan daftar faktor cocok dengan enumerasi pembagi independen';
        }
      } else if (kind === 'integer-base') {
        const from = Number(context.from), to = Number(context.to);
        if (![2, 8, 10, 16].includes(from) || ![2, 8, 10, 16].includes(to)) throw new Error('Basis konversi tidak didukung verifier');
        const text = String(context.sourceText || '').toLowerCase();
        const digits = text.replace(/^[+-]/, '');
        if (!digits || digits.length > config.get().limits.bigIntDigits || !/^[0-9a-f]+$/.test(digits)) throw new Error('Digit sumber konversi tidak valid');
        expected = 0n;
        for (const char of digits) {
          const digit = parseInt(char, 16);
          if (digit >= from) throw new Error(`Digit ${char} tidak valid pada basis ${from}`);
          expected = expected * BigInt(from) + BigInt(digit);
          if (expected.toString().length > config.get().limits.bigIntDigits) throw new Error('Hasil konversi melewati batas digit verifier');
        }
        if (text.startsWith('-')) expected = -expected;
        const rendered = expected.toString(to).toUpperCase();
        extraCheck = rendered === String(context.output || '').toUpperCase();
      } else if (kind === 'integer-fibonacci') {
        const n = asBigInt(context.n, 'Indeks Fibonacci');
        if (n < 0n || n > 5000n) throw new Error('Indeks Fibonacci di luar batas verifier (0–5000)');
        let a = 0n, b = 1n;
        for (let i = 0n; i < n; i++) {
          [a, b] = [b, a + b];
          if (a.toString().length > config.get().limits.bigIntDigits) throw new Error('Hasil Fibonacci melewati batas digit verifier');
        }
        expected = a;
      } else if (kind === 'integer-factorial') {
        const n = asBigInt(context.n, 'Argumen faktorial');
        const max = BigInt(config.get().limits.bigIntFactorial || 10000);
        if (n < 0n || n > max) throw new Error('Argumen faktorial di luar batas verifier');
        expected = 1n;
        for (let i = 2n; i <= n; i++) {
          expected *= i;
          if (expected.toString().length > config.get().limits.bigIntDigits) throw new Error('Hasil faktorial melewati batas digit verifier');
        }
      } else if (kind === 'integer-sequence') {
        const operation = String(context.operation || '');
        const first = asBigInt(context.first, 'Suku pertama');
        const n = asBigInt(context.n, 'Indeks suku');
        if (n < 1n || n > 2000n) throw new Error('Indeks suku di luar batas verifier (1–2000)');
        if (operation === 'arithmetic-term' || operation === 'arithmetic-sum') {
          const difference = asBigInt(context.difference, 'Beda');
          if (operation === 'arithmetic-term') expected = first + (n - 1n) * difference;
          else expected = n * (2n * first + (n - 1n) * difference) / 2n;
        } else if (operation === 'geometric-term' || operation === 'geometric-sum') {
          const ratio = asBigInt(context.ratio, 'Rasio');
          if (operation === 'geometric-term') expected = first * safePower(ratio, n - 1n);
          else if (ratio === 1n) expected = first * n;
          else expected = first * (safePower(ratio, n) - 1n) / (ratio - 1n);
        } else throw new Error('Operasi barisan/deret tidak didukung verifier');
      } else {
        const operation = String(context.operation || '');
        const N = asBigInt(context.n, 'n'), k = asBigInt(context.k, 'k');
        if (N < 0n || k < 0n || k > N) throw new Error('Konteks kombinatorik tidak valid');
        const maxSteps = BigInt(config.get().limits.bigIntFactorial || 10000);
        if (operation === 'combination') {
          const count = k > N - k ? N - k : k;
          if (count > maxSteps) throw new Error('Jumlah langkah kombinatorik melewati batas verifier');
          let value = 1n;
          for (let i = 1n; i <= count; i++) {
            value = value * (N - count + i) / i;
            if (value.toString().length > config.get().limits.bigIntDigits) throw new Error('Hasil kombinasi melewati batas digit verifier');
          }
          expected = value;
        } else if (operation === 'permutation') {
          if (k > maxSteps) throw new Error('Jumlah langkah kombinatorik melewati batas verifier');
          let value = 1n;
          for (let i = 0n; i < k; i++) {
            value *= N - i;
            if (value.toString().length > config.get().limits.bigIntDigits) throw new Error('Hasil permutasi melewati batas digit verifier');
          }
          expected = value;
        } else throw new Error('Operasi kombinatorik tidak didukung verifier');
      }
      const residual = answer === expected && extraCheck ? 0 : 1;
      if (kind === 'integer-base') { method = 'independent-bigint-base-conversion'; detail = 'Nilai dan representasi basis cocok dengan konversi BigInt independen'; }
      out = result(residual === 0 ? STATUS.VERIFIED : STATUS.FAILED, method, residual, 0, residual === 0 ? detail : `Hasil BigInt atau representasi berbeda dari nilai referensi ${expected}`);
    } else if (kind === 'symbolic-polynomial-equivalence') {
      const compared = verifyPolynomialIdentity(String(context.original || ''), String(input.answer || ''));
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-quadratic-polynomial-identity', compared.residual, compared.limit, compared.ok ? `Faktorisasi konsisten pada tiga titik referensi; kedua bentuk polinomial berderajat ≤2` : 'Bentuk hasil faktorisasi tidak ekuivalen dengan polinomial asal');
    } else if (kind === 'function-table') {
      const samples = Array.isArray(context.samples) ? context.samples : [];
      if (!samples.length || samples.length > 200) return result(STATUS.UNVERIFIED, 'independent-function-table', null, tolerance, 'Sampel tabel kosong atau melewati batas verifier');
      const ast = parseExpression(context.expression);
      let maxResidual=0,maxLimit=0; const failures=[]; let verified=0;
      for (const sample of samples) {
        if (!finite(sample.x)) throw new Error('Nilai x pada tabel tidak valid');
        let expected;
        try { expected = evaluateReference(ast, { variables: { x: sample.x }, angle: context.angle || 'deg' }); }
        catch (error) {
          if (sample.undefined) { verified++; continue; }
          failures.push(`x=${sample.x}: referensi gagal (${error.message})`); continue;
        }
        if (sample.undefined || !finite(sample.value)) { failures.push(`x=${sample.x}: engine menyatakan tidak terdefinisi, tetapi referensi menghasilkan ${expected}`); continue; }
        const compared=closeNumber(sample.value,expected,2e-9,2e-8);
        maxResidual=Math.max(maxResidual,compared.residual);maxLimit=Math.max(maxLimit,compared.limit);
        if (!compared.ok) failures.push(`x=${sample.x}: residual ${compared.residual}`); else verified++;
      }
      out=result(failures.length?STATUS.FAILED:STATUS.VERIFIED,'independent-function-table-reference',maxResidual,maxLimit,failures.length?failures.join('; '):`Semua ${verified} baris tabel cocok dengan evaluator AST independen`);
      out.checkedRows=verified;
    } else if (kind === 'matrix-operation') {
      const expected = referenceMatrixOperation(String(context.operator || ''), context.left, context.right);
      const compared = compareMatrices(input.answer, expected);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-matrix-operation-reference', compared.residual, compared.limit, compared.ok ? 'Seluruh elemen matriks cocok dengan operasi referensi independen' : 'Bentuk atau nilai matriks berbeda dari hasil referensi independen');
    } else if (kind === 'statistics-exact') {
      const values = (context.values || []).map(token => finRational(token, 'Data'));
      if (!values.length) return result(STATUS.UNVERIFIED, 'independent-statistics-exact', null, 0, 'Data statistik kosong');
      const N = BigInt(values.length), sample = context.sample === true;
      const cmp = (a, b) => { const l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; };
      const sorted = [...values].sort(cmp);
      const sum = values.reduce((acc, x) => finReduce(finAdd(acc, x)), { n: 0n, d: 1n });
      const mean = finReduce({ n: sum.n, d: sum.d * N });
      const half = (a, b) => finReduce({ n: (a.n * b.d + b.n * a.d), d: a.d * b.d * 2n });
      const mid = Number(N) >> 1;
      const variance = () => {
        const den = sample ? N - 1n : N;
        if (den < 1n) throw new Error('Varians sampel butuh minimal 2 data');
        const ss = values.reduce((acc, x) => { const diff = finSub(x, mean); return finReduce(finAdd(acc, finMul(diff, diff))); }, { n: 0n, d: 1n });
        return finReduce({ n: ss.n, d: ss.d * den });
      };
      const exactOf = {
        sum: () => sum, mean: () => mean, min: () => sorted[0], max: () => sorted[sorted.length - 1],
        range: () => finReduce(finSub(sorted[sorted.length - 1], sorted[0])),
        median: () => (values.length % 2 ? finReduce(sorted[mid]) : half(sorted[mid - 1], sorted[mid])),
        varians: variance,
      };
      let worst = 0; const failures = [], checked = [];
      for (const check of context.checks || []) {
        if (check.key === 'modus') continue;
        if (check.key === 'stdev') {
          const v = variance(), expected = Math.sqrt(Number(v.n) / Number(v.d));
          const compared = closeNumber(Number(check.actual), expected, 1e-9, 1e-12);
          if (!compared.ok) failures.push(`stdev: ${check.actual} ≠ ${expected}`);
          worst = Math.max(worst, compared.residual); checked.push('stdev'); continue;
        }
        if (!exactOf[check.key]) continue;
        const expected = exactOf[check.key]();
        const decimalPlaces = 30n; // hasil bagi tak habis ditampilkan dengan 30 desimal (dibulatkan) oleh Decimal.div
        const actual = finRational(check.actual, check.key);
        const scale = 10n ** decimalPlaces;
        const exactMatch = actual.n * expected.d === expected.n * actual.d;
        const rounded = expected.d !== 1n && ((2n * expected.n * scale + expected.d * (expected.n < 0n ? -1n : 1n)) / (2n * expected.d) === actual.n * scale / actual.d && actual.d <= scale);
        if (!exactMatch && !rounded) failures.push(`${check.key}: ${check.actual} ≠ ${expected.n}/${expected.d}`);
        checked.push(check.key);
      }
      if (!checked.length) return result(STATUS.UNVERIFIED, 'independent-statistics-exact', null, 0, 'Tidak ada statistik yang dapat diperiksa secara eksak');
      out = result(failures.length ? STATUS.FAILED : STATUS.VERIFIED, 'independent-statistics-exact-rational', worst, 0, failures.length ? failures.join('; ') : `Statistik (${checked.join(', ')}) cocok dengan pecahan BigInt eksak independen`);
    } else if (kind === 'finance-effective-rate') {
      const nominalRate = Number(context.nominalRate);
      const periods = Number(context.periods);
      const actual = numeric(input.answer);
      if (!Number.isFinite(nominalRate) || nominalRate < 0 || !Number.isSafeInteger(periods) || periods < 1 || periods > 365 || !finite(actual)) {
        return result(STATUS.UNVERIFIED, 'independent-finance-effective-rate', null, tolerance, 'Tarif nominal, frekuensi, atau hasil bunga efektif tidak valid');
      }
      // Independent reference uses exponentiation rather than the production log1p/expm1 path.
      const expected = (Math.pow(1 + nominalRate / (100 * periods), periods) - 1) * 100;
      const compared = closeNumber(actual, expected, 2e-10, 2e-9);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-finance-effective-rate-power', compared.residual, compared.limit, compared.ok ? 'Bunga efektif cocok dengan referensi pangkat independen' : `Bunga efektif berbeda dari referensi independen (${expected})`);
    } else if (kind === 'finance-exact' || kind === 'finance-discount-tax') {
      // 'finance-discount-tax' (lama) dipetakan ke referensi eksak yang sama; urutan diskon→pajak harus dinyatakan.
      let spec = context;
      if (kind === 'finance-discount-tax') {
        if (context.order !== 'discount-then-tax') return result(STATUS.UNVERIFIED, 'independent-discount-tax-input', null, tolerance, 'Harga, tarif, atau urutan diskon/pajak tidak valid atau tidak dinyatakan');
        spec = { operation: 'discount-then-tax', price: context.price, discountRate: context.discountRate, taxRate: context.taxRate };
      }
      let reference;
      try { reference = referenceFinanceExact(spec); }
      catch (error) { return result(STATUS.UNVERIFIED, 'independent-finance-exact-reference', null, 0, `Referensi keuangan eksak tidak dapat dihitung: ${error.message}`); }
      const answer = input.answer;
      const method = `independent-finance-exact-${spec.operation}`;
      if (reference.approx !== undefined) {
        const actual = numeric(answer);
        if (!finite(actual)) return result(STATUS.UNVERIFIED, method, null, tolerance, 'Hasil keuangan bukan skalar finite');
        const compared = closeNumber(actual, reference.approx, 0.011, 1e-9);
        out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, `${method}-float`, compared.residual, compared.limit, compared.ok ? 'Cocok dengan referensi floating point independen (pangkat pecahan/tenor sangat panjang tidak punya pecahan eksak)' : `Berbeda dari referensi independen (${reference.approx})`);
      } else {
        let actualRational;
        try { actualRational = finRational(typeof answer === 'number' ? String(answer) : String(answer && answer.toString ? answer.toString() : answer), 'Jawaban'); }
        catch { return result(STATUS.UNVERIFIED, method, null, 0, 'Hasil keuangan bukan bilangan desimal yang valid'); }
        const ok = actualRational.n * 100n === reference.cents * actualRational.d;
        const expectedText = `${reference.cents / 100n}.${String(reference.cents % 100n).padStart(2, '0')}`;
        const residual = ok ? 0 : Math.abs(Number(actualRational.n) / Number(actualRational.d) - Number(reference.cents) / 100);
        out = result(ok ? STATUS.VERIFIED : STATUS.FAILED, method, residual, 0, ok
          ? (spec.operation === 'discount-then-tax' ? 'Harga akhir cocok dengan diskon lebih dahulu dan pajak atas harga setelah diskon (pecahan BigInt eksak, sama persis sampai sen)' : 'Hasil cocok sampai sen dengan pecahan BigInt eksak independen')
          : `Hasil berbeda dari perhitungan eksak independen (${expectedText})`);
      }
      if (reference.assumptions) out.assumptions = reference.assumptions;
    } else if (kind === 'finance-annuity') {
      const expected = referenceAnnuity(context);
      const actual = numeric(input.answer);
      if (![expected, actual].every(Number.isFinite)) return result(STATUS.UNVERIFIED, 'independent-annuity-reference', null, tolerance, 'Cicilan bukan skalar finite');
      const compared = closeNumber(actual, expected, 1e-7, 1e-10);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-annuity-stable-formula', compared.residual, compared.limit, compared.ok ? 'Cicilan sesuai rumus anuitas referensi dengan log1p/expm1 dan pembulatan dua desimal' : `Cicilan berbeda dari referensi anuitas (${expected})`);
    } else if (kind === 'trigonometry') {
      const expected = referenceTrigonometry(context);
      const actual = numeric(input.answer);
      if (![expected, actual].every(Number.isFinite)) return result(STATUS.UNVERIFIED, 'independent-trigonometry-reference', null, tolerance, 'Hasil trigonometri bukan finite');
      const compared = closeNumber(actual, expected, 2e-11, 2e-10);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-trigonometric-functions', compared.residual, compared.limit, compared.ok ? 'Hasil cocok dengan fungsi trigonometri Math independen dan konversi sudut' : 'Hasil trigonometri tidak cocok dengan referensi independen');
    } else if (kind === 'calendar') {
      const expected = referenceCalendar(String(context.operation || ''), context);
      const actual = numeric(input.answer);
      if (![expected, actual].every(Number.isFinite)) return result(STATUS.UNVERIFIED, 'independent-gregorian-calendar', null, 0, 'Hasil kalender bukan integer finite');
      const compared = closeNumber(actual, expected, 0, 0);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-gregorian-calendar', compared.residual, 0, compared.ok ? 'Hasil sesuai perhitungan kalender Gregorian UTC independen' : `Hasil kalender berbeda dari referensi (${expected})`);
    } else if (kind === 'unit-conversion') {
      const expected = referenceUnitConversion(context);
      const actual = numeric(input.answer);
      if (![expected, actual].every(Number.isFinite)) return result(STATUS.UNVERIFIED, 'independent-unit-conversion', null, tolerance, 'Hasil konversi bukan skalar finite');
      const compared = closeNumber(actual, expected, 2e-10, 2e-9);
      out = result(compared.ok ? STATUS.VERIFIED : STATUS.FAILED, 'independent-unit-conversion-reference', compared.residual, compared.limit, compared.ok ? 'Hasil cocok dengan tabel faktor/transformasi satuan referensi independen' : 'Hasil konversi tidak cocok dengan referensi independen');
    } else if (kind === 'fraction-approximation') {
      const numerator = BigInt(context.numerator), denominator = BigInt(context.denominator);
      if (denominator <= 0n) throw new Error('Penyebut pecahan harus positif');
      const answer = Number(input.answer);
      const expected = Number(numerator) / Number(denominator);
      if (!finite(answer) || !finite(expected)) return result(STATUS.UNVERIFIED, 'fraction-number-range', null, tolerance, 'Pecahan berada di luar rentang Number untuk pemeriksaan pendekatan');
      const residual = Math.abs(answer - expected);
      const limit = Math.max(Number.MIN_VALUE, Number.EPSILON * 4 * Math.max(1, Math.abs(expected)));
      const decimal = String(answer).toLowerCase();
      const match = decimal.match(/^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/);
      let isExact = false;
      if (match) {
        const fractionDigits = match[3] || '';
        const exponent = Number(match[4] || 0);
        const decimalNumerator = BigInt(`${match[1]}${match[2]}${fractionDigits}`);
        let decimalDenominator = 10n ** BigInt(fractionDigits.length);
        let normalizedNumerator = decimalNumerator;
        if (exponent > 0) normalizedNumerator *= 10n ** BigInt(exponent);
        else if (exponent < 0) decimalDenominator *= 10n ** BigInt(-exponent);
        isExact = normalizedNumerator * denominator === numerator * decimalDenominator;
      }
      out = result(residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'independent-rational-to-number-cross-check', residual, limit, residual <= limit ? 'Nilai Number cocok dengan konversi pecahan referensi eksak; bentuk a/b tetap disimpan di hasil' : residual <= limit * 100 ? 'Pendekatan desimal dekat tetapi belum memenuhi toleransi' : 'Nilai tidak cocok dengan pecahan referensi');
    } else if (kind === 'statistics-summary') {
      const reference = referenceStatistics(context.values, Boolean(context.sample));
      const checks = Array.isArray(context.checks) ? context.checks : [];
      if (!checks.length) return result(STATUS.UNVERIFIED, 'independent-statistics-welford', null, tolerance, 'Daftar hasil statistik yang perlu diperiksa kosong');
      const failures = [];
      let maxResidual = 0, maxLimit = 0;
      for (const check of checks) {
        const key = String(check.key || '');
        if (!Object.prototype.hasOwnProperty.call(reference, key)) throw new Error(`Statistik ${key} belum didukung verifier`);
        const expected = reference[key], actual = check.actual;
        if (key === 'modus') {
          const normalize = value => Array.isArray(value) ? value.map(Number).sort((a,b)=>a-b) : [];
          const a = normalize(actual), e = normalize(expected);
          if (a.length !== e.length || a.some((v,i)=>!Number.isFinite(v) || v !== e[i])) failures.push(`modus: hasil ${JSON.stringify(actual)} tidak cocok`);
        } else {
          const compared = closeNumber(actual, expected, 1e-9, 2e-8);
          maxResidual = Math.max(maxResidual, compared.residual);
          maxLimit = Math.max(maxLimit, compared.limit);
          if (!compared.ok) failures.push(`${key}: residual ${compared.residual}`);
        }
      }
      out = result(failures.length ? STATUS.FAILED : STATUS.VERIFIED, 'independent-statistics-welford-kahan', maxResidual, maxLimit || 0, failures.length ? failures.join('; ') : `Semua ${checks.length} statistik cocok dengan referensi Welford/kompensasi independen`);
      out.checked = checks.map(check => check.key);
    } else if (kind === 'statistics-quantile') {
      const values=context.values;
      if (!Array.isArray(values) || !values.length || values.some(v=>!finite(v))) throw new Error('Data kuantil referensi tidak valid');
      const sorted=values.slice().sort((a,b)=>a-b), quantile=p=>{const pos=(sorted.length-1)*p,lo=Math.floor(pos),hi=Math.ceil(pos),w=pos-lo;return sorted[lo]*(1-w)+sorted[hi]*w;};
      let expected;
      if (context.operation==='iqr') expected=quantile(0.75)-quantile(0.25);
      else {const p=Number(context.p);if(!Number.isFinite(p)||p<0||p>1)throw new Error('Probabilitas kuantil di luar 0..1');expected=quantile(p);}
      const compared=closeNumber(input.answer,expected,1e-9,2e-8);
      out=result(compared.ok?STATUS.VERIFIED:STATUS.FAILED,'independent-statistics-quantile',compared.residual,compared.limit,compared.ok?'Kuantil cocok dengan interpolasi linear referensi independen':'Kuantil tidak cocok dengan referensi independen');
    } else if (kind === 'statistics-bivariate') {
      const expected = referenceBivariate(context.x, context.y);
      const actual = context.actuals || {};
      const keys = Array.isArray(context.keys) ? context.keys : Object.keys(actual);
      const failures = [];
      let maxResidual = 0, maxLimit = 0;
      for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(expected, key)) throw new Error(`Ukuran bivariate ${key} tidak didukung verifier`);
        const compared = closeNumber(actual[key], expected[key], 2e-8, 2e-7);
        maxResidual = Math.max(maxResidual, compared.residual);
        maxLimit = Math.max(maxLimit, compared.limit);
        if (!compared.ok) failures.push(`${key}: residual ${compared.residual}`);
      }
      out = result(failures.length ? STATUS.FAILED : STATUS.VERIFIED, 'independent-bivariate-welford-comoment', maxResidual, maxLimit, failures.length ? failures.join('; ') : `Semua ${keys.length} ukuran bivariate cocok dengan referensi online co-moment`);
      out.checked = keys;
    } else if (kind === 'probability') {
      const op = String(context.operation || '');
      const values = Array.isArray(context.values) ? context.values : [];
      const probs = Array.isArray(context.probabilities) ? context.probabilities : [];
      let expected;
      switch (op) {
        case 'coin-all-heads': {
          const coins = Number(context.coins);
          if (!Number.isSafeInteger(coins) || coins < 1 || coins > 1024) throw new Error('Jumlah koin harus integer 1–1024');
          expected = Math.pow(0.5, coins); break;
        }
        case 'dice-single-face': {
          const face = Number(context.face), faces = Number(context.faces);
          if (!Number.isSafeInteger(face) || !Number.isSafeInteger(faces) || face < 1 || faces < 2) throw new Error('Parameter dadu tidak valid');
          expected = face <= faces ? 1 / faces : 0; break;
        }
        case 'simple': {
          const favorable = Number(context.favorable), total = Number(context.total);
          if (![favorable,total].every(Number.isFinite) || total <= 0 || favorable < 0 || favorable > total) throw new Error('Givens peluang sederhana tidak valid');
          expected = favorable / total; break;
        }
        case 'conditional': {
          const joint=Number(context.joint), given=Number(context.given);
          if (![joint,given].every(Number.isFinite) || given <= 0 || given > 1 || joint < 0 || joint > given) throw new Error('Givens peluang bersyarat tidak valid');
          expected = joint / given; break;
        }
        case 'independent': {
          const a=Number(context.a), b=Number(context.b);
          if (![a,b].every(Number.isFinite) || a<0 || a>1 || b<0 || b>1) throw new Error('Givens peluang independen tidak valid');
          expected = a*b; break;
        }
        case 'expected-value': {
          if (!values.length || values.length !== probs.length || probs.some(p=>!finite(p) || p<0 || p>1) || Math.abs(kahanSum(probs)-1)>1e-9 || values.some(v=>!finite(v))) throw new Error('Distribusi diskrit referensi tidak valid');
          expected = kahanSum(values.map((v,i)=>v*probs[i])); break;
        }
        case 'distribution-variance': {
          if (!values.length || values.length !== probs.length || probs.some(p=>!finite(p) || p<0 || p>1) || Math.abs(kahanSum(probs)-1)>1e-9 || values.some(v=>!finite(v))) throw new Error('Distribusi diskrit referensi tidak valid');
          const mu = kahanSum(values.map((v,i)=>v*probs[i]));
          expected = kahanSum(values.map((v,i)=>probs[i]*(v-mu)*(v-mu))); break;
        }
        case 'binomial-pmf': expected = referenceBinomialPmf(Number(context.n),Number(context.k),Number(context.p)); break;
        case 'binomial-cdf': expected = referenceBinomialCdf(Number(context.n),Number(context.k),Number(context.p)); break;
        case 'poisson-pmf': {
          const k=Number(context.k), lambda=Number(context.lambda);
          if (!Number.isSafeInteger(k) || k<0 || !Number.isFinite(lambda) || lambda<0) throw new Error('Parameter Poisson tidak valid');
          expected = lambda===0 ? (k===0?1:0) : Math.exp(k*Math.log(lambda)-lambda-logGammaReference(k+1)); break;
        }
        case 'poisson-cdf': {
          const k=Number(context.k), lambda=Number(context.lambda);
          if (!Number.isSafeInteger(k) || !Number.isFinite(lambda) || lambda<0) throw new Error('Parameter Poisson tidak valid');
          if (k<0) expected=0;
          else if (lambda===0) expected=1;
          else if (k>20000) throw new Error('CDF Poisson melebihi batas verifier');
          else if (k < lambda) {
            // Lower tail: start at P(X=k), then recur downward. P(X=0)
            // underflows for large lambda and is not a safe starting point.
            let term=Math.exp(k*Math.log(lambda)-lambda-logGammaReference(k+1)), sum=term;
            if (term===0 && k < lambda) expected=0;
            else {
              for(let i=k;i>0;i--){term*=i/lambda;sum+=term;}
              expected=Math.min(1,sum);
            }
          } else {
            // Upper tail: start at P(X=k+1), recur upward, then complement.
            let i=k+1;
            let term=Math.exp(i*Math.log(lambda)-lambda-logGammaReference(i+1));
            let tail=term;
            const maxTerms=Math.min(config.get().precision.maxIterations,20000);
            for(let n=0;n<maxTerms;n++){
              i++; term*=lambda/i; tail+=term;
              if(term<=Number.EPSILON*Math.max(tail,Number.MIN_VALUE) && i>lambda) break;
            }
            expected=Math.max(0,Math.min(1,1-tail));
          }
          break;
        }
        case 'normal-pdf': {
          const x=Number(context.x), mu=Number(context.mu ?? 0), sigma=Number(context.sigma ?? 1);
          if (![x,mu,sigma].every(Number.isFinite) || sigma<=0) throw new Error('Parameter normal PDF tidak valid');
          const z=(x-mu)/sigma; expected=Math.exp(-0.5*z*z)/(sigma*Math.sqrt(2*Math.PI)); break;
        }
        case 'normal-cdf': {
          const x=Number(context.x), mu=Number(context.mu ?? 0), sigma=Number(context.sigma ?? 1);
          if (![x,mu,sigma].every(Number.isFinite) || sigma<=0) throw new Error('Parameter normal CDF tidak valid');
          expected=referenceNormalCdf((x-mu)/sigma); break;
        }
        case 'normal-quantile': {
          const p=Number(context.p), mu=Number(context.mu ?? 0), sigma=Number(context.sigma ?? 1), x=Number(input.answer);
          if (!Number.isFinite(p) || !(p>0&&p<1) || !Number.isFinite(mu) || !Number.isFinite(sigma) || sigma<=0) throw new Error('Parameter kuantil normal tidak valid');
          const cdf=referenceNormalCdf((x-mu)/sigma);
          const compared=closeNumber(cdf,p,2e-7,2e-7);
          out=result(compared.ok?STATUS.VERIFIED:STATUS.FAILED,'independent-probability-normal-quantile',compared.residual,compared.limit,compared.ok?'CDF pada kuantil kembali ke probabilitas masukan':'Kuantil normal tidak memenuhi probabilitas yang diminta');
          return out;
        }
        default: throw new Error(`Operasi probabilitas ${op} belum didukung verifier`);
      }
      const actual = numeric(input.answer);
      if (!finite(actual) || !finite(expected)) return result(STATUS.UNVERIFIED, 'independent-probability-reference', null, tolerance, 'Hasil probabilitas bukan skalar finite');
      const probabilityValued = new Set(['coin-all-heads', 'dice-single-face', 'simple', 'conditional', 'independent', 'binomial-pmf', 'binomial-cdf', 'poisson-pmf', 'poisson-cdf', 'normal-cdf']);
      if (probabilityValued.has(op)) {
        const bounded = verificationPolicy.checkRange([actual, expected], { min: 0, max: 1 }, tolerance);
        if (!bounded.ok) return result(STATUS.FAILED, 'independent-probability-range-invariant', bounded.residual, bounded.limit,
          'Peluang atau CDF harus berada pada rentang [0, 1].');
      }
      const compared = closeNumber(actual, expected, op === 'normal-cdf' ? Math.max(Number.MIN_VALUE, Math.abs(expected) * 1e-8) : 2e-9, op === 'normal-cdf' ? 1e-8 : 2e-8);
      out = result(compared.ok ? STATUS.VERIFIED : compared.residual <= compared.limit*100 ? STATUS.APPROXIMATE : STATUS.FAILED, `independent-probability-${op}`, compared.residual, compared.limit, compared.ok ? `Cocok dengan perhitungan referensi independen (${op})` : `Hasil tidak cocok dengan referensi independen (${op})`);
    } else if (kind === 'geometry') {
      const checks = Array.isArray(context.checks) ? context.checks : [];
      if (!checks.length) return result(STATUS.UNVERIFIED, 'independent-geometry-formula', null, tolerance, 'Tidak ada hasil geometri untuk diperiksa');
      let maxResidual=0,maxLimit=0; const failures=[];
      for (const check of checks) {
        const expected = referenceGeometry(String(context.family),String(context.shape),String(check.goal),context.parameters || {});
        const compared = closeNumber(check.actual, expected, 2e-9, 2e-8);
        maxResidual=Math.max(maxResidual,compared.residual);maxLimit=Math.max(maxLimit,compared.limit);
        if (!compared.ok) failures.push(`${check.goal}: residual ${compared.residual}`);
      }
      out = result(failures.length ? STATUS.FAILED : STATUS.VERIFIED, 'independent-geometry-formula-reference', maxResidual, maxLimit, failures.length ? failures.join('; ') : `Semua ${checks.length} hasil geometri cocok dengan rumus referensi independen`);
      out.checked = checks.map(check=>check.goal);
    } else if (kind === 'word-problem') {
      const expected = referenceWordProblem(String(context.operation || ''), context.givens || {});
      const actual = numeric(input.answer);
      if (!finite(actual) || !finite(expected)) return result(STATUS.UNVERIFIED, 'independent-word-problem-reference', null, tolerance, 'Hasil soal cerita bukan skalar finite');
      const compared = closeNumber(actual, expected, 2e-9, 2e-8);
      out = result(compared.ok ? STATUS.VERIFIED : compared.residual <= compared.limit*100 ? STATUS.APPROXIMATE : STATUS.FAILED, `independent-word-problem-${context.operation}`, compared.residual, compared.limit, compared.ok ? 'Jawaban sesuai model matematika dan givens soal cerita' : 'Jawaban tidak cocok dengan model referensi soal cerita');
    } else if (kind === 'numeric' || kind === 'numeric-substitution') {
      const ast = input.ast || parseExpression(input.input);
      const calculated = evaluateReference(ast, { variables: context.variables || {}, ans: context.ans, angle: context.angle, userFunctions: context.userFunctions });
      const expected = numeric(input.answer);
      if (!finite(calculated) || !finite(expected)) return result(STATUS.UNVERIFIED, 'numeric-residual', null, tolerance, 'Nilai bukan skalar real finite');
      const residual = Math.abs(calculated - expected);
      const limit = Math.max(tolerance.absolute || absTol, (tolerance.relative || relTol) * Math.max(1, Math.abs(calculated), Math.abs(expected)));
      const method = kind === 'numeric-substitution' ? 'independent-substitution-evaluation' : 'independent-expression-evaluation';
      const reason = kind === 'numeric-substitution'
        ? (residual <= limit ? 'Aritmetika substitusi cocok; pemilihan rumus/domain soal tidak dinilai oleh pemeriksa ini' : 'Aritmetika substitusi tidak cocok dengan evaluator referensi independen')
        : (residual <= limit ? 'Cocok dengan evaluator referensi independen' : 'Jawaban tidak cocok dengan evaluator referensi independen');
      out = result(residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, method, residual, limit, reason);
    } else if (kind === 'definite-integral') {
      const expression = String(context.expression || '');
      if (!expression || !finite(context.a) || !finite(context.b)) return result(STATUS.UNVERIFIED, 'independent-definite-integral', null, tolerance, 'Ekspresi dan batas integral diperlukan');
      const ast = parseExpression(expression);
      const reference = referenceAdaptiveSimpson(ast, context.variable || 'x', context.a, context.b, { angle: context.angle, tolerance: context.integrationTolerance || 1e-9 });
      if (!reference.converged) return result(STATUS.UNVERIFIED, 'independent-adaptive-simpson', reference.error, tolerance, 'Integral referensi belum konvergen');
      const expected = numeric(input.answer);
      if (!finite(expected)) return result(STATUS.UNVERIFIED, 'independent-adaptive-simpson', null, tolerance, 'Hasil integral engine bukan Number finite');
      const residual = Math.abs(reference.value - expected);
      const limit = Math.max(context.absoluteTolerance || 1e-7, (context.relativeTolerance || 1e-6) * Math.max(1, Math.abs(reference.value), Math.abs(expected)), reference.error * 2);
      out = result(residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'independent-adaptive-simpson-reference', residual, limit, residual <= limit ? 'Integral cocok dengan integrasi adaptif referensi independen' : 'Integral tidak cocok dengan integrasi adaptif referensi independen');
      out.referenceEvaluations = reference.evaluations;
    } else if (kind === 'matrix-solve-expression') {
      const ast = input.ast || parseExpression(input.input);
      if (ast.type !== 'FunctionCall' || ast.name !== 'solve' || ast.args.length !== 2) return result(STATUS.UNVERIFIED, 'independent-matrix-input', null, tolerance, 'Input harus solve(A,b)');
      const A = evaluateReference(ast.args[0], { variables: context.variables || {}, ans: context.ans, angle: context.angle });
      let b = evaluateReference(ast.args[1], { variables: context.variables || {}, ans: context.ans, angle: context.angle });
      if (Array.isArray(b) && b.length === 1 && Array.isArray(b[0])) b = b[0];
      const x = input.answer;
      if (!Array.isArray(A) || !Array.isArray(b) || !Array.isArray(x) || A.length !== b.length || A.some(row => !Array.isArray(row) || row.length !== x.length)) return result(STATUS.UNVERIFIED, 'independent-matrix-input', null, tolerance, 'Dimensi A, b, atau x tidak cocok');
      const residuals = A.map((row, i) => Math.abs(row.reduce((sum, value, j) => sum + value * numeric(x[j]), 0) - b[i]));
      const residual = Math.max(...residuals);
      const scale = Math.max(Number.MIN_VALUE, ...A.map(row => row.reduce((sum, value, j) => sum + Math.abs(value * numeric(x[j])), 0)), ...b.map(Math.abs));
      const normalizedResidual = residual / scale;
      const limit = context.relativeTolerance || 1e-8;
      out = result(normalizedResidual <= limit ? STATUS.VERIFIED : normalizedResidual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'independent-expression-matrix-residual', normalizedResidual, limit, normalizedResidual <= limit ? 'Solusi memenuhi A·x=b berdasarkan evaluasi matriks referensi' : 'Solusi tidak memenuhi A·x=b berdasarkan evaluasi matriks referensi');
      out.rawResidual = residual;
    } else if (kind === 'numeric-compare') {
      const calculated = Number(input.answer), expected = Number(context.reference);
      if (!finite(calculated) || !finite(expected)) return result(STATUS.UNVERIFIED, 'numeric-cross-check', null, tolerance, 'Nilai pembanding bukan skalar real finite');
      if (context.referenceConverged === false) return result(STATUS.UNVERIFIED, 'numeric-cross-check', null, tolerance, 'Integrasi numerik pembanding belum konvergen');
      const residual = Math.abs(calculated - expected);
      const limit = Math.max(1e-7, 1e-6 * Math.max(1, Math.abs(calculated), Math.abs(expected)), finite(context.referenceError) ? context.referenceError * 2 : 0);
      out = result(residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'numeric-cross-check', residual, limit, residual <= limit ? 'Cocok dengan integrasi numerik independen' : 'Tidak cocok dengan integrasi numerik independen');
    } else if (kind === 'domain') {
      const ast = parseExpression(input.input);
      evaluateReference(ast, { variables: context.variables || {}, ans: context.ans, angle: context.angle, userFunctions: context.userFunctions });
      out = result(STATUS.VERIFIED, 'independent-real-domain-check', 0, tolerance, 'Ekspresi lolos evaluator referensi independen');
    } else if (kind === 'equation-system') {
      const values = input.answer || {};
      const equations = Array.isArray(context.equations) ? context.equations : [];
      if (!equations.length || !Object.keys(values).length || Object.values(values).some(value => !finite(value))) {
        return result(STATUS.UNVERIFIED, 'system-substitution', null, tolerance, 'Solusi sistem kosong atau tidak numerik');
      }
      const scope = { ...(context.variables || {}), ...values };
      const checks = equations.map((equation, index) => {
        const ast = parseExpression(equation);
        if (ast.type !== 'Equation') throw new Error('Bagian sistem bukan persamaan');
        const left = evaluateReference(ast.left, { variables: scope, angle: context.angle, userFunctions: context.userFunctions });
        const right = evaluateReference(ast.right, { variables: scope, angle: context.angle, userFunctions: context.userFunctions });
        const compared = verificationPolicy.compareNumbers(left, right, tolerance);
        return { index, equation, left, right, residual: compared.residual, limit: compared.limit, ok: compared.ok };
      });
      const residual = Math.max(...checks.map(check => check.residual));
      const limit = Math.max(...checks.map(check => check.limit));
      const passed = checks.every(check => check.ok);
      const approximatelyPassed = checks.every(check => check.ok || check.residual <= check.limit * 100);
      out = result(passed ? STATUS.VERIFIED : (approximatelyPassed ? STATUS.APPROXIMATE : STATUS.FAILED), 'system-substitution-all-equations', residual, limit, passed ? `Solusi memenuhi semua ${equations.length} persamaan` : 'Setidaknya satu persamaan tidak terpenuhi');
      out.equationChecks = checks;
    } else if (kind === 'equation') {
      const source = context.equation || input.input;
      const ast = parseExpression(source);
      if (ast.type !== 'Equation') return result(STATUS.UNVERIFIED, 'substitution', null, tolerance, 'Input bukan persamaan');

      const complexRoots = Array.isArray(context.complexRoots) ? context.complexRoots : [];
      if (complexRoots.length) {
        const rootChecks = complexRoots.map((root, index) => {
          if (!root || !finite(root.re) || !finite(root.im)) throw new Error('Akar kompleks tidak valid');
          const scope = { ...(context.variables || {}), [context.variable || 'x']: complex(root.re, root.im) };
          const left = complexEvaluate(ast.left, scope), right = complexEvaluate(ast.right, scope);
          const residual = cAbs(cSub(left, right));
          const scale = Math.max(1, cAbs(left), cAbs(right));
          const limit = Math.max(tolerance.absolute, tolerance.relative * scale);
          return { index, root: { re: root.re, im: root.im }, residual, limit, ok: residual <= limit };
        });
        const residual = Math.max(...rootChecks.map(check => check.residual));
        const limit = Math.max(...rootChecks.map(check => check.limit));
        const degree = estimatePolynomialDegree(ast, context.variable || 'x');
        const rootsReference = expectedPolynomialRoots(polynomialCoefficients(ast, context.variable || 'x'));
        const setComparison = rootsReference ? compareComplexRootSets(complexRoots, rootsReference.complex, limit) : null;
        const complete = context.completenessGuaranteed === true || Boolean(setComparison);
        const passed = rootChecks.every(check => check.ok);
        const approximatelyPassed = rootChecks.every(check => check.ok || check.residual <= check.limit * 100);
        const setPassed = context.completenessGuaranteed === true || (setComparison && setComparison.ok);
        const status = !passed || (complete && !setPassed)
          ? (!passed && approximatelyPassed && !complete ? STATUS.APPROXIMATE : STATUS.FAILED)
          : (complete ? STATUS.VERIFIED : STATUS.PARTIAL);
        out = result(status, 'complex-root-substitution-and-set', Math.max(residual, setComparison?.residual || 0), Math.max(limit, setComparison?.limit || 0), !passed ? 'Akar kompleks tidak memenuhi persamaan' : complete ? (setPassed ? 'Akar kompleks cocok dengan himpunan akar referensi independen' : setComparison?.reason || 'Kelengkapan akar kompleks tidak terbukti') : `Akar yang ditemukan lolos substitusi, tetapi kelengkapan akar kompleks tidak dijamin (derajat ${degree ?? 'tidak diketahui'})`);
        out.completeness = complete && setPassed ? 'GUARANTEED_FOR_VERIFIED_POLYNOMIAL_SCOPE' : complete ? 'CHECKED_FOR_POLYNOMIAL_SCOPE' : 'NOT_GUARANTEED';
        out.rootChecks = rootChecks;
        out.rootCount = complexRoots.length;
        out.polynomialDegree = degree;
      } else {
        const roots = Array.isArray(input.answer) ? input.answer : (Array.isArray(context.roots) ? context.roots : [input.answer]);
        if (!roots.length) {
          const variable = context.variable || 'x';
          const requestedRange = context.rootRange || null;
          let requestedRangeBounds = null;
          if (requestedRange) {
            const rangeProbe = verificationPolicy.checkRange([0], requestedRange, tolerance);
            if (!rangeProbe.bounds) return result(STATUS.UNVERIFIED, 'invalid-root-range', null, tolerance, rangeProbe.reason);
            requestedRangeBounds = rangeProbe.bounds;
          }
          const rootsWithinRequestedRange = values => requestedRange
            ? values.filter(value => verificationPolicy.checkRange([value], requestedRange, tolerance).ok)
            : values;
          const identityPolynomial = polynomialCompleteness.polynomialFromAst(AST.BinaryExpression('-', ast.left, ast.right), variable);
          if (Array.isArray(identityPolynomial) && identityPolynomial.length === 0) {
            const verified = result(STATUS.VERIFIED, 'independent-exact-polynomial-identity', 0, context.absoluteTolerance || 1e-7,
              'Kedua ruas identik sebagai polinomial rasional; seluruh bilangan real memenuhi persamaan');
            verified.completeness = 'GUARANTEED_ALL_REAL_VALUES';
            verified.rootCount = null;
            return verified;
          }
          if (Array.isArray(identityPolynomial) && identityPolynomial.length === 1) {
            return result(STATUS.NOT_APPLICABLE, 'no-solution-proof', null, tolerance, 'Persamaan tidak memiliki solusi; verifikasi substitusi tidak berlaku');
          }
          const completeRealSet = polynomialCompleteness.analyzePolynomialEquation(ast, variable);
          if (completeRealSet && completeRealSet.degree > 0) {
            const expectedRoots = rootsWithinRequestedRange(completeRealSet.roots);
            if (expectedRoots.length === 0) {
              const verified = result(STATUS.VERIFIED, 'independent-exact-rational-sturm-no-roots-in-range', 0, tolerance,
                requestedRange
                  ? `Teorema Sturm membuktikan tidak ada akar real dalam rentang ${requestedRange.min ?? '−∞'} sampai ${requestedRange.max ?? '+∞'}`
                  : `Teorema Sturm tidak menemukan akar real untuk polinomial rasional derajat ${completeRealSet.degree}`);
              verified.completeness = 'GUARANTEED_BY_EXACT_RATIONAL_STURM';
              verified.polynomialDegree = completeRealSet.degree;
              verified.rootCount = 0;
              verified.isolatingIntervals = [];
              if (requestedRange) verified.rootRange = { ...requestedRangeBounds };
              return verified;
            }
            const failed = result(STATUS.FAILED, 'independent-exact-rational-sturm-missing-root-set', null, context.rootTolerance || 1e-5,
              `Verifier menemukan ${expectedRoots.length} akar real dalam cakupan yang diminta, tetapi solver tidak mengembalikan akar apa pun`);
            failed.completeness = 'GUARANTEED_BY_EXACT_RATIONAL_STURM';
            failed.polynomialDegree = completeRealSet.degree;
            failed.rootCount = expectedRoots.length;
            failed.isolatingIntervals = completeRealSet.isolatingIntervals;
            return failed;
          }
          const quadraticReference = expectedPolynomialRoots(polynomialCoefficients(ast, variable));
          if (quadraticReference) {
            const expectedRoots = rootsWithinRequestedRange(quadraticReference.real);
            if (expectedRoots.length === 0) {
              const verified = result(STATUS.VERIFIED, 'independent-quadratic-no-real-roots-in-range', 0, tolerance,
                requestedRange ? 'Tidak ada akar real kuadrat dalam rentang yang diminta' : 'Diskriminan referensi independen membuktikan tidak ada akar real');
              verified.completeness = 'GUARANTEED_FOR_QUADRATIC_REFERENCE_SCOPE';
              verified.polynomialDegree = quadraticReference.degree;
              verified.rootCount = 0;
              if (requestedRange) verified.rootRange = { ...requestedRangeBounds };
              return verified;
            }
            const failed = result(STATUS.FAILED, 'independent-quadratic-missing-root-set', null, context.rootTolerance || 1e-5,
              `Referensi kuadrat menemukan ${expectedRoots.length} akar real dalam cakupan yang diminta, tetapi solver tidak mengembalikan akar apa pun`);
            failed.completeness = 'GUARANTEED_FOR_QUADRATIC_REFERENCE_SCOPE';
            failed.polynomialDegree = quadraticReference.degree;
            failed.rootCount = expectedRoots.length;
            return failed;
          }
          const completeTrigSet = polynomialCompleteness.analyzeTrigonometricEquation(ast, variable, context.angle);
          if (completeTrigSet) {
            if (requestedRange && !(Number.isFinite(Number(requestedRange.min)) && Number.isFinite(Number(requestedRange.max)) && Number(requestedRange.min) >= 0 && Number(requestedRange.max) <= 360)) {
              return result(STATUS.UNVERIFIED, 'trigonometric-range-outside-proof-scope', null, tolerance,
                'Verifier trigonometri hanya membuktikan satu periode derajat [0, 360); rentang yang diminta berada di luar cakupan tersebut.');
            }
            const expectedRoots = rootsWithinRequestedRange(completeTrigSet.roots);
            if (expectedRoots.length === 0) {
              const verified = result(STATUS.VERIFIED, 'independent-analytic-trigonometric-no-roots-in-range', 0, tolerance,
                requestedRange ? 'Tidak ada solusi trigonometri dalam rentang yang diminta' : `Persamaan ${completeTrigSet.function} tidak memiliki solusi pada satu periode [0°, 360°)`);
              verified.completeness = 'GUARANTEED_WITHIN_ONE_DEGREE_PERIOD';
              verified.rootCount = 0;
              verified.completenessScope = requestedRange ? { domain: requestedRange, base: completeTrigSet.scope } : completeTrigSet.scope;
              return verified;
            }
            const failed = result(STATUS.FAILED, 'independent-analytic-trigonometric-missing-root-set', null, context.rootTolerance || 1e-5,
              `Verifier menemukan ${expectedRoots.length} solusi dalam cakupan yang diminta, tetapi solver tidak mengembalikan akar apa pun`);
            failed.completeness = 'GUARANTEED_WITHIN_ONE_DEGREE_PERIOD';
            failed.rootCount = expectedRoots.length;
            failed.completenessScope = completeTrigSet.scope;
            return failed;
          }
          // A constant nonzero residual proves that no value of the variable is a solution.
          const symbolic = require('./symbolic');
          const reduced = symbolic.simplify(AST.BinaryExpression('-', ast.left, ast.right));
          const limit = context.absoluteTolerance || 1e-7;
          if (reduced.type === 'NumberLiteral' && Math.abs(reduced.value) > limit) {
            return result(STATUS.NOT_APPLICABLE, 'no-solution-proof', Math.abs(reduced.value), limit, 'Persamaan tidak memiliki solusi; verifikasi substitusi tidak berlaku');
          }
          return result(STATUS.UNVERIFIED, 'substitution', null, tolerance, 'Daftar akar kosong atau bentuk persamaan belum dapat dipastikan');
        }
        if (roots.some(value => !finite(numeric(value)))) return result(STATUS.UNVERIFIED, 'substitution', null, tolerance, 'Daftar akar tidak numerik');
        const rootChecks = roots.map((root, index) => {
          const scope = { ...(context.variables || {}), [context.variable || 'x']: numeric(root) };
          const left = evaluateReference(ast.left, { variables: scope, angle: context.angle, userFunctions: context.userFunctions });
          const right = evaluateReference(ast.right, { variables: scope, angle: context.angle, userFunctions: context.userFunctions });
          let compared = verificationPolicy.compareNumbers(left, right, tolerance);
          if (!compared.ok) compared = withinRoundoff(ast, context.variable || 'x', numeric(root), compared);
          return { index, root: numeric(root), left, right, residual: compared.residual, limit: compared.limit, ok: compared.ok };
        });
        const residual = Math.max(...rootChecks.map(check => check.residual));
        const limit = Math.max(...rootChecks.map(check => check.limit));
        let rangeCheck = null;
        if (context.rootRange) {
          rangeCheck = verificationPolicy.checkRange(roots.map(numeric), context.rootRange, tolerance);
          if (!rangeCheck.bounds) return result(STATUS.UNVERIFIED, 'invalid-root-range', null, tolerance, rangeCheck.reason);
        }
        const rangePassed = !rangeCheck || rangeCheck.ok;
        const variable = context.variable || 'x';
        const degree = estimatePolynomialDegree(ast, variable);
        const polynomialAnalysis = polynomialCompleteness.analyzePolynomialEquation(ast, variable);
        const trigonometricAnalysis = polynomialAnalysis
          ? null
          : polynomialCompleteness.analyzeTrigonometricEquation(ast, variable, context.angle);
        if (trigonometricAnalysis && rangeCheck && !(Number.isFinite(Number(context.rootRange.min)) && Number.isFinite(Number(context.rootRange.max)) && Number(context.rootRange.min) >= 0 && Number(context.rootRange.max) <= 360)) {
          return result(STATUS.UNVERIFIED, 'trigonometric-range-outside-proof-scope', null, tolerance,
            'Verifier trigonometri hanya membuktikan satu periode derajat [0, 360); rentang yang diminta berada di luar cakupan tersebut.');
        }
        const rootsReference = expectedPolynomialRoots(polynomialCoefficients(ast, variable));
        const rootAnalysis = polynomialAnalysis || trigonometricAnalysis;
        // The numerical solver is a candidate generator. A 1e-5 relative root
        // tolerance accommodates its displayed precision; substitution still
        // independently checks each candidate against the original equation.
        const rootTolerance = Number.isFinite(context.rootTolerance) && context.rootTolerance > 0
          ? context.rootTolerance : 1e-5;
        const inRequestedRange = values => rangeCheck
          ? values.filter(value => verificationPolicy.checkRange([value], context.rootRange, tolerance).ok)
          : values;
        const expectedRootSet = polynomialAnalysis
          ? inRequestedRange(polynomialAnalysis.roots)
          : trigonometricAnalysis
            ? inRequestedRange(trigonometricAnalysis.roots)
            : rootsReference ? inRequestedRange(rootsReference.real) : null;
        const setComparison = expectedRootSet
          ? compareRealRootSets(roots, expectedRootSet, polynomialAnalysis || trigonometricAnalysis ? rootTolerance : limit)
          : null;
        const calculationPassed = rootChecks.every(check => check.ok);
        const approximatelyPassed = rootChecks.every(check => check.ok || check.residual <= check.limit * 100);
        const completenessKnown = context.completenessGuaranteed === true || Boolean(setComparison);
        const setPassed = context.completenessGuaranteed === true || (setComparison && setComparison.ok);
        const status = !calculationPassed || !rangePassed || (completenessKnown && !setPassed)
          ? (!calculationPassed && approximatelyPassed && rangePassed && !(completenessKnown && !setPassed) ? STATUS.APPROXIMATE : STATUS.FAILED)
          : (completenessKnown ? STATUS.VERIFIED : STATUS.PARTIAL);
        const completeReason = polynomialAnalysis
          ? `Himpunan ${roots.length} akar cocok dengan referensi polinomial independen; isolasi Sturm rasional eksak mencakup semua akar real berbeda`
          : trigonometricAnalysis
            ? `Himpunan ${roots.length} akar cocok dengan solusi ${trigonometricAnalysis.function} analitik pada satu periode [0°, 360°)`
            : `Himpunan ${roots.length} akar cocok dengan referensi polinomial independen`;
        const reason = !calculationPassed
          ? 'Setidaknya satu akar tidak memenuhi persamaan'
          : !rangePassed
            ? 'Setidaknya satu akar berada di luar domain/rentang yang diminta'
            : completenessKnown
            ? (setPassed ? completeReason : setComparison?.reason || 'Kelengkapan akar tidak terbukti')
            : `Semua ${roots.length} akar yang ditemukan lolos substitusi, tetapi kelengkapan akar tidak dijamin (derajat ${degree ?? 'tidak diketahui'})`;
        const method = polynomialAnalysis
          ? 'substitution-and-exact-rational-sturm-root-set'
          : trigonometricAnalysis
            ? 'substitution-and-analytic-trigonometric-root-set'
            : 'substitution-and-independent-root-set';
        out = result(status, method, Math.max(residual, setComparison?.residual || 0), Math.max(limit, setComparison?.limit || 0), reason);
        out.rootChecks = rootChecks;
        if (rangeCheck) out.rootRange = { ...rangeCheck.bounds, violations: rangeCheck.violations };
        out.completeness = context.completenessGuaranteed === true
          ? 'GUARANTEED_BY_EXPLICIT_CONTEXT'
          : polynomialAnalysis && setPassed
            ? 'GUARANTEED_BY_EXACT_RATIONAL_STURM'
            : trigonometricAnalysis && setPassed
              ? 'GUARANTEED_WITHIN_ONE_DEGREE_PERIOD'
              : completenessKnown && setPassed ? 'GUARANTEED_FOR_VERIFIED_POLYNOMIAL_SCOPE' : 'NOT_GUARANTEED';
        out.polynomialDegree = degree;
        if (rootAnalysis) {
          out.rootCount = expectedRootSet ? expectedRootSet.length : rootAnalysis.roots.length;
          out.completenessScope = rangeCheck ? { domain: context.rootRange, base: rootAnalysis.scope } : rootAnalysis.scope;
          if (polynomialAnalysis) out.isolatingIntervals = polynomialAnalysis.isolatingIntervals;
        }
      }
    } else if (kind === 'matrix-solve') {
      const A = context.A, b = context.b, x = input.answer;
      if (!Array.isArray(A) || !Array.isArray(b) || !Array.isArray(x) || A.length !== b.length || A.some(row => !Array.isArray(row) || row.length !== x.length)) return result(STATUS.UNVERIFIED, 'matrix-residual', null, tolerance, 'Konteks A, b, atau vektor solusi tidak cocok');
      const rows = A.map((row, i) => {
        const calculated = row.reduce((sum, value, j) => sum + value * numeric(x[j]), 0);
        const scale = Math.max(Number.MIN_VALUE, row.reduce((sum, value, j) => sum + Math.abs(value * numeric(x[j])), 0), Math.abs(b[i]));
        const residual = Math.abs(calculated - b[i]);
        return { index: i, calculated, expected: b[i], residual, normalizedResidual: residual / scale, scale };
      });
      const normalizedResidual = Math.max(...rows.map(row => row.normalizedResidual));
      const residual = Math.max(...rows.map(row => row.residual));
      const requestedRelative = context.relativeTolerance === undefined ? tolerance.relative : Number(context.relativeTolerance);
      const relativePolicy = verificationPolicy.normalizeTolerance({ absolute: 0, relative: requestedRelative });
      if (!relativePolicy.ok) return result(STATUS.UNVERIFIED, 'invalid-matrix-tolerance', null, tolerance, relativePolicy.reason);
      const limit = relativePolicy.value.relative;
      const passed = rows.every(row => row.normalizedResidual <= limit);
      out = result(passed ? STATUS.VERIFIED : normalizedResidual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'independent-scaled-A-times-x-residual', normalizedResidual, limit, passed ? 'A·x mendekati b dengan residual relatif terskala' : 'A·x tidak cocok dengan b setelah penskalaan relatif');
      out.rawResidual = residual;
      out.rowChecks = rows;
    } else if (kind === 'derivative' || kind === 'integral') {
      const variable = context.variable || 'x';
      const source = String(context.expression || input.input || '');
      const candidate = String(context.candidate || input.answer || '');
      if (!source || !candidate) return result(STATUS.UNVERIFIED, 'finite-difference', null, tolerance, 'Ekspresi sumber dan kandidat diperlukan');
      const f = parseExpression(source), g = parseExpression(candidate);
      const residuals = [];
      for (const x of points) {
        const h = 1e-5 * Math.max(1, Math.abs(x));
        try {
          const vars = { [variable]: x }, plus = { [variable]: x + h }, minus = { [variable]: x - h };
          const expected = kind === 'derivative'
            ? (evaluateReference(f, { variables: plus, angle: context.angle }) - evaluateReference(f, { variables: minus, angle: context.angle })) / (2 * h)
            : evaluateReference(f, { variables: vars, angle: context.angle });
          const actual = kind === 'derivative'
            ? evaluateReference(g, { variables: vars, angle: context.angle })
            : (evaluateReference(g, { variables: plus, angle: context.angle }) - evaluateReference(g, { variables: minus, angle: context.angle })) / (2 * h);
          if (finite(expected) && finite(actual)) residuals.push(Math.abs(expected - actual) / Math.max(1, Math.abs(expected))); // selisih relatif terhadap besar nilai
        } catch { /* titik singular dilewati */ }
      }
      if (residuals.length < 3) return result(STATUS.UNVERIFIED, 'finite-difference-multi-point', null, tolerance, 'Kurang dari tiga titik uji valid');
      const residual = Math.max(...residuals), limit = context.absoluteTolerance || 1e-5;
      out = result(residual <= limit ? STATUS.VERIFIED : residual <= limit * 100 ? STATUS.APPROXIMATE : STATUS.FAILED, 'finite-difference-multi-point', residual, limit, residual <= limit ? 'Lolos pemeriksaan numerik pada beberapa titik' : 'Turunan/antiturunan tidak cocok pada titik uji');
    } else {
      return result(STATUS.UNVERIFIED, 'unsupported-kind', null, tolerance, `Jenis verifikasi tidak didukung: ${kind || '(kosong)'}`);
    }

    if (Date.now() - started > timeout) return result(STATUS.UNVERIFIED, 'timeout-guard', out.residual, out.tolerance, 'Pemeriksaan melewati batas waktu konfigurasi');
    if (out.status === STATUS.VERIFIED && context.interpretationVerified === false) {
      out.status = STATUS.CALCULATION_OK;
      out.reason = `${out.reason}; perhitungan cocok tetapi interpretasi input belum dikonfirmasi`;
    }
    return out;
  } catch (error) {
    const reason = String(error && error.message || error);
    if (/Variabel .* belum didefinisikan|Fungsi .* tidak tersedia|Token tidak diharapkan|Token berlebih|AST tidak dikenal/i.test(reason)) return result(STATUS.UNVERIFIED, 'unsupported-expression', null, tolerance, reason);
    const domain = /nol|domain|negatif|logaritma|finite|terdefinisi/i.test(reason);
    // Galat milik pemeriksa sendiri (mis. teks soal tidak bisa diparse) bukan bukti jawabannya salah:
    // hanya galat domain matematika yang dilaporkan FAILED; sisanya "tidak dapat diverifikasi".
    if (!domain) return result(STATUS.UNVERIFIED, 'verifier-unavailable', null, tolerance, `Verifikasi tidak dapat dijalankan: ${reason}`);
    return result(STATUS.FAILED, 'domain-check', null, tolerance, reason);
  }
}
const STATUS_CLASS = Object.freeze({
  VERIFIED: 'SUCCESS',
  CALCULATION_OK: 'PARTIAL',
  APPROXIMATE: 'PARTIAL',
  PARTIAL: 'PARTIAL',
  INCOMPLETE: 'PARTIAL',
  UNVERIFIED: 'UNVERIFIED',
  PRECISION_LIMITED: 'UNVERIFIED',
  FAILED: 'FAILED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
});
const STATUS_SEMANTICS = Object.freeze({
  VERIFIED: 'Perhitungan dan cakupan pemeriksaan yang didukung telah lolos verifikasi independen.',
  CALCULATION_OK: 'Nilai hitung lolos, tetapi interpretasi input belum dikonfirmasi.',
  APPROXIMATE: 'Hasil dekat dengan referensi, tetapi berada di luar toleransi utama.',
  PARTIAL: 'Pemeriksaan parsial lolos; kelengkapan atau cakupan bukti belum dijamin.',
  UNVERIFIED: 'Verifier tidak dapat memastikan kebenaran; ini bukan bukti hasil salah.',
  INCOMPLETE: 'Alias status lama; gunakan PARTIAL untuk hasil yang belum lengkap.',
  PRECISION_LIMITED: 'Batas representasi numerik menghalangi verifikasi presisi penuh.',
  FAILED: 'Hasil bertentangan dengan pemeriksaan atau invariant independen.',
  NOT_APPLICABLE: 'Jenis hasil tidak dapat dinilai dengan pemeriksaan ini.',
});
module.exports = { verify, STATUS, STATUS_CLASS, STATUS_SEMANTICS, verificationPolicy };
