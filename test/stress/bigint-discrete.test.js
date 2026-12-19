'use strict';
const assert = require('node:assert/strict');
const Big = require('../../modules/lib/bigint-combinatorics');
const locale = require('../../utils/locale');

function factorial(n) {
  let value = 1n;
  for (let i = 2n; i <= BigInt(n); i++) value *= i;
  return value;
}

module.exports = () => {
  // Cross-check C(n,k) and P(n,k) against a separate factorial definition.
  for (let n = 0; n <= 80; n++) {
    for (let k = 0; k <= n; k += Math.max(1, Math.floor(n / 9))) {
      const expectedC = factorial(n) / (factorial(k) * factorial(n - k));
      const expectedP = factorial(n) / factorial(n - k);
      assert.equal(Big.integer(Big.combinations(n, k)), expectedC, `C(${n},${k})`);
      assert.equal(Big.integer(Big.permutations(n, k)), expectedP, `P(${n},${k})`);
    }
  }

  // BigInt exactness, signs, zero, and boundary validation.
  assert.equal(Big.gcd(-9007199254740993n, 3n), 3);
  assert.equal(Big.lcm(0n, 9007199254740993n), 0);
  assert.equal(Big.combinations(0n, 0n), 1);
  assert.equal(Big.permutations(5n, 0n), 1);
  assert.throws(() => Big.combinations(5n, 6n), /0 ≤ k ≤ n/);
  assert.throws(() => Big.permutations(-1n, 0n), /0 ≤ k ≤ n/);

  const previousLocale = locale.get();
  locale.set('id');
  assert.deepEqual(Big.parsePair('fpb 1.000 250', 'FPB'), [1000n, 250n]);
  assert.throws(() => Big.parsePair('fpb 1,5 2', 'FPB'), /integer|tepat dua/i);
  locale.set('en');
  assert.deepEqual(Big.parsePair('fpb 1,000 250', 'FPB'), [1000n, 250n]);
  assert.throws(() => Big.parsePair('fpb 1.5 2', 'FPB'), /integer|tepat dua/i);
  locale.set(previousLocale);
};
