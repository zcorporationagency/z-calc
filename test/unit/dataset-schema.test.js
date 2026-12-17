'use strict';
const { assert } = require('../util');
const { validate, loadRecords } = require('../../tools/bench');
/** Skema dataset konsisten + kelompok soal baru tidak hilang. */
module.exports = () => {
  const problems = validate();
  assert.equal(problems.length, 0, problems.slice(0, 5).join('\n'));
  const { records, duplicates } = loadRecords();
  assert.equal(duplicates, 0, `${duplicates} soal duplikat antar file`);
  assert.ok(records.length >= 16071, `jumlah soal turun: ${records.length}`);
  const count = {}; for (const r of records) count[r._group] = (count[r._group] || 0) + 1;
  const MIN = { english_natural_language: 100, variasi_kalimat: 200, kasus_error: 50, trigonometri: 100, keuangan_persen: 100, tanggal: 50, soal_cerita_variasi: 70, regresi: 40, silang_jalur: 60 };
  for (const [g, n] of Object.entries(MIN)) assert.ok((count[g] || 0) >= n, `kelompok ${g}: ${count[g] || 0} < ${n}`);
  for (const r of records.filter((x) => x.known_fail)) assert.ok(r.note && r.note.length > 10, `known_fail tanpa catatan: ${r.question}`);
};
