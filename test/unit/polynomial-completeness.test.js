'use strict';
const { assert, near } = require('../util');
const parser = require('../../core/expr-parser');
const verifier = require('../../core/engines/independent_verifier');
const completeness = require('../../core/engines/polynomial_completeness');

module.exports = () => {
  const cubic = completeness.analyzePolynomialEquation(parser.parse('x^3-6x^2+11x-6=0'));
  assert.ok(cubic);
  assert.equal(cubic.degree, 3);
  assert.equal(cubic.roots.length, 3);
  cubic.roots.forEach((value, index) => near(value, index + 1, 1e-10));
  assert.ok(cubic.isolatingIntervals.every(interval => interval.upper - interval.lower < 1e-9));

  const quartic = completeness.analyzePolynomialEquation(parser.parse('(x-1.003)^2*(x+2)*(x-3)=0'));
  assert.ok(quartic);
  assert.equal(quartic.degree, 4);
  assert.equal(quartic.roots.length, 3, 'repeated roots are represented once in the distinct root set');
  near(quartic.roots[0], -2, 1e-10);
  near(quartic.roots[1], 1.003, 1e-10);
  near(quartic.roots[2], 3, 1e-10);

  const repeated = completeness.analyzePolynomialEquation(parser.parse('(x-1)^3*(x+2)^2=0'));
  assert.deepEqual(repeated.roots, [-2, 1]);

  assert.equal(completeness.analyzePolynomialEquation(parser.parse('x^2-2=0')), null,
    'linear/quadratic equations stay on their existing closed-form verifier path');

  const noRealRoots = completeness.analyzePolynomialEquation(parser.parse('x^4+1=0'));
  assert.deepEqual(noRealRoots.roots, []);

  const irrational = completeness.analyzePolynomialEquation(parser.parse('x^3-2=0'));
  assert.equal(irrational.roots.length, 1);
  near(irrational.roots[0], Math.cbrt(2), 1e-10);
  const repeatedIrrational = completeness.analyzePolynomialEquation(parser.parse('(x^2-2)^2=0'));
  assert.equal(repeatedIrrational.roots.length, 2);
  near(repeatedIrrational.roots[0], -Math.sqrt(2), 1e-10);
  near(repeatedIrrational.roots[1], Math.sqrt(2), 1e-10);
  const fourReal = completeness.analyzePolynomialEquation(parser.parse('x^4-10*x^2+9=0'));
  assert.equal(fourReal.roots.length, 4);
  fourReal.roots.forEach((value, index) => near(value, [-3, -1, 1, 3][index], 1e-10));
  assert.equal(completeness.analyzePolynomialEquation(parser.parse('x^9-1=0')), null, 'degree > supported limit must conservatively fall back');
  assert.equal(completeness.analyzePolynomialEquation(parser.parse('x^2+1/x=0')), null, 'rational functions are not treated as polynomials');
  assert.equal(completeness.analyzePolynomialEquation(parser.parse('0=0')), null, 'the zero polynomial has infinitely many roots');

  const cubicVerified = verifier.verify({ kind: 'equation', input: 'x^3-6x^2+11x-6=0', answer: [1, 2, 3] });
  assert.equal(cubicVerified.status, 'VERIFIED');
  assert.equal(cubicVerified.completeness, 'GUARANTEED_BY_EXACT_RATIONAL_STURM');
  assert.equal(cubicVerified.rootCount, 3);
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^3-6x^2+11x-6=0', answer: [1, 2] }).status, 'FAILED', 'missing real root must fail');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^2-1=0', answer: [] }).status, 'FAILED', 'empty output must fail when real roots exist');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^4+1=0', answer: [] }).status, 'VERIFIED', 'zero real roots can be independently verified');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^2+1=0', answer: [] }).status, 'VERIFIED', 'quadratic no-real-root case uses the existing discriminant reference');

  const quarticVerified = verifier.verify({ kind: 'equation', input: '(x-1.003)^2*(x+2)*(x-3)=0', answer: [-2, 1.002999, 3] });
  assert.equal(quarticVerified.status, 'VERIFIED');
  assert.equal(quarticVerified.completeness, 'GUARANTEED_BY_EXACT_RATIONAL_STURM');
  assert.equal(quarticVerified.rootCount, 3);
  assert.equal(verifier.verify({ kind: 'equation', input: '(x-1.003)^2*(x+2)*(x-3)=0', answer: [-2, 3] }).status, 'FAILED');

  const trig = verifier.verify({ kind: 'equation', input: 'sin x=0.5', answer: [30, 150], context: { angle: 'deg' } });
  assert.equal(trig.status, 'VERIFIED');
  assert.equal(trig.completeness, 'GUARANTEED_WITHIN_ONE_DEGREE_PERIOD');
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('cos x=-0.5'), 'x', 'deg').roots, [120, 240]);
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('tan x=1'), 'x', 'deg').roots, [45, 225]);
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('0.5=sin x'), 'x', 'deg').roots, [30, 150]);
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('sin x=1'), 'x', 'deg').roots, [90]);
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('cos x=1'), 'x', 'deg').roots, [0]);
  assert.deepEqual(completeness.analyzeTrigonometricEquation(parser.parse('tan x=0'), 'x', 'deg').roots, [0, 180]);
  assert.equal(verifier.verify({ kind: 'equation', input: 'sin x=0.5', answer: [30], context: { angle: 'deg' } }).status, 'FAILED', 'missing periodic solution must fail');
  assert.equal(verifier.verify({ kind: 'equation', input: 'sin x=2', answer: [], context: { angle: 'deg' } }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'equation', input: 'sin x=1', answer: [90], context: { angle: 'deg' } }).status, 'VERIFIED');
  assert.equal(completeness.analyzeTrigonometricEquation(parser.parse('sin(2*x)=0.5'), 'x', 'deg'), null, 'compound trig arguments remain outside the proof scope');
  assert.equal(completeness.analyzeTrigonometricEquation(parser.parse('sin x=0.5'), 'x', 'rad'), null, 'radian scope is not claimed by the degree-cycle proof');

  const unsupported = verifier.verify({ kind: 'equation', input: 'sin(2*x)=0.5', answer: [15, 75], context: { angle: 'deg' } });
  assert.equal(unsupported.status, 'PARTIAL', 'unsupported trig equation must not be promoted');
};
