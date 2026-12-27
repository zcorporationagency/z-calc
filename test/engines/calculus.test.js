'use strict';
const { assert, near } = require('../util');
const C = require('../../core/engines/calculus');
const E = require('../../core/expression-evaluator');
module.exports = () => {
  near(C.derivative('x^3', 'x', 2), 12);
  near(C.integrate('x^2', 'x', 0, 2), 8 / 3, 1e-5);
  const adaptiveIntegral = C.integrate('y^2', 'y', 0, 1, { method: 'adaptive' });
  near(adaptiveIntegral.value, 1 / 3, 1e-11);
  assert.equal(adaptiveIntegral.method, 'adaptive-simpson');
  assert.equal(adaptiveIntegral.converged, true);
  assert.ok(adaptiveIntegral.estimatedError >= 0);
  assert.ok(adaptiveIntegral.evaluations > 0);
  const adaptiveDerivative = C.numericalDerivativeAdaptive(value => value ** 3, 2);
  near(adaptiveDerivative.value, 12, 1e-10);
  assert.equal(adaptiveDerivative.method, 'richardson-central-difference');
  assert.equal(adaptiveDerivative.converged, true);
  assert.ok(adaptiveDerivative.estimatedError >= 0);
  const unconvergedDerivative = C.numericalDerivativeAdaptive(Math.sin, 1, { absoluteTolerance: 1e-30, relativeTolerance: 1e-30, maxLevels: 3 });
  assert.equal(unconvergedDerivative.converged, false);
  assert.ok(unconvergedDerivative.estimatedError === null || Number.isFinite(unconvergedDerivative.estimatedError));
  near(C.limit('x^2', 'x', 2), 4);
  assert.equal(C.limit('sin(x)/x', 'x', 0), 1);
  assert.throws(() => C.limit('sin(1/x)^2', 'x', 0), /tidak konvergen|tidak stabil/i);
  // Sampling satu deret h=10^-k saja dapat alias terhadap osilasi log-periodik.
  assert.throws(() => C.limit('sin(2*pi*log(abs(x))/log(10))', 'x', 0), /tidak stabil|sampling/i);
  assert.throws(() => C.limit('sqrt(x)', 'x', 0), /sisi kiri/i); // default wajib memeriksa limit dua sisi
  assert.equal(C.limit('sqrt(x)', 'x', 0, { side: 'right' }), 0);
  near(C.limit('x/3', 'x', 2), 2 / 3, 1e-9);
  near(C.limit('(1-cos(x))/x^2', 'x', 0), 0.5, 1e-5);
  near(C.numericalDerivative(x => x * x, 3), 6, 1e-6);
  assert.throws(() => C.simpson(x => x * x, 0, 1, 20000));
  assert.throws(() => C.numericalDerivative(x => x, 1, 0));
  assert.throws(() => C.numericalDerivativeAdaptive(x => x, 1, { maxLevels: 2 }), /Parameter turunan adaptif/i);
  assert.throws(() => C.integrate('x', 'x', 0, 1, { method: 'unknown' }), /Metode integral tersedia/i);

  const third = C.higherDerivative('x^4', 3);
  near(E.evaluate(third.ast, { variables: { x: 2 } }), 48);
  const partial = C.partialDerivative('x^2*y + y^3', 'x');
  near(E.evaluate(partial.ast, { variables: { x: 2, y: 3 } }), 12);
  near(C.integrate('x^2', 'x', 2, 0), -8 / 3, 1e-5);
  near(C.simpson(x => Math.sin(x), 0, Math.PI, 1000), 2, 1e-10);
  assert.throws(() => C.higherDerivative('x^2', 21), /0\.\.20/);
  assert.throws(() => C.integrate('x', 'x', 0, 1, { intervals: 1000000 }), /Jumlah interval/);

  const ivp = C.solveIVP((x, y) => x + y, { x0: 0, y0: 1, x1: 1, stepSize: 0.05 });
  near(ivp.final.y, 2 * Math.E - 2, 1e-7);
  assert.equal(ivp.method, 'rk4');
  const secondOrder = C.solveSecondOrderIVP((x, y) => -y, { x0: 0, y0: 0, dy0: 1, x1: Math.PI / 2, stepSize: 0.02 });
  near(secondOrder.final.y, 1, 1e-7);
  near(secondOrder.final.dy, 0, 1e-7);
  assert.throws(() => C.solveIVP(() => Infinity, { x0: 0, y0: 1, x1: 1 }), /non-finite|finite/i);
  assert.throws(() => C.solveIVP((x, y) => y, { x0: 0, y0: 1, x1: 100, stepSize: 0.001 }), /melebihi batas/i);
};
