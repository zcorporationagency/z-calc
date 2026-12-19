'use strict';

const { ZError } = require('../utils/guard');

const FORBIDDEN_IDS = new Set(['__proto__', 'prototype', 'constructor']);
const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9_.:@/-]{0,127}$/;

function validateSessionId(value) {
  if (typeof value !== 'string') throw new TypeError('sessionId harus berupa string');
  if (!SESSION_ID.test(value) || FORBIDDEN_IDS.has(value.toLowerCase())) {
    throw new TypeError('sessionId tidak valid; gunakan 1–128 karakter alfanumerik, titik, garis bawah, titik dua, garis miring, atau tanda hubung');
  }
  return value;
}

class SessionManager {
  constructor({ createPipeline, maxSessions = 1000, ttlMs = 30 * 60 * 1000 } = {}) {
    if (typeof createPipeline !== 'function') throw new TypeError('createPipeline harus berupa function');
    if (!Number.isInteger(maxSessions) || maxSessions < 1 || maxSessions > 100000) {
      throw new TypeError('maxSessions harus integer 1..100000');
    }
    if (!Number.isInteger(ttlMs) || ttlMs < 1000 || ttlMs > 30 * 24 * 60 * 60 * 1000) {
      throw new TypeError('sessionTtlMs harus integer 1000..2592000000');
    }
    this.createPipeline = createPipeline;
    this.maxSessions = maxSessions;
    this.ttlMs = ttlMs;
    this.sessions = new Map();
  }

  _expire(now = Date.now()) {
    for (const [id, entry] of this.sessions) {
      if (now - entry.lastAccess >= this.ttlMs) this.sessions.delete(id);
    }
  }

  get(sessionId = 'default') {
    const id = validateSessionId(sessionId);
    const now = Date.now();
    this._expire(now);
    let entry = this.sessions.get(id);
    if (entry) {
      entry.lastAccess = now;
      return entry.pipeline;
    }
    if (this.sessions.size >= this.maxSessions) {
      throw new ZError(`Batas sesi aktif tercapai (${this.maxSessions}). Hapus sesi yang tidak dipakai atau naikkan maxSessions.`);
    }
    entry = { pipeline: this.createPipeline(), createdAt: now, lastAccess: now };
    this.sessions.set(id, entry);
    return entry.pipeline;
  }

  has(sessionId) {
    const id = validateSessionId(sessionId);
    this._expire();
    return this.sessions.has(id);
  }

  delete(sessionId) {
    const id = validateSessionId(sessionId);
    return this.sessions.delete(id);
  }

  clear() { this.sessions.clear(); }
  get size() { this._expire(); return this.sessions.size; }
}

module.exports = { SessionManager, validateSessionId };
