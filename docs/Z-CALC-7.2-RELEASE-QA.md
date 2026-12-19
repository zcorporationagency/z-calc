> **Release note:** this file is a historical implementation checkpoint. The documented work has since been consolidated into the Z-CALC 7.2.0 stable source/package. See [`Z-CALC-7.2.0-RELEASE.md`](Z-CALC-7.2.0-RELEASE.md) for current release scope.

# Z-CALC 7.2 — Final QA and Release Candidate

Status: **local QA candidate validated**. Package metadata at this checkpoint was `7.1.0`; the stable package is now `7.2.0`. This document does not announce a new stable release, publish an NPM package, create a Git tag, push a branch, or deploy a service.

## 1. Scope closed by this QA

- End-to-end adapter-to-calculator execution with injected/mock platform transport.
- Webhook retry deduplication using platform + hashed session + message ID.
- Bounded in-memory deduplication cache: default 5-minute TTL and 5,000 entries.
- A failed outbound delivery retains its already-computed reply. A retry replays that reply instead of executing a stateful calculation a second time.
- Concurrent copies of an event are suppressed while the original is processing/delivering.
- LLM tool arguments are inspected through property descriptors; accessors are rejected without invoking getters.
- Adapter error replies do not expose internal exception messages, paths, or credential-like details.
- NPM tarball consumer smoke test installs the packed package in a clean temporary consumer and tests CommonJS, ESM, adapter exports, LLM bridge exports, and the CLI binary.
- CI checkout no longer persists the GitHub token into the local Git configuration.

## 2. Webhook retry semantics

`createAdapterBridge()` supports:

```js
const bridge = createAdapterBridge({
  calc,
  adapters: [webAdapter],
  deduplicate: true,       // default
  dedupTtlMs: 300_000,     // default: 5 minutes; range 1 second–24 hours
  maxDedupEntries: 5_000,  // default; range 1–100,000
});
```

When a platform event carries a message ID, a repeated event returns one of these statuses:

- `duplicate_inflight`: the original event is still processing or its send callback is pending.
- `duplicate`: the event has already been delivered/processed.
- `replayed`: calculation was completed earlier but delivery failed; the cached reply was sent again.

The cache is **per process and in memory**. It is deliberately bounded and lazily pruned. In-flight and retry-pending entries are not evicted before TTL; if all slots are protected, new events are rejected with `reason: 'dedup_cache_full'` until capacity is available or a pending TTL expires. Successfully delivered records can be evicted before TTL when capacity is reached. In multi-instance deployments, route a conversation consistently to one instance or implement shared idempotency in a gateway/Redis/database. Events without a message ID cannot be deduplicated.

A send callback can have ambiguous outcomes: a remote platform may accept a message while the client connection fails before confirmation. A replay can therefore cause duplicate outbound delivery in that edge case. Use the platform's provider-side idempotency mechanism, where available, and make host delivery callbacks safe for retries.

## 3. Security boundary and operational responsibility

The adapter package parses provider payloads but does not verify webhook signatures, authenticate requests, register HTTP endpoints, or manage provider tokens. The host must verify each platform signature against the original raw request bytes **before** calling `bridge.handle()`. Apply ingress rate limits, request body limits, tenant authorization, and secret rotation at the host boundary.

The LLM bridge does not call provider APIs. The host remains responsible for credentials, provider requests, transcript continuity, token/quota budgets, and returning tool results to the model. Tool-controlled input is restricted to a non-empty string field; the session ID is injected by the host. The synchronous calculator cannot be force-stopped by a JavaScript timer; hard CPU deadlines require worker threads or child processes.

## 4. Verification record

Verified locally on Node.js `v22.16.0` / Linux x64:

- Full automated suite: **92 passed, 0 failed**.
- JavaScript syntax: **234/234 files passed**.
- Dataset: **16,128 records / 1,515 patterns**, schema validation passed.
- Quick benchmark sample: **1,485/1,485 passed**; full quick benchmark: **2,357/2,357 passed**.
- Golden suite: **141/141 passed**; stable benchmark: **21/21 passed**; cross-check: **72/72 passed**.
- Full audit: **16,269 inputs** — 16,145 `VERIFIED`, 70 `EXPECTED-ERROR`, 45 `CALCULATION_OK`, 6 `NOT_APPLICABLE`, 3 `PARTIAL`; no failed or unexpected-error status.
- Package smoke: **171 files**, CommonJS, ESM, adapter and LLM subpaths, and CLI all passed.
- TypeScript declaration consumer: strict `tsc` check passed.
- Cumulative `quality:check`: **6/6 steps passed**.

The final candidate is expected to pass these project checks on the documented runtime:

- `npm test`
- `npm run check:syntax`
- `npm run dataset:check`
- `npm run test:golden`
- `npm run bench:release`
- `npm run bench:cross`
- `npm run release:check`
- `npm run test:package`
- `npm run quality:check` (release/static/performance subset)
- `npm test` (full 92-test suite)
- `npm run test:package` (clean tarball installation and consumer probes)
- `tsc --strict --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck test/types/public-api.test.ts` (when TypeScript compiler is installed in the QA environment)

The package smoke script packs the current repository, installs that local tarball into a temporary consumer without running package lifecycle scripts, validates public subpath exports under CommonJS and ESM, executes a real sample calculation, and invokes `z-calc --version`. The temporary consumer is removed afterward. The full unit/integration suite and consumer smoke are separate commands so CI logs make each failure source explicit.

Live Telegram, Discord, and WhatsApp webhook endpoints were not called during local QA. Those checks require real application credentials, verified public HTTPS endpoints, provider-side configuration, and an authorized test account. The automated integration suite uses representative payload fixtures and mocked outbound callbacks instead.

## 5. Release decision checklist

Before creating a stable 7.2 tag or publishing:

1. Review the final source diff and approve the intended version number.
2. Run the full CI matrix on Node.js 22.x, 24.x, and 26.x.
3. Run platform sandbox tests with test credentials; verify webhook signatures, retry headers, provider rate limits, and outbound delivery semantics.
4. Validate the host's multi-instance idempotency strategy and worker/process execution timeout policy.
5. Obtain explicit release approval, then update version metadata, lockfile, release notes, and tag in a separate release operation.

Until those steps are authorized and completed, this is a **locally validated release candidate**, not a published 7.2.0 release.
