'use strict';

const assert = require('node:assert/strict');
const Parser = require('../../core/expr-parser');
const Evaluator = require('../../core/expression-evaluator');
const Calculus = require('../../core/engines/calculus');
const Matrix = require('../../core/engines/matrix');

// Deterministic PRNG: failures are reproducible from this seed.
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
const random = mulberry32(0x62C0FFEE);
const integer = (min, max) => min + Math.floor(random() * (max - min + 1));
const near = (actual, expected, tolerance = 1e-9) => {
  assert.ok(Number.isFinite(actual), `expected a finite result, received ${actual}`);
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} != ${expected}`);
};
const evaluate = (expression, context = {}) => {
  const result = Evaluator.evaluate(Parser.parse(expression), context);
  return Number(result && typeof result.toNumber === 'function' ? result.toNumber() : result);
};

module.exports = () => {
  // Metamorphic arithmetic checks: commutativity, distributivity and inverse division.
  for (let i = 0; i < 350; i++) {
    const a = integer(-1000, 1000);
    const b = integer(-1000, 1000);
    const c = integer(-1000, 1000);
    near(evaluate(`${a}+(${b})`), evaluate(`${b}+(${a})`));
    near(evaluate(`${a}*(${b}+(${c}))`), evaluate(`${a}*(${b})+${a}*(${c})`));
    if (b !== 0) near(evaluate(`((${a})/(${b}))*(${b})`), a, 1e-8);
  }

  // Degree-mode trigonometry must satisfy the Pythagorean identity across signs and quadrants.
  for (let i = 0; i < 120; i++) {
    const degrees = integer(-1440, 1440) + random();
    near(evaluate(`sin(${degrees})^2+cos(${degrees})^2`, { angle: 'deg' }), 1, 1e-9);
  }

  // Symbolic derivatives are checked against independent central differences.
  for (let i = 0; i < 90; i++) {
    const a = integer(-5, 5) || 1;
    const b = integer(-8, 8);
    const c = integer(-10, 10);
    const power = integer(2, 5);
    const expression = `${a}*x^${power}+(${b})*x+(${c})`;
    const x = integer(-30, 30) / 10;
    const parsed = Parser.parse(expression);
    const symbolic = Calculus.derivative(parsed, 'x', x);
    const numerical = Calculus.numericalDerivative((value) => Evaluator.evaluate(parsed, { variables: { x: value } }), x, 1e-5);
    near(symbolic, numerical, 2e-5);
  }

  // Simpson's rule is exact (within floating tolerance) for cubic polynomials.
  for (let i = 0; i < 60; i++) {
    const a = integer(-4, 4) || 1;
    const b = integer(-4, 4);
    const c = integer(-4, 4);
    const d = integer(-4, 4);
    const left = integer(-30, 0) / 10;
    const right = integer(1, 30) / 10;
    const expression = `${a}*x^3+(${b})*x^2+(${c})*x+(${d})`;
    const primitive = (x) => a * x ** 4 / 4 + b * x ** 3 / 3 + c * x ** 2 / 2 + d * x;
    near(Calculus.integrate(expression, 'x', left, right), primitive(right) - primitive(left), 1e-8);
  }

  // Inverse and determinant invariants on seeded, strictly diagonally dominant matrices.
  for (let i = 0; i < 45; i++) {
    const matrix = Array.from({ length: 3 }, (_, row) => Array.from({ length: 3 }, (_, col) => {
      if (row === col) return integer(5, 12);
      return integer(-2, 2);
    }));
    const inverse = Matrix.inverse(matrix);
    const identity = Matrix.mul(matrix, inverse);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) near(identity[row][col], row === col ? 1 : 0, 1e-8);
    }
    assert.ok(Math.abs(Matrix.determinant(matrix)) > 0);
  }
  assert.throws(() => Matrix.inverse([[1, 2], [2, 4]]), /singular|tidak dapat|invers/i);

  // Inputs outside mathematical domains and overflow must fail explicitly, not return NaN/Infinity.
  assert.throws(() => evaluate('sqrt(-1)'), /domain|riil|negatif|non-finite|finite/i);
  assert.throws(() => evaluate('1/0'), /zero|nol|non-finite|finite/i);
  assert.throws(() => Calculus.numericalDerivative((x) => x, 1, 0), /h harus positif/i);
};
