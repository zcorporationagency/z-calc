'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const leap = p.execute('2024-01-31 + 1 bulan').final;
  assert.match(leap.resultLines[0], /29 Februari 2024/);
  const leapYear = p.execute('2024-02-29 + 1 tahun').final;
  assert.match(leapYear.resultLines[0], /28 Februari 2025/);
  assert.throws(() => p.execute('2024-01-01 + 1000000000 hari'), /di luar rentang kalender/i);
  assert.throws(() => p.execute('2024-01-01 + 9007199254740992 hari'), /integer aman/i);
  assert.throws(() => p.execute('2024-02-30 + 1 hari'), /Tanggal tidak ada/i);
};
