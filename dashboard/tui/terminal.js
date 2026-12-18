'use strict';

const readline = require('node:readline');

/** Owns terminal state for the TUI and restores it on normal/error exits. */
function createTerminalController({ stdin, stdout, onKey, onResize, onSignal }) {
  const previousRaw = Boolean(stdin.isRaw);
  const previousPaused = typeof stdin.isPaused === 'function' ? stdin.isPaused() : false;
  let active = false;
  let rawModeChanged = false;
  let inputResumed = false;
  let alternateScreenEntered = false;

  const keypress = (text, key) => onKey(text, key || {});
  const resize = () => onResize();
  const signal = () => onSignal();
  const exit = () => stop();

  function stop() {
    const shouldRestore = active || rawModeChanged || inputResumed || alternateScreenEntered;
    if (!shouldRestore) return;
    active = false;

    stdin.removeListener('keypress', keypress);
    stdout.removeListener('resize', resize);
    process.removeListener('SIGINT', signal);
    process.removeListener('SIGTERM', signal);
    process.removeListener('exit', exit);

    if (rawModeChanged) {
      try { stdin.setRawMode(previousRaw); } catch {}
      rawModeChanged = false;
    }
    if (inputResumed) {
      try {
        if (previousPaused && typeof stdin.pause === 'function') stdin.pause();
        else if (typeof stdin.resume === 'function') stdin.resume();
      } catch {}
      inputResumed = false;
    }
    if (alternateScreenEntered) {
      alternateScreenEntered = false;
      try { stdout.write('\x1b[?25h\x1b[?1049l\x1b[0m\n'); } catch {}
    }
  }

  function start() {
    if (active) throw new Error('Dashboard TUI terminal controller sudah berjalan.');
    if (!stdin.isTTY || !stdout.isTTY || typeof stdin.setRawMode !== 'function') {
      throw new Error('Dashboard TUI membutuhkan terminal interaktif yang mendukung raw mode.');
    }

    try {
      readline.emitKeypressEvents(stdin);
      stdin.setRawMode(true);
      rawModeChanged = true;
      stdin.resume();
      inputResumed = true;
      stdin.on('keypress', keypress);
      stdout.on('resize', resize);
      process.on('SIGINT', signal);
      process.on('SIGTERM', signal);
      process.once('exit', exit);
      active = true;
      // Mark before writing so a partial/failed write still triggers restoration.
      alternateScreenEntered = true;
      stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H');
    } catch (error) {
      stop();
      throw error;
    }
  }

  return { start, stop };
}

module.exports = { createTerminalController };
