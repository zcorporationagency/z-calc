'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

module.exports = () => {
  const root = path.resolve(__dirname, '../..');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-p2-pipe-'));
  const env = { ...process.env, ZCALC_DATA_DIR: path.join(temp, 'data') };
  const run = (input) => spawnSync(process.execPath, [path.join(root, 'index.js'), '--no-color'], {
    cwd: root, input, encoding: 'utf8', timeout: 20000, env,
  });
  try {
    const rad = run('mode rad\nsin(pi/2)\nmode deg\nsin(90)\n');
    assert.equal(rad.status, 0, rad.stderr);
    assert.match(rad.stdout, /Mode sudut: radian \(rad\)/);
    assert.match(rad.stdout, /sin\(pi\/2\) => 1(?:\.0+)?/);
    assert.match(rad.stdout, /Mode sudut: derajat \(deg\)/);
    assert.match(rad.stdout, /sin\(90\) => 1(?:\.0+)?/);
    assert.doesNotMatch(rad.stdout, /GALAT: Data angka tidak ditemukan/);

    const helpAndExit = run('help\nkeluar\n2+2\n');
    assert.equal(helpAndExit.status, 0, helpAndExit.stderr);
    assert.match(helpAndExit.stdout, /PANDUAN|BANTUAN|PERINTAH CEPAT/i);
    assert.doesNotMatch(helpAndExit.stdout, /Variabel "help" belum didefinisikan/);
    assert.doesNotMatch(helpAndExit.stdout, /2\+2 =>/);
    assert.doesNotMatch(helpAndExit.stdout, /Variabel "keluar" belum didefinisikan/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};
