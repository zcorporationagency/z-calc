'use strict';
const { assert } = require('../util');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const Guardian = require('../../integrity/guardian');
const cli = path.join(__dirname, '../../index.js');

module.exports = async function guardianIntegrationTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-guardian-'));
  const root = path.join(sandbox, 'project');
  const keyDir = path.join(sandbox, 'trusted-keys');
  fs.mkdirSync(path.join(root, 'core'), { recursive: true });
  fs.mkdirSync(path.join(root, 'modules'), { recursive: true });
  fs.mkdirSync(path.join(root, 'storage', 'data'), { recursive: true });
  fs.mkdirSync(path.join(root, 'integrity'), { recursive: true });
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.2.3' }));
  fs.writeFileSync(path.join(root, 'index.js'), 'module.exports = 42;\n');
  fs.writeFileSync(path.join(root, 'core', 'engine.js'), 'exports.run = () => 42;\n');
  fs.writeFileSync(path.join(root, 'modules', 'math.js'), 'exports.pi = 3.14;\n');
  fs.writeFileSync(path.join(root, 'integrity', 'guardian.js'), 'exports.guard = true;\n');
  fs.writeFileSync(path.join(root, 'storage', 'data', 'database.json'), '{"dynamic":true}\n');
  fs.writeFileSync(path.join(root, '.env'), 'SECRET=do-not-hash\n');

  try {
    const initialized = await Guardian.init({ root, keyDir });
    assert.equal(initialized.keyCreated, true);
    assert.equal(initialized.entryCount, 5);
    assert.equal(initialized.generation, 1);
    assert.ok(fs.existsSync(initialized.manifestPath));
    assert.ok(fs.existsSync(initialized.trustedHeadPath));
    await assert.rejects(() => Guardian.init({ root, keyDir }), /sudah diinisialisasi/i);
    assert.ok(fs.existsSync(initialized.privateKeyPath));
    assert.ok(fs.existsSync(initialized.publicKeyPath));
    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(initialized.privateKeyPath).mode & 0o777, 0o600);
      assert.equal(fs.statSync(keyDir).mode & 0o777, 0o700);
    }

    const clean = await Guardian.verifyBaseline({ root, keyDir });
    assert.equal(clean.status, 'VALID');
    assert.equal(clean.verifiedCount, 5);
    assert.equal(clean.rollbackProtection, true);
    assert.match(clean.merkleRoot, /^[a-f0-9]{64}$/);
    const cleanStatus = await Guardian.status({ root, keyDir });
    assert.equal(cleanStatus.initialized, true);
    assert.equal(cleanStatus.trustStatus, 'VALID');
    assert.equal(cleanStatus.valid, true);

    // Normal source changes are differentiated from manifest rollback.
    fs.appendFileSync(path.join(root, 'core', 'engine.js'), '// approved source change\n');
    fs.writeFileSync(path.join(root, 'new-module.js'), 'exports.value = 1;\n');
    fs.unlinkSync(path.join(root, 'modules', 'math.js'));
    const modified = await Guardian.verifyBaseline({ root, keyDir });
    assert.equal(modified.status, 'MODIFIED');
    assert.equal(modified.changed.some((entry) => entry.path === 'core/engine.js'), true);
    assert.equal(modified.missing.includes('modules/math.js'), true);
    assert.equal(modified.added.includes('new-module.js'), true);

    // Baseline is an explicit approval and increments the trusted generation.
    const previousManifest = fs.readFileSync(initialized.manifestPath);
    const baseline2 = await Guardian.createBaseline({ root, keyDir });
    assert.equal(baseline2.generation, 2);
    assert.equal((await Guardian.verifyBaseline({ root, keyDir })).status, 'VALID');

    // Replaying a previously valid signed manifest is detected by external head.
    fs.writeFileSync(initialized.manifestPath, previousManifest);
    const rollback = await Guardian.verifyBaseline({ root, keyDir });
    assert.equal(rollback.status, 'ROLLBACK_DETECTED');
    const restored = Guardian.restoreManifest({ root, keyDir });
    assert.equal(restored.generation, 2);
    assert.equal((await Guardian.verifyBaseline({ root, keyDir })).status, 'VALID');

    // A malformed/replaced project manifest is also detected and can be restored.
    fs.writeFileSync(initialized.manifestPath, '{"forged":true}\n');
    assert.equal((await Guardian.verifyBaseline({ root, keyDir })).status, 'ROLLBACK_DETECTED');
    Guardian.restoreManifest({ root, keyDir });
    assert.equal((await Guardian.verifyBaseline({ root, keyDir })).status, 'VALID');

    const beforeKeygen = fs.readFileSync(initialized.privateKeyPath);
    assert.throws(() => Guardian.generateKeyPair(Guardian.defaultPaths(root, keyDir)), /sudah ada/i);
    assert.deepEqual(fs.readFileSync(initialized.privateKeyPath), beforeKeygen);

    // Backward compatibility: V6.0 signed manifest remains verifiable without head.
    const headBytes = fs.readFileSync(initialized.trustedHeadPath);
    const manifestBytes = fs.readFileSync(initialized.manifestPath);
    fs.unlinkSync(initialized.trustedHeadPath);
    const legacy = await Guardian.verifyBaseline({ root, keyDir });
    assert.equal(legacy.status, 'VALID');
    assert.equal(legacy.rollbackProtection, false);

    // Untrusted manifests must reject deeply nested unknown fields before signature canonicalization.
    const deepManifest = JSON.parse(manifestBytes.toString('utf8'));
    let deepManifestExtra = 'leaf';
    for (let i = 0; i < 1400; i++) deepManifestExtra = { nested: deepManifestExtra };
    deepManifest.payload.entries[0].unexpected = deepManifestExtra;
    fs.writeFileSync(initialized.manifestPath, JSON.stringify(deepManifest));
    await assert.rejects(() => Guardian.verifyBaseline({ root, keyDir }), /Payload manifest memiliki field tidak dikenal|Entri manifest tidak valid/i);
    fs.writeFileSync(initialized.manifestPath, manifestBytes);

    // The external trusted-head parser applies the same strict schema boundary.
    const deepHead = JSON.parse(headBytes.toString('utf8'));
    deepHead.payload.unexpected = deepManifestExtra;
    fs.writeFileSync(initialized.trustedHeadPath, JSON.stringify(deepHead), { mode: 0o600 });
    await assert.rejects(() => Guardian.verifyBaseline({ root, keyDir }), /Payload manifest memiliki field tidak dikenal/i);
    fs.writeFileSync(initialized.trustedHeadPath, headBytes, { mode: 0o600 });
    assert.equal((await Guardian.verifyBaseline({ root, keyDir })).status, 'VALID');

    // Symlinks in scanned source are rejected, and a symlink trust head is rejected.
    fs.symlinkSync(path.join(root, 'index.js'), path.join(root, 'linked.js'));
    await assert.rejects(() => Guardian.createBaseline({ root, keyDir }), /symlink/i);
    fs.unlinkSync(path.join(root, 'linked.js'));
    const headPath = initialized.trustedHeadPath;
    const savedHead = fs.readFileSync(headPath);
    fs.unlinkSync(headPath);
    fs.symlinkSync(initialized.manifestPath, headPath);
    await assert.rejects(() => Guardian.verifyBaseline({ root, keyDir }), /symlink/i);
    fs.unlinkSync(headPath);
    fs.writeFileSync(headPath, savedHead, { mode: 0o600 });
    assert.throws(() => Guardian.generateKeyPair(Guardian.defaultPaths(root, path.join(root, 'inside-keys'))), /di luar folder proyek/i);

    // Exercise the actual CLI with an isolated project root and trust directory.
    const cliRoot = path.join(sandbox, 'cli-project');
    const cliKeys = path.join(sandbox, 'cli-keys');
    fs.mkdirSync(cliRoot);
    fs.writeFileSync(path.join(cliRoot, 'app.js'), 'console.log("guardian cli");\n');
    const initCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'init', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(initCli.status, 0, `${initCli.stdout}\n${initCli.stderr}`);
    assert.match(initCli.stdout, /INTEGRITY GUARDIAN SIAP/);
    const verifyCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'verify', '--json', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(verifyCli.status, 0, `${verifyCli.stdout}\n${verifyCli.stderr}`);
    const json = JSON.parse(verifyCli.stdout);
    assert.equal(json.status, 'VALID');
    const statusCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'status', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(statusCli.status, 0, `${statusCli.stdout}\n${statusCli.stderr}`);
    assert.match(statusCli.stdout, /Trust status: VALID/);
    const cliManifest = path.join(cliRoot, 'integrity', 'manifest.json');
    const cliManifestBackup = fs.readFileSync(cliManifest);
    fs.writeFileSync(cliManifest, '{\"tampered\":true}\n');
    const rollbackCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'verify', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(rollbackCli.status, 1);
    assert.match(rollbackCli.stdout, /ROLLBACK \/ MANIFEST TAMPERING TERDETEKSI/);
    const restoreCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'restore-manifest', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(restoreCli.status, 0, `${restoreCli.stdout}\n${restoreCli.stderr}`);
    assert.match(restoreCli.stdout, /TRUSTED MANIFEST DIPULIHKAN/);
    assert.deepEqual(fs.readFileSync(cliManifest), cliManifestBackup);

    const watch = spawn(process.execPath, [cli, '--no-color', 'guardian', 'watch', '--interval', '2', '--root', cliRoot, '--key-dir', cliKeys], { stdio: ['ignore', 'pipe', 'pipe'] });
    let watchOutput = '';
    watch.stdout.on('data', (chunk) => { watchOutput += chunk.toString(); });
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Guardian watch tidak start: ${watchOutput}`)), 5000);
      watch.stdout.on('data', (chunk) => {
        if (watchOutput.includes('Guardian watch aktif')) { clearTimeout(timeout); resolve(); }
      });
      watch.once('error', (error) => { clearTimeout(timeout); reject(error); });
    });
    watch.kill('SIGINT');
    const watchExit = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { watch.kill('SIGKILL'); reject(new Error('Guardian watch tidak berhenti setelah SIGINT.')); }, 5000);
      watch.once('exit', (code, signal) => { clearTimeout(timeout); resolve({ code, signal }); });
    });
    assert.equal(watchExit.code, 0, `${watchOutput} (${watchExit.signal || watchExit.code})`);
    fs.writeFileSync(path.join(cliRoot, 'app.js'), 'tampered\n');
    const failedCli = spawnSync(process.execPath, [cli, '--no-color', 'guardian', 'verify', '--root', cliRoot, '--key-dir', cliKeys], { encoding: 'utf8' });
    assert.equal(failedCli.status, 1);
    assert.match(failedCli.stdout, /PERUBAHAN TERDETEKSI/);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
};
