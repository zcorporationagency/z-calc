'use strict';

const os = require('node:os');
const { formatBytes } = require('../index');

const MENU_ITEMS = Object.freeze([
  { id: 'overview', label: 'Overview', shortcut: '1' },
  { id: 'science', label: 'Scientific Engine', shortcut: '2' },
  { id: 'electronics', label: 'Electronics Lab', shortcut: '3' },
  { id: 'ai', label: 'AI & Language', shortcut: '4' },
  { id: 'database', label: 'Database Manager', shortcut: '5' },
  { id: 'modules', label: 'Module Manager', shortcut: '6' },
  { id: 'monitoring', label: 'System Monitoring', shortcut: '7' },
  { id: 'security', label: 'Security', shortcut: '8' },
  { id: 'settings', label: 'Settings', shortcut: '9' },
]);


function countRecords(value) {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === 'object') return Object.keys(value).length;
  return 0;
}

function getModuleState(dashboard, module) {
  const disabled = dashboard.storage.settings.get('calcDashboardDisabledModules', []);
  return !(Array.isArray(disabled) && disabled.includes(module.file));
}

function buildModuleRows(dashboard) {
  return dashboard.allModules.map((module) => ({
    module,
    enabled: getModuleState(dashboard, module),
    label: module.name || module.file || 'Unnamed module',
    file: module.file || '-',
    description: module.description || 'No description',
    formulaCount: Object.keys(module.formulas || {}).length,
  }));
}

function getElectronicsModule(dashboard) {
  return dashboard.allModules.find((module) => /elektron/i.test(`${module.name || ''} ${module.file || ''}`));
}

function getScienceModules(dashboard) {
  return dashboard.allModules.filter((module) => /matemat|fisika|kimia|elektr|engineering|mekanik|optik|gelombang/i.test(`${module.name || ''} ${module.file || ''} ${module.description || ''}`));
}

async function safeOverview(dashboard, username) {
  const previousOut = dashboard.out;
  dashboard.out = () => {};
  try { return await dashboard.overview(username); }
  finally { dashboard.out = previousOut; }
}

