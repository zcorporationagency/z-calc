'use strict';

const PROVIDERS = new Set(['openai', 'anthropic', 'gemini']);
const DEFAULT_NAME = 'zcalc_calculate';
const DEFAULT_DESCRIPTION = 'Evaluate or solve a mathematics or science expression with the Z-CALC engine. Use this tool for calculations instead of estimating arithmetic. The session is supplied by the host application and must not be requested from the user.';

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateProvider(provider) {
  if (typeof provider !== 'string' || !PROVIDERS.has(provider.toLowerCase())) {
    throw new TypeError('provider harus salah satu dari: openai, anthropic, gemini');
  }
  return provider.toLowerCase();
}

function toolSchema() {
  return {
    type: 'object',
    properties: { input: { type: 'string', description: 'Mathematics or science question/expression to calculate.' } },
    required: ['input'],
    additionalProperties: false,
  };
}

function validateHostContext(context) {
  if (!isPlainObject(context)) throw new TypeError('context harus berupa plain object');
  const descriptors = Object.getOwnPropertyDescriptors(context);
  if (Reflect.ownKeys(descriptors).some((key) => key !== 'sessionId' || !Object.prototype.hasOwnProperty.call(descriptors[key], 'value'))) {
    throw new TypeError('context hanya boleh berisi sessionId sebagai data biasa');
  }
  const sessionId = descriptors.sessionId && descriptors.sessionId.value;
  if (typeof sessionId !== 'string' || !sessionId) {
    throw new TypeError('context.sessionId wajib diberikan oleh host; sessionId tidak boleh berasal dari model');
  }
  return sessionId;
}

function normalizeCall(provider, raw) {
  const target = validateProvider(provider);
  // Provider payloads cross a trust boundary. Validate as plain JSON data
  // before reading properties so accessors and class instances are rejected.
  assertJsonData(raw, 'tool call');
  if (!raw || typeof raw !== 'object') throw new TypeError('Tool call harus berupa object');
  if (target === 'openai') {
    const call = raw.function ? raw : (raw.type === 'function_call' ? raw : null);
    if (!call) throw new TypeError('Format tool call OpenAI tidak didukung');
    const fn = call.function || call;
    let args = fn.arguments;
    if (typeof args === 'string') {
      try { args = JSON.parse(args); }
      catch { throw new TypeError('Argumen tool OpenAI bukan JSON valid'); }
    }
    return { id: call.id || call.call_id || null, name: fn.name, args };
  }
  if (target === 'anthropic') {
    if (raw.type !== 'tool_use') throw new TypeError('Format tool call Anthropic tidak didukung');
    return { id: raw.id || null, name: raw.name, args: raw.input };
  }
  const functionCall = raw.functionCall || (raw.part && raw.part.functionCall);
  if (!functionCall) throw new TypeError('Format function call Gemini tidak didukung');
  return { id: functionCall.id || null, name: functionCall.name, args: functionCall.args };
}

function extractToolCalls(provider, response) {
  const target = validateProvider(provider);
  if (!response || typeof response !== 'object') return [];
  assertJsonData(response, 'provider response');
  if (target === 'openai') {
    // Chat Completions choices are alternative completions, not one combined
    // tool-call batch. Execute only the first choice by default; merging tool
    // calls across alternatives could perform several mutually exclusive plans.
    // Responses API function calls remain supported.
    if (Array.isArray(response.output)) {
      return response.output
        .filter((item) => item && item.type === 'function_call')
        .map((call) => normalizeCall('openai', call));
    }
    const firstChoice = Array.isArray(response.choices) ? response.choices[0] : null;
    const chatCalls = firstChoice && firstChoice.message && Array.isArray(firstChoice.message.tool_calls)
      ? firstChoice.message.tool_calls
      : [];
    return chatCalls.map((call) => normalizeCall('openai', call));
  }
  if (target === 'anthropic') {
    const blocks = Array.isArray(response.content) ? response.content : [];
    return blocks.filter((block) => block && block.type === 'tool_use')
      .map((block) => normalizeCall('anthropic', block));
  }
  const candidates = Array.isArray(response.candidates) ? response.candidates : [];
  const calls = [];
  for (const candidate of candidates) {
    const parts = candidate && candidate.content && Array.isArray(candidate.content.parts)
      ? candidate.content.parts : [];
    for (const part of parts) if (part && part.functionCall) calls.push(normalizeCall('gemini', part));
  }
  return calls;
}

