'use strict';

function normalizeId(value, label, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw new TypeError(`${label} wajib diisi`);
  }
  if (!['string', 'number', 'bigint'].includes(typeof value)) {
    throw new TypeError(`${label} harus berupa string atau angka`);
  }
  // Platform identifiers are discrete identity tokens. Reject NaN, Infinity,
  // fractions, and unsafe integers because String(number) can collapse or
  // misrepresent distinct upstream IDs. Large IDs must be supplied as strings.
  if (typeof value === 'number' && !Number.isSafeInteger(value)) {
    throw new TypeError(`${label} numerik harus berupa safe integer; gunakan string untuk ID besar`);
  }
  const text = String(value);
  if (text.length > 256 || /[\u0000-\u001f\u007f]/.test(text)) {
    throw new TypeError(`${label} tidak valid`);
  }
  return text;
}

function normalizeMessage({ tenantId, userId, conversationId, sessionContextId, messageId, text }) {
  return Object.freeze({
    tenantId: normalizeId(tenantId, 'tenantId', { optional: true }) || 'default',
    userId: normalizeId(userId, 'userId'),
    conversationId: normalizeId(conversationId, 'conversationId'),
    sessionContextId: normalizeId(sessionContextId, 'sessionContextId', { optional: true }),
    messageId: normalizeId(messageId, 'messageId', { optional: true }),
    text: typeof text === 'string' ? text : '',
  });
}

function normalizeAdapterOutput(message) {
  if (message === null || message === undefined) return null;
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    throw new TypeError('Adapter menghasilkan pesan yang tidak valid');
  }
  const prototype = Object.getPrototypeOf(message);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Pesan adapter harus berupa plain object');
  }

  const allowed = new Set([
    'tenantId', 'userId', 'conversationId', 'sessionContextId', 'messageId', 'text',
  ]);
  const descriptors = Object.getOwnPropertyDescriptors(message);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== 'string' || !allowed.has(key)) {
      throw new TypeError('Pesan adapter memiliki field yang tidak didukung');
    }
    if (!Object.prototype.hasOwnProperty.call(descriptors[key], 'value')) {
      throw new TypeError(`Pesan adapter.${key} tidak boleh berupa getter/setter`);
    }
  }

  const value = (key) => descriptors[key] && descriptors[key].value;
  return normalizeMessage({
    tenantId: value('tenantId'),
    userId: value('userId'),
    conversationId: value('conversationId'),
    sessionContextId: value('sessionContextId'),
    messageId: value('messageId'),
    text: value('text'),
  });
}

function normalizeAdapterMessage(normalize, payload) {
  return normalizeAdapterOutput(normalize(payload));
}

function createAdapter(name, normalize, send, normalizeMany) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(name)) {
    throw new TypeError('Nama adapter tidak valid');
  }
  if (typeof normalize !== 'function') throw new TypeError('normalize harus berupa function');
  if (send !== undefined && send !== null && typeof send !== 'function') {
    throw new TypeError('send harus berupa function');
  }
  if (normalizeMany !== undefined && typeof normalizeMany !== 'function') {
    throw new TypeError('normalizeMany harus berupa function');
  }
  return Object.freeze({
    name,
    normalize(payload) {
      return normalizeAdapterMessage(normalize, payload);
    },
    normalizeMany(payload, options = {}) {
      const values = normalizeMany ? normalizeMany(payload, options) : [normalize(payload)];
      if (!Array.isArray(values)) throw new TypeError('normalizeMany harus menghasilkan array');
      return values.map(normalizeAdapterOutput).filter(Boolean);
    },
    send: typeof send === 'function' ? send : null,
  });
}

function listWhatsAppMessages(payload, limit = Number.POSITIVE_INFINITY) {
  const results = [];
  const entries = Array.isArray(payload && payload.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry && entry.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change && change.value;
      const messages = value && Array.isArray(value.messages) ? value.messages : [];
      for (const message of messages) {
        results.push({ value, message });
        if (results.length > limit) return results;
      }
    }
  }
  return results;
}

function firstWhatsAppMessage(payload) {
  return listWhatsAppMessages(payload)[0] || null;
}

module.exports = {
  normalizeId,
  normalizeMessage,
  normalizeAdapterOutput,
  createAdapter,
  firstWhatsAppMessage,
  listWhatsAppMessages,
};
