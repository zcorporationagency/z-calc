'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const interest = p.execute('bunga tunggal 100000 dengan 10% selama 2 tahun').final;
  assert.equal(interest.result, 120000);
  const installment = p.execute('cicilan 100000000 dengan bunga 12% per tahun selama 20 tahun').final;
  near(installment.result, 1101086.13, 1e-10);
  const discount = p.execute('diskon 25% 100000').final;
  assert.equal(discount.result, 75000);
  assert.throws(() => p.execute('diskon 150% 100000'), /antara 0% dan 100%/i);
  assert.throws(() => p.execute('bunga majemuk 1000 dengan 100000% selama 1000 tahun'), /rentang numerik/i);
  assert.equal(p.execute('ppn 1000% 1000').final.result, 11000); // tarif eksplisit tetap diterima
};
