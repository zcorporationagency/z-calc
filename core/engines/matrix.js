'use strict';

const X = require('../precision/exact_ops');
const { POLICY } = require('../precision/precision_policy');
const config = require('../../config');
const { ZError } = require('../../utils/guard');

function finiteMatrix(matrix, label = 'Operasi matriks') {
  if (matrix.some(row => row.some(value => !Number.isFinite(value)))) {
    throw new ZError(`${label} menghasilkan overflow numerik`);
  }
  return matrix;
}

function finiteScalar(value, label = 'Operasi matriks') {
  if (!Number.isFinite(value)) throw new ZError(`${label} menghasilkan overflow numerik`);
  return value;
}

function validate(matrix) {
  if (!Array.isArray(matrix) || !matrix.length || !Array.isArray(matrix[0]) || !matrix[0].length) {
    throw new ZError('Matriks harus berupa array 2D tidak kosong');
  }
  const columns = matrix[0].length;
  if (matrix.some(row => !Array.isArray(row) || row.length !== columns || row.some(value => typeof value !== 'number' || !Number.isFinite(value)))) {
    throw new ZError('Dimensi atau elemen matriks tidak valid');
  }
  const limits = config.get().limits;
  if (matrix.length > limits.matrixRows || columns > limits.matrixCols || matrix.length * columns > limits.matrixCells) {
    throw new ZError('Ukuran matriks melewati batas konfigurasi');
  }
  return [matrix.length, columns];
}

function validateTolerance(tolerance) {
  if (typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance <= 0 || tolerance >= 1) {
    throw new ZError('Toleransi matriks harus finite dan berada di antara 0 dan 1');
  }
  return tolerance;
}

function scales(matrix) {
  return {
    rows: matrix.map(row => row.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0)),
    columns: matrix[0].map((_, column) => matrix.reduce((largest, row) => Math.max(largest, Math.abs(row[column])), 0)),
  };
}

// Threshold relatif terhadap skala baris DAN kolom. Ini mempertahankan matriks
// yang seluruh elemennya kecil (mis. 1e-14 * I), tanpa mengabaikan pivot lemah
// hanya karena satu elemen lain pada matriks jauh lebih besar.
function pivotThreshold(rowScale, columnScale, tolerance) {
  const reference = Math.min(rowScale, columnScale);
  return reference === 0 ? 0 : tolerance * reference;
}

function pivotRow(matrix, startRow, column, rowScales) {
  let best = startRow;
  let bestRatio = -1;
  for (let row = startRow; row < matrix.length; row++) {
    const scale = rowScales[row];
    const ratio = scale === 0 ? 0 : Math.abs(matrix[row][column]) / scale;
    if (ratio > bestRatio) {
      best = row;
      bestRatio = ratio;
    }
  }
  return best;
}

function swapRows(matrix, a, b) {
  if (a !== b) [matrix[a], matrix[b]] = [matrix[b], matrix[a]];
}

function same(A, B) {
  const [rows, columns] = validate(A);
  const [otherRows, otherColumns] = validate(B);
  if (rows !== otherRows || columns !== otherColumns) throw new ZError('Dimensi matriks harus sama');
  return [rows, columns];
}

function add(A, B) {
  same(A, B);
  return finiteMatrix(A.map((row, i) => row.map((value, j) => value + B[i][j])), 'Penjumlahan matriks');
}

function sub(A, B) {
  same(A, B);
  return finiteMatrix(A.map((row, i) => row.map((value, j) => value - B[i][j])), 'Pengurangan matriks');
}

function mul(A, B) {
  const [rows, inner] = validate(A);
  const [otherInner, columns] = validate(B);
  if (inner !== otherInner) throw new ZError('Jumlah kolom A harus sama dengan jumlah baris B');
  const result = Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => {
    let sum = 0;
    for (let k = 0; k < inner; k++) sum += A[i][k] * B[k][j];
    return sum;
  }));
  return finiteMatrix(result, 'Perkalian matriks');
}

function transpose(A) {
  validate(A);
  return A[0].map((_, column) => A.map(row => row[column]));
}