function inspectNormalizedCall(call) {
  if (!isPlainObject(call)) throw new TypeError('Tool call ternormalisasi harus berupa plain object');
  const descriptors = Object.getOwnPropertyDescriptors(call);
  const keys = Reflect.ownKeys(descriptors);
  if (keys.some((key) => typeof key !== 'string' || !['id', 'name', 'args'].includes(key))) {
    throw new TypeError('Tool call hanya boleh berisi field data id, name, dan args');
  }
  if (keys.some((key) => !Object.prototype.hasOwnProperty.call(descriptors[key], 'value'))) {
    throw new TypeError('Tool call tidak boleh memakai getter/setter');
  }
  const name = descriptors.name && descriptors.name.value;
  const id = descriptors.id ? descriptors.id.value : null;
  const args = descriptors.args && descriptors.args.value;
  if (typeof name !== 'string' || !name.trim()) throw new TypeError('Nama tool call tidak valid');
  if (id !== null && id !== undefined && typeof id !== 'string') throw new TypeError('ID tool call harus string atau null');
  if (args === undefined) throw new TypeError('Tool call memerlukan args');
  return { id: id || null, name, args };
}

function validateCalculationArgs(args) {
  if (!isPlainObject(args)) throw new TypeError('Argumen tool harus berupa plain object');
  const descriptors = Object.getOwnPropertyDescriptors(args);
  const keys = Reflect.ownKeys(descriptors);
  const inputDescriptor = descriptors.input;
  if (keys.length !== 1 || keys[0] !== 'input' || !inputDescriptor ||
      !Object.prototype.hasOwnProperty.call(inputDescriptor, 'value') ||
      typeof inputDescriptor.value !== 'string' || !inputDescriptor.value.trim()) {
    throw new TypeError('Tool hanya menerima satu field data string non-kosong: input');
  }
  return inputDescriptor.value;
}

function createLlmToolBridge({ calc, name = DEFAULT_NAME, description = DEFAULT_DESCRIPTION, maxToolCalls = 4 } = {}) {
  if (!calc || typeof calc.execute !== 'function') throw new TypeError('createLlmToolBridge memerlukan instance createZCalc()');
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{2,63}$/.test(name)) throw new TypeError('Nama tool harus berupa identifier lowercase');
  if (typeof description !== 'string' || !description.trim() || description.length > 1000) throw new TypeError('Deskripsi tool tidak valid');
  if (!Number.isInteger(maxToolCalls) || maxToolCalls < 1 || maxToolCalls > 32) throw new TypeError('maxToolCalls harus integer 1..32');

  function tools(provider) {
    const target = validateProvider(provider);
    const parameters = toolSchema();
    if (target === 'openai') return [{
      type: 'function',
      function: { name, description, parameters, strict: true },
    }];
    if (target === 'anthropic') return [{
      name, description,
      input_schema: {
        type: 'object',
        properties: parameters.properties,
        required: parameters.required,
        additionalProperties: false,
      },
    }];
    return [{
      functionDeclarations: [{
        name,
        description,
        parameters: {
          type: 'OBJECT',
          properties: { input: { type: 'STRING', description: parameters.properties.input.description } },
          required: ['input'],
        },
      }],
    }];
  }

  function execute(call, context = {}) {
    const trustedSessionId = validateHostContext(context);
    const descriptors = isPlainObject(call) ? Object.getOwnPropertyDescriptors(call) : null;
    const direct = descriptors && descriptors.name && descriptors.args &&
      Object.prototype.hasOwnProperty.call(descriptors.name, 'value') &&
      Object.prototype.hasOwnProperty.call(descriptors.args, 'value');
    let normalized;
    if (direct) {
      normalized = inspectNormalizedCall(call);
    } else {
      const providerDescriptor = descriptors && descriptors.provider;
      if (providerDescriptor && !Object.prototype.hasOwnProperty.call(providerDescriptor, 'value')) {
        throw new TypeError('Provider tool call tidak boleh berupa getter/setter');
      }
      const provider = providerDescriptor ? providerDescriptor.value : 'openai';
      normalized = inspectNormalizedCall(normalizeCall(provider, call));
    }
    if (normalized.name !== name) return { status: 'ignored', id: normalized.id, name: normalized.name };
    const input = validateCalculationArgs(normalized.args);
    const result = calc.execute(input, {
      sessionId: trustedSessionId,
      explain: false,
    });
    return {
      status: 'executed',
      id: normalized.id || null,
      name,
      result,
    };
  }

  function executeResponse(provider, response, context = {}) {
    const trustedSessionId = validateHostContext(context);
    const calls = extractToolCalls(provider, response);
    const relevant = calls.filter((call) => call.name === name);
    const selected = relevant.slice(0, maxToolCalls);
    // Validate every selected call before executing any of them. A malformed
    // later call must not leave earlier stateful calculations partially run.
    const validated = selected.map((call) => {
      const normalized = inspectNormalizedCall(call);
      return { ...normalized, input: validateCalculationArgs(normalized.args) };
    });
    const results = validated.map((call) => ({
      status: 'executed',
      id: call.id,
      name,
      result: calc.execute(call.input, { sessionId: trustedSessionId, explain: false }),
    }));
    return {
      results,
      toolCallsSeen: relevant.length,
      truncated: relevant.length > selected.length,
    };
  }

  return Object.freeze({
    name,
    description,
    tools,
    execute,
    executeResponse,
    extractToolCalls,
  });
}

