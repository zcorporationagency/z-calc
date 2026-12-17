'use strict';
const { assert, near } = require('../util');
const N = require('../../core/engines/numeric');
module.exports = () => {
  assert.equal(N.Decimal.from('0.1').add('0.2').toString(), '0.3');
  assert.equal(N.Decimal.from('1.25').mul('2').toString(), '2.5');
  assert.equal(N.Decimal.from('1').div('8', 6).toString(), '0.125');
  assert.equal(N.Decimal.from('1.2e3').toString(), '1200');
  assert.equal(N.factorial(10), 3628800n);
  near(N.sqrt(2) ** 2, 2);
  near(N.sqrt(1e-300), 1e-150, 1e-12);
  near(N.sqrt(1e300), 1e150, 1e-12);
  near(N.nthRoot(-27, 3), -3);
  assert.equal(N.gcd(84, 30), 6n);
  assert.equal(N.lcm(6, 8), 24n);
  assert.throws(() => N.log(-1));
  assert.throws(() => N.Decimal.from('1').div('0'));
  assert.throws(() => N.factorial(-1));
};
