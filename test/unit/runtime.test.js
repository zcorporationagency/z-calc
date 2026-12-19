'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const runtime = require('../../config/runtime');

module.exports = function run() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-runtime-path-'));
  try {
    const home = path.join(root, 'home');
    const legacy = path.join(root, 'project', 'storage', 'data');
    fs.mkdirSync(legacy, { recursive: true });
    assert.equal(runtime.resolveDataDir({ env: {}, home, legacyDir: legacy, packageDir: path.join(root, 'project') }), path.join(home, '.zcalc', 'data'),
      'fresh source installs must store state outside the install directory');

    fs.writeFileSync(path.join(legacy, 'database.json'), '{"version":1}');
    assert.equal(runtime.resolveDataDir({ env: {}, home, legacyDir: legacy, packageDir: path.join(root, 'project') }), legacy,
      'existing source-checkout data must remain in place');

    const custom = path.join(root, 'custom-data');
    assert.equal(runtime.resolveDataDir({ env: { ZCALC_DATA_DIR: custom }, home, legacyDir: legacy, packageDir: path.join(root, 'project') }), custom,
      'explicit environment override must take precedence');

    const symlinkLegacy = path.join(root, 'symlink-legacy');
    const targetLegacy = path.join(root, 'real-legacy');
    fs.mkdirSync(targetLegacy, { recursive: true });
    fs.writeFileSync(path.join(targetLegacy, 'database.json'), '{"version":1}');
    try {
      fs.symlinkSync(targetLegacy, symlinkLegacy, 'dir');
      assert.equal(runtime.resolveDataDir({ env: {}, home, legacyDir: symlinkLegacy, packageDir: path.join(root, 'project') }), path.join(home, '.zcalc', 'data'),
        'legacy symlink paths must not be trusted');
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) throw error;
    }

    // Old npm installs wrote user data into the package itself. New installs
    // must choose the home directory and migrate regular files without deleting
    // the original data or overwriting an already-existing destination file.
    const npmPackage = path.join(root, 'node_modules', 'z-calc');
    const npmLegacy = path.join(npmPackage, 'storage', 'data');
    const npmHome = path.join(root, 'npm-home');
    fs.mkdirSync(path.join(npmLegacy, 'ai'), { recursive: true });
    fs.writeFileSync(path.join(npmLegacy, 'database.json'), '{"version":1,"history":[]}');
    fs.writeFileSync(path.join(npmLegacy, 'ai', 'ai-key.json'), '{"key":"legacy-secret"}');
    fs.mkdirSync(path.join(npmLegacy, 'training'), { recursive: true });
    fs.writeFileSync(path.join(npmLegacy, 'training', 'custom.json'), '{"records":[]}');
    fs.mkdirSync(path.join(npmHome, '.zcalc', 'data'), { recursive: true });
    fs.writeFileSync(path.join(npmHome, '.zcalc', 'data', 'database.json'), '{"version":1,"history":[{"input":"newer"}]}');
    assert.equal(runtime.resolveDataDir({ env: {}, home: npmHome, legacyDir: npmLegacy, packageDir: npmPackage }), path.join(npmHome, '.zcalc', 'data'),
      'npm installs must use the user data directory even when legacy package data exists');

    const migration = runtime.migrateLegacyData({ packageDir: npmPackage, legacyDir: npmLegacy, dataDir: path.join(npmHome, '.zcalc', 'data') });
    assert.equal(migration.attempted, true);
    assert.deepEqual(migration.migrated.sort(), ['ai/ai-key.json', 'training/custom.json']);
    assert.deepEqual(migration.preserved, ['database.json'], 'existing destination database must never be overwritten');
    assert.equal(fs.readFileSync(path.join(npmHome, '.zcalc', 'data', 'database.json'), 'utf8'), '{"version":1,"history":[{"input":"newer"}]}');
    assert.equal(fs.readFileSync(path.join(npmHome, '.zcalc', 'data', 'ai', 'ai-key.json'), 'utf8'), '{"key":"legacy-secret"}');
    assert.equal(fs.existsSync(path.join(npmLegacy, 'database.json')), true, 'migration must not delete the legacy source');
    assert.equal(fs.statSync(path.join(npmHome, '.zcalc', 'data', 'ai', 'ai-key.json')).mode & 0o777, 0o600);
    const secondMigration = runtime.migrateLegacyData({ packageDir: npmPackage, legacyDir: npmLegacy, dataDir: path.join(npmHome, '.zcalc', 'data') });
    assert.equal(secondMigration.migrated.length, 0, 'migration must be idempotent');

    const symlinkData = path.join(root, 'npm-home-symlink');
    const symlinkTarget = path.join(root, 'external-data-target');
    fs.mkdirSync(symlinkTarget, { recursive: true });
    try {
      fs.symlinkSync(symlinkTarget, symlinkData, 'dir');
      assert.throws(() => runtime.migrateLegacyData({ packageDir: npmPackage, legacyDir: npmLegacy, dataDir: symlinkData }), /bukan direktori reguler yang aman/i,
        'migration must reject a symlink as the destination data directory');
      assert.deepEqual(fs.readdirSync(symlinkTarget), [], 'migration must not write through a data-directory symlink');
    } catch (error) {
      if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code) && !/bukan direktori reguler yang aman/i.test(error.message)) throw error;
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
};
