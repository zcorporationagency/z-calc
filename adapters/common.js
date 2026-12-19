'use strict';

function normalizeId(value, label, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw new TypeError(`${label} wajib diisi`);
  }
  if (!['string', 'number', 'bigint'].includes(typeof value)) {
    throw new TypeError(`${label} harus berupa string atau angka`);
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

function normalizeAdapterMessage(normalize, payload) {
  const message = normalize(payload);
  if (message === null || message === undefined) return null;
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    throw new TypeError('Adapter menghasilkan pesan yang tidak valid');
  }
  return message;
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
      return values.map((message) => {
        if (message === null || message === undefined) return null;
        if (!message || typeof message !== 'object' || Array.isArray(message)) {
          throw new TypeError('Adapter menghasilkan pesan yang tidak valid');
        }
        return message;
      }).filter(Boolean);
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
  createAdapter,
  firstWhatsAppMessage,
  listWhatsAppMessages,
};
