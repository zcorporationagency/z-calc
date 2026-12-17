'use strict';
/** Aritmatika: + − × ÷ % (mod), kurung, faktorial, persen. Memakai mesin ekspresi bersama (ctx.evalExpr). */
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
    abs: ([x]) => Math.abs(x),
    round: ([x, d = 0]) => Math.round(x * 10 ** d) / 10 ** d,
    floor: ([x]) => Math.floor(x),
    ceil: ([x]) => Math.ceil(x),
    max: (a) => Math.max(...a),
    min: (a) => Math.min(...a),
  },
  solve: (input, ctx) => ctx.evalExpr(input),
};
