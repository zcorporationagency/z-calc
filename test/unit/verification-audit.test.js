'use strict';
const { assert } = require('../util');
const { audit } = require('../../tools/audit');
const { createPipeline } = require('../../core/pipeline');
const verifier = require('../../core/answer_verifier');
module.exports = () => {
  // audit penuh diperlukan karena beberapa golden test membentuk state melalui definisi fungsi sebelumnya
  const r = audit({ sample: 1 });
  for (const bad of ['FAILED', 'INCOMPLETE', 'APPROXIMATE', 'UNEXPECTED-ERROR', 'EXPECTED-ERROR-MISSED']) assert.equal(r.counts[bad] || 0, 0, `${bad}: ${JSON.stringify(r.examples[bad])}`);
  assert.ok((r.counts['EXPECTED-ERROR'] || 0) > 0, 'kasus error yang memang diharapkan harus dicatat terpisah');
  const p = createPipeline({});
  // kalimat soal yang memuat "=" (π = 22/7) bukan persamaan untuk diverifikasi
  const circle = p.execute('Sebuah lingkaran memiliki jari-jari 7 cm. Hitung kelilingnya dengan π = 22/7.');
  assert.equal(circle.final.result, 44);
  assert.notEqual(circle.final.verification && circle.final.verification.status, 'FAILED');
  // rantai "… lalu …" memakai verifikasi tahap terakhir, bukan teks kalimat utuh
  assert.equal(p.execute('Hitung 99 ditambah 64 dikali 71 lalu dikurangi 5 sesuai urutan operasi.').final.verification.status, 'VERIFIED');
  // turunan bernilai besar tidak boleh jadi "perkiraan" karena toleransi mutlak
  assert.equal(p.execute('turunan 29x^8 + 6x + 14').final.verification.status, 'VERIFIED');
  // pemeriksa tetap menolak jawaban yang salah
  assert.equal(verifier.verify({ kind: 'numeric', input: '2+2', answer: 5, context: { variables: {}, ans: 0 } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'derivative', input: 'x^3', answer: '2x^2', context: { variable: 'x' } }).status, 'FAILED');
  // galat milik pemeriksa (teks tidak bisa diparse) = tidak dapat diverifikasi, bukan FAILED
  assert.equal(verifier.verify({ kind: 'numeric', input: 'Hitung ini. Lalu itu', answer: 1, context: { variables: {}, ans: 0 } }).status, 'INCOMPLETE');
};
