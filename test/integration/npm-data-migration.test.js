'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

module.exports = function run() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-npm-migration-'));
  try {
    const packageRoot = path.resolve(__dirname, '../..');
    const fakeHome = path.join(temp, 'home');
    const packageDir = path.join(temp, 'node_modules', 'z-calc');
    fs.mkdirSync(packageDir, { recursive: true });
    fs.cpSync(packageRoot, packageDir, {
      recursive: true,
      filter: (source) => {
        const relative = path.relative(packageRoot, source);
        return relative === '' || (!relative.split(path.sep).some((part) => ['node_modules', '.git'].includes(part)) &&
          !['test', 'bench', '.github'].includes(relative.split(path.sep)[0]));
      },
    });

    const legacyDir = path.join(packageDir, 'storage', 'data');
    fs.mkdirSync(path.join(legacyDir, 'ai'), { recursive: true });
    const legacyDatabase = {
      version: 1,
      history: [{ input: 'from previous install', result: '42' }],
      variables: { migratedvalue: 42 },
      settings: { theme: 'matrix', lang: 'en' },
      session: { ans: 42 },
      recent: [],
    };
    fs.writeFileSync(path.join(legacyDir, 'database.json'), JSON.stringify(legacyDatabase), { mode: 0o600 });
    fs.writeFileSync(path.join(legacyDir, 'ai', 'ai-key.json'), JSON.stringify({ key: 'legacy-api-key-not-real' }), { mode: 0o600 });

    const child = spawnSync(process.execPath, ['index.js', '2+2', '--no-color'], {
      cwd: packageDir,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome, USERPROFILE: fakeHome, ZCALC_DATA_DIR: '', TERM: 'dumb', NO_COLOR: '1' },
      timeout: 15000,
    });
    assert.equal(child.status, 0, `npm package should start after migration: ${child.stderr}`);

    const migratedDir = path.join(fakeHome, '.zcalc', 'data');
    const migratedDatabase = JSON.parse(fs.readFileSync(path.join(migratedDir, 'database.json'), 'utf8'));
    assert.equal(migratedDatabase.variables.migratedvalue, 42, 'legacy variables must survive npm package upgrade');
    assert.equal(migratedDatabase.settings.theme, 'matrix', 'legacy preferences must survive npm package upgrade');
    assert.equal(migratedDatabase.session.ans, 4, 'legacy session must load successfully before the CLI writes the new answer');
    assert.equal(fs.readFileSync(path.join(migratedDir, 'ai', 'ai-key.json'), 'utf8'), JSON.stringify({ key: 'legacy-api-key-not-real' }),
      'legacy API key file must be migrated with its data directory');
    assert.equal(fs.existsSync(path.join(legacyDir, 'database.json')), true, 'old package data must remain available for rollback');
    assert.equal(fs.statSync(path.join(migratedDir, 'database.json')).mode & 0o777, 0o600);
    assert.equal(fs.statSync(migratedDir).mode & 0o777, 0o700);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};
