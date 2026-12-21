'use strict';
/** Pangkat & akar: ^, **, pangkat, √, sqrt, akar, ∛, cbrt, akar pangkat n. */
const { ZError } = require('../utils/guard');
const Numeric = require('../core/engines/numeric');
const finite = (x, label = 'Argumen') => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new ZError(`${label} harus berupa bilangan finite`); return x; };
const finiteResult = (x, label) => { if (!Number.isFinite(x)) throw new ZError(`${label} berada di luar rentang numerik yang didukung`); return x; };
const sqrt = ([x]) => {
  finite(x);
  if (x < 0) throw new ZError('Akar kuadrat bilangan negatif tidak real', 'Hasilnya bilangan kompleks (belum didukung)');
  return Math.sqrt(x);
};
module.exports = {
  name: 'pangkat_akar',
  description: 'Pangkat (^, **, pangkat), akar kuadrat/kubik/pangkat-n (√, ∛, sqrt, cbrt)',
  keywords: ['akar', 'pangkat', 'sqrt', 'cbrt', 'root', 'eksponen'],
  patterns: [{ re: /[√∛^]|\*\*/, w: 3 }, { re: /\b(?:pangkat|akar|sqrt|cbrt|root)\b/i, w: 4 }],
  formulas: { pangkat: 'aⁿ = a × a × … × a (n kali)', akar2: '√a = a^(1/2)', akar3: '∛a = a^(1/3)', akarn: 'ⁿ√a = a^(1/n)' },
  note: 'aⁿ = a × … × a (n kali) · √a = a^(1/2) · ∛a = a^(1/3)',
  functions: {
    sqrt, akar: sqrt,
    cbrt: ([x]) => finiteResult(Math.cbrt(finite(x)), 'Akar kubik'),
    root: ([n, x]) => Numeric.nthRoot(finite(x), n),
    pow: ([a, b]) => Numeric.pow(finite(a), finite(b, 'Pangkat')),
  },
  solve: (input, ctx) => ctx.evalExpr(input),
};