function determinant(A, tolerance = config.get().precision.tolerance) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('Determinan hanya untuk matriks persegi');
  validateTolerance(tolerance);
  const matrix = A.map(row => row.slice());
  const { rows: rowScales, columns: columnScales } = scales(A);
  let sign = 1;
  let determinantValue = 1;

  for (let column = 0; column < rows; column++) {
    const selected = pivotRow(matrix, column, column, rowScales);
    const threshold = pivotThreshold(rowScales[selected], columnScales[column], tolerance);
    if (Math.abs(matrix[selected][column]) <= threshold) return 0;
    if (selected !== column) {
      swapRows(matrix, selected, column);
      [rowScales[selected], rowScales[column]] = [rowScales[column], rowScales[selected]];
      sign *= -1;
    }

    const pivot = matrix[column][column];
    const previousDeterminant = determinantValue;
    determinantValue *= pivot;
    if (!Number.isFinite(determinantValue)) throw new ZError('Determinan menghasilkan overflow numerik');
    if (determinantValue === 0 && previousDeterminant !== 0 && pivot !== 0) {
      throw new ZError('Determinan mengalami underflow di luar rentang Number; hasil nol tidak dapat dipercaya');
    }

    for (let row = column + 1; row < rows; row++) {
      const factor = matrix[row][column] / pivot;
      matrix[row][column] = 0;
      for (let j = column + 1; j < columns; j++) matrix[row][j] -= factor * matrix[column][j];
    }
  }
  return finiteScalar(sign * determinantValue, 'Determinan');
}

function inverse(A, tolerance = config.get().precision.tolerance) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('Invers hanya untuk matriks persegi');
  validateTolerance(tolerance);
  const matrix = A.map((row, i) => row.concat(row.map((_, j) => i === j ? 1 : 0)));
  const { rows: rowScales, columns: columnScales } = scales(A);

  for (let column = 0; column < rows; column++) {
    const selected = pivotRow(matrix, column, column, rowScales);
    const threshold = pivotThreshold(rowScales[selected], columnScales[column], tolerance);
    if (Math.abs(matrix[selected][column]) <= threshold) throw new ZError('Matriks singular atau terlalu ill-conditioned: invers tidak stabil');
    swapRows(matrix, selected, column);
    [rowScales[selected], rowScales[column]] = [rowScales[column], rowScales[selected]];

    const pivot = matrix[column][column];
    for (let j = 0; j < 2 * rows; j++) matrix[column][j] /= pivot;
    for (let row = 0; row < rows; row++) {
      if (row === column) continue;
      const factor = matrix[row][column];
      if (factor === 0) continue;
      for (let j = 0; j < 2 * rows; j++) matrix[row][j] -= factor * matrix[column][j];
      matrix[row][column] = 0;
    }
  }
  // Jangan membulatkan elemen invers kecil dengan toleransi absolut: elemen
  // tersebut mungkin justru nilai sah dari invers matriks berskala besar.
  return finiteMatrix(matrix.map(row => row.slice(rows)), 'Invers matriks');
}

function rref(A, tolerance = config.get().precision.tolerance) {
  validate(A);
  validateTolerance(tolerance);
  const matrix = A.map(row => row.slice());
  const { rows: rowScales, columns: columnScales } = scales(A);
  let pivotIndex = 0;
  const pivots = [];

  for (let column = 0; column < matrix[0].length && pivotIndex < matrix.length; column++) {
    const selected = pivotRow(matrix, pivotIndex, column, rowScales);
    const threshold = pivotThreshold(rowScales[selected], columnScales[column], tolerance);
    if (Math.abs(matrix[selected][column]) <= threshold) continue;

    swapRows(matrix, pivotIndex, selected);
    [rowScales[pivotIndex], rowScales[selected]] = [rowScales[selected], rowScales[pivotIndex]];
    const pivot = matrix[pivotIndex][column];
    for (let j = 0; j < matrix[0].length; j++) matrix[pivotIndex][j] /= pivot;

    for (let row = 0; row < matrix.length; row++) {
      if (row === pivotIndex) continue;
      const factor = matrix[row][column];
      if (factor === 0) continue;
      for (let j = 0; j < matrix[0].length; j++) matrix[row][j] -= factor * matrix[pivotIndex][j];
      matrix[row][column] = 0;
    }
    pivots.push(column);
    pivotIndex++;
  }
  const result = {
    matrix: finiteMatrix(matrix, 'Gauss-Jordan'),
    pivots,
    rank: pivots.length,
  };
  // Skala baris hanya metadata internal untuk pemeriksaan konsistensi solve().
  // Jangan munculkan field tambahan pada API publik/serialisasi hasil RREF.
  Object.defineProperty(result, 'rowScales', { value: rowScales, enumerable: false });
  return result;
}