async function getPageModel(id, dashboard, username) {
  if (id === 'overview') {
    const state = await safeOverview(dashboard, username);
    return {
      title: 'SYSTEM OVERVIEW',
      subtitle: `Operator ${username} · ${os.platform()} / ${os.arch()}`,
      rows: [
        { section: 'SYSTEM MATRIX' },
        { text: `Core engine       ${state.statuses.core}`, tone: state.statuses.core === 'SECURE' ? 'green' : 'yellow' },
        { text: `Modules           ${state.activeModuleCount}/${state.totalModuleCount} active`, tone: 'cyan' },
        { text: `AI Brain          ${state.statuses.ai} · ${state.ai.provider}/${state.ai.model}`, tone: state.ai.enabled ? 'green' : 'dim' },
        { text: `Storage           ${state.statuses.storage} · ${state.storageFiles} files`, tone: 'cyan' },
        { text: `AI tools          ${state.pluginTools}/${state.totalPluginTools} enabled`, tone: 'cyan' },
        { section: 'RUNTIME' },
        { text: `Node.js           ${process.version}` },
        { text: `Memory RSS        ${formatBytes(state.memory.rss)}` },
        { text: `Heap used         ${formatBytes(state.memory.heapUsed)}` },
        { text: `Uptime            ${Math.floor(process.uptime())} seconds` },
        { text: `Core files        ${state.coreFiles}` },
        { text: `Trusted backups   ${state.backupCount}` },
        { text: `Integrity         ${state.guardian.trustStatus || 'NOT INITIALIZED'}`, tone: state.guardian.valid ? 'green' : 'yellow' },
        ...(state.guardian.reason ? [{ text: `Guardian note     ${state.guardian.reason}`, tone: 'yellow' }] : []),
      ],
    };
  }

  if (id === 'science') {
    const modules = getScienceModules(dashboard);
    const rows = [
      { section: 'SCIENTIFIC MODULE COVERAGE' },
      { text: `${modules.length} relevant modules · ${modules.reduce((sum, module) => sum + Object.keys(module.formulas || {}).length, 0)} registered formulas` },
      { section: '7.1 ENGINEERING ADDITIONS' },
      { text: 'Projectile motion · range, flight time and maximum height', tone: 'green' },
      { text: 'Ideal model · no air resistance; equal launch / landing heights', tone: 'dim' },
      { section: 'REMAINING CANDIDATES' },
      { text: 'Broader thermodynamics, optics and dynamics models', tone: 'yellow' },
      { section: 'AVAILABLE MODULES' },
    ];
    for (const module of modules) {
      rows.push({ text: `${module.name || module.file} · ${Object.keys(module.formulas || {}).length} formulas`, tone: 'cyan' });
      rows.push({ text: module.description || 'No description', tone: 'dim', indent: 2 });
    }
    return { title: 'SCIENTIFIC ENGINE', subtitle: 'Existing coverage and implemented 7.1 additions', rows };
  }

  if (id === 'electronics') {
    const module = getElectronicsModule(dashboard);
    const rows = [
      { section: 'ELECTRONICS MODULE' },
      { text: module ? `${module.name} · ${module.file}` : 'Electronics module not found', tone: module ? 'green' : 'red' },
      { text: module ? module.description : 'Check module registry.', tone: 'dim' },
      { section: 'REGISTERED FORMULAS' },
    ];
    for (const [name, formula] of Object.entries((module && module.formulas) || {})) rows.push({ text: `${name.padEnd(22)} ${formula}` });
    rows.push({ section: '7.1 ENGINEERING ADDITIONS' });
    rows.push({ text: 'KCL / KVL · aggregate node / loop residual checks', tone: 'green' });
    rows.push({ text: 'Series RLC · complex impedance, magnitude and phase', tone: 'green' });
    rows.push({ section: 'REMAINING CANDIDATES' });
    rows.push({ text: 'General multi-branch DC network solver and AC phasor analysis', tone: 'yellow' });
    rows.push({ text: 'Resistor color code and broader component tools', tone: 'yellow' });
    return { title: 'ELECTRONICS LAB', subtitle: 'Formula inventory and implemented 7.1 checks', rows };
  }

  if (id === 'ai') {
    const ai = dashboard.aiConfig.status();
    const tools = dashboard.aiBrain && dashboard.aiBrain.registry && typeof dashboard.aiBrain.registry.listAll === 'function'
      ? dashboard.aiBrain.registry.listAll() : [];
    const activeTools = tools.filter((tool) => dashboard.aiBrain.registry.isEnabled(tool.name)).length;
    const rows = [
      { section: 'AI BRAIN' },
      {
        text: `AI Brain           ${ai.enabled ? 'ON' : 'OFF'}`,
        tone: ai.enabled ? 'green' : 'yellow',
        selectable: true,
        control: { type: 'toggle', key: 'ai', enabled: Boolean(ai.enabled), description: 'Enable or disable the configured AI Brain.' },
      },
      { text: `Provider           ${ai.provider}` },
      { text: `Model              ${ai.model}` },
      { text: `API key            ${ai.apiKeyConfigured ? 'CONFIGURED' : 'NOT CONFIGURED'}`, tone: ai.apiKeyConfigured ? 'green' : 'yellow' },
      { section: 'LANGUAGE & CALCULATION' },
      { text: `Language router    ${dashboard.storage.settings.get('lang', 'id')}` },
      { text: `Number format      ${dashboard.storage.settings.get('angka', 'id')}` },
      { text: `Angle mode         ${dashboard.storage.settings.get('angle', 'deg')}` },
      { text: `AI tools           ${activeTools}/${tools.length} enabled` },
      { section: 'ENGINEERING NOTE' },
      { text: 'Natural Language Intelligence 2.0 · deterministic bilingual subset active.', tone: 'green' },
      { text: 'Supported topics: projectile motion, kinetic energy, KCL and KVL.', tone: 'green' },
      { text: 'Missing / conflicting values and unsupported units trigger clarification or rejection.', tone: 'dim' },
      { text: 'Broader free-form language coverage remains planned.', tone: 'yellow' },
    ];
    for (const tool of tools) {
      const enabled = Boolean(dashboard.aiBrain.registry.isEnabled(tool.name));
      rows.push({
        text: `${tool.name} · ${enabled ? 'ON' : 'OFF'}`,
        tone: enabled ? 'green' : 'dim',
        indent: 2,
        selectable: true,
        control: { type: 'toggle', key: `plugin.${tool.name}`, enabled, description: `Enable or disable the ${tool.name} AI tool.` },
      });
    }
    return { title: 'AI & LANGUAGE INTELLIGENCE', subtitle: 'Configuration, local language routing and tools', rows };
  }

  if (id === 'database') {
    const data = dashboard.storage.db.data || {};
    const rows = [
      { section: 'LOCAL DATABASE' },
      { text: `Database file      ${dashboard.storage.db.file}` },
      { text: `Loaded             ${dashboard.storage.db.loaded ? 'YES' : 'NO'}`, tone: dashboard.storage.db.loaded ? 'green' : 'yellow' },
      { text: `History            ${countRecords(data.history)}` },
      { text: `Recent             ${countRecords(data.recent)}` },
      { text: `Variables          ${countRecords(data.variables)}` },
      { text: `Settings           ${countRecords(data.settings)}` },
      { text: `Session keys       ${countRecords(data.session)}` },
      { section: 'BACKUP' },
      { text: `Trusted backups    ${dashboard.backups.list().length}` },
      { text: `User-data backups  ${dashboard.userDataBackups ? dashboard.userDataBackups.list().length : 0}` },
      { text: 'Restore operations remain in the protected CLI commands.', tone: 'dim' },
    ];
    return { title: 'DATABASE MANAGER', subtitle: 'Local-first storage and backup inventory', rows };
  }

  if (id === 'modules') {
    const modules = buildModuleRows(dashboard);
    return {
      title: 'MODULE MANAGER',
      subtitle: 'Select a module and press Space to enable / disable',
      selectable: true,
      items: modules,
      rows: [
        { section: 'MODULE REGISTRY' },
        { text: `${dashboard.moduleRegistry.length}/${dashboard.allModules.length} modules active` },
        { text: 'Changes use the existing CalcDashboard.setSetting() service.', tone: 'dim' },
        { section: 'MODULES' },
        ...modules.map((item) => ({
          text: `${item.enabled ? '[ON] ' : '[OFF]'} ${item.label} · ${item.formulaCount} formulas`,
          tone: item.enabled ? 'green' : 'dim',
          selectable: true,
          control: { type: 'toggle', key: `module.${item.module.file}`, enabled: item.enabled, description: item.description },
          module: item.module,
          description: item.description,
        })),
      ],
    };
  }

  if (id === 'monitoring') {
    const metrics = dashboard.metrics.snapshot();
    const memory = process.memoryUsage();
    const cpu = os.loadavg();
    return {
      title: 'SYSTEM MONITORING',
      subtitle: 'Live process and recorded AI traffic telemetry',
      rows: [
        { section: 'PROCESS' },
        { text: `Platform           ${os.platform()} ${os.release()} (${os.arch()})` },
        { text: `Node.js            ${process.version}` },
        { text: `Uptime             ${Math.floor(process.uptime())} sec` },
        { text: `Load average       ${cpu.map((value) => value.toFixed(2)).join(' / ')}` },
        { text: `Memory RSS         ${formatBytes(memory.rss)}` },
        { text: `Heap used          ${formatBytes(memory.heapUsed)} / ${formatBytes(memory.heapTotal)}` },
        { section: 'AI API TELEMETRY' },
        { text: `Telemetry          ${metrics.enabled ? 'ON' : 'OFF'}`, tone: metrics.enabled ? 'green' : 'yellow' },
        { text: `AI requests        ${metrics.ai.requests}` },
        { text: `Tokens             ${metrics.ai.totalTokens} (prompt ${metrics.ai.promptTokens} / completion ${metrics.ai.completionTokens})` },
        { text: `HTTP requests      ${metrics.traffic.requests} · failed ${metrics.traffic.failedRequests}` },
        { text: `Average latency    ${metrics.traffic.averageLatencyMs} ms` },
        { text: `Traffic            ${formatBytes(metrics.traffic.totalBytes)} (TX ${formatBytes(metrics.traffic.requestBytes)} / RX ${formatBytes(metrics.traffic.responseBytes)})` },
        { section: 'LOCAL LANGUAGE & FALLBACK' },
        { text: `Inputs             ${metrics.language?.inputs || 0}` },
        { text: `Local resolved     ${metrics.language?.localResolved || 0}` },
        { text: `Clarifications     ${metrics.language?.localClarifications || 0}` },
        { text: `Unresolved         ${metrics.language?.localUnresolved || 0}` },
        { text: `AI fallbacks       ${metrics.language?.aiFallbacks || 0}` },
        { text: `Provider failures  ${metrics.language?.providerUnavailable || 0}` },
        { text: `Local reasons      ${Object.entries(metrics.language?.reasons || {}).filter(([, value]) => value > 0).map(([key, value]) => `${key}:${value}`).join(' · ') || 'none'}` },
        { text: `Fallback reasons   ${Object.entries(metrics.language?.fallbackReasons || {}).filter(([, value]) => value > 0).map(([key, value]) => `${key}:${value}`).join(' · ') || 'none'}` },
      ],
    };
  }

  if (id === 'security') {
    const events = dashboard.audit.list(12).reverse();
    const guardian = await require('../../integrity/guardian').status({ root: dashboard.root, ...(dashboard.guardianKeyDir ? { keyDir: dashboard.guardianKeyDir } : {}) }).catch((error) => ({ trustStatus: 'ERROR', reason: error.message, valid: false }));
    const rows = [
      { section: 'INTEGRITY GUARDIAN' },
      { text: `Status             ${guardian.trustStatus || 'NOT INITIALIZED'}`, tone: guardian.valid ? 'green' : 'yellow' },
      { text: `Details            ${guardian.reason || 'No additional diagnostic'}`, tone: guardian.valid ? 'dim' : 'yellow' },
      { section: 'SECURITY AUDIT LOG' },
    ];
    if (!events.length) rows.push({ text: 'No security events recorded.', tone: 'dim' });
    for (const event of events) rows.push({ text: `${event.timestamp} · ${event.event}${event.status ? ` · ${event.status}` : ''}${event.reason ? ` · ${event.reason}` : ''}` });
    rows.push({ section: 'SECURITY NOTE' }, { text: 'Sensitive restore and authentication actions remain in the protected CLI flow.', tone: 'dim' });
    return { title: 'SECURITY', subtitle: 'Integrity state and recent audit events', rows };
  }

  if (id === 'settings') {
    const ai = dashboard.aiConfig.status();
    const metrics = dashboard.metrics.snapshot();
    const metricsEnabled = Boolean(metrics.enabled);
    const rows = [
      { section: 'APPLICATION PREFERENCES' },
      { text: `Theme              ${dashboard.getTheme()}` },
      { text: `Language           ${dashboard.storage.settings.get('lang', 'id')}` },
      { text: `Number format      ${dashboard.storage.settings.get('angka', 'id')}` },
      { text: `Angle mode         ${dashboard.storage.settings.get('angle', 'deg')}` },
      { section: 'SERVICES' },
      {
        text: `Metrics            ${metricsEnabled ? 'ON' : 'OFF'}`,
        tone: metricsEnabled ? 'green' : 'yellow',
        selectable: true,
        control: { type: 'toggle', key: 'metrics', enabled: metricsEnabled, description: 'Enable or disable local AI/API telemetry.' },
      },
      { text: `AI provider        ${ai.provider}` },
      { text: `AI model           ${ai.model}` },
      { section: 'SUPPORTED CONTROLS' },
      { text: 'Select a control and press Space to toggle it.', tone: 'dim' },
      { text: 'Other configuration values remain available through the validated CLI settings service.', tone: 'dim' },
    ];
    return { title: 'SETTINGS', subtitle: 'Preferences and supported interactive controls', rows };
  }

  return { title: 'DASHBOARD', subtitle: '', rows: [{ text: 'Page not found.', tone: 'yellow' }] };
}


module.exports = { MENU_ITEMS, buildModuleRows, getModuleState, getPageModel };
