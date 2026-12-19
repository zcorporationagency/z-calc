'use strict';

const { createAdapter, normalizeMessage, firstWhatsAppMessage, listWhatsAppMessages } = require('./common');

function normalizeWhatsAppMessage(value, message) {
  const phoneNumberId = value && value.metadata && value.metadata.phone_number_id;
  if (phoneNumberId === undefined || phoneNumberId === null || phoneNumberId === '') {
    throw new TypeError('metadata.phone_number_id wajib untuk adapter WhatsApp');
  }

  let text = null;
  if (message.type === 'text') text = message.text && message.text.body;
  else if (message.type === 'button') text = message.button && message.button.text;
  else if (message.type === 'interactive') {
    text = message.interactive && (
      (message.interactive.button_reply && message.interactive.button_reply.title)
      || (message.interactive.list_reply && message.interactive.list_reply.title)
    );
  }
  if (typeof text !== 'string') return null;

  return normalizeMessage({
    tenantId: phoneNumberId,
    userId: message.from,
    conversationId: message.from,
    messageId: message.id,
    text,
  });
}

function createWhatsAppAdapter({ sendText } = {}) {
  const normalizeMany = (payload, { limit = Number.POSITIVE_INFINITY } = {}) => {
    if (!payload || typeof payload !== 'object') throw new TypeError('WhatsApp webhook harus berupa object');
    return listWhatsAppMessages(payload, limit)
      .map(({ value, message }) => normalizeWhatsAppMessage(value, message))
      .filter(Boolean);
  };
  const normalize = (payload) => {
    if (!payload || typeof payload !== 'object') throw new TypeError('WhatsApp webhook harus berupa object');
    const first = firstWhatsAppMessage(payload);
    return first ? normalizeWhatsAppMessage(first.value, first.message) : null;
  };

  return createAdapter('whatsapp', normalize, typeof sendText === 'function'
    ? (message, text) => sendText(message.userId, text, { phoneNumberId: message.tenantId })
    : null, normalizeMany);
}

module.exports = { createWhatsAppAdapter };
