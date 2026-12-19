'use strict';

const assert = require('node:assert/strict');
const { createAdapterBridge, createWhatsAppAdapter, createWebAdapter } = require('../../layer7/adapters');
const { createLlmToolBridge, createCustomLlmAdapter, normalizeCall, extractToolCalls } = require('../../layer7/integrations');

module.exports = async () => {
  // Numeric platform identities must be exact safe integers. Large upstream
  // IDs remain supported as strings so JavaScript cannot round their digits.
  const webNormalizer = createWebAdapter();
  for (const badId of [NaN, Infinity, -Infinity, 1.25, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => webNormalizer.normalize({ userId: badId, conversationId: 'c1', text: '1+1' }), /safe integer/);
  }
  assert.equal(webNormalizer.normalize({
    userId: '9007199254740993', conversationId: 'c1', text: '1+1',
  }).userId, '9007199254740993');
  // Batch limits are enforced before inspecting every returned item and before
  // any calculation is executed. This protects the bridge from custom adapters
  // that ignore the requested normalizeMany({ limit }) hint.
  let adapterGetterCalls = 0;
  let adapterExecutions = 0;
  const unsafeLaterMessage = {};
  Object.defineProperty(unsafeLaterMessage, 'userId', {
    enumerable: true,
    get() {
      adapterGetterCalls += 1;
      return 'unexpected';
    },
  });
  const customBatchAdapter = {
    name: 'custom-batch',
    normalize() { return null; },
    normalizeMany() {
      return [
        { tenantId: 't', userId: 'u1', conversationId: 'c', messageId: '1', text: '1+1' },
        unsafeLaterMessage,
        { tenantId: 't', userId: 'u3', conversationId: 'c', messageId: '3', text: '3+3' },
      ];
    },
  };
  const batchBridge = createAdapterBridge({
    calc: { execute() { adapterExecutions += 1; return { result: { value: 1 } }; }, clearSession() {} },
    adapters: [customBatchAdapter],
    maxBatchMessages: 2,
  });
  const rejectedBatch = await batchBridge.handleBatch('custom-batch', {});
  assert.equal(rejectedBatch.status, 'rejected');
  assert.equal(rejectedBatch.reason, 'batch_too_large');
  assert.equal(adapterGetterCalls, 0, 'oversized batches must be rejected before inspecting item properties');
  assert.equal(adapterExecutions, 0, 'oversized batches must not partially execute');

  // Built-in WhatsApp batching must apply the same all-or-nothing limit.
  let whatsappExecutions = 0;
  const whatsappBridge = createAdapterBridge({
    calc: { execute() { whatsappExecutions += 1; return { result: { value: 2 } }; }, clearSession() {} },
    adapters: [createWhatsAppAdapter()],
    maxBatchMessages: 1,
  });
  const whatsappPayload = {
    entry: [{ changes: [{ value: {
      metadata: { phone_number_id: 'phone-1' },
      messages: [
        { from: 'u-1', id: 'wa-1', type: 'text', text: { body: '1+1' } },
        { from: 'u-2', id: 'wa-2', type: 'text', text: { body: '2+2' } },
      ],
    } }] }],
  };
  const oversizedWhatsApp = await whatsappBridge.handleBatch('whatsapp', whatsappPayload);
  assert.equal(oversizedWhatsApp.status, 'rejected');
  assert.equal(oversizedWhatsApp.reason, 'batch_too_large');
  assert.equal(whatsappExecutions, 0);

  // Built-in provider responses are untrusted data too: accessors must be
  // rejected without invoking them.
  let providerGetterCalls = 0;
  const hostileProviderResponse = {};
  Object.defineProperty(hostileProviderResponse, 'choices', {
    enumerable: true,
    get() {
      providerGetterCalls += 1;
      return [{ message: { tool_calls: [] } }];
    },
  });
  assert.throws(() => extractToolCalls('openai', hostileProviderResponse), /getter\/setter/);
  assert.equal(providerGetterCalls, 0);

  // Validate the complete selected tool-call batch before the first execute.
  // A malformed later call must not leave a partially-mutated calculation session.
  let llmExecutions = 0;
  let usedSessionId = null;
  const fakeCalc = {
    execute(input, options) {
      llmExecutions += 1;
      usedSessionId = options.sessionId;
      return { result: { value: input } };
    },
  };
  const llm = createLlmToolBridge({ calc: fakeCalc, maxToolCalls: 4 });
  const providerResponse = {
    choices: [{ message: { tool_calls: [
      {
        id: 'call-good',
        type: 'function',
        function: { name: 'zcalc_calculate', arguments: JSON.stringify({ input: 'x = 10' }) },
      },
      {
        id: 'call-bad',
        type: 'function',
        function: { name: 'zcalc_calculate', arguments: JSON.stringify({ input: '2+2', extra: true }) },
      },
    ] } }],
  };
  assert.throws(() => llm.executeResponse('openai', providerResponse, { sessionId: 'host-session-17' }), /satu field data string/);
  assert.equal(llmExecutions, 0, 'no tool call should execute when a later selected call is invalid');

  const validResponse = {
    choices: [{ message: { tool_calls: [{
      id: 'call-valid',
      type: 'function',
      function: { name: 'zcalc_calculate', arguments: JSON.stringify({ input: '3*7' }) },
    }] } }],
  };
  const valid = llm.executeResponse('openai', validResponse, { sessionId: 'host-session-17' });
  assert.equal(valid.results.length, 1);
  assert.equal(llmExecutions, 1);
  assert.equal(usedSessionId, 'host-session-17', 'session identity must come from trusted host context');

  // Normalized direct calls must reject getters and unexpected own fields.
  const getterCall = { name: 'zcalc_calculate', args: { input: '1+1' } };
  Object.defineProperty(getterCall, 'id', { enumerable: true, get() { throw new Error('must not run'); } });
  assert.throws(() => llm.execute(getterCall, { sessionId: 'host-session-17' }), /getter\/setter/);
  assert.throws(() => llm.execute({ name: 'zcalc_calculate', args: { input: '1+1' }, sessionId: 'model-controlled' }, { sessionId: 'host-session-17' }), /hanya boleh berisi field data/);

  assert.throws(() => normalizeCall('unknown-provider', {}), /provider/);

  // OpenAI Chat Completions choices are alternative completions. Do not
  // merge tool calls across alternatives: that could execute mutually
  // exclusive plans. The host may select a different choice before passing
  // it to this adapter; the default parser uses choices[0].
  const multipleChoices = {
    choices: [
      { message: { tool_calls: [{ id: 'choice-1', function: { name: 'zcalc_calculate', arguments: '{"input":"2+3"}' } }] } },
      { message: { tool_calls: [{ id: 'choice-2', function: { name: 'zcalc_calculate', arguments: '{"input":"4+5"}' } }] } },
    ],
  };
  const selectedChoiceCalls = extractToolCalls('openai', multipleChoices);
  assert.equal(selectedChoiceCalls.length, 1);
  assert.equal(selectedChoiceCalls[0].id, 'choice-1',
    'only the selected first alternative may be executed by default');
  const mixedOpenAiShapes = {
    choices: multipleChoices.choices,
    output: [{ type: 'function_call', call_id: 'response-call', name: 'zcalc_calculate', arguments: '{\"input\":\"8+9\"}' }],
  };
  const responseApiCalls = extractToolCalls('openai', mixedOpenAiShapes);
  assert.equal(responseApiCalls.length, 1);
  assert.equal(responseApiCalls[0].id, 'response-call',
    'Responses API output must not be merged with Chat Completions alternatives');

  // A custom normalizer is host-supplied, but its mapped calls still cross
  // the tool bridge boundary. Validate the whole selected batch before any
  // stateful calc.execute call.
  let customExecutions = 0;
  const custom = createCustomLlmAdapter({
    calc: { execute(input) { customExecutions += 1; return { input }; } },
    normalizeResponse: (response) => response.calls,
  });
  assert.throws(() => custom.executeResponse({ calls: [
    { name: 'zcalc_calculate', args: { input: '1+1' } },
    { name: 'zcalc_calculate', args: { input: 42 } },
  ] }, { sessionId: 'trusted-custom-session' }), /satu field data string/);
  assert.equal(customExecutions, 0,
    'malformed later custom tool call must not allow partial calculation execution');
};
