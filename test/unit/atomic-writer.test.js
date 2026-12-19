'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { writeFile } = require('../../storage/atomic_writer');

module.exports = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-atomic-'));
  try {
    const existing = path.join(dir, 'existing.txt');
    fs.writeFileSync(existing, 'original');
    assert.throws(() => writeFile(existing, 'replacement', { overwrite: false }), /File sudah ada/i);
    assert.equal(fs.readFileSync(existing, 'utf8'), 'original');

    // existsSync() follows links and incorrectly reports a dangling symlink as
    // absent. Exclusive creation must still reject it without hard links.
    const dangling = path.join(dir, 'dangling.txt');
    fs.symlinkSync(path.join(dir, 'missing-target.txt'), dangling);
    assert.throws(() => writeFile(dangling, 'must not replace link', { overwrite: false }), (error) => error && error.code === 'EEXIST');
    assert.equal(fs.lstatSync(dangling).isSymbolicLink(), true);
    assert.equal(fs.existsSync(path.join(dir, 'missing-target.txt')), false);

    // Simulate the Termux/Android environment where hard links are denied.
    // The exclusive-create path must not call linkSync at all.
    const originalLinkSync = fs.linkSync;
    let linkCalls = 0;
    fs.linkSync = () => {
      linkCalls++;
      const error = new Error('hard links are not permitted');
      error.code = 'EACCES';
      throw error;
    };
    try {
      const created = path.join(dir, 'new.txt');
      writeFile(created, 'new content', { overwrite: false });
      assert.equal(fs.readFileSync(created, 'utf8'), 'new content');
      assert.equal(linkCalls, 0);
      assert.throws(() => writeFile(created, 'replacement', { overwrite: false }), /File sudah ada/i);
      assert.equal(fs.readFileSync(created, 'utf8'), 'new content');
    } finally {
      fs.linkSync = originalLinkSync;
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};