'use strict';
const { assert, near } = require('../util');
const F = require('../../core/precision/unit_factors');
const U = require('../../core/precision/uncertainty');
const { certify } = require('../../core/precision/certificate');
const M = require('../../core/engines/matrix');

module.exports = async () => {
  assert.equal(F.convertExact('9007199254740993', 1, 1000).toString(), '9007199254740993/1000');
  assert.equal(F.toNumber(F.convertExact('0.3', 1, 0.1)), 3);
  const p = require('../../core/pipeline').createPipeline();
  assert.equal(p.execute('konversi 0.3 m ke dm').final.result, 3);
  assert.equal(p.execute('konversi 3 inch ke cm').final.result, 7.62);

  const a = U.parse('10.0 ± 0.3'), b = U.parse('5,0 +- 0,4');
  near(U.add(a, b).uncertainty, 0.5);
  near(U.mul(a, b).uncertainty, Math.hypot(1.5, 4));
  near(U.div(a, b).uncertainty, Math.hypot(0.06, 0.16));
  near(U.pow(a, 2).uncertainty, 6);
  assert.equal(U.significantDigits('0.00120'), 3);
  assert.equal(U.significantDigits('1200'), 2);
  assert.throws(() => U.parse('10 ± -1'));

  const calc = require('../../lib').createZCalc();
  const cert = certify(await calc.execute('1/3 + 1/6'));
  assert.equal(cert.provenance.engineVersion, '7.7.0');
  assert.equal(cert.numerical.estimatedError, null);

  // Garis y = 1 + 2x.
  const fit = M.leastSquares([[1, 0], [1, 1], [1, 2]], [1, 3, 5]);
  near(fit.solution[0], 1); near(fit.solution[1], 2);
  assert.ok(fit.residualNorm < 1e-12);
  assert.throws(() => M.leastSquares([[1, 2], [2, 4], [3, 6]], [1, 2, 3]), /bergantung/);
};