const CUSTOM_PROTOCOLS = new Set(['rest', 'json-rpc', 'websocket', 'local', 'custom']);

function validateCustomProtocol(protocol) {
  if (typeof protocol !== 'string' || !CUSTOM_PROTOCOLS.has(protocol.toLowerCase())) {
    throw new TypeError('protocol harus salah satu dari: rest, json-rpc, websocket, local, custom');
  }
  return protocol.toLowerCase();
}

function assertJsonData(value, label = 'data', state = { seen: new WeakSet(), nodes: 0 }, depth = 0) {
  state.nodes += 1;
  if (state.nodes > 50000 || depth > 32) throw new TypeError(`${label} melewati batas struktur data`);
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`${label} hanya menerima angka finite`);
    return;
  }
  if (typeof value !== 'object') throw new TypeError(`${label} harus berupa data JSON sederhana`);
  if (state.seen.has(value)) throw new TypeError(`${label} tidak boleh memiliki circular reference`);
  state.seen.add(value);
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) throw new TypeError(`${label} memiliki prototype array tidak valid`);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[index];
      if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
        throw new TypeError(`${label}[${index}] harus berupa data biasa`);
      }
      assertJsonData(descriptor.value, `${label}[${index}]`, state, depth + 1);
    }
    const extraKeys = Reflect.ownKeys(value).filter((key) => {
      if (key === 'length') return false;
      if (typeof key !== 'string' || !/^(0|[1-9]\d*)$/.test(key)) return true;
      const index = Number(key);
      return !Number.isSafeInteger(index) || index >= value.length;
    });
    if (extraKeys.length) throw new TypeError(`${label} memiliki properti tambahan yang tidak didukung`);
  } else {
    if (!isPlainObject(value)) throw new TypeError(`${label} harus berupa plain object`);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    for (const key of Reflect.ownKeys(descriptors)) {
      if (typeof key !== 'string' || ['__proto__', 'prototype', 'constructor'].includes(key)) {
        throw new TypeError(`${label} memiliki key yang tidak didukung`);
      }
      const descriptor = descriptors[key];
      if (!Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
        throw new TypeError(`${label}.${key} tidak boleh berupa getter/setter`);
      }
      assertJsonData(descriptor.value, `${label}.${key}`, state, depth + 1);
    }
  }
  state.seen.delete(value);
}

function normalizeCustomCalls(normalizedCalls) {
  if (!Array.isArray(normalizedCalls)) throw new TypeError('normalizeResponse harus mengembalikan array tool call');
  if (normalizedCalls.length > 128) throw new RangeError('Response custom berisi lebih dari 128 tool call');
  return normalizedCalls.map((call, index) => {
    if (!isPlainObject(call)) throw new TypeError(`Tool call custom ke-${index + 1} harus berupa plain object`);
    const descriptors = Object.getOwnPropertyDescriptors(call);
    const keys = Reflect.ownKeys(descriptors);
    if (keys.some((key) => typeof key !== 'string' || !['id', 'name', 'args'].includes(key)) ||
        keys.some((key) => !Object.prototype.hasOwnProperty.call(descriptors[key], 'value'))) {
      throw new TypeError(`Tool call custom ke-${index + 1} hanya menerima field data id, name, dan args`);
    }
    const name = descriptors.name && descriptors.name.value;
    const id = descriptors.id ? descriptors.id.value : null;
    const args = descriptors.args && descriptors.args.value;
    if (typeof name !== 'string' || !name.trim()) throw new TypeError(`Tool call custom ke-${index + 1} memerlukan name`);
    if (id !== null && id !== undefined && typeof id !== 'string') throw new TypeError(`ID tool call custom ke-${index + 1} harus string atau null`);
    if (args === undefined) throw new TypeError(`Tool call custom ke-${index + 1} memerlukan args`);
    return { id: id || null, name, args };
  });
}

