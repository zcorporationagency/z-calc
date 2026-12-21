'use strict';
const { assert, near } = require('../util');
const mod = require('../../modules/pangkat_akar');

module.exports = () => {
  near(mod.functions.sqrt([9]), 3);
  near(mod.functions.cbrt([-8]), -2);
  near(mod.functions.root([3, -8]), -2);
  near(mod.functions.root([-3, -8]), -0.5);
  assert.throws(() => mod.functions.root([9007199254740993, 2]), /integer aman/i);
  near(mod.functions.pow([2, 10]), 1024);
  assert.throws(() => mod.functions.sqrt([-1]), /tidak real/i);
  assert.throws(() => mod.functions.root([0, 4]), /bukan nol/i);
  assert.equal(mod.functions.root([2, 0]), 0);
  assert.throws(() => mod.functions.pow([0, -1]), /rentang numerik/i);
};
