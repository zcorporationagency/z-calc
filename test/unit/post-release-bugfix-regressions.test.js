'use strict';

const assert = require('node:assert/strict');
const { createZCalc } = require('../..');

module.exports = () => {
  const run = (input, options = {}) => createZCalc({ language: 'id', ...options }).execute(input, { explain: false });
  const text = (input) => run(input).result.formatted;
  const close = (input, expected, tolerance = 1e-6) => {
    const value = Number(run(input).result.approximation ?? run(input).result.value);
    assert.ok(Math.abs(value - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${input} -> ${value}, diharapkan ${expected}`);
  };

  // Deret/barisan bentuk ringkas tidak boleh dibaca sebagai data statistik.
  assert.equal(text('deret aritmetika a=2 b=3 n=10 jumlah'), 'S10 = 155');
  assert.equal(text('barisan aritmetika a=2 b=3 n=10'), 'U10 = 29');
  assert.equal(text('deret geometri a=2 r=3 n=5'), 'S5 = 242');
  assert.equal(text('barisan geometri a=2 r=3 n=5'), 'U5 = 162');
  assert.throws(() => run('deret aritmetika 2 5 8 jumlah'), /tidak dikenali/i);

  // Luas selimut berbeda dari luas permukaan total.
  close('luas selimut kerucut jari-jari 3 garis pelukis 5', Math.PI * 3 * 5);
  close('luas selimut kerucut jari-jari 3 tinggi 4', Math.PI * 3 * 5);
  close('luas selimut tabung jari-jari 3 tinggi 10', 2 * Math.PI * 3 * 10);
  close('luas permukaan tabung jari-jari 3 tinggi 10', 2 * Math.PI * 3 * 13);
  assert.throws(() => run('luas selimut bola jari-jari 3'), /tidak punya rumus selimut/i);

  // Argumen berlebih/kurang tidak boleh diabaikan diam-diam.
  assert.equal(text('log(8,2)'), '3'); // 7.5.0: log(x, basis)
  assert.throws(() => run('log(8,2,2)'), /argumen/i);
  assert.throws(() => run('sqrt(4,9)'), /menerima 1 argumen/i);
  assert.throws(() => run('root(27)'), /menerima 2 argumen/i);
  assert.equal(text('logb(2,8)'), '3');
  assert.equal(text('root(3,27)'), '3');
  assert.equal(text('max(3,7,2)'), '7');
  assert.equal(text('round(3.14159,2)'), '3.14');

  // Koma di dalam kurung pemanggilan fungsi = pemisah argumen.
  assert.equal(text('fpb(48,36)'), '12');
  assert.equal(text('kpk(4,6)'), '12');
  assert.equal(text('permutasi(5,2)'), '20');
  assert.equal(text('kombinasi(5,2)'), '10');

  // Modulo setelah hasil BigInt pada sesi yang sama.
  const calc = createZCalc({ language: 'id' });
  calc.execute('2^100');
  assert.equal(calc.execute('mod 7').result.formatted, String(2n ** 100n % 7n));
  assert.equal(text('2^100 % 1000'), '376');
  assert.throws(() => run('25 mod 0'), /nol/i);

  // Persamaan rasional.
  assert.equal(text('4/x = 2'), 'x = 2');
  assert.equal(text('1/x = 5'), 'x = 0.2');
  assert.equal(text('6/x + 1 = 4'), 'x = 2');
};
