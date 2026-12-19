# Z-CALC 7.2.0 — Stable Release Summary

**Status:** stable source/package metadata and local release artifacts prepared.  
**Date:** 19 December 2026.  
**Runtime:** Node.js >=22.  
**License:** Apache-2.0.

## What ships

- Headless public API `createZCalc()` with CommonJS, ESM, TypeScript declarations, isolated sessions, and no persistence by default.
- Platform adapters for Telegram, Discord, WhatsApp Cloud API, and web applications.
- LLM function/tool bridge schemas for OpenAI, Anthropic, and Gemini.
- Custom LLM Adapter SDK (`createCustomLlmAdapter` / `createUniversalLlmAdapter`) for developer-owned REST, JSON-RPC, WebSocket, local inference, and custom protocol integrations.
- Bounded webhook deduplication, cached reply replay after delivery failure, Telegram forum-topic session scoping, and WhatsApp batch processing through `handleBatch()`.
- Hardened release metadata checks, NPM package consumer smoke tests, and multi-Node CI/release workflows.

## Bugs fixed during final release audit

1. Telegram channel posts without `from` were incorrectly ignored. They now use a stable channel/sender identity.
2. Telegram forum topics shared one conversation session. Topic IDs now form distinct logical session contexts while the actual chat ID remains the delivery destination.
3. WhatsApp webhook payloads containing multiple messages previously processed only the first. `handleBatch()` now normalizes and processes all supported messages up to a configurable bounded count (default 50; maximum 500).
4. `package.json`/lockfile declared MIT while the repository `LICENSE` and README declared Apache-2.0. Package SPDX metadata is now Apache-2.0 and release checks enforce consistency.

## Validation results

| Check | Result |
|---|---:|
| Full automated tests | 93/93 passed |
| JavaScript syntax | 235/235 passed |
| Dataset validation | 16,128 questions / 1,515 patterns valid |
| Quick benchmark sample | 1,485/1,485 passed |
| 7.2 correctness regression | 8/8 passed |
| Historical language regression | 27/27 passed |
| Bug Slasher regression | 23/23 passed |
| 7.1 stage 4–5 regression | 7/7 passed |
| Golden tests | 141/141 passed |
| Cross-check | 72/72 passed |
| Cumulative quality gate | 6/6 steps passed |
| Release metadata/package audit | Passed; 172 NPM package files |
| Consumer smoke | CommonJS, ESM, adapters, LLM bridge, CLI passed |
| TypeScript declarations | `tsc --strict` passed |
| Offline clean install | `npm ci --offline --ignore-scripts` passed |

### Performance observation

Measured locally on Node.js v22.16.0, linux/x64, 50 iterations after 10 warmups. Values are observations, not performance guarantees.

| Scenario | p50 | p95 |
|---|---:|---:|
| Canonical arithmetic | 0.420 ms | 0.832 ms |
| Physics kinetic energy | 1.417 ms | 3.044 ms |
| Projectile narrative | 1.596 ms | 3.254 ms |
| Electronics KCL | 1.639 ms | 2.469 ms |
| Matrix determinant | 0.363 ms | 0.647 ms |

**Full verifier audit:** `npm test` includes `verification-audit.test.js`, which runs `audit({ sample: 1 })` over the entire ordered corpus and passed. The audit covers 16,269 inputs from the datasets plus golden cases and asserts there are no `FAILED`, `INCOMPLETE`, `APPROXIMATE`, `UNEXPECTED-ERROR`, or `EXPECTED-ERROR-MISSED` outcomes. The golden corpus is stateful, so sampled execution that skips setup records is intentionally not treated as a valid full-audit substitute.

## Operational boundaries

- The adapter bridge does not verify provider webhook signatures. The host must authenticate requests before passing payloads to the bridge.
- Deduplication is per-process memory. Multi-instance deployments need a shared idempotency store.
- Host applications own API credentials, provider networking, rate limiting across instances, and operational monitoring.
- Hard preemption for synchronous solver calculations requires a worker thread or child process managed by the host.
- Provider webhooks and LLM calls are validated with local fixtures/mocks; no live provider account or public endpoint has been connected as part of this local release validation.

## Release artifact status

Package metadata is promoted to `7.2.0`, and NPM/source release artifacts are built locally. This does not claim NPM publication, GitHub tag creation, remote push, GitHub Release publication, or production deployment. The extracted input bundle does not contain Git metadata or registry credentials, so those remote release actions remain to be performed in the owner's repository/account.


## Additive 7.2.0 update — Custom LLM Adapter SDK

This local 7.2.0 update adds a protocol-neutral adapter for custom/private/local LLM providers. It was validated with 43/43 unit tests, 9/9 integration tests, TypeScript strict declarations, and a package consumer smoke test covering 173 packed files with CommonJS, ESM, adapter/LLM subpaths, and CLI. The full package consumer test was run successfully after separating the packaging/install/probe stages.

The custom provider tests use local fixtures and developer-owned callbacks; they do not claim live connectivity to any hosted REST API, JSON-RPC endpoint, WebSocket server, or local model runtime. Package version remains `7.2.0`; this is an additive update to the existing 7.2.0 source line, not a published patch release.
