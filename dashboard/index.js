'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Guardian = require('../integrity/guardian');
const { DashboardAuth } = require('./auth');
const { DashboardMetrics } = require('./metrics');
const { SecurityAuditLog } = require('./audit');
const { TrustedBackupManager } = require('./backup');
const { UserDataBackupManager } = require('./user-data-backup');
const config = require('../config');
const DatabaseValidator = require('../storage/validator');

function countFiles(directory, max = 10000) {
  let count = 0;
  const walk = (dir) => {
    let children;
    try { children = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const child of children) {
      if (count >= max) return;
      if (child.isSymbolicLink()) continue;
      const full = path.join(dir, child.name);
      if (child.isDirectory()) walk(full);
      else if (child.isFile()) count++;
    }
  };
  walk(directory);
  return count;
}

function formatBytes(value) {
  const n = Math.max(0, Number(value) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(2)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

class CalcDashboard {
  constructor({ root, directory, dataDir, aiConfig, storage, aiBrain, metrics = null, allModules = [], moduleRegistry = [], out, paint, setTheme, getTheme, guardianKeyDir = null }) {
    this.root = path.resolve(root);
    this.guardianKeyDir = guardianKeyDir ? path.resolve(guardianKeyDir) : null;
    this.directory = path.resolve(directory);
    this.dataDir = path.resolve(dataDir);
    this.aiConfig = aiConfig;
    this.storage = storage;
    this.aiBrain = aiBrain;
    this.allModules = Array.isArray(allModules) ? allModules : [];
    this.moduleRegistry = Array.isArray(moduleRegistry) ? moduleRegistry : [];
    this.out = typeof out === 'function' ? out : console.log;
    this.paint = typeof paint === 'function' ? paint : ((_color, text) => text);
    this.setTheme = typeof setTheme === 'function' ? setTheme : (() => false);
    this.getTheme = typeof getTheme === 'function' ? getTheme : (() => 'neon');
    this.auth = new DashboardAuth(this.directory);
    const metricsEnabled = this.storage.settings.get('calcDashboardMetricsEnabled', true) !== false;
    this.metrics = metrics || new DashboardMetrics(this.directory, { enabled: metricsEnabled });
    this.audit = new SecurityAuditLog(this.directory);
    this.backups = new TrustedBackupManager({ root: this.root, directory: this.directory });
    this.userDataBackups = this.storage && this.storage.db ? new UserDataBackupManager({ directory: this.directory, storage: this.storage }) : null;
    this._watchStop = null;
  }

  _line(label, value, color = 'secondary') {
    this.out(`  ${label.padEnd(20)} ${this.paint(color, String(value))}`);
  }

  async overview(username) {
    let guardian;
    try { guardian = await Guardian.status({ root: this.root, ...(this.guardianKeyDir ? { keyDir: this.guardianKeyDir } : {}) }); }
    catch (error) { guardian = { initialized: false, trustStatus: 'ERROR', valid: false, reason: error.message }; }
    const ai = this.aiConfig.status();
    const metrics = this.metrics.snapshot();
    const memory = process.memoryUsage();
    const storageFiles = countFiles(this.dataDir);
    const moduleFiles = countFiles(path.join(this.root, 'modules'));
    const activeModuleCount = this.moduleRegistry.length;
    const totalModuleCount = this.allModules.length || moduleFiles;
    const coreFiles = countFiles(path.join(this.root, 'core'));
    const pluginTools = this.aiBrain && this.aiBrain.registry && typeof this.aiBrain.registry.schemas === 'function' ? this.aiBrain.registry.schemas().length : 0;
    const totalPluginTools = this.aiBrain && this.aiBrain.registry && typeof this.aiBrain.registry.listAll === 'function' ? this.aiBrain.registry.listAll().length : pluginTools;
    const backupList = this.backups.list();
    const statuses = {
      core: guardian.initialized ? (guardian.valid ? 'SECURE' : guardian.trustStatus || 'CHECK') : 'NOT INITIALIZED',
      modules: activeModuleCount ? 'ONLINE' : 'MISSING',
      ai: ai.enabled ? (ai.apiKeyConfigured ? 'READY' : 'KEY REQUIRED') : 'OFF',
      storage: fs.existsSync(this.dataDir) ? 'ONLINE' : 'MISSING',
      plugins: pluginTools ? 'REGISTERED' : 'NO TOOLS',
    };
    const boxLine = (text, color = 'text') => this.out(this.paint(color, `║  ${String(text).slice(0, 66).padEnd(66)}║`));
    this.out('');
    this.out(this.paint('primary', '╔══════════════════════════════════════════════════════════════════════╗'));
    boxLine(`◈ Z-CALC // CALC DASHBOARD  •  V${require('../package.json').version}`, 'primary');
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    boxLine(`OPERATOR: ${String(username).slice(0, 24)}    SYSTEM: ${os.platform().toUpperCase()} / ${os.arch()}`, 'secondary');
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    boxLine('SYSTEM MATRIX', 'accent');
    const rows = [
      ['CORE ENGINE', statuses.core],
      ['MODULES', `${statuses.modules} · ${activeModuleCount}/${totalModuleCount} active`],
      ['AI BRAIN', `${statuses.ai} · ${ai.provider}/${ai.model}`],
      ['STORAGE', `${statuses.storage} · ${storageFiles} files`],
      ['PLUGIN / AI TOOLS', `${statuses.plugins} · ${pluginTools}/${totalPluginTools} enabled`],
    ];
    for (const [label, value] of rows) boxLine(`${label.padEnd(20)} ${value}`);
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    boxLine('AI TOKEN & API TRAFFIC', 'accent');
    boxLine(`AI usage reports: ${metrics.ai.requests}   Prompt: ${metrics.ai.promptTokens}   Completion: ${metrics.ai.completionTokens}`);
    boxLine(`Total tokens: ${metrics.ai.totalTokens}   HTTP requests: ${metrics.traffic.requests}   Failed: ${metrics.traffic.failedRequests}`);
    boxLine(`API body bytes: ${formatBytes(metrics.traffic.totalBytes)}   TX: ${formatBytes(metrics.traffic.requestBytes)}   RX: ${formatBytes(metrics.traffic.responseBytes)}`);
    boxLine(`Average API latency: ${metrics.traffic.averageLatencyMs} ms   Telemetry: ${metrics.enabled ? 'ON' : 'OFF'}   Last: ${metrics.traffic.lastAt || 'n/a'}`);
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    const languageMetrics = metrics.language || {};
    boxLine('LOCAL LANGUAGE & FALLBACK', 'accent');
    boxLine(`Inputs: ${languageMetrics.inputs || 0}   Local resolved: ${languageMetrics.localResolved || 0}   Clarifications: ${languageMetrics.localClarifications || 0}`);
    boxLine(`Unresolved: ${languageMetrics.localUnresolved || 0}   AI fallbacks: ${languageMetrics.aiFallbacks || 0}   Provider unavailable: ${languageMetrics.providerUnavailable || 0}`);
    const reasonCounts = Object.entries(languageMetrics.reasons || {}).filter(([, count]) => count > 0).map(([reason, count]) => `${reason}:${count}`).join('  ');
    const fallbackCounts = Object.entries(languageMetrics.fallbackReasons || {}).filter(([, count]) => count > 0).map(([reason, count]) => `${reason}:${count}`).join('  ');
    if (reasonCounts) boxLine(`Local reasons: ${reasonCounts}`);
    if (fallbackCounts) boxLine(`Fallback reasons: ${fallbackCounts}`);
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    boxLine('RUNTIME TELEMETRY', 'accent');
    boxLine(`Memory RSS: ${formatBytes(memory.rss)}   Heap: ${formatBytes(memory.heapUsed)}   Uptime: ${Math.floor(process.uptime())}s`);
    boxLine(`Core files: ${coreFiles}   Backups: ${backupList.length}   Theme: ${this.getTheme()}`);
    boxLine(`Guardian: ${guardian.trustStatus || 'NOT INITIALIZED'}   Merkle: ${guardian.merkleRoot || 'n/a'}`);
    this.out(this.paint('primary', '╠══════════════════════════════════════════════════════════════════════╣'));
    boxLine('COMMANDS: status · settings · security · backup · watch · logout', 'secondary');
    this.out(this.paint('primary', '╚══════════════════════════════════════════════════════════════════════╝'));
    if (guardian.reason) this.out(this.paint('yellow', `  Guardian: ${guardian.reason}`));
    this.out(this.paint('secondary', '  Catatan: traffic mengukur request/response AI API yang melewati provider Z-CALC.'));
    return { guardian, ai, metrics, memory, statuses, coreFiles, moduleFiles, activeModuleCount, totalModuleCount, storageFiles, pluginTools, totalPluginTools, backupCount: backupList.length };
  }

  async doctor({ full = false } = {}) {
    const checks = [];
    const add = (name, ok, detail, status = null) => checks.push({ name, status: status || (ok ? 'PASS' : 'FAIL'), detail: String(detail || '') });
    const runtime = config.runtime;
    const nodeOk = runtime.nodeMajor >= runtime.minimumNodeMajor;
    add('Node.js runtime', nodeOk, `${runtime.nodeVersion} · minimum ${runtime.minimumNodeMajor}.x`);
    add('Platform', true, `${process.platform}/${process.arch}`, 'INFO');
    add('Package version', Boolean(config.get().app.version), `Z-CALC ${config.get().app.version}`);
    let dataDirectoryOk = false;
    let dataDirectorySymlink = false;
    try {
      const dataStat = fs.lstatSync(this.dataDir);
      dataDirectorySymlink = dataStat.isSymbolicLink();
      dataDirectoryOk = dataStat.isDirectory() && !dataDirectorySymlink;
    } catch {}
    add('Data directory', dataDirectoryOk, this.dataDir, dataDirectorySymlink ? 'WARN' : null);

    let dbCheck;
    try { dbCheck = DatabaseValidator.validate(this.storage.db.data); }
    catch (error) { dbCheck = { valid: false, errors: [error.message] }; }
    add('Database schema', Boolean(dbCheck && dbCheck.valid), dbCheck && dbCheck.valid ? 'Schema valid' : (dbCheck.errors || ['Unknown database error']).join('; '));
    const migration = this.storage.db.migration;
    if (migration && migration.attempted) {
      const detail = `${migration.migrated.length} file migrated · ${migration.preserved.length} destination file(s) preserved · ${migration.skipped.length} skipped`;
      add('Legacy data migration', migration.skipped.length === 0, detail,
        migration.skipped.length ? 'WARN' : (migration.migrated.length ? 'PASS' : 'INFO'));
    } else {
      add('Legacy data migration', true, 'No pending package-local migration', 'INFO');
    }
    const recovery = this.storage.db.lastRecovery;
    add('Database recovery', !recovery, recovery ? `${recovery.message} · preserved at ${recovery.backup}` : 'No automatic recovery required', recovery ? 'WARN' : 'INFO');

    const moduleNames = this.moduleRegistry.map((item) => item.file || item.name).filter(Boolean);
    const uniqueModules = new Set(moduleNames);
    add('Module registry', moduleNames.length > 0 && uniqueModules.size === moduleNames.length, `${moduleNames.length} aktif · ${this.allModules.length} tersedia`);

    const language = this.storage.settings.get('lang', 'id');
    const numberFormat = this.storage.settings.get('angka', 'id');
    const angleMode = this.storage.settings.get('angle', 'deg');
    const themeName = this.storage.settings.get('theme', 'neon');
    add('Language routing', ['id', 'en'].includes(language), language);
    add('Number format', ['id', 'en'].includes(numberFormat), numberFormat);
    add('Angle mode', ['deg', 'rad'].includes(angleMode), angleMode);
    add('Terminal theme', Boolean(config.theme.THEMES[themeName]), themeName);
    const safeDirectory = (directory) => {
      try { const stat = fs.lstatSync(directory); return stat.isDirectory() && !stat.isSymbolicLink(); }
      catch { return false; }
    };
    const backupDirectoriesOk = safeDirectory(this.backups.backups) && Boolean(this.userDataBackups && safeDirectory(this.userDataBackups.backups));
    add('Backup directories', backupDirectoriesOk, 'Source backup dan user-data backup tersedia dan bukan symlink');

    try {
      const guardian = await Guardian.status({ root: this.root, ...(this.guardianKeyDir ? { keyDir: this.guardianKeyDir } : {}) });
      add('Integrity Guardian', !guardian.initialized || guardian.valid, guardian.initialized ? (guardian.reason || guardian.trustStatus) : 'Belum diinisialisasi; baseline opsional untuk instalasi baru', guardian.initialized ? (guardian.valid ? 'PASS' : 'WARN') : 'INFO');
    } catch (error) { add('Integrity Guardian', false, error.message, 'WARN'); }

    const ai = this.aiConfig.status();
    const aiDetail = ai.enabled
      ? (ai.apiKeyStatus === 'invalid' ? `Enabled · ${ai.provider}/${ai.model} · API key file invalid: ${ai.apiKeyError}` : ai.apiKeyConfigured ? `Enabled · ${ai.provider}/${ai.model} · key configured` : `Enabled · ${ai.provider}/${ai.model} · key not configured`)
      : 'Disabled; local engine tetap tersedia';
    add('AI Brain', ai.apiKeyStatus !== 'invalid', aiDetail, ai.apiKeyStatus === 'invalid' ? 'WARN' : 'INFO');
    if (full) {
      const mem = process.memoryUsage();
      add('Memory', true, `RSS ${Math.round(mem.rss / 1024 / 1024)} MB · heap ${Math.round(mem.heapUsed / 1024 / 1024)} MB`, 'INFO');
      let permissions = 'data directory unavailable';
      try { permissions = process.platform === 'win32' ? 'POSIX permission bits not evaluated on Windows' : `data directory mode ${(fs.statSync(this.dataDir).mode & 0o777).toString(8)}`; } catch {}
      add('Storage permissions', dataDirectoryOk, permissions, dataDirectoryOk ? 'INFO' : 'WARN');
      const userBackupList = this.userDataBackups ? this.userDataBackups.list() : [];
      const invalidUserBackups = userBackupList.filter((item) => item.invalid).length;
      const backupStatus = invalidUserBackups ? 'WARN' : userBackupList.length ? 'PASS' : 'INFO';
      add('User-data backups', invalidUserBackups === 0, `${userBackupList.length} local backup(s) · ${invalidUserBackups} invalid`, backupStatus);
    }

    const failed = checks.filter((item) => item.status === 'FAIL').length;
    const warned = checks.filter((item) => item.status === 'WARN').length;
    this.out(this.paint('primary', `Z-CALC SYSTEM DIAGNOSTICS${full ? ' // FULL' : ''}`));
    for (const item of checks) {
      const color = item.status === 'PASS' ? 'accent' : item.status === 'FAIL' ? 'yellow' : 'secondary';
      this.out(`  ${this.paint(color, item.status.padEnd(5))} ${item.name.padEnd(23)} ${item.detail}`);
    }
    this.out(`  Summary: ${checks.length - failed - warned} passed/info · ${warned} warning · ${failed} failed`);
    return { checks, summary: { total: checks.length, failed, warned, ok: failed === 0 } };
  }

  dataBackup(action, filePath, options = {}) {
    if (!this.userDataBackups) throw new Error('User-data backup membutuhkan storage database aktif.');
    if (action === 'backup' || action === 'create') return this.userDataBackups.create();
    if (action === 'list') return this.userDataBackups.list();
    if (action === 'export') return this.userDataBackups.exportTo(filePath);
    if (action === 'verify') return this.userDataBackups.verify(filePath);
    if (action === 'preview') return this.userDataBackups.preview(filePath);
    if (action === 'restore' || action === 'import') return this.userDataBackups.restore(filePath, options);
    throw new Error('Gunakan data backup|list|export <file>|verify <file>|preview <file>|restore <file> --confirm [--merge].');
  }

  showSettings() {
    const ai = this.aiConfig.status();
    const metrics = this.metrics.snapshot();
    this.out(this.paint('primary', 'CALC DASHBOARD // SYSTEM SETTINGS'));
    this._line('AI Brain', ai.enabled ? 'ON' : 'OFF', ai.enabled ? 'accent' : 'yellow');
    this._line('Provider', ai.provider);
    this._line('Model', ai.model);
    this._line('Max tokens', ai.maxTokens);
    this._line('Timeout', `${ai.timeoutMs} ms`);
    this._line('Metrics', metrics.enabled ? 'ON' : 'OFF', metrics.enabled ? 'accent' : 'yellow');
    this._line('Terminal theme', this.getTheme());
    const savedDisabledModules = this.storage.settings.get('calcDashboardDisabledModules', []);
    const disabledModules = new Set(Array.isArray(savedDisabledModules) ? savedDisabledModules : []);
    const moduleRows = this.allModules.map((module) => `${module.file}: ${disabledModules.has(module.file) ? 'OFF' : 'ON'}`);
    if (moduleRows.length) {
      this._line('Modules', `${this.moduleRegistry.length}/${this.allModules.length} active`);
      for (const row of moduleRows) this.out(`    ${row}`);
    }
    const toolRows = this.aiBrain && this.aiBrain.registry && typeof this.aiBrain.registry.listAll === 'function'
      ? this.aiBrain.registry.listAll().map((tool) => `${tool.name}: ${this.aiBrain.registry.isEnabled(tool.name) ? 'ON' : 'OFF'}`) : [];
    if (toolRows.length) {
      this._line('AI tools', `${toolRows.filter((row) => row.endsWith('ON')).length}/${toolRows.length} active`);
      for (const row of toolRows) this.out(`    ${row}`);
    }
    this.out('');
    this.out('  calc-dashboard set ai on|off');
    this.out('  calc-dashboard set module.<nama-file> on|off');
    this.out('  calc-dashboard set plugin.<tool-name> on|off');
    this.out('  calc-dashboard set ai.provider <provider>');
    this.out('  calc-dashboard set ai.model <model-id>');
    this.out('  calc-dashboard set ai.max_tokens <64-16000>');
    this.out('  calc-dashboard set ai.timeout <1000-300000>');
    this.out('  calc-dashboard set theme <neon|matrix|sunset|mono|halloween|christmas>');
    this.out('  calc-dashboard set metrics on|off');
    this.out('  calc-dashboard set guardian.interval <2-3600>');
  }

  setSetting(key, value) {
    const k = String(key || '').toLowerCase();
    const v = String(value || '').trim();
    if (!v) throw new Error('Nilai pengaturan tidak boleh kosong.');
    if (k.startsWith('module.')) {
      if (!['on', 'off'].includes(v.toLowerCase())) throw new Error('Gunakan: calc-dashboard set module.<nama-file> on|off');
      const wanted = k.slice('module.'.length).replace(/\.js$/i, '');
      const module = this.allModules.find((item) => String(item.file || '').replace(/\.js$/i, '').toLowerCase() === wanted || String(item.name || '').toLowerCase() === wanted);
      if (!module) throw new Error(`Modul tidak ditemukan: ${wanted}. Lihat daftar melalui help atau modules.`);
      const previousDisabled = this.storage.settings.get('calcDashboardDisabledModules', []);
      const disabled = new Set(Array.isArray(previousDisabled) ? previousDisabled : []);
      if (v.toLowerCase() === 'off') disabled.add(module.file); else disabled.delete(module.file);
      const next = this.allModules.filter((item) => !disabled.has(item.file));
      if (!next.length) throw new Error('Minimal satu modul harus tetap aktif.');
      this.storage.settings.set('calcDashboardDisabledModules', [...disabled]);
      this.moduleRegistry.splice(0, this.moduleRegistry.length, ...next);
      this.audit.add('setting.module', { status: v.toLowerCase(), reason: module.file });
      return `Modul ${module.file} ${v.toUpperCase()}.`;
    }
    if (k.startsWith('plugin.') || k.startsWith('tool.')) {
      if (!['on', 'off'].includes(v.toLowerCase())) throw new Error('Gunakan: calc-dashboard set plugin.<tool-name> on|off');
      const toolName = k.slice(k.indexOf('.') + 1);
      if (!this.aiBrain || !this.aiBrain.registry || typeof this.aiBrain.registry.setEnabled !== 'function') throw new Error('Tool registry tidak tersedia.');
      const enabled = v.toLowerCase() === 'on';
      const canonicalToolName = this.aiBrain.registry.canonicalName(toolName);
      this.aiBrain.registry.setEnabled(canonicalToolName, enabled);
      const previousDisabled = this.storage.settings.get('calcDashboardDisabledTools', []);
      const disabled = new Set(Array.isArray(previousDisabled) ? previousDisabled : []);
      if (enabled) disabled.delete(canonicalToolName); else disabled.add(canonicalToolName);
      this.storage.settings.set('calcDashboardDisabledTools', [...disabled]);
      this.audit.add('setting.plugin-tool', { status: v.toLowerCase(), reason: toolName });
      return `AI tool ${toolName} ${v.toUpperCase()}.`;
    }
    if (k === 'ai') {
      if (!['on', 'off'].includes(v.toLowerCase())) throw new Error('Gunakan: calc-dashboard set ai on|off');
      this.aiConfig.set('enabled', v.toLowerCase() === 'on');
      this.audit.add('setting.ai', { status: v.toLowerCase() });
      return `AI Brain ${v.toUpperCase()}.`;
    }
    if (k === 'ai.provider') { this.aiConfig.set('provider', v); this.audit.add('setting.ai-provider'); return `AI provider diubah: ${v}`; }
    if (k === 'ai.model') { this.aiConfig.set('model', v); this.audit.add('setting.ai-model'); return 'AI model diperbarui.'; }
    if (k === 'ai.max_tokens') { this.aiConfig.set('maxTokens', Number(v)); this.audit.add('setting.ai-max-tokens'); return `Max tokens: ${Number(v)}`; }
    if (k === 'ai.timeout') { this.aiConfig.set('timeoutMs', Number(v)); this.audit.add('setting.ai-timeout'); return `AI timeout: ${Number(v)} ms`; }
    if (k === 'metrics') {
      if (!['on', 'off'].includes(v.toLowerCase())) throw new Error('Gunakan: calc-dashboard set metrics on|off');
      const enabled = v.toLowerCase() === 'on';
      this.metrics.setEnabled(enabled);
      this.storage.settings.set('calcDashboardMetricsEnabled', enabled);
      this.audit.add('setting.metrics', { status: v.toLowerCase() });
      return `Metrics ${v.toUpperCase()}.`;
    }
    if (k === 'guardian.interval') {
      const interval = Number(v);
      if (!Number.isInteger(interval) || interval < 2 || interval > 3600) throw new Error('Guardian interval harus 2–3600 detik.');
      this.storage.settings.set('calcDashboardGuardianInterval', interval);
      this.audit.add('setting.guardian-interval', { count: interval });
      return `Guardian watch interval: ${interval} detik`;
    }
    if (k === 'theme') {
      if (!this.setTheme(v)) throw new Error('Tema tersedia: neon, matrix, sunset, mono, halloween, christmas.');
      this.storage.settings.set('theme', v);
      this.audit.add('setting.theme', { status: v });
      return `Tema dashboard: ${v}`;
    }
    throw new Error(`Pengaturan tidak dikenal: ${k}`);
  }

  showSecurity(limit = 20) {
    this.out(this.paint('primary', 'CALC DASHBOARD // SECURITY EVENT LOG'));
    const rows = this.audit.list(limit);
    if (!rows.length) return this.out('  Belum ada event keamanan yang tercatat.');
    for (const row of rows) this.out(`  ${row.timestamp}  ${row.event}${row.status ? `  ${row.status}` : ''}${row.reason ? `  ${row.reason}` : ''}`);
  }

  backup(action, id) {
    if (action === 'create') {
      const result = this.backups.create();
      this.audit.add('backup.created', { id: result.id, count: result.fileCount });
      return result;
    }
    if (action === 'list') return this.backups.list();
    if (action === 'verify') {
      const result = this.backups.verify(id);
      this.audit.add('backup.verified', { id, status: result.status });
      return result;
    }
    throw new Error('Gunakan backup create, backup list, atau backup verify <id>.');
  }

  stopWatch() {
    if (!this._watchStop) return false;
    this._watchStop();
    return true;
  }

  async watch(intervalSeconds = 5, onTick = this.out) {
    const interval = Number(intervalSeconds);
    if (!Number.isInteger(interval) || interval < 2 || interval > 3600) throw new Error('Interval watch harus 2–3600 detik.');
    let stopped = false;
    let timer = null;
    let wake = null;
    const stop = () => { stopped = true; if (timer) clearTimeout(timer); if (wake) wake(); };
    this._watchStop = stop;
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    const onInput = (chunk) => {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      if (bytes.includes(3)) stop(); // Ctrl+C byte when readline is paused.
    };
    let changedRawMode = false;
    if (process.stdin.isTTY && typeof process.stdin.setRawMode === 'function') {
      if (!process.stdin.isRaw) { process.stdin.setRawMode(true); changedRawMode = true; }
      process.stdin.on('data', onInput);
      process.stdin.resume();
    }
    onTick(`Calc Dashboard Watch aktif · ${interval}s · Ctrl+C untuk berhenti.`);
    try {
      while (!stopped) {
        const status = await Guardian.status({ root: this.root, ...(this.guardianKeyDir ? { keyDir: this.guardianKeyDir } : {}) });
        const memory = process.memoryUsage();
        const stamp = new Date().toISOString();
        onTick(`${stamp} · Guardian ${status.trustStatus || (status.initialized ? 'UNKNOWN' : 'NOT INITIALIZED')} · RSS ${formatBytes(memory.rss)} · heap ${formatBytes(memory.heapUsed)}`);
        if (!status.valid) this.audit.add('guardian.alert', { status: status.trustStatus || 'INVALID', reason: 'integrity-check-failed' });
        if (stopped) break;
        await new Promise((resolve) => { wake = resolve; timer = setTimeout(() => { timer = null; wake = null; resolve(); }, interval * 1000); });
      }
    } finally {
      if (timer) clearTimeout(timer);
      process.removeListener('SIGINT', stop);
      process.removeListener('SIGTERM', stop);
      process.stdin.removeListener('data', onInput);
      if (changedRawMode && process.stdin.isTTY && typeof process.stdin.setRawMode === 'function') process.stdin.setRawMode(false);
      this._watchStop = null;
    }
    onTick('Calc Dashboard Watch dihentikan.');
  }
}

module.exports = { CalcDashboard, formatBytes, countFiles };
