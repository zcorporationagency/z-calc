'use strict';
/** Aljabar: persamaan polinomial real/kompleks hingga derajat 8 dan sistem linear hingga 3 variabel. */
const Extra = require('./lib/poly-extra');
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const P = require('../core/parser');
const CanonicalParser = require('../core/expr-parser');
const PolynomialProof = require('../core/engines/polynomial_completeness');

const { POLICY } = require('../core/precision/precision_policy');
const n = (v) => fmt.num(Math.abs(v) < 1e-12 ? 0 : v);
const OPT = { split: true, mulX: false, strip: false };

function vars(ast) {
  const s = new Set();
  P.walk(ast, (x) => { if (x.type === 'var' && x.name !== 'ans') s.add(x.name); });
  return s;
}

/** Kandidat akar numerik untuk persamaan non-polinomial; tidak dipakai sebagai bukti kelengkapan. */
function numericRoots(F, lo, hi) {
  const steps = 40000, h = (hi - lo) / steps, roots = [];
  const safe = (x) => { try { const y = F(x); return Number.isFinite(y) ? y : NaN; } catch { return NaN; } };
  const samples = new Array(steps + 1);
  let finiteCount = 0, exactZeroCount = 0;
  for (let i = 0; i <= steps; i++) {
    const x = lo + i * h, y = safe(x);
    samples[i] = { x, y };
    if (Number.isFinite(y)) { finiteCount++; if (y === 0) exactZeroCount++; }
  }
  // A dense zero plateau is an identity/many-solution candidate, not 40,000 isolated roots.
  if (finiteCount > steps * 0.9 && exactZeroCount > finiteCount * 0.9) {
    throw new ZError('Persamaan tampak identik pada banyak titik; pencarian numerik tidak dapat membuktikan seluruh domain solusi', 'Gunakan bentuk polinomial yang dapat dianalisis secara simbolik atau sederhanakan persamaan terlebih dahulu');
  }
  // Exact sample hits are retained only when the neighboring values do not form a zero plateau.
  for (let i = 0; i <= steps; i++) {
    const current = samples[i];
    if (current.y !== 0) continue;
    const before = samples[i - 1]?.y, after = samples[i + 1]?.y;
    if (before !== 0 && after !== 0) roots.push(current.x);
  }
  // Isolate roots with sign changes using bisection.
  for (let i = 0; i < steps; i++) {
    const { x: x0, y: y0 } = samples[i], { x: x1, y: y1 } = samples[i + 1];
    if (Number.isFinite(y0) && Number.isFinite(y1) && y0 !== 0 && y1 !== 0 && Math.sign(y0) !== Math.sign(y1)) {
      let a = x0, b = x1, fa = y0;
      for (let k = 0; k < 100; k++) {
        const m = (a + b) / 2, fm = safe(m);
        if (!Number.isFinite(fm)) break;
        if (fm === 0) { a = b = m; break; }
        if (Math.sign(fa) !== Math.sign(fm)) b = m; else { a = m; fa = fm; }
      }
      const root = (a + b) / 2;
      if (Math.abs(safe(root)) < POLICY.root.scanZero) roots.push(root);
    }
  }
  // Even-multiplicity roots touch zero without changing sign; inspect local minima of |f|.
  const golden = (a, b) => {
    const ratio = (Math.sqrt(5) - 1) / 2;
    let c = b - ratio * (b - a), d = a + ratio * (b - a);
    let fc = Math.abs(safe(c)), fd = Math.abs(safe(d));
    for (let k = 0; k < 80; k++) {
      if (fc <= fd) { b = d; d = c; fd = fc; c = b - ratio * (b - a); fc = Math.abs(safe(c)); }
      else { a = c; c = d; fc = fd; d = a + ratio * (b - a); fd = Math.abs(safe(d)); }
    }
    const x = (a + b) / 2;
    return { x, residual: Math.abs(safe(x)) };
  };
  for (let i = 1; i < steps; i++) {
    const before = samples[i - 1], current = samples[i], after = samples[i + 1];
    if (![before.y, current.y, after.y].every(Number.isFinite)) continue;
    const a0 = Math.abs(before.y), a1 = Math.abs(current.y), a2 = Math.abs(after.y);
    if (a1 >= a0 || a1 >= a2 || before.y * after.y < 0) continue;
    const candidate = golden(before.x, after.x);
    const localScale = Math.max(a0, a2, Number.MIN_VALUE);
    if (candidate.residual <= Math.max(Number.MIN_VALUE, localScale * POLICY.root.residual)) roots.push(candidate.x);
  }
  const snapped = roots.map((r) => (Math.abs(r - Math.round(r)) < POLICY.root.integerSnap ? Math.round(r) : parseFloat(r.toPrecision(12)))).sort((a, b) => a - b);
  const unique = [];
  for (const candidate of snapped) {
    const previous = unique.at(-1);
    const duplicateTolerance = POLICY.root.duplicate * Math.max(1, Math.abs(candidate), Math.abs(previous ?? 0));
    if (previous === undefined || Math.abs(candidate - previous) > duplicateTolerance) unique.push(candidate);
    else if (Math.abs(safe(candidate)) < Math.abs(safe(previous))) unique[unique.length - 1] = candidate;
    if (unique.length > 256) throw new ZError('Jumlah kandidat akar numerik melebihi batas 256', 'Persamaan ini memiliki terlalu banyak akar dalam selang pencarian untuk ditampilkan dengan aman');
  }
  return unique;
}

