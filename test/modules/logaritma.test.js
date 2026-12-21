'use strict';
const { assert, near } = require('../util');
const mod = require('../../modules/logaritma');

module.exports = () => {
  near(mod.functions.log([100]), 2);
  near(mod.functions.log2([8]), 3);
  near(mod.functions.ln([Math.E]), 1);
  near(mod.functions.logb([2, 8]), 3);
  assert(Number.isFinite(mod.functions.logb([1.0000000000000002, 100])));
  near(mod.functions.logb([1.0000000000000002, 1.0000000000000004]), 2, 1e-12);
  near(mod.functions.exp([0]), 1);
  assert.throws(() => mod.functions.ln([0]), /bilangan > 0/i);
  assert.throws(() => mod.functions.logb([1, 8]), /basis/i);
  assert.throws(() => mod.functions.exp([1000]), /rentang numerik/i);
  assert.throws(() => mod.functions.exp([-1000]), /underflow/i);
  assert.throws(() => mod.functions.log([Infinity]), /finite/i);
};
