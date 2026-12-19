'use strict';
/**
 * Pecahan eksak (BigInt). Dipakai untuk soal pecahan, peluang, dan hasil rasional
 * supaya jawabannya 234/31, bukan 7.548387096774194.
 */
const { ZError } = require('../../utils/guard');

const abs = (a) => (a < 0n ? -a : a);
function gcd(a, b) { a = abs(a); b = abs(b); while (b) { [a, b] = [b, a % b]; } return a; }

class Fraction {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new ZError('Penyebut pecahan tidak boleh 0');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(n, d = 1) { return new Fraction(n, d); }
  /** Dari desimal terbatas seperti "0.25" atau "-3.5" (tanpa galat floating point). */
  static parse(text) {
    const m = String(text).trim().match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!m) throw new ZError(`Bukan bilangan: ${text}`);
    const frac = m[3] || '';
    const n = BigInt(m[2] + frac) * (m[1] ? -1n : 1n);
    return new Fraction(n, 10n ** BigInt(frac.length));
  }
  add(o) { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Fraction(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0n) throw new ZError('Pembagian dengan nol'); return new Fraction(this.n * o.d, this.d * o.n); }
  neg() { return new Fraction(-this.n, this.d); }
  isInteger() { return this.d === 1n; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
}

module.exports = { Fraction, gcd };
