'use strict';
const { assert } = require('../util');
const M = require('../../core/engines/matrix');
const P = require('../../core/engines/probability');
const units = require('../../core/units');
const A = require('../../core/ast');

const rel = (actual, expected, tol = 1e-12) => assert.ok(Math.abs(actual - expected) <= tol * Math.abs(expected), `${actual} != ${expected}`);

// Residual dihitung ulang di sini, relatif terhadap komponen vektor.
function checkEigen(matrix) {
  const out = M.eigendecompositionGeneral(matrix);
  for (const { value, vector } of out.eigenpairs) {
    matrix.forEach((row, i) => {
      const actual = row.reduce((sum, a, j) => sum + a * vector[j].real, 0);
      const expected = value.real * vector[i].real;
      assert.ok(Math.abs(actual - expected) <= 1e-8 * Math.max(Math.abs(actual), Math.abs(expected), 1e-300), `${actual} != ${expected}`);
    });
  }
  return out;
}

module.exports = () => {
  const skew = checkEigen([[1, 1e12], [0, 2]]);
  assert.ok(skew.eigenpairs.some(pair => pair.vector[1].real !== 0), 'komponen kecil eigenvector hilang');
  checkEigen([[2, 0], [1e12, 1]]);
  checkEigen([[1, 1], [0, 1 + 1e-6]]);
  // Entri kecil di bawah diagonal tidak boleh dianggap nol.
  checkEigen([[1, 1e12], [1, 2]]);
  checkEigen([[1e-20, 0], [1e-20, 3e-20]]);

  // Referensi presisi tinggi.
  rel(P.normalCdf(-10), 7.619853024160527e-24);
  rel(P.normalCdf(-6), 9.865876450376981e-10);
  rel(P.normalCdf(-1), 0.15865525393145705);
  rel(P.normalCdf(1.96), 0.9750021048517795);
  rel(P.normalSurvival(10), 7.619853024160527e-24);
  assert.equal(P.normalCdf(0), 0.5);
  for (const x of [-8, -2.1213, -0.5, 0.5, 2.1214, 8]) rel(P.normalCdf(x) + P.normalSurvival(x), 1);

  // p-value ekor jauh tidak boleh menjadi 0.
  const t = require('../../core/engines/statistics').oneSampleTTest([1000, 1000.001, 999.999], 0, 'greater');
  assert.ok(t.pValue > 0 && t.pValue < 1e-12);

  const sum = units.normalizeUnits(A.BinaryExpression('+',
    A.NumberLiteral(1, '1', { u: 'km', e: 1 }), A.NumberLiteral(1.234567890123456, '1.234567890123456', { u: 'm', e: 1 })));
  assert.equal(sum.right.value, 1.234567890123456 / 1000);
};
