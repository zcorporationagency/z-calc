'use strict';

const { assert, near } = require('../util');
const { createZCalc } = require('../../lib');

module.exports = () => {
  const calc = createZCalc({ language: 'id' });
  const solve = (input) => {
    const run = calc.execute(input, { explain: false });
    assert.equal(run.success, true, `${input}: ${run.error || 'expected successful local solve'}`);
    assert.ok(run.result, `${input}: result object is present`);
    assert.equal(run.verification?.status, 'VERIFIED', `${input}: independent verification`);
    return run;
  };

  // Finance: discounts compound sequentially; a later percentage applies to
  // the already-updated price, and sequence words must not split the story.
  let run = solve('diskon 50% + 20% dari 200000');
  assert.equal(run.result.value, 80000);
  assert.equal(run.result.unit, 'rupiah');

  run = solve('500000 naik 10% lalu turun 10%');
  assert.equal(run.result.value, 495000);
  assert.match(run.steps.join(' '), /Harga tahap 2/);

  run = solve('harga sudah termasuk ppn 11% 111000, berapa harga sebelum pajak');
  assert.equal(run.result.value, 100000);

  run = solve('dp 30% dari 5 juta, sisa berapa');
  assert.equal(run.result.value, 3500000);

  // Arithmetic and number theory.
  run = solve('jumlahkan 5 dan 7 lalu kalikan 3');
  assert.equal(run.result.value, 36);

  run = solve('fpb 12, 18, 24');
  assert.equal(run.result.value, '6');
  run = solve('kpk 4, 6, dan 10');
  assert.equal(run.result.value, '60');

  // Word problems: shopping and distance/time.
  run = solve('andi membeli 3 buku harga 5000 per buku, berapa total bayar');
  assert.equal(run.result.value, 15000);
  assert.equal(run.result.unit, 'rupiah');

  run = solve('jarak 120 km waktu 90 menit, berapa kecepatan');
  assert.equal(run.result.value, 80);
  assert.equal(run.result.unit, 'km/jam');

  // Date, geometry, statistics, and conversion domains.
  run = solve('selisih hari 1 januari 2026 sampai 23 desember 2026');
  assert.equal(run.result.value, 356);
  assert.equal(run.result.unit, 'hari');

  run = solve('luas lingkaran jari-jari 7');
  near(run.result.value, Math.PI * 49, 1e-9);

  run = solve('rata-rata data 2 4 9');
  assert.equal(run.result.value, 5);

  run = solve('konversi 1 km ke meter');
  assert.equal(run.result.value, 1000);
  assert.equal(run.result.unit, 'm');

  // Physics and electronics use natural-language slot labels.
  run = solve('arus jika tegangan 12 V dan hambatan 4 ohm');
  assert.equal(run.result.value, 3);
  assert.equal(run.result.unit, 'A');

  run = solve('resistor 100 ohm dan 200 ohm paralel');
  near(run.result.value, 200 / 3, 1e-9);
  assert.equal(run.result.unit, 'Ω');

  run = solve('daya 12 V 2 A');
  assert.equal(run.result.value, 24);
  assert.equal(run.result.unit, 'W');

  run = solve('gaya massa 10 percepatan 2');
  assert.equal(run.result.value, 20);
  assert.equal(run.result.unit, 'N');

  run = solve('energi kinetik massa 2 kecepatan 3');
  assert.equal(run.result.value, 9);
  assert.equal(run.result.unit, 'J');

  // A two-coin all-heads event has probability (1/2)^2.
  run = solve('peluang 2 koin muncul angka semua');
  near(run.result.value, 0.25, 1e-12);
};
