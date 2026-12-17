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
  const base = p.execute('ubah 900719925474099312345 ke biner').final;
  assert.equal(base.result, 900719925474099312345n);
  assert.equal(base.verification.status, 'VERIFIED');
  assert.equal(base.resultLines[0], (900719925474099312345n).toString(2).toUpperCase());
  assert.throws(() => p.execute('fibonacci 5001'), /maks 5000/i);
  assert.throws(() => p.execute('faktorial 3001'), /maks 3000/i);
};
