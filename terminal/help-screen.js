'use strict';

const ENTER_ALT_SCREEN = '\u001b[?1049h';
const LEAVE_ALT_SCREEN = '\u001b[?1049l';
const HIDE_CURSOR = '\u001b[?25l';
const SHOW_CURSOR = '\u001b[?25h';
const RESET = '\u001b[0m';
const CLEAR_HOME = '\u001b[H\u001b[2J';

function wrapWords(value, maxWidth) {
  const width = Math.max(8, Math.floor(maxWidth));
  const words = String(value).split(/\s+/u).filter(Boolean);
  const output = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      if (word.length <= width) current = word;
      else {
        for (let i = 0; i < word.length; i += width) output.push(word.slice(i, i + width));
      }
    } else if (current.length + 1 + word.length <= width) current += ` ${word}`;
    else {
      output.push(current);
      if (word.length <= width) current = word;
      else {
        current = '';
        for (let i = 0; i < word.length; i += width) output.push(word.slice(i, i + width));
      }
    }
  }
  if (current) output.push(current);
  return output.length ? output : [''];
}

function normalizeLines(lines, width) {
  const result = [];
  const contentWidth = Math.max(12, width);
  for (const item of lines || []) {
    if (!item || item.type === 'blank') { result.push({ type: 'blank', text: '' }); continue; }
    const text = String(item.text ?? '');
    const indent = item.type === 'code' ? '  ' : item.type === 'muted' ? '  ' : '';
    const wrapped = wrapWords(text, Math.max(8, contentWidth - indent.length));
    wrapped.forEach((part, index) => result.push({ type: item.type || 'body', text: `${indent}${index && item.type === 'code' ? '  ' : ''}${part}` }));
  }
  return result;
}

function styleLine(item, ui) {
  if (!ui) return item.text;
  if (item.type === 'title') return ui.bold(ui.paint('primary', item.text));
  if (item.type === 'section') return ui.bold(ui.paint('accent', item.text));
  if (item.type === 'label') return ui.paint('secondary', item.text);
  if (item.type === 'code') return ui.paint('primary', item.text);
  if (item.type === 'muted') return ui.dim(item.text);
  return ui.paint('text', item.text);
}

function padVisible(value, width) {
  const text = String(value);
  return text.length >= width ? text.slice(0, width) : text + ' '.repeat(width - text.length);
}

function renderFrame(options = {}) {
  const width = Math.max(24, Math.floor(Number(options.width) || 80));
  const height = Math.max(8, Math.floor(Number(options.height) || 24));
  const ui = options.ui || null;
  const unicode = options.unicode !== false;
  const border = unicode ? '─' : '-';
  const contentWidth = Math.max(12, width - 4);
  const contentHeight = Math.max(1, height - 5);
  const lines = normalizeLines(options.lines || [], contentWidth);
  const maxOffset = Math.max(0, lines.length - contentHeight);
  const offset = Math.max(0, Math.min(maxOffset, Math.floor(Number(options.offset) || 0)));
  const visible = lines.slice(offset, offset + contentHeight);
  const header1 = padVisible(` Z-CALC ${options.version || ''}  /  PUSAT BANTUAN`, width);
  const header2 = padVisible(' ↑/↓ gulir   PgUp/PgDn halaman   Home/End lompat   Ctrl+C kembali', width);
  const separator = border.repeat(width);
  const body = visible.map((line) => {
    const padded = { ...line, text: padVisible(line.text, contentWidth) };
    return `  ${styleLine(padded, ui)}`;
  });
  while (body.length < contentHeight) body.push(' '.repeat(width));
  const footerText = ` Baris ${Math.min(lines.length, offset + 1)}-${Math.min(lines.length, offset + contentHeight)} dari ${lines.length}  |  Ctrl+C: kembali ke π>`;
  const footer = padVisible(footerText, width);
  return [header1, header2, separator, ...body, separator, footer].join('\n');
}

function writeSafe(stream, value) {
  if (!stream || stream.destroyed || typeof stream.write !== 'function') return;
  try { stream.write(value); } catch { /* stream terminal dapat terputus */ }
}