function rank(A, tolerance = config.get().precision.tolerance) {
  return rref(A, tolerance).rank;
}

/** b − Ax dihitung eksak (BigInt) lalu dibulatkan sekali. */
function exactResidual(A, x, b) {
  return A.map((row, i) => X.residual(b[i], row, x));
}

/** Iterative refinement: koreksi hanya diterima bila residual benar-benar mengecil. */
function refine(A, b, x, tolerance) {
  let best = x, residual = exactResidual(A, x, b), norm = Math.max(...residual.map(Math.abs)), steps = 0;
  while (norm > 0 && steps < POLICY.matrix.refinementSteps) {
    let next;
    try { const delta = solveDirect(A, residual, tolerance); next = best.map((v, i) => v + delta[i]); } catch (error) { if (error && error.isZ) break; throw error; }
    if (!next.every(Number.isFinite)) break;
    const nextResidual = exactResidual(A, next, b), nextNorm = Math.max(...nextResidual.map(Math.abs));
    if (!(nextNorm < norm)) break;
    best = next; residual = nextResidual; norm = nextNorm; steps++;
  }
  return { solution: best, residualNorm: norm, steps };
}

function solve(A, b, tolerance = config.get().precision.tolerance) {
  const x = solveDirect(A, b, tolerance);
  return A.length === A[0].length ? refine(A, b, x, tolerance).solution : x;
}

/** SVD (nilai singular) dengan rotasi Jacobi satu sisi; A = U·diag(S)·Vᵀ. */
function svd(A) {
  const [rows, columns] = validate(A);
  if (rows < columns) { const t = svd(transpose(A)); return { U: t.V, S: t.S, V: t.U, rank: t.rank, conditionNumber: t.conditionNumber }; }
  const scale = Math.max(...A.map(row => Math.max(...row.map(Math.abs)))) || 1;
  const W = Array.from({ length: columns }, (_, j) => A.map(row => row[j] / scale));
  const V = Array.from({ length: columns }, (_, j) => Array.from({ length: columns }, (__, i) => (i === j ? 1 : 0)));
  const dot = (a, c) => a.reduce((sum, v, i) => sum + v * c[i], 0);
  const rotate = (list, p, q, c, s) => {
    for (let i = 0; i < list[p].length; i++) {
      const a = list[p][i], d = list[q][i];
      list[p][i] = c * a - s * d; list[q][i] = s * a + c * d;
    }
  };
  let converged = false;
  for (let sweep = 0; sweep < POLICY.matrix.svdSweeps && !converged; sweep++) {
    converged = true;
    for (let p = 0; p < columns - 1; p++) for (let q = p + 1; q < columns; q++) {
      const alpha = dot(W[p], W[p]), beta = dot(W[q], W[q]), gamma = dot(W[p], W[q]);
      if (gamma === 0 || Math.abs(gamma) <= Number.EPSILON * Math.sqrt(alpha) * Math.sqrt(beta)) continue;
      converged = false;
      const zeta = (beta - alpha) / (2 * gamma);
      const t = (Math.sign(zeta) || 1) / (Math.abs(zeta) + Math.hypot(1, zeta));
      const c = 1 / Math.hypot(1, t), s = c * t;
      rotate(W, p, q, c, s); rotate(V, p, q, c, s);
    }
  }
  if (!converged) throw new ZError('SVD tidak konvergen dalam batas iterasi');
  const norms = W.map(col => Math.hypot(...col));
  const order = norms.map((_, i) => i).sort((a, b) => norms[b] - norms[a]);
  const cutoff = rows * Number.EPSILON * norms[order[0]];
  const S = order.map(i => norms[i] * scale);
  const rankValue = order.filter(i => norms[i] > cutoff).length;
  // Kolom U untuk nilai singular nol dibiarkan nol (bentuk tipis).
  const U = Array.from({ length: rows }, (_, r) => order.map(i => (norms[i] > cutoff ? W[i][r] / norms[i] : 0)));
  const Vm = Array.from({ length: columns }, (_, r) => order.map(i => V[i][r]));
  finiteMatrix([S], 'SVD');
  return { U, S, V: Vm, rank: rankValue, conditionNumber: rankValue < columns ? Infinity : S[0] / S[S.length - 1] };
}

