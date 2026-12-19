'use strict';

const { createAdapter, normalizeMessage } = require('./common');

function createWebAdapter({ sendReply } = {}) {
  return createAdapter('web', (message) => {
    if (!message || typeof message !== 'object') throw new TypeError('Web message harus berupa object');
    return normalizeMessage({
      tenantId: message.tenantId,
      userId: message.userId,
      conversationId: message.conversationId || message.userId,
      messageId: message.messageId,
      text: message.text,
    });
  }, typeof sendReply === 'function'
    ? (message, text, metadata) => sendReply({
      tenantId: message.tenantId,
      userId: message.userId,
      conversationId: message.conversationId,
      messageId: message.messageId,
      text,
      sessionId: metadata.sessionId,
    })
    : null);
}

module.exports = { createWebAdapter };
