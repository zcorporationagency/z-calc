'use strict';

const packageInfo = require('../package.json');
const config = require('../config');
const { createPipeline } = require('../core/pipeline');
const { ZError } = require('../utils/guard');
const { SessionManager, validateSessionId } = require('./session-manager');
const { makeResult } = require('./result');
const MatrixEngine = require('../core/engines/matrix');
const uncertainty = require('../core/precision/expression_uncertainty');
const { certify } = require('../core/precision/certificate');

const LANGUAGES = new Set(['auto', 'id', 'en']);

function isRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertSafeData(value, label = 'options', depth = 0) {
  if (depth > 8) throw new TypeError(`${label} terlalu dalam`);
  if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return;
  if (typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} hanya menerima data JSON sederhana`);
  if (!isRecord(value)) throw new TypeError(`${label} harus berupa plain object`);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== 'string') throw new TypeError(`${label} tidak boleh memiliki Symbol key`);
    const descriptor = descriptors[key];
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new TypeError(`${label} memiliki key terlarang: ${key}`);
    if (!Object.prototype.hasOwnProperty.call(descriptor, 'value')) throw new TypeError(`${label}.${key} tidak boleh berupa getter/setter`);
    assertSafeData(descriptor.value, `${label}.${key}`, depth + 1);
  }
}

function validateOptions(options) {
  if (!isRecord(options)) throw new TypeError('createZCalc(options) mengharapkan plain object');
  assertSafeData(options);
  const allowed = new Set(['language', 'verification', 'maxSessions', 'sessionTtlMs', 'config', 'headless', 'rateLimit']);
  const unknown = Object.keys(options).filter((key) => !allowed.has(key));
  if (unknown.length) throw new TypeError(`Opsi createZCalc tidak dikenal: ${unknown.join(', ')}`);
  if (Object.hasOwn(options, 'headless') && options.headless !== true) {
    throw new TypeError('Public API 7.3.x hanya menyediakan mode headless; Z-CALC tidak menjalankan service atau persistence.');
  }
  const language = options.language === undefined ? 'auto' : options.language;
  if (typeof language !== 'string' || !LANGUAGES.has(language.toLowerCase())) {
    throw new TypeError('language harus salah satu dari: auto, id, en');
  }
  if (options.verification !== undefined && typeof options.verification !== 'boolean') {
    throw new TypeError('verification harus boolean');
  }
  if (options.maxSessions !== undefined && (!Number.isInteger(options.maxSessions) || options.maxSessions < 1 || options.maxSessions > 100000)) {
    throw new TypeError('maxSessions harus integer 1..100000');
  }
  if (options.sessionTtlMs !== undefined && (!Number.isInteger(options.sessionTtlMs) || options.sessionTtlMs < 1000 || options.sessionTtlMs > 2592000000)) {
    throw new TypeError('sessionTtlMs harus integer 1000..2592000000');
  }
  if (options.config !== undefined && !isRecord(options.config)) throw new TypeError('config harus berupa plain object');
  let rateLimit = null;
  if (options.rateLimit !== undefined && options.rateLimit !== null) {
    if (!isRecord(options.rateLimit)) throw new TypeError('rateLimit harus berupa plain object');
    const keys = Object.keys(options.rateLimit);
    if (keys.some((key) => !['maxRequests', 'windowMs'].includes(key))) throw new TypeError('rateLimit hanya menerima maxRequests dan windowMs');
    const maxRequests = options.rateLimit.maxRequests;
    const windowMs = options.rateLimit.windowMs;
    if (!Number.isInteger(maxRequests) || maxRequests < 1 || maxRequests > 100000) throw new TypeError('rateLimit.maxRequests harus integer 1..100000');
    if (!Number.isInteger(windowMs) || windowMs < 1000 || windowMs > 3600000) throw new TypeError('rateLimit.windowMs harus integer 1000..3600000');
    rateLimit = { maxRequests, windowMs };
  }
  return { language: language.toLowerCase(), rateLimit };
}

function publicExecutionError(error) {
  const isDomainError = Boolean(error && error.isZ === true);
  const redact = (text) => String(text || '')
    .replace(/(?:[A-Za-z]:\\|\/)(?:[^\s:'"]+[/\\])+[^\s:'"]*/g, '[path]')
    .replace(/(api[_ -]?key|token|password|secret)\s*[:=]\s*[^\s,;]+/ig, '$1=[redacted]');
  const message = isDomainError ? redact(error.message) : 'Kalkulasi gagal karena kesalahan internal pada engine lokal.';
  const hint = isDomainError ? redact(error.hint) : 'Periksa input dan batas kalkulasi. Detail internal tidak ditampilkan.';
  const safe = new ZError(message || 'Kalkulasi tidak dapat diselesaikan.', hint);
  safe.stack = undefined;
  return safe;
}

function createZCalc(options = {}) {
  const validated = validateOptions(options);
  const loaded = config.load({
    ...(options.config || {}),
    features: {
      ...((options.config && options.config.features) || {}),
      persistence: false,
      verify: options.verification === undefined ? true : options.verification,
    },
  });
  if (!loaded.valid) throw new TypeError(`Konfigurasi Z-CALC tidak valid: ${loaded.errors.join('; ')}`);
  const scopedConfig = loaded.config;
  const language = validated.language === 'auto' ? 'id' : validated.language;
  let closed = false;
  const rateBuckets = new Map();
  const manager = new SessionManager({
    maxSessions: options.maxSessions === undefined ? 1000 : options.maxSessions,
    ttlMs: options.sessionTtlMs === undefined ? 30 * 60 * 1000 : options.sessionTtlMs,
    createPipeline: () => config.runWith(scopedConfig, () => createPipeline({ language })),
  });

  function withSession(sessionId, callback) {
    if (closed) throw publicExecutionError(new ZError('Instance Z-CALC sudah ditutup'));
    const id = sessionId === undefined ? 'default' : validateSessionId(sessionId);
    let pipeline;
    try { pipeline = manager.get(id); }
    catch (error) { throw publicExecutionError(error); }
    return config.runWith(scopedConfig, () => callback(pipeline, id));
  }

  function execute(input, executionOptions = {}) {
    if (typeof input !== 'string') throw new TypeError('Input kalkulasi harus berupa string');
    if (!isRecord(executionOptions)) throw new TypeError('executionOptions harus berupa object');
    assertSafeData(executionOptions, 'executionOptions');
    const unknown = Object.keys(executionOptions).filter((key) => !['sessionId', 'explain'].includes(key));
    if (unknown.length) throw new TypeError(`executionOptions tidak dikenal: ${unknown.join(', ')}`);
    if (executionOptions.explain !== undefined && typeof executionOptions.explain !== 'boolean') throw new TypeError('explain harus boolean');
    const sessionId = executionOptions.sessionId;
    // Reject oversized UTF-8 input before parser normalization/tokenization.
    if (Buffer.byteLength(input, 'utf8') > scopedConfig.limits.inputLength) {
      throw publicExecutionError(new ZError(`Input melebihi batas ${scopedConfig.limits.inputLength} byte.`));
    }
    return withSession(sessionId, (pipeline, id) => {
      if (validated.rateLimit) {
        const now = Date.now();
        for (const [bucketId, bucket] of rateBuckets) {
          if (now - bucket.lastAccess >= (options.sessionTtlMs || 30 * 60 * 1000)) rateBuckets.delete(bucketId);
        }
        let bucket = rateBuckets.get(id);
        if (!bucket || now - bucket.windowStart >= validated.rateLimit.windowMs) {
          bucket = { count: 0, windowStart: now, lastAccess: now };
          rateBuckets.set(id, bucket);
        }
        bucket.lastAccess = now;
        if (bucket.count >= validated.rateLimit.maxRequests) {
          throw publicExecutionError(new ZError(`Batas permintaan sesi tercapai (${validated.rateLimit.maxRequests} per ${validated.rateLimit.windowMs} ms).`));
        }
        bucket.count += 1;
      }
      try {
        const run = pipeline.execute(input);
        return makeResult(run, {
          version: packageInfo.version,
          includeExplanation: executionOptions.explain !== false,
        });
      } catch (error) { throw publicExecutionError(error); }
    });
  }

  function createSession(sessionId) {
    const id = validateSessionId(sessionId);
    withSession(id, () => undefined);
    return Object.freeze({
      id,
      execute: (input, executionOptions = {}) => {
        if (!isRecord(executionOptions)) throw new TypeError('executionOptions harus berupa object');
        assertSafeData(executionOptions, 'executionOptions');
        return execute(input, { ...executionOptions, sessionId: id });
      },
      getLanguage: () => withSession(id, (pipeline) => pipeline.getLanguage()),
      setLanguage: (nextLanguage) => withSession(id, (pipeline) => pipeline.setLanguage(nextLanguage, false)),
      setAngleMode: (mode) => withSession(id, (pipeline) => pipeline.setAngleMode(mode)),
      clear: () => { rateBuckets.delete(id); return manager.delete(id); },
    });
  }

  function validateSessionOptions(executionOptions) {
    if (!isRecord(executionOptions)) throw new TypeError('options harus berupa plain object');
    assertSafeData(executionOptions, 'options');
    const unknown = Object.keys(executionOptions).filter((key) => key !== 'sessionId');
    if (unknown.length) throw new TypeError(`Opsi tidak dikenal: ${unknown.join(', ')}`);
  }

  function setLanguage(nextLanguage, executionOptions = {}) {
    validateSessionOptions(executionOptions);
    return withSession(executionOptions.sessionId, (pipeline) => pipeline.setLanguage(nextLanguage, false));
  }

  function setAngleMode(mode, executionOptions = {}) {
    validateSessionOptions(executionOptions);
    return withSession(executionOptions.sessionId, (pipeline) => pipeline.setAngleMode(mode));
  }

  const scoped = (fn) => { if (closed) throw publicExecutionError(new ZError('Instance Z-CALC sudah ditutup')); try { return config.runWith(scopedConfig, fn); } catch (error) { throw publicExecutionError(error); } };

  const api = {
    execute,
    leastSquares: (A, b) => scoped(() => MatrixEngine.leastSquares(A, b)),
    svd: (A) => scoped(() => MatrixEngine.svd(A)),
    measure: (expression) => scoped(() => uncertainty.evaluate(expression)),
    certificate: (input, executionOptions) => certify(execute(input, executionOptions)),
    createSession,
    setLanguage,
    setAngleMode,
    getLanguage: (executionOptions = {}) => { validateSessionOptions(executionOptions); return withSession(executionOptions.sessionId, (pipeline) => pipeline.getLanguage()); },
    clearSession: (sessionId) => { rateBuckets.delete(validateSessionId(sessionId)); return manager.delete(sessionId); },
    hasSession: (sessionId) => !closed && manager.has(sessionId),
    clearAllSessions: () => { rateBuckets.clear(); manager.clear(); },
    modules: () => config.runWith(scopedConfig, () => createPipeline({ language }).modules()),
    close: () => { rateBuckets.clear(); manager.clear(); closed = true; },
    get sessionCount() { return manager.size; },
    get version() { return packageInfo.version; },
    get headless() { return true; },
  };
  return Object.freeze(api);
}

exports.createZCalc = createZCalc;
exports.ZCalcError = ZError;
exports.SessionManager = SessionManager;
exports.validateSessionId = validateSessionId;
