'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { assert } = require('../util');

const cli = path.join(__dirname, '../../index.js');

function run(args, cwd, dataDir, input) {
  return spawnSync(process.execPath, [cli, '--no-anim', '--no-color', ...args], {
    cwd,
    input,
    encoding: 'utf8',
    timeout: 20000,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, ZCALC_DATA_DIR: dataDir },
  });
}

module.exports = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-batch-cli-'));
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(dataDir);
  try {
    // One numbered question is parsed and solved without retaining "1.".
    const single = path.join(root, 'single.txt');
    fs.writeFileSync(single, '1. Hitung 2 + 3.');
    const singleRun = run(['-f', single], root, dataDir);
    assert.equal(singleRun.status, 0, singleRun.stderr);
    assert.match(singleRun.stdout, /1\. Hitung 2 \+ 3\. => 5/);

    // A wrapped single question is combined before the solver sees it.
    const wrapped = path.join(root, 'wrapped.txt');
    fs.writeFileSync(wrapped, '1. Hitung luas persegi panjang dengan panjang 12 cm dan\n   lebar 5 cm.');
    const wrappedRun = run(['-f', wrapped], root, dataDir);
    assert.equal(wrappedRun.status, 0, wrappedRun.stderr);
    assert.match(wrappedRun.stdout, /1\. Hitung luas persegi panjang.*=> L = 60 cm²/);

    // The interactive/one-shot `solve -f` alias shares the bounded reader and
    // atomic report writer rather than using an unbounded synchronous read.
    const solveAlias = run([`solve -f ${single}`], root, dataDir);
    assert.equal(solveAlias.status, 0, solveAlias.stderr);
    assert.match(solveAlias.stdout, /Hitung 2 \+ 3\. => 5/);
    assert.match(fs.readFileSync(path.join(root, 'single.hasil.txt'), 'utf8'), /Jawaban: 5/);

    // Same path and relative-vs-absolute aliases are rejected before any write.
    const original = fs.readFileSync(single, 'utf8');
    const same = run(['-f', single, '-o', single], root, dataDir);
    assert.equal(same.status, 2, same.stderr);
    assert.match(same.stderr, /input dan output tidak aman/i);
    assert.equal(fs.readFileSync(single, 'utf8'), original);

    const relativeAbsolute = run(['-f', 'single.txt', '-o', single], root, dataDir);
    assert.equal(relativeAbsolute.status, 2, relativeAbsolute.stderr);
    assert.equal(fs.readFileSync(single, 'utf8'), original);

    // Symlink and hard-link aliases cannot be used as output paths.
    const symlink = path.join(root, 'single-link.txt');
    try {
      fs.symlinkSync(single, symlink);
      const symlinkRun = run(['-f', single, '-o', symlink], root, dataDir);
      assert.equal(symlinkRun.status, 2, symlinkRun.stderr);
      assert.equal(fs.readFileSync(single, 'utf8'), original);
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) throw error;
    }

    const hardlink = path.join(root, 'single-hardlink.txt');
    try {
      fs.linkSync(single, hardlink);
      const hardlinkRun = run(['-f', single, '-o', hardlink], root, dataDir);
      assert.equal(hardlinkRun.status, 2, hardlinkRun.stderr);
      assert.equal(fs.readFileSync(single, 'utf8'), original);
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP', 'EXDEV'].includes(error.code)) throw error;
    }

    // Valid output uses a temporary file + rename and leaves input untouched.
    const output = path.join(root, 'result.txt');
    const written = run(['-f', single, '-o', output], root, dataDir);
    assert.equal(written.status, 0, written.stderr);
    assert.match(fs.readFileSync(output, 'utf8'), /^# Hasil Z-CALC/);
    assert.equal(fs.readFileSync(single, 'utf8'), original);

    // Piped stdin accepts mixed results: JSON remains parseable and one failed
    // item does not prevent the next item from executing (exit code 1 = partial).
    const jsonBatch = run(['--format=json'], root, dataDir,
      '2+3\nnot a mathematical question\n4+5\n');
    assert.equal(jsonBatch.status, 1, jsonBatch.stderr);
    const jsonPayload = JSON.parse(jsonBatch.stdout);
    assert.deepEqual(jsonPayload.summary, { total: 3, succeeded: 2, failed: 1 });
    assert.equal(jsonPayload.results[0].status, 'success');
    assert.equal(jsonPayload.results[1].status, 'error');
    assert.equal(jsonPayload.results[2].result, '9');

    // Long factorial outputs are compact in TXT batch mode and expandable with --full.
    const compactFactorial = run([], root, dataDir, '100!\n');
    assert.equal(compactFactorial.status, 0, compactFactorial.stderr);
    assert.match(compactFactorial.stdout, /93326215443944…000000000000 \(158 digit\)/);
    const fullFactorial = run(['--full'], root, dataDir, '100!\n');
    assert.equal(fullFactorial.status, 0, fullFactorial.stderr);
    assert.match(fullFactorial.stdout, /93326215443944152681699238856266700490715968264381621468592963895217599993/);

    // CSV is a clean machine-readable stream and can also be saved atomically.
    const csvOutput = path.join(root, 'result.csv');
    const csvBatch = run(['-f', single, '--format', 'csv', '-o', csvOutput], root, dataDir);
    assert.equal(csvBatch.status, 0, csvBatch.stderr);
    assert.match(csvBatch.stdout, /^number,input,status,result,error_code,error_message,steps\r?\n/);
    assert.match(fs.readFileSync(csvOutput, 'utf8'), /^number,input,status,result/);

    // Inline format syntax is supported; unknown formats are usage errors.
    const inlineJson = run(['-f', single, '--format=json'], root, dataDir);
    assert.equal(inlineJson.status, 0, inlineJson.stderr);
    assert.equal(JSON.parse(inlineJson.stdout).summary.succeeded, 1);
    const invalidFormat = run(['-f', single, '--format', 'xml'], root, dataDir);
    assert.equal(invalidFormat.status, 2);
    assert.match(invalidFormat.stderr, /Format batch tidak valid/i);

    // Input byte and question-count limits reject the entire batch before solver work.
    const oversized = path.join(root, 'oversized.txt');
    fs.writeFileSync(oversized, 'x'.repeat(2 * 1024 * 1024 + 1));
    const oversizedRun = run(['-f', oversized], root, dataDir);
    assert.equal(oversizedRun.status, 2);
    assert.match(oversizedRun.stderr, /melebihi batas/i);
    const oversizedAlias = run([`solve -f ${oversized}`], root, dataDir);
    assert.equal(oversizedAlias.status, 2);
    const oversizedStdin = run([], root, dataDir, 'x'.repeat(2 * 1024 * 1024 + 1));
    assert.equal(oversizedStdin.status, 2);
    assert.match(oversizedStdin.stderr, /melebihi batas/i);

    const tooMany = path.join(root, 'too-many.txt');
    fs.writeFileSync(tooMany, Array.from({ length: 10001 }, () => '2+3').join('\n'));
    const tooManyRun = run(['-f', tooMany], root, dataDir);
    assert.equal(tooManyRun.status, 2);
    assert.match(tooManyRun.stderr, /melebihi batas 10000 soal/i);

    // A too-long item is reported individually and later work still runs.
    const longQuestion = path.join(root, 'long-question.txt');
    fs.writeFileSync(longQuestion, `${'x'.repeat(4097)}\n2+3`);
    const longRun = run(['-f', longQuestion], root, dataDir);
    assert.equal(longRun.status, 1);
    assert.match(longRun.stdout, /melebihi batas 4096/);
    assert.match(longRun.stdout, /2\+3 => 5/);

    // Output failure has a clear message and a usage/I/O exit code.
    const badOutput = run(['-f', single, '-o', path.join(root, 'missing', 'result.txt')], root, dataDir);
    assert.equal(badOutput.status, 2);
    assert.match(badOutput.stderr, /Gagal menyimpan laporan/i);
    assert.equal(fs.readFileSync(single, 'utf8'), original);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
};
