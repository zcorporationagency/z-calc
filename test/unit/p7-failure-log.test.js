'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { LanguageFailureLog, redactInput } = require('../../language/failure-log');
const { createStorage } = require('../../storage');
const { AIConfig } = require('../../ai/config');

module.exports = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-p7-failures-'));
  try {
    const migrationDir = path.join(dir, 'migration');
    fs.mkdirSync(migrationDir, { recursive: true });
    const oldStorage = createStorage({ file: path.join(migrationDir, 'db.json') });
    oldStorage.settings.set('ai', { enabled: true, temperature: 0.2, maxTokens: 1200, maxSteps: 6, maxToolCalls: 10, logEnabled: true });
    oldStorage.settings.set('aiConfigVersion', 1);
    const migrated = new AIConfig(oldStorage, migrationDir);
    assert.equal(migrated.get('enabled'), false, 'legacy AI enabled state must require explicit opt-in after migration');
    assert.equal(oldStorage.settings.get('aiConfigVersion'), 2);

    const log = new LanguageFailureLog(dir, false);
    assert.equal(log.record({ input: 'kalimat gagal', reason: 'unknown_intent' }), false);
    assert.equal(fs.existsSync(path.join(dir, 'language', 'failures.jsonl')), false);
    log.setEnabled(true);
    assert.equal(log.record({ input: 'hitung token=secret-value untuk user@example.com', reason: 'unknown_intent', language: 'id' }), true);
    const rows = log.list();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].reason, 'unknown_intent');
    assert.equal(rows[0].language, 'id');
    assert.match(rows[0].input, /token=\[redacted\]/);
    assert.doesNotMatch(rows[0].input, /secret-value|user@example.com/);
    assert.equal(fs.statSync(log.file).mode & 0o777, 0o600);
    for (let i = 0; i < 205; i++) log.record({ input: `contoh gagal ${i}`, reason: 'parser_failure' });
    assert.equal(log.list(300).length, 100); // public listing remains bounded to 100
    assert.equal(log._read().length, 200);
    assert.equal(log.clear(), true);
    assert.equal(log.list().length, 0);
    assert.equal(redactInput('password:abc123'), 'password=[redacted]');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
