'use strict';
const { assert, near } = require('../util');
const M = require('../../core/engines/matrix');
module.exports = () => {
  const A = [[1, 2], [3, 4]];
  near(M.determinant(A), -2);
  const identity = M.mul(A, M.inverse(A));
  near(identity[0][0], 1); near(identity[0][1], 0);
  near(identity[1][0], 0); near(identity[1][1], 1);
  assert.equal(M.rank([[1, 2], [2, 4]]), 1);
  assert.deepEqual(M.solve([[2, 1], [1, -1]], [5, 1]), [2, 1]);
  assert.throws(() => M.inverse([[1, 2], [2, 4]]));
  assert.throws(() => M.mul([[1, 2]], [[1, 2]]));
  const eigen = M.eigenvalues([[2, 1], [1, 2]]).sort((a, b) => a - b);
  near(eigen[0], 1); near(eigen[1], 3);
  const { P, L, U } = M.lu([[0, 1], [1, 1]]);
  const approx = M.mul(L, U);
  const expected = M.mul(P, [[0, 1], [1, 1]]);
  near(approx[0][0], expected[0][0]); near(approx[0][1], expected[0][1]);
  near(approx[1][0], expected[1][0]); near(approx[1][1], expected[1][1]);
  assert.throws(() => M.eigenvalues([[1, 2], [0, 1]]));

  // General real matrices: non-symmetric real and complex spectra.
  const upper = M.eigendecompositionGeneral([[1, 2], [0, 3]]);
  assert.deepEqual(upper.values.map(value => value.real), [3, 1]);
  assert.ok(upper.residuals.every(value => value < 1e-9));
  const rotation = M.eigendecompositionGeneral([[0, -1], [1, 0]]);
  assert.deepEqual(rotation.values.map(value => [value.real, value.imaginary]), [[0, 1], [0, -1]]);
  assert.ok(rotation.eigenpairs.every(pair => pair.residual < 1e-9));
  const threeByThree = M.eigendecompositionGeneral([[1, 2, 0], [0, 2, 1], [1, 0, 3]]);
  assert.equal(threeByThree.values.length, 3);
  assert.ok(threeByThree.eigenpairs.every(pair => pair.residual < 1e-8), 'general complex eigenpairs satisfy A·v = λ·v');
  assert.throws(() => M.eigendecompositionGeneral([[1, 1], [0, 1]]), /tidak dapat didiagonalisasi/i);
  assert.throws(() => M.eigendecompositionGeneral([[1, 2, 3], [0, 1, 2]]), /persegi/i);
  const tiny = [[1e-14, 0], [0, 1e-14]];
  near(M.determinant(tiny), 1e-28, 1e-40);
  const tinyInverse = M.inverse(tiny);
  near(tinyInverse[0][0], 1e14, 1);
  near(tinyInverse[1][1], 1e14, 1);
  assert.equal(M.rank(tiny), 2);
  assert.throws(() => M.determinant([[1e-200, 0], [0, 1e-200]]), /underflow/i);
  const hugeEigen = M.eigenvalues([[1e200, 1e199], [1e199, 1e200]]).sort((a, b) => a - b);
  near(hugeEigen[0] / 1e200, 0.9, 1e-8);
  near(hugeEigen[1] / 1e200, 1.1, 1e-8);

  // Eigenvector columns must be orthonormal and satisfy A·v = λ·v.
  const symmetric = [[4, 1, 1], [1, 3, 0], [1, 0, 2]];
  const eigenvalues = M.eigenvalues(symmetric);
  const eigenvectors = M.eigenvectors(symmetric);
  for (let column = 0; column < 3; column++) {
    let normSquared = 0;
    for (let row = 0; row < 3; row++) normSquared += eigenvectors[row][column] ** 2;
    near(normSquared, 1, 1e-8);
    for (let row = 0; row < 3; row++) {
      let actual = 0;
      for (let k = 0; k < 3; k++) actual += symmetric[row][k] * eigenvectors[k][column];
      near(actual, eigenvalues[column] * eigenvectors[row][column], 1e-7);
    }
  }
  assert.throws(() => M.validate([[1, 2], [3]]), /dimensi/i);
  assert.throws(() => M.rank([[1, 2], [3, 4]], 0), /toleransi/i);
  assert.throws(() => M.solve([[1, 2], [2, 4]], [1, 3]), /tidak konsisten/i);
};
