'use strict';
/** Konfigurasi tema (neon/mono/matrix/sunset), banner ASCII art, glyph, dan deteksi kemampuan terminal. */
const os = require('os');
const christmas = require('./christmas');

const THEMES = {
  neon: {
    label: 'NEON', grad: ['#00FFFF', '#FF00FF', '#39FF14'],
    p: { primary: '#00FFFF', secondary: '#FF00FF', accent: '#39FF14', purple: '#8A2BE2', yellow: '#FFFF00', error: '#FF3355', text: '#E8E8FF', dim: '#7A7AA0' },
  },
  mono: {
    label: 'MONO', grad: ['#FFFFFF', '#8C8C8C'],
    p: { primary: '#FFFFFF', secondary: '#BDBDBD', accent: '#FFFFFF', purple: '#9E9E9E', yellow: '#E0E0E0', error: '#FF5555', text: '#EEEEEE', dim: '#777777' },
  },
  matrix: {
    label: 'MATRIX', grad: ['#005F1B', '#00FF41', '#D0FFD0'],
    p: { primary: '#00FF41', secondary: '#00B33C', accent: '#39FF14', purple: '#2E9E4F', yellow: '#ADFF2F', error: '#FF3355', text: '#C8FFC8', dim: '#2E7D32' },
  },
  sunset: {
    label: 'SUNSET', grad: ['#FFD200', '#FF512F', '#DD2476'],
    p: { primary: '#FFB347', secondary: '#FF5E78', accent: '#FFD93D', purple: '#B44CFF', yellow: '#FFE66D', error: '#FF3355', text: '#FFE8D6', dim: '#B07A6A' },
  },
  christmas: {
    label: 'CHRISTMAS', grad: ['#F4FAFF', '#A9D4F5'],
    p: { primary: '#A9D4F5', secondary: '#A9D4F5', accent: '#7EE2A0', purple: '#7D8AA8', yellow: '#FFD166', error: '#E8394A', text: '#F4FAFF', dim: '#7D8AA8' },
  },
  halloween: {
    label: 'HALLOWEEN', grad: ['#FF7A00', '#7B2CFF', '#A6FF00'],
    p: { primary: '#FF8A00', secondary: '#9B4DFF', accent: '#B8FF3B', purple: '#6F2DBD', yellow: '#FFD166', error: '#FF3B30', text: '#F3E9FF', dim: '#8C789F' },
  },
};

const GLYPH_U = {
  pi: 'π', check: '✓', arrow: '→', dot: '·', approx: '≈', mul: '×', div: '÷', sqrt: '√', cbrt: '∛', sup: true, spin: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'],
  box: { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║' },
  rbox: { tl: '╭', tr: '╮', bl: '╰', br: '╯', h: '─', v: '│' },
  icons: { module: '🔀', pick: '⚡', formula: '📐', subst: '🔢', steps: '🧮', result: '✅', info: '💡', error: '❌' },
};
const GLYPH_A = {
  pi: 'pi', check: 'v', arrow: '->', dot: '.', approx: '~', mul: '*', div: '/', sqrt: 'sqrt', cbrt: 'cbrt', sup: false, spin: ['|', '/', '-', '\\'],
  box: { tl: '+', tr: '+', bl: '+', br: '+', h: '=', v: '|' },
  rbox: { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' },
  icons: { module: '[>]', pick: '[*]', formula: '[F]', subst: '[S]', steps: '[=]', result: '[OK]', info: '[i]', error: '[!]' },
};

// Banner "Z-CALC" (ANSI Shadow). Fallback ASCII dirakit per huruf agar rapi.
const BANNER_U = [
  '  ███████╗       ██████╗ █████╗ ██╗      ██████╗',
  '  ╚══███╔╝      ██╔════╝██╔══██╗██║     ██╔════╝',
  '    ███╔╝ █████╗██║     ███████║██║     ██║     ',
  '   ███╔╝  ╚════╝██║     ██╔══██║██║     ██║     ',
  '  ███████╗      ╚██████╗██║  ██║███████╗╚██████╗',
  '  ╚══════╝       ╚═════╝╚═╝  ╚═╝╚══════╝ ╚═════╝',
];
const LET = {
  Z: [' _____ ', '|__  / ', '  / /  ', ' / /_  ', '/____| '],
  '-': ['        ', '        ', ' _____  ', '|_____| ', '        '],
  C: ['  ____ ', ' / ___|', '| |    ', '| |___ ', ' \\____|'],
  A: ['    _    ', '   / \\   ', '  / _ \\  ', ' / ___ \\ ', '/_/   \\_\\'],
  L: [' _      ', '| |     ', '| |     ', '| |___  ', '|_____| '],
};
const BANNER_A = [0, 1, 2, 3, 4].map((r) => ' ' + 'Z-CALC'.split('').map((ch) => LET[ch][r]).join(''));

// ---------- util warna ----------
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); };
function ramp(stops, n) {
  if (n <= 1) return [stops[0]];
  return Array.from({ length: n }, (_, i) => {
    const pos = (i / (n - 1)) * (stops.length - 1), k = Math.min(Math.floor(pos), stops.length - 2);
    return mix(stops[k], stops[k + 1], pos - k);
  });
}
function to256([r, g, b]) {
  if (r === g && g === b) return r < 8 ? 16 : r > 248 ? 231 : Math.round(((r - 8) / 247) * 24) + 232;
  return 16 + 36 * Math.round((r / 255) * 5) + 6 * Math.round((g / 255) * 5) + Math.round((b / 255) * 5);
}
const to16 = ([r, g, b]) => (Math.max(r, g, b) > 200 ? 90 : 30) + ((r > 127 ? 1 : 0) | (g > 127 ? 2 : 0) | (b > 127 ? 4 : 0));