function solveDirect(A, b, tolerance) {
  const [rows, columns] = validate(A);
  if (!Array.isArray(b) || b.length !== rows || b.some(value => typeof value !== 'number' || !Number.isFinite(value))) {
    throw new ZError('Vektor konstanta tidak sesuai jumlah baris atau berisi nilai tidak valid');
  }
  const augmented = A.map((row, i) => row.concat([b[i]]));
  const reduced = rref(augmented, tolerance);
  for (let i = 0; i < reduced.matrix.length; i++) {
    const row = reduced.matrix[i];
    const coefficientMax = Math.max(0, ...row.slice(0, columns).map(Math.abs));
    const rowScale = reduced.rowScales[i] || 0;
    const threshold = tolerance * rowScale;
    if (coefficientMax <= threshold && Math.abs(row[columns]) > threshold) {
      throw new ZError('Sistem persamaan tidak konsisten');
    }
  }
  if (reduced.rank < columns) throw new ZError('Sistem memiliki solusi tak tunggal');
  const solution = Array(columns).fill(0);
  reduced.pivots.forEach((pivot, i) => { if (pivot < columns) solution[pivot] = reduced.matrix[i][columns]; });
  return solution.map(value => finiteScalar(value, 'Solusi sistem linear'));
}

function gaussianElimination(A, tolerance = config.get().precision.tolerance) {
  validate(A);
  validateTolerance(tolerance);
  const matrix = A.map(row => row.slice());
  const { rows: rowScales, columns: columnScales } = scales(A);
  let pivotIndex = 0;
  const pivots = [];

  for (let column = 0; column < matrix[0].length && pivotIndex < matrix.length; column++) {
    const selected = pivotRow(matrix, pivotIndex, column, rowScales);
    const threshold = pivotThreshold(rowScales[selected], columnScales[column], tolerance);
    if (Math.abs(matrix[selected][column]) <= threshold) continue;
    swapRows(matrix, selected, pivotIndex);
    [rowScales[selected], rowScales[pivotIndex]] = [rowScales[pivotIndex], rowScales[selected]];
    for (let row = pivotIndex + 1; row < matrix.length; row++) {
      const factor = matrix[row][column] / matrix[pivotIndex][column];
      matrix[row][column] = 0;
      for (let j = column + 1; j < matrix[0].length; j++) matrix[row][j] -= factor * matrix[pivotIndex][j];
    }
    pivots.push(column);
    pivotIndex++;
  }
  return { matrix: finiteMatrix(matrix, 'Eliminasi Gauss'), pivots, rank: pivots.length };
}

function lu(A, tolerance = config.get().precision.tolerance) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('LU decomposition memerlukan matriks persegi');
  validateTolerance(tolerance);
  const lower = Array.from({ length: rows }, () => Array(rows).fill(0));
  const upper = A.map(row => row.slice());
  const permutation = Array.from({ length: rows }, (_, i) => Array.from({ length: rows }, (_, j) => i === j ? 1 : 0));
  const { rows: rowScales, columns: columnScales } = scales(A);

  for (let column = 0; column < rows; column++) {
    const selected = pivotRow(upper, column, column, rowScales);
    const threshold = pivotThreshold(rowScales[selected], columnScales[column], tolerance);
    if (Math.abs(upper[selected][column]) <= threshold) throw new ZError('Matriks singular atau terlalu ill-conditioned: LU tidak stabil');
    if (selected !== column) {
      swapRows(upper, selected, column);
      swapRows(permutation, selected, column);
      [rowScales[selected], rowScales[column]] = [rowScales[column], rowScales[selected]];
      for (let j = 0; j < column; j++) [lower[selected][j], lower[column][j]] = [lower[column][j], lower[selected][j]];
    }
    lower[column][column] = 1;
    for (let row = column + 1; row < rows; row++) {
      lower[row][column] = upper[row][column] / upper[column][column];
      for (let j = column; j < rows; j++) upper[row][j] -= lower[row][column] * upper[column][j];
    }
  }
  return { P: permutation, L: finiteMatrix(lower, 'Dekomposisi LU'), U: finiteMatrix(upper, 'Dekomposisi LU') };
}

