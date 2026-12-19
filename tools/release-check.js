#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');
const lock = require('../package-lock.json');
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };

check(/^\d+\.\d+\.\d+$/.test(pkg.version), 'Versi rilis harus stable semver tanpa suffix alpha/beta/rc.');
check(lock.version === pkg.version, `package-lock version ${lock.version} tidak sama dengan package.json ${pkg.version}.`);
check(lock.packages && lock.packages[''] && lock.packages[''].version === pkg.version, 'Root package version di package-lock tidak sinkron.');
check(lock.packages && lock.packages[''] && lock.packages[''].license === pkg.license, 'Root package license di package-lock tidak sinkron.');
const nodeRange = String(pkg.engines && pkg.engines.node || '').trim();
const nodeMin = /^>=\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(nodeRange);
check(Boolean(nodeMin && Number(nodeMin[1]) >= 22), 'Minimum runtime package harus berupa range >=22 atau lebih tinggi.');
check(fs.existsSync(path.join(root, 'LICENSE')), 'LICENSE tidak ditemukan.');
check(pkg.license === 'Apache-2.0', `package.json license harus Apache-2.0 sesuai LICENSE (ditemukan ${pkg.license}).`);
check(lock.packages && lock.packages[''] && lock.packages[''].license === pkg.license, 'License pada package-lock tidak sama dengan package.json.');
check(fs.existsSync(path.join(root, 'README.md')) && fs.readFileSync(path.join(root, 'README.md'), 'utf8').includes(pkg.version), 'README harus menyebut versi stable yang sedang dirilis.');
check(fs.existsSync(path.join(root, 'CHANGELOG.md')) && fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes(`## ${pkg.version} — Stable`), 'CHANGELOG belum memiliki bagian stable untuk versi ini.');
check(fs.existsSync(path.join(root, '.gitattributes')) && /^storage\/data\/\*\*\s+export-ignore$/m.test(fs.readFileSync(path.join(root, '.gitattributes'), 'utf8')), '.gitattributes harus mengecualikan seluruh data perangkat dari source archive.');
const testRunner = fs.readFileSync(path.join(root, 'test/run.js'), 'utf8');
check(testRunner.includes('ZCALC_DATA_DIR = testDataDir') && testRunner.includes('mkdtempSync') && testRunner.includes('rmSync(testDataDir'), 'Test runner harus mengisolasi database CLI dalam direktori sementara dan membersihkannya.');
for (const entry of pkg.files || []) check(fs.existsSync(path.join(root, entry)), `Entri package.files tidak ditemukan: ${entry}`);
check(pkg.bin && pkg.bin['z-calc'] && fs.existsSync(path.join(root, pkg.bin['z-calc'])), 'Executable z-calc tidak ditemukan.');

const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
for (const version of ['22.x', '24.x', '26.x']) check(ci.includes(version), `CI matrix belum menguji Node.js ${version}.`);
const release = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
check(release.includes('needs: test'), 'Release job harus menunggu seluruh matrix test.');
check(release.includes('git archive'), 'Source ZIP release harus dibuat dari Git archive, bukan working directory lokal.');
check(release.includes('/storage/data/[^/]+'), 'Release workflow harus memeriksa file di dalam storage/data pada source archive.');

// Git-tracked runtime databases would leak into source archives unless export-ignore works.
const tracked = spawnSync('git', ['ls-files', 'storage/data/*.json', 'storage/data/*.json.bak', 'storage/data/*.json.bak-*'], { cwd: root, encoding: 'utf8' });
if (tracked.status === 0) check(!tracked.stdout.trim(), `Database lokal ter-track dan berpotensi bocor ke source release: ${tracked.stdout.trim().split(/\r?\n/).join(', ')}`);

const pack = spawnSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
if (pack.status !== 0) errors.push(`npm pack --dry-run gagal: ${(pack.stderr || pack.stdout).trim()}`);
else {
  try {
    const report = JSON.parse(pack.stdout)[0];
    const names = report.files.map((file) => file.path);
    const leaked = names.filter((name) => /^storage\/data\/(?!\.gitkeep$|\.npmignore$)/.test(name));
    check(leaked.length === 0, `NPM package memuat runtime user data: ${leaked.join(', ')}`);
    const secretFiles = names.filter((name) => /(?:^|\/)(?:ai-key\.json|auth\.json|backup-hmac\.key)$|(?:^|\/)\.env(?:\.|$)|\.(?:pem|p12|pfx)$/i.test(name));
    check(secretFiles.length === 0, `NPM package memuat file kredensial/secret: ${secretFiles.join(', ')}`);
    check(!names.some((name) => name.startsWith('bench/') || name.startsWith('test/')), 'NPM package tidak boleh memuat dataset/test suite.');
    console.log(`NPM package audit: ${report.files.length} files · ${(report.unpackedSize / 1024).toFixed(1)} KiB unpacked.`);
  } catch (error) { errors.push(`Output npm pack tidak bisa dibaca: ${error.message}`); }
}

const dataset = spawnSync(process.execPath, [path.join(root, 'tools/bench.js'), '--file', 'natural_language_regression_2026'], { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
if (dataset.status !== 0) errors.push(`Release regression dataset gagal:\n${dataset.stdout}\n${dataset.stderr}`);
else console.log(dataset.stdout.split('\n').filter((line) => /TOTAL\s+\d+\/\d+/.test(line)).join('\n') || 'Release regression dataset: PASS.');
const slasherDataset = spawnSync(process.execPath, [path.join(root, 'tools/bench.js'), '--file', 'bug_slasher_7_0'], { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
if (slasherDataset.status !== 0) errors.push(`Bug Slasher 7.0 regression dataset gagal:\n${slasherDataset.stdout}\n${slasherDataset.stderr}`);
else console.log(slasherDataset.stdout.split('\n').filter((line) => /TOTAL\s+\d+\/\d+/.test(line)).join('\n') || 'Bug Slasher regression dataset: PASS.');

if (errors.length) {
  for (const error of errors) console.error(`FAIL: ${error}`);
  console.error(`Release check: ${errors.length} issue(s).`);
  process.exitCode = 1;
} else {
  console.log(`Release check: Z-CALC ${pkg.version} metadata, package contents, CI matrix, and quality gate passed.`);
}
