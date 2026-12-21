'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Readable } = require('node:stream');
const { assert } = require('../util');
const { assertDistinctPaths, writeReportAtomic, readBatchInput, BatchInputError } = require('../../core/batch');

module.exports = async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-batch-io-'));
  try {
    const input = path.join(root, 'input.txt');
    fs.writeFileSync(input, '1. Hitung 2 + 3.\n', 'utf8');

    // Bounded file and stdin reads accept content at the limit and reject overflow.
    assert.equal(await readBatchInput(input, { maxBytes: 64 }), '1. Hitung 2 + 3.\n');
    await assert.rejects(readBatchInput(input, { maxBytes: 4 }),
      (error) => error instanceof BatchInputError && error.code === 'BATCH_INPUT_TOO_LARGE');
    assert.equal(await readBatchInput(null, { maxBytes: 6, stdin: Readable.from([Buffer.from('abc'), Buffer.from('123')]) }), 'abc123');
    await assert.rejects(readBatchInput(null, { maxBytes: 5, stdin: Readable.from([Buffer.from('abc'), Buffer.from('123')]) }),
      (error) => error instanceof BatchInputError && error.code === 'BATCH_INPUT_TOO_LARGE');

    // Absolute, relative, and normalized path forms must identify the same file.
    assert.throws(() => assertDistinctPaths(input, input), /sama dengan file input/i);
    assert.throws(() => assertDistinctPaths(input, path.relative(process.cwd(), input)), /sama dengan file input/i);
    assert.equal(assertDistinctPaths(input, path.join(root, 'report.txt')), true);

    // A symlink to the input and a hard link to it are also aliases.
    const symlink = path.join(root, 'input-link.txt');
    try {
      fs.symlinkSync(input, symlink);
      assert.throws(() => assertDistinctPaths(input, symlink), /sama dengan file input/i);
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) throw error;
    }

    const hardlink = path.join(root, 'input-hardlink.txt');
    try {
      fs.linkSync(input, hardlink);
      assert.throws(() => assertDistinctPaths(input, hardlink), /hard link/i);
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP', 'EXDEV'].includes(error.code)) throw error;
    }

    const report = path.join(root, 'report.txt');
    fs.writeFileSync(report, 'old report');
    writeReportAtomic(report, '# Hasil Z-CALC\n1. Hitung 2 + 3.\n   Jawaban: 5\n');
    assert.match(fs.readFileSync(report, 'utf8'), /^# Hasil Z-CALC/);

    // A failure while writing the temporary file must preserve the old report.
    const previousReport = fs.readFileSync(report, 'utf8');
    const originalWriteFileSync = fs.writeFileSync;
    fs.writeFileSync = (...args) => {
      if (typeof args[0] === 'number') throw new Error('simulated temporary write failure');
      return originalWriteFileSync(...args);
    };
    try {
      assert.throws(() => writeReportAtomic(report, 'replacement'), /simulated temporary write failure/);
    } finally {
      fs.writeFileSync = originalWriteFileSync;
    }
    assert.equal(fs.readFileSync(report, 'utf8'), previousReport);

    // A missing destination directory must also leave unrelated files intact.
    const preserved = path.join(root, 'preserved.txt');
    fs.writeFileSync(preserved, 'must remain');
    assert.throws(() => writeReportAtomic(path.join(root, 'missing', 'report.txt'), 'replacement'));
    assert.equal(fs.readFileSync(preserved, 'utf8'), 'must remain');

    // A dangling symlink is rejected rather than silently replaced.
    const dangling = path.join(root, 'dangling.txt');
    try {
      fs.symlinkSync(path.join(root, 'not-created.txt'), dangling);
      assert.throws(() => writeReportAtomic(dangling, 'unsafe'));
      assert.equal(fs.lstatSync(dangling).isSymbolicLink(), true);
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) throw error;
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
};