function eigenSymmetric(A, tolerance = config.get().precision.tolerance, maxIterations = config.get().precision.maxIterations) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('Eigenvalue memerlukan matriks persegi');
  validateTolerance(tolerance);
  if (!Number.isInteger(maxIterations) || maxIterations < 1) throw new ZError('Batas iterasi eigenvalue harus positif');

  const matrixScale = Math.max(0, ...A.flat().map(Math.abs));
  const normalized = matrixScale === 0 ? A.map(row => row.slice()) : A.map(row => row.map(value => value / matrixScale));
  for (let i = 0; i < rows; i++) {
    for (let j = i + 1; j < rows; j++) {
      if (Math.abs(normalized[i][j] - normalized[j][i]) > tolerance) throw new ZError('Eigenvalue Jacobi hanya mendukung matriks simetris real');
    }
  }

  // Normalisasi mencegah 2*a[p][q] dan selisih diagonal overflow pada matriks besar.
  const matrix = normalized;
  const threshold = tolerance;
  const vectors = Array.from({ length: rows }, (_, i) => Array.from({ length: rows }, (_, j) => i === j ? 1 : 0));
  if (rows === 1) return { values: [finiteScalar(matrix[0][0] * matrixScale, 'Eigenvalue')], vectors };

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let p = 0, q = 1, largest = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = i + 1; j < rows; j++) {
        if (Math.abs(matrix[i][j]) > largest) { largest = Math.abs(matrix[i][j]); p = i; q = j; }
      }
    }
    if (largest <= threshold) return {
      values: matrix.map((row, i) => finiteScalar(row[i] * matrixScale, 'Eigenvalue')),
      vectors: finiteMatrix(vectors, 'Eigenvector'),
    };

    const angle = 0.5 * Math.atan2(2 * matrix[p][q], matrix[q][q] - matrix[p][p]);
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    for (let k = 0; k < rows; k++) {
      const mkp = matrix[k][p], mkq = matrix[k][q];
      matrix[k][p] = cosine * mkp - sine * mkq;
      matrix[k][q] = sine * mkp + cosine * mkq;
    }
    for (let k = 0; k < rows; k++) {
      const mpk = matrix[p][k], mqk = matrix[q][k];
      matrix[p][k] = cosine * mpk - sine * mqk;
      matrix[q][k] = sine * mpk + cosine * mqk;
      const vkp = vectors[k][p], vkq = vectors[k][q];
      vectors[k][p] = cosine * vkp - sine * vkq;
      vectors[k][q] = sine * vkp + cosine * vkq;
    }
  }
  throw new ZError('Iterasi eigenvalue Jacobi tidak konvergen');
}


