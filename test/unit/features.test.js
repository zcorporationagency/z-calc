'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const exact = require('../../core/exact');
const fnTools = require('../../core/functions');
const examples = require('../../core/examples');
const batch = require('../../core/batch');
const tanggal = require('../../modules/tanggal');
const keuangan = require('../../modules/keuangan');
const parser = require('../../core/expr-parser');

module.exports = () => {
  const p = createPipeline({});
  // pecahan & akar eksak
  assert.deepEqual(p.execute('1/3 + 1/6').final.resultLines, ['0.5', '= 1/2']);
  assert.equal(p.execute('4/2').final.resultLines, undefined);            // bilangan bulat: tanpa tambahan
  assert.equal(p.execute('0.5/2').final.resultLines, undefined);          // ada desimal: tetap desimal
  assert.deepEqual(p.execute('√8').final.resultLines.slice(1), ['= 2√2']);
  assert.equal(exact.radical(72).text, '6√2');
  assert.equal(exact.radical(16), null);

  // fungsi buatan
  p.execute('f(x) = x^2 + 1'); p.execute('g(x,y) = x*y');
  assert.equal(p.execute('f(3)').final.result, 10);
  assert.equal(p.execute('f(f(2))').final.result, 26);
  assert.equal(p.execute('2*f(2)+g(2,5)').final.result, 20);
  assert.throws(() => p.execute('f(1,2)'), /butuh 1 argumen/);
  assert.equal(p.execute('sin(30) = 0.5').final.result, true);             // nama cadangan = persamaan, bukan definisi
  p.execute('r(x) = r(x) + 1');
  assert.throws(() => p.execute('r(1)'), /terlalu dalam/);
  assert.equal(fnTools.parseDefinition('f(3) = 9', new Set()), null);
  assert.equal(fnTools.expandText('turunan f(x)', { f: { params: ['x'], body: 'x^2+1' } }), 'turunan (x^2+1)');
  assert.equal(p.execute('turunan f(x)').final.result.replace(/\s/g, ''), "f′(x)=2x");

  // tanggal (tetap, tidak bergantung jam perangkat)
  assert.deepEqual(tanggal.solve('hari apa 17 agustus 1945').resultLines, ['Jumat']);
  assert.equal(tanggal.solve('selisih 2026-12-07 2027-01-01').result, 25);
  assert.deepEqual(tanggal.solve('31/01/2026 + 1 bulan').resultLines, ['Sabtu, 28 Februari 2026']);
  assert.deepEqual(tanggal.solve('hari apa 29 februari 2024').resultLines, ['Kamis']);
  assert.throws(() => tanggal.solve('hari apa 29 februari 2025'), /tidak ada di kalender/);
  assert.equal(p.execute('2026-12-07 + 30 hari').final.resultLines[0], 'Rabu, 6 Januari 2027'); // bukan 2026-12-07 sebagai pengurangan

  // keuangan
  assert.ok(Math.abs(keuangan.solve('cicilan 100.000.000 bunga 12% 5 tahun').result - 2224444.77) < 0.01);
  assert.equal(keuangan.solve('diskon 20% 250000').result, 200000);
  assert.equal(keuangan.solve('bunga majemuk 1000000 5% 3 tahun').result, 1157625);
  assert.equal(p.execute('cicilan 50.000.000 bunga 0% 2 tahun').final.result, 2083333.33);

  // tabel
  assert.equal(p.execute('tabel x^2 dari 1 sampai 5').final.resultLines.length, 5);
  assert.throws(() => p.execute('tabel x 1 100000'), /Terlalu banyak baris/);

  // saran & batch
  assert.equal(examples.suggest('hitung cicilan kredit motor bunga'), 'cicilan 100.000.000 bunga 12% 5 tahun');
  assert.equal(examples.suggest('zzzz qqqq'), null);
  const r = batch.runBatch('# komentar\n2+3\n\nsin 30\nxx yy zz', p);
  assert.deepEqual(r.lines.slice(0, 2), ['2+3 => 5', 'sin 30 => 0.5']);
  assert.equal(r.failed, 1);
  // format bernomor dengan kalimat yang dipotong ke beberapa baris
  const items = batch.parseItems('1.  Hitung 2 + 3.\n2.  Sebuah persegi memiliki panjang sisi 9 cm. Berapa\n    kelilingnya?\n');
  assert.deepEqual(items, [{ no: '1', text: 'Hitung 2 + 3.' }, { no: '2', text: 'Sebuah persegi memiliki panjang sisi 9 cm. Berapa kelilingnya?' }]);
  assert.deepEqual(batch.runBatch('1. Hitung 2 + 3.\n2. Sebuah persegi memiliki panjang sisi 9 cm. Berapa\n   kelilingnya?', p).lines.map((l) => l.split(' => ')[1]), ['5', '36 cm']);
  // format angka Indonesia hanya di lapisan tampil
  const loc = require('../../utils/locale');
  assert.equal(loc.localize('24,000 rupiah', 'id'), '24.000 rupiah');
  assert.equal(loc.localize('x = 2.5 | ≈ 2.22', 'id'), 'x = 2,5 | ≈ 2,22');
  assert.equal(loc.localize('1,234.5', 'id'), '1.234,5');
  assert.equal(loc.localize('[1.5, 2.5]', 'id'), '[1.5, 2.5]');          // daftar/matriks tidak disentuh
  assert.equal(loc.localize('24,000', 'en'), '24,000');
  assert.equal(loc.localize('0,625 = 5/8', 'id'), '0,625 = 5/8');        // desimal yang sudah bergaya Indonesia tidak diubah
  assert.equal(loc.localize('round(2.567, 2)', 'id'), 'round(2.567, 2)'); // separator fungsi tidak bentrok dengan desimal
  const rb = batch.runBatch('1. Barang berharga 160.000 rupiah diskon 15%. Berapa potongannya?', p, { steps: true, localize: true });
  assert.ok(/=> 24\.000 rupiah/.test(rb.lines[0]) && /Rumus:/.test(rb.lines[1]));
  assert.ok(/Jawaban: 24\.000 rupiah/.test(batch.formatReport(rb.entries)));
  assert.equal(p.execute('Barang berharga 160.000 rupiah diskon 15%. Berapa potongannya?').final.result, 24000); // data tetap angka mesin
  assert.equal(require('../../core/prepare').prepare('beli seharga Rp1.500.000,50'), 'beli seharga 1500000.50 rupiah');
  assert.equal(p.execute('Sebuah tas berharga Rp160.000 mendapat diskon 15%. Berapa besar potongannya?').final.result, 24000);
  assert.ok(Math.abs(p.execute('Hitung hasil dari 5/6 ÷ 2/3.').final.result - 1.25) < 1e-12);                  // ÷ antar pecahan
  assert.ok(parser.parse('f(2)', { functions: new Set(['f']) }));
};
