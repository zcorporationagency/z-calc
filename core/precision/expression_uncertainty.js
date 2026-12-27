'use strict';
/**
 * Parser ekspresi pengukuran dengan perambatan linear orde pertama.
 * Tiap literal ± adalah sumber galat sendiri; variabel membawa sumbernya,
 * sehingga "x=10±0.1; x-x" menghasilkan 0 ± 0.
 */
const { measurement } = require('./uncertainty');
const { ZError } = require('../../utils/guard');

/** value + Map(sumber → turunan × ketidakpastian). */
const make = (value, parts = new Map()) => {
  if (!Number.isFinite(value) || [...parts.values()].some(v => !Number.isFinite(v))) throw new ZError('Hasil pengukuran tidak finite');
  return { value, parts };
};
function blend(value, a, da, b, db) {
  const parts = new Map();
  for (const [key, v] of a.parts) parts.set(key, da * v);
  if (b) for (const [key, v] of b.parts) parts.set(key, (parts.get(key) || 0) + db * v);
  return make(value, parts);
}

function evaluate(text) {
  const source = String(text).replace(/\+\/-|\+-/g, '±').replace(/×/g, '*').replace(/÷/g, '/').replace(/(\d),(\d)/g, '$1.$2');
  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|\S/g) || [];
  if (tokens.length > 200) throw new ZError('Ekspresi pengukuran terlalu panjang');
  const variables = new Map();
  let i = 0, sources = 0;
  const bad = () => new ZError('Format pengukuran tidak valid', 'Contoh: ukur x=10±0.1; y=5±0.2; x*y');
  const take = () => tokens[i++];
  const number = () => { const n = Number(take()); if (!Number.isFinite(n)) throw bad(); return n; };
  const isName = t => /^[A-Za-z_]/.test(t || '');
  function atom() {
    if (tokens[i] === '(') { take(); const v = sum(); if (take() !== ')') throw bad(); return v; }
    if (isName(tokens[i])) {
      const name = take();
      if (tokens[i] === '(') throw new ZError(`Fungsi "${name}" belum didukung pada ukur`, 'Gunakan + - * / ^ dan tanda kurung');
      if (!variables.has(name)) throw new ZError(`Variabel pengukuran "${name}" belum didefinisikan`);
      return variables.get(name);
    }
    const value = number();
    if (tokens[i] !== '±') return make(value);
    take();
    return make(value, new Map([[sources++, number()]]));
  }
  function power() {
    const base = atom();
    if (tokens[i] !== '^') return base;
    take();
    const exponent = unary();
    if (exponent.parts.size) throw new ZError('Pangkat berketidakpastian belum didukung');
    const n = exponent.value;
    return blend(base.value ** n, base, base.parts.size && n !== 0 ? n * base.value ** (n - 1) : 0);
  }
  function unary() {
    if (tokens[i] === '-') { take(); const v = unary(); return blend(-v.value, v, -1); }
    return power();
  }
  function product() {
    let v = unary();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = take(), w = unary();
      if (op === '/' && w.value === 0) throw new ZError('Pembagian dengan nol');
      v = op === '*' ? blend(v.value * w.value, v, w.value, w, v.value)
        : blend(v.value / w.value, v, 1 / w.value, w, -v.value / w.value / w.value);
    }
    return v;
  }
  function sum() {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const sign = take() === '+' ? 1 : -1, w = product();
      v = blend(v.value + sign * w.value, v, 1, w, sign);
    }
    return v;
  }
  while (isName(tokens[i]) && tokens[i + 1] === '=') {
    const name = take(); take();
    variables.set(name, sum());
    if (take() !== ';') throw bad();
  }
  const out = sum();
  if (i !== tokens.length) throw bad();
  return measurement(out.value, Math.hypot(...out.parts.values()));
}

module.exports = { evaluate };
