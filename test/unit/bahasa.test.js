'use strict';
const assert = require('assert');
const { createPipeline } = require('../../core/pipeline');
const { judge } = require('../../tools/bench');

const out = (run) => (run.final.resultLines ? run.final.resultLines.join(' | ') : String(run.final.result));

module.exports = () => {
  const p = createPipeline({});
  const cases = [
    ['1 dikali 6 ,7 di kurang 6', ['6', '1']],
    ['12 di tambah 5 terus dikali 3', '51'],
    ['tolong hitung dong 25 tambah 17', '42'],
    ['seperempat dari 80', '20'],
    ['satu setengah juta ditambah 250 ribu', '1750000'],
    ['kurangkan 5 dari 10', '5'],
    ['kalikan 4 dan 5', '20'],
    ['berapa persen 25 dari 200', '12.5'],
    ['Rp 1.000 + Rp 2.500', '3500'],
    ['1,234 + 0,1', '1.334'],
    ['round(2.567, 2)', '2.57'],
    ['3,5 x 2', '7'],
    ['Ani punya 5 apel, dikasih 3 lagi, lalu dimakan 2. berapa apel Ani sekarang?', '6'],
    ['kalau saya punya uang 50000 terus beli pulpen 3000 sisanya berapa', '47000'],
    ['suku ke-10 barisan 2, 5, 8', '29'],
  ];
  for (const [q, want] of cases) {
    const got = out(p.execute(q));
    const list = [].concat(want);
    if (list.length > 1) assert.ok(list.every((w, i) => got.split(' | ')[i].endsWith(`= ${w}`)), `${q} → ${got}`);
    else assert.ok(judge(want, got), `${q} → ${got}`);
  }
  assert.throws(() => p.execute('1.234 + 0,1'), /ambigu/i, 'a single dot-group in plain math must not be silently treated as thousands');
  assert.throws(() => p.execute('1.000 + 2.500'), /ambigu/i, 'two ambiguous dot-groups still require an explicit number format');
  p.execute('6 kali 7');
  assert.ok(judge('84', out(p.execute('dikali 2'))), 'lanjutan memakai hasil sebelumnya');
  // angka tambahan yang tidak terpakai tidak boleh diabaikan diam-diam
  assert.throws(() => p.execute('Jarak 100 km ditempuh dengan 50 km/jam, istirahat 1 jam. Berapa lama?'));
};
