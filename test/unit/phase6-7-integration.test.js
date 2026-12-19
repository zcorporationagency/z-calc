'use strict';

const assert = require('node:assert/strict');
const { createZCalc } = require('../..');
const {
  createAdapterBridge,
  createTelegramAdapter,
  createDiscordAdapter,
  createWhatsAppAdapter,
  createWebAdapter,
  parseCommand,
} = require('../../layer7/adapters');
const { createLlmToolBridge, createCustomLlmAdapter, createUniversalLlmAdapter, extractToolCalls, normalizeCall } = require('../../layer7/integrations');

module.exports = async () => {
  const calc = createZCalc({ language: 'en', maxSessions: 64 });
  const sent = [];
  const telegram = createTelegramAdapter({
    tenantId: 'tenant-one',
    sendMessage: async (chatId, text, options) => sent.push({ platform: 'telegram', chatId, text, options }),
  });
  const discord = createDiscordAdapter({
    sendMessage: async (channelId, text, options) => sent.push({ platform: 'discord', channelId, text, options }),
  });
  const whatsapp = createWhatsAppAdapter({
    sendText: async (recipient, text, options) => sent.push({ platform: 'whatsapp', recipient, text, options }),
  });
  const web = createWebAdapter({ sendReply: async (reply) => sent.push({ platform: 'web', ...reply }) });
  const bridge = createAdapterBridge({ calc, adapters: [telegram, discord, whatsapp, web] });
  assert.deepEqual(bridge.platforms(), ['discord', 'telegram', 'web', 'whatsapp']);

  // Telegram: event normalization, calculation, delivery, and stable session identity.
  const tg = await bridge.handle('telegram', {
    update_id: 1,
    message: { message_id: 10, text: 'x = 17', chat: { id: 200 }, from: { id: 300, is_bot: false } },
  });
  assert.equal(tg.status, 'replied');
  assert.equal(tg.result.result.value, 17);
  assert.equal(sent.at(-1).chatId, '200');
  assert.equal(sent.at(-1).options.reply_to_message_id, '10');
  const tgRead = await bridge.handle('telegram', {
    message: { message_id: 11, text: 'x + 1', chat: { id: 200 }, from: { id: 300 } },
  });
  assert.equal(tgRead.result.result.value, 18);
  const tgOtherUser = await bridge.handle('telegram', {
    message: { message_id: 12, text: 'x + 1', chat: { id: 200 }, from: { id: 301 } },
  });
  assert.notEqual(tg.sessionId, tgOtherUser.sessionId);
  assert.equal(tgOtherUser.result, null);
  assert.match(tgOtherUser.reply, /tidak dapat memproses pesan ini/);

  // Bot-generated Discord messages are ignored; human messages are handled.
  const ignoredBot = await bridge.handle('discord', {
    id: 'd0', content: '2+2', channelId: 'chan-1', guildId: 'guild-1', author: { id: 'bot-1', bot: true },
  });
  assert.equal(ignoredBot.status, 'ignored');
  const dc = await bridge.handle('discord', {
    id: 'd1', content: '6*7', channelId: 'chan-1', guildId: 'guild-1', author: { id: 'user-1', bot: false },
  });
  assert.equal(dc.result.result.value, 42);
  assert.equal(sent.at(-1).channelId, 'chan-1');

  // WhatsApp Cloud API webhook payloads are normalized without a WhatsApp SDK dependency.
  const wa = await bridge.handle('whatsapp', {
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ value: {
      metadata: { phone_number_id: 'phone-number-1' },
      messages: [{ from: '628123456789', id: 'wamid.1', type: 'text', text: { body: 'sqrt(81)' } }],
    } }] }],
  });
  assert.equal(wa.result.result.value, 9);
  assert.equal(sent.at(-1).recipient, '628123456789');
  assert.equal(sent.at(-1).options.phoneNumberId, 'phone-number-1');
  const waUnsupported = await bridge.handle('whatsapp', {
    entry: [{ changes: [{ value: { metadata: { phone_number_id: 'phone-number-1' }, messages: [{ from: '1', type: 'image', id: 'img' }] } }] }],
  });
  assert.equal(waUnsupported.status, 'ignored');
  const waInvalidTenant = await bridge.handle('whatsapp', {
    entry: [{ changes: [{ value: { messages: [{ from: '1', type: 'text', id: 'bad', text: { body: '1+1' } }] } }] }],
  });
  assert.equal(waInvalidTenant.status, 'invalid_message');

  // Web adapter works as a transport-neutral callback surface.
  const webResult = await bridge.handle('web', {
    tenantId: 'web-tenant', userId: 'u-9', conversationId: 'c-9', messageId: 'm-9', text: '2^10',
  });
  assert.equal(webResult.result.result.value, 1024);
  assert.equal(sent.at(-1).text, '1024');

  // Host commands are scoped to the same adapter session.
  const langCommand = await bridge.handle('telegram', {
    message: { message_id: 13, text: '/zcalc lang id', chat: { id: 200 }, from: { id: 300 } },
  });
  assert.equal(langCommand.command, true);
  assert.match(langCommand.reply, /diubah ke id/);
  const angleCommand = await bridge.handle('telegram', {
    message: { message_id: 14, text: '/zcalc angle rad', chat: { id: 200 }, from: { id: 300 } },
  });
  assert.match(angleCommand.reply, /rad/);
  const helpCommand = parseCommand('/zcalc help');
  assert.deepEqual(helpCommand, { command: 'help', args: [] });
  const clearCommand = await bridge.handle('telegram', {
    message: { message_id: 15, text: '/zcalc clear', chat: { id: 200 }, from: { id: 300 } },
  });
  assert.match(clearCommand.reply, /dibersihkan/);

  // Invalid and oversized messages do not reach the calculation engine.
  const tooLarge = createAdapterBridge({ calc, adapters: [web], maxMessageBytes: 8 });
  const rejected = await tooLarge.handle('web', { userId: 'u', text: '123456789' });
  assert.equal(rejected.status, 'rejected');
  assert.equal(rejected.reason, 'message_too_large');
  assert.equal((await bridge.handle('telegram', { message: { text: 'hi', chat: { id: 1 }, from: { id: 2, is_bot: true } } })).status, 'ignored');
  assert.throws(() => createAdapterBridge({ calc, adapters: [telegram, telegram] }), /sudah terdaftar/);
  assert.throws(() => createAdapterBridge({ calc, sessionScope: 'global' }), /sessionScope/);

  // Adapter outputs are normalized to a strict data-only message contract.
  let unsafeAdapterGetterCalled = false;
  const unsafeAdapter = {
    name: 'unsafe',
    normalize: () => Object.defineProperty({ userId: 'u', conversationId: 'c' }, 'text', {
      enumerable: true,
      get() { unsafeAdapterGetterCalled = true; throw new Error('must not execute'); },
    }),
  };
  const unsafeAdapterBridge = createAdapterBridge({ calc, adapters: [unsafeAdapter] });
  assert.equal((await unsafeAdapterBridge.handle('unsafe', {})).status, 'invalid_message');
  assert.equal(unsafeAdapterGetterCalled, false, 'adapter output validation must not invoke getters');
  const extraFieldAdapterBridge = createAdapterBridge({ calc, adapters: [{
    name: 'extra-field',
    normalize: () => ({ userId: 'u', conversationId: 'c', text: '1+1', rawPayload: {} }),
  }] });
  assert.equal((await extraFieldAdapterBridge.handle('extra-field', {})).status, 'invalid_message');

  // LLM tool schemas follow the native three major function-calling shapes.
  const tool = createLlmToolBridge({ calc, maxToolCalls: 2 });
  const openAiTools = tool.tools('openai');
  assert.equal(openAiTools[0].function.name, 'zcalc_calculate');
  assert.deepEqual(openAiTools[0].function.parameters.required, ['input']);
  assert.equal(openAiTools[0].function.parameters.additionalProperties, false);
  assert.equal(tool.tools('anthropic')[0].name, 'zcalc_calculate');
  assert.equal(tool.tools('gemini')[0].functionDeclarations[0].name, 'zcalc_calculate');
  openAiTools[0].function.parameters.properties.input.type = 'integer';
  assert.equal(tool.tools('openai')[0].function.parameters.properties.input.type, 'string',
    'mutating one provider schema must not alter future schemas');
  assert.throws(() => normalizeCall('unknown-provider', {
    functionCall: { name: 'zcalc_calculate', args: { input: '1+1' } },
  }), /provider/);

  // Model-controlled arguments may contain only input; the trusted session comes from the host.
  const openAiResponse = {
    choices: [{ message: { tool_calls: [{
      id: 'call-1', type: 'function',
      function: { name: 'zcalc_calculate', arguments: '{"input":"3^5"}' },
    }] } }],
  };
  const openAiCalls = extractToolCalls('openai', openAiResponse);
  assert.equal(openAiCalls[0].args.input, '3^5');
  const openAiResult = tool.executeResponse('openai', openAiResponse, { sessionId: 'llm:user-a' });
  assert.equal(openAiResult.results[0].result.result.value, 243);
  assert.equal(openAiResult.truncated, false);
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: { input: '1+1', sessionId: 'attacker' } }, { sessionId: 'llm:user-a' }), /hanya menerima/);
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: { input: '1+1' } }, {}), /sessionId wajib/);

  // Verify a model tool call cannot cross session boundaries.
  tool.execute({ name: 'zcalc_calculate', args: { input: 'x = 44' } }, { sessionId: 'llm:user-a' });
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: { input: 'x+1' } }, { sessionId: 'llm:user-b' }), /tidak dikenal|variabel|identifier|ekspresi tidak dapat/i);

  const anthropicResponse = { content: [
    { type: 'text', text: 'I will calculate this.' },
    { type: 'tool_use', id: 'ant-1', name: 'zcalc_calculate', input: { input: '12*12' } },
  ] };
  assert.equal(tool.executeResponse('anthropic', anthropicResponse, { sessionId: 'llm:ant' }).results[0].result.result.value, 144);

  const geminiResponse = { candidates: [{ content: { parts: [
    { text: 'Calculating.' },
    { functionCall: { name: 'zcalc_calculate', args: { input: '144/12' } } },
  ] } }] };
  assert.equal(tool.executeResponse('gemini', geminiResponse, { sessionId: 'llm:gem' }).results[0].result.result.value, 12);

  const manyCalls = { choices: [{ message: { tool_calls: [
    { id: '1', function: { name: 'zcalc_calculate', arguments: '{"input":"1+1"}' } },
    { id: '2', function: { name: 'zcalc_calculate', arguments: '{"input":"2+2"}' } },
    { id: '3', function: { name: 'zcalc_calculate', arguments: '{"input":"3+3"}' } },
  ] } }] };
  const capped = tool.executeResponse('openai', manyCalls, { sessionId: 'llm:capped' });
  assert.equal(capped.results.length, 2);
  assert.equal(capped.truncated, true);
  assert.throws(() => tool.tools('unknown'), /provider/);
  assert.throws(() => tool.executeResponse('openai', openAiResponse, {}), /sessionId wajib/);
  assert.throws(() => tool.executeResponse('openai', { choices: [] }, {}), /sessionId wajib/);
  const unsafeContext = Object.defineProperty({}, 'sessionId', { enumerable: true, get() { throw new Error('must not execute'); } });
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: { input: '1+1' } }, unsafeContext), /data biasa/);
  const symbolContext = { sessionId: 'llm:symbol-context' };
  symbolContext[Symbol('untrusted')] = 'extra';
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: { input: '1+1' } }, symbolContext), /data biasa/);
  let inputGetterCalled = false;
  const unsafeArgs = Object.defineProperty({}, 'input', { enumerable: true, get() { inputGetterCalled = true; throw new Error('must not execute'); } });
  assert.throws(() => tool.execute({ name: 'zcalc_calculate', args: unsafeArgs }, { sessionId: 'llm:safe-descriptor' }), /field data string/);
  assert.equal(inputGetterCalled, false, 'LLM tool arguments must not invoke getters');

  // Custom provider SDK: protocol-specific request/response mapping stays with the host.
  assert.equal(createUniversalLlmAdapter, createCustomLlmAdapter);
  let outboundCustomRequest;
  let customSendContext;
  let customSendCount = 0;
  const custom = createCustomLlmAdapter({
    calc,
    protocol: 'json-rpc',
    name: 'private_math',
    normalizeRequest: ({ request, tools: definitions, protocol, toolChoice }) => ({
      jsonrpc: '2.0',
      method: 'private.model.generate',
      params: { ...request, functions: definitions, toolChoice },
      protocol,
    }),
    normalizeResponse: (response) => response.result.calls.map((call) => ({
      id: call.call_id,
      name: call.function,
      args: call.arguments,
    })),
    send: async (request, context) => {
      customSendCount += 1;
      outboundCustomRequest = request;
      customSendContext = context;
      return { result: { calls: [{ call_id: 'private-1', function: 'private_math', arguments: { input: '19*19' } }] } };
    },
    formatToolResults: (results, context) => ({ protocol: context.protocol, outputs: results.map((entry) => entry.result.result.value) }),
  });
  const customRun = await custom.run({ prompt: 'Calculate 19 squared' }, { sessionId: 'llm:private-a' });
  assert.equal(outboundCustomRequest.jsonrpc, '2.0');
  assert.equal(outboundCustomRequest.params.functions[0].name, 'private_math');
  assert.deepEqual(customSendContext, { protocol: 'json-rpc' });
  assert.equal(customRun.results[0].result.result.value, 361);
  assert.deepEqual(customRun.toolResults, { protocol: 'json-rpc', outputs: [361] });
  assert.equal(customRun.toolCallsSeen, 1);

  // Manual host-managed flow and local/WebSocket provider labels need no built-in network client.
  const localCustom = createCustomLlmAdapter({
    calc,
    protocol: 'local',
    normalizeResponse: (response) => response.calls,
  });
  const localRequest = localCustom.createRequest({ prompt: '2 plus 3' });
  assert.equal(localRequest.protocol, 'local');
  assert.equal(localRequest.tools[0].inputSchema.properties.input.type, 'string');
  const localCalls = localCustom.extractToolCalls({ calls: [{ name: 'zcalc_calculate', args: { input: '2+3' } }] });
  assert.equal(localCalls[0].name, 'zcalc_calculate');
  assert.equal(localCustom.executeResponse({ calls: [{ name: 'zcalc_calculate', args: { input: '2+3' } }] }, { sessionId: 'llm:local-a' }).results[0].result.result.value, 5);
  const wsCustom = createCustomLlmAdapter({
    calc,
    protocol: 'websocket',
    normalizeResponse: (response) => response.toolCalls,
  });
  assert.equal(wsCustom.protocol, 'websocket');
  assert.throws(() => createCustomLlmAdapter({ calc, protocol: 'mqtt', normalizeResponse: () => [] }), /protocol/);
  assert.throws(() => createCustomLlmAdapter({ calc, normalizeResponse: 'nope' }), /normalizeResponse/);
  assert.throws(() => custom.extractToolCalls({ get result() { throw new Error('must not execute'); } }), /getter\/setter/);
  assert.throws(() => custom.executeResponse({ result: { calls: [{ call_id: 'bad-args', function: 'private_math', arguments: { input: '1+1', sessionId: 'model-choice' } }] } }, { sessionId: 'llm:private-a' }), /hanya menerima/);
  await assert.rejects(() => custom.run({ prompt: 'no session' }), /sessionId wajib/);
  assert.equal(customSendCount, 1, 'host session must be validated before transport is called');
  assert.throws(() => custom.executeResponse({ result: { calls: [] } }, {}), /sessionId wajib/);
  const customCapped = createCustomLlmAdapter({
    calc,
    maxToolCalls: 1,
    normalizeResponse: (response) => response.calls,
  }).executeResponse({ calls: [
    { name: 'zcalc_calculate', args: { input: '1+1' } },
    { name: 'zcalc_calculate', args: { input: '2+2' } },
  ] }, { sessionId: 'llm:custom-capped' });
  assert.equal(customCapped.results.length, 1);
  assert.equal(customCapped.toolCallsSeen, 2);
  assert.equal(customCapped.truncated, true);

  calc.close();
};
