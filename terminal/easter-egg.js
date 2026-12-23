'use strict';

const MAIN_MESSAGE = 'jika kau memang mencintai nya maka biarkan dia bahagia dengan pilihan nya';
const SIGNATURE = '-Z-CALC EASTER EGG -';
const FULL_MESSAGE = `${MAIN_MESSAGE} ${SIGNATURE}`;
const EXIT_HINT = 'Ctrl+C untuk keluar';
const ENTER_ALT_SCREEN = '\u001b[?1049h';
const LEAVE_ALT_SCREEN = '\u001b[?1049l';
const HIDE_CURSOR = '\u001b[?25l';
const SHOW_CURSOR = '\u001b[?25h';
const RESET = '\u001b[0m';

function isTrigger(input) {
  return typeof input === 'string' && /^gua\s+-\s+dia$/i.test(input.trim());
}

function wrapWords(value, maxWidth) {
  const width = Math.max(1, Math.floor(maxWidth));
  const words = String(value).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      if (word.length <= width) line = word;
      else {
        for (let i = 0; i < word.length; i += width) lines.push(word.slice(i, i + width));
      }
      continue;
    }
    if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      if (word.length <= width) line = word;
      else {
        line = '';
        for (let i = 0; i < word.length; i += width) lines.push(word.slice(i, i + width));
      }
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function renderFrame(columns = 80, rows = 24, frame = 0, options = {}) {
  const width = Math.max(20, Math.floor(Number(columns) || 80));
  const height = Math.max(8, Math.floor(Number(rows) || 24));
  const unicode = options.unicode !== false;
  const chars = unicode
    ? { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│' }
    : { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' };
  const canvas = Array.from({ length: height }, () => Array(width).fill(' '));

  const maxTextWidth = Math.max(10, Math.min(70, width - 4));
  const messageLines = wrapWords(MAIN_MESSAGE, maxTextWidth);
  const signatureLines = wrapWords(SIGNATURE, maxTextWidth);
  const exitLines = wrapWords(EXIT_HINT, maxTextWidth);
  let content = [...messageLines, ...signatureLines, '', ...exitLines];
  let hintOutside = false;
  if (content.length + 2 > height) {
    // Pada layar pendek, prioritaskan teks pesan utuh di dalam kotak; petunjuk keluar dipindah ke bawah kotak.
    content = [...messageLines, ...signatureLines];
    hintOutside = true;
  }
  const textWidth = Math.max(...content.map(line => line.length));
  const boxWidth = Math.min(width, Math.max(12, textWidth + 4));
  const boxHeight = content.length + 2;
  const totalHeight = boxHeight + (hintOutside ? 1 : 0);
  const left = Math.max(0, Math.floor((width - boxWidth) / 2));
  const top = Math.max(0, Math.floor((height - totalHeight) / 2));
  const right = Math.min(width - 1, left + boxWidth - 1);
  const bottom = Math.min(height - 1, top + boxHeight - 1);

  // Hujan emotikon bergerak deterministik supaya mudah diuji dan tidak memakai Math.random().
  const tick = Math.max(0, Math.floor(frame));
  for (let col = 1; col < width - 2; col += 5) {
    for (let drop = 0; drop < 3; drop++) {
      const y = (tick + col * 3 + drop * 7) % height;
      if (y >= top && y <= bottom && col + 1 >= left && col <= right) continue;
      canvas[y][col] = ':';
      canvas[y][col + 1] = '(';
    }
  }

  const put = (y, x, value) => {
    if (y < 0 || y >= height || x < 0 || x >= width) return;
    for (const ch of String(value)) {
      if (x >= width) break;
      canvas[y][x++] = ch;
    }
  };
  const horizontal = chars.h.repeat(Math.max(0, right - left - 1));
  put(top, left, chars.tl + horizontal + chars.tr);
  put(bottom, left, chars.bl + horizontal + chars.br);
  for (let y = top + 1; y < bottom; y++) {
    put(y, left, chars.v);
    put(y, right, chars.v);
  }
  content.forEach((line, index) => {
    const y = top + 1 + index;
    if (y >= bottom) return;
    const startX = left + Math.max(1, Math.floor((boxWidth - line.length) / 2));
    put(y, startX, line.slice(0, Math.max(0, right - startX)));
  });
  if (hintOutside && bottom + 1 < height) {
    const hintX = Math.max(0, Math.floor((width - EXIT_HINT.length) / 2));
    put(bottom + 1, hintX, EXIT_HINT);
  }

  return canvas.map(line => line.join('').replace(/\s+$/u, '')).join('\n');
}

function colorize(frame, enabled) {
  if (!enabled) return frame;
  return frame.replace(/:\(/g, '\u001b[38;5;203m:(\u001b[0m');
}

function writeSafe(stream, value) {
  if (!stream || stream.destroyed || typeof stream.write !== 'function') return;
  try { stream.write(value); } catch { /* terminal may have closed */ }
}

function play(options = {}) {
  const stdin = options.stdin || process.stdin;
  const stdout = options.stdout || process.stdout;
  const rl = options.readlineInterface || null;
  const color = options.color !== false;
  const unicode = options.unicode !== false;
  const intervalMs = Math.max(60, Math.min(500, Number(options.intervalMs) || 120));

  const render = options.render || renderFrame;
  const paint = options.colorize || colorize;

  if (!stdin.isTTY || !stdout.isTTY) {
    const fallback = render(80, options.fallbackRows || 16, 0, { unicode: false });
    writeSafe(stdout, `${fallback}\n\nEaster egg hanya dianimasikan pada terminal interaktif.\n`);
    return Promise.resolve({ animated: false, reason: 'non-tty' });
  }

  return new Promise((resolve) => {
    let active = true;
    let timer = null;
    let frame = 0;
    let rawBefore = Boolean(stdin.isRaw);
    let keypressHandler = null;
    let dataHandler = null;
    let signalHandler = null;
    let termHandler = null;
    let inputCloseHandler = null;
    let outputCloseHandler = null;
    let resizeHandler = null;
    let settled = false;

    const draw = () => {
      if (!active) return;
      const cols = Math.max(20, Number(stdout.columns) || 80);
      const rows = Math.max(8, Number(stdout.rows) || 24);
      const content = paint(render(cols, rows, frame++, { unicode }), color);
      writeSafe(stdout, `\u001b[H\u001b[2J${content}\u001b[0m`);
    };

    const cleanup = () => {
      if (timer) clearInterval(timer);
      timer = null;
      if (resizeHandler) stdout.removeListener('resize', resizeHandler);
      if (keypressHandler) stdin.removeListener('keypress', keypressHandler);
      if (dataHandler) stdin.removeListener('data', dataHandler);
      if (signalHandler) process.removeListener('SIGINT', signalHandler);
      if (termHandler) process.removeListener('SIGTERM', termHandler);
      if (inputCloseHandler) { stdin.removeListener('end', inputCloseHandler); stdin.removeListener('close', inputCloseHandler); }
      if (outputCloseHandler) stdout.removeListener('close', outputCloseHandler);
      if (rl) {
        rl.line = '';
        rl.cursor = 0;
        rl.pause();
      } else if (typeof stdin.setRawMode === 'function') {
        try { stdin.setRawMode(rawBefore); } catch { /* stream may no longer be a TTY */ }
      }
      writeSafe(stdout, `${RESET}${SHOW_CURSOR}${LEAVE_ALT_SCREEN}`);
      if (typeof options.onActiveChange === 'function') options.onActiveChange(null);
    };

    const stop = () => {
      if (!active) return;
      active = false;
      cleanup();
      if (!settled) {
        settled = true;
        resolve({ animated: true, reason: 'ctrl-c' });
      }
    };

    if (typeof options.onActiveChange === 'function') options.onActiveChange(stop);
    termHandler = () => {
      stop();
      // Restore terminal state first, then preserve the operating system's SIGTERM exit behavior.
      try { process.kill(process.pid, 'SIGTERM'); } catch { process.exit(143); }
    };
    inputCloseHandler = stop;
    outputCloseHandler = stop;
    process.on('SIGTERM', termHandler);
    stdin.on('end', inputCloseHandler);
    stdin.on('close', inputCloseHandler);
    stdout.on('close', outputCloseHandler);
    writeSafe(stdout, `${ENTER_ALT_SCREEN}${HIDE_CURSOR}\u001b[2J\u001b[H`);
    draw();
    resizeHandler = draw;
    stdout.on('resize', resizeHandler);
    timer = setInterval(draw, intervalMs);

    if (rl) {
      keypressHandler = (_str, key) => {
        if (key && key.ctrl && key.name === 'c') stop();
      };
      stdin.on('keypress', keypressHandler);
      // Resume only while the animation runs, so readline can translate Ctrl+C to keypress.
      rl.line = '';
      rl.cursor = 0;
      rl.resume();
    } else {
      // One-shot CLI mode has no readline Interface; raw input lets Ctrl+C be handled immediately.
      try { stdin.setRawMode(true); } catch { /* TTY may not expose setRawMode */ }
      dataHandler = (chunk) => {
        if (String(chunk).includes('\u0003')) stop();
      };
      stdin.on('data', dataHandler);
      stdin.resume();
      signalHandler = stop;
      process.on('SIGINT', signalHandler);
    }
  });
}

module.exports = {
  MAIN_MESSAGE,
  SIGNATURE,
  FULL_MESSAGE,
  EXIT_HINT,
  isTrigger,
  wrapWords,
  renderFrame,
  play,
};