function numericSolve(F, v, text) {
  const trig = /\b(?:sin|cos|tan)\b/i.test(text);
  const [lo, hi] = trig ? [0, 360] : [-100, 100];
  const roots = numericRoots(F, lo, hi);
  if (!roots.length) throw new ZError(`Tidak ditemukan akar real terisolasi pada selang [${lo}, ${hi}]`, 'Persamaan mungkin tidak punya akar real, memiliki tak hingga solusi, atau akarnya di luar selang');
  const sub = (i) => '₀₁₂₃₄₅₆₇₈₉'[i + 1] || String(i + 1);
  return {
    formula: 'f(x) = 0 dicari numerik: isolasi perubahan tanda dan kandidat titik singgung, lalu perhalus akar',
    steps: [`Selang pencarian: [${lo}, ${hi}]${trig ? ' (sudut dalam derajat, satu putaran)' : ''}`, `Ditemukan ${roots.length} kandidat akar real`, 'Pencarian numerik adalah pembangkit kandidat dan tidak menjamin kelengkapan untuk fungsi umum'],
    result: roots[0], solutionValues: roots, resultLines: roots.map((r, i) => `${v}${roots.length > 1 ? sub(i) : ''} = ${n(r)}`), label: v,
    notes: trig ? ['Fungsi trigonometri berulang tiap 360°; hanya kandidat dalam 0°–360° yang ditampilkan'] : undefined,
  };
}

