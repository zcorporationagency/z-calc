'use strict';
const { assert } = require('../util');
const { percentile, summarize, SCENARIOS } = require('../../tools/performance-audit');
module.exports = () => {
  assert.equal(percentile([5, 1, 4, 2, 3], 0.50), 3);
  assert.equal(percentile([5, 1, 4, 2, 3], 0.95), 5);
  assert.equal(percentile([], 0.5), null);
  assert.deepEqual(summarize([5, 1, 3]), { samples: 3, minMs: 1, p50Ms: 3, p95Ms: 5, maxMs: 5, meanMs: 3 });
  assert.throws(() => summarize([]), /setidaknya satu durasi/i);
  assert.equal(SCENARIOS.length, 16);
};
