import api from './index.js';

export const createAdapterBridge = api.createAdapterBridge;
export const createTelegramAdapter = api.createTelegramAdapter;
export const createDiscordAdapter = api.createDiscordAdapter;
export const createWhatsAppAdapter = api.createWhatsAppAdapter;
export const createWebAdapter = api.createWebAdapter;
export const createMemoryIdempotencyStore = api.createMemoryIdempotencyStore;
export const buildSessionId = api.buildSessionId;
export const parseCommand = api.parseCommand;
export const HELP_TEXT = api.HELP_TEXT;
export default api;
