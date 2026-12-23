# Z-CALC 7.3.0 — Layer 07 Architecture and Migration

Status: **implemented in the current development working tree; not yet a release declaration**.

## Purpose

Layer 07 is Z-CALC's connectivity layer. It connects one existing `createZCalc()` engine instance to external communication platforms or LLM tool/function-calling environments. It is not a new solver, an internal AI brain, a standalone bot server, or an automatic network service.

The two subsystems remain separate by responsibility:

- `layer7/adapters/` handles incoming platform events, message normalization, sessions, commands, batch handling, deduplication, and optional reply callbacks.
- `layer7/integrations/` exposes deterministic calculation tools to external LLM providers and custom model transports.

`ai/` remains outside `layer7/`: it is the internal AI orchestration subsystem, not the external LLM connectivity API.

## Directory layout

```text
z-calc/
├── layer7/
│   ├── adapters/
│   │   ├── bridge.js
│   │   ├── common.js
│   │   ├── telegram.js
│   │   ├── discord.js
│   │   ├── whatsapp.js
│   │   ├── web.js
│   │   ├── index.js
│   │   ├── index.mjs
│   │   └── index.d.ts
│   └── integrations/
│       ├── llm.js
│       ├── llm.d.ts
│       ├── index.js
│       ├── index.mjs
│       └── index.d.ts
├── ai/
├── core/
├── lib/
├── modules/
└── ...
```

## Public package imports

CommonJS:

```js
const { createZCalc } = require('z-calc');
const {
  createAdapterBridge,
  createTelegramAdapter,
} = require('z-calc/layer7/adapters');
const {
  createLlmToolBridge,
  createCustomLlmAdapter,
} = require('z-calc/layer7/integrations');
```

ESM:

```js
import { createZCalc } from 'z-calc';
import { createAdapterBridge, createTelegramAdapter } from 'z-calc/layer7/adapters';
import { createLlmToolBridge, createCustomLlmAdapter } from 'z-calc/layer7/integrations';
```

The two public Layer 07 package exports point to dedicated CommonJS, ESM, and TypeScript entry points. The integration type entry point re-exports the definitions from `llm.d.ts`.

## API contracts retained and strengthened

### Adapters

The existing API surface is retained under the new Layer 07 path:

- `createAdapterBridge()`
- `createTelegramAdapter()`
- `createDiscordAdapter()`
- `createWhatsAppAdapter()`
- `createWebAdapter()`
- `buildSessionId()`, `parseCommand()`, and `HELP_TEXT`
- `handle()` and `handleBatch()` on the bridge

Built-in normalization continues to use the shared `AdapterMessage` shape. The bridge now validates adapter output again at its boundary: normalized messages must be plain data objects, use only the documented message fields, and contain no accessor properties. This applies to custom host-supplied adapters as well as the built-in adapters. Invalid adapter output returns `invalid_message` rather than reaching session hashing or calculation execution.

### Integrations

The existing API surface is retained under the new Layer 07 path:

- `createLlmToolBridge()`
- `createCustomLlmAdapter()` and alias `createUniversalLlmAdapter()`
- `extractToolCalls()` and `normalizeCall()`
- Built-in provider formats: OpenAI, Anthropic, and Gemini
- Custom protocol labels: `rest`, `json-rpc`, `websocket`, `local`, and `custom`

Provider identifiers are validated in the public `normalizeCall()` helper instead of accidentally falling through to the Gemini parser for an unknown provider. Provider tool schemas are generated as fresh objects so mutation of one returned schema does not alter subsequent schema output. Host context validation rejects symbol or unexpected context fields as well as accessor properties.

The model-controlled calculation argument remains only `input`. `sessionId` must be supplied separately by trusted host code. The bridge reuses the exact `createZCalc()` instance passed by the host and does not instantiate another calculation engine.

## Phase 3 stabilization

The development line adds the following validation guarantees:

- `handleBatch()` checks the number of normalized records before validating each record or executing a calculation. An oversized batch is rejected as a whole with `batch_too_large`; no earlier item in that batch is executed.
- Built-in OpenAI, Anthropic, and Gemini response objects are checked as bounded plain JSON data before their fields are read. Accessors/getters, class instances, circular structures, unsupported values, and excessive nesting are rejected.
- Direct normalized tool calls accept only data fields `id`, `name`, and `args`. A calculation call still accepts exactly one non-empty string field, `args.input`.
- `executeResponse()` preflights all selected calls for the Z-CALC tool before invoking the engine. If one selected call is malformed, none of the selected calls are executed.
- The host-provided `sessionId` remains the only source of calculation session identity; model payload fields cannot override it.

These checks use fixtures and unit tests. They do not verify live Telegram, Discord, WhatsApp, OpenAI, Anthropic, or Gemini accounts or network delivery.

## Removal of the old paths

The old root directories `adapters/` and `integrations/` are removed. The old package subpaths `z-calc/adapters` and `z-calc/integrations/llm` are not exported and are not served through compatibility wrappers. This is an intentional path-breaking decision for the 7.3.0 development line, confirmed by the project owner because there are no current consumers of the old paths.

Use only:

- `z-calc/layer7/adapters`
- `z-calc/layer7/integrations`

The package allowlist, internal tests, README/catalog examples, and package-consumer probes must all follow the new paths. Package smoke tests explicitly verify that the old package paths are rejected and that the old root folders are absent from the packed tarball.

## Host responsibilities and boundaries

Z-CALC supplies transport-neutral adapters and tool bridges. The host application remains responsible for:

- HTTP server, webhook routes, socket and provider SDK lifecycle.
- Webhook signature verification and authentication/authorization.
- Platform and provider credentials.
- Sending messages through injected callbacks.
- Network retries, distributed queues, shared idempotency/deduplication, and multi-instance state coordination.
- LLM transcript handling, provider-specific tool-result follow-up, quotas, and model selection.

`rest`, `json-rpc`, `websocket`, `local`, and `custom` are contract labels for the custom LLM adapter. They do not create a transport or launch an inference runtime.

## Validation status

The original 7.2.0 baseline is recorded in [`Z-CALC-7.2.0-BASELINE.md`](history/Z-CALC-7.2.0-BASELINE.md). After this migration, the following focused checks must pass:

- Full test suite.
- JavaScript syntax check.
- CJS and ESM package consumer tests through both new public paths.
- TypeScript declaration path review and compile check where a TypeScript compiler is available.
- Explicit checks that old package subpaths fail and old root directories are not included in the package.

No claim of live Telegram, Discord, WhatsApp, OpenAI, Anthropic, or Gemini connectivity is made; network transport remains host-owned.
