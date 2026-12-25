'use strict';
/** Bahasa operasi aritmetika berurutan yang harus dipertahankan sebagai satu soal. */
const { NUM, n, show, out } = require('./shared');
const { ZError } = require('../../utils/guard');
const RE = new RegExp(`^\\s*(?:jumlahkan|jumlah)\\s+${NUM}\\s+(?:dan|dengan)\\s+${NUM}\\s+(?:lalu|kemudian)\\s+(?:kalikan|dikalikan)\\s+${NUM}\\s*$`, 'i');
module.exports = [{
  id: 'aritmatika-operasi-berurutan', re: RE,
  run(match) {
    const a = n(match[1]), b = n(match[2]), factor = n(match[3]);
    if (![a, b, factor].every(Number.isFinite)) throw new ZError('Semua nilai operasi harus berupa bilangan finite');
    const sum = a + b, result = sum * factor;
    if (!Number.isFinite(result)) throw new ZError('Hasil operasi berurutan berada di luar rentang Number');
    return out({ formula: ['hasil = (a + b) × c'], subst: `(${show(a)} + ${show(b)}) × ${show(factor)}`, steps: [`Jumlahkan: ${show(a)} + ${show(b)} = ${show(sum)}`, `Kalikan: ${show(sum)} × ${show(factor)} = ${show(result)}`], result, verification: `(${a}+${b})*${factor}` });
  },
}];