function cAdd(a, b) { return { re: a.re + b.re, im: a.im + b.im }; }
function cSub(a, b) { return { re: a.re - b.re, im: a.im - b.im }; }
function cMul(a, b) { return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }; }
function cDiv(a, b) {
  const scale = b.re * b.re + b.im * b.im;
  if (scale === 0) throw new ZError('Pembagian kompleks nol dalam eigen decomposition');
  return { re: (a.re * b.re + a.im * b.im) / scale, im: (a.im * b.re - a.re * b.im) / scale };
}
function cAbs(a) { return Math.hypot(a.re, a.im); }
function cScale(a, scale) { return { re: a.re * scale, im: a.im * scale }; }
function cZero() { return { re: 0, im: 0 }; }
function cOne() { return { re: 1, im: 0 }; }
function realMatrixMultiply(A, B) {
  const n = A.length;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    let sum = 0;
    for (let k = 0; k < n; k++) sum += A[i][k] * B[k][j];
    return sum;
  }));
}
function isTriangular(A, tolerance) {
  let upper = true, lower = true;
  const scale = Math.max(1, ...A.flat().map(Math.abs));
  // Hanya noise pembulatan yang dianggap nol; entri kecil yang nyata memengaruhi eigenvalue.
  const limit = Math.min(tolerance, 4 * A.length * Number.EPSILON);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) {
    if (i > j && Math.abs(A[i][j]) > limit * scale) upper = false;
    if (i < j && Math.abs(A[i][j]) > limit * scale) lower = false;
  }
  return upper || lower;
}
function characteristicPolynomial(A) {
  const n = A.length;
  let B = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0));
  const coefficients = [1];
  for (let k = 1; k <= n; k++) {
    const product = realMatrixMultiply(A, B);
    const trace = product.reduce((sum, row, i) => sum + row[i], 0);
    const coefficient = -trace / k;
    if (!Number.isFinite(coefficient)) throw new ZError('Koefisien characteristic polynomial tidak finite');
    coefficients.push(coefficient);
    B = product.map((row, i) => row.map((value, j) => value + (i === j ? coefficient : 0)));
  }
  return coefficients;
}
function evaluateComplexPolynomial(coefficients, value) {
  let result = cZero();
  for (const coefficient of coefficients) result = cAdd(cMul(result, value), { re: coefficient, im: 0 });
  return result;
}
function durandKerner(coefficients, options = {}) {
  const n = coefficients.length - 1;
  if (n === 1) return [{ re: -coefficients[1], im: 0 }];
  const tolerance = options.tolerance ?? 1e-11;
  const maxIterations = options.maxIterations ?? 4000;
  const radius = 1 + Math.max(...coefficients.slice(1).map(Math.abs));
  if (!Number.isFinite(radius)) throw new ZError('Characteristic polynomial terlalu besar untuk pencarian eigenvalue');
  let roots = Array.from({ length: n }, (_, index) => {
    const angle = 2 * Math.PI * (index + 0.25) / n;
    return { re: radius * Math.cos(angle), im: radius * Math.sin(angle) };
  });
  let converged = false;
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let largest = 0;
    const next = roots.map((root, index) => {
      let denominator = cOne();
      for (let other = 0; other < n; other++) if (other !== index) denominator = cMul(denominator, cSub(root, roots[other]));
      if (cAbs(denominator) < Number.EPSILON) return root;
      const correction = cDiv(evaluateComplexPolynomial(coefficients, root), denominator);
      const updated = cSub(root, correction);
      largest = Math.max(largest, cAbs(correction));
      return updated;
    });
    roots = next;
    if (largest <= tolerance * Math.max(1, ...roots.map(cAbs))) { converged = true; break; }
  }
  if (!converged || roots.some(root => !Number.isFinite(root.re) || !Number.isFinite(root.im))) {
    throw new ZError('Akar characteristic polynomial tidak konvergen; matriks mungkin memiliki eigenvalue berulang atau sangat ill-conditioned');
  }
  for (const root of roots) if (Math.abs(root.im) <= tolerance * Math.max(1, Math.abs(root.re))) root.im = 0;
  return roots.sort((a, b) => b.re - a.re || b.im - a.im);
}
function complexNullspace(A, eigenvalue, tolerance) {
  const n = A.length;
  const matrix = A.map((row, i) => row.map((value, j) => ({ re: value - (i === j ? eigenvalue.re : 0), im: i === j ? -eigenvalue.im : 0 })));
  const pivots = [];
  let pivotRowIndex = 0;
  for (let column = 0; column < n && pivotRowIndex < n; column++) {
    let selected = pivotRowIndex, largest = 0;
    for (let row = pivotRowIndex; row < n; row++) {
      const magnitude = cAbs(matrix[row][column]);
      if (magnitude > largest) { largest = magnitude; selected = row; }
    }
    if (largest <= tolerance) continue;
    [matrix[selected], matrix[pivotRowIndex]] = [matrix[pivotRowIndex], matrix[selected]];
    const pivot = matrix[pivotRowIndex][column];
    for (let j = column; j < n; j++) matrix[pivotRowIndex][j] = cDiv(matrix[pivotRowIndex][j], pivot);
    for (let row = 0; row < n; row++) {
      if (row === pivotRowIndex) continue;
      const factor = matrix[row][column];
      if (cAbs(factor) <= tolerance) continue;
      for (let j = column; j < n; j++) matrix[row][j] = cSub(matrix[row][j], cMul(factor, matrix[pivotRowIndex][j]));
    }
    pivots.push(column);
    pivotRowIndex++;
  }
  const freeColumns = Array.from({ length: n }, (_, index) => index).filter(column => !pivots.includes(column));
  const vectors = freeColumns.map(free => {
    const vector = Array.from({ length: n }, () => cZero());
    vector[free] = cOne();
    pivots.forEach((column, row) => { vector[column] = cScale(matrix[row][free], -1); });
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + cAbs(value) ** 2, 0));
    return vector.map(value => cScale(value, 1 / norm));
  });
  return vectors;
}
function cleanComplex(value, tolerance) {
  const re = Math.abs(value.re) < tolerance ? 0 : value.re;
  const im = Math.abs(value.im) < tolerance ? 0 : value.im;
  return { real: re, imaginary: im };
}
/**
 * Parlett–Reinsch balancing: B = D⁻¹AD dengan D diagonal pangkat dua (tanpa galat pembulatan).
 * Eigenvalue sama; eigenvector A = D × eigenvector B.
 */
