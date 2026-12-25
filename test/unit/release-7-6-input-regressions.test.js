'use strict';
const { assert } = require('../util');
const { createZCalc } = require('../../lib');

module.exports = () => {
  const z = createZCalc();
  let id = 0;
  const run = (input) => z.execute(input, { sessionId: `r${id++}`, explain: false }).result.formatted;
  const refuses = (input, pattern) => assert.throws(() => run(input), pattern, input);

  // Angka berdempetan tidak boleh diam-diam dikalikan.
  assert.equal(run('1,000,000 + 1'), '1000001');
  assert.equal(run('5!!'), '15');
  assert.equal(run('(3!)!'), '720');
  assert.equal(run('minus 5 tambah 2'), '-3');
  assert.match(run('luas lingkaran r=1,5'), /7\.0685/);
  assert.match(run('konversi 1,5 km ke m'), /1500/);
  refuses('rata-rata 2,5', /ambigu/i);
  assert.equal(run('rata-rata 2, 5'), '3.5');
  for (const input of ['2 3', '1.2.3', '1 000 000 + 1']) refuses(input, /angka berurutan|ambigu|token tak terduga/i);
  assert.equal(run('2(3+4)'), '14');
  assert.equal(run('1.000.000 + 1'), '1000001');
  // Desimal koma pada statistik.
  assert.equal(run('median 1,5 2,5 3,5'), '2.5');
  assert.equal(run('rata-rata 1, 2, 3'), '2');
  // Soal cerita tidak boleh dijumlah mentah.
  refuses('beli 3 buku Rp5000 dan 2 pena Rp2000, total?', /belum paham/i);
  refuses('harga 2 baju Rp50.000, total harga 5 baju?', /belum paham/i);
  assert.equal(run('total belanja: beras 50000, gula 20000'), '70000');
  // Lemparan berulang bukan k/n.
  refuses('peluang 3 kepala dari 5 lemparan koin', /lemparan/i);
  assert.equal(run('P(5,2)'), '20');
  // Nama properti bawaan objek bukan kata bilangan.
  refuses('constructor', /belum didefinisikan/i);
  z.close();
};
