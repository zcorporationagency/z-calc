'use strict';

const { createAdapterBridge, buildSessionId, parseCommand, HELP_TEXT } = require('./bridge');
const { createTelegramAdapter } = require('./telegram');
const { createDiscordAdapter } = require('./discord');
const { createWhatsAppAdapter } = require('./whatsapp');
const { createWebAdapter } = require('./web');

module.exports = {
  createAdapterBridge,
  createTelegramAdapter,
  createDiscordAdapter,
  createWhatsAppAdapter,
  createWebAdapter,
  buildSessionId,
  parseCommand,
  HELP_TEXT,
};
