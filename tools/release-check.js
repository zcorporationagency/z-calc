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

// Release artifacts are built from Git HEAD (git archive), not arbitrary
// working-tree contents. Refuse to approve a release from a dirty checkout or
// when package metadata differs from the commit that would actually ship.
if (!fs.existsSync(path.join(root, '.git'))) {
  check(false, 'Folder ini bukan checkout Git (.git tidak ada, mis. dari ZIP). release-check harus dijalankan di clone repository: release dibuat dari Git HEAD, bukan working directory.');
  for (const message of errors) console.error(`FAIL: ${message}`);
  console.error(`Release check: ${errors.length} issue(s).`);
  process.exit(1);
}
const gitStatus = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
check(gitStatus.status === 0, `Tidak dapat membaca status Git: ${(gitStatus.stderr || '').trim()}`);
if (gitStatus.status === 0) {
  check(!String(gitStatus.stdout || '').trim(), 'Working tree/index harus bersih sebelum release; commit seluruh perubahan yang memang akan dirilis.');
}
const headPackage = spawnSync('git', ['show', 'HEAD:package.json'], { cwd: root, encoding: 'utf8' });
if (headPackage.status !== 0) {
  check(false, `Tidak dapat membaca HEAD:package.json: ${(headPackage.stderr || '').trim()}`);
} else {
  try {
    const headVersion = JSON.parse(headPackage.stdout).version;
    check(headVersion === pkg.version, `Versi package.json working tree (${pkg.version}) berbeda dari Git HEAD (${headVersion}).`);
  } catch (error) {
    check(false, `HEAD:package.json tidak valid: ${error.message}`);
  }
}
const headLock = spawnSync('git', ['show', 'HEAD:package-lock.json'], { cwd: root, encoding: 'utf8' });
if (headLock.status !== 0) {
  check(false, `Tidak dapat membaca HEAD:package-lock.json: ${(headLock.stderr || '').trim()}`);
} else {
  try {
    const headLockVersion = JSON.parse(headLock.stdout).version;
    check(headLockVersion === pkg.version, `Versi package-lock pada Git HEAD (${headLockVersion}) berbeda dari package.json (${pkg.version}).`);
  } catch (error) {
    check(false, `HEAD:package-lock.json tidak valid: ${error.message}`);
  }
}

check(/^\d+\.\d+\.\d+$/.test(pkg.version), 'Versi rilis harus stable semver tanpa suffix alpha/beta/rc.');
check(lock.version === pkg.version, `package-lock version ${lock.version} tidak sama dengan package.json ${pkg.version}.`);
check(lock.packages && lock.packages[''] && lock.packages[''].version === pkg.version, 'Root package version di package-lock tidak sinkron.');
check(lock.packages && lock.packages[''] && lock.packages[''].license === pkg.license, 'Root package license di package-lock tidak sinkron.');
const nodeRange = String(pkg.engines && pkg.engines.node || '').trim();
const nodeMin = /^>=\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(nodeRange);
check(Boolean(nodeMin && Number(nodeMin[1]) >= 22), 'Minimum runtime package harus berupa range >=22 atau lebih tinggi.');
check(fs.existsSync(path.join(root, 'LICENSE')), 'LICENSE tidak ditemukan.');
check(pkg.license === 'Apache-2.0', `package.json license harus Apache-2.0 sesuai LICENSE (ditemukan ${pkg.license}).`);
check(pkg.version === '7.6.0', `Stable release ini harus menggunakan versi 7.6.0 (ditemukan ${pkg.version}).`);
check(pkg.files && pkg.files.includes('layer7/'), 'package.files harus menyertakan layer7/.');
check(pkg.files && pkg.files.includes('NOTICE'), 'package.files harus menyertakan NOTICE.');
const layer7Exports = { adapters: './layer7/adapters', integrations: './layer7/integrations' };
for (const [label, target] of Object.entries(layer7Exports)) {
  const entry = pkg.exports && pkg.exports[target];
  check(Boolean(entry), `Package export ${target} tidak ditemukan.`);
  if (entry) {
    for (const condition of ['types', 'import', 'require']) {
      const relative = entry[condition];
      check(typeof relative === 'string' && fs.existsSync(path.join(root, relative)), `Export ${target} (${condition}) menunjuk file yang tidak ada: ${relative}`);
    }
  }
}
check(!Object.prototype.hasOwnProperty.call(pkg.exports || {}, './adapters'), 'Legacy export ./adapters tidak boleh dipertahankan.');
check(!Object.prototype.hasOwnProperty.call(pkg.exports || {}, './integrations/llm'), 'Legacy export ./integrations/llm tidak boleh dipertahankan.');
check(!fs.existsSync(path.join(root, 'adapters')) && !fs.existsSync(path.join(root, 'integrations')), 'Direktori legacy root adapters/ dan integrations/ harus dihapus.');
check(lock.packages && lock.packages[''] && lock.packages[''].license === pkg.license, 'License pada package-lock tidak sama dengan package.json.');
check(fs.existsSync(path.join(root, 'README.md')) && fs.readFileSync(path.join(root, 'README.md'), 'utf8').includes(pkg.version), 'README harus menyebut versi stable yang sedang dirilis.');
check(fs.existsSync(path.join(root, 'CHANGELOG.md')) && fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes(`## ${pkg.version} — Stable`), 'CHANGELOG belum memiliki bagian stable untuk versi ini.');
check(fs.existsSync(path.join(root, '.gitattributes')) && /^storage\/data\/\*\*\s+export-ignore$/m.test(fs.readFileSync(path.join(root, '.gitattributes'), 'utf8')), '.gitattributes harus mengecualikan seluruh data perangkat dari source archive.');
const testRunner = fs.readFileSync(path.join(root, 'test/run.js'), 'utf8');
check(testRunner.includes('ZCALC_DATA_DIR = testDataDir') && testRunner.includes('mkdtempSync') && testRunner.includes('rmSync(testDataDir'), 'Test runner harus mengisolasi database CLI dalam direktori sementara dan membersihkannya.');
for (const entry of pkg.files || []) check(fs.existsSync(path.join(root, entry)), `Entri package.files tidak ditemukan: ${entry}`);
check(pkg.bin && pkg.bin['z-calc'] && fs.existsSync(path.join(root, pkg.bin['z-calc'])), 'Executable z-calc tidak ditemukan.');
check(pkg.scripts && pkg.scripts['bench:local-solve'] === 'node tools/local-solve-benchmark.js', 'Script bench:local-solve harus tersedia untuk mengukur local solve rate.');
check(fs.existsSync(path.join(root, 'bench/local-solve/regressions.json')), 'Dataset local solve benchmark tidak ditemukan.');
check(fs.existsSync(path.join(root, 'bench/local-solve/baseline-p5.json')), 'Baseline local solve P5 tidak ditemukan.');
check(fs.existsSync(path.join(root, 'bench/local-solve/baseline-p7.json')), 'Baseline local solve P7 pra-stabilisasi tidak ditemukan.');
try {
  const baseline = JSON.parse(fs.readFileSync(path.join(root, 'bench/local-solve/baseline-p5.json'), 'utf8'));
  check(baseline.total === 25 && baseline.correct === 21 && baseline.solveRate === 0.84, 'Baseline P5 harus mencatat 21/25 correct+verified local solves.');
  const p7Baseline = JSON.parse(fs.readFileSync(path.join(root, 'bench/local-solve/baseline-p7.json'), 'utf8'));
  check(p7Baseline.total === 25 && p7Baseline.correct === 24 && p7Baseline.solveRate === 0.96, 'Baseline P7 pra-stabilisasi harus mencatat 24/25 correct+verified local solves.');
} catch (error) { check(false, `Baseline local solve P5 tidak valid: ${error.message}`); }