function parseCanonicalEquation(text) {
  try {
    const ast = CanonicalParser.parse(text, { units: true });
    return ast.type === 'Equation' ? ast : null;
  } catch { return null; }
}
function bigintLog10(value) {
  const text = (value < 0n ? -value : value).toString();
  const head = text.slice(0, 16);
  return Math.log10(Number(head)) + text.length - head.length;
}
function scaleRationalCoefficients(coefficients) {
  const logs = coefficients.map(value => value.n === 0n ? -Infinity : bigintLog10(value.n) - bigintLog10(value.d));
  const maximum = Math.max(...logs);
  if (!Number.isFinite(maximum)) return coefficients.map(() => 0);
  return coefficients.map((value, index) => {
    if (value.n === 0n) return 0;
    const magnitude = 10 ** (logs[index] - maximum);
    if (magnitude === 0 || !Number.isFinite(magnitude)) throw new ZError('Rentang koefisien terlalu lebar untuk representasi akar Number');
    return (value.n < 0n ? -1 : 1) * magnitude;
  });
}
function rationalAdd(a, b) { return reduceRational(a.n * b.d + b.n * a.d, a.d * b.d); }
function rationalMultiply(a, b) { return reduceRational(a.n * b.n, a.d * b.d); }
function rationalSubtract(a, b) { return reduceRational(a.n * b.d - b.n * a.d, a.d * b.d); }
function rationalDivide(a, b) { if (b.n === 0n) throw new ZError('Pembagian koefisien dengan nol'); return reduceRational(a.n * b.d, a.d * b.n); }
function bigintSqrt(value) {
  if (value < 0n) throw new ZError('Akar BigInt negatif tidak real');
  if (value < 2n) return value;
  let estimate = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  while (true) {
    const next = (estimate + value / estimate) >> 1n;
    if (next >= estimate) return estimate;
    estimate = next;
  }
}
function rationalSquareRoot(value) {
  if (value.n < 0n) return null;
  const numerator = bigintSqrt(value.n), denominator = bigintSqrt(value.d);
  if (numerator * numerator !== value.n || denominator * denominator !== value.d) return null;
  return reduceRational(numerator, denominator);
}
function rationalToNumber(value) {
  if (value.n === 0n) return 0;
  const log = bigintLog10(value.n) - bigintLog10(value.d);
  if (log > 308.25471555991675 || log < -323.3062153431158) throw new ZError('Akar berada di luar rentang Number yang dapat direpresentasikan');
  const numeratorText = (value.n < 0n ? -value.n : value.n).toString();
  const denominatorText = value.d.toString();
  const mantissa = text => Number(text.slice(0, 16)) / (10 ** (Math.min(16, text.length) - 1));
  const decimalExponent = numeratorText.length - denominatorText.length;
  const result = (value.n < 0n ? -1 : 1) * (mantissa(numeratorText) / mantissa(denominatorText)) * (10 ** decimalExponent);
  if (!Number.isFinite(result) || result === 0) throw new ZError('Akar berada di luar rentang Number yang dapat direpresentasikan');
  return result;
}
function reduceRational(numerator, denominator) {
  if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
  let a = numerator < 0n ? -numerator : numerator, b = denominator;
  while (b) [a, b] = [b, a % b];
  const divisor = a || 1n;
  return { n: numerator / divisor, d: denominator / divisor };
}
function formatRootResult(v, roots, steps, extras = {}) {
  const cleanRoots = roots.map(value => Object.is(value, -0) ? 0 : value);
  const sub = i => '₀₁₂₃₄₅₆₇₈₉'[i + 1] || String(i + 1);
  return {
    formula: 'Polinomial dianalisis dari koefisien eksak; akar dibuktikan dengan rumus tertutup atau isolasi Sturm',
    steps,
    result: cleanRoots.length ? cleanRoots[0] : 'tidak ada akar real',
    solutionValues: cleanRoots,
    resultLines: cleanRoots.map((root, index) => `${v}${cleanRoots.length > 1 ? sub(index) : ''} = ${n(root)}`),
    label: v,
    ...extras,
  };
}
function solvePolynomialEquation(equation, variable) {
  if (!equation) return null;
  const coefficients = PolynomialProof.polynomialFromAst(equation, variable);
  if (!coefficients) return null;
  const degree = coefficients.length - 1;
  if (degree < 0) {
    return { formula: 'Identitas polinomial', steps: ['Kedua ruas identik sebagai polinomial; setiap nilai real memenuhi persamaan'], result: 'tak hingga solusi', resultLines: ['tak hingga solusi (semua bilangan real memenuhi)'], notes: ['Domain real penuh untuk bentuk polinomial yang didukung'] };
  }
  if (degree === 0) {
    return { formula: 'Persamaan konstanta', steps: [`Selisih kedua ruas adalah konstanta ${coefficients[0].n}/${coefficients[0].d} yang tidak nol`], result: 'tidak ada solusi', resultLines: ['tidak ada solusi'] };
  }
  if (degree >= 3) {
    const proof = PolynomialProof.analyzePolynomialEquation(equation, variable);
    if (!proof) return null;
    const steps = [`Derajat polinomial: ${proof.degree}`, `Isolasi akar real berbeda menggunakan Sturm sequence rasional eksak`, `Jumlah akar real berbeda: ${proof.roots.length}`, 'Seluruh akar real berada dalam interval isolasi yang saling lepas'];
    return formatRootResult(variable, proof.roots, steps, { notes: ['Kelengkapan dibuktikan untuk seluruh akar real berbeda; akar berulang dihitung satu kali sebagai nilai akar'] });
  }
  if (degree === 1) {
    const scaled = scaleRationalCoefficients(coefficients);
    const [c, b] = scaled;
    const root = rationalToNumber(rationalDivide({ n: -coefficients[0].n, d: coefficients[0].d }, coefficients[1]));
    if (!Number.isFinite(root)) throw new ZError('Akar linear berada di luar rentang Number');
    return formatRootResult(variable, [root], [`Koefisien linear dinormalisasi: ${b}${variable} + ${c} = 0`, `${variable} = −c/b = ${n(root)}`]);
  }
  const [constant, linear, quadratic] = coefficients;
  const exactDiscriminant = rationalSubtract(
    rationalMultiply(linear, linear),
    rationalMultiply({ n: 4n, d: 1n }, rationalMultiply(quadratic, constant)),
  );
  const sign = exactDiscriminant.n < 0n ? -1 : exactDiscriminant.n > 0n ? 1 : 0;
  if (sign === 0) {
    const root = rationalToNumber(rationalDivide({ n: -linear.n, d: linear.d }, rationalMultiply({ n: 2n, d: 1n }, quadratic)));
    if (!Number.isFinite(root)) throw new ZError('Akar kuadrat berada di luar rentang Number');
    return formatRootResult(variable, [root], [`Diskriminan rasional eksak D = 0`, `${variable} = −b/(2a) = ${n(root)}`], { notes: ['Akar berulang ditampilkan satu kali'] });
  }
  if (sign > 0) {
    const squareRoot = rationalSquareRoot(exactDiscriminant);
    if (squareRoot) {
      const negativeLinear = { n: -linear.n, d: linear.d };
      const denominator = rationalMultiply({ n: 2n, d: 1n }, quadratic);
      const plusRoot = rationalToNumber(rationalDivide(rationalAdd(negativeLinear, squareRoot), denominator));
      const minusRoot = rationalToNumber(rationalDivide(rationalSubtract(negativeLinear, squareRoot), denominator));
      return formatRootResult(variable, [plusRoot, minusRoot], [`Diskriminan rasional eksak D > 0 dan √D dapat direpresentasikan sebagai rasional eksak`, 'Kedua akar dihitung dengan operasi rasional BigInt sebelum konversi ke Number']);
    }
  }
  const scaled = scaleRationalCoefficients(coefficients);
  const [c, b, a] = scaled;
  const normalizedDiscriminant = b * b - 4 * a * c;
  if (sign > 0) {
    if (!(normalizedDiscriminant > 0) || !Number.isFinite(normalizedDiscriminant)) throw new ZError('Akar real kuadrat terlalu berdekatan untuk dipisahkan secara stabil sebagai Number');
    const squareRoot = Math.sqrt(normalizedDiscriminant);
    const q = -0.5 * (b + (b < 0 ? -squareRoot : squareRoot));
    const roots = q === 0 ? [(-b + squareRoot) / (2 * a), (-b - squareRoot) / (2 * a)] : (b < 0 ? [q / a, c / q] : [c / q, q / a]);
    if (roots.some(root => !Number.isFinite(root))) throw new ZError('Akar kuadrat berada di luar rentang Number');
    return formatRootResult(variable, roots, [`Diskriminan rasional eksak D > 0`, `D ternormalisasi = ${n(normalizedDiscriminant)}`, `Akar dihitung dengan rumus kuadrat stabil untuk mengurangi cancellation`]);
  }
  const real = -b / (2 * a), imaginary = Math.sqrt(Math.abs(normalizedDiscriminant)) / (2 * Math.abs(a));
  if (![real, imaginary].every(Number.isFinite)) throw new ZError('Akar kompleks berada di luar rentang Number');
  const realPart = Math.abs(real) < 1e-12 ? 0 : real;
  const imaginaryPart = Math.abs(imaginary - 1) < 1e-12 ? '' : n(imaginary);
  const rootsText = realPart === 0 ? `${variable} = ±${imaginaryPart}i` : `${variable} = ${n(realPart)} ± ${imaginaryPart}i`;
  const solutionValues = [{ re: realPart, im: imaginary }, { re: realPart, im: -imaginary }];
  return { formula: 'x = (−b ± √D) / 2a', steps: [`Diskriminan rasional eksak D < 0`, 'Persamaan tidak memiliki akar real; dua akar kompleks berupa pasangan konjugat', rootsText], result: rootsText, solutionValues, allRoots: solutionValues };
}

