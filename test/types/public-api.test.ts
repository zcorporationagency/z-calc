import { createZCalc, type ZCalcResult } from '../..';

const calc = createZCalc({ language: 'auto', verification: true, maxSessions: 10 });
const result: ZCalcResult = calc.execute('what is 15% of 80', { sessionId: 'telegram:tenant:chat' });
const session = calc.createSession('discord:tenant:thread');
session.execute('2^10');
const formatted: string = result.result.formatted;
void formatted;

import { createAdapterBridge, createWebAdapter, createMemoryIdempotencyStore, type AdapterHandleResult } from '../../layer7/adapters';
import { createLlmToolBridge, createCustomLlmAdapter, createUniversalLlmAdapter } from '../../layer7/integrations';

const adapter = createWebAdapter();
const idempotencyStore = createMemoryIdempotencyStore();
const bridge = createAdapterBridge({
  calc,
  adapters: [adapter],
  idempotencyStore,
  deduplicate: true,
  dedupTtlMs: 60_000,
  maxDedupEntries: 100,
});
const handleResult: Promise<AdapterHandleResult> = bridge.handle('web', {
  userId: 'u1', messageId: 'm1', text: '2+2',
});
const llm = createLlmToolBridge({ calc });
const definitions: unknown[] = llm.tools('openai');
const custom = createCustomLlmAdapter({
  calc,
  protocol: 'local',
  normalizeResponse: (response) => Array.isArray(response) ? response as { name: string; args: { input: string } }[] : [],
});
const universal = createUniversalLlmAdapter({ calc, normalizeResponse: () => [] });
const normalizedRequest: unknown = custom.createRequest({ prompt: 'x squared' });
void universal;
void normalizedRequest;
void handleResult;
void definitions;
