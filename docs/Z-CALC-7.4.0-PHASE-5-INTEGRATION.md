# Z-CALC 7.4.0 — Phase 5 Integration Architecture

Status: implementation checkpoint for Phase 5. This document describes the embedded/local-first integration contract. It does not declare package version 7.4.0 released.

## Architectural boundary

The adopter owns the application, platform SDK, webhook/event handler, authentication, credentials, network calls, LLM client, delivery callback, and any external persistence service. Z-CALC is loaded into the same Node.js process as a local library:

```text
Platform SDK / Event Handler
        -> Adapter
        -> Bridge
        -> calc.execute()
        -> Adopter Callback
```

The adopter creates one engine instance and passes that same instance to adapters and LLM integrations. Adapters and integrations must not construct another calculator or invoke a remote Z-CALC service.

```js
const { createZCalc } = require('z-calc');
const { createAdapterBridge, createTelegramAdapter } = require('z-calc/layer7/adapters');
const { createLlmToolBridge } = require('z-calc/layer7/integrations');

const calc = createZCalc({
  language: 'auto',
  verification: true,
  maxSessions: 1000,
  config: { precision: { tolerance: 1e-10 } },
});

const telegram = createTelegramAdapter({
  tenantId: 'main-bot',
  sendMessage: (chatId, text, options) => bot.sendMessage(chatId, text, options),
});
const bridge = createAdapterBridge({ calc, adapters: [telegram] });
const llmTools = createLlmToolBridge({ calc });

// Call only after host authentication and webhook-signature validation.
await bridge.handle('telegram', verifiedUpdate);
```

CommonJS and ESM package entry points and the Layer 07 subpaths are supported. Importing the package does not start a server, create a storage directory, or open a network connection. `createZCalc({ config })` accepts data-only configuration overrides and scopes them to that instance; it does not accept a provider SDK, HTTP client, credential, or executable callback inside `config`.

## Process-local defaults

Without an injected store:

- Calculator sessions, `ans`, variables, user-defined functions, language, angle mode, and request limits are kept in memory by the `createZCalc()` instance.
- Adapter event deduplication and failed-delivery replay use a bounded cache local to one `createAdapterBridge()` instance.
- No file, database, network service, Redis, Docker, or separate server is required by the library.
- State is lost when the owning process/instance is closed or restarted.

For multi-process deployments, the host must provide its own routing/session-affinity strategy for calculator state. The optional adapter idempotency store described below persists the event/delivery ledger; it does **not** serialize calculator pipelines, variables, functions, or `ans` across processes.

## Optional adopter-owned idempotency store

`createAdapterBridge({ idempotencyStore })` accepts an adopter-owned object implementing this contract:

```ts
interface AdapterIdempotencyStore {
  claim(key, record, ttlMs): boolean | Promise<boolean>;
  get(key): record | null | Promise<record | null>;
  set(key, record, ttlMs): void | Promise<void>;
  claimPending(key, ttlMs): boolean | Promise<boolean>;
}
```

The operations have strict semantics:

1. `claim` must atomically create a new record only if the key is absent or expired. It must return `true` to exactly one concurrent worker and `false` to all others.
2. `get` returns the stored record or `null`.
3. `set` replaces the record and applies the supplied TTL.
4. `claimPending` must atomically transition a `pending_delivery` record to `delivering`, refresh its TTL/lease, and return `true` to only one worker. Other workers must receive `false`.

The key is a SHA-256 digest scoped to platform, session, and provider message ID. The record contains the normalized message, reply, status, expiration, and delivery metadata. The engine result object is deliberately not persisted; after process restart a replay can re-send the stored reply, but the returned `result` may be `null`.

A process-local reference implementation is exported for tests and adopters that want a store shared by bridge instances in one process:

```js
const {
  createAdapterBridge,
  createMemoryIdempotencyStore,
} = require('z-calc/layer7/adapters');

const idempotencyStore = createMemoryIdempotencyStore({ maxEntries: 5000 });
const bridgeA = createAdapterBridge({ calc, adapters: [telegram], idempotencyStore });
```

This memory implementation is not shared across processes. For multi-process use, the adopter implements the same four methods on its chosen store (database, cache, or another system). Z-CALC does not bundle or require any such system. Atomicity is required; a plain read-then-write implementation does not provide cross-process deduplication.

### Delivery semantics and limits

The bridge provides bounded idempotency and replay, not universal exactly-once delivery. A crash after the initial claim but before the reply record is saved leaves an in-progress lease until TTL expiry; the same event may be calculated again after that expiry. A process can fail after a provider accepted a reply but before the `delivered` record is saved. Provider callbacks should therefore use the supplied message ID/idempotency key where the provider supports it. The bridge exposes `metadata.idempotencyKey` to custom adapter `send` callbacks. If the store is unavailable before execution, the bridge fails closed and does not run the calculation.

Records with no provider `messageId` cannot be deduplicated. TTL expiry and configured capacity limits also bound how long duplicate protection is retained.

## Adapter and integration responsibilities

- Adapters normalize provider messages into a small, validated envelope. They do not authenticate webhooks or retain raw payloads.
- The bridge derives session IDs from trusted tenant/user/conversation data, enforces message and batch limits, routes commands, calls `calc.execute()`, and optionally awaits the adopter callback.
- LLM integrations expose provider tool schemas and normalize provider responses. The host owns all provider requests, credentials, conversation state, and the next model turn.
- Model-controlled tool arguments contain only a calculation input. The host supplies the trusted session ID separately.
- Callbacks and store methods are awaited. Errors are reduced to safe status codes; provider secrets and internal exception details are not echoed to users.

## Explicit non-requirements

Phase 5 does not add or require REST API, a separate service, hosting, Redis, remote database, Docker, cloud functions, custom domain, or dedicated port. Those may be chosen by an adopter, but they remain outside the Z-CALC runtime and are not installed by this package.

## Validation

Automated local tests cover CommonJS/ESM loading, public package subpaths, instance-scoped config, session isolation, adapter normalization, message bounds, batch rejection, deduplication, cross-bridge shared-store claims, failed-delivery replay, and LLM tool-call validation. These tests use local stores and mocks; they do not establish live provider connectivity or validate a particular adopter's distributed store implementation.