function single(f, v, ctx, text = '', equation = null) {
  const polynomial = solvePolynomialEquation(equation, v);
  if (polynomial) return polynomial;
  const F = (x) => f({ [v]: x });
  try {
    F(0);
  } catch (error) {
    if (!(error && error.isZ && /pembagian dengan nol|tidak terdefinisi|tidak finite/i.test(error.message))) throw error;
  }
  return numericSolve(F, v, text);
}

function affine(node, names) {
  const zero = () => ({ constant: 0, coefficients: names.map(() => 0) });
  const scale = (form, factor) => ({ constant: form.constant * factor, coefficients: form.coefficients.map(value => value * factor) });
  const add = (left, right, sign = 1) => ({ constant: left.constant + sign * right.constant, coefficients: left.coefficients.map((value, index) => value + sign * right.coefficients[index]) });
  if (!node) return null;
  if (node.type === 'num') return { constant: node.v, coefficients: names.map(() => 0) };
  if (node.type === 'var') {
    const index = names.indexOf(node.name);
    if (index < 0) return null;
    const value = zero(); value.coefficients[index] = 1; return value;
  }
  if (node.type === 'un') {
    const value = affine(node.a, names);
    return value ? scale(value, -1) : null;
  }
  if (node.type !== 'bin') return null;
  const left = affine(node.l, names), right = affine(node.r, names);
  if (!left || !right) return null;
  const leftConstant = left.coefficients.every(value => value === 0);
  const rightConstant = right.coefficients.every(value => value === 0);
  if (node.op === '+') return add(left, right);
  if (node.op === '-') return add(left, right, -1);
  if (node.op === '*') {
    if (leftConstant) return scale(right, left.constant);
    if (rightConstant) return scale(left, right.constant);
    return null;
  }
  if (node.op === '/') {
    if (!rightConstant || right.constant === 0) return null;
    return scale(left, 1 / right.constant);
  }
  if (node.op === '^' && rightConstant && Number.isInteger(right.constant)) {
    if (right.constant === 1) return left;
    if (right.constant === 0 && leftConstant && left.constant !== 0) return { constant: 1, coefficients: names.map(() => 0) };
  }
  return null;
}

