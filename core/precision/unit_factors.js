'use strict';
/** Faktor konversi sebagai pecahan eksak, sehingga pembulatan hanya terjadi sekali di akhir. */
const { Fraction } = require('../engines/fraction');
const N = require('../engines/numeric');

/** Teks desimal (boleh notasi e) → pecahan; null bila bukan desimal terbatas. */
function toFraction(value) {
  const m = String(value).trim().match(/^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d{1,3}))?$/);
  if (!m) return null;
  const digits = m[3] || '', exponent = Number(m[4] || 0) - digits.length;
  const n = BigInt(m[2] + digits) * (m[1] === '-' ? -1n : 1n);
  return exponent >= 0 ? new Fraction(n * 10n ** BigInt(exponent)) : new Fraction(n, 10n ** BigInt(-exponent));
}

/** value × from ÷ to secara eksak; null bila salah satu bukan desimal terbatas. */
function convertExact(value, from, to) {
  const parts = [value, from, to].map(toFraction);
  if (parts.some(part => !part) || parts[2].n === 0n) return null;
  return parts[0].mul(parts[1]).div(parts[2]);
}

const toNumber = f => N.Decimal.from(f.n).div(N.Decimal.from(f.d)).toNumber();

module.exports = { toFraction, convertExact, toNumber };