const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
for (const version of ['22.x', '24.x', '26.x']) check(ci.includes(version), `CI matrix belum menguji Node.js ${version}.`);
check(ci.includes('npm run bench:local-solve'), 'CI harus menjalankan local solve benchmark.');
const release = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
// GitHub Actions runners removed the Node 20 action runtime in September 2026.
// Require the current Node 24-compatible action majors for both workflows.
for (const [label, workflow] of [['CI', ci], ['release', release]]) {
  check(workflow.includes('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1'), `${label} workflow harus mem-pin actions/checkout v7.0.1 dengan commit SHA penuh.`);
  check(workflow.includes('actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce'), `${label} workflow harus mem-pin actions/setup-node v7.2.0 dengan commit SHA penuh.`);
  check(!workflow.includes('actions/checkout@v4') && !workflow.includes('actions/setup-node@v4'), `${label} workflow masih memakai first-party action lama berbasis Node 20.`);
}
check(release.includes('softprops/action-gh-release@b8fc24e13ab96efed5a0dd7ec0e96411a26065e3'), 'Release workflow harus mem-pin softprops/action-gh-release v3.1.0 dengan commit SHA penuh (Node 24 runtime).');
check(!release.includes('softprops/action-gh-release@v2'), 'Release workflow masih memakai softprops/action-gh-release@v2 (Node 20 runtime).');
check(release.includes('needs: test'), 'Release job harus menunggu seluruh matrix test.');
check(release.includes('npm test') && release.includes('npm run test:package'), 'Release workflow harus menjalankan full suite dan package consumer test.');
check(release.includes('npm run bench:local-solve'), 'Release workflow harus menjalankan local solve benchmark.');
check(release.includes('node: [22.x, 24.x, 26.x]'), 'Release workflow harus menjalankan matrix Node.js 22/24/26.');
check(release.includes('git archive'), 'Source ZIP release harus dibuat dari Git archive, bukan working directory lokal.');
check(release.includes('/storage/data/[^/]+'), 'Release workflow harus memeriksa file di dalam storage/data pada source archive.');

// Git-tracked runtime databases would leak into source archives unless export-ignore works.
const tracked = spawnSync('git', ['ls-files', 'storage/data/*.json', 'storage/data/*.json.bak', 'storage/data/*.json.bak-*'], { cwd: root, encoding: 'utf8' });
if (tracked.status === 0) check(!tracked.stdout.trim(), `Database lokal ter-track dan berpotensi bocor ke source release: ${tracked.stdout.trim().split(/\r?\n/).join(', ')}`);

