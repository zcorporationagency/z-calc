'use strict';
/** Variasi Pythagoras dan harga proporsional. */
const { ZError } = require('../../utils/guard');
const { NUM, n, show, out, word, MONEY, simple } = require('./shared');

const FAMILIES = [];
// Pythagoras: variasi "sisi alas", "sisi 8 cm dan 15 cm"
FAMILIES.push({
  id: 'pythagoras-bebas', re: new RegExp(`\\bsiku-?\\s?siku\\b.*?\\bsisi(?:\\s+(?:tegak|alas))?\\s+${NUM}\\s*(cm|m|km|mm|dm)?\\s+dan\\s+(?:sisi\\s+)?(?:(?:tegak|alas|tinggi)\\s+)?${NUM}(?=.*\\b(?:sisi\\s+miring|hipotenusa)\\w*)(?!.*\\bsisi\\s+miring(?:nya)?\\s+\\d)`, 'i'),
  run(m) { const a = n(m[1]), b = n(m[3]), c = Math.sqrt(a * a + b * b), u = m[2]; return out({ formula: ['c = √(a² + b²)'], subst: `√(${show(a)}² + ${show(b)}²)`, steps: [`${show(a * a)} + ${show(b * b)} = ${show(a * a + b * b)}`, `√${show(a * a + b * b)} = ${show(c)}`], result: +c.toPrecision(12), label: 'sisi miring', unit: u, verification: { kind: 'word-problem', context: { operation: 'pythagoras-hypotenuse', givens: { a, b } } } }); },
});

FAMILIES.push({ // "harga 3 baju 150000, berapa harga 7 baju"
  id: 'harga-proporsional', re: new RegExp(`\\bharga\\s+${NUM}\\s+([a-z]+)\\s+(?:adalah\\s+|yaitu\\s+)?${NUM}${MONEY}[\\s,.]+(?:maka\\s+)?(?:berapa(?:kah)?\\s+)?harga\\s+${NUM}\\s+\\2\\b`, 'i'),
  run(m) { const q = n(m[1]), total = n(m[3]), q2 = n(m[4]); if (!q) throw new ZError('Jumlah tidak boleh 0'); return simple('harga satuan × jumlah baru', `${show(total)} / ${show(q)} × ${show(q2)}`, total / q * q2, { unit: 'rupiah' }); },
});

module.exports = FAMILIES;