function balance(A) {
  const B = A.map(row => row.slice()), d = A.map(() => 1), n = A.length;
  for (let changed = true, sweep = 0; changed && sweep < 100; sweep++) {
    changed = false;
    for (let i = 0; i < n; i++) {
      let column = 0, row = 0;
      for (let j = 0; j < n; j++) if (j !== i) { column += Math.abs(B[j][i]); row += Math.abs(B[i][j]); }
      if (!column || !row || !Number.isFinite(column + row)) continue;
      const exponent = Math.round((Math.log2(row) - Math.log2(column)) / 2);
      const factor = 2 ** exponent;
      if (!exponent || column * factor + row / factor >= 0.95 * (column + row)) continue;
      changed = true;
      d[i] *= factor;
      for (let j = 0; j < n; j++) B[i][j] /= factor;
      for (let j = 0; j < n; j++) B[j][i] *= factor;
    }
  }
  return { B, d, changed: d.some(value => value !== 1) };
}
function eigendecompositionGeneral(A, options = {}) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('Eigen decomposition memerlukan matriks persegi');
  if (rows > 12) throw new ZError('Eigen decomposition umum dibatasi hingga matriks 12×12 untuk menjaga stabilitas dan biaya komputasi');
  const tolerance = options.tolerance ?? config.get().precision.tolerance;
  validateTolerance(tolerance);
  const originalScale = Math.max(0, ...A.flat().map(Math.abs));
  const original = originalScale === 0 ? A.map(row => row.slice()) : A.map(row => row.map(value => value / originalScale));
  // Matriks segitiga sudah diketahui eigenvalue-nya; selain itu seimbangkan dulu.
  const balanced = isTriangular(original, tolerance) ? { B: A, d: A.map(() => 1), changed: false } : balance(A);
  const scale = Math.max(0, ...balanced.B.flat().map(Math.abs));
  const normalized = scale === 0 ? A.map(row => row.slice()) : balanced.B.map(row => row.map(value => value / scale));
  let normalizedRoots;
  const triangular = isTriangular(normalized, tolerance);
  if (triangular) {
    normalizedRoots = normalized.map((row, index) => ({ re: row[index], im: 0 })).sort((a, b) => b.re - a.re || b.im - a.im);
  } else {
    const coefficients = characteristicPolynomial(normalized);
    normalizedRoots = durandKerner(coefficients, { tolerance: Math.max(1e-13, tolerance), maxIterations: options.maxIterations ?? 4000 });
  }
  const roots = normalizedRoots.map(root => ({ re: root.re * scale, im: root.im * scale }));
  const groups = [];
  const groupTolerance = Math.max(1e-8, tolerance * 100);
  for (const root of roots) {
    const existing = groups.find(group => cAbs(cSub(group.value, root)) <= groupTolerance * Math.max(Math.min(1, scale), cAbs(root)));
    if (existing) existing.multiplicity++;
    else groups.push({ value: root, multiplicity: 1 });
  }
  const vectors = [];
  for (const group of groups) {
    // Eigenvalue matriks segitiga diketahui langsung, jadi pivot kecil tidak boleh dibuang.
    const pivotTolerance = triangular ? 4 * rows * Number.EPSILON : Math.max(1e-10, tolerance * 10);
    const vectorBasis = complexNullspace(normalized, cScale(group.value, scale === 0 ? 1 : 1 / scale), pivotTolerance);
    if (vectorBasis.length < group.multiplicity) {
      throw new ZError(`Matriks tidak dapat didiagonalisasi: eigenvalue ${group.value.re}${group.value.im ? ` ${group.value.im}i` : ''} memiliki multiplisitas aljabar ${group.multiplicity}, tetapi hanya ${vectorBasis.length} eigenvector bebas`);
    }
    for (const vector of vectorBasis.slice(0, group.multiplicity)) vectors.push({ value: group.value, vector });
  }
  if (vectors.length !== rows) throw new ZError('Eigen decomposition tidak lengkap: jumlah eigenvector bebas tidak sama dengan dimensi matriks');
  // Bersihkan dulu dengan ambang relatif, lalu hitung residual dari nilai yang benar-benar dikembalikan.
  const valueTolerance = Math.min(groupTolerance, 64 * rows * Number.EPSILON * scale);
  if (balanced.changed) {
    for (const item of vectors) {
      const restored = item.vector.map((part, i) => cScale(part, balanced.d[i]));
      const norm = Math.hypot(...restored.map(cAbs));
      item.vector = restored.map(part => cScale(part, 1 / norm));
    }
  }
  const eigenpairs = vectors.map((item) => {
    const largest = Math.max(...item.vector.map(cAbs));
    return {
      value: cleanComplex(item.value, valueTolerance),
      vector: item.vector.map(part => cleanComplex(part, 4 * rows * Number.EPSILON * largest)),
    };
  });
  const factor = originalScale === 0 ? 0 : 1 / originalScale;
  for (const pair of eigenpairs) {
    let sum = 0;
    for (let row = 0; row < rows; row++) {
      let product = cZero();
      for (let column = 0; column < columns; column++) {
        const part = pair.vector[column];
        product = cAdd(product, cScale({ re: part.real, im: part.imaginary }, original[row][column]));
      }
      const expected = cMul({ re: pair.value.real * factor, im: pair.value.imaginary * factor }, { re: pair.vector[row].real, im: pair.vector[row].imaginary });
      sum += cAbs(cSub(product, expected)) ** 2;
    }
    pair.residual = Math.sqrt(sum);
  }
  const residuals = eigenpairs.map(pair => pair.residual);
  const vectorMatrix = Array.from({ length: rows }, (_, row) => eigenpairs.map(pair => pair.vector[row]));
  return {
    values: roots.map(root => cleanComplex(root, valueTolerance)),
    vectors: vectorMatrix,
    eigenpairs,
    residuals,
    method: triangular ? 'triangular-diagonal-eigenvalues-plus-complex-nullspace' : 'faddeev-leverrier-characteristic-polynomial-plus-durand-kerner',
    exactness: 'numerical-approximation',
    diagonalizable: true,
  };
}

