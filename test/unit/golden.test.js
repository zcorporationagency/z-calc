'use strict';
const { assert } = require('../util');
const golden = require('../../tools/golden');
module.exports = () => {
  const r = golden.main([]);
  assert.equal(r.fail, 0, r.failures.map((f) => `${f.input} → ${f.got} (harapan ${f.expected})`).join('\n'));
  assert.ok(r.pass >= 90);
};
