'use strict';
const { assert } = require('../util');
const format = require('../../utils/format');
module.exports = () => {
  assert.equal(format.toAscii('eˣ'), 'e^x');
  assert.equal(format.toAscii('xⁿ⁻¹'), 'x^(n-1)');
  assert.equal(format.toAscii('x²'), 'x^2');
};
