'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DashboardAuth } = require('../../dashboard/auth');
const { DashboardMetrics } = require('../../dashboard/metrics');
const { SecurityAuditLog } = require('../../dashboard/audit');
const { TrustedBackupManager } = require('../../dashboard/backup');
const { merkleRoot } = require('../../integrity/merkle');
const { OpenAICompatibleProvider } = require('../../ai/provider');
const { ToolRegistry } = require('../../ai/tool-registry');
const { AIConfig } = require('../../ai/config');
const { CalcDashboard } = require('../../dashboard');
const { createStorage } = require('../../storage');
const { UserDataBackupManager } = require('../../dashboard/user-data-backup');

module.exports = async function dashboardIntegrationTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-dashboard-'));
  const appData = path.join(sandbox, 'user-data');
  const project = path.join(sandbox, 'project');
  fs.mkdirSync(project, { recursive: true });
  fs.mkdirSync(path.join(project, 'core'), { recursive: true });
  fs.mkdirSync(path.join(project, 'storage', 'data'), { recursive: true });
  fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ version: '6.2.0-alpha.1' }));
  fs.writeFileSync(path.join(project, 'core', 'engine.js'), 'module.exports = 42;\n');
  fs.writeFileSync(path.join(project, '.env'), 'TOKEN=must-not-be-backed-up\n');
  fs.writeFileSync(path.join(project, 'storage', 'data', 'private.json'), '{"secret":true}\n');

  try {
    const auth = new DashboardAuth(appData);
    await auth.setUsername('operator_01');
    assert.deepEqual(auth.status(), {
      configured: false, username: 'operator_01', usernameSaved: true, passwordSaved: false, lockedUntil: 0,
    });
    const password = 'very-secure-dashboard-password';
    await auth.setPassword(password);
    const authFile = fs.readFileSync(path.join(appData, 'auth.json'), 'utf8');
    assert.equal(authFile.includes(password), false, 'plain password must never be stored');
    assert.match(authFile, /"kdf"\s*:\s*\{/);
    if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(appData, 'auth.json')).mode & 0o777, 0o600);
    assert.equal((await auth.verify('operator_01', password)).ok, true);
    assert.equal((await auth.verify('wrong-user', password)).ok, false);
    for (let i = 0; i < 4; i++) await auth.verify('operator_01', 'wrong-password-000');
    const locked = await auth.verify('operator_01', 'wrong-password-000');
    assert.equal(locked.reason, 'locked');

    const metrics = new DashboardMetrics(appData);
    metrics.recordTokens({ promptTokens: 12, completionTokens: 8, totalTokens: 20 }, { provider: 'test', model: 'mock-model' });
    metrics.recordTraffic({ requestBytes: 120, responseBytes: 240, latencyMs: 55, status: 200, ok: true });
    metrics.recordTraffic({ requestBytes: 100, responseBytes: 20, latencyMs: 80, status: 500, ok: false });
    const snapshot = metrics.snapshot();
    assert.equal(snapshot.ai.totalTokens, 20);
    assert.equal(snapshot.ai.requests, 1);
    assert.equal(snapshot.traffic.requests, 2);
    assert.equal(snapshot.traffic.failedRequests, 1);
    assert.equal(snapshot.traffic.totalBytes, 480);
    assert.equal(snapshot.traffic.averageLatencyMs, 68);

    const audit = new SecurityAuditLog(appData);
    audit.add('auth.login-success', { username: 'operator_01', status: 'ok' });
    audit.add('auth.login-failed', { status: 'invalid', reason: 'credentials-mismatch' });
    const events = audit.list(10);
    assert.equal(events.length, 2);
    assert.equal(JSON.stringify(events).includes(password), false);

    const backup = new TrustedBackupManager({ root: project, directory: appData });
    const created = backup.create();
    assert.ok(created.fileCount >= 2);
    assert.equal(fs.existsSync(path.join(created.directory, '.env')), false);
    assert.equal(fs.existsSync(path.join(created.directory, 'storage', 'data', 'private.json')), false);
    const valid = backup.verify(created.id);
    assert.equal(valid.status, 'VALID');
    assert.equal(backup.list().find((item) => item.id === created.id).valid, true,
      'trusted backup listing must verify the manifest and files');

    // A malformed/deep extra manifest field must be rejected before HMAC canonicalization.
    const malformed = backup.create();
    const malformedManifestPath = path.join(malformed.directory, 'backup-manifest.json');
    const malformedManifest = JSON.parse(fs.readFileSync(malformedManifestPath, 'utf8'));
    let nestedExtra = 'leaf';
    for (let i = 0; i < 1400; i++) nestedExtra = { nested: nestedExtra };
    malformedManifest.payload.entries[0].unexpected = nestedExtra;
    fs.writeFileSync(malformedManifestPath, JSON.stringify(malformedManifest));
    assert.throws(() => backup.verify(malformed.id), /entri manifest.*tidak valid/i,
      'unknown manifest properties must be rejected before recursive checksum work');
    assert.equal(backup.list().find((item) => item.id === malformed.id).valid, false,
      'backup list must report malformed manifests as invalid');
    fs.appendFileSync(path.join(created.directory, 'core', 'engine.js'), '// tampered\n');
    const modified = backup.verify(created.id);
    assert.equal(modified.status, 'MODIFIED');
    assert.equal(modified.changed.includes('core/engine.js'), true);
    fs.writeFileSync(path.join(created.directory, 'injected.txt'), 'added');
    assert.equal(backup.verify(created.id).added.includes('injected.txt'), true);
    const listedBackups = backup.list();
    assert.equal(listedBackups.length, 2);
    assert.equal(listedBackups.find((item) => item.id === created.id).valid, false,
      'tampered backup must be marked invalid in the dashboard listing');
    assert.equal(listedBackups.find((item) => item.id === malformed.id).valid, false,
      'malformed backup must be marked invalid in the dashboard listing');

    // Portable user-data backup: redact secrets, validate checksum, preview, and safe restore.
    const dataStorage = createStorage({ file: path.join(appData, 'database.json') });
    dataStorage.history.add({ input: '2+2', result: '4', module: 'expression' });
    dataStorage.variables.set('answer', 42);
    dataStorage.settings.set('portable', { theme: 'matrix', apiKey: 'must-not-export', password: 'must-not-export', authToken: 'must-not-export', privateKey: 'must-not-export', token: 'must-not-export', safe: true });
    const dataManager = new UserDataBackupManager({ directory: path.join(appData, 'dashboard-data'), storage: dataStorage });
    const userBackup = dataManager.create();
    assert.ok(fs.existsSync(userBackup.file));
    assert.equal(dataManager.verify(userBackup.file).valid, true);
    assert.equal(dataManager.preview(userBackup.file).counts.history, 1);
    const portableText = fs.readFileSync(userBackup.file, 'utf8');
    assert.equal(portableText.includes('must-not-export'), false, 'secret-like values must be excluded from portable backups');
    assert.throws(() => dataManager.restore(userBackup.file), /--confirm/);
    dataStorage.history.clear();
    dataStorage.variables.set('temporary', 99);
    const restoredData = dataManager.restore(userBackup.file, { confirm: true });
    assert.equal(restoredData.restored, true);
    assert.ok(fs.existsSync(restoredData.rollbackFile));
    assert.equal(dataStorage.history.list().length, 1);
    assert.equal(dataStorage.variables.get('answer'), 42);
    assert.equal(dataStorage.variables.get('temporary'), undefined);
    assert.equal(dataStorage.settings.get('portable').safe, true);
    assert.equal(dataStorage.settings.get('portable').apiKey, undefined);
    assert.equal(dataStorage.settings.get('portable').authToken, undefined);
    assert.equal(dataStorage.settings.get('portable').privateKey, undefined);
    assert.equal(dataStorage.settings.get('portable').token, undefined);
    const rollbackEnvelope = JSON.parse(fs.readFileSync(restoredData.rollbackFile, 'utf8'));
    assert.equal(rollbackEnvelope.purpose, 'local-rollback');
    assert.equal(rollbackEnvelope.includesSecrets, true);
    assert.equal(rollbackEnvelope.payload.database.settings.portable.apiKey, 'must-not-export', 'rollback snapshot must retain local secret fields even though portable backups redact them');

    // Merge restore must preserve local entries and nested settings not present in the portable export.
    const mergeStorage = createStorage({ file: path.join(appData, 'merge-db.json') });
    mergeStorage.variables.set('localOnly', 5);
    mergeStorage.settings.set('profile', { nickname: 'local', color: 'black' });
    const mergeManager = new UserDataBackupManager({ directory: path.join(appData, 'merge-manager'), storage: mergeStorage });
    mergeStorage.variables.set('portableValue', 10);
    mergeStorage.settings.set('profile', { nickname: 'portable', theme: 'matrix' });
    const mergeBackup = mergeManager.create();
    mergeStorage.variables.set('localAfterBackup', 99);
    mergeStorage.settings.set('profile', { color: 'burgundy' });
    mergeManager.restore(mergeBackup.file, { confirm: true, merge: true });
    assert.equal(mergeStorage.variables.get('localOnly'), 5);
    assert.equal(mergeStorage.variables.get('localAfterBackup'), 99);
    assert.equal(mergeStorage.variables.get('portableValue'), 10);
    assert.deepEqual(mergeStorage.settings.get('profile'), { nickname: 'portable', color: 'burgundy', theme: 'matrix' });

    // A backup destination directory may not be a symlink to an unrelated path.
    const linkedDirectory = path.join(appData, 'linked-backups');
    const externalDirectory = path.join(appData, 'external-backups');
    fs.mkdirSync(externalDirectory, { recursive: true });
    try {
      fs.symlinkSync(externalDirectory, linkedDirectory, 'dir');
      assert.throws(() => new UserDataBackupManager({ directory: linkedDirectory, storage: dataStorage }), /direktori reguler yang aman/i);
    } catch (error) {
      if (error.code !== 'EPERM' && error.code !== 'EACCES' && error.code !== 'ENOTSUP') throw error;
    }

    const malicious = JSON.parse('{"__proto__":{"polluted":true},"version":1}');
    const redacted = require('../../dashboard/user-data-backup').redactSecrets(malicious);
    assert.equal(Object.getPrototypeOf(redacted), null, 'redaction must not create a user-controlled object prototype');
    const maliciousValidation = require('../../storage/validator').validate(redacted);
    assert.equal(maliciousValidation.valid, false);
    assert.ok(maliciousValidation.errors.some((item) => /properti berbahaya/.test(item)));

    const tamperedFile = path.join(appData, 'tampered.zcbak.json');
    const tamperedEnvelope = JSON.parse(fs.readFileSync(userBackup.file, 'utf8'));
    tamperedEnvelope.payload.database.history[0].result = 'tampered';
    fs.writeFileSync(tamperedFile, JSON.stringify(tamperedEnvelope));
    assert.throws(() => dataManager.verify(tamperedFile), /Checksum/);
    let deepBackupValue = 'leaf';
    for (let i = 0; i < 1400; i++) deepBackupValue = { nested: deepBackupValue };
    const deepBackupFile = path.join(appData, 'deep.zcbak.json');
    fs.writeFileSync(deepBackupFile, JSON.stringify({
      schema: 'Z-CALC-USER-DATA', schemaVersion: 1, appVersion: '6.2.0', createdAt: new Date().toISOString(),
      payload: { database: { version: 1, settings: { nested: deepBackupValue } } },
      checksum: `sha256:${'0'.repeat(64)}`,
    }));
    assert.throws(() => dataManager.verify(deepBackupFile), /terlalu dalam/i,
      'deep backup payloads must be rejected before recursive checksum canonicalization');
    let deepUnknownValue = 'leaf';
    for (let i = 0; i < 1400; i++) deepUnknownValue = { nested: deepUnknownValue };
    const deepUnknownBackupFile = path.join(appData, 'deep-unknown.zcbak.json');
    fs.writeFileSync(deepUnknownBackupFile, JSON.stringify({
      schema: 'Z-CALC-USER-DATA', schemaVersion: 1, appVersion: '6.2.0',
      createdAt: new Date().toISOString(),
      payload: { database: { version: 1, history: [], recent: [], variables: {}, settings: {}, session: {} }, unexpected: deepUnknownValue },
      checksum: `sha256:${'0'.repeat(64)}`,
    }));
    assert.throws(() => dataManager.verify(deepUnknownBackupFile), /format atau versi backup/i,
      'unknown nested payload properties must be rejected before checksum canonicalization');
    const listedTamper = path.join(dataManager.backups, 'zcalc-user-data-tampered.zcbak.json');
    fs.writeFileSync(listedTamper, JSON.stringify(tamperedEnvelope));
    assert.equal(dataManager.list().find((item) => item.file === listedTamper).invalid, true,
      'backup list/doctor must flag a parseable file with an invalid checksum');

    // CLI dashboard controls: module routing and AI plugin/tool registry.
    const settingsMap = new Map();
    const mockStorage = { settings: {
      get: (key, fallback) => settingsMap.has(key) ? settingsMap.get(key) : fallback,
      set: (key, value) => { settingsMap.set(key, value); return value; },
    } };
    const modules = [{ name: 'Matematika', file: 'matematika.js' }, { name: 'Fisika', file: 'fisika.js' }];
    const activeModules = [...modules];
    const toolRegistry = new ToolRegistry().register({ name: 'calculator.solve', description: 'test', parameters: { type: 'object' }, execute: () => ({ ok: true }) });
    const dashboardAiConfig = new AIConfig(mockStorage, path.join(appData, 'dashboard-controller-data'));
    const dashboard = new CalcDashboard({
      root: project, directory: path.join(appData, 'dashboard-controller'), dataDir: appData,
      aiConfig: dashboardAiConfig,
      storage: mockStorage, aiBrain: { registry: toolRegistry }, allModules: modules, moduleRegistry: activeModules,
      out: () => {},
    });
    assert.match(dashboard.setSetting('module.fisika', 'off'), /OFF/);
    assert.deepEqual(activeModules.map((item) => item.file), ['matematika.js']);
    assert.deepEqual(settingsMap.get('calcDashboardDisabledModules'), ['fisika.js']);
    assert.match(dashboard.setSetting('module.fisika', 'on'), /ON/);
    assert.equal(activeModules.length, 2);
    assert.match(dashboard.setSetting('module.fisika', 'off'), /OFF/);
    assert.throws(() => dashboard.setSetting('module.matematika', 'off'), /Minimal satu modul harus tetap aktif/,
      'the settings service must reject disabling the last active module');
    assert.deepEqual(activeModules.map((item) => item.file), ['matematika.js']);
    assert.deepEqual(settingsMap.get('calcDashboardDisabledModules'), ['fisika.js'],
      'a rejected last-module toggle must not persist the rejected state');
    assert.match(dashboard.setSetting('module.fisika', 'on'), /ON/);
    assert.equal(activeModules.length, 2);
    assert.match(dashboard.setSetting('ai', 'off'), /OFF/);
    assert.equal(dashboardAiConfig.status().enabled, false, 'AI toggle must use the persisted AIConfig service');
    assert.match(dashboard.setSetting('ai', 'on'), /ON/);
    assert.equal(dashboardAiConfig.status().enabled, true);
    assert.match(dashboard.setSetting('metrics', 'off'), /OFF/);
    assert.equal(dashboard.metrics.enabled, false);
    assert.equal(settingsMap.get('calcDashboardMetricsEnabled'), false);
    assert.match(dashboard.setSetting('metrics', 'on'), /ON/);
    assert.equal(dashboard.metrics.enabled, true);
    assert.match(dashboard.setSetting('plugin.calculator.solve', 'off'), /OFF/);
    assert.equal(toolRegistry.schemas().length, 0);
    assert.equal(toolRegistry.get('calculator_solve'), undefined);
    assert.deepEqual(settingsMap.get('calcDashboardDisabledTools'), ['calculator.solve']);
    assert.match(dashboard.setSetting('plugin.calculator_solve', 'on'), /ON/);
    assert.equal(toolRegistry.schemas().length, 1);

    // Full diagnostics must work against a real database and classify an uninitialized Guardian as informational.
    const diagnosticsStorage = createStorage({ file: path.join(appData, 'diagnostics-db.json') });
    const diagnosticsAi = new AIConfig(diagnosticsStorage, path.join(appData, 'diagnostics-data'));
    const diagnosticsDashboard = new CalcDashboard({
      root: project, directory: path.join(appData, 'diagnostics-dashboard'),
      guardianKeyDir: path.join(appData, 'diagnostics-guardian'),
      dataDir: path.dirname(path.join(appData, 'diagnostics-db.json')),
      aiConfig: diagnosticsAi, storage: diagnosticsStorage,
      aiBrain: { registry: toolRegistry }, allModules: modules, moduleRegistry: activeModules,
      out: () => {},
    });
    const diagnosticResult = await diagnosticsDashboard.doctor({ full: true });
    assert.equal(diagnosticResult.summary.failed, 0, JSON.stringify(diagnosticResult.checks.filter(item => item.status === 'FAIL')));
    assert.ok(diagnosticResult.checks.some(item => item.name === 'Database schema' && item.status === 'PASS'));
    assert.ok(diagnosticResult.checks.some(item => item.name === 'Integrity Guardian' && item.status === 'INFO'));

    diagnosticsStorage.settings.set('angka', 'invalid-format');
    diagnosticsStorage.settings.set('angle', 'gradians');
    diagnosticsStorage.settings.set('theme', 'unknown-theme');
    fs.writeFileSync(path.join(diagnosticsDashboard.userDataBackups.backups, 'zcalc-user-data-broken.zcbak.json'), '{broken');
    const corruptedDiagnostics = await diagnosticsDashboard.doctor({ full: true });
    assert.equal(corruptedDiagnostics.checks.find(item => item.name === 'Number format').status, 'FAIL');
    assert.equal(corruptedDiagnostics.checks.find(item => item.name === 'Angle mode').status, 'FAIL');
    assert.equal(corruptedDiagnostics.checks.find(item => item.name === 'Terminal theme').status, 'FAIL');
    assert.equal(corruptedDiagnostics.checks.find(item => item.name === 'User-data backups').status, 'WARN');

    const entriesA = [
      { path: 'a.js', size: 1, sha256: 'a'.repeat(64) },
      { path: 'b.js', size: 2, sha256: 'b'.repeat(64) },
    ];
    assert.equal(merkleRoot(entriesA), merkleRoot([...entriesA].reverse()));
    assert.notEqual(merkleRoot(entriesA), merkleRoot([{ ...entriesA[0], size: 3 }, entriesA[1]]));

    // Provider traffic instrumentation is additive and never changes response shape.
    const oldFetch = global.fetch;
    let trafficEvent;
    global.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'ok' } }], usage: { prompt_tokens: 2, completion_tokens: 1, total_tokens: 3 } }), { status: 200, headers: { 'content-type': 'application/json' } });
    try {
      const config = { all: () => ({ timeoutMs: 5000, endpoint: 'https://api.example.test/v1/chat/completions', model: 'mock', temperature: 0, maxTokens: 32 }) };
      const provider = new OpenAICompatibleProvider(config, (event) => { trafficEvent = event; });
      const message = await provider.chat([{ role: 'user', content: 'hello' }], [], 'mock-api-key-123');
      assert.equal(message.content, 'ok');
      assert.equal(message._usage.totalTokens, 3);
      assert.ok(trafficEvent.requestBytes > 0);
      assert.ok(trafficEvent.responseBytes > 0);
      assert.equal(trafficEvent.status, 200);
      assert.equal(trafficEvent.ok, true);
    } finally { global.fetch = oldFetch; }
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
};
