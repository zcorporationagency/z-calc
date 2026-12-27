'use strict';
const { assert } = require('../util');
const C = require('../../core/engines/calculus');

const check = (expr, a, b, expected) => {
  const out = C.integrateAdaptive(expr, 'x', a, b);
  assert.ok(out.converged, `${expr} tidak konvergen`);
  assert.ok(Math.abs(out.value - expected) <= 1e-9 * Math.abs(expected), `${expr}: ${out.value} != ${expected}`);
};

module.exports = () => {
  check('sin(x)^2', 0, 4 * Math.PI, 2 * Math.PI);
  check('sin(x)^2', 4 * Math.PI, 0, -2 * Math.PI);
  check('exp(x+40)', 0, 1, Math.exp(41) - Math.exp(40));
  check('exp(x-60)', 0, 1, Math.exp(-59) - Math.exp(-60));
  check('sqrt(x)', 0, 1, 2 / 3);
  check('exp(-10000*(x-0.3)^2)', 0, 1, Math.sqrt(Math.PI) / 100);
};
