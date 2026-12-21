'use strict';
const { assert } = require('../util');
const AST = require('../../core/ast');
const Parser = require('../../core/expr-parser');
const Analyzer = require('../../utils/expression_analyzer');

module.exports = () => {
  const quadratic = Analyzer.analyze('3*x^2 + 5*x - 7');
  assert.equal(quadratic.type, 'ExpressionAnalysis');
  assert.equal(quadratic.kind, 'quadratic');
  assert.deepEqual(quadratic.variables, ['x']);
  assert.equal(quadratic.polynomial.isPolynomial, true);
  assert.equal(quadratic.polynomial.degree, 2);
  assert.deepEqual(quadratic.polynomial.coefficients, [-7, 5, 3]);
  assert.equal(quadratic.polynomial.leadingCoefficient, 3);
  assert.equal(quadratic.polynomial.constantTerm, -7);
  assert.equal(quadratic.terms.length, 3);
  assert.deepEqual(quadratic.terms.map(term => term.sign), [1, 1, -1]);

  const linear = Analyzer.analyze('2*x + 1');
  assert.equal(linear.kind, 'linear');
  assert.equal(linear.polynomial.degree, 1);
  assert.deepEqual(linear.polynomial.coefficients, [1, 2]);

  const constant = Analyzer.analyze('2 + 3');
  assert.equal(constant.kind, 'constant');
  assert.deepEqual(constant.polynomial.coefficients, [5]);

  const zero = Analyzer.analyze('x - x');
  assert.equal(zero.kind, 'zero');
  assert.equal(zero.polynomial.zero, true);

  const namedConstant = Analyzer.analyze('pi*x + 1');
  assert.deepEqual(namedConstant.variables, ['x']);
  assert.equal(namedConstant.polynomial.isPolynomial, true);
  assert.ok(Math.abs(namedConstant.polynomial.coefficients[1] - Math.PI) < 1e-12);

  const multivariate = Analyzer.analyze('x*y + 1');
  assert.equal(multivariate.kind, 'multivariate-polynomial');
  assert.equal(multivariate.polynomial.isPolynomial, true);
  assert.deepEqual(multivariate.variables, ['x', 'y']);
  assert.equal(multivariate.polynomial.degree, null);
  assert.equal(multivariate.polynomial.degreeIsExact, false);

  const rational = Analyzer.analyze('1/(x + 1)');
  assert.equal(rational.kind, 'rational');
  assert.equal(rational.polynomial.isPolynomial, false);
  assert.equal(rational.features.hasVariableDenominator, true);

  const transcendental = Analyzer.analyze('sin(x) + cos(x)');
  assert.equal(transcendental.kind, 'transcendental');
  assert.deepEqual(transcendental.functions, ['cos', 'sin']);
  assert.equal(transcendental.functionCalls.sin, 1);
  assert.equal(transcendental.functionCalls.cos, 1);

  const algebraicFunction = Analyzer.analyze('sqrt(x)');
  assert.equal(algebraicFunction.kind, 'algebraic-function');

  const negativePower = Analyzer.analyze('x^(-2)');
  assert.equal(negativePower.kind, 'rational');
  assert.equal(negativePower.features.hasNegativePower, true);

  const exponential = Analyzer.analyze('2^x');
  assert.equal(exponential.kind, 'exponential');
  assert.equal(Analyzer.analyze('2^x + 1').kind, 'exponential');
  assert.equal(Analyzer.analyze('x^y + 1').kind, 'variable-power');

  const constrained = Analyzer.analyze('x^3 + 1', { maxPolynomialDegree: 2 });
  assert.equal(constrained.polynomial.isPolynomial, true);
  assert.equal(constrained.polynomial.degree, 3);
  assert.equal(constrained.polynomial.degreeIsExact, false);

  const equation = Analyzer.analyze('x^2 = 4');
  assert.equal(equation.kind, 'equation');
  assert.equal(equation.polynomial.isPolynomial, true);
  assert.equal(equation.polynomial.degree, 2);

  const comparison = Analyzer.analyze('x < 3');
  assert.equal(comparison.kind, 'comparison');
  assert.deepEqual(comparison.polynomial.coefficients, [-3, 1]);

  const assignment = Analyzer.analyze(AST.Assignment('f', Parser.parse('x^2 + 1')));
  assert.equal(assignment.kind, 'assignment');
  assert.deepEqual(assignment.variables, ['x']);
  assert.deepEqual(assignment.terms, []);

  const namedConstants = Analyzer.analyze('pi + e + tau');
  assert.equal(namedConstants.kind, 'constant');
  assert.deepEqual(namedConstants.variables, []);
  assert.ok(Math.abs(namedConstants.polynomial.coefficients[0] - (Math.PI + Math.E + Math.PI * 2)) < 1e-12);

  const unitAst = Parser.parse('3 kg + 2 kg', { units: true });
  const unitAnalysis = Analyzer.analyze(unitAst);
  assert.equal(unitAnalysis.features.hasUnits, true);
  assert.equal(unitAnalysis.polynomial.isPolynomial, false);
  assert.match(unitAnalysis.polynomial.reason, /satuan/i);

  const matrix = Analyzer.analyze('[[1,2],[3,4]]');
  assert.equal(matrix.kind, 'matrix');
  assert.equal(matrix.features.hasMatrix, true);
  assert.deepEqual(matrix.variables, []);

  const astResult = Analyzer.analyze(Parser.parse('x^3 + 2*x'));
  assert.equal(astResult.polynomial.degree, 3);
  assert.equal(astResult.kind, 'polynomial');

  assert.equal(Analyzer.formatExpression(Parser.parse('x^2 + 2*x - 1')), 'x ^ 2 + 2 * x - 1');
  assert.throws(() => Analyzer.analyze(''), /tidak boleh kosong/i);
  assert.throws(() => Analyzer.analyze('1+2', { maxInputLength: 2 }), /panjang ekspresi/i);
  assert.throws(() => Analyzer.analyze(AST.Variable('x'), { maxNodes: 0 }), /maxNodes/i);
  assert.throws(() => Analyzer.analyze(AST.UnaryExpression('-', AST.Variable('x')), { maxDepth: 1 }), /kedalaman AST/i);
  assert.throws(() => Analyzer.analyze('x', { maxPolynomialDegree: -1 }), /maxPolynomialDegree/i);
  assert.equal(Analyzer.summarize(null), '');
  assert.throws(() => Analyzer.analyze({ type: 'UnknownNode' }), /tidak didukung/i);

  const cyclic = { type: 'UnaryExpression', operator: '-', argument: null };
  cyclic.argument = cyclic;
  assert.throws(() => Analyzer.analyze(cyclic), /siklus|kedalaman|AST/i);

  const cyclicDenominator = { type: 'BinaryExpression', operator: '/', left: AST.NumberLiteral(1), right: null };
  cyclicDenominator.right = cyclicDenominator;
  assert.throws(() => Analyzer.analyze(cyclicDenominator), /siklus|kedalaman|AST/i);
};
