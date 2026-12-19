import api from './index.js';
export const createLlmToolBridge = api.createLlmToolBridge;
export const createCustomLlmAdapter = api.createCustomLlmAdapter;
export const createUniversalLlmAdapter = api.createUniversalLlmAdapter;
export const extractToolCalls = api.extractToolCalls;
export const normalizeCall = api.normalizeCall;
export const DEFAULT_NAME = api.DEFAULT_NAME;
export const DEFAULT_DESCRIPTION = api.DEFAULT_DESCRIPTION;
export default api;
