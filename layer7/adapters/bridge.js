'use strict';

const { createHash } = require('node:crypto');
const { normalizeAdapterOutput } = require('./common');
const { normalizeIdempotencyRecord, validateIdempotencyStore } = require('./idempotency-store');

const HELP_TEXT = [
  'Z-CALC commands:',
  '/zcalc help — tampilkan bantuan',
  '/zcalc clear — hapus state sesi ini',
  '/zcalc lang id|en — ganti bahasa sesi',
  '/zcalc angle deg|rad — ganti mode sudut sesi',
].join('\n');

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function buildSessionId(platform, message, scope) {
  const identity = [platform, message.tenantId || 'default'];
  if (scope !== 'user') identity.push(message.sessionContextId || message.conversationId);
  if (scope !== 'conversation') identity.push(message.userId);
  const digest = createHash('sha256').update(identity.join('\u0000')).digest('hex');
  return `adp:${platform}:${digest}`;
}

function parseCommand(text) {
  const match = /^\s*\/zcalc(?:\s+([\s\S]*?))?\s*$/i.exec(text);
  if (!match) return null;
  const parts = (match[1] || '').trim().split(/\s+/).filter(Boolean);
  const command = (parts.shift() || 'help').toLowerCase();
  return { command, args: parts.map((part) => part.toLowerCase()) };
}