/** Least squares min‖Ax−b‖ lewat QR Householder (tanpa membentuk AᵀA). */
function leastSquares(A, b) {
  const [rows, columns] = validate(A);
  if (rows < columns) throw new ZError('Least squares butuh jumlah baris ≥ jumlah kolom');
  if (!Array.isArray(b) || b.length !== rows || !b.every(Number.isFinite)) throw new ZError('Vektor b tidak sesuai');
  const R = A.map(row => row.slice()), y = b.slice();
  const columnNorms = A[0].map((_, j) => Math.hypot(...A.map(row => row[j])));
  for (let k = 0; k < columns; k++) {
    const norm = Math.hypot(...R.slice(k).map(row => row[k]));
    if (norm <= 4 * rows * Number.EPSILON * columnNorms[k]) throw new ZError('Kolom matriks bergantung linear: solusi tidak tunggal');
    const alpha = R[k][k] > 0 ? -norm : norm;
    const v = R.slice(k).map(row => row[k]);
    v[0] -= alpha;
    const length = Math.hypot(...v);
    const unit = v.map(x => x / length);
    const reflect = (get, set) => {
      let dot = 0;
      for (let i = k; i < rows; i++) dot += unit[i - k] * get(i);
      for (let i = k; i < rows; i++) set(i, get(i) - 2 * unit[i - k] * dot);
    };
    for (let j = k; j < columns; j++) reflect(i => R[i][j], (i, x) => { R[i][j] = x; });
    reflect(i => y[i], (i, x) => { y[i] = x; });
  }
  const x = Array(columns).fill(0);
  for (let i = columns - 1; i >= 0; i--) {
    let sum = y[i];
    for (let j = i + 1; j < columns; j++) sum -= R[i][j] * x[j];
    x[i] = finiteScalar(sum / R[i][i], 'Solusi least squares');
  }
  return { solution: x, residualNorm: Math.hypot(...y.slice(columns)) };
}

module.exports = {
  leastSquares, svd, refine,
  validate, add, sub, mul, transpose, determinant, inverse, rref,
  gaussianElimination, gaussJordan: rref, rank, solve, lu,
  eigenvalues: (matrix, options) => eigenSymmetric(matrix, options).values,
  eigenvectors: (matrix, options) => eigenSymmetric(matrix, options).vectors,
  eigendecompositionGeneral,
};
