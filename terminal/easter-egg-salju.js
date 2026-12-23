'use strict';
/** Easter egg "salju": hujan salju, tumpukan salju, boneka salju, dan satu kotak pesan. */
const base = require('./easter-egg');
const christmas = require('../config/christmas');
const { createUI, detectColorLevel } = require('../config/terminal-theme');

const MAIN_MESSAGE = 'di saat orang lain berbahagia dengan orang yang dicintainya di hari natal aku masih berusaha menjalani hidup tanpa dirimu walaupun kamu sudah bahagia dengan orang lain, jika ada yang ingin aku minta dari sinterklas maka aku ingin dia memberikan ku kesempatan untuk kembali ke masa masa indah bersamamu,';
const SIGNATURE = '-Z-CALC EASTER EGG, MERRY CHRISTMAS I MISS YOU-';

function isTrigger(input) {
  return typeof input === 'string' && /^salju$/i.test(input.trim());
}

/** Deterministik (tanpa Math.random): tampilan hanya bergantung pada ukuran dan nomor frame. */
function renderFrame(columns = 80, rows = 24, frame = 0, options = {}) {
  const width = Math.max(20, Math.floor(Number(columns) || 80));
  const height = Math.max(8, Math.floor(Number(rows) || 24));
  const unicode = options.unicode !== false;
  const tick = Math.max(0, Math.floor(frame));
  const c = unicode ? { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│', low: '▒', top: '▄' } : { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|', low: '#', top: '_' };
  const canvas = Array.from({ length: height }, () => Array(width).fill(' '));
  const put = (y, x, text) => { if (y >= 0 && y < height) [...text].forEach((ch, i) => { if (x + i >= 0 && x + i < width) canvas[y][x + i] = ch; }); };

  // hujan salju
  for (let col = 0; col < width; col += 3) {
    for (let drop = 0; drop < 2; drop++) put((tick + col * 7 + drop * 11) % height, col, (col + drop) % 2 ? '.' : '*');
  }

  const textWidth = Math.max(10, Math.min(56, width - 4));
  const text = [...base.wrapWords(MAIN_MESSAGE, textWidth), '', ...base.wrapWords(SIGNATURE, textWidth)];
  const pile = height - (text.length + 2) >= 4 ? 2 : height - (text.length + 2) >= 2 ? 1 : 0;
  const man = christmas.snowman(unicode).map((parts) => parts.map((p) => p[1]).join(''));
  const showMan = height - pile - (text.length + 2) - 1 >= man.length && width >= 24;

  // layar sangat kecil: isi kotak digulung pelan, pesan tidak dipotong
  const room = height - pile - 3;
  const scroll = Math.max(0, text.length - room);
  const offset = scroll ? Math.min(scroll, Math.max(0, (Math.floor(tick / 8) % (scroll + 8)) - 4)) : 0;
  const shown = text.slice(offset, offset + Math.max(1, room));

  // tumpukan salju
  if (pile) {
    put(height - 1, 0, c.low.repeat(width));
    if (pile === 2) put(height - 2, 0, Array.from({ length: width }, (_, i) => ((i % 11) < 6 ? c.top : c.low)).join(''));
  }
  if (showMan) man.forEach((row, i) => put(height - pile - man.length + i, Math.max(1, Math.floor(width * 0.72)), row));

  const boxWidth = Math.min(width, textWidth + 4);
  const left = Math.floor((width - boxWidth) / 2);
  const free = height - pile - (showMan ? man.length : 0) - shown.length - 2;
  const top = Math.max(0, Math.floor(free / 2));
  put(top, left, c.tl + c.h.repeat(boxWidth - 2) + c.tr);
  shown.forEach((line, i) => {
    const pad = Math.floor((boxWidth - 2 - line.length) / 2);
    put(top + 1 + i, left, c.v + (' '.repeat(pad) + line).padEnd(boxWidth - 2) + c.v);
  });
  put(top + shown.length + 1, left, c.bl + c.h.repeat(boxWidth - 2) + c.br);
  if (top + shown.length + 2 < height - pile - (showMan ? man.length : 0)) {
    put(top + shown.length + 2, Math.max(0, Math.floor((width - base.EXIT_HINT.length) / 2)), base.EXIT_HINT);
  }
  return canvas.map((row) => row.join('').replace(/\s+$/u, '')).join('\n');
}

function colorize(frame, enabled) {
  if (!enabled) return frame;
  const ui = createUI({ level: detectColorLevel() || 1 });
  const snow = ui.fg(christmas.SNOW);
  return snow + frame
    .replace(/\(([•o])>([•o])\)/g, (_, a, b) => `(${a}${ui.fg(christmas.ORANGE)}>${snow}${b})`)
    .replace(/\\\( : \)\//g, () => `\\( ${ui.fg(christmas.RED)}:${snow} )/`) + '\u001b[0m';
}

function play(options = {}) {
  return base.play({ intervalMs: 180, ...options, render: renderFrame, colorize, fallbackRows: 24 });
}

module.exports = { MAIN_MESSAGE, SIGNATURE, isTrigger, renderFrame, play };
