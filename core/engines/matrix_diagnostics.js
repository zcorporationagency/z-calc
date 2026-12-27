'use strict';
/** Diagnostik stabilitas: seberapa jauh jawaban bisa berubah bila input berubah sedikit. */
const M = require('./matrix');

const { POLICY } = require('../precision/precision_policy');

const SENSITIVE = POLICY.matrix.sensitive;
const NEAR_SINGULAR = POLICY.matrix.nearSingular;

/** Pantau pivot eliminasi: rasio pivot terkecil/terbesar dan faktor pertumbuhan. */
function pivotReport(A) {
  const [rows, columns] = M.validate(A);
  const U = A.map(row => row.slice());
  const largest = Math.max(...A.map(row => Math.max(...row.map(Math.abs))));
  const pivots = [];
  let peak = largest;
  for (let k = 0; k < Math.min(rows, columns); k++) {
    let p = k;
    for (let i = k + 1; i < rows; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
    [U[k], U[p]] = [U[p], U[k]];
    pivots.push(Math.abs(U[k][k]));
    if (U[k][k] === 0) continue;
    for (let i = k + 1; i < rows; i++) {
      const factor = U[i][k] / U[k][k];
      for (let j = k; j < columns; j++) { U[i][j] -= factor * U[k][j]; peak = Math.max(peak, Math.abs(U[i][j])); }
    }
  }
  const max = Math.max(...pivots);
  const ratio = max === 0 ? 0 : Math.min(...pivots) / max;
  return { pivots, ratio, growth: largest === 0 ? 1 : peak / largest, weak: ratio < POLICY.matrix.weakPivot };
}

const normInf = A => Math.max(...A.map(row => row.reduce((sum, v) => sum + Math.abs(v), 0)));

/** Condition number norma-∞: ‖A‖·‖A⁻¹‖. Infinity bila invers tidak dapat dihitung. */
function conditionNumber(A) {
  const [rows, columns] = M.validate(A);
  if (rows !== columns) throw new Error('Condition number hanya untuk matriks persegi');
  try { return normInf(A) * normInf(M.inverse(A)); } catch (error) {
    if (error && error.isZ) return Infinity;
    throw error;
  }
}

/** Residual relatif ‖Ax−b‖ / (‖A‖‖x‖+‖b‖). */
function scaledResidual(A, x, b) {
  const residual = Math.max(...A.map((row, i) => Math.abs(row.reduce((sum, v, j) => sum + v * x[j], -b[i]))));
  const scale = normInf(A) * Math.max(...x.map(Math.abs)) + Math.max(...b.map(Math.abs));
  return scale === 0 ? 0 : residual / scale;
}

function diagnose(A) {
  const value = conditionNumber(A);
  const status = value >= NEAR_SINGULAR ? 'near-singular' : value >= SENSITIVE ? 'sensitive' : 'stable';
  const warning = status === 'stable' ? null
    : `Peringatan: matriks ${status === 'sensitive' ? 'sensitif' : 'hampir singular'} (condition number ≈ ${value.toExponential(2)}); perubahan kecil pada input bisa mengubah hasil secara besar.`;
  return { conditionNumber: value, status, warning, pivot: pivotReport(A) };
}

module.exports = { pivotReport, conditionNumber, scaledResidual, diagnose, SENSITIVE, NEAR_SINGULAR };
