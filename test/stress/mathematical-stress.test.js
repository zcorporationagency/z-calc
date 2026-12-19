'use strict';
const { assert, near } = require('../util');
const Router = require('../../core/router');
const Evaluator = require('../../core/evaluator');
const Pipeline = require('../../core/pipeline');
const verifier = require('../../core/engines/independent_verifier');
const Matrix = require('../../core/engines/matrix');
const Calculus = require('../../core/engines/calculus');
module.exports = () => {
  const pipeline = Pipeline.createPipeline({ context: Evaluator.createContext({ registry: Router.loadModules() }) });

  // Deterministic generated expression checks: valid outputs and deliberately mutated answers.
  for (let n = -100; n <= 100; n++) {
    const expected = n * n + 3 * n - 7;
    const expression = `(${n})^2+3*(${n})-7`;
    assert.equal(verifier.verify({ kind: 'numeric', input: expression, answer: expected }).status, 'VERIFIED', `reference mismatch n=${n}`);
    assert.equal(verifier.verify({ kind: 'numeric', input: expression, answer: expected + 0.25 }).status, 'FAILED', `mutation not detected n=${n}`);
  }

  // Matrix scale, permutation, singularity and residual boundaries.
  for (const scale of [1e-14, 1e-9, 1, 1e9, 1e14]) {
    const matrix = [[2 * scale, scale], [scale, 3 * scale]];
    const det = Matrix.determinant(matrix);
    assert.ok(Number.isFinite(det) && det !== 0, `determinant lost at scale=${scale}`);
    const inverse = Matrix.inverse(matrix);
    const product = Matrix.mul(matrix, inverse);
    near(product[0][0], 1, 1e-6); near(product[1][1], 1, 1e-6);
    near(product[0][1], 0, 1e-6); near(product[1][0], 0, 1e-6);
  }
  assert.throws(() => Matrix.inverse([[1, 2], [2, 4]]), /singular|invertible|invers/i);

  // Numerical expression edge cases.
  assert.equal(pipeline.execute('0.1+0.2').final.result.toString(), '0.3');
  assert.equal(pipeline.execute('9007199254740993+7').final.result, 9007199254741000n);
  assert.equal(pipeline.execute('fact(100)').final.result.toString().length, 158);
  assert.throws(() => pipeline.execute('1/0'), /nol/i);
  assert.throws(() => pipeline.execute('sqrt(-1)'), /negatif|real/i);

  // Limit stress cases: continuous, one-sided, cancellation-prone, and oscillatory.
  near(Calculus.limit('sin(x)/x', 'x', 0), 1, 1e-8);
  near(Calculus.limit('(1-cos(x))/x^2', 'x', 0), 0.5, 1e-5);
  assert.equal(Calculus.limit('sqrt(x)', 'x', 0, { side: 'right' }), 0);
  assert.throws(() => Calculus.limit('sin(1/x)^2', 'x', 0), /tidak konvergen|tidak stabil/i);

  // Domain sampling must remain conservative around singular expressions.
  assert.equal(verifier.verify({ kind: 'numeric', input: '1/(x-x)', answer: 0 }).status, 'UNVERIFIED');
  assert.equal(verifier.verify({ kind: 'domain', input: 'sqrt(-1)' }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'numeric', input: 'sin(pi/2)', answer: 1 }).status, 'VERIFIED');
};
