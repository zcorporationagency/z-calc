'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

/** Regresi: presisi bilangan besar non-BigInt, bug pajak, dan koneksi antar modul (evaluator ↔ verifier ↔ modul). */
module.exports = () => {
  const run = (text, language = 'id') => createPipeline({ language }).execute(text).final;
  const value = (text, language) => String(run(text, language).result);

  // Pajak: "pajak X% dari Y" = besar pajak saja; "ppn X% Y" = total (konvensi dataset).
  assert.equal(run('pajak 10% dari 500000').result, 50000);
  assert.equal(run('pajak 10 persen dari 500000').result, 50000);
  assert.equal(run('ppn 11% dari 100.000').result, 11000);
  assert.equal(run('ppn 10% 500000').result, 550000);
  assert.equal(run('pajak 150000 10%').result, 165000);
  assert.equal(run('pajak 10% dari 500000').verification.status, 'VERIFIED');
  assert.equal(run('tax 10% of 500000', 'en').result, 50000);
  assert.equal(run('VAT 11% 100000', 'en').result, 111000);
  assert.equal(run('harga barang 500000 dikenai ppn 11%, berapa total yang dibayar').result, 555000);
  assert.equal(run('harga barang 500000 dikenai pajak 10% berapa pajaknya').result, 50000);

  // Uang besar: tidak boleh melewati Number / dipotong ke 12 digit.
  assert.equal(value('ppn 11% 99999999999999999'), '110999999999999998.89');
  assert.equal(value('pajak 10% dari 9007199254740993'), '900719925474099.3');
  assert.equal(value('diskon 10% 9007199254740993'), '8106479329266893.7');
  assert.equal(value('bunga tunggal 9007199254740993 10% 1 tahun'), '9907919180215092.3');
  assert.equal(run('ppn 11% 99999999999999999').verification.status, 'VERIFIED');
  // Pembulatan sen eksak (setengah ke atas), tanpa derau floating point; verifier tidak lagi memberi FAILED palsu.
  assert.equal(run('diskon 15% 33.33').result, 28.33);
  assert.equal(run('diskon 15% 33.33').verification.status, 'VERIFIED');
  assert.equal(run('ppn 11% 10,5').result, 11.66);
  assert.equal(run('ppn 11% 10,5').verification.status, 'VERIFIED');
  assert.equal(value('bunga majemuk 1000000000000 5% 10 tahun'), '1628894626777.44');
  assert.equal(run('cicilan 100000000 dengan bunga 12% per tahun selama 20 tahun').result, 1101086.13);
  assert.equal(run('cicilan 100000000 dengan bunga 12% per tahun selama 20 tahun').verification.status, 'VERIFIED');

  // Perkalian/penjumlahan bilangan aman yang hasilnya melewati 2^53 harus eksak (dulu menjadi float).
  assert.equal(value('123456789 * 987654321'), '121932631112635269');
  assert.equal(value('94906267 * 94906267'), '9007199515875289');
  assert.equal(value('9007199254740991 + 1'), '9007199254740992');
  assert.equal(value('9007199254740991 - -2'), '9007199254740993');
  assert.equal(value('-123456789 * 987654321'), '-121932631112635269');
  assert.equal(value('(123456789 * 987654321) mod 1000'), '269');
  assert.equal(value('9007199254740993 mod 10'), '3');
  assert.equal(value('7 mod -3'), '1');
  assert.equal(run('123456789 * 987654321').verification.status, 'VERIFIED');
  // Safe integer ≥ 13 digit tidak boleh ditampilkan terpotong 12 digit.
  assert.equal(run('12345678 * 87654321 + 1').result, 1082152022374639);
  assert.equal(require('../../lib').createZCalc({ headless: true }).execute('12345678 * 87654321 + 1').result.formatted, '1082152022374639');

  // BigInt/Decimal berdampingan dengan float (persen) tidak crash dan tetap eksak.
  assert.equal(value('10% dari 99999999999999999'), '9999999999999999.9');
  assert.equal(value('15 persen dari 1234567890123456789'), '185185183518518518.35');
  assert.equal(value('5 persen dari 9007199254740993'), '450359962737049.65');

  // Fungsi eksak untuk BigInt/Decimal.
  assert.equal(value('abs(-9007199254740993)'), '9007199254740993');
  assert.equal(value('max(9007199254740993, 9007199254740992)'), '9007199254740993');
  assert.equal(value('min 9007199254740993 9007199254740992'), '9007199254740992');
  assert.equal(value('sign(-9007199254740993)'), '-1');
  assert.equal(value('floor(12345678901234567890.7)'), '12345678901234567890');
  assert.equal(run('round(2.567,2)').result, 2.57); // kontrak Number untuk nilai kecil tetap

  // Perbandingan lintas tipe & verifier tidak lagi FAILED palsu.
  assert.equal(run('9007199254740993 > 9007199254740992').result, true);
  assert.equal(run('gcd(9007199254740993, 3)').verification.status, 'VERIFIED');
  assert.equal(run('selisih 9007199254740993 dan 9007199254740992').verification.status, 'VERIFIED');
  assert.equal(value('sum(9007199254740991, 9007199254740991)'), '18014398509481982');

  // Statistik pada data besar: eksak, bukan dipotong ke 10 digit.
  assert.equal(value('rata-rata 9007199254740993 9007199254740995'), '9007199254740994');
  assert.equal(value('mean 9007199254740993 9007199254740994'), '9007199254740993.5');
  assert.equal(run('rata-rata 9007199254740993 9007199254740995').verification.status, 'VERIFIED');
  assert.equal(value('varians 9007199254740993 9007199254740995'), '1');

  // Modul berbasis Number: beri peringatan & jangan klaim VERIFIED untuk angka di luar presisi.
  const legacy = run('konversi 9007199254740993 meter ke cm');
  assert.equal(legacy.verification.status, 'PRECISION_LIMITED');
  assert.ok(legacy.warnings.length > 0);
  assert.equal(run('konversi 5 km ke m').verification.status, 'VERIFIED');
};
