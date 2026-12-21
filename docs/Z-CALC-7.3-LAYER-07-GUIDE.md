# Z-CALC 7.3.0 — Layer 07 Setup and Integration Guide

Status: **stable 7.3.0 documentation**. Package subpaths are `z-calc/layer7/adapters` and `z-calc/layer7/integrations`. Publication to a package registry is a separate operation and is not implied by this source archive.

## 1. What Layer 07 does

Layer 07 is the connectivity layer around one existing Z-CALC calculation engine. It does not contain a separate solver, start a web server, register webhooks, or automatically connect to a remote provider.

It has exactly two main subsystems:

| Subsystem | Purpose | Entry point |
|---|---|---|
| `layer7/adapters/` | Normalize events from people-facing platforms, create isolated sessions, process messages/commands/batches, and optionally deliver replies through host callbacks. | `z-calc/layer7/adapters` |
| `layer7/integrations/` | Expose Z-CALC as a deterministic function/tool for external language models and developer-defined model protocols. | `z-calc/layer7/integrations` |

Both subsystems receive the same `createZCalc()` instance supplied by the host. The internal `ai/` directory remains separate: it belongs to Z-CALC's internal AI orchestration, not external LLM connectivity.

```mermaid
flowchart LR
  Person[Person / messaging platform] --> A[layer7/adapters]
  Model[External LLM] --> I[layer7/integrations]
  A --> Calc[One createZCalc instance]
  I --> Calc
  Calc --> Core[Core pipeline / solvers / verifier]
  Core --> A
  Core --> I
  AI[Internal ai/] -. separate subsystem .-> Calc
```

## 2. Prerequisites and project layout

- Node.js `>=22`.
- A copy of the Z-CALC source repository inside the host application's project folder.
- The host application's own platform SDK/client and network server, if it needs them. Z-CALC has no mandatory runtime third-party dependencies.

The intended project layout is:

```text
my-host-project/
├── z-calc/                 # clone/copy of this repository
│   ├── layer7/
│   │   ├── adapters/
│   │   └── integrations/
│   ├── ai/
│   ├── core/
│   ├── lib/
│   ├── modules/
│   └── package.json
├── src/
│   └── app.js              # host-owned bot, web, or LLM application
└── package.json            # host application's package metadata
```

Place the repository in the host project:

```bash
mkdir my-host-project
cd my-host-project
git clone https://github.com/zcorporationagency/z-calc.git z-calc
```

From a CommonJS file at `my-host-project/src/app.js`, local source imports look like this:

```js
const { createZCalc } = require('../z-calc');
const adapters = require('../z-calc/layer7/adapters');
const integrations = require('../z-calc/layer7/integrations');
```

For ESM, import the local ESM entry files explicitly:

```js
import { createZCalc } from '../z-calc/lib/index.mjs';
import { createAdapterBridge } from '../z-calc/layer7/adapters/index.mjs';
import { createLlmToolBridge } from '../z-calc/layer7/integrations/index.mjs';
```

The package exports also define the package-name subpaths `z-calc/layer7/adapters` and `z-calc/layer7/integrations`. Use those specifiers when Z-CALC is installed/linked as a package dependency in the host application's module resolution. Do not use the removed 7.2.0 subpaths `z-calc/adapters` or `z-calc/integrations/llm`; they are intentionally not exported and no compatibility wrappers are supplied.

## 3. Initialize one calculation engine

Create one engine instance per host process or application scope and pass that same instance into the Layer 07 subsystem being used:

```js
const { createZCalc } = require('../z-calc');

const calc = createZCalc({
  language: 'auto',
  verification: true,
  maxSessions: 1000,
});

// Pass `calc` to an adapter bridge or an LLM tool bridge.
// Do not create a second engine inside an adapter/provider callback.
```

The headless API is synchronous. `calc.execute()` runs in the calling Node.js process and can block the event loop for CPU-heavy work. A hard execution deadline requires worker-thread or child-process isolation managed by the host.

Close the engine during host shutdown:

```js
calc.close();
```

## 4. Adapters — platform connectivity

### Files and responsibilities

| File | Responsibility |
|---|---|
| `bridge.js` | `createAdapterBridge()`, adapter registry, message and batch handling, session IDs, commands, deduplication cache, and optional delivery callbacks. |
| `common.js` | Shared message normalization and validation for platform adapters. |
| `telegram.js` | Telegram update normalization, including edited messages, channel posts, and forum topic context. |
| `discord.js` | Discord message normalization and bot/webhook filtering. |
| `whatsapp.js` | WhatsApp Cloud API webhook normalization, including bounded multi-message extraction. |
| `web.js` | Generic web-chat message normalization. |
| `index.js`, `index.mjs`, `index.d.ts` | CommonJS, ESM, and TypeScript public entry points. |

### Available API

