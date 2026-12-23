'use strict';
const { assert } = require('../util');
const { audit, expectedClarification, FATAL_STATUSES, exitCodeForCounts } = require('../../tools/audit');
const { createPipeline } = require('../../core/pipeline');
const verifier = require('../../core/engines/independent_verifier');
const { ZError } = require('../../utils/guard');
module.exports = () => {
  // Unit tests cover bounded audit execution; the complete corpus is run by
  // `npm run audit` as a dedicated quality gate so it does not block all unit tests.
  const r = audit({ from: 0, to: 32 });
  assert.equal(r.n, 32, 'bounded audit must process the exact requested range');
  assert.equal(r.from, 0);
  assert.equal(r.to, 32);
  for (const bad of ['FAILED', 'INCOMPLETE', 'APPROXIMATE', 'TANPA-VERIFIKASI', 'UNEXPECTED-ERROR', 'EXPECTED-ERROR-MISSED']) assert.equal(r.counts[bad] || 0, 0, `${bad}: ${JSON.stringify(r.examples[bad])}`);
  assert.ok(FATAL_STATUSES.includes('TANPA-VERIFIKASI'));
  for (const status of ['FAILED', 'INCOMPLETE', 'APPROXIMATE', 'TANPA-VERIFIKASI', 'UNEXPECTED-ERROR', 'EXPECTED-ERROR-MISSED']) {
    assert.equal(exitCodeForCounts({ [status]: 1 }), 1, `${status} must fail the audit gate`);
  }
  assert.equal(exitCodeForCounts({ PARTIAL: 3, VERIFIED: 10 }), 0, 'PARTIAL remains visible but is not globally fatal');
  assert.equal(exitCodeForCounts({}), 0);
  assert.ok((r.counts['EXPECTED-ERROR'] || 0) > 0, 'kasus error yang memang diharapkan harus dicatat terpisah');
  const clarification = new ZError('Gerak proyektil: Mohon lengkapi nilai yang belum diberikan.');
  assert.equal(expectedClarification({ acceptError: ['gerak\\s+proyektil.*mohon\\s+lengkapi'] }, clarification), true);
  assert.equal(expectedClarification({ acceptError: ['statistik.*mohon\\s+lengkapi'] }, clarification), false);
  assert.equal(require('../../tools/audit').expectedError({ expect: 'error', errorMatch: 'dimensi angle.*membutuhkan speed' }, new ZError('dimensi angle, sedangkan slot ini membutuhkan speed')), true);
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
  assert.equal(verifier.verify({ kind: 'numeric', input: 'Hitung ini. Lalu itu', answer: 1, context: { variables: {}, ans: 0 } }).status, 'UNVERIFIED');
};
