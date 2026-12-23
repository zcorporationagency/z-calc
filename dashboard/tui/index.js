'use strict';

const { MENU_ITEMS, buildModuleRows, getModuleState, getPageModel } = require('./pages');
const { renderDashboardScreen } = require('./renderer');
const { detectUnicode } = require('../../config/terminal-theme');
const { createTerminalController } = require('./terminal');

function getSelectableRows(model) {
  return (model && Array.isArray(model.rows) ? model.rows : []).filter((item) => item && item.selectable === true);
}

function clampIndex(value, length) {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, Number.isInteger(value) ? value : 0));
}

async function runDashboardTui({ dashboard, username, stdin = process.stdin, stdout = process.stdout }) {
  if (!dashboard || !dashboard.auth || !username) throw new TypeError('Dashboard dan username terautentikasi wajib tersedia.');

  // The menu highlight and confirmed page are deliberately separate. Moving
  // through the left pane never changes the right-pane context until Enter.
  let activeId = 'overview';
  let selectedIndex = 0;
  let focus = 'menu';
  const contentPositions = Object.create(null);
  let contentIndex = 0;
  let model = { title: 'LOADING', subtitle: 'Preparing control center...', rows: [] };
  let closed = false;
  let rendering = false;
  let terminal;
  const color = Boolean(stdout.isTTY && process.env.NO_COLOR === undefined && process.env.TERM !== 'dumb');

  const readContentPosition = (pageId = activeId) => contentPositions[pageId] || 0;
  const writeContentPosition = (value) => {
    contentIndex = Math.max(0, Number.isInteger(value) ? value : 0);
    contentPositions[activeId] = contentIndex;
  };

  const draw = () => {
    const screen = renderDashboardScreen({
      width: stdout.columns || 80,
      height: stdout.rows || 24,
      activeId,
      selectedIndex,
      contentIndex,
      focus,
      model,
      color,
      theme: dashboard && typeof dashboard.getTheme === 'function' ? dashboard.getTheme() : 'neon',
      unicode: !process.argv.includes('--ascii') && detectUnicode(),
    });
    stdout.write(`\x1b[H\x1b[2J${screen}\x1b[J`);
  };

  const refresh = async () => {
    if (rendering || closed) return;
    rendering = true;
    try {
      const requestedPage = activeId;
      model = await getPageModel(requestedPage, dashboard, username);
      if (!closed && requestedPage === activeId) {
        const selectableCount = getSelectableRows(model).length;
        const maxIndex = selectableCount ? selectableCount : (model.rows || []).length;
        writeContentPosition(clampIndex(readContentPosition(requestedPage), maxIndex));
        draw();
      }
    } catch (error) {
      if (closed) return;
      model = {
        title: 'DASHBOARD ERROR',
        subtitle: 'The selected page could not be loaded',
        rows: [{ text: error && error.message ? error.message : String(error), tone: 'red' }],
      };
      draw();
    } finally {
      rendering = false;
    }
  };

  let resolveClosed;
  const closedPromise = new Promise((resolve) => { resolveClosed = resolve; });
  const close = () => {
    if (closed) return;
    closed = true;
    if (terminal) terminal.stop();
    resolveClosed();
  };

  const commitSelectedPage = () => {
    activeId = MENU_ITEMS[selectedIndex].id;
    contentIndex = readContentPosition(activeId);
    focus = 'content';
    void refresh();
  };

  const toggleSelectedControl = () => {
    const controls = getSelectableRows(model);
    const selected = controls[contentIndex];
    const control = selected && selected.control;
    if (!control || control.type !== 'toggle' || typeof control.key !== 'string') return;

    if (typeof dashboard.setSetting !== 'function') {
      model = { ...model, subtitle: 'Validated settings service is unavailable; no change was applied.' };
      draw();
      return;
    }

    const nextValue = control.enabled ? 'off' : 'on';
    try {
      // All changes pass through CalcDashboard.setSetting so the established
      // validation, persistence, registry updates, and security audit remain authoritative.
      dashboard.setSetting(control.key, nextValue);
      void refresh();
    } catch (error) {
      model = { ...model, subtitle: error && error.message ? error.message : String(error) };
      draw();
    }
  };

  const handleKey = (text, key = {}) => {
    if (closed) return;
    const name = key.name || '';

    // Exit remains responsive while asynchronous page data is being loaded.
    if ((key.ctrl && name === 'c') || name === 'q') {
      close();
      return;
    }
    if (rendering) return;

    if (name === 'escape' || name === 'left') {
      focus = 'menu';
      draw();
      return;
    }
    if (name === 'tab') {
      focus = focus === 'menu' ? 'content' : 'menu';
      draw();
      return;
    }

    // Numeric shortcuts only move the menu highlight. Enter is the explicit
    // confirmation that synchronizes the right pane with the selected page.
    if (/^[1-9]$/.test(text || '')) {
      selectedIndex = Number(text) - 1;
      focus = 'menu';
      draw();
      return;
    }

    if (name === 'r') {
      void refresh();
      return;
    }

    if (focus === 'menu') {
      if (name === 'up' || name === 'k') {
        selectedIndex = (selectedIndex + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
        draw();
      } else if (name === 'down' || name === 'j') {
        selectedIndex = (selectedIndex + 1) % MENU_ITEMS.length;
        draw();
      } else if (name === 'return' || name === 'enter') {
        commitSelectedPage();
      } else if (name === 'right') {
        // Right Arrow changes panes only; it does not commit a different page.
        focus = 'content';
        draw();
      }
      return;
    }

    if (focus !== 'content') return;

    if (name === 'space' || text === ' ') {
      toggleSelectedControl();
      return;
    }

    const selectableCount = getSelectableRows(model).length;
    const contentLength = selectableCount || (model.rows || []).length;
    if (name === 'up' || name === 'k') {
      writeContentPosition(selectableCount
        ? clampIndex(contentIndex - 1, contentLength)
        : Math.max(0, contentIndex - 1));
      draw();
    } else if (name === 'down' || name === 'j') {
      writeContentPosition(selectableCount
        ? clampIndex(contentIndex + 1, contentLength)
        : Math.min(Math.max(0, contentLength - 1), contentIndex + 1));
      draw();
    }
    // Enter on the right pane keeps the current item selected. Controls are
    // intentionally activated only with Space to avoid accidental toggles.
  };

  terminal = createTerminalController({ stdin, stdout, onKey: handleKey, onResize: draw, onSignal: close });
  try {
    terminal.start();
    // Do not make exit wait for a potentially slow initial page load.
    const initialRefresh = refresh();
    await Promise.race([initialRefresh, closedPromise]);
    await closedPromise;
  } finally {
    close();
  }

  return { closed: true, page: activeId, selectedIndex, contentPositions: { ...contentPositions } };
}

module.exports = { MENU_ITEMS, buildModuleRows, getModuleState, getPageModel, getSelectableRows, renderDashboardScreen, runDashboardTui };