```js
const {
  createAdapterBridge,
  createTelegramAdapter,
  createDiscordAdapter,
  createWhatsAppAdapter,
  createWebAdapter,
  buildSessionId,
  parseCommand,
  HELP_TEXT,
} = require('../z-calc/layer7/adapters');
```

### Telegram example

The SDK client and webhook/server below are host-owned. `bot.sendMessage` is a placeholder for the Telegram client already configured by the host application.

```js
const { createZCalc } = require('../z-calc');
const {
  createAdapterBridge,
  createTelegramAdapter,
} = require('../z-calc/layer7/adapters');

const calc = createZCalc({ maxSessions: 1000 });
const telegramAdapter = createTelegramAdapter({
  tenantId: 'main-telegram-bot',
  sendMessage: (chatId, text, options) =>
    bot.sendMessage(chatId, text, options),
});
const bridge = createAdapterBridge({
  calc,
  adapters: [telegramAdapter],
  sessionScope: 'user-conversation',
});

// Call this only after the host has authenticated and validated the update.
async function onTelegramUpdate(update) {
  return bridge.handle('telegram', update);
}
```

Equivalent factories are provided for Discord, WhatsApp Cloud API, and generic web messages:

```js
const discord = createDiscordAdapter({
  tenantId: 'main-discord-app',
  sendMessage: (channelId, text, options) => discordClient.sendMessage(channelId, text, options),
});
const whatsapp = createWhatsAppAdapter({
  sendText: (recipient, text, options) => whatsappClient.sendText(recipient, text, options),
});
const web = createWebAdapter({
  sendReply: (reply) => webChat.send(reply),
});
```

Register the adapters in one bridge, or register them later through `bridge.register(adapter)`. Adapter names are `telegram`, `discord`, `whatsapp`, and `web`.

### Session model

The default `sessionScope` is `user-conversation`. Session identity is deterministically SHA-256 hashed from the platform, tenant, and selected conversation/user context. Raw platform identifiers are not used as the returned session ID.

| Scope | Session grouping |
|---|---|
| `user-conversation` | Separate state for each user within each conversation. Default and recommended for group chats. |
| `conversation` | One shared state per conversation. Users in the same conversation share it. |
| `user` | One state per user within the platform/tenant, across conversations. |

The bridge supports these commands:

- `/zcalc help`
- `/zcalc clear`
- `/zcalc lang id` or `/zcalc lang en`
- `/zcalc angle deg` or `/zcalc angle rad`

### Batch, deduplication, and limits

- `handle(platform, payload)` handles one normalized message. For a WhatsApp webhook, this retains the one-message contract and normalizes the first supported message.
- `handleBatch(platform, payload)` handles supported messages in a webhook batch. `maxBatchMessages` defaults to 50 and is configurable from 1 to 500. An oversized batch is rejected as a whole before calculation execution.
- `maxMessageBytes` defaults to 8,192; `maxReplyChars` defaults to 3,500.
- Deduplication is enabled by default, with a 5-minute TTL and a maximum of 5,000 entries per bridge instance.
- If a calculation completed but the delivery callback failed, the in-memory cache can replay the stored reply for a repeated event within the cache lifetime.

