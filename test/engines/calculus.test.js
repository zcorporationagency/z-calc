'use strict';
const { assert, near } = require('../util');
const C = require('../../core/engines/calculus');
module.exports = () => {
  near(C.derivative('x^3', 'x', 2), 12);
  near(C.integrate('x^2', 'x', 0, 2), 8 / 3, 1e-5);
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
};
