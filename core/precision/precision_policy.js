'use strict';
/**
 * Satu tempat untuk aturan metode numerik adaptif: toleransi dan pembagian awal.
 * Cakupan: integral, turunan, matriks, serta toleransi dasar pencarian akar dan verifier.
 * Ambang khusus per jenis pemeriksaan tetap berada di tempatnya.
 */
const config = require('../../config');

const POLICY = Object.freeze({
  // Jumlah panel awal ganjil-prima agar fungsi periodik tidak "bersembunyi" di titik sampel.
  integral: Object.freeze({ panels: 17 }),
  root: Object.freeze({ tolerance: 1e-9, scanZero: 1e-6, residual: 1e-10, duplicate: 1e-7, integerSnap: 1e-9 }),
  verifier: Object.freeze({ absolute: 1e-9, relative: 1e-8, closeAbsolute: 1e-8, closeRelative: 1e-7, rootSet: 1e-7 }),
  matrix: Object.freeze({ sensitive: 1e8, nearSingular: 1e12, weakPivot: 1e-8, refinementSteps: 3, svdSweeps: 60 }),
});

/** Toleransi integral: eksplisit = absolut (kompatibel); default = relatif terhadap skala integran. */
function integralTolerance(scale, explicit) {
  if (explicit !== undefined) return explicit;
  const base = config.get().precision.tolerance;
  return scale > 0 && Number.isFinite(scale) ? Math.max(base * scale, Number.MIN_VALUE) : base;
}

function derivativeTolerance(options = {}) {
  const base = config.get().precision.tolerance;
  return {
    absolute: options.absoluteTolerance === undefined ? base : options.absoluteTolerance,
    relative: options.relativeTolerance === undefined ? base : options.relativeTolerance,
  };
}

module.exports = { POLICY, integralTolerance, derivativeTolerance };
