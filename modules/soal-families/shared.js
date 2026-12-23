'use strict';
/** Pola angka, pembentuk hasil, dan helper bersama untuk semua keluarga soal cerita. */
const { ZError } = require('../../utils/guard');
const fmt = require('../../utils/format');
const { Fraction } = require('../../core/engines/fraction');
const numeric = require('../../core/engines/numeric');
const quantities = require('../lib/quantities');

const NUM = '(-?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:[.,]\\d+)?)';
/** "34.000" → 34000 (titik ribuan), "3,5" → 3.5, "3.5" → 3.5 */
const n = (s) => { const t = String(s); return /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t) ? Number(t.replace(/\./g, '').replace(',', '.')) : Number(t.replace(',', '.')); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const PER = '(?:per|tiap|setiap|masing-masing|satuan)';
const show = (v) => fmt.num(v, { digits: 12, thousands: true });
const rp = (v) => `Rp ${show(v)}`;

function out({ formula, subst, steps, result, label, unit, resultLines, notes, verification, interpretationFit }) {
  if (typeof result === 'number' && !Number.isFinite(result)) throw new ZError('Hasil soal cerita berada di luar rentang numerik yang didukung');
  const verificationSpec = typeof verification === 'string'
    ? { kind: 'numeric', input: verification }
    : verification;
  return {
    formula: [].concat(formula || []), subst, steps: steps || [], result,
    label, unit, resultLines, notes,
    ...(verificationSpec ? { verificationSpec } : {}),
    ...(interpretationFit ? { interpretationFit } : {}),
  };
}
function fractionInteger(text, label) {
  let value = String(text).trim();
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(value)) value = value.replace(/\./g, '');
  if (!/^-?\d+$/.test(value)) throw new ZError(`${label} harus berupa integer; angka desimal tidak boleh dipotong`);
  return numeric.assertBigIntSize(BigInt(value));
}
/** Hasil pecahan eksak tetap disimpan sebagai pembilang/penyebut BigInt. */
function fractionOut(f, base) {
  numeric.assertBigIntSize(f.n);
  numeric.assertBigIntSize(f.d);
  const approximate = f.toNumber();
  const lines = f.isInteger()
    ? [String(f)]
    : [String(f), Number.isFinite(approximate) ? `≈ ${show(approximate)}` : '≈ di luar rentang Number'];
  if (base.unit) lines[0] += ` ${base.unit}`;
  return out({
    ...base,
    result: Number.isFinite(approximate) ? approximate : null,
    resultLines: lines,
    verification: base.verification || {
      kind: 'fraction-approximation',
      context: { numerator: String(f.n), denominator: String(f.d) },
    },
  });
}

const COUNT = '(\\d+|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)';
const word = (w) => ({ satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 }[String(w).toLowerCase()] ?? n(w));
const MONEY = '(?:\\s*(?:rupiah|rp))?';
const simple = (formula, subst, result, extra = {}) => out({ formula: [formula], subst, steps: [`${subst} = ${show(result)}`], result, ...extra });

const UNITS_RE = '(?:mm|cm|dm|km|m)';
const lastWord = (text, words) => { let best = null, at = -1; for (const w of words) { const i = text.toLowerCase().lastIndexOf(w); if (i > at) { at = i; best = w; } } return best; };
const sq = (u) => (u ? `${u}²` : '');
const cu = (u) => (u ? `${u}³` : '');

module.exports = { NUM, n, gcd, PER, show, rp, out, fractionInteger, fractionOut, COUNT, word, MONEY, simple, UNITS_RE, lastWord, sq, cu };
