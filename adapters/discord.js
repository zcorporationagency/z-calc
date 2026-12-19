'use strict';

const { createAdapter, normalizeMessage } = require('./common');

function createDiscordAdapter({ sendMessage, tenantId = 'default' } = {}) {
  return createAdapter('discord', (message) => {
    if (!message || typeof message !== 'object') throw new TypeError('Discord message harus berupa object');
    if (!message.author || message.author.bot || message.webhookId) return null;
    if (typeof message.content !== 'string' || !message.content.trim()) return null;
    const conversationId = message.channelId || (message.channel && message.channel.id);
    return normalizeMessage({
      tenantId: message.guildId || tenantId,
      userId: message.author.id,
      conversationId,
      messageId: message.id,
      text: message.content,
    });
  }, typeof sendMessage === 'function'
    ? (message, text) => sendMessage(message.conversationId, text, {
      replyTo: message.messageId || undefined,
    })
    : null);
}

module.exports = { createDiscordAdapter };