function system(equations, names, ctx) {
  const variableCount = names.length;
  const forms = equations.map(({ left, right }) => {
    const lhs = affine(left, names), rhs = affine(right, names);
    if (!lhs || !rhs) throw new ZError('Sistem harus linear', 'Perkalian variabel dengan variabel, pembagian dengan variabel, dan fungsi non-linear tidak didukung pada solver sistem linear');
    return {
      coefficients: lhs.coefficients.map((value, index) => value - rhs.coefficients[index]),
      constant: lhs.constant - rhs.constant,
    };
  });
  if (forms.some(form => ![form.constant, ...form.coefficients].every(Number.isFinite))) throw new ZError('Koefisien sistem harus finite');
  const matrix = forms.map(form => [...form.coefficients, -form.constant]);
  const steps = matrix.map((row, index) => `Persamaan ${index + 1}: ${row.slice(0, variableCount).map((value, i) => `${n(value)}${names[i]}`).join(' + ').replace(/\+ -/g, '− ')} = ${n(row[variableCount])}`);
  // Normalize each equation by its coefficient scale so small but well-scaled equations
  // are not mistaken for singular rows merely because their units are small.
  for (const row of matrix) {
    const coefficientScale = Math.max(0, ...row.slice(0, variableCount).map(Math.abs));
    if (coefficientScale > 0) for (let column = 0; column <= variableCount; column++) row[column] /= coefficientScale;
  }
  const tolerance = 1e-12;
  const pivotColumns = [];
  let pivotRow = 0;
  for (let column = 0; column < variableCount && pivotRow < matrix.length; column++) {
    let best = pivotRow;
    for (let row = pivotRow + 1; row < matrix.length; row++) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[best][column])) best = row;
    }
    if (Math.abs(matrix[best][column]) <= tolerance) continue;
    [matrix[pivotRow], matrix[best]] = [matrix[best], matrix[pivotRow]];
    const pivot = matrix[pivotRow][column];
    for (let j = column; j <= variableCount; j++) matrix[pivotRow][j] /= pivot;
    for (let row = 0; row < matrix.length; row++) {
      if (row === pivotRow) continue;
      const factor = matrix[row][column];
      if (factor === 0) continue;
      for (let j = column; j <= variableCount; j++) matrix[row][j] -= factor * matrix[pivotRow][j];
    }
    pivotColumns.push(column);
    pivotRow++;
  }
  if (matrix.some(row => !row.every(Number.isFinite))) throw new ZError('Eliminasi sistem mengalami overflow numerik');
  const inconsistent = matrix.some(row => row.slice(0, variableCount).every(value => Math.abs(value) <= tolerance) && Math.abs(row[variableCount]) > tolerance);
  if (inconsistent) {
    return {
      formula: ctx.t('Eliminasi Gauss-Jordan dan pemeriksaan rank matriks augmented'),
      subst: `${forms.length} persamaan, ${variableCount} variabel (${names.join(', ')})`,
      steps: [...steps, `rank(A) = ${pivotColumns.length}; rank([A|b]) lebih besar`, 'Sistem inkonsisten sehingga tidak mempunyai solusi'],
      result: 'tidak ada solusi', resultLines: ['tidak ada solusi'],
      notes: ['Klasifikasi konsistensi berdasarkan eliminasi matriks augmented'],
    };
  }
  if (pivotColumns.length < variableCount) {
    return {
      formula: ctx.t('Eliminasi Gauss-Jordan dan pemeriksaan rank matriks'),
      subst: `${forms.length} persamaan, ${variableCount} variabel (${names.join(', ')})`,
      steps: [...steps, `rank(A) = ${pivotColumns.length} < ${variableCount}`, 'Sistem konsisten tetapi memiliki variabel bebas'],
      result: 'tak hingga solusi', resultLines: ['tak hingga solusi', `Variabel bebas: ${names.filter((_, index) => !pivotColumns.includes(index)).join(', ')}`],
      notes: ['Solusi parametrik tidak dituliskan otomatis; klasifikasi jumlah solusi sudah ditentukan dari rank matriks'],
    };
  }
  const solution = Array(variableCount).fill(0);
  pivotColumns.forEach((column, row) => { solution[column] = matrix[row][variableCount]; });
  if (solution.some(value => !Number.isFinite(value))) throw new ZError('Solusi sistem berada di luar rentang Number');
  const residual = Math.max(...forms.map(form => Math.abs(form.constant + form.coefficients.reduce((sum, coefficient, index) => sum + coefficient * solution[index], 0))));
  if (residual > 1e-8 * Math.max(1, ...forms.map(form => Math.abs(form.constant)))) throw new ZError('Residual sistem terlalu besar setelah eliminasi; solusi numerik tidak diterima');
  const lines = names.map((name, index) => `${name} = ${n(solution[index])}`);
  return {
    formula: ctx.t('Eliminasi Gauss-Jordan dengan pivoting parsial'),
    subst: `${forms.length} persamaan, ${variableCount} variabel (${names.join(', ')})`,
    steps: [...steps, `rank(A) = ${variableCount}`, `Residual maksimum = ${n(residual)}`, ...lines],
    result: solution[0], resultLines: lines,
  };
}

