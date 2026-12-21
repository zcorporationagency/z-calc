'use strict';

const { assert } = require('../util');
const Pipeline = require('../../core/pipeline');
const Router = require('../../core/router');
const Evaluator = require('../../core/evaluator');
const Analyzer = require('../../utils/expression_analyzer');

module.exports = () => {
  const pipeline = Pipeline.createPipeline({
    context: Evaluator.createContext({ registry: Router.loadModules() }),
  });

  // A known variable lets the canonical evaluator calculate the expression;
  // Analyzer metadata must describe it without participating in the result.
  assert.equal(pipeline.execute('x = 3').final.result, 3);
  const canonical = pipeline.execute('x^2 + 2*x');
  assert.equal(canonical.path, 'canonical');
  assert.equal(canonical.final.result, 15);
  assert.equal(canonical.expressionAnalysis.kind, 'quadratic');
  assert.equal(canonical.expressionAnalysis.source, 'canonical-ast');
  assert.equal(canonical.expressionAnalysis.polynomial.degree, 2);
  assert.deepEqual(canonical.expressionAnalysis.polynomial.coefficients, [0, 2, 1]);
  assert.equal(canonical.final.expressionAnalysis, canonical.expressionAnalysis);
  assert.equal(canonical.segments[0].solved.expressionAnalysis, canonical.expressionAnalysis);
  assert.ok(canonical.reasoning.steps.some(step => step.kind === 'expression-analysis'));
  assert.ok(canonical.reasoning.summary.includes('polinomial kuadrat'));
  assert.ok(canonical.experience.sections[0].items.some(item => item.includes('polinomial kuadrat')));

  // Algebra solver receives additive analysis metadata; its solving path/result
  // remain owned by the existing module implementation.
  const moduleRun = pipeline.execute('x^2 = 9');
  assert.equal(moduleRun.path, 'legacy');
  assert.equal(moduleRun.final.result, 3);
  assert.ok(moduleRun.chain.includes('aljabar.js'));
  assert.equal(moduleRun.expressionAnalysis.kind, 'equation');
  assert.deepEqual(moduleRun.expressionAnalysis.polynomial.coefficients, [-9, 0, 1]);
  assert.ok(moduleRun.reasoning.steps.some(step => step.kind === 'expression-analysis'));

  // Function/matrix structures are useful; ordinary numeric arithmetic stays
  // free of unnecessary analysis metadata.
  const functionRun = pipeline.execute('sin(30)');
  assert.equal(functionRun.final.result, 0.5);
  assert.equal(functionRun.expressionAnalysis.kind, 'function-expression');
  const matrixRun = pipeline.execute('[[1,2],[3,4]]');
  assert.deepEqual(matrixRun.final.result, [[1, 2], [3, 4]]);
  assert.equal(matrixRun.expressionAnalysis.kind, 'matrix');
  assert.equal(matrixRun.expressionAnalysis.features.hasMatrix, true);

  const unitRun = pipeline.execute('3 kg + 2 kg');
  assert.equal(unitRun.final.result, 5);
  assert.equal(unitRun.expressionAnalysis.features.hasUnits, true);
  assert.equal(unitRun.expressionAnalysis.polynomial.isPolynomial, false);

  const numericRun = pipeline.execute('2 + 3');
  assert.equal(numericRun.final.result, 5);
  assert.equal(numericRun.expressionAnalysis, undefined);

  // Analyzer is advisory. If it is unavailable or rejects an AST, calculation
  // behavior must remain unchanged and no analysis result is fabricated.
  const originalAnalyze = Analyzer.analyze;
  try {
    Analyzer.analyze = () => { throw new Error('simulated analyzer failure'); };
    const unaffected = pipeline.execute('x^2 + 1');
    assert.equal(unaffected.final.result, 10);
    assert.equal(unaffected.expressionAnalysis, undefined);
    const unaffectedModule = pipeline.execute('x^2 = 16');
    assert.equal(unaffectedModule.final.result, 4);
    assert.equal(unaffectedModule.path, 'legacy');
    assert.equal(unaffectedModule.expressionAnalysis, undefined);
    const unaffectedMatrix = pipeline.execute('[[2,0],[0,2]]');
    assert.deepEqual(unaffectedMatrix.final.result, [[2, 0], [0, 2]]);
    assert.equal(unaffectedMatrix.expressionAnalysis, undefined);
  } finally {
    Analyzer.analyze = originalAnalyze;
  }

  // The reserved `ans` register is a scalar coefficient, not a second
  // algebraic variable. Relative/sequence expressions must retain analyzer
  // metadata at both the segment and aggregate run levels.
  const relativePipeline = Pipeline.createPipeline({
    context: Evaluator.createContext({ registry: Router.loadModules() }),
  });
  const relative = relativePipeline.execute('x=2 lalu x^2');
  assert.equal(relative.final.result, 8);
  assert.equal(relative.expressionAnalysis.kind, 'quadratic');
  assert.equal(relative.final.expressionAnalysis, relative.expressionAnalysis);
  assert.deepEqual(relative.expressionAnalysis.variables, ['x']);
  assert.deepEqual(relative.expressionAnalysis.polynomial.coefficients, [0, 0, 2]);
  assert.equal(relative.expressionAnalysis.expression, 'ans * x ^ 2');
  assert.ok(relative.reasoning.steps.some(step => step.kind === 'expression-analysis' && /polinomial kuadrat/.test(step.text)));
  assert.ok(relative.experience.sections[0].items.some(item => /polinomial kuadrat/.test(item)));

  // Explicit multi-task aggregation must expose the last task's analysis on
  // the aggregate while preserving each task's own segment metadata.
  const combined = relativePipeline.executeMany('dua ekspresi', ['x^2', 'sin(30)'], true);
  assert.equal(combined.expressionAnalysis.kind, 'function-expression');
  assert.equal(combined.final.expressionAnalysis, combined.expressionAnalysis);
  assert.equal(combined.segments[0].solved.expressionAnalysis.kind, 'quadratic');
  assert.equal(combined.segments.at(-1).solved.expressionAnalysis.kind, 'function-expression');
  assert.ok(combined.reasoning.steps.some(step => step.kind === 'expression-analysis'));
};
