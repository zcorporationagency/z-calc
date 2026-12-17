'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const fraction = p.execute('pecahan 1/2 ditambah 1/3').final;
  assert.equal(fraction.resultLines[0], '5/6');
  assert.equal(fraction.verification.status, 'VERIFIED');
  assert.throws(() => p.execute('pecahan 1,5/2 ditambah 1/2'), /angka desimal tidak boleh dipotong/i);
  const arithmetic = p.execute('barisan aritmetika suku pertama 9007199254740993 dan beda 2 suku ke 3').final;
  assert.equal(arithmetic.result, 9007199254740997n);
  assert.equal(arithmetic.verification.status, 'VERIFIED');
  const geoSum = p.execute('deret geometri suku pertama 2 dan rasio 1 jumlah 5 suku').final;
  assert.equal(geoSum.result, 10n);
  assert.match(geoSum.formula[0], /karena r = 1/);
  const combination = p.execute('cara memilih 3 siswa dari 10 siswa tanpa memperhatikan urutan').final;
  assert.equal(combination.result, 120n);
  assert.equal(combination.verification.status, 'VERIFIED');
  const discount = p.execute('Harga baju 200000 diskon 25%, berapa harga akhir?').final;
  assert.equal(discount.result, 150000);
  p.setLanguage('en');
  assert.equal(p.execute('A car travels at 60 km/h for 2.5 hours').final.result, 150);
  p.setLanguage('id');
  const permutation = p.execute('susunan berurutan 3 siswa dari 10 siswa').final;
  assert.equal(permutation.result, 720n);
};