/** Derajat ≥ 3: tambahkan akar kompleks agar jawaban tidak terlihat lengkap padahal hanya akar real. */
function withComplexRoots(r, source, v) {
  let c;
  try { const [L, R = '0'] = source.split('='); c = Extra.toCoefficients(`(${L})-(${R})`, v); } catch { return r; }
  if (c.length < 4) return r;
  const all = Extra.complexRoots(c);
  if (!all) return r;
  const complex = all.filter(([, im]) => Math.abs(im) > 1e-5).sort((p, q) => p[0] - q[0] || q[1] - p[1]);
  if (!complex.length) return r;
  const part = (re, im) => { const i = Extra.show(Math.abs(im)); const coef = i === '1' ? 'i' : `${i}i`; return Math.abs(re) < 1e-10 ? `${im < 0 ? '−' : ''}${coef}` : `${Extra.show(re)} ${im < 0 ? '−' : '+'} ${coef}`; };
  const lines = complex.map(([re, im]) => `${v} = ${part(re, im)}`);
  const complexRoots = all.map(([re, im]) => ({ re, im: Math.abs(im) <= 1e-5 ? 0 : im }));
  const solutionValues = [...(r.solutionValues || []), ...complexRoots.filter(root => Math.abs(root.im) > 1e-5)];
  return { ...r, allRoots: complexRoots, solutionValues, resultLines: [...(r.resultLines || [String(r.result)]), ...lines], notes: [...(r.notes || []), 'Akar kompleks dihitung numerik (Durand–Kerner)'] };
}

