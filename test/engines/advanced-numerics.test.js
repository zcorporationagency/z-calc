'use strict';
const assert = require('assert');
const N = require('../../core/engines/advanced_numerics');
module.exports = function run() {
  const integral = N.adaptiveSimpson('x^2', 0, 1);
  assert.ok(Math.abs(integral.value - 1 / 3) < 1e-8);
  assert.strictEqual(integral.converged, true);
  const root = N.bisection('x^2 - 2', 0, 2);
  assert.ok(Math.abs(root.root - Math.sqrt(2)) < 1e-8);
  assert.strictEqual(root.converged, true);
  const ode = N.solveIVP('y', { x0: 0, y0: 1, x1: 1, steps: 10, method: 'rk4' });
  assert.ok(Math.abs(ode.result - Math.E) < 3e-6);
  assert.strictEqual(ode.points.length, 11);
  assert.throws(() => N.bisection('x^2 + 1', -1, 1), /berlainan tanda/);
  assert.throws(() => N.solveIVP('y', { x0: 0, y0: 1, x1: 1, steps: 0 }), /steps/);
};
