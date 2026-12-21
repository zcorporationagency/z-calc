'use strict';
/** Tabel nilai fungsi: "tabel x^2 dari 1 sampai 5" atau "tabel x^2 1 5 0.5". */
const { ZError } = require('../utils/guard');
const parser = require('../core/expr-parser');
const expr = require('../core/expression-evaluator');
const prep = require('../core/prepare');

const N = '([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)';
const RE = new RegExp(`^tabel\\s+(.+?)\\s+(?:dari\\s+)?${N}\\s+(?:sampai|hingga|s/d|ke)?\\s*${N}(?:\\s+(?:langkah|step|selang)?\\s*${N})?$`, 'i');
const MAX_ROWS = 200;

module.exports = {
  name: 'tabel',
  description: 'Tabel nilai fungsi f(x) pada selang tertentu',
  keywords: [],
  patterns: [{ re: { test: (t) => RE.test(t.trim()) }, w: 45 }],
  formulas: { tabel: 'nilai f(x) dihitung di x = awal, awal+langkah, …, akhir' },
  note: 'Tabel',
  solve(input, ctx) {
    const m = RE.exec(input.trim());
    if (!m) throw new ZError('Format: tabel <ekspresi dalam x> dari <awal> sampai <akhir> [langkah]', 'Contoh: tabel x^2 dari 1 sampai 5');
    const a = Number(m[2]), b = Number(m[3]), step = m[4] === undefined ? (b >= a ? 1 : -1) : Number(m[4]);
    if (![a, b, step].every(Number.isFinite)) throw new ZError('Batas dan langkah tabel harus berupa angka finite');
    if (step === 0 || (b - a) / step < 0) throw new ZError('Langkah tidak sesuai arah selang atau bernilai nol');
    const intervals = Math.abs((b - a) / step);
    if (!Number.isFinite(intervals) || intervals + 1 > MAX_ROWS + 1e-9) throw new ZError(`Terlalu banyak baris (maks ${MAX_ROWS})`, 'Perbesar langkah');
    const text = prep.symbolize(m[1]);
    const ast = parser.parse(text, { functions: new Set(Object.keys(expr.BUILTINS)) });
    const rows = []; const samples = []; const angle = (ctx && ctx.angle) || 'deg';
    const count = Math.floor(intervals + 1e-9);
    let lastValue = null;
    const undefinedAt = [];
    for (let i = 0; i <= count; i++) {
      const x = +(a + i * step).toPrecision(12);
      let display;
      try {
        const value = expr.evaluate(ast, { variables: { x }, angle });
        display = expr.format(value);
        const numericValue = value && typeof value.toNumber === 'function' ? value.toNumber() : Number(value);
        samples.push({ x, value: Number.isFinite(numericValue) ? numericValue : null, undefined: !Number.isFinite(numericValue) });
        if (i === count) lastValue = value;
      } catch {
        display = '—';
        samples.push({ x, value: null, undefined: true });
        undefinedAt.push(x);
        if (i === count) lastValue = null;
      }
      rows.push(`x = ${x}  →  ${display}`);
    }
    const notes = [];
    if (undefinedAt.length) notes.push(`Fungsi tidak terdefinisi pada ${undefinedAt.length} titik: ${undefinedAt.join(', ')}`);
    const lastX = a + count * step;
    if (Math.abs(lastX - b) > 1e-10 * Math.max(1, Math.abs(b))) notes.push(`Langkah tidak mencapai batas akhir ${b}; baris terakhir berada di x = ${+lastX.toPrecision(12)}`);
    return { formula: [`f(x) = ${m[1].trim()}`], subst: `x dari ${a} sampai ${b}, langkah ${step}`, steps: [`${rows.length} baris`], result: lastValue, resultLines: rows, ...(notes.length ? { notes } : {}), verificationSpec: { kind: 'function-table', context: { expression: text, angle, samples } } };
  },
};
