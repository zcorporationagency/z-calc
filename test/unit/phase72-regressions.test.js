'use strict';

const assert = require('node:assert/strict');
const pkg = require('../../package.json');
const { createZCalc } = require('../..');
const {
  createAdapterBridge,
  createTelegramAdapter,
  createWhatsAppAdapter,
} = require('../../layer7/adapters');

module.exports = async () => {
  const calc = createZCalc({ language: 'en', maxSessions: 64 });
  const sent = [];
  const telegram = createTelegramAdapter({
    sendMessage: async (chatId, text, options) => sent.push({ chatId, text, options }),
  });
  const whatsapp = createWhatsAppAdapter({
    sendText: async (recipient, text, options) => sent.push({ recipient, text, options }),
  });
  const bridge = createAdapterBridge({ calc, adapters: [telegram, whatsapp] });

  // Telegram channel posts have no `from` field in the Bot API payload.
  const channelPost = await bridge.handle('telegram', {
    channel_post: {
      message_id: 50,
      text: '6*7',
      chat: { id: -100123, type: 'channel' },
    },
  });
  assert.equal(channelPost.status, 'replied');
  assert.equal(channelPost.result.result.value, 42);
  assert.equal(sent.at(-1).chatId, '-100123');
  assert.equal(sent.at(-1).options.reply_to_message_id, '50');

  // Forum topics in one supergroup must not share calculator variables.
  const topicA = await bridge.handle('telegram', {
    message: {
      message_id: 51,
      message_thread_id: 1001,
      text: 'topicValue = 31',
      chat: { id: -200123, type: 'supergroup' },
      from: { id: 9001, is_bot: false },
    },
  });
  const topicB = await bridge.handle('telegram', {
    message: {
      message_id: 52,
      message_thread_id: 1002,
      text: 'topicValue + 1',
      chat: { id: -200123, type: 'supergroup' },
      from: { id: 9001, is_bot: false },
    },
  });
  assert.notEqual(topicA.sessionId, topicB.sessionId);
  assert.equal(topicB.result, null);
  assert.match(topicB.reply, /tidak dapat memproses pesan ini/);
  const topicARead = await bridge.handle('telegram', {
    message: {
      message_id: 53,
      message_thread_id: 1001,
      text: 'topicValue + 1',
      chat: { id: -200123, type: 'supergroup' },
      from: { id: 9001, is_bot: false },
    },
  });
  assert.equal(topicARead.result.result.value, 32);

  // A single Meta webhook can contain multiple WhatsApp messages.
  const batch = await bridge.handleBatch('whatsapp', {
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ value: {
      metadata: { phone_number_id: 'phone-number-72' },
      messages: [
        { from: '628111', id: 'wamid.72a', type: 'text', text: { body: '3+3' } },
        { from: '628222', id: 'wamid.72b', type: 'text', text: { body: '4+4' } },
      ],
    } }] }],
  });
  assert.equal(batch.status, 'batch_processed');
  assert.equal(batch.total, 2);
  assert.deepEqual(batch.results.map((item) => item.result.result.value), [6, 8]);
  assert.deepEqual(sent.slice(-2).map((item) => item.recipient), ['628111', '628222']);

  // Batch cap prevents an adapter payload from creating unbounded work.
  const limitedBridge = createAdapterBridge({
    calc,
    adapters: [whatsapp],
    maxBatchMessages: 1,
  });
  const limited = await limitedBridge.handleBatch('whatsapp', {
    entry: [{ changes: [{ value: {
      metadata: { phone_number_id: 'phone-number-72' },
      messages: [
        { from: '628111', id: 'wamid.72c', type: 'text', text: { body: '1+1' } },
        { from: '628222', id: 'wamid.72d', type: 'text', text: { body: '2+2' } },
      ],
    } }] }],
  });
  assert.equal(limited.status, 'rejected');
  assert.equal(limited.reason, 'batch_too_large');

  // Package metadata and the shipped license must agree.
  assert.equal(pkg.version, '7.6.0');
  assert.equal(pkg.license, 'Apache-2.0');

  calc.close();
};
