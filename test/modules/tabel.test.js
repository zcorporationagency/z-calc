'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const partial = p.execute('tabel 1/x dari -1 sampai 1 langkah 1').final;
  assert.equal(partial.result, 1);
  assert.match(partial.notes.join(' '), /tidak terdefinisi pada 1 titik: 0/);
  const invalidLast = p.execute('tabel sqrt(x) dari 1 sampai -1 langkah -1').final;
  assert.equal(invalidLast.result, null);
  assert.match(invalidLast.resultLines.at(-1), /—/);
  assert.match(invalidLast.notes.join(' '), /tidak terdefinisi/);
  const endpoint = p.execute('tabel x^2 dari 0 sampai 1 langkah 0.3').final;
  assert.match(endpoint.notes.join(' '), /tidak mencapai batas akhir 1/);
  assert.throws(() => p.execute('tabel x^2 dari 0 sampai 1 langkah 0'), /nol/i);
};