The default cache is process-local. For adopter-controlled multi-process idempotency, `createAdapterBridge()` also accepts `idempotencyStore` implementing atomic `claim(key, record, ttlMs)`, `get(key)`, `set(key, record, ttlMs)`, and `claimPending(key, ttlMs)`. `claim` must be atomic create-if-absent; `claimPending` must atomically reserve a `pending_delivery` record for one sender. `createMemoryIdempotencyStore()` is an optional reference implementation that can be shared between bridges in the same process; it is not a cross-process backend. The store persists the dedupe/delivery ledger only: calculator session state (`ans`, variables, functions, and language/angle settings) remains in the owning `createZCalc()` instance. Multi-process adopters must implement their own session affinity/state strategy. See [`Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](Z-CALC-7.4.0-PHASE-5-INTEGRATION.md) for the complete store contract and failure semantics.

## 5. Integrations — external LLM tool calling

### Files and responsibilities

| File | Responsibility |
|---|---|
| `llm.js` | Provider schema generation, response parsing, normalized tool calls, calculation execution, and custom LLM adapter implementation. |
| `llm.d.ts` | TypeScript contracts for providers, tool calls, and custom adapters. |
| `index.js`, `index.mjs`, `index.d.ts` | CommonJS, ESM, and TypeScript public entry points. |

### Built-in provider bridge

```js
const { createZCalc } = require('../z-calc');
const { createLlmToolBridge } = require('../z-calc/layer7/integrations');

const calc = createZCalc();
const llmBridge = createLlmToolBridge({ calc, maxToolCalls: 4 });

// Pass these provider-specific tool definitions to the host's provider SDK.
const openAiTools = llmBridge.tools('openai');

// After receiving the provider response, pass it back to the bridge.
// This session ID must be derived by trusted host code, not by the model.
const toolExecution = llmBridge.executeResponse('openai', providerResponse, {
  sessionId: 'tenant-1:user-42:conversation-7',
});

// The host maps toolExecution.results into the provider's tool-result format,
// sends them back to the model, and manages the next model turn.
```

Built-in schema/response formats cover OpenAI function tool calls (Chat Completions and supported Responses API function-call objects), Anthropic `tool_use` blocks, and Gemini `functionCall` parts. No provider SDK, API key, transcript, quota, or network transport is managed by Z-CALC.

### Custom LLM adapter

Use `createCustomLlmAdapter()` for a developer-owned provider or a private/local model:

```js
const { createZCalc } = require('../z-calc');
const { createCustomLlmAdapter } = require('../z-calc/layer7/integrations');

const calc = createZCalc();
const customModel = createCustomLlmAdapter({
  calc,
  protocol: 'custom', // rest | json-rpc | websocket | local | custom
  normalizeRequest: ({ request, tools }) => ({
    prompt: request.prompt,
    tools,
  }),
  normalizeResponse: (response) => (response.calls || []).map((call) => ({
    id: call.id,
    name: call.name,
    args: call.arguments,
  })),
  // This callback is supplied by the host; no network client is bundled.
  send: async (payload) => myModelClient.generate(payload),
  formatToolResults: (results) => results.map((item) => ({
    tool_call_id: item.id,
    content: item.result.result.formatted,
    verification: item.result.verification,
  })),
});

const run = await customModel.run(
  { prompt: 'Solve 3x + 4 = 19' },
  { sessionId: 'tenant-1:user-42:conversation-7' },
);

// The host decides how to feed run.toolResults into the next model turn.
console.log(run.toolResults);
```

The accepted `protocol` values are labels for the integration contract. They do not create REST/WebSocket transports or start a local inference runtime. `normalizeResponse` is required; `normalizeRequest` is optional when the neutral request envelope already matches the host model format. The host supplies the optional `send` transport callback when using `run()`. `createUniversalLlmAdapter()` is an alias of `createCustomLlmAdapter()`.

### Tool-call security contract

- Model-controlled calculation arguments are limited to one non-empty string property: `input`.
- `sessionId` is supplied in a separate trusted host context. It is not accepted from model-controlled tool arguments.
- `maxToolCalls` defaults to 4 and is bounded from 1 to 32.
- Built-in provider responses and normalized custom calls are checked for supported plain-data structures before execution. Accessors/getters, unsupported object types, and malformed call shapes are rejected.
- The bridge uses the exact `createZCalc()` instance supplied by the host; it does not instantiate a second engine.
- The host remains responsible for provider SDK calls, credentials, user authorization, conversation transcripts, quotas, and tool-result follow-up.

## 6. Host security and operational responsibilities

Before handing a payload to an adapter:

1. Verify webhook signatures/tokens and authenticate the sender in the host application.
2. Apply authorization and abuse/rate-limiting policies appropriate to the platform.
3. Derive a stable tenant/user/conversation identity from trusted platform metadata.
4. Do not accept `sessionId` or tenant identity from an LLM tool argument.
5. Keep network retries, queues, distributed idempotency, logs, and credentials outside Z-CALC.

The callback may be retried by the host. Make outbound sends idempotent where the provider supports it. Never log provider secrets or full private prompts without an explicit data-handling policy.

## 7. Troubleshooting

| Symptom | Check |
|---|---|
| `Cannot find module '../z-calc/layer7/...'` | Confirm that the repository folder is named `z-calc`, the relative path is correct from the host source file, and Node.js is 22+. |
| Old path import fails | Expected in stable 7.3.0. Replace `z-calc/adapters` with `z-calc/layer7/adapters` and `z-calc/integrations/llm` with `z-calc/layer7/integrations`. |
| Adapter returns `invalid_message` | Confirm the platform payload shape and required IDs/text; review the normalizer in that adapter. |
| WhatsApp batch is rejected | Check `maxBatchMessages`; oversized batches are rejected all-or-nothing. |
| Reply shows `delivery_failed` | The host callback threw/rejected. Inspect host-side network/provider errors and ensure retry behavior is idempotent. |
| LLM tool call is ignored | Check that the tool name equals the configured tool name and that provider response format matches the selected provider. |
| LLM tool call is rejected | Ensure args contain exactly `{ input: "..." }` and that `sessionId` is passed separately in trusted host context. |
| Session state is shared unexpectedly | Review `sessionScope` and tenant/user/conversation identities. The default is `user-conversation`. |

## 8. Validation scope

Automated tests cover adapters and integrations with local fixtures/mocks, payload validation, session grouping, duplicate events, bounded batches, delivery failure/replay, provider tool schemas/parsers, tool call limits, and public exports. These tests do not establish live connectivity to actual Telegram, Discord, WhatsApp Cloud API, OpenAI, Anthropic, or Gemini accounts or endpoints.

Relevant project checks:

```bash
npm test
npm run test:smoke
npm run test:package
npm run check:syntax
npm run quality:check
```
