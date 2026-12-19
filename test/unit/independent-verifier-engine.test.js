'use strict';
const { assert } = require('../util');
const verifier = require('../../core/engines/independent_verifier');
module.exports = () => {
  assert.equal(verifier.verify({ kind: 'numeric', input: 'sqrt(81)+sin(pi/2)', answer: 10 }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'numeric', input: 'sqrt(81)+sin(pi/2)', answer: 11 }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'equation-system', answer: { x: 3, y: 2 }, context: { equations: ['x+y=5', 'x-y=1'] } }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'equation-system', answer: { x: 3, y: 3 }, context: { equations: ['x+y=5', 'x-y=1'] } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'derivative', input: 'x^3', answer: '3*x^2' }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'derivative', input: 'x^3', answer: '2*x' }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'integral', input: '2*x', answer: 'x^2' }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'matrix-solve', answer: [2, 3], context: { A: [[1e-14, 0], [0, 1e-14]], b: [2e-14, 3e-14] } }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'matrix-solve', answer: [2, 4], context: { A: [[1e-14, 0], [0, 1e-14]], b: [2e-14, 3e-14] } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'numeric', input: 'customf(2)', answer: 4 }).status, 'UNVERIFIED');
};
