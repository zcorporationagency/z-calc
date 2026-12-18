'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const {
  MENU_ITEMS,
  buildModuleRows,
  getPageModel,
  renderDashboardScreen,
  runDashboardTui,
} = require('../../dashboard/tui');
const { createTerminalController } = require('../../dashboard/tui/terminal');
const { wrapText } = require('../../dashboard/tui/renderer');

function makeDashboard() {
  const settings = new Map([
    ['calcDashboardDisabledModules', ['fisika.js']],
    ['lang', 'id'],
    ['angka', 'id'],
    ['angle', 'deg'],
    ['theme', 'neon'],
  ]);
  const modules = [
    { name: 'elektronika', file: 'elektronika.js', description: 'Elektronika dasar', formulas: { ohm: 'V = I·R', daya: 'P = V·I' } },
    { name: 'fisika', file: 'fisika.js', description: 'Fisika dasar SI', formulas: { gaya: 'F = m·a' } },
    { name: 'matematika', file: 'matematika.js', description: 'Matematika umum', formulas: { luas: 'A = p·l' } },
  ];
  const tools = [{ name: 'calculator.solve' }, { name: 'system.status' }];
  const toolRegistry = {
    listAll: () => tools,
    isEnabled: (name) => name !== 'system.status',
  };
  return {
    root: process.cwd(),
    guardianKeyDir: null,
    allModules: modules,
    moduleRegistry: modules.filter((module) => module.file !== 'fisika.js'),
    storage: {
      settings: { get: (key, fallback) => settings.has(key) ? settings.get(key) : fallback },
      db: { file: '/tmp/zcalc-test/database.json', loaded: true, data: { history: [1, 2], recent: [2], variables: { x: 3 }, settings: { theme: 'neon' }, session: {} } },
    },
    aiConfig: { status: () => ({ enabled: false, provider: 'local', model: 'none', apiKeyConfigured: false }) },
    aiBrain: { registry: toolRegistry },
    metrics: { enabled: true, snapshot: () => ({ enabled: true, ai: { requests: 2, promptTokens: 10, completionTokens: 5, totalTokens: 15 }, traffic: { requests: 3, failedRequests: 1, averageLatencyMs: 12, totalBytes: 120, requestBytes: 70, responseBytes: 50 } }) },
    backups: { list: () => [] },
    userDataBackups: { list: () => [] },
    audit: { list: () => [] },
    getTheme: () => 'neon',
    overview: async () => ({
      statuses: { core: 'NOT INITIALIZED', ai: 'OFF', storage: 'ONLINE', plugins: 'REGISTERED' },
      activeModuleCount: 2, totalModuleCount: 3, ai: { provider: 'local', model: 'none', enabled: false },
      storageFiles: 2, pluginTools: 1, totalPluginTools: 2, memory: { rss: 1000, heapUsed: 500 },
      coreFiles: 5, backupCount: 0, guardian: { trustStatus: 'NOT INITIALIZED', valid: false },
    }),
  };
}

