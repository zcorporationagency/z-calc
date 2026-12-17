'use strict';
const { assert } = require('../util');
const S = require('../../core/engines/symbolic');
const Poly = require('../../core/engines/polynomial');
module.exports = () => {
  assert.equal(Poly.toCoefficients(S.parse('1e-20*x^2 + 2e-20*x + 1e-20')).length, 3);
  const factors = Poly.factorQuadratic([1e-20, 2e-20, 1e-20]);
  assert.deepEqual(factors.roots, [-1, -1]);
  const integerFactors = Poly.factorQuadratic([6, -5, 1]);
  assert.equal(integerFactors.factorableOverIntegers, true);
  assert.deepEqual(integerFactors.roots, [3, 2]);
  assert.throws(() => S.simplify(S.parse('1e308*1e308')));
  const d = S.derivative(S.parse('x^3 + 2*x'));
  assert.equal(S.print(S.simplify(d)).includes('3'), true);
  const i = S.integrate(S.parse('x^2'));
  assert.equal(S.print(i).includes('3'), true);
  const expanded = S.expand(S.parse('(x+1)*(x+2)'));
  assert.equal(S.formatExpanded(expanded), 'x^2 + 3x + 2');
};
