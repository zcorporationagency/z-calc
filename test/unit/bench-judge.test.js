'use strict';
const { assert } = require('../util');
const { judge, evaluate, patternOf } = require('../../tools/bench');
const { ZError } = require('../../utils/guard');
/** Mesin penilai dataset: angka, teks, daftar, answer_any, dan expect:"error". */
module.exports = () => {
  assert.ok(judge('5', '5'));
  assert.ok(judge('30000', 'Rp 30,000'));                      // pemisah ribuan tampilan dibuang
  assert.equal(judge('30', 'Rp 30,000'), false);
  assert.ok(judge('Rabu', 'Rabu, 6 Januari 2027'));           // jawaban teks → "memuat"
  assert.equal(judge('Selasa', 'Rabu, 6 Januari 2027'), false);
  assert.ok(judge([-3, -3], 'x₁ = -3 | x₂ = -3'));            // array = semua nilai harus muncul
  assert.equal(judge([2, 3], 'x = 2'), false);
  assert.equal(patternOf('Hitung 12 + 7,5'), 'hitung # + #');

  const make = (fn) => ({ execute: fn });
  const ok = (v) => () => ({ final: { result: v } });
  assert.equal(evaluate(make(ok(9)), { question: 'q', answer: '9' }).ok, true);
  assert.equal(evaluate(make(ok(8)), { question: 'q', answer: '9' }).ok, false);
  assert.equal(evaluate(make(ok(8)), { question: 'q', answer_any: ['7', '8'] }).ok, true);
  const friendly = () => { throw new ZError('Pembagian dengan nol'); };
  assert.equal(evaluate(make(friendly), { question: 'q', expect: 'error' }).ok, true);
  assert.equal(evaluate(make(friendly), { question: 'q', expect: 'error', error_match: 'nol' }).ok, true);
  assert.equal(evaluate(make(friendly), { question: 'q', expect: 'error', error_match: 'akar' }).ok, false);
  assert.equal(evaluate(make(ok(1)), { question: 'q', expect: 'error' }).ok, false);          // seharusnya galat
  assert.equal(evaluate(make(() => { throw new TypeError('boom'); }), { question: 'q', expect: 'error' }).ok, false); // crash mentah

  const clarification = () => { throw new ZError('Gerak proyektil: Informasi yang belum diberikan: angle. Mohon lengkapi.'); };
  assert.equal(evaluate(make(clarification), {
    question: 'q', answer: 35.324, accept_error: ['gerak proyektil.*mohon lengkapi'],
  }).ok, true, 'a specific friendly clarification may be a safe alternative to a numeric answer');
  assert.equal(evaluate(make(clarification), {
    question: 'q', answer: 35.324, accept_error: ['statistik.*mohon lengkapi'],
  }).ok, false, 'unrelated errors must not be accepted as clarification');
  assert.equal(evaluate(make(() => { throw new TypeError('boom'); }), {
    question: 'q', answer: 35.324, accept_error: ['boom'],
  }).ok, false, 'raw crashes must never count as clarification');
};