function parseJsonFromOutput(output) {
  const raw = String(output || '');
  // npm biasanya hanya mengeluarkan JSON, tetapi beberapa build/platform menambahkan
  // notice sebelum atau sesudah payload. Cari satu nilai JSON lengkap, bukan sekadar
  // memotong stdout dari karakter kurung pertama (yang bisa berada di dalam notice).
  for (let start = 0; start < raw.length; start += 1) {
    if (raw[start] !== '{' && raw[start] !== '[') continue;
    const stack = [];
    let inString = false;
    let escaped = false;
    for (let end = start; end < raw.length; end += 1) {
      const char = raw[end];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') {
        inString = true;
        continue;
      }
      if (char === '{' || char === '[') stack.push(char);
      else if (char === '}' || char === ']') {
        const opening = stack.pop();
        if (!opening || (opening === '{' && char !== '}') || (opening === '[' && char !== ']')) break;
        if (stack.length === 0) {
          try { return JSON.parse(raw.slice(start, end + 1)); }
          catch (_) { break; }
        }
      }
    }
  }
  throw new Error(`stdout npm pack tidak berisi JSON yang valid: ${raw.slice(0, 200).trim() || '(kosong)'}`);
}

function findPackReport(value) {
  // Format umum npm: [ { files: [...] } ]. Sebagian build Termux membungkusnya
  // sebagai { "nama-paket": { files: [...] } }. Telusuri kedua bentuk secara aman.
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findPackReport(item);
      if (found) return found;
    }
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value.files)) return value;
  for (const item of Object.values(value)) {
    if (item && typeof item === 'object') {
      const found = findPackReport(item);
      if (found) return found;
    }
  }
  return null;
}

const pack = spawnSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
if (pack.status !== 0) errors.push(`npm pack --dry-run gagal: ${(pack.stderr || pack.stdout).trim()}`);
else {
  try {
    const rawOut = String(pack.stdout || '');
    const parsed = parseJsonFromOutput(rawOut);
    const report = findPackReport(parsed);
    if (!report) throw new Error(`npm pack tidak mengembalikan daftar files (stdout: ${rawOut.slice(0, 200).replace(/\s+/g, ' ').trim() || '(kosong)'})`);
    const names = report.files.map((file) => typeof file === 'string' ? file : file && file.path);
    if (names.some((name) => typeof name !== 'string' || !name)) throw new Error('Daftar files dari npm pack berisi entri tanpa path yang valid.');
    const leaked = names.filter((name) => /^storage\/data\/(?!\.gitkeep$|\.npmignore$)/.test(name));
    check(leaked.length === 0, `NPM package memuat runtime user data: ${leaked.join(', ')}`);
    const secretFiles = names.filter((name) => /(?:^|\/)(?:ai-key\.json|auth\.json|backup-hmac\.key)$|(?:^|\/)\.env(?:\.|$)|\.(?:pem|p12|pfx)$/i.test(name));
    check(secretFiles.length === 0, `NPM package memuat file kredensial/secret: ${secretFiles.join(', ')}`);
    check(!names.some((name) => name.startsWith('bench/') || name.startsWith('test/')), 'NPM package tidak boleh memuat dataset/test suite.');
    check(names.includes('NOTICE'), 'NPM package harus menyertakan NOTICE.');
    check(names.some((name) => name.startsWith('layer7/adapters/')), 'NPM package harus memuat Layer 07 adapters.');
    check(names.some((name) => name.startsWith('layer7/integrations/')), 'NPM package harus memuat Layer 07 integrations.');
    check(!names.some((name) => name.startsWith('adapters/') || name.startsWith('integrations/')), 'NPM package tidak boleh memuat direktori legacy root.');
    const unpackedSize = Number(report.unpackedSize);
    const sizeSummary = Number.isFinite(unpackedSize) ? ` · ${(unpackedSize / 1024).toFixed(1)} KiB unpacked` : '';
    console.log(`NPM package audit: ${names.length} files${sizeSummary}.`);
  } catch (error) { errors.push(`Output npm pack tidak bisa dibaca: ${error.message}`); }
}

const dataset = spawnSync(process.execPath, [path.join(root, 'tools/bench.js'), '--file', 'natural_language_regression_2026'], { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
if (dataset.status !== 0) errors.push(`Release regression dataset gagal:\n${dataset.stdout}\n${dataset.stderr}`);
else console.log(dataset.stdout.split('\n').filter((line) => /TOTAL\s+\d+\/\d+/.test(line)).join('\n') || 'Release regression dataset: PASS.');
const localSolve = spawnSync(process.execPath, [path.join(root, 'tools/local-solve-benchmark.js')], { cwd: root, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
if (localSolve.status !== 0) errors.push(`Local solve benchmark gagal:\n${localSolve.stdout}\n${localSolve.stderr}`);
else console.log(localSolve.stdout.split('\n').filter((line) => /Local solve rate \(correct \+ verified\):|RESULT:/.test(line)).join('\n'));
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
