'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const parser = require('../../core/expr-parser');
const verifier = require('../../core/engines/independent_verifier');

module.exports = () => {
  // PHASE 2: verifier taxonomy and conservative semantic/completeness claims.
  assert.equal(verifier.verify({ kind: 'not-supported' }).status, 'UNVERIFIED');
  assert.equal(verifier.verify({ kind: 'numeric', input: '2+2', answer: 4, context: { interpretationVerified: false } }).status, 'CALCULATION_OK');
  const cubic = verifier.verify({ kind: 'equation', input: 'x^3-1=0', answer: [1] });
  assert.equal(cubic.status, 'VERIFIED');
  assert.equal(cubic.completeness, 'GUARANTEED_BY_EXACT_RATIONAL_STURM');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^2-5x+6=0', answer: [2, 3] }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^2-1=0', answer: [1] }).status, 'FAILED', 'quadratic verifier must reject a missing root');
  assert.equal(verifier.verify({ kind: 'equation', input: 'x^2+1=0', answer: [], context: { complexRoots: [{ re: 0, im: 1 }] } }).status, 'FAILED', 'complex quadratic verifier must reject a missing conjugate root');

  const integerAst = parser.parse('2^53+1');
  assert.equal(verifier.verify({ kind: 'integer-expression', ast: integerAst, answer: '9007199254740993' }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'integer-expression', ast: integerAst, answer: '9007199254740992' }).status, 'FAILED');

  // PHASE 3: exact integer powers and exact rational results.
  const p = createPipeline({ language: 'en' });
  const bigPower = p.execute('2^1000').final;
  assert.equal(typeof bigPower.result, 'bigint');
  assert.equal(bigPower.result.toString(), (2n ** 1000n).toString());
  assert.equal(bigPower.verification.status, 'VERIFIED');

  const unsafeSum = p.execute('2^53+1').final;
  assert.equal(unsafeSum.result, 9007199254740993n);
  assert.equal(unsafeSum.verification.status, 'VERIFIED');

  const rational = p.execute('1/3+1/6').final;
  assert.equal(rational.exact.formatted, '1/2');
  assert.equal(rational.resultLines[1], '= 1/2');
  assert.equal(rational.verification.method, 'independent-rational-expression');
  assert.equal(rational.verification.status, 'VERIFIED');
  const negativePower = p.execute('2^-3').final;
  assert.equal(negativePower.exact.formatted, '1/8');
  assert.equal(negativePower.verification.status, 'VERIFIED');

  // Exact-rational Sturm isolation proves the distinct real-root set even
  // when one root has even multiplicity and does not change the function sign.
  const tangent = p.execute('(x-1.003)^2*(x+2)*(x-3)=0').final;
  assert.equal(tangent.verification.status, 'VERIFIED');
  assert.equal(tangent.verification.completeness, 'GUARANTEED_BY_EXACT_RATIONAL_STURM');
  assert.equal(tangent.verification.rootCount, 3);
  const tangentRoot = tangent.resultLines.find(line => /1\.00/.test(line));
  assert.ok(tangentRoot, 'even-multiplicity root must be present in the candidate set');
  near(Number(tangentRoot.split('=').at(-1)), 1.003, 1e-5);

  // Explicit financial ordering: discount first, then tax on discounted base.
  const financeWrong = verifier.verify({ kind: 'finance-discount-tax', answer: 170000, context: { price: 200000, discountRate: 15, taxRate: 11, order: 'discount-then-tax' } });
  assert.equal(financeWrong.status, 'FAILED');
  const finance = createPipeline({ language: 'id' }).execute('harga 200000 diskon 15% lalu PPN 11%').final;
  assert.equal(finance.result, 188700);
  assert.equal(finance.verification.status, 'VERIFIED');
  assert.equal(finance.verification.assumptions.taxBase, 'post-discount-price');
  const financeEnglish = createPipeline({ language: 'en' }).execute('price 200000 discount 15% then VAT 11%').final;
  assert.equal(financeEnglish.result, 188700);
  assert.equal(financeEnglish.verification.status, 'VERIFIED');

  const resistorParallel = p.execute('two resistors 100 ohm and 220 ohm in parallel').final;
  near(resistorParallel.result, 68.75);
  assert.equal(resistorParallel.verification.status, 'VERIFIED');
  assert.throws(() => p.execute('three resistors 100 ohm and 220 ohm in parallel'), /Jumlah resistor.*tidak cocok/i);

  const freeVariableLimit = p.execute('limit (1+1/n)^n as n approaches infinity').final;
  near(freeVariableLimit.result, Math.E, 1e-6);
  assert.equal(freeVariableLimit.verification.status, 'VERIFIED');
  const xVariableLimit = createPipeline({ language: 'en' }).execute('limit (1+1/x)^x as x approaches infinity').final;
  near(xVariableLimit.result, freeVariableLimit.result, 1e-9);
  assert.equal(xVariableLimit.verification.status, 'VERIFIED');
  const reversedResistors = createPipeline({ language: 'en' }).execute('two resistors 220 ohm and 100 ohm in parallel').final;
  near(reversedResistors.result, resistorParallel.result);

  const factorized = p.execute('factorize 360').final;
  assert.match(factorized.resultLines[0], /2³ × 3² × 5/);
  assert.equal(factorized.verification.status, 'VERIFIED');

  // Range/percent/average natural-language routes calculate correctly, but
  // the status distinguishes an independently checked calculation from an
  // independently proven natural-language interpretation.
  const range = p.execute('sum of 1 to 100').final;
  assert.equal(range.result, 5050);
  assert.equal(range.verification.status, 'CALCULATION_OK');
  const percent = p.execute('what is 15% of 80').final;
  assert.equal(percent.result, 12);
  assert.equal(percent.verification.status, 'CALCULATION_OK');
};
