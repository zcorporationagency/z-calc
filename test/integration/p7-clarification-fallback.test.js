'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

module.exports = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-p7-cli-'));
  const env = { ...process.env, ZCALC_DATA_DIR: dir };
  const cli = path.join(__dirname, '../../index.js');
  const run = (args, expectedStatus = 0) => {
    const result = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', ...args], { encoding: 'utf8', env, timeout: 15000 });
    assert.equal(result.status, expectedStatus, `${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
    return result.stdout + result.stderr;
  };
  try {
    const initialStatus = run(['ai', 'status']);
    assert.match(initialStatus, /Status: nonaktif/);
    run(['ai', 'on']);
    assert.match(run(['ai', 'status']), /Status: aktif/);
    run(['ai', 'off']);
    assert.match(run(['ai', 'status']), /Status: nonaktif/);

    assert.match(run(['failures', 'status']), /NONAKTIF|nonaktif/);
    run(['failures', 'on']);
    run(['tolong', 'hitung', 'xyz', 'tanpa', 'konteks'], 1);
    const logFile = path.join(dir, 'language', 'failures.jsonl');
    assert.equal(fs.existsSync(logFile), true);
    assert.equal(fs.statSync(logFile).mode & 0o777, 0o600);
    assert.match(run(['failures', 'list']), /tolong hitung xyz tanpa konteks/);
    run(['failures', 'off']);
    run(['tolong', 'hitung', 'abc', 'tanpa', 'konteks'], 1);
    assert.equal(fs.readFileSync(logFile, 'utf8').trim().split(/\r?\n/).length, 1, 'logging disabled should not append new inputs');
    run(['failures', 'clear']);
    assert.equal(fs.existsSync(logFile), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
