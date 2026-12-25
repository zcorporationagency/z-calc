'use strict';
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const cli = path.join(__dirname, '..', '..', 'cli.js');
const run = (q) => spawnSync(process.execPath, [cli], { input: `${q}\n`, encoding: 'utf8' }).stdout;
module.exports = () => {
for (const [q, want] of [['x + 1 = x + 2', 'tidak ada solusi'], ['2x = 2x', 'tak hingga solusi'], ['x + y = 2, x + y = 3', 'tidak ada solusi'], ['x + y = 2, 2x + 2y = 4', 'tak hingga solusi']]) {
  assert.ok(run(q).includes(want), `${q} harus menampilkan "${want}"`);
}
  assert.ok(run('x = x').includes('tak hingga solusi'));
  assert.ok(run('apa kabar').includes('belum paham'));
};
