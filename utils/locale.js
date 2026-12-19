'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
/**
 * Format angka untuk TAMPILAN. Data internal (hasil, verifikasi, tes) selalu bergaya mesin: 24,000 dan 2.5.
 * Mode "id" (default) menampilkan 24.000 dan 2,5. Hanya dipakai di lapisan tampil (terminal, file hasil).
 */
let mode = 'id';
const scoped = new AsyncLocalStorage();
const get = () => (scoped.getStore() && scoped.getStore().mode) || mode;
function set(m) {
  if (!['id', 'en'].includes(m)) throw new Error('Format angka: id atau en');
  const current = scoped.getStore();
  if (current) current.mode = m;
  else mode = m;
  return m;
}
function runWith(m, callback) {
  if (!['id', 'en'].includes(m)) throw new Error('Format angka: id atau en');
  if (typeof callback !== 'function') throw new TypeError('callback harus berupa function');
  return scoped.run({ mode: m }, callback);
}

const THOUSANDS = /^-?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/; // awalan 0 (0,625) = desimal gaya Indonesia, bukan ribuan
const DECIMAL = /^-?\d+\.\d+$/;
/** "24,000" → "24.000", "2.5" → "2,5", "1,234.5" → "1.234,5". Teks berisi [ atau { (matriks/daftar) tidak diubah. */
function insideFunctionArgs(source, index) {
  let depth = 0, open = -1;
  for (let i = index - 1; i >= 0; i--) {
    if (source[i] === ')') depth++;
    else if (source[i] === '(') {
      if (depth === 0) { open = i; break; }
      depth--;
    }
  }
  return open >= 0 && /[A-Za-z_]\w*\s*$/.test(source.slice(0, open));
}
function localize(text, m = mode) {
  if (m !== 'id' || typeof text !== 'string' || /[\[{]/.test(text)) return text;
  return text.replace(/(?<![\w.,])-?\d[\d,]*(?:\.\d+)?(?!\d)/g, (tok, offset, source) => {
    // Koma adalah separator argumen fungsi. Pertahankan titik desimal di dalam
    // fungsi agar round(2.567, 2) tidak berubah menjadi bentuk ambigu 2,567, 2.
    if (insideFunctionArgs(source, offset)) return tok;
    if (THOUSANDS.test(tok)) return tok.replace(/,/g, '\u0000').replace('.', ',').replace(/\u0000/g, '.');
    if (DECIMAL.test(tok)) return tok.replace('.', ',');
    return tok;
  });
}
module.exports = { get, set, runWith, localize };
