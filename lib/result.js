'use strict';

const numeric = require('../core/engines/numeric');
const expression = require('../core/expression-evaluator');

function kindOf(value) {
  if (typeof value === 'bigint') return 'bigint';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') return 'text';
  if (typeof value === 'boolean') return 'boolean';
  if (value == null) return 'null';
  if (value instanceof numeric.Decimal || (value && value.$type === 'Decimal')) return 'decimal';
  if (Array.isArray(value)) return value.length && Array.isArray(value[0]) ? 'table' : 'list';
  if (typeof value === 'object') {
    if (typeof value.n === 'bigint' && typeof value.d === 'bigint') return 'rational';
    if (typeof value.numerator === 'bigint' && typeof value.denominator === 'bigint') return 'rational';
    if (value.type === 'interval') return 'interval';
    if (value.type === 'quantity') return 'quantity';
    if (value.type === 'roots' || Array.isArray(value.roots)) return 'roots';
    return 'object';
  }
  return 'text';
}

function toJsonSafe(value, stack = new WeakSet()) {
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value == null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (value instanceof numeric.Decimal) return value.toString();
  if (Array.isArray(value)) {
    if (stack.has(value)) throw new TypeError('Hasil memiliki referensi array melingkar');
    stack.add(value);
    try { return value.map((item) => toJsonSafe(item, stack)); }
    finally { stack.delete(value); }
  }
  if (typeof value === 'object') {
    if (stack.has(value)) throw new TypeError('Hasil memiliki referensi objek melingkar');
    stack.add(value);
    try {
      // Never execute getters while creating the public JSON-safe result.
      const out = {};
      for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
        if (!Object.prototype.hasOwnProperty.call(descriptor, 'value')) continue;
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        out[key] = toJsonSafe(descriptor.value, stack);
      }
      return out;
    } finally { stack.delete(value); }
  }
  return String(value);
}

function formatValue(value) {
  try { return expression.format(value); }
  catch {
    if (typeof value === 'bigint') return value.toString();
    if (value instanceof numeric.Decimal) return value.toString();
    try { return JSON.stringify(toJsonSafe(value)); }
    catch { return String(value); }
  }
}

function makeResult(run, { version, includeExplanation = true } = {}) {
  if (!run || !run.final) throw new TypeError('Pipeline tidak mengembalikan hasil kalkulasi');
  const final = run.final;
  const hasSolutionValues = Array.isArray(final.solutionValues);
  const rawValue = hasSolutionValues ? final.solutionValues : final.result;
  const exact = final.exact || (final.verification && final.verification.exact) || null;
  const formatted = Array.isArray(final.resultLines) && final.resultLines.length
    ? final.resultLines.join('\n')
    : formatValue(final.result);
  const unit = final.unit || null;
  const escapedUnit = unit ? unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const unitAlreadyFormatted = Boolean(escapedUnit && new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escapedUnit}(?:$|[^\\p{L}\\p{N}_])`, 'iu').test(formatted));
  const result = {
    kind: hasSolutionValues ? 'roots' : kindOf(rawValue),
    value: toJsonSafe(rawValue),
    formatted,
    unit: unitAlreadyFormatted ? null : unit,
  };
  if (exact) result.exact = toJsonSafe(exact);
  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) result.approximation = rawValue;

  const output = {
    success: true,
    input: run.input,
    result,
    verification: final.verification ? toJsonSafe(final.verification) : { status: 'UNVERIFIED', reason: 'Pipeline tidak menyediakan hasil verifikasi untuk operasi ini.' },
    warnings: toJsonSafe(final.warnings || []),
    assumptions: toJsonSafe(final.assumptions || []),
    metadata: { engine: 'Z-CALC', version },
  };
  if (Array.isArray(final.steps)) output.steps = toJsonSafe(final.steps);
  if (includeExplanation && run.reasoning) output.explanation = toJsonSafe(run.reasoning);
  if (run.intent) output.intent = toJsonSafe(run.intent);
  return output;
}

module.exports = { kindOf, toJsonSafe, makeResult };
