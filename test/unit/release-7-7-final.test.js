'use strict';
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline({ language: 'id' });
  for (const input of ['svd [[0,0],[0,0]]', 'svd [[1,1],[1,1]]', 'svd [[1,0],[0,0]]']) {
    assert.ok(p.execute(input).final.resultLines.some((line) => line.includes('∞ (rank-deficient)')), input);
  }
  assert.ok(p.execute('sertifikat 1/3').final.resultLines.includes('Eksak: 1/3'));
  assert.throws(() => p.execute('ukur sin(30±1)'), /Fungsi "sin" belum didukung/);
  assert.ok(p.execute('ukur (0±0.1)^0'));

  const run = (args, input) => spawnSync(process.execPath, [path.join(__dirname, '../../cli.js'), ...args], { input, encoding: 'utf8' }).stdout;
  assert.ok(run(['--no-color'], 'lang:en\n2+2\n').includes('Language: English.'));
  assert.ok(run(['--lang=en', 'svd [[3,0],[4,5]]', '--no-color', '--no-anim'], '').includes('Singular values'));
};
