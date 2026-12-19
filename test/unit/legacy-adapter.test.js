'use strict';
const { assert } = require('../util');
const adapter = require('../../core/legacy_adapter');
const { createPipeline } = require('../../core/pipeline');
module.exports = () => {
  assert.equal(adapter.numericSubstitution('80 km/jam × 2 jam'), '80   * 2');
  assert.equal(adapter.numericSubstitution('200 liter / 5 liter/menit').replace(/\s+/g, ''), '200/5', 'unit pada pembilang dan penyebut dihapus tanpa menghilangkan operator pembagian utama');
  const p = createPipeline({});
  const cases = [
    ['Sebuah sepatu dibeli seharga 140000 rupiah lalu dijual 84000 rupiah. Berapa persen kerugiannya?', 40],
    ['Sebuah tas berharga Rp160.000 mendapat diskon 15%. Berapa besar potongannya?', 24000],
    ['Skala peta 1:2000000. Jarak dua kota pada peta 5 cm. Berapa jarak sebenarnya dalam km?', 100],
    ['Kran mengisi bak dengan debit 5 liter/menit. Bak berkapasitas 200 liter. Berapa menit sampai bak penuh?', 40],
  ];
  for (const [question, expected] of cases) {
    const run = p.execute(question);
    assert.equal(Number(run.final.result), expected, question);
    assert.equal(run.final.verification.status, 'VERIFIED', `${question}: ${run.final.verification.reason}`);
  }
};
