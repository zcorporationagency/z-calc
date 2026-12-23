> **Release note:** this file is a historical implementation checkpoint. The documented work has since been consolidated into the Z-CALC 7.2.0 stable source/package. See [`Z-CALC-7.2.0-RELEASE.md`](history/Z-CALC-7.2.0-RELEASE.md) for current release scope.

# Z-CALC 7.2 — Platform and LLM Integration Notes

Status: implementation candidate on top of the earlier verifier, engine, and headless API work. Package metadata at this checkpoint was 7.1.0 (the stable package is now 7.2.0). No release, publish, tag, commit, or deploy is performed by this work.

## Embedded Adapter Bridge

### Scope

- Added a transport-neutral `createAdapterBridge({ calc, adapters })` entry point.
- Added event normalizers and optional outbound callbacks for Telegram, Discord, WhatsApp Cloud API, and generic web chat.
- The bridge receives SDK/webhook payload objects and returns a structured result. It does not create HTTP servers, register webhook routes, connect sockets, or store platform credentials.
- Each conversation/user identity is transformed to a deterministic SHA-256-based session ID. The raw tenant, user, and conversation identifiers are not embedded in the Z-CALC session ID.
- Default `sessionScope` is `user-conversation`, so users in a shared group conversation do not share calculator state. Optional scopes are `user` and `conversation`; choose these only when shared state is intended.
- Built-in commands: `/zcalc help`, `/zcalc clear`, `/zcalc lang id|en`, `/zcalc angle deg|rad`.
- Message byte and reply character limits are configurable. Unsupported event types and bot-generated Discord/Telegram messages are ignored.
- Host SDKs, HTTP frameworks, webhook signature verification, retry policies, queueing, and network rate limits remain host responsibilities. The Z-CALC `rateLimit` option still provides optional in-memory per-session execution throttling.

### Package imports

```js
const { createZCalc } = require('z-calc');
const { createAdapterBridge, createTelegramAdapter } = require('z-calc/layer7/adapters');
```

The adapter `sendMessage`, `sendText`, or `sendReply` callback is injected by the host. The bridge does not require or import Telegram, Discord, or WhatsApp SDKs.

## Platform and LLM Tool Integration

### Supported tool schemas

- OpenAI: `tools: [{ type: 'function', function: { ... } }]`, including Chat Completions tool calls and Responses API `function_call` items.
- Anthropic: `tools: [{ name, description, input_schema }]` and response `tool_use` blocks.
- Gemini: `tools: [{ functionDeclarations: [...] }]` and response `functionCall` parts.

### Security contract

- The only model-controlled argument is `input`; extra fields are rejected.
- `sessionId` is required in a separate trusted execution context supplied by the host. It is never accepted from a model tool argument.
- The tool calls the existing `createZCalc()` API with `explain: false`; it does not instantiate a second engine or bypass the verifier.
- `maxToolCalls` bounds the number of Z-CALC function calls processed from one model response (default 4; maximum 32).
- No LLM SDK, network client, API key, prompt store, or provider account is imported or managed by this package.
- `executeResponse()` returns tool results to the host. The host must append those results to the provider-specific conversation and request the next model turn where appropriate.

### Example

```js
const { createZCalc } = require('z-calc');
const { createLlmToolBridge } = require('z-calc/layer7/integrations');
const tools = createLlmToolBridge({ calc: createZCalc() });
const toolDefinitions = tools.tools('anthropic');
const results = tools.executeResponse('anthropic', providerResponse, {
  sessionId: 'tenant-1:user-42:conversation-7',
});
```

## Verification

These tests cover platform event parsing, outbound callback invocation, bot-message filtering, session separation, command handling, input caps, all three provider tool schemas, provider response parsing, untrusted model arguments, mandatory host-owned session context, per-turn call limits, and tool execution through the public API.

## Explicit non-goals / remaining host tasks

- This is not an official Telegram/Discord/Meta SDK integration and does not register or verify public webhooks.
- No real provider API request is made by this package. Provider authentication, quotas, transcript management, tool-result follow-up, and model selection remain in the host application.
- No hard execution preemption is added. The current synchronous core still requires a worker thread or process boundary when hard CPU deadlines are required.


## Additive 7.2.0 Update — Custom LLM Adapter SDK

### Goal

Mendukung LLM milik developer (private, fine-tuned, local, atau custom inference) tanpa mengikat engine pada SDK atau protokol provider tertentu. Implementasi bersifat protocol-neutral dan tetap menjaga kontrak kalkulasi di Z-CALC.

### Public API

- `createCustomLlmAdapter({ calc, protocol, normalizeRequest, normalizeResponse, send, formatToolResults, ... })`.
- `createUniversalLlmAdapter()` merupakan alias API yang sama.
- Protocol yang diterima: `rest`, `json-rpc`, `websocket`, `local`, dan `custom`.
- `createRequest(request)` membuat payload provider melalui normalizer. `extractToolCalls(response)` mengambil tool call terstruktur. `executeResponse(response, { sessionId })` mengeksekusi tool yang cocok. `run(request, { sessionId })` menjadi convenience async helper saat callback `send` disediakan.
- Schema netral berisi tool `name`, `description`, serta `inputSchema` dengan satu properti `input` string. Format request dan response asli tetap ditentukan oleh callback host.

### Security and responsibilities

- Model hanya menyediakan argumen kalkulasi `input`; field tambahan seperti `sessionId` ditolak oleh executor. Session identity wajib disuplai melalui `context.sessionId` dari host tepercaya.
- Tool calls difilter menurut nama tool konfigurasi, dan jumlah eksekusi dibatasi `maxToolCalls` (default 4; maksimum 32).
- Payload JSON diperiksa untuk menolak accessor/getter, class/prototype tak dikenal, circular reference, key sensitif prototype, dan struktur yang terlalu dalam/besar. Normalizer custom tetap kode developer dan harus menganggap response model tidak tepercaya.
- `send` adalah callback opsional yang disediakan host; package tidak membuka HTTP/WebSocket, tidak menyimpan provider credentials, dan tidak memanggil local inference runtime secara otomatis.
- `run()` hanya mengirim request dan memproses tool call dari satu response. Host tetap mengirim `toolResults` ke model untuk meneruskan giliran percakapan.
- Text-only LLM harus memiliki parser/normalizer terstruktur yang aman di host; tidak ada eksekusi arbitrary code atau free-form model output.

### Validation scope

Automated unit coverage exercises JSON-RPC-style mapping, local and WebSocket protocol labels, CJS/ESM exports, result formatting, tool call caps, untrusted session/argument rejection, and payload accessor rejection. These are local callback/fixture tests, not live tests against third-party endpoints or actual local inference runtimes.
