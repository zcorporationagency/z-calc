'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { writeFile } = require('../storage/atomic_writer');

const LANGUAGE_REASONS = Object.freeze([
  'unknown_intent',
  'unsupported_domain',
  'ambiguous_input',
  'parser_failure',
  'missing_data',
  'unit_mismatch',
  'conflicting_values',
]);
const LANGUAGE_OUTCOMES = Object.freeze([
  'local_resolved',
  'local_clarification',
  'local_unresolved',
  'ai_fallback',
  'provider_unavailable',
]);

const EMPTY = Object.freeze({
  schema: 1,
  ai: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, lastAt: null },
  traffic: { requests: 0, failedRequests: 0, requestBytes: 0, responseBytes: 0, latencyMsTotal: 0, lastAt: null },
  language: {
    inputs: 0,
    localResolved: 0,
    localClarifications: 0,
    localUnresolved: 0,
    aiFallbacks: 0,
    providerUnavailable: 0,
    reasons: {},
    fallbackReasons: {},
    lastAt: null,
  },
});

function safeCount(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

function normalizeMetrics(value) {
  const language = value.language && typeof value.language === 'object' && !Array.isArray(value.language)
    ? value.language : {};
  const normalizeMap = (source) => {
    const result = {};
    for (const reason of LANGUAGE_REASONS) result[reason] = safeCount(source && source[reason]);
    return result;
  };
  return {
    schema: 1,
    ai: { ...EMPTY.ai, ...(value.ai || {}) },
    traffic: { ...EMPTY.traffic, ...(value.traffic || {}) },
    language: {
      inputs: safeCount(language.inputs),
      localResolved: safeCount(language.localResolved),
      localClarifications: safeCount(language.localClarifications),
      localUnresolved: safeCount(language.localUnresolved),
      aiFallbacks: safeCount(language.aiFallbacks),
      providerUnavailable: safeCount(language.providerUnavailable),
      reasons: normalizeMap(language.reasons),
      fallbackReasons: normalizeMap(language.fallbackReasons),
      lastAt: typeof language.lastAt === 'string' ? language.lastAt : null,
    },
  };
}

function classifyLanguageReason(error, input = '') {
  const message = String(error && error.message || error || '').slice(0, 1000);
  if (/lebih dari satu maksud|maksud.{0,30}ambigu|multiple intents|ambiguous intent|format angka.{0,40}ambigu|number format.{0,40}ambiguous/i.test(message)) return 'ambiguous_input';
  if (/dimensi.{0,100}(?:membutuhkan|membutuhkan|slot)|satuan.{0,80}(?:tidak sesuai|tidak cocok|tidak dikenal)|unit mismatch|invalid unit/i.test(message)) return 'unit_mismatch';
  if (/informasi yang belum diberikan|slot wajib|data.{0,40}(?:kurang|belum)|belum (?:diberikan|diketahui|lengkap)|missing required|provide the missing/i.test(message)) return 'missing_data';
  if (/memiliki beberapa nilai|nilai yang berbeda|bertentangan|conflict/i.test(message)) return 'conflicting_values';
  if (/tidak didukung|di luar (?:cakupan|dukungan)|unsupported domain|not supported/i.test(message)) return 'unsupported_domain';
  if (/belum paham|belum dipahami|kalimat belum dipahami|unknown intent|tidak dikenali secara lokal/i.test(message)) return 'unknown_intent';
  if (/belum paham|belum dipahami|tidak dikenali/i.test(String(input))) return 'unknown_intent';
  return 'parser_failure';
}

class DashboardMetrics {
  constructor(directory, { enabled = true } = {}) {
    this.directory = path.resolve(directory);
    this.file = path.join(this.directory, 'metrics.json');
    this.enabled = enabled;
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.directory, 0o700); } catch {}
  }

  _read() {
    try {
      const stat = fs.lstatSync(this.file);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 128 * 1024) throw new Error('Metrics file tidak aman.');
      const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
      let bytes;
      try {
        const before = fs.fstatSync(fd);
        if (before.dev !== stat.dev || before.ino !== stat.ino) throw new Error('Metrics file berubah saat dibuka.');
        bytes = fs.readFileSync(fd);
        const after = fs.fstatSync(fd);
        if (after.dev !== before.dev || after.ino !== before.ino || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs || bytes.length !== after.size) throw new Error('Metrics file berubah saat dibaca.');
      } finally { fs.closeSync(fd); }
      const value = JSON.parse(bytes.toString('utf8'));
      if (!value || value.schema !== 1 || !value.ai || !value.traffic) throw new Error('Format metrics tidak valid.');
      // Migrasi additive: file schema-1 lama tetap terbaca tanpa menghapus AI/traffic.
      return normalizeMetrics(value);
    } catch (error) {
      if (error.code === 'ENOENT') return structuredClone(EMPTY);
      throw error;
    }
  }

  _write(value) {
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFile(this.file, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
    try { fs.chmodSync(this.file, 0o600); } catch {}
  }

  recordTokens(usage, meta = {}) {
    if (!this.enabled || !usage) return;
    const p = Number(usage.promptTokens) || 0;
    const c = Number(usage.completionTokens) || 0;
    const t = Number(usage.totalTokens) || p + c;
    if (![p, c, t].every((n) => Number.isSafeInteger(n) && n >= 0)) return;
    const data = this._read();
    data.ai.requests += 1;
    data.ai.promptTokens += p;
    data.ai.completionTokens += c;
    data.ai.totalTokens += t;
    data.ai.lastAt = new Date().toISOString();
    data.ai.lastProvider = typeof meta.provider === 'string' ? meta.provider.slice(0, 40) : undefined;
    data.ai.lastModel = typeof meta.model === 'string' ? meta.model.slice(0, 100) : undefined;
    this._write(data);
  }

  recordTraffic(event = {}) {
    if (!this.enabled) return;
    const requestBytes = Number(event.requestBytes) || 0;
    const responseBytes = Number(event.responseBytes) || 0;
    const latencyMs = Number(event.latencyMs) || 0;
    if (![requestBytes, responseBytes, latencyMs].every((n) => Number.isFinite(n) && n >= 0)) return;
    const data = this._read();
    data.traffic.requests += 1;
    if (event.ok === false) data.traffic.failedRequests += 1;
    data.traffic.requestBytes += Math.floor(requestBytes);
    data.traffic.responseBytes += Math.floor(responseBytes);
    data.traffic.latencyMsTotal += Math.floor(latencyMs);
    data.traffic.lastAt = new Date().toISOString();
    this._write(data);
  }

  recordLanguageEvent(event = {}) {
    if (!this.enabled || !event || !LANGUAGE_OUTCOMES.includes(event.outcome)) return;
    const data = this._read();
    const language = data.language;
    const reason = LANGUAGE_REASONS.includes(event.reason) ? event.reason : null;
    const increment = (key) => { language[key] = Math.min(Number.MAX_SAFE_INTEGER, language[key] + 1); };
    if (event.outcome === 'local_resolved') {
      increment('inputs');
      increment('localResolved');
    } else if (event.outcome === 'local_clarification') {
      increment('inputs');
      increment('localClarifications');
      if (reason) language.reasons[reason] = Math.min(Number.MAX_SAFE_INTEGER, language.reasons[reason] + 1);
    } else if (event.outcome === 'local_unresolved') {
      increment('inputs');
      increment('localUnresolved');
      if (reason) language.reasons[reason] = Math.min(Number.MAX_SAFE_INTEGER, language.reasons[reason] + 1);
    } else if (event.outcome === 'ai_fallback') {
      increment('aiFallbacks');
      if (reason) language.fallbackReasons[reason] = Math.min(Number.MAX_SAFE_INTEGER, language.fallbackReasons[reason] + 1);
    } else if (event.outcome === 'provider_unavailable') {
      increment('providerUnavailable');
    }
    language.lastAt = new Date().toISOString();
    this._write(data);
  }

  snapshot() {
    const data = this._read();
    return {
      ...data,
      traffic: {
        ...data.traffic,
        totalBytes: data.traffic.requestBytes + data.traffic.responseBytes,
        averageLatencyMs: data.traffic.requests ? Math.round(data.traffic.latencyMsTotal / data.traffic.requests) : 0,
      },
      enabled: this.enabled,
    };
  }

  setEnabled(enabled) { this.enabled = Boolean(enabled); }
}

module.exports = { DashboardMetrics, EMPTY, LANGUAGE_REASONS, LANGUAGE_OUTCOMES, classifyLanguageReason };
