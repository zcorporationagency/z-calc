'use strict';
/**
 * Utilitas format: angka (desimal = titik, ribuan = koma), lebar teks terminal,
 * pecahan, dan fallback ASCII untuk terminal tanpa Unicode.
 */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
let UNI = true;
const setUnicode = (b) => { UNI = !!b; };
const isUnicode = () => UNI;
const sup = (n) => String(n).split('').map((c) => SUP[c] || c).join('');

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;
const stripAnsi = (s) => String(s).replace(ANSI, '');

// Lebar sel terminal sebuah code point (emoji & CJK = 2).
function cw(cp) {
  if (cp === 0xfe0f || cp === 0x200d || (cp >= 0x300 && cp <= 0x36f)) return 0;
  if (cp >= 0x1f000 || cp === 0x26a1 || cp === 0x2705 || cp === 0x274c) return 2;
  if ((cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xff01 && cp <= 0xff60)) return 2;
  return 1;
}
const vlen = (s) => { let n = 0; for (const ch of stripAnsi(s)) n += cw(ch.codePointAt(0)); return n; };
const padEnd = (s, n) => s + ' '.repeat(Math.max(0, n - vlen(s)));

function wrap(text, width) {
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if (cur && vlen(cur) + 1 + vlen(w) > width) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) out.push(cur);
  return out;
}

/** Format angka. digits = angka signifikan, thousands = pemisah ribuan. */
function num(v, o = {}) {
  const { digits = 10, thousands = false } = o;
  if (typeof v !== 'number') return String(v);
  if (Number.isNaN(v)) return 'NaN';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
  if (v === 0) return '0';
  let s = Number.isSafeInteger(v) ? String(v) : String(parseFloat(v.toPrecision(digits)));
  const m = s.match(/^(-?[\d.]+)e([+-]\d+)$/);
  if (m) return UNI ? `${m[1]}×10${sup(parseInt(m[2], 10))}` : `${m[1]}e${m[2]}`;
  if (thousands && Math.abs(v) >= 10000) {
    const [i, d] = s.split('.');
    s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '');
  }
  return s;
}

/** Pendekatan pecahan p/q (null jika bukan pecahan "bersih"). */
function frac(v, maxDen = 100) {
  if (!Number.isFinite(v) || Number.isInteger(v)) return null;
  const x = Math.abs(v);
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0, b = x;
  for (let i = 0; i < 24; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(x - h1 / k1) < 1e-10 * Math.max(1, x)) break;
    const f = b - a; if (f < 1e-12) break;
    b = 1 / f;
  }
  if (k1 <= 1 || Math.abs(x - h1 / k1) > 1e-9 * Math.max(1, x)) return null;
  return `${v < 0 ? '-' : ''}${h1}/${k1}`;
}

const ASCII_MAP = [
  [/[×·∙⋅]/g, '*'], [/÷/g, '/'], [/π/g, 'pi'], [/√(\w+|\([^)]*\))/g, (m, a) => 'sqrt(' + a.replace(/^\(|\)$/g, '') + ')'], [/∛(\w+|\([^)]*\))/g, (m, a) => 'cbrt(' + a.replace(/^\(|\)$/g, '') + ')'], [/√/g, 'sqrt'], [/∛/g, 'cbrt'], [/[ₑ]/g, 'e'], [/ₐ/g, 'a'], [/…/g, '...'], [/Σ/g, 'sum'], [/σ/g, 'sigma'], [/θ/g, 'theta'], [/±/g, '+/-'], [/\u0304/g, ''], [/─|═/g, '-'], [/↑/g, '^'], [/↓/g, 'v'], [/·/g, '*'], [/−/g, '-'],
  [/≈/g, '~'], [/°/g, ' deg'], [/→/g, '->'], [/⟹/g, '=>'], [/≠/g, '!='], [/≤/g, '<='],
  [/≥/g, '>='], [/∞/g, 'inf'], [/•/g, '-'], [/½/g, '1/2'], [/′/g, "'"], [/∫/g, 'int'], [/∂/g, 'd'],
];
/** Ubah teks Unicode menjadi ASCII murni (untuk --ascii / CMD lama). */
const SUPERSCRIPT_MAP = Object.freeze({
  '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9',
  '⁺':'+','⁻':'-','⁼':'=','⁽':'(','⁾':')','ⁿ':'n','ⁱ':'i','ˣ':'x','ʸ':'y','ᵀ':'T',
  'ᵃ':'a','ᵇ':'b','ᶜ':'c','ᵈ':'d','ᵉ':'e','ᶠ':'f','ᵍ':'g','ʰ':'h','ʲ':'j','ᵏ':'k',
  'ˡ':'l','ᵐ':'m','ᵒ':'o','ᵖ':'p','ʳ':'r','ˢ':'s','ᵗ':'t','ᵘ':'u','ᵛ':'v','ʷ':'w','ᶻ':'z'
});
const SUPERSCRIPT_RE = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱˣʸᵀᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷᶻ]+/g;
function toAscii(s) {
  let r = String(s).replace(SUPERSCRIPT_RE, (match) => {
    const exponent = [...match].map((character) => SUPERSCRIPT_MAP[character] || character).join('');
    return match.length === 1 ? `^${exponent}` : `^(${exponent})`;
  });
  for (const [re, to] of ASCII_MAP) r = r.replace(re, to);
  r = r.replace(/[₀-₉]+/g, (m) => m.split('').map((c) => c.charCodeAt(0) - 0x2080).join(''));
  return r.replace(/[^\x00-\x7F]/g, '?'); // eslint-disable-line no-control-regex
}

module.exports = { num, frac, sup, toAscii, stripAnsi, vlen, padEnd, wrap, setUnicode, isUnicode };
