'use strict';
/** Logaritma: log (basis 10), ln, log2, log10, log basis-n (logb, "log basis 2 dari 8", ²log 8), exp. */
const { ZError } = require('../utils/guard');
const finite = (x, label = 'Argumen') => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new ZError(`${label} harus berupa bilangan finite`); return x; };
const pos = (x) => { finite(x, 'Argumen logaritma'); if (!(x > 0)) throw new ZError('Logaritma hanya untuk bilangan > 0', `Kamu memberi ${x}`); return x; };
const finiteResult = (value, label) => { if (!Number.isFinite(value)) throw new ZError(`${label} berada di luar rentang numerik yang didukung`); return value; };
const logBase = (base, value) => {
  finite(base, 'Basis logaritma');
  if (!(base > 0) || base === 1) throw new ZError('Basis logaritma harus > 0 dan ≠ 1');
  const argument = pos(value);
  const stableLog = x => Math.abs(x - 1) < 0.5 ? Math.log1p(x - 1) : Math.log(x);
  return finiteResult(stableLog(argument) / stableLog(base), 'Logaritma basis');
};
module.exports = {
  name: 'logaritma',
  description: 'log (basis 10), ln, log2, log10, log basis-n (log basis 2 dari 8, logb(2,8)), exp',
  keywords: ['log', 'ln', 'logaritma', 'logb', 'log2', 'log10', 'basis'],
  patterns: [{ re: /\b(?:log|ln|log2|log10|logb|exp)\b|log_|[⁰¹²³⁴⁵⁶⁷⁸⁹]log/i, w: 5 }],
  formulas: { log: 'log x = log₁₀ x', ln: 'ln x = logₑ x', basis: 'logₐ x = ln x / ln a', sifat: 'logₐ(xy) = logₐx + logₐy' },
  note: 'log = log₁₀ · ln = logₑ · logₐ(x) = ln x ÷ ln a',
  functions: {
    log: ([x]) => Math.log10(pos(x)), log10: ([x]) => Math.log10(pos(x)), log2: ([x]) => Math.log2(pos(x)),
    ln: ([x]) => Math.log(pos(x)), exp: ([x]) => { const input = finite(x); const value = finiteResult(Math.exp(input), 'Eksponensial'); if (input < 0 && value === 0) throw new ZError('Eksponensial mengalami underflow'); return value; },
    logb: ([b, x]) => logBase(b, x),
  },
  solve: (input, ctx) => ctx.evalExpr(input),
};
