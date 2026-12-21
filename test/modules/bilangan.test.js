'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const fib = p.execute('fibonacci 100').final;
  assert.equal(fib.result, 354224848179261915075n);
  assert.equal(fib.verification.status, 'VERIFIED');
  const factorial = p.execute('faktorial 171').final;
  assert.equal(typeof factorial.result, 'bigint');
  assert.match(factorial.resultLines[0], /^171! = 124101807021766/);
  assert.equal(factorial.verification.status, 'VERIFIED');
  assert.equal(p.execute('sisa -7 dibagi -3').final.result, 2);
  const negativeBinary = p.execute('biner -101 ke desimal').final;
  assert.equal(negativeBinary.result, -5n);
  assert.equal(negativeBinary.verification.status, 'VERIFIED');
  assert.equal(p.execute('ubah -255 ke hex').final.resultLines[0], '-FF');
  assert.equal(p.execute('hex -10').final.resultLines[0], '-A');
  assert.throws(() => p.execute('biner 102 ke desimal'), /bukan bilangan basis 2/i);
  const base = p.execute('ubah 900719925474099312345 ke biner').final;
  assert.equal(base.result, 900719925474099312345n);
  assert.equal(base.verification.status, 'VERIFIED');
  assert.equal(base.resultLines[0], (900719925474099312345n).toString(2).toUpperCase());
  assert.throws(() => p.execute('fibonacci 5001'), /maks 5000/i);
  assert.throws(() => p.execute('faktorial 3001'), /maks 3000/i);
};
