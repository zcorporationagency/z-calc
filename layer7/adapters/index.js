'use strict';

const { createAdapterBridge, buildSessionId, parseCommand, HELP_TEXT } = require('./bridge');
const { createTelegramAdapter } = require('./telegram');
const { createDiscordAdapter } = require('./discord');
const { createWhatsAppAdapter } = require('./whatsapp');
const { createWebAdapter } = require('./web');
const { createMemoryIdempotencyStore } = require('./idempotency-store');

module.exports = {
  createAdapterBridge,
  createTelegramAdapter,
  createDiscordAdapter,
  createWhatsAppAdapter,
  createWebAdapter,
  createMemoryIdempotencyStore,
  buildSessionId,
  parseCommand,
  HELP_TEXT,
};