// ---------- deteksi terminal ----------
/** 0 = tanpa warna, 1 = 16 warna, 2 = 256 warna, 3 = truecolor (24-bit). */
function detectColorLevel(env = process.env, plat = process.platform, tty = process.stdout.isTTY) {
  if (env.NO_COLOR) return 0;
  if (env.FORCE_COLOR) return { 0: 0, 1: 1, 2: 2 }[env.FORCE_COLOR] ?? 3;
  if (!tty || env.TERM === 'dumb') return 0;
  if (env.COLORTERM === 'truecolor' || env.COLORTERM === '24bit') return 3;
  if ((env.PREFIX || '').includes('com.termux') || env.TERMUX_VERSION) return 3;
  if (plat === 'win32') {
    if (env.WT_SESSION || env.TERM_PROGRAM === 'vscode' || env.ConEmuANSI === 'ON' || /xterm/.test(env.TERM || '')) return 3;
    const [maj, , build] = os.release().split('.').map(Number);
    if (maj >= 10 && build >= 14931) return 3; // Win10 Creators Update+
    return maj >= 10 ? 2 : 1; // CMD lama: matikan truecolor, fallback 256 / 16
  }
  if (/256/.test(env.TERM || '')) return 2;
  return 1;
}

function detectUnicode(env = process.env, plat = process.platform) {
  if (plat === 'win32') return Boolean(env.WT_SESSION || env.TERM_PROGRAM || env.ConEmuANSI || /xterm/.test(env.TERM || '') || /utf-?8/i.test(env.LANG || ''));
  const l = env.LC_ALL || env.LC_CTYPE || env.LANG || '';
  if (!l || /utf-?8/i.test(l)) return true;
  return !(/^(C|POSIX)$/i.test(l) || l.includes('.')); // charset non-UTF-8 → ASCII
}

/** Bangun objek UI (palet, glyph, painter) untuk level warna & Unicode tertentu. */
function createUI({ level = 3, unicode = true, theme = 'neon' } = {}) {
  const ui = { level, unicode, g: unicode ? GLYPH_U : GLYPH_A, names: [...Object.keys(THEMES), 'helloween'] };
  ui.setTheme = (name) => {
    const canonical = name === 'helloween' ? 'halloween' : name;
    if (!THEMES[canonical]) return false;
    Object.assign(ui, { themeName: canonical, pal: THEMES[canonical].p, grad: THEMES[canonical].grad, label: THEMES[canonical].label });
    return true;
  };
  ui.setTheme(THEMES[theme] ? theme : 'neon');
  ui.fg = (key) => {
    if (!level) return '';
    const rgb = hex2rgb(key[0] === '#' ? key : ui.pal[key]);
    return level === 3 ? `\x1b[38;2;${rgb.join(';')}m` : level === 2 ? `\x1b[38;5;${to256(rgb)}m` : `\x1b[${to16(rgb)}m`;
  };
  ui.paint = (key, text) => (level ? ui.fg(key) + text + '\x1b[0m' : text);
  ui.bold = (t) => (level ? `\x1b[1m${t}\x1b[22m` : t);
  ui.dim = (t) => (level ? `\x1b[2m${t}\x1b[22m` : t);
  ui.gradText = (text) => {
    const chars = [...text], cols = ramp(ui.grad, Math.max(2, chars.length));
    return level ? chars.map((c, i) => ui.fg(cols[i]) + c).join('') + '\x1b[0m' : text;
  };
  ui.banner = () => {
    const rows = unicode ? BANNER_U : BANNER_A, cols = ramp(ui.grad, rows.length); // gradient per-baris
    if (ui.themeName === 'christmas') return christmas.banner(ui, rows, cols);
    return rows.map((r, i) => ui.paint(cols[i], r));
  };
  ui.sub = () => {
    const b = ui.g.rbox, t = `Z-CALC • ${ui.themeName}`, w = t.length + 6, ind = ' '.repeat(7);
    if (ui.themeName === 'christmas') return ['', ind + ui.paint('dim', t), ''];
    return [
      ind + ui.paint('purple', b.tl + b.h.repeat(w) + b.tr),
      ind + ui.paint('purple', b.v) + '   ' + ui.gradText(t) + '   ' + ui.paint('purple', b.v),
      ind + ui.paint('purple', b.bl + b.h.repeat(w) + b.br),
    ];
  };
  return ui;
}

module.exports = { THEMES, createUI, detectColorLevel, detectUnicode, mix, ramp };
