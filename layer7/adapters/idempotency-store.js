'use strict';

const { normalizeAdapterOutput } = require('./common');

const RECORD_STATUSES = new Set(['processing', 'pending_delivery', 'delivering', 'delivered']);
const RECORD_KEYS = new Set(['status', 'expiresAt', 'message', 'reply', 'metadata', 'result']);
const METADATA_KEYS = new Set(['platform', 'sessionId', 'messageId', 'command', 'idempotencyKey']);

function isPlainRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readDataRecord(value, allowedKeys, label) {
  if (!isPlainRecord(value)) throw new TypeError(`${label} harus berupa plain object`);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const output = {};
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== 'string' || !allowedKeys.has(key)) throw new TypeError(`${label} memiliki field yang tidak didukung`);
    const descriptor = descriptors[key];
    if (!Object.prototype.hasOwnProperty.call(descriptor, 'value')) throw new TypeError(`${label}.${key} tidak boleh berupa getter/setter`);
    output[key] = descriptor.value;
  }
  return output;
}

/**
 * Validate and reduce a stored idempotency record to the public data contract.
 * Calculation results are intentionally not persisted: replies and metadata are
 * sufficient to replay delivery without retaining engine internals.
 */
function normalizeIdempotencyRecord(value) {
  const record = readDataRecord(value, RECORD_KEYS, 'idempotency record');
  if (!RECORD_STATUSES.has(record.status)) throw new TypeError('status idempotency record tidak valid');
  if (!Number.isFinite(record.expiresAt) || record.expiresAt <= 0) throw new TypeError('expiresAt idempotency record tidak valid');
  const message = normalizeAdapterOutput(record.message);
  if (!message) throw new TypeError('message idempotency record tidak valid');
  if (record.reply !== null && typeof record.reply !== 'string') throw new TypeError('reply idempotency record tidak valid');
  const metadata = readDataRecord(record.metadata, METADATA_KEYS, 'idempotency metadata');
  if (typeof metadata.platform !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(metadata.platform)) {
    throw new TypeError('platform idempotency metadata tidak valid');
  }
  if (typeof metadata.sessionId !== 'string' || metadata.sessionId.length > 256) throw new TypeError('sessionId idempotency metadata tidak valid');
  if (metadata.messageId !== null && typeof metadata.messageId !== 'string') throw new TypeError('messageId idempotency metadata tidak valid');
  if (typeof metadata.command !== 'boolean') throw new TypeError('command idempotency metadata tidak valid');
  if (metadata.idempotencyKey !== null && typeof metadata.idempotencyKey !== 'string') throw new TypeError('idempotencyKey metadata tidak valid');
  return {
    status: record.status,
    expiresAt: record.expiresAt,
    message,
    reply: record.reply,
    metadata: {
      platform: metadata.platform,
      sessionId: metadata.sessionId,
      messageId: metadata.messageId,
      command: metadata.command,
      idempotencyKey: metadata.idempotencyKey,
    },
    result: null,
  };
}

function validateIdempotencyStore(store) {
  if (store === undefined || store === null) return null;
  if (!store || typeof store !== 'object' || Array.isArray(store)) {
    throw new TypeError('idempotencyStore harus berupa object dengan claim/get/set/claimPending');
  }
  for (const method of ['claim', 'get', 'set', 'claimPending']) {
    if (typeof store[method] !== 'function') {
      throw new TypeError(`idempotencyStore.${method} harus berupa function`);
    }
  }
  return store;
}

/**
 * Reference implementation of the adopter store contract.
 * It is deliberately process-local and has no timers or external dependencies.
 *
 * claim(key, record, ttlMs) is atomic create-if-absent.
 * claimPending(key, ttlMs) is an atomic pending_delivery -> delivering transition.
 */
function createMemoryIdempotencyStore({ maxEntries = 5000 } = {}) {
  if (!Number.isInteger(maxEntries) || maxEntries < 1 || maxEntries > 100000) {
    throw new TypeError('maxEntries harus integer 1..100000');
  }
  const records = new Map();

  function current(key, now = Date.now()) {
    const entry = records.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      records.delete(key);
      return null;
    }
    return entry;
  }

  function validateKeyAndTtl(key, ttlMs) {
    if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) throw new TypeError('idempotency key tidak valid');
    if (!Number.isInteger(ttlMs) || ttlMs < 1000 || ttlMs > 24 * 60 * 60 * 1000) {
      throw new TypeError('ttlMs harus integer 1000..86400000');
    }
  }

  function makeRoom(now) {
    for (const [key, entry] of records) if (entry.expiresAt <= now) records.delete(key);
    while (records.size >= maxEntries) {
      let oldestDelivered;
      for (const [key, entry] of records) {
        if (entry.value.status === 'delivered') { oldestDelivered = key; break; }
      }
      if (oldestDelivered === undefined) {
        const error = new Error('Kapasitas memory idempotency store penuh oleh record aktif');
        error.code = 'ZCALC_IDEMPOTENCY_STORE_FULL';
        throw error;
      }
      records.delete(oldestDelivered);
    }
  }

  return Object.freeze({
    claim(key, record, ttlMs) {
      validateKeyAndTtl(key, ttlMs);
      const now = Date.now();
      if (current(key, now)) return false;
      const normalized = normalizeIdempotencyRecord(record);
      makeRoom(now);
      normalized.expiresAt = now + ttlMs;
      records.set(key, { value: normalized, expiresAt: now + ttlMs });
      return true;
    },
    get(key) {
      if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) throw new TypeError('idempotency key tidak valid');
      const entry = current(key);
      return entry ? normalizeIdempotencyRecord(entry.value) : null;
    },
    set(key, record, ttlMs) {
      validateKeyAndTtl(key, ttlMs);
      const now = Date.now();
      const normalized = normalizeIdempotencyRecord(record);
      if (!current(key, now)) makeRoom(now);
      normalized.expiresAt = now + ttlMs;
      records.set(key, { value: normalized, expiresAt: now + ttlMs });
    },
    claimPending(key, ttlMs) {
      validateKeyAndTtl(key, ttlMs);
      const now = Date.now();
      const entry = current(key, now);
      if (!entry || entry.value.status !== 'pending_delivery') return false;
      const next = normalizeIdempotencyRecord({ ...entry.value, status: 'delivering', expiresAt: now + ttlMs });
      records.set(key, { value: next, expiresAt: now + ttlMs });
      return true;
    },
    delete(key) {
      if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) throw new TypeError('idempotency key tidak valid');
      return records.delete(key);
    },
    get size() {
      const now = Date.now();
      for (const [key, entry] of records) if (entry.expiresAt <= now) records.delete(key);
      return records.size;
    },
  });
}

module.exports = {
  createMemoryIdempotencyStore,
  normalizeIdempotencyRecord,
  validateIdempotencyStore,
};
