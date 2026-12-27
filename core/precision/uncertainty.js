'use strict';
/**
 * Ketidakpastian PENGUKURAN (bukan galat floating-point), orde pertama.
 * Asumsi: besaran saling independen, sehingga digabung akar jumlah kuadrat.
 */
const { ZError } = require('../../utils/guard');

function measurement(value, uncertainty = 0) {
  if (!Number.isFinite(value) || !Number.isFinite(uncertainty) || uncertainty < 0) throw new ZError('Pengukuran butuh nilai finite dan ketidakpastian finite non-negatif');
  return Object.freeze({ value, uncertainty });
}

/** "10.0 ± 0.1" atau "10,0 +- 0,1". Tanpa ± dianggap eksak. */
function parse(text) {
  const parts = String(text).split(/±|\+-|\+\/-/).map(part => part.trim().replace(',', '.'));
  if (parts.length > 2 || parts.some(part => part === '')) throw new ZError('Format pengukuran: 10.0 ± 0.1');
  return measurement(Number(parts[0]), parts.length === 2 ? Number(parts[1]) : 0);
}

/** Jumlah digit signifikan pada teks input (nol di akhir bilangan bulat dianggap tidak signifikan). */
function significantDigits(text) {
  const m = String(text).trim().replace(',', '.').match(/^[+-]?(\d*)(\.(\d*))?(?:[eE][+-]?\d+)?$/);
  if (!m || !(m[1] || m[3])) throw new ZError(`Bukan bilangan: ${text}`);
  let digits = (m[1] + (m[3] || '')).replace(/^0+/, '');
  if (!m[2]) digits = digits.replace(/0+$/, '');
  return digits.length;
}

const hypot = Math.hypot;
const add = (a, b) => measurement(a.value + b.value, hypot(a.uncertainty, b.uncertainty));
const sub = (a, b) => measurement(a.value - b.value, hypot(a.uncertainty, b.uncertainty));
const mul = (a, b) => measurement(a.value * b.value, hypot(b.value * a.uncertainty, a.value * b.uncertainty));
function div(a, b) {
  if (b.value === 0) throw new ZError('Pembagian dengan nol');
  const value = a.value / b.value;
  return measurement(value, hypot(a.uncertainty / b.value, value * b.uncertainty / b.value));
}
function pow(a, n) {
  if (!Number.isFinite(n)) throw new ZError('Pangkat harus finite');
  return measurement(a.value ** n, Math.abs(n * a.value ** (n - 1)) * a.uncertainty);
}

module.exports = { measurement, parse, significantDigits, add, sub, mul, div, pow };
