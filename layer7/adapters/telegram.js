'use strict';

const { createAdapter, normalizeMessage } = require('./common');

function createTelegramAdapter({ sendMessage, tenantId = 'default' } = {}) {
  return createAdapter('telegram', (update) => {
    if (!update || typeof update !== 'object') throw new TypeError('Telegram update harus berupa object');
    const message = update.message
      || update.edited_message
      || update.channel_post
      || update.edited_channel_post;
    if (!message || !message.chat) return null;
    if (message.from && message.from.is_bot) return null;

    const text = typeof message.text === 'string' ? message.text : message.caption;
    if (typeof text !== 'string') return null;

    // Channel posts do not always contain `from`; use the channel identity as
    // the session user so channel updates remain processable and isolated.
    const userId = message.from && message.from.id !== undefined
      ? message.from.id
      : (message.sender_chat && message.sender_chat.id !== undefined
        ? `sender-chat:${message.sender_chat.id}`
        : `channel:${message.chat.id}`);
    const threadId = message.message_thread_id;
    const sessionContextId = threadId === undefined || threadId === null
      ? String(message.chat.id)
      : `${message.chat.id}:thread:${threadId}`;

    return normalizeMessage({
      tenantId,
      userId,
      conversationId: message.chat.id,
      sessionContextId,
      messageId: message.message_id,
      text,
    });
  }, typeof sendMessage === 'function'
    ? (message, text) => sendMessage(message.conversationId, text, {
      reply_to_message_id: message.messageId || undefined,
    })
    : null);
}

module.exports = { createTelegramAdapter };
