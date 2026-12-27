'use strict';
const config = require('../../config');

/** Rapikan noise representasi Number tanpa memotong lebih dari presisi aman binary64. */
const clean = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || Number.isInteger(value)) return value;
  const digits = Math.max(1, Math.min(15, config.get().precision.significantDigits || 15));
  return parseFloat(value.toPrecision(digits));
};

/** Normalisasi hanya -0; residual kecil yang masih direpresentasikan Number harus dipertahankan. */
const snap = (result) => (Object.is(result, -0) ? 0 : result);

/**
 * Normalisasi hanya untuk sudut kuadran yang dikenali secara tepat.
 * Jangan memakai ambang absolut pada nilai fungsi: sin(1e-13 rad) tetap nonzero.
 */
function trigZero(name, value, angle, radians = false) {
  if (typeof angle !== 'number' || !Number.isFinite(angle)) return value;
  let quadrant;
  if (radians) {
    const quarterTurn = Math.PI / 2;
    const nearest = Math.round(angle / quarterTurn);
    if (angle !== nearest * quarterTurn) return value;
    quadrant = nearest;
  } else {
    if (angle % 90 !== 0) return value;
    quadrant = angle / 90;
  }
  const q = ((quadrant % 4) + 4) % 4;
  if (name === 'sin') return [0, 1, 0, -1][q];
  if (name === 'cos') return [1, 0, -1, 0][q];
  if (name === 'tan' && q % 2 === 0) return 0;
  if (name === 'cot' && q % 2 === 1) return 0;
  return value;
}

module.exports = { clean, snap, trigZero };
