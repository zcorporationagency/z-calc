'use strict';
const fs = require('fs');
const path = require('path');
const { assert } = require('../util');
const { bench } = require('../../tools/bench');
/**
 * Sampel dataset: tiap POLA kalimat diuji 2 soal (bukan tiap soal ke-N), jadi semua bentuk kalimat tercakup dengan cepat.
 * Soal "known_fail" (celah yang sudah dicatat) dilaporkan terpisah dan tidak menggagalkan tes; jalankan `npm run bench` untuk seluruhnya.
 */
module.exports = () => {
  const r = bench({ perPattern: 2 });
  const tested = r.total.n - r.total.xfail, good = r.total.ok + r.total.xpass;
  assert.ok(r.total.n > 1500, `sampel terlalu kecil: ${r.total.n}`);
  assert.ok(r.patterns > 1000, `pola kalimat terlalu sedikit: ${r.patterns}`);
  assert.ok(good / tested >= 0.99, `akurasi dataset ${(100 * good / tested).toFixed(1)}% < 99%; contoh gagal: ${JSON.stringify(r.fails.slice(0, 3))}`);
  const dir = path.join(__dirname, '..', '..', 'bench', 'dataset');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    assert.ok(r.groups[f.replace(/\.json$/, '')], `file dataset ${f} tidak ikut teruji`);
  }
};
