'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const numeric = require('../../core/engines/numeric');

module.exports = () => {
  const p = createPipeline();
  // Presisi integer dan batas digit harus konsisten melewati modul yang berbeda.
  const seq = p.execute('barisan aritmetika suku pertama 9007199254740993 dan beda 2 suku ke 3').final;
  assert.equal(seq.result, 9007199254740997n);
  const fib = p.execute('fibonacci 5000').final;
  assert.equal(typeof fib.result, 'bigint');
  assert.equal(fib.verification.status, 'VERIFIED');
  assert.throws(() => p.execute('barisan aritmetika suku pertama 1,5 dan beda 2 suku ke 3'), /harus berupa integer/i);
  assert.throws(() => p.execute('cara memilih 10001 siswa dari 100000 siswa tanpa memperhatikan urutan'), /melewati batas/i);
  assert.throws(() => numeric.bigintPow(10n, 100000000n), /batas/i);
  assert.throws(() => p.execute('sin(2m)'), /satuan|ekspresi tidak dapat disederhanakan/i);
};
