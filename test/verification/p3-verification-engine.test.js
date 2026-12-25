'use strict';

const { assert, near } = require('../util');
const verifier = require('../../core/engines/independent_verifier');
const policy = require('../../core/engines/verification_policy');

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function quadraticFromRoots(a, b) {
  const sum = a + b;
  const product = a * b;
  const linear = sum === 0 ? '' : (sum > 0 ? `-${sum}` : `+${-sum}`) + 'x';
  const constant = product === 0 ? '' : (product > 0 ? `+${product}` : String(product));
  return `x^2${linear}${constant}=0`;
}

module.exports = () => {
  // Tolerance policy: reject malformed or dangerously permissive tolerances.
  assert.deepEqual(policy.normalizeTolerance({ absolute: 1e-10, relative: 1e-8 }), {
    ok: true,
    value: { absolute: 1e-10, relative: 1e-8 },
  });
  assert.equal(policy.normalizeTolerance({ absolute: -1, relative: 1e-8 }).ok, false);
  assert.equal(policy.normalizeTolerance({ absolute: 0.1, relative: 0.1 }).ok, false);
  assert.equal(policy.normalizeTolerance({ absolute: 0, relative: 0 }).ok, true, 'zero tolerance is valid for exact comparisons');
  assert.equal(
    verifier.verify({ kind: 'numeric', input: '1+1', answer: 2, context: { tolerance: { absolute: 0.1, relative: 0.1 } } }).status,
    'UNVERIFIED',
    'invalid tolerance must never produce VERIFIED',
  );

  const close = policy.compareNumbers(1e12 + 1, 1e12, { absolute: 1e-9, relative: 2e-12 });
  assert.equal(close.ok, true, 'relative tolerance must scale with the compared magnitude');
  assert.ok(close.normalizedResidual > 0);
  assert.equal(policy.compareNumbers(1, 2, { absolute: 1e-9, relative: 1e-9 }).ok, false);

  // Explicit range invariants, including arrays and tolerance-sized boundary drift.
  const validRange = verifier.verify({ kind: 'range', answer: [0, 0.25, 1], context: { range: { min: 0, max: 1 } } });
  assert.equal(validRange.status, 'VERIFIED');
  assert.equal(validRange.checked, 3);
  assert.equal(verifier.verify({ kind: 'range', answer: [-0.1, 0.5], context: { min: 0, max: 1 } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'range', answer: [1.000000005], context: { min: 0, max: 1 } }).status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'range', answer: [2], context: { min: 3, max: 1 } }).status, 'UNVERIFIED');
  assert.equal(verifier.verify({ kind: 'range', answer: [Infinity], context: { min: 0, max: 1 } }).status, 'UNVERIFIED');

  // Probability-valued operations have an independent [0, 1] invariant.
  const impossibleProbability = verifier.verify({
    kind: 'probability',
    answer: 1.4,
    context: { operation: 'simple', favorable: 3, total: 10 },
  });
  assert.equal(impossibleProbability.status, 'FAILED');
  assert.equal(impossibleProbability.method, 'independent-probability-range-invariant');

  // Polynomial candidates are checked one by one by substitution and as a complete root set.
  const roots = verifier.verify({ kind: 'equation', input: 'x^3-6x^2+11x-6=0', answer: [1, 2, 3] });
  assert.equal(roots.status, 'VERIFIED');
  assert.equal(roots.rootChecks.length, 3);
  assert.ok(roots.rootChecks.every(check => check.ok));
  assert.equal(verifier.verify({
    kind: 'equation', input: 'x^3-6x^2+11x-6=0', answer: [1, 2, 3], context: { rootRange: { min: 1.5, max: 3 } },
  }).status, 'FAILED', 'an otherwise valid root outside an explicitly requested interval must fail');
  const intervalRoots = verifier.verify({
    kind: 'equation', input: 'x^3-6x^2+11x-6=0', answer: [2, 3], context: { rootRange: { min: 1.5, max: 3 } },
  });
  assert.equal(intervalRoots.status, 'VERIFIED', 'the verifier should compare completeness within the requested interval');
  assert.equal(intervalRoots.rootCount, 2);
  const noRootsInInterval = verifier.verify({
    kind: 'equation', input: 'x^2-1=0', answer: [], context: { rootRange: { min: -0.5, max: 0.5 } },
  });
  assert.equal(noRootsInInterval.status, 'VERIFIED');
  assert.equal(noRootsInInterval.rootCount, 0);
  assert.equal(verifier.verify({
    kind: 'equation', input: 'x^2-1=0', answer: [-1, 1], context: { rootRange: { min: 0, max: 2 } },
  }).status, 'FAILED');
  assert.equal(verifier.verify({
    kind: 'equation', input: 'x^2-1=0', answer: [-1, 1], context: { rootRange: { min: 4, max: 1 } },
  }).status, 'UNVERIFIED', 'invalid interval must not be interpreted as a failed calculation');

  const complex = verifier.verify({
    kind: 'equation', input: 'x^2+1=0', answer: [],
    context: { complexRoots: [{ re: 0, im: 1 }, { re: 0, im: -1 }] },
  });
  assert.equal(complex.status, 'VERIFIED');
  assert.equal(complex.rootChecks.length, 2);
  assert.ok(complex.rootChecks.every(check => check.ok));
  assert.equal(verifier.verify({
    kind: 'equation', input: 'sin x=0.5', answer: [30], context: { angle: 'deg', rootRange: { min: 0, max: 100 } },
  }).status, 'VERIFIED');
  assert.equal(verifier.verify({
    kind: 'equation', input: 'sin x=0.5', answer: [], context: { angle: 'deg', rootRange: { min: 400, max: 500 } },
  }).status, 'UNVERIFIED', 'one-period proof must not be extrapolated to an unsupported interval');

  // Deterministic property-style tests: many generated arithmetic identities.
  const random = seededRandom(0x7ca1c);
  for (let index = 0; index < 120; index++) {
    const a = Math.round((random() * 2000 - 1000) * 100) / 100;
    const b = Math.round((random() * 2000 - 1000) * 100) / 100;
    const sum = verifier.verify({ kind: 'numeric', input: `(${a})+(${b})`, answer: a + b });
    const product = verifier.verify({ kind: 'numeric', input: `(${a})*(${b})`, answer: a * b });
    assert.equal(sum.status, 'VERIFIED', `generated addition identity #${index}: ${a}+${b}`);
    assert.equal(product.status, 'VERIFIED', `generated multiplication identity #${index}: ${a}*${b}`);
    assert.equal(verifier.verify({ kind: 'numeric', input: `(${a})+(${b})`, answer: a + b + 1 }).status, 'FAILED');
  }

  // Deterministic generated polynomials ensure all returned roots satisfy the equation,
  // and a deliberately perturbed candidate is rejected.
  for (let index = 0; index < 48; index++) {
    const a = Math.floor(random() * 19) - 9;
    let b = Math.floor(random() * 19) - 9;
    if (a === b) b = b === 9 ? -9 : b + 1;
    const equation = quadraticFromRoots(a, b);
    const checked = verifier.verify({ kind: 'equation', input: equation, answer: [a, b] });
    assert.equal(checked.status, 'VERIFIED', `generated equation #${index}: ${equation}; ${checked.reason}`);
    assert.equal(checked.rootChecks.length, 2);
    assert.ok(checked.rootChecks.every(check => check.ok));
    assert.equal(verifier.verify({ kind: 'equation', input: equation, answer: [a, b + 0.25] }).status, 'FAILED');
  }

  // Each status carries a distinct documented meaning for downstream clients.
  for (const status of ['VERIFIED', 'CALCULATION_OK', 'APPROXIMATE', 'PARTIAL', 'UNVERIFIED', 'PRECISION_LIMITED', 'FAILED', 'NOT_APPLICABLE']) {
    assert.equal(typeof verifier.STATUS_SEMANTICS[status], 'string');
    assert.ok(verifier.STATUS_SEMANTICS[status].length > 10);
  }
  assert.equal(verifier.STATUS.VERIFIED, 'VERIFIED');
  assert.equal(verifier.STATUS_CLASS.VERIFIED, 'SUCCESS');
  assert.equal(verifier.STATUS_CLASS.PARTIAL, 'PARTIAL');
  assert.equal(verifier.STATUS_CLASS.FAILED, 'FAILED');
  assert.equal(verifier.STATUS_CLASS.UNVERIFIED, 'UNVERIFIED');
  near(validRange.residual, 0, 0);
};
