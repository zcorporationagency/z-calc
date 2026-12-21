'use strict';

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

function solve(A, b, tolerance = config.get().precision.tolerance) {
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
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) {
    if (i > j && Math.abs(A[i][j]) > tolerance * scale) upper = false;
    if (i < j && Math.abs(A[i][j]) > tolerance * scale) lower = false;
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
function cleanComplex(value, tolerance = 1e-10) {
  const re = Math.abs(value.re) < tolerance ? 0 : value.re;
  const im = Math.abs(value.im) < tolerance ? 0 : value.im;
  return { real: re, imaginary: im };
}
function eigendecompositionGeneral(A, options = {}) {
  const [rows, columns] = validate(A);
  if (rows !== columns) throw new ZError('Eigen decomposition memerlukan matriks persegi');
  if (rows > 12) throw new ZError('Eigen decomposition umum dibatasi hingga matriks 12×12 untuk menjaga stabilitas dan biaya komputasi');
  const tolerance = options.tolerance ?? config.get().precision.tolerance;
  validateTolerance(tolerance);
  const scale = Math.max(0, ...A.flat().map(Math.abs));
  const normalized = scale === 0 ? A.map(row => row.slice()) : A.map(row => row.map(value => value / scale));
  let normalizedRoots;
  if (isTriangular(normalized, tolerance)) {
    normalizedRoots = normalized.map((row, index) => ({ re: row[index], im: 0 })).sort((a, b) => b.re - a.re || b.im - a.im);
  } else {
    const coefficients = characteristicPolynomial(normalized);
    normalizedRoots = durandKerner(coefficients, { tolerance: Math.max(1e-13, tolerance), maxIterations: options.maxIterations ?? 4000 });
  }
  const roots = normalizedRoots.map(root => ({ re: root.re * scale, im: root.im * scale }));
  const groups = [];
  const groupTolerance = Math.max(1e-8, tolerance * 100);
  for (const root of roots) {
    const existing = groups.find(group => cAbs(cSub(group.value, root)) <= groupTolerance * Math.max(1, cAbs(root)));
    if (existing) existing.multiplicity++;
    else groups.push({ value: root, multiplicity: 1 });
  }
  const vectors = [];
  for (const group of groups) {
    const vectorBasis = complexNullspace(normalized, cScale(group.value, scale === 0 ? 1 : 1 / scale), Math.max(1e-10, tolerance * 10));
    if (vectorBasis.length < group.multiplicity) {
      throw new ZError(`Matriks tidak dapat didiagonalisasi: eigenvalue ${group.value.re}${group.value.im ? ` ${group.value.im}i` : ''} memiliki multiplisitas aljabar ${group.multiplicity}, tetapi hanya ${vectorBasis.length} eigenvector bebas`);
    }
    for (const vector of vectorBasis.slice(0, group.multiplicity)) vectors.push({ value: group.value, vector });
  }
  if (vectors.length !== rows) throw new ZError('Eigen decomposition tidak lengkap: jumlah eigenvector bebas tidak sama dengan dimensi matriks');
  const residuals = vectors.map(({ value, vector }) => {
    let sum = 0;
    for (let row = 0; row < rows; row++) {
      let product = cZero();
      for (let column = 0; column < columns; column++) product = cAdd(product, cScale(vector[column], normalized[row][column]));
      const expected = cMul(cScale(value, scale === 0 ? 0 : 1 / scale), vector[row]);
      sum += cAbs(cSub(product, expected)) ** 2;
    }
    return Math.sqrt(sum);
  });
  const vectorMatrix = Array.from({ length: rows }, (_, row) => vectors.map(item => cleanComplex(item.vector[row])));
  return {
    values: roots.map(root => cleanComplex(root, groupTolerance)),
    vectors: vectorMatrix,
    eigenpairs: vectors.map((item, index) => ({ value: cleanComplex(item.value, groupTolerance), vector: item.vector.map(value => cleanComplex(value)), residual: residuals[index] })),
    residuals,
    method: isTriangular(normalized, tolerance) ? 'triangular-diagonal-eigenvalues-plus-complex-nullspace' : 'faddeev-leverrier-characteristic-polynomial-plus-durand-kerner',
    exactness: 'numerical-approximation',
    diagonalizable: true,
  };
}

module.exports = {
  validate, add, sub, mul, transpose, determinant, inverse, rref,
  gaussianElimination, gaussJordan: rref, rank, solve, lu,
  eigenvalues: (matrix, options) => eigenSymmetric(matrix, options).values,
  eigenvectors: (matrix, options) => eigenSymmetric(matrix, options).vectors,
  eigendecompositionGeneral,
};
