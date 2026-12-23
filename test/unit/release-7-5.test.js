'use strict';
const assert = require('node:assert/strict');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const run = (q) => createPipeline({ language: 'id' }).execute(q).final;
  const text = (q) => { const f = run(q); return f.resultLines ? f.resultLines.join(' | ') : String(f.result); };
  const value = (q, expected) => assert.equal(Number(run(q).result), expected, q);

  value('umur ayah 3 kali umur anak. jumlah umur mereka 48. berapa umur anak?', 12);
  value('umur ayah 3 kali umur anak. jumlah umur mereka 48. berapa umur ayah?', 36);
  value('jumlah dua bilangan 20 dan selisihnya 4. berapa bilangan terbesar?', 12);
  value('jumlah 3 buku 15000. berapa harga 1 buku?', 5000);
  assert.throws(() => run('jumlah kelereng andi 5, berapa 3?'), /belum paham/i);
  value('200+10%+10%', 242);
  assert.throws(() => run('integral -1 sampai 1 1/x'), /divergen/i);
  assert.throws(() => run('integral -1 1 1/x^2'), /divergen/i);
  assert.equal(run('rank [[1,2,3],[4,5,6],[7,8,9]]').verification.status, 'VERIFIED');
  assert.equal(text('eigen [[2,1],[1,2]]'), 'λ1 = 3 | λ2 = 1');
  assert.equal(text('eigen [[4,1],[2,3]]'), 'λ1 = 5 | λ2 = 2');
  assert.match(text('gabungan {1,2} dan {2,3}'), /1, 2, 3/);
  value('what is 12 times 12', 144);
  value('half of 90', 45);
  value('square root of 81', 9);
  value('biseksi x^2-4 dari 0 sampai 5', 2);
  assert.equal(text('x^2>4'), 'x < -2 atau x > 2');
  assert.equal(text('x^2<=4'), '-2 ≤ x ≤ 2');
  assert.equal(text('|x-2|=5'), 'x = -3 | x = 7');
  assert.match(text('x^4-1=0'), /x = i \| x = −i/);
  assert.equal(text('jabarkan (x+1)^3'), 'x^3 + 3x^2 + 3x + 1');
  assert.equal(text('simplify (x^2-1)/(x-1)'), 'x + 1, dengan x ≠ 1');
  value('sin^2(30)', 0.25);
  value('log(8,2)', 3);
  value('akar pangkat 3 dari -27', -3);
  value('bunga tunggal 1000000 5% 3 bulan', 12500);
  value('harga 100000 diskon 20% 10%', 72000);
  value('1 m^2 ke cm^2', 10000);
  assert.equal(text('1010 biner ke desimal'), '10');
};