/**
 * Build a protocol-neutral bridge for developer-owned, private, local, or custom LLMs.
 * Network access and provider credentials remain in the host-supplied send callback.
 */
function createCustomLlmAdapter({
  calc,
  name = DEFAULT_NAME,
  description = DEFAULT_DESCRIPTION,
  protocol = 'custom',
  maxToolCalls = 4,
  normalizeRequest = (envelope) => envelope,
  normalizeResponse,
  send,
  formatToolResults = (results) => results,
} = {}) {
  if (!calc || typeof calc.execute !== 'function') throw new TypeError('createCustomLlmAdapter memerlukan instance createZCalc()');
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{2,63}$/.test(name)) throw new TypeError('Nama tool harus berupa identifier lowercase');
  if (typeof description !== 'string' || !description.trim() || description.length > 1000) throw new TypeError('Deskripsi tool tidak valid');
  if (!Number.isInteger(maxToolCalls) || maxToolCalls < 1 || maxToolCalls > 32) throw new TypeError('maxToolCalls harus integer 1..32');
  const targetProtocol = validateCustomProtocol(protocol);
  if (typeof normalizeRequest !== 'function') throw new TypeError('normalizeRequest harus berupa function');
  if (typeof normalizeResponse !== 'function') throw new TypeError('normalizeResponse wajib berupa function');
  if (send !== undefined && typeof send !== 'function') throw new TypeError('send harus berupa function');
  if (typeof formatToolResults !== 'function') throw new TypeError('formatToolResults harus berupa function');

  const bridge = createLlmToolBridge({ calc, name, description, maxToolCalls });
  const inputSchema = toolSchema();
  Object.freeze(inputSchema.properties.input);
  Object.freeze(inputSchema.properties);
  Object.freeze(inputSchema.required);
  Object.freeze(inputSchema);
  const toolDefinition = Object.freeze({ name, description, inputSchema });

  function createRequest(request) {
    assertJsonData(request, 'request');
    const envelope = Object.freeze({
      protocol: targetProtocol,
      request,
      tools: [toolDefinition],
      toolChoice: 'auto',
    });
    const normalized = normalizeRequest(envelope);
    if (normalized === undefined) throw new TypeError('normalizeRequest tidak boleh mengembalikan undefined');
    return normalized;
  }

  function extractToolCalls(response) {
    // Provider responses are treated as untrusted JSON data; accessors and class instances are rejected.
    assertJsonData(response, 'model response');
    return normalizeCustomCalls(normalizeResponse(response));
  }

  function execute(call, context = {}) {
    return bridge.execute(call, context);
  }

  function executeResponse(response, context = {}) {
    validateHostContext(context);
    const calls = extractToolCalls(response);
    const relevant = calls.filter((call) => call.name === name);
    const selected = relevant.slice(0, maxToolCalls);
    // Match the built-in provider bridge's all-or-nothing validation. A bad
    // later call must not execute earlier calls and partially mutate a session.
    const validated = selected.map((call) => {
      const normalized = inspectNormalizedCall(call);
      return {
        id: normalized.id,
        name: normalized.name,
        args: { input: validateCalculationArgs(normalized.args) },
      };
    });
    const results = validated.map((call) => bridge.execute(call, context));
    return {
      results,
      toolCallsSeen: relevant.length,
      truncated: relevant.length > selected.length,
    };
  }

  async function run(request, context = {}) {
    if (typeof send !== 'function') throw new TypeError('run() memerlukan callback send; atau gunakan createRequest() dan executeResponse() secara manual');
    validateHostContext(context);
    const outbound = createRequest(request);
    const response = await send(outbound, Object.freeze({ protocol: targetProtocol }));
    const executed = executeResponse(response, context);
    const toolResults = await formatToolResults(executed.results, Object.freeze({
      protocol: targetProtocol,
      toolName: name,
    }));
    return { response, ...executed, toolResults };
  }

  return Object.freeze({
    protocol: targetProtocol,
    name,
    description,
    toolDefinition,
    createRequest,
    extractToolCalls,
    execute,
    executeResponse,
    run,
  });
}

const createUniversalLlmAdapter = createCustomLlmAdapter;

module.exports = {
  createLlmToolBridge,
  createCustomLlmAdapter,
  createUniversalLlmAdapter,
  extractToolCalls,
  normalizeCall,
  DEFAULT_NAME,
  DEFAULT_DESCRIPTION,
};
