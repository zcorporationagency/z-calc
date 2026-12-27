'use strict';
const { assert } = require('../util');
const M = require('../../core/engines/matrix');
const D = require('../../core/engines/matrix_diagnostics');

// Generator deterministik agar kegagalan dapat diulang.
function random(seed) { return () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
const close = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} != ${b}`);

module.exports = () => {
  // Balancing: matriks sangat timpang harus terjawab.
  const skew = M.eigendecompositionGeneral([[1, 1e12], [1, 2]]);
  const expected = [1.5 + Math.sqrt(1e12 + 0.25), 1.5 - Math.sqrt(1e12 + 0.25)];
  skew.values.forEach((v, i) => close(v.real, expected[i], 1e-10));
  for (const { value, vector } of skew.eigenpairs) {
    const x = vector.map(v => v.real);
    close(x[0] + 1e12 * x[1], value.real * x[0]);
    close(x[0] + 2 * x[1], value.real * x[1]);
  }

  const next = random(12345);
  for (let round = 0; round < 200; round++) {
    const n = 2 + (round % 3);
    // Diagonal dominan: dijamin tidak singular.
    const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => next() * 2 - 1 + (i === j ? n + 1 : 0)));
    const I = A.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
    const b = A.map(() => next() * 10 - 5);
    M.mul(A, I).forEach((row, i) => row.forEach((v, j) => close(v, A[i][j])));
    M.mul(A, M.inverse(A)).forEach((row, i) => row.forEach((v, j) => close(v, I[i][j])));
    assert.ok(D.scaledResidual(A, M.solve(A, b), b) < 1e-12);
    close(M.determinant(M.transpose(A)), M.determinant(A));
    // Jumlah eigenvalue = trace (matriks simetris).
    const S = A.map((row, i) => row.map((_, j) => (A[i][j] + A[j][i]) / 2));
    close(M.eigenvalues(S).reduce((a, v) => a + v, 0), S.reduce((a, row, i) => a + row[i], 0));
  }

  assert.equal(D.diagnose([[2, 0], [0, 1]]).status, 'stable');
  assert.equal(D.diagnose([[1, 1], [1, 1.0000000001]]).status, 'sensitive');
  assert.equal(D.diagnose([[1, 1], [1, 1.000000000001]]).status, 'near-singular');
  // Peringatan harus muncul di semua ejaan/jalur, dan tidak pada matriks stabil.
  const pipeline = require('../../core/pipeline').createPipeline();
  const bad = '[[1,1],[1,1.000000000001]]';
  for (const q of [`inverse ${bad}`, `inv(${bad})`, `invers ${bad}`, `solve ${bad} b=[2,2]`]) {
    const { warnings } = pipeline.execute(q).final;
    assert.ok(warnings && /hampir singular/.test(warnings[0]), `tanpa peringatan: ${q}`);
  }
  assert.ok(!(pipeline.execute('inverse [[2,0],[0,1]]').final.warnings || []).length);
  assert.equal(D.conditionNumber([[1, 2], [2, 4]]), Infinity);
};