module.exports = {
  name: 'aljabar',
  description: 'Persamaan polinomial (akar real/kompleks) hingga derajat 8 dan sistem linear hingga 3 variabel',
  keywords: ['selesaikan', 'persamaan', 'persamaan linear', 'persamaan kuadrat', 'sistem persamaan', 'system of equations', 'simultaneous equations', 'system', 'diskriminan', 'aljabar', 'tentukan nilai'],
  patterns: [{ re: /\b(?:system\s+of\s+equations|simultaneous\s+equations|system)\b/i, w: 14 }, { re: /^(?=[^=]*=[^=]*$)(?=.*\b[xyz]\b)(?:\s|[\d.+\-*/^()=xyz]|\b(?:sin|cos|tan|ln|log|exp|sqrt|abs)\b)+$/i, w: 12 },
    { re: /^(?=.*=)(?=.*[xyz])[\dxyz+\-*/^().\s=×÷]+$/i, w: 8 },
    { re: /^(?!.*(?:->|→|\blim))(?:[^=]*[xyz][^=]*(?:<=|>=|<|>|≤|≥)|[^=]*(?:<=|>=|<|>|≤|≥)[^=]*[xyz]\b)|^\s*\|[^|]*[xyz][^|]*\|\s*=/i, w: 14 },
    { re: /=.*[;,&].*=|=.*\bdan\b.*=/i, w: 3 },
    { re: /\b(?:selesaikan|carilah?|tentukan)\b.*=/i, w: 6 },
  ],
  formulas: { linear: 'ax + b = 0 → x = −b/a', kuadrat: 'x = (−b ± √(b²−4ac)) / 2a', diskriminan: 'D = b² − 4ac', cramer: 'x = Dx/D, y = Dy/D' },
  note: 'Persamaan linear, kuadrat, dan sistem',
  solve(input, ctx) {
    const relation = String(input).replace(/^\s*(?:selesaikan|tentukan|solve|cari)\s+(?:pertidaksamaan\s+|persamaan\s+)?/i, '').replace(/≥/g, '>=').replace(/≤/g, '<=').trim();
    const absolute = relation.match(/^\|([^|<>=]+)\|\s*=\s*([+-]?\d+(?:\.\d+)?)$/);
    if (absolute) {
      const [, inner, value] = absolute, c = Number(value), v = (inner.match(/[a-z]/i) || ['x'])[0];
      const k = Extra.toCoefficients(inner, v);
      if (k.length !== 2) throw new ZError('Nilai mutlak baru didukung untuk bentuk linear |ax+b| = c');
      const roots = c < 0 ? [] : [...new Set([(c - k[0]) / k[1], (-c - k[0]) / k[1]])].sort((a, b) => a - b);
      return { formula: '|u| = c → u = c atau u = −c (c ≥ 0)', subst: relation, steps: c < 0 ? ['Nilai mutlak tidak pernah negatif'] : [`${inner} = ${c} atau ${inner} = ${-c}`], result: roots.length ? roots[0] : 'tidak ada solusi', resultLines: roots.length ? roots.map((r) => `${v} = ${Extra.show(r)}`) : ['tidak ada solusi'] };
    }
    const ineq = /->|→|\b(?:lim|limit)\b/i.test(relation) ? null : relation.match(/^([^<>=|]+)(<=|>=|<|>)([^<>=|]+)$/);
    if (ineq) {
      const [, L, op, R] = ineq, v = ((L + R).match(/\b[xyz]\b|[xyz](?![a-z])/i) || ['x'])[0];
      const k = Extra.toCoefficients(`(${L})-(${R})`, v);
      if (k.length > 5) throw new ZError('Pertidaksamaan baru didukung sampai derajat 4');
      const answer = Extra.inequality(k, op, v);
      return { formula: 'Cari akar, lalu uji tanda tiap interval', subst: relation, steps: [`Titik kritis: ${answer.roots.map(Extra.show).join(', ') || 'tidak ada'}`, answer.text], result: answer.text, resultLines: [answer.text] };
    }
    const withoutCommand = input.replace(/^\s*(?:selesaikan|tentukan|carilah?|hitung|solve|cari)\s+(?:nilai\s+)?(?:persamaan\s+(?:linear|kuadrat)?\s*)?/i, '').replace(/^persamaan\s+(?:linear|kuadrat)?\s*/i, '');
    const s = withoutCommand.replace(/^\s*(?:(?:sistem(?:\s+persamaan)?)|(?:system(?:\s+of\s+equations)?)|(?:simultaneous\s+equations))\s+(?=[\s\S]*=)/i, '');
    const eqs = s.split(/\s*(?:;|&|\bdan\b|,(?=[^()]*(?:=|$)))\s*/i).filter((x) => x.trim());
    const equations = [], functions = [], all = new Set();
    for (const e of eqs) {
      const [L, R = '0', ...extra] = e.split('=');
      if (extra.length) throw new ZError('Satu persamaan hanya boleh punya satu tanda "="');
      const l = ctx.parse(L, OPT), r = ctx.parse(R, OPT);
      vars(l).forEach((v) => all.add(v)); vars(r).forEach((v) => all.add(v));
      equations.push({ left: l, right: r, source: e });
      functions.push((values) => ctx.evalAst(l, values) - ctx.evalAst(r, values));
    }
    const names = [...all].sort();
    if (!names.length) throw new ZError('Tidak ada variabel pada persamaan', 'Contoh: 2x+3=7');
    if (names.length > 3) throw new ZError('Maksimal 3 variabel');
    if (equations.length > 8) throw new ZError('Maksimal 8 persamaan dalam satu sistem');
    if (names.length === 1 && equations.length === 1) {
      const equation = parseCanonicalEquation(eqs[0]);
      let r = single(functions[0], names[0], ctx, eqs[0], equation);
      r = withComplexRoots(r, eqs[0], names[0]);
      return { ...r, formula: typeof r.formula === 'string' ? ctx.t(r.formula) : r.formula, steps: (r.steps || []).map(ctx.t), subst: r.subst && ctx.t(r.subst), substLabel: 'Bentuk baku', notes: [...(r.notes || []), `Persamaan: ${eqs[0].trim()}`] };
    }
    return system(equations, names, ctx);
  },
};
