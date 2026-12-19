'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
const defaults = require('./defaults');
const precision = require('./precision');
const limits = require('./limits');
const runtime = require('./runtime');
const features = require('./features');
const theme = require('./theme');
function merge(base, extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? merge(base[k], v) : v;
  return out;
}
function isRecord(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
function validate(c) {
  const errors = [];
  if (!isRecord(c)) return { valid: false, errors: ['konfigurasi harus object'] };
  for (const section of ['precision', 'limits', 'runtime', 'features']) {
    if (!isRecord(c[section])) errors.push(`${section} harus object`);
  }
  if (isRecord(c.precision)) {
    if (!Number.isInteger(c.precision.decimalPlaces) || c.precision.decimalPlaces < 0 || c.precision.decimalPlaces > 1000) errors.push('precision.decimalPlaces harus 0..1000');
    if (!(c.precision.tolerance > 0) || !Number.isFinite(c.precision.tolerance)) errors.push('precision.tolerance harus positif');
    if (!Number.isInteger(c.precision.maxIterations) || c.precision.maxIterations < 1) errors.push('precision.maxIterations harus integer positif');
    if (!Number.isInteger(c.precision.significantDigits) || c.precision.significantDigits < 1 || c.precision.significantDigits > 1000) errors.push('precision.significantDigits harus 1..1000');
  }
  if (isRecord(c.limits)) {
    for (const k of ['inputLength', 'tokens', 'recursionDepth', 'matrixRows', 'matrixCols', 'matrixCells', 'history', 'factorial', 'decimalDigits', 'decimalExponent', 'bigIntFactorial', 'bigIntDigits', 'graphSamples', 'symbolicDegree', 'pluginCount', 'maxFileBytes', 'maxRecords', 'maxDocs', 'maxChunks', 'maxIndexItems', 'maxBatchQuestions', 'maxQueryLen', 'verifierTimeoutMs']) {
      if (!Number.isInteger(c.limits[k]) || c.limits[k] < 1) errors.push(`limits.${k} harus bilangan bulat positif`);
    }
  }
  if (isRecord(c.runtime)) {
    if (c.runtime.dataDir !== null && typeof c.runtime.dataDir !== 'string') errors.push('runtime.dataDir harus string atau null');
    for (const k of ['color', 'unicode', 'animation']) if (typeof c.runtime[k] !== 'boolean') errors.push(`runtime.${k} harus boolean`);
  }
  if (isRecord(c.features)) for (const [k, v] of Object.entries(c.features)) if (typeof v !== 'boolean') errors.push(`features.${k} harus boolean`);
  if (typeof c.theme !== 'string' || !theme.THEMES[c.theme]) errors.push(`Tema tidak dikenal: ${c.theme}`);
  return { valid: errors.length === 0, errors };
}
function resolvedDefaults() { return merge(defaults, { runtime: { dataDir: runtime.dataDir } }); }

function load(overrides = {}) {
  const env = {};
  if (process.env.ZCALC_PRECISION) env.precision = { decimalPlaces: Number(process.env.ZCALC_PRECISION) };
  if (process.env.ZCALC_DATA_DIR) env.runtime = { dataDir: process.env.ZCALC_DATA_DIR };
  const config = merge(merge(defaults, env), overrides);
  if (isRecord(config.runtime) && !config.runtime.dataDir) config.runtime.dataDir = runtime.dataDir;
  const check = validate(config);
  if (!check.valid) return { config: resolvedDefaults(), errors: check.errors, valid: false };
  return { config, errors: [], valid: true };
}
let active = load().config;
const scoped = new AsyncLocalStorage();
function resolveScope(value) {
  // Accept a fully-resolved config from load(), or a normal partial override.
  const candidate = value && value.config && value.valid === true ? value.config : value;
  const check = validate(candidate);
  if (check.valid) return candidate;
  const loaded = load(candidate || {});
  if (!loaded.valid) throw new TypeError(loaded.errors.join('; '));
  return loaded.config;
}
function runWith(value, callback) {
  if (typeof callback !== 'function') throw new TypeError('callback harus berupa function');
  const resolved = resolveScope(value);
  return scoped.run(resolved, callback);
}
function get() { return scoped.getStore() || active; }
module.exports = {
  defaults, precision, limits, runtime, features, theme, merge, validate, load, runWith,
  get,
  set(overrides) { const r = load(overrides); if (!r.valid) throw new TypeError(r.errors.join('; ')); active = r.config; return active; },
  reset() { active = load().config; return active; },
};