module.exports = async function dashboardTuiUnitTest() {
  assert.equal(MENU_ITEMS.length, 9);
  assert.equal(new Set(MENU_ITEMS.map((item) => item.id)).size, MENU_ITEMS.length);
  assert.deepEqual(MENU_ITEMS.map((item) => item.shortcut), ['1', '2', '3', '4', '5', '6', '7', '8', '9']);

  const dashboard = makeDashboard();
  const modules = buildModuleRows(dashboard);
  assert.equal(modules.length, 3);
  assert.equal(modules.find((item) => item.file === 'fisika.js').enabled, false);
  assert.equal(modules.find((item) => item.file === 'elektronika.js').enabled, true);

  const overview = await getPageModel('overview', dashboard, 'operator');
  assert.equal(overview.title, 'SYSTEM OVERVIEW');
  assert.ok(overview.rows.some((item) => /2\/3 active/.test(item.text || '')));

  const electronics = await getPageModel('electronics', dashboard, 'operator');
  assert.equal(electronics.title, 'ELECTRONICS LAB');
  assert.ok(electronics.rows.some((item) => /ohm/.test(item.text || '')));
  assert.ok(electronics.rows.some((item) => /KCL \/ KVL/.test(item.text || '')));
  assert.ok(electronics.rows.some((item) => /complex impedance, magnitude and phase/i.test(item.text || '')));
  assert.ok(electronics.rows.some((item) => /REMAINING CANDIDATES/i.test(item.section || '')));

  const science = await getPageModel('science', dashboard, 'operator');
  assert.ok(science.rows.some((item) => /Scientific module coverage/i.test(item.section || '')));
  assert.ok(science.rows.some((item) => /fisika/.test(item.text || '')));
  assert.ok(science.rows.some((item) => /Projectile motion/.test(item.text || '')));
  assert.ok(science.rows.some((item) => /REMAINING CANDIDATES/.test(item.section || '')));

  const modulePage = await getPageModel('modules', dashboard, 'operator');
  assert.equal(modulePage.selectable, true);
  assert.equal(modulePage.rows.filter((item) => item.module).length, 3);

  const aiPage = await getPageModel('ai', dashboard, 'operator');
  assert.ok(aiPage.rows.some((item) => /Natural Language Intelligence 2.0/.test(item.text || '')));
  assert.ok(aiPage.rows.some((item) => /projectile motion, kinetic energy, KCL and KVL/i.test(item.text || '')));
  const dbPage = await getPageModel('database', dashboard, 'operator');
  assert.ok(dbPage.rows.some((item) => /History\s+2/.test(item.text || '')));
  const monitoringPage = await getPageModel('monitoring', dashboard, 'operator');
  assert.ok(monitoringPage.rows.some((item) => /AI API TELEMETRY/.test(item.section || '')));
  const securityPage = await getPageModel('security', dashboard, 'operator');
  assert.equal(securityPage.title, 'SECURITY');
  const settingsPage = await getPageModel('settings', dashboard, 'operator');
  assert.ok(settingsPage.rows.some((item) => /read-only/.test(item.text || '')));

  const hostileScreen = renderDashboardScreen({
    width: 80, height: 24, color: false,
    model: { title: 'SAFE RENDER', subtitle: 'untrusted text', rows: [{ text: '\x1b[2JInjected\x1b[31m text\x1b[0m' }] },
  });
  assert.ok(!hostileScreen.includes('\x1b'), 'untrusted content must not inject terminal control sequences');
  assert.match(hostileScreen, /Injected text/);
  const scrollRows = Array.from({ length: 30 }, (_, index) => ({ text: `ROW_${String(index).padStart(2, '0')}` }));
  const scrolledScreen = renderDashboardScreen({
    width: 100, height: 18, activeId: 'security', focus: 'content', contentIndex: 24,
    model: { title: 'SCROLL TEST', subtitle: 'Content navigation', rows: scrollRows }, color: false,
  });
  assert.match(scrolledScreen, /ROW_24/, 'content focus must scroll to the requested data row');
  assert.ok(!scrolledScreen.includes('ROW_00'), 'content scroll must move past the first rows');
  assert.match(scrolledScreen, /↑\/↓ Scroll/);
  const longToken = 'A'.repeat(61);
  assert.equal(wrapText(longToken, 16).join(''), longToken, 'long unbroken identifiers must wrap without truncation');

  for (const width of [20, 24, 32, 40, 48, 60, 76, 80, 100, 120]) {
    const screen = renderDashboardScreen({
      width, height: 28, activeId: 'overview', selectedIndex: 0,
      model: { title: 'TEST PAGE', subtitle: 'Responsive render test', rows: [{ section: 'SECTION' }, { text: 'A line that should wrap safely within the panel width.' }] },
      color: false,
    });
    const lines = screen.split('\n');
    assert.ok(lines.length <= 28, `render at width ${width} exceeded height`);
    assert.ok(lines.every((line) => line.length <= width), `render at width ${width} exceeded width`);
    assert.ok(lines[0].startsWith('+') && lines[0].endsWith('+'));
  }

  // Full keyboard interaction: open Module Manager, switch focus, toggle and exit.
  const interactiveSettings = new Map([['calcDashboardDisabledModules', []], ['lang', 'id'], ['angka', 'id'], ['angle', 'deg']]);
  const interactiveModule = { name: 'fisika', file: 'fisika.js', description: 'Fisika dasar', formulas: { projectile: 'R = v² sin(2θ)/g' } };
  const interactiveEvents = [];
  const interactiveDashboard = {
    auth: {}, out() {}, allModules: [interactiveModule], moduleRegistry: [interactiveModule],
    storage: {
      settings: { get: (key, fallback) => interactiveSettings.has(key) ? interactiveSettings.get(key) : fallback },
      db: { file: '/tmp/zcalc-test/database.json', loaded: true, data: {} },
    },
    overview: async () => ({
      statuses: { core: 'SECURE', ai: 'OFF', storage: 'ONLINE', plugins: 'REGISTERED' },
      activeModuleCount: 1, totalModuleCount: 1, ai: { provider: 'local', model: 'none', enabled: false },
      storageFiles: 0, pluginTools: 0, totalPluginTools: 0, memory: { rss: 1024, heapUsed: 512 },
      coreFiles: 1, backupCount: 0, guardian: { trustStatus: 'OK', valid: true },
    }),
    setSetting(key, value) {
      const file = key.slice('module.'.length);
      const disabled = new Set(interactiveSettings.get('calcDashboardDisabledModules') || []);
      if (value === 'off') disabled.add(file); else disabled.delete(file);
      interactiveSettings.set('calcDashboardDisabledModules', [...disabled]);
      this.moduleRegistry.splice(0, this.moduleRegistry.length, ...this.allModules.filter((item) => !disabled.has(item.file)));
      interactiveEvents.push({ event: 'setting.module', status: value, reason: file });
    },
    metrics: { enabled: true, snapshot: () => ({ enabled: true, ai: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 }, traffic: { requests: 0, failedRequests: 0, averageLatencyMs: 0, totalBytes: 0, requestBytes: 0, responseBytes: 0 } }) },
    aiConfig: { status: () => ({ enabled: false, provider: 'local', model: 'none', apiKeyConfigured: false }) },
    aiBrain: { registry: { listAll: () => [], isEnabled: () => false } },
    backups: { list: () => [] }, userDataBackups: { list: () => [] },
    audit: { list: () => [], add: (event, details) => interactiveEvents.push({ event, ...details }) },
    getTheme: () => 'neon',
  };
  const input = new EventEmitter();
  input.isTTY = true; input.isRaw = false; input.paused = true;
  input.setRawMode = (value) => { input.isRaw = value; };
  input.isPaused = () => input.paused;
  input.resume = () => { input.paused = false; };
  input.pause = () => { input.paused = true; };
  const output = new EventEmitter();
  output.isTTY = true; output.columns = 100; output.rows = 30;
  const writes = [];
  output.write = (chunk) => { writes.push(String(chunk)); return true; };
  const processListenerCounts = ['SIGINT', 'SIGTERM', 'exit'].map((event) => process.listenerCount(event));
  const running = runDashboardTui({ dashboard: interactiveDashboard, username: 'operator', stdin: input, stdout: output });
  await new Promise((resolve) => setImmediate(resolve));
  input.emit('keypress', '6', { name: '6' });
  await new Promise((resolve) => setImmediate(resolve));
  input.emit('keypress', '\t', { name: 'tab' });
  input.emit('keypress', ' ', { name: 'space' });
  await new Promise((resolve) => setImmediate(resolve));
  input.emit('keypress', 'q', { name: 'q' });
  const closed = await running;
  assert.equal(closed.page, 'modules');
  assert.deepEqual(interactiveSettings.get('calcDashboardDisabledModules'), ['fisika.js']);
  assert.equal(interactiveEvents.filter((event) => event.event === 'setting.module').length, 1, 'module toggle must create only the service audit entry');
  assert.equal(input.isRaw, false, 'raw mode must be restored after Q');
  assert.equal(input.paused, true, 'previous paused state must be restored');
  assert.ok(writes.some((write) => write.includes('\x1b[?1049h')));
  assert.ok(writes.some((write) => write.includes('\x1b[?25h\x1b[?1049l')));
  assert.deepEqual(['SIGINT', 'SIGTERM', 'exit'].map((event) => process.listenerCount(event)), processListenerCounts, 'terminal lifecycle listeners must be removed');

  // A failed initial screen write must still restore raw mode and the alternate screen.
  const brokenInput = new EventEmitter();
  brokenInput.isTTY = true; brokenInput.isRaw = false; brokenInput.paused = true;
  brokenInput.setRawMode = (value) => { brokenInput.isRaw = value; };
  brokenInput.isPaused = () => brokenInput.paused;
  brokenInput.resume = () => { brokenInput.paused = false; };
  brokenInput.pause = () => { brokenInput.paused = true; };
  const brokenOutput = new EventEmitter();
  brokenOutput.isTTY = true;
  let failFirstWrite = true;
  const cleanupWrites = [];
  brokenOutput.write = (chunk) => {
    cleanupWrites.push(String(chunk));
    if (failFirstWrite) { failFirstWrite = false; throw new Error('simulated terminal write failure'); }
    return true;
  };
  const beforeFailureListeners = ['SIGINT', 'SIGTERM', 'exit'].map((event) => process.listenerCount(event));
  const controller = createTerminalController({ stdin: brokenInput, stdout: brokenOutput, onKey() {}, onResize() {}, onSignal() {} });
  assert.throws(() => controller.start(), /simulated terminal write failure/);
  assert.equal(brokenInput.isRaw, false);
  assert.equal(brokenInput.paused, true);
  assert.ok(cleanupWrites.some((write) => write.includes('\x1b[?25h\x1b[?1049l')));
  assert.deepEqual(['SIGINT', 'SIGTERM', 'exit'].map((event) => process.listenerCount(event)), beforeFailureListeners);

  // The exit key must work even while a page's asynchronous data load is pending.
  let resolveDelayedOverview;
  const delayedOverview = new Promise((resolve) => { resolveDelayedOverview = resolve; });
  const delayedDashboard = {
    ...interactiveDashboard,
    overview: () => delayedOverview,
  };
  const delayedInput = new EventEmitter();
  delayedInput.isTTY = true; delayedInput.isRaw = false; delayedInput.paused = true;
  delayedInput.setRawMode = (value) => { delayedInput.isRaw = value; };
  delayedInput.isPaused = () => delayedInput.paused;
  delayedInput.resume = () => { delayedInput.paused = false; };
  delayedInput.pause = () => { delayedInput.paused = true; };
  const delayedOutput = new EventEmitter();
  delayedOutput.isTTY = true; delayedOutput.columns = 100; delayedOutput.rows = 30;
  const delayedWrites = [];
  delayedOutput.write = (chunk) => { delayedWrites.push(String(chunk)); return true; };
  const delayedRunning = runDashboardTui({ dashboard: delayedDashboard, username: 'operator', stdin: delayedInput, stdout: delayedOutput });
  await new Promise((resolve) => setImmediate(resolve));
  delayedInput.emit('keypress', 'q', { name: 'q' });
  await delayedRunning;
  const writeCountAfterClose = delayedWrites.length;
  resolveDelayedOverview({
    statuses: { core: 'SECURE', ai: 'OFF', storage: 'ONLINE', plugins: 'REGISTERED' },
    activeModuleCount: 1, totalModuleCount: 1, ai: { provider: 'local', model: 'none', enabled: false },
    storageFiles: 0, pluginTools: 0, totalPluginTools: 0, memory: { rss: 1024, heapUsed: 512 },
    coreFiles: 1, backupCount: 0, guardian: { trustStatus: 'OK', valid: true },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(delayedWrites.length, writeCountAfterClose, 'a late async refresh must not write into the terminal after exit');
  assert.equal(delayedInput.isRaw, false);
  assert.equal(delayedInput.paused, true);
};
