'use strict';

const assert = require('node:assert/strict');
const { createPipeline } = require('../../core/pipeline');
const { createContext, execute } = require('../../core/evaluator');
const router = require('../../core/router');

module.exports = () => {
  const pipeline = createPipeline({ sourcesEnabled: false });
  const evaluate = (question, expected, tolerance = 1e-12) => {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
    assert.ok(Math.abs(final.result - expected) <= Math.max(tolerance, Math.abs(expected) * 1e-12), `${question}: ${final.result} != ${expected}`);
    return final;
  };

  evaluate('5 km ke m', 5000);
  const ascii = createContext({ registry: router.loadModules(), unicode: false });
  assert.equal(execute('100 F ke C', ascii).final.unit, 'degC');

  // Scientific notation must survive attached-unit tokenization.
  evaluate('1e3 km ke m', 1e6);
  evaluate('1e-3 km ke m', 1);
  evaluate('1e3km ke m', 1e6);
  evaluate('2.5e-2cm ke mm', 0.25);

  // SI prefixes are case-sensitive: mega (M) and milli (m) differ by 1e9.
  const prefixCases = [
    ['1 MN ke N', 1e6], ['1 mN ke N', 1e-3],
    ['1 MW ke W', 1e6], ['1 mW ke W', 1e-3],
    ['1 MPa ke Pa', 1e6], ['1 mPa ke Pa', 1e-3],
    ['1 MJ ke J', 1e6], ['1 mJ ke J', 1e-3],
    ['1 MHz ke Hz', 1e6], ['1 mHz ke Hz', 1e-3],
    ['1 Mm ke m', 1e6], ['1 mm ke m', 1e-3],
  ];
  for (const [question, expected] of prefixCases) evaluate(question, expected);
  for (const [question, expected] of [
    ['1 MN ke mN', 1e9], ['1 mN ke MN', 1e-9],
    ['1 MW ke mW', 1e9], ['1 mW ke MW', 1e-9],
    ['1 MPa ke mPa', 1e9], ['1 mPa ke MPa', 1e-9],
    ['1 MJ ke mJ', 1e9], ['1 mJ ke MJ', 1e-9],
    ['1 MHz ke mHz', 1e9], ['1 mHz ke MHz', 1e-9],
    ['1 Mm ke mm', 1e9], ['1 mm ke Mm', 1e-9],
  ]) evaluate(question, expected);

  // Reject finite-looking inputs whose converted result silently over/underflows Number.
  assert.throws(() => pipeline.execute('1e308 km ke nm'), /overflow\/underflow|rentang presisi Number/i);
  assert.throws(() => pipeline.execute('1e-320 nm ke km'), /overflow\/underflow|rentang presisi Number/i);
  assert.throws(() => pipeline.execute('1e308 C ke F'), /rentang Number/i);

  // Zero Celsius is a valid exact result, not an underflow.
  evaluate('32 F ke C', 0);
};
