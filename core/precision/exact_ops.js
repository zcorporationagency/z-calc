'use strict';
/**
 * + − × ÷ atas nilai desimal secara eksak (pecahan BigInt), dibulatkan sekali di akhir.
 * Input bukan finite jatuh kembali ke aritmetika Number biasa.
 */
const { toFraction, toNumber } = require('./unit_factors');

function combine(values, exactOp, floatOp) {
  const parts = values.map(toFraction);
  if (parts.some(p => !p)) return values.reduce(floatOp);
  if (exactOp === 'div' && parts.slice(1).some(p => p.n === 0n)) return values.reduce(floatOp);
  return toNumber(parts.reduce((a, b) => a[exactOp](b)));
}

/** Teks desimal → [mantissa, eksponen10] tanpa gcd, agar residual matriks cepat. */
function decimal(value) {
  const [, int, frac = '', exp = '0'] = String(value).match(/^(-?\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/);
  return [BigInt(int + frac), Number(exp) - frac.length];
}

/** b − Σ aᵢxᵢ, eksak lalu dibulatkan sekali. Semua argumen harus finite. */
function residual(b, row, x) {
  const terms = [decimal(b), ...row.map((v, i) => {
    const [m, e] = decimal(v), [n, f] = decimal(x[i]);
    return [-m * n, e + f];
  })];
  const low = Math.min(...terms.map(t => t[1]));
  const total = terms.reduce((sum, [m, e]) => sum + m * 10n ** BigInt(e - low), 0n);
  return Number(`${total}e${low}`);
}

module.exports = {
  residual,
  add: (...v) => combine(v, 'add', (a, b) => a + b),
  sub: (...v) => combine(v, 'sub', (a, b) => a - b),
  mul: (...v) => combine(v, 'mul', (a, b) => a * b),
  div: (...v) => combine(v, 'div', (a, b) => a / b),
};