function createAdapterBridge({
  calc,
  adapters = [],
  sessionScope = 'user-conversation',
  maxMessageBytes = 8192,
  maxReplyChars = 3500,
  deduplicate = true,
  dedupTtlMs = 5 * 60 * 1000,
  maxDedupEntries = 5000,
  maxBatchMessages = 50,
  idempotencyStore = null,
} = {}) {
  if (!calc || typeof calc.execute !== 'function' || typeof calc.clearSession !== 'function') {
    throw new TypeError('createAdapterBridge memerlukan instance createZCalc()');
  }
  if (!Array.isArray(adapters)) throw new TypeError('adapters harus berupa array');
  if (!['user', 'conversation', 'user-conversation'].includes(sessionScope)) {
    throw new TypeError('sessionScope harus user, conversation, atau user-conversation');
  }
  if (!Number.isInteger(maxMessageBytes) || maxMessageBytes < 1 || maxMessageBytes > 1_000_000) {
    throw new TypeError('maxMessageBytes harus integer 1..1000000');
  }
  if (!Number.isInteger(maxReplyChars) || maxReplyChars < 128 || maxReplyChars > 20000) {
    throw new TypeError('maxReplyChars harus integer 128..20000');
  }
  if (typeof deduplicate !== 'boolean') throw new TypeError('deduplicate harus boolean');
  if (!Number.isInteger(dedupTtlMs) || dedupTtlMs < 1000 || dedupTtlMs > 24 * 60 * 60 * 1000) {
    throw new TypeError('dedupTtlMs harus integer 1000..86400000');
  }
  if (!Number.isInteger(maxDedupEntries) || maxDedupEntries < 1 || maxDedupEntries > 100000) {
    throw new TypeError('maxDedupEntries harus integer 1..100000');
  }
  if (!Number.isInteger(maxBatchMessages) || maxBatchMessages < 1 || maxBatchMessages > 500) {
    throw new TypeError('maxBatchMessages harus integer 1..500');
  }
  const sharedStore = validateIdempotencyStore(idempotencyStore);

  const registry = new Map();
  const dedupCache = new Map();
  function register(adapter) {
    if (!adapter || typeof adapter.name !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(adapter.name) || typeof adapter.normalize !== 'function') {
      throw new TypeError('Adapter harus memiliki name yang valid dan normalize(payload)');
    }
    if (registry.has(adapter.name)) throw new TypeError(`Adapter ${adapter.name} sudah terdaftar`);
    if (adapter.normalizeMany !== undefined && typeof adapter.normalizeMany !== 'function') {
      throw new TypeError('adapter.normalizeMany harus berupa function');
    }
    if (adapter.send !== null && adapter.send !== undefined && typeof adapter.send !== 'function') {
      throw new TypeError('adapter.send harus berupa function');
    }
    registry.set(adapter.name, adapter);
    return adapter.name;
  }
  for (const adapter of adapters) register(adapter);

  function truncate(text) {
    const value = String(text || '');
    if (value.length <= maxReplyChars) return value;
    return `${value.slice(0, maxReplyChars - 24)}\n… [hasil dipotong]`;
  }

  function commandReply(command, sessionId) {
    if (!command) return null;
    const [argument] = command.args;
    switch (command.command) {
      case 'help': return HELP_TEXT;
      case 'clear':
        calc.clearSession(sessionId);
        return 'State kalkulasi sesi ini sudah dibersihkan.';
      case 'lang':
        if (!['id', 'en'].includes(argument)) return 'Gunakan: /zcalc lang id atau /zcalc lang en';
        calc.setLanguage(argument, { sessionId });
        return `Bahasa sesi diubah ke ${argument}.`;
      case 'angle':
        if (!['deg', 'rad'].includes(argument)) return 'Gunakan: /zcalc angle deg atau /zcalc angle rad';
        calc.setAngleMode(argument, { sessionId });
        return `Mode sudut sesi diubah ke ${argument}.`;
      default: return `Perintah tidak dikenal.\n${HELP_TEXT}`;
    }
  }

  function pruneDedupCache(now = Date.now()) {
    const inProgress = (entry) => entry.status === 'processing' || entry.status === 'delivering';
    const protectedForRetry = (entry) => inProgress(entry) || entry.status === 'pending_delivery';
    for (const [key, entry] of dedupCache) {
      if (entry.expiresAt <= now && !inProgress(entry)) dedupCache.delete(key);
    }
    while (dedupCache.size >= maxDedupEntries) {
      let removableKey;
      for (const [key, entry] of dedupCache) {
        if (!protectedForRetry(entry)) { removableKey = key; break; }
      }
      if (removableKey === undefined) return false;
      dedupCache.delete(removableKey);
    }
    return true;
  }

  function dedupKey(platform, sessionId, messageId) {
    if (!deduplicate || messageId === null || messageId === undefined || messageId === '') return null;
    return createHash('sha256')
      .update(`${platform}\u0000${sessionId}\u0000${String(messageId)}`)
      .digest('hex');
  }

  function resultForDuplicate(platform, sessionId, status) {
    return { status, platform, sessionId, duplicate: true };
  }

  function toStoreRecord(entry) {
    return {
      status: entry.status,
      expiresAt: entry.expiresAt,
      message: entry.message,
      reply: entry.reply,
      metadata: entry.metadata,
    };
  }

  async function persistEntry(key, entry) {
    if (!sharedStore || !key) return true;
    await sharedStore.set(key, toStoreRecord(entry), dedupTtlMs);
    return true;
  }

  function resultForEntry(entry, status, replayed = false) {
    return {
      status,
      platform: entry.metadata.platform,
      sessionId: entry.metadata.sessionId,
      reply: entry.reply,
      result: entry.result || null,
      command: entry.metadata.command,
      replayed,
    };
  }

  async function deliver(adapter, entry, replayed, key = null) {
    if (typeof adapter.send !== 'function') {
      entry.status = 'delivered';
      entry.expiresAt = Date.now() + dedupTtlMs;
      if (sharedStore && key) {
        try { await persistEntry(key, entry); }
        catch { return { ...resultForEntry(entry, 'processed'), persistenceWarning: 'delivery_state_not_saved' }; }
      }
      return resultForEntry(entry, 'processed');
    }

    // A shared adopter store must atomically reserve pending delivery. This
    // prevents two processes from replaying the same failed outbound callback
    // at the same time. The local status is changed first to protect this process.
    entry.status = 'delivering';
    if (sharedStore && key) {
      try {
        const claimed = await sharedStore.claimPending(key, dedupTtlMs);
        if (claimed !== true) {
          entry.status = 'pending_delivery';
          return resultForDuplicate(entry.metadata.platform, entry.metadata.sessionId, 'duplicate_inflight');
        }
      } catch {
        entry.status = 'pending_delivery';
        return { status: 'rejected', platform: entry.metadata.platform, sessionId: entry.metadata.sessionId, reason: 'idempotency_store_unavailable' };
      }
    }

    try {
      await adapter.send(entry.message, entry.reply, entry.metadata);
      entry.status = 'delivered';
      entry.expiresAt = Date.now() + dedupTtlMs;
      if (sharedStore && key) {
        try { await persistEntry(key, entry); }
        catch {
          // The outbound callback may already have succeeded. Preserve the
          // local delivered state and surface the persistence warning; host
          // callbacks should remain idempotent for their provider's retry model.
          return { ...resultForEntry(entry, replayed ? 'replayed' : 'replied', replayed), persistenceWarning: 'delivery_state_not_saved' };
        }
      }
      return resultForEntry(entry, replayed ? 'replayed' : 'replied', replayed);
    } catch {
      entry.status = 'pending_delivery';
      entry.expiresAt = Date.now() + dedupTtlMs;
      if (sharedStore && key) {
        try { await persistEntry(key, entry); }
        catch {
          return { status: 'delivery_failed', platform: entry.metadata.platform, sessionId: entry.metadata.sessionId, reply: entry.reply, result: entry.result || null, replayed, persistenceWarning: 'retry_state_not_saved' };
        }
      }
      return { status: 'delivery_failed', platform: entry.metadata.platform, sessionId: entry.metadata.sessionId, reply: entry.reply, result: entry.result || null, replayed };
    }
  }

  async function loadSharedEntry(key, platform, sessionId) {
    const raw = await sharedStore.get(key);
    if (raw === null || raw === undefined) return null;
    const entry = normalizeIdempotencyRecord(raw);
    if (entry.expiresAt <= Date.now()) return null;
    if (entry.metadata.platform !== platform || entry.metadata.sessionId !== sessionId || entry.metadata.idempotencyKey !== key
      || entry.metadata.messageId !== entry.message.messageId) {
      throw new TypeError('idempotency store mengembalikan record untuk identitas yang berbeda');
    }
    if (Buffer.byteLength(entry.message.text, 'utf8') > maxMessageBytes
      || (entry.reply !== null && entry.reply.length > maxReplyChars)) {
      throw new TypeError('idempotency store mengembalikan payload melebihi batas');
    }
    return entry;
  }

  async function processMessage(platform, adapter, message) {
    if (!message) return { status: 'ignored', platform };
    if (typeof message.text !== 'string' || !message.text.trim()) return { status: 'ignored', platform };
    if (Buffer.byteLength(message.text, 'utf8') > maxMessageBytes) {
      return { status: 'rejected', platform, reason: 'message_too_large' };
    }

    const sessionId = buildSessionId(platform, message, sessionScope);
    const key = dedupKey(platform, sessionId, message.messageId);
    let cached = null;
    if (key) {
      const existing = dedupCache.get(key);
      const now = Date.now();
      const active = existing && (existing.status === 'processing' || existing.status === 'delivering');
      if (existing && (existing.expiresAt > now || active)) {
        if (existing.status === 'pending_delivery') return deliver(adapter, existing, true, key);
        return resultForDuplicate(platform, sessionId, existing.status === 'delivered' ? 'duplicate' : 'duplicate_inflight');
      }
      if (existing) dedupCache.delete(key);
      if (!pruneDedupCache(now)) {
        return { status: 'rejected', platform, sessionId, reason: 'dedup_cache_full' };
      }
      const initial = {
        status: 'processing',
        expiresAt: now + dedupTtlMs,
        message,
        reply: null,
        result: null,
        metadata: { platform, sessionId, messageId: message.messageId || null, command: false, idempotencyKey: key },
      };
      if (sharedStore) {
        try {
          const claimed = await sharedStore.claim(key, toStoreRecord(initial), dedupTtlMs);
          if (claimed !== true) {
            const stored = await loadSharedEntry(key, platform, sessionId);
            if (!stored) return resultForDuplicate(platform, sessionId, 'duplicate_inflight');
            if (stored.status === 'pending_delivery') {
              dedupCache.set(key, stored);
              return deliver(adapter, stored, true, key);
            }
            return resultForDuplicate(platform, sessionId, stored.status === 'delivered' ? 'duplicate' : 'duplicate_inflight');
          }
        } catch (error) {
          return { status: 'rejected', platform, sessionId, reason: error && error.code === 'ZCALC_IDEMPOTENCY_STORE_FULL' ? 'idempotency_store_full' : 'idempotency_store_unavailable' };
        }
      }
      cached = initial;
      dedupCache.set(key, cached);
    }

    let result = null;
    let reply;
    let command = false;
    try {
      const parsedCommand = parseCommand(message.text);
      if (parsedCommand) {
        command = true;
        reply = commandReply(parsedCommand, sessionId);
      } else {
        result = calc.execute(message.text, { sessionId, explain: false });
        reply = result.result && result.result.formatted
          ? result.result.formatted
          : String(result.result && result.result.value);
        if (result.verification && ['FAILED', 'PARTIAL', 'UNVERIFIED', 'PRECISION_LIMITED'].includes(result.verification.status)) {
          reply = `${reply}\nVerifikasi: ${result.verification.status}`;
        }
      }
    } catch {
      // Provider/parser exceptions can include internal details; never echo them to a user.
      reply = 'Z-CALC tidak dapat memproses pesan ini. Periksa input dan coba lagi.';
      result = null;
    }
    reply = truncate(reply);
    const metadata = { platform, sessionId, messageId: message.messageId || null, command, idempotencyKey: key };

    if (cached) {
      cached.reply = reply;
      cached.result = result;
      cached.metadata = metadata;
      cached.status = typeof adapter.send === 'function' ? 'pending_delivery' : 'delivered';
      cached.expiresAt = Date.now() + dedupTtlMs;
      if (sharedStore) {
        try { await persistEntry(key, cached); }
        catch {
          return { status: 'rejected', platform, sessionId, reason: 'idempotency_store_unavailable' };
        }
      }
    }
    if (typeof adapter.send === 'function') {
      const entry = cached || { message, reply, result, metadata, status: 'pending_delivery', expiresAt: Date.now() + dedupTtlMs };
      return deliver(adapter, entry, false, key);
    }
    return { status: 'processed', platform, sessionId, reply, result, command, replayed: false };
  }

  async function normalizeMessages(adapter, payload) {
    try {
      const messages = typeof adapter.normalizeMany === 'function'
        ? adapter.normalizeMany(payload, { limit: maxBatchMessages })
        : [adapter.normalize(payload)];
      if (!Array.isArray(messages)) throw new TypeError('Adapter normalizeMany harus menghasilkan array');
      // Check the adapter's declared batch size before inspecting/normalizing
      // every returned item. A custom adapter may ignore the requested limit;
      // in that case, reject the whole batch without partial execution.
      if (messages.length > maxBatchMessages) {
        return { messages: [], error: false, tooLarge: true };
      }
      return { messages: messages.map(normalizeAdapterOutput).filter(Boolean), error: null };
    } catch {
      return { messages: [], error: true };
    }
  }

  async function handle(platform, payload) {
    const adapter = registry.get(platform);
    if (!adapter) throw new TypeError(`Adapter tidak terdaftar: ${platform}`);
    let message;
    try { message = normalizeAdapterOutput(adapter.normalize(payload)); }
    catch { return { status: 'invalid_message', platform }; }
    return processMessage(platform, adapter, message);
  }

  async function handleBatch(platform, payload) {
    const adapter = registry.get(platform);
    if (!adapter) throw new TypeError(`Adapter tidak terdaftar: ${platform}`);
    const normalized = await normalizeMessages(adapter, payload);
    if (normalized.error) return { status: 'invalid_message', platform, results: [] };
    if (normalized.tooLarge || normalized.messages.length > maxBatchMessages) {
      return { status: 'rejected', platform, reason: 'batch_too_large', results: [] };
    }
    const results = [];
    for (const message of normalized.messages) {
      results.push(await processMessage(platform, adapter, message));
    }
    return {
      status: 'batch_processed',
      platform,
      total: results.length,
      results,
    };
  }

  const api = Object.freeze({
    register,
    handle,
    handleBatch,
    platforms: () => [...registry.keys()].sort(),
    help: () => HELP_TEXT,
  });
  return api;
}

module.exports = { createAdapterBridge, buildSessionId, parseCommand, HELP_TEXT };
