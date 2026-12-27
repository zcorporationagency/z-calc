'use strict';

/**
 * Shared numeric verification policy.
 *
 * Absolute tolerance protects values near zero; relative tolerance scales with
 * the magnitude being compared. Limits are intentionally bounded so callers
 * cannot accidentally turn a permissive comparison into a false proof.
 */
const { POLICY } = require('../precision/precision_policy');
const DEFAULT_TOLERANCE = Object.freeze({ absolute: POLICY.verifier.absolute, relative: POLICY.verifier.relative });
const MAX_TOLERANCE = 1e-2;

function normalizeTolerance(value, fallback = DEFAULT_TOLERANCE) {
  const source = value == null ? fallback : value;
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return { ok: false, reason: 'Toleransi harus berupa objek { absolute, relative }.' };
  }
  const absolute = source.absolute === undefined ? fallback.absolute : Number(source.absolute);
  const relative = source.relative === undefined ? fallback.relative : Number(source.relative);
  if (!Number.isFinite(absolute) || !Number.isFinite(relative) || absolute < 0 || relative < 0) {
    return { ok: false, reason: 'Toleransi harus berupa bilangan finite non-negatif.' };
  }
  if (absolute > MAX_TOLERANCE || relative > MAX_TOLERANCE) {
    return { ok: false, reason: `Toleransi tidak boleh melebihi ${MAX_TOLERANCE}.` };
  }
  return { ok: true, value: Object.freeze({ absolute, relative }) };
}

function comparisonLimit(actual, expected, tolerance = DEFAULT_TOLERANCE) {
  const normalized = normalizeTolerance(tolerance);
  if (!normalized.ok) throw new RangeError(normalized.reason);
  const scale = Math.max(1, Math.abs(Number(actual)), Math.abs(Number(expected)));
  return Math.max(normalized.value.absolute, normalized.value.relative * scale);
}

function compareNumbers(actual, expected, tolerance = DEFAULT_TOLERANCE) {
  const a = Number(actual), e = Number(expected);
  if (!Number.isFinite(a) || !Number.isFinite(e)) {
    return { ok: false, actual: a, expected: e, residual: Infinity, normalizedResidual: Infinity, limit: 0, scale: null };
  }
  const normalized = normalizeTolerance(tolerance);
  if (!normalized.ok) throw new RangeError(normalized.reason);
  const residual = Math.abs(a - e);
  const scale = Math.max(1, Math.abs(a), Math.abs(e));
  const limit = Math.max(normalized.value.absolute, normalized.value.relative * scale);
  return {
    ok: residual <= limit,
    actual: a,
    expected: e,
    residual,
    normalizedResidual: residual / scale,
    limit,
    scale,
  };
}

/** Check one or more scalar values against an explicitly declared range. */
function checkRange(values, range, tolerance = DEFAULT_TOLERANCE) {
  const list = Array.isArray(values) ? values.map(Number) : [Number(values)];
  if (!list.length || list.some(value => !Number.isFinite(value))) {
    return { ok: false, residual: Infinity, limit: 0, checked: list.length, reason: 'Nilai rentang harus berupa angka finite.' };
  }
  if (!range || typeof range !== 'object' || Array.isArray(range)) {
    return { ok: false, residual: Infinity, limit: 0, checked: list.length, reason: 'Batas rentang tidak valid.' };
  }
  const hasMin = range.min !== undefined && range.min !== null;
  const hasMax = range.max !== undefined && range.max !== null;
  const min = hasMin ? Number(range.min) : -Infinity;
  const max = hasMax ? Number(range.max) : Infinity;
  if ((!hasMin && !hasMax) || (hasMin && !Number.isFinite(min)) || (hasMax && !Number.isFinite(max)) || min > max) {
    return { ok: false, residual: Infinity, limit: 0, checked: list.length, reason: 'Rentang harus mempunyai batas finite dan minimum tidak boleh melebihi maksimum.' };
  }
  const normalized = normalizeTolerance(tolerance);
  if (!normalized.ok) throw new RangeError(normalized.reason);
  let residual = 0, limit = 0;
  const violations = [];
  for (let index = 0; index < list.length; index++) {
    const value = list[index];
    let distance = 0;
    if (hasMin && value < min) distance = min - value;
    if (hasMax && value > max) distance = Math.max(distance, value - max);
    const localLimit = Math.max(
      normalized.value.absolute,
      normalized.value.relative * Math.max(1, Math.abs(value), hasMin ? Math.abs(min) : 0, hasMax ? Math.abs(max) : 0),
    );
    residual = Math.max(residual, distance);
    limit = Math.max(limit, localLimit);
    if (distance > localLimit) violations.push({ index, value, distance, limit: localLimit });
  }
  return {
    ok: violations.length === 0,
    residual,
    limit,
    checked: list.length,
    violations,
    bounds: { min: hasMin ? min : null, max: hasMax ? max : null },
    reason: violations.length ? `${violations.length} nilai berada di luar rentang.` : `Semua ${list.length} nilai berada dalam rentang.`,
  };
}

module.exports = {
  DEFAULT_TOLERANCE,
  MAX_TOLERANCE,
  normalizeTolerance,
  comparisonLimit,
  compareNumbers,
  checkRange,
};
