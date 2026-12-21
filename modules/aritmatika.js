'use strict';
/** Aritmatika: + − × ÷ % (mod), kurung, faktorial, persen. Memakai mesin ekspresi bersama (ctx.evalExpr). */
const N = require('../core/engines/numeric');
const { ZError } = require('../utils/guard');

function finiteArg(value, label = 'Argumen') {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ZError(`${label} harus berupa bilangan finite`);
  return value;
}
function round([value, digits = 0]) {
  finiteArg(value, 'Nilai round');
  if (!Number.isInteger(digits) || Math.abs(digits) > 1000) {
    throw new ZError('Jumlah digit round() harus integer antara -1000 dan 1000');
  }
  const rounded = N.roundDecimal(value, digits).toNumber();
  if (!Number.isFinite(rounded)) throw new ZError('Hasil round() berada di luar rentang Number');
  return rounded;
}
function extrema(fn, name) {
  return values => {
    if (!values.length) throw new ZError(`${name} membutuhkan sedikitnya satu argumen`);
    values.forEach((value, index) => finiteArg(value, `Argumen ${index + 1} ${name}`));
    return fn(...values);
  };
}

module.exports = {
  name: 'aritmatika',
  description: 'Operasi dasar: + − × ÷ mod, kurung (PEMDAS), faktorial, persen',
  keywords: ['tambah', 'kurang', 'kali', 'bagi', 'dikali', 'dibagi', 'plus', 'minus', 'modulo', 'mod', 'persen', 'faktorial', 'ans'],
  patterns: [
    { re: /^\s*(?:[\d\s+\-*/^().,%!×÷:xπ·]|pi|\be\b|ans|abs|round|floor|ceil|max|min)+$/i, w: 2 },
    { re: /\d\s*(?:%|persen)\s*(?:dari|of)/i, w: 6 },
    { re: /\b(?:abs|round|floor|ceil|max|min)\s*\(/i, w: 5 },
    { re: /[\d)]\s*[-+*/×÷:·%]\s*[\d(]/, w: 1 },
    { re: /\bans\b/i, w: 3 },
  ],
  formulas: { penjumlahan: 'a + b', pengurangan: 'a − b', perkalian: 'a × b', pembagian: 'a ÷ b', modulo: 'a mod b = sisa bagi', persen: 'p% dari n = p/100 × n', faktorial: 'n! = n × (n−1) × … × 1' },
  note: 'Urutan operasi (PEMDAS/BODMAS): kurung → pangkat/akar → × ÷ → + −',
  functions: {
    abs: ([x]) => Math.abs(finiteArg(x)),
    round,
    floor: ([x]) => Math.floor(finiteArg(x)),
    ceil: ([x]) => Math.ceil(finiteArg(x)),
    max: extrema(Math.max, 'max'),
    min: extrema(Math.min, 'min'),
  },
  solve: (input, ctx) => ctx.evalExpr(input),
};