function open(options = {}) {
  const stdin = options.stdin || process.stdin;
  const stdout = options.stdout || process.stdout;
  const rl = options.readlineInterface || null;
  const lines = options.lines || [];
  const ui = options.ui || null;
  const unicode = options.unicode !== false;
  const version = options.version || '';

  if (!stdin.isTTY || !stdout.isTTY || !rl) {
    const width = 100;
    const wrappedCount = normalizeLines(lines, width - 4).length;
    const frame = renderFrame({ width, height: Math.max(24, wrappedCount + 5), lines, ui, unicode, version, offset: 0 });
    writeSafe(stdout, `${frame}\n`);
    return Promise.resolve({ interactive: false, reason: 'non-tty' });
  }

  return new Promise((resolve) => {
    let active = true;
    let offset = 0;
    let keypressHandler = null;
    let resizeHandler = null;
    let termHandler = null;
    let inputCloseHandler = null;
    let outputCloseHandler = null;
    let settled = false;

    const draw = () => {
      if (!active) return;
      const width = Math.max(24, Number(stdout.columns) || 80);
      const height = Math.max(8, Number(stdout.rows) || 24);
      const normalized = normalizeLines(lines, Math.max(12, width - 4));
      const contentHeight = Math.max(1, height - 5);
      const maxOffset = Math.max(0, normalized.length - contentHeight);
      offset = Math.max(0, Math.min(maxOffset, offset));
      const frame = renderFrame({ width, height, lines, ui, unicode, version, offset });
      writeSafe(stdout, `${CLEAR_HOME}${frame}${RESET}`);
    };

    const cleanup = () => {
      if (keypressHandler) stdin.removeListener('keypress', keypressHandler);
      if (resizeHandler) stdout.removeListener('resize', resizeHandler);
      if (termHandler) process.removeListener('SIGTERM', termHandler);
      if (inputCloseHandler) { stdin.removeListener('end', inputCloseHandler); stdin.removeListener('close', inputCloseHandler); }
      if (outputCloseHandler) stdout.removeListener('close', outputCloseHandler);
      if (rl) {
        rl.line = '';
        rl.cursor = 0;
        rl.pause();
      }
      writeSafe(stdout, `${RESET}${SHOW_CURSOR}${LEAVE_ALT_SCREEN}`);
      if (typeof options.onActiveChange === 'function') options.onActiveChange(null);
    };

    const stop = (reason = 'ctrl-c') => {
      if (!active) return;
      active = false;
      cleanup();
      if (!settled) {
        settled = true;
        resolve({ interactive: true, reason });
      }
    };

    if (typeof options.onActiveChange === 'function') options.onActiveChange(stop);
    termHandler = () => {
      stop('sigterm');
      try { process.kill(process.pid, 'SIGTERM'); } catch { process.exit(143); }
    };
    inputCloseHandler = () => stop('input-closed');
    outputCloseHandler = () => stop('output-closed');
    process.on('SIGTERM', termHandler);
    stdin.on('end', inputCloseHandler);
    stdin.on('close', inputCloseHandler);
    stdout.on('close', outputCloseHandler);

    keypressHandler = (_character, key = {}) => {
      if (!active) return;
      const width = Math.max(24, Number(stdout.columns) || 80);
      const height = Math.max(8, Number(stdout.rows) || 24);
      const normalized = normalizeLines(lines, Math.max(12, width - 4));
      const page = Math.max(1, height - 7);
      if (key.name === 'up') offset -= 1;
      else if (key.name === 'down') offset += 1;
      else if (key.name === 'pageup') offset -= page;
      else if (key.name === 'pagedown') offset += page;
      else if (key.name === 'home') offset = 0;
      else if (key.name === 'end') offset = normalized.length;
      else if (key.name === 'escape' || (key.name === 'q' && !key.ctrl && !key.meta)) { stop('key'); return; }
      // Input biasa tidak boleh tertinggal di buffer readline ketika layar bantuan sedang aktif.
      if (rl && rl.line) { rl.line = ''; rl.cursor = 0; }
      draw();
    };
    stdin.on('keypress', keypressHandler);
    resizeHandler = draw;
    stdout.on('resize', resizeHandler);
    writeSafe(stdout, `${ENTER_ALT_SCREEN}${HIDE_CURSOR}`);
    draw();
    rl.line = '';
    rl.cursor = 0;
    rl.resume();
  });
}

module.exports = { wrapWords, normalizeLines, renderFrame, open };
