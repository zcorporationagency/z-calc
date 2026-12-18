'use strict';

const { MENU_ITEMS, buildModuleRows, getModuleState, getPageModel } = require('./pages');
const { renderDashboardScreen } = require('./renderer');
const { createTerminalController } = require('./terminal');

async function runDashboardTui({ dashboard, username, stdin = process.stdin, stdout = process.stdout }) {
  if (!dashboard || !dashboard.auth || !username) throw new TypeError('Dashboard dan username terautentikasi wajib tersedia.');
  let activeId = 'overview';
  let selectedIndex = 0;
  let contentIndex = 0;
  let focus = 'menu';
  let model = { title: 'LOADING', subtitle: 'Preparing control center...', rows: [] };
  let closed = false;
  let rendering = false;
  let terminal;
  const color = Boolean(stdout.isTTY && process.env.NO_COLOR === undefined && process.env.TERM !== 'dumb');

  const draw = () => {
    const screen = renderDashboardScreen({
      width: stdout.columns || 80, height: stdout.rows || 24, activeId, selectedIndex, contentIndex, focus, model, color,
    });
    stdout.write(`\x1b[H\x1b[2J${screen}\x1b[J`);
  };

  const refresh = async () => {
    if (rendering || closed) return;
    rendering = true;
    try {
      model = await getPageModel(activeId, dashboard, username);
      if (!closed) draw();
    } catch (error) {
      if (closed) return;
      model = { title: 'DASHBOARD ERROR', subtitle: 'The selected page could not be loaded', rows: [{ text: error.message, tone: 'red' }] };
      draw();
    } finally { rendering = false; }
  };

  let resolveClosed;
  const closedPromise = new Promise((resolve) => { resolveClosed = resolve; });
  const close = () => {
    if (closed) return;
    closed = true;
    if (terminal) terminal.stop();
    resolveClosed();
  };

  const handleKey = (text, key = {}) => {
    if (closed) return;
    const name = key.name || '';
    // Exit must stay responsive even while an asynchronous page refresh is pending.
    if ((key.ctrl && name === 'c') || name === 'q') {
      close();
      return;
    }
    if (rendering) return;
    if (name === 'escape' || name === 'left') { focus = 'menu'; draw(); return; }
    if (name === 'tab') { focus = focus === 'menu' ? 'content' : 'menu'; draw(); return; }
    if (/^[1-9]$/.test(text || '')) {
      const target = Number(text) - 1;
      if (target < MENU_ITEMS.length) {
        selectedIndex = target;
        activeId = MENU_ITEMS[target].id;
        contentIndex = 0;
        focus = 'menu';
        void refresh();
      }
      return;
    }
    if (name === 'r') { void refresh(); return; }
    if (focus === 'menu') {
      if (name === 'up' || name === 'k') selectedIndex = (selectedIndex + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
      else if (name === 'down' || name === 'j') selectedIndex = (selectedIndex + 1) % MENU_ITEMS.length;
      else if (name === 'right' || name === 'return' || name === 'enter') {
        activeId = MENU_ITEMS[selectedIndex].id;
        contentIndex = 0;
        void refresh();
        return;
      }
      draw();
      return;
    }
    if (focus === 'content' && activeId === 'modules' && (name === 'space' || text === ' ')) {
      const selectable = (model.rows || []).filter((item) => item.module);
      if (!selectable.length) return;
      const moduleRow = selectable[Math.max(0, Math.min(selectable.length - 1, contentIndex))] || selectable[0];
      const enabled = getModuleState(dashboard, moduleRow.module);
      try {
        // CalcDashboard.setSetting already persists the change and appends the audit event.
        dashboard.setSetting(`module.${moduleRow.module.file}`, enabled ? 'off' : 'on');
        void refresh();
      } catch (error) {
        model = { ...model, subtitle: error.message };
        draw();
      }
      return;
    }
    if (name === 'up' || name === 'k') {
      if (activeId === 'modules') contentIndex = Math.max(0, contentIndex - 1);
      else contentIndex = Math.max(0, contentIndex - 1);
      draw();
    } else if (name === 'down' || name === 'j') {
      const selectable = (model.rows || []).filter((item) => item.module);
      const maxIndex = activeId === 'modules' ? selectable.length - 1 : (model.rows || []).length - 1;
      contentIndex = Math.min(Math.max(0, maxIndex), contentIndex + 1);
      draw();
    }
  };

  terminal = createTerminalController({ stdin, stdout, onKey: handleKey, onResize: draw, onSignal: close });
  try {
    terminal.start();
    // Do not make exit wait for a potentially slow initial page load.
    // refresh() suppresses its eventual draw if the terminal has been closed.
    const initialRefresh = refresh();
    await Promise.race([initialRefresh, closedPromise]);
    await closedPromise;
  } finally { close(); }
  return { closed: true, page: activeId };
}


module.exports = { MENU_ITEMS, buildModuleRows, getPageModel, renderDashboardScreen, runDashboardTui };
