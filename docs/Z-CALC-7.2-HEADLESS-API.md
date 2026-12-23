> **Release note:** this file is a historical implementation checkpoint. The documented work has since been consolidated into the Z-CALC 7.2.0 stable source/package. See [`Z-CALC-7.2.0-RELEASE.md`](history/Z-CALC-7.2.0-RELEASE.md) for current release scope.

# Z-CALC 7.2 — Headless Public API Notes

Status: implementation candidate built on the earlier verifier and engine work. Package version at this checkpoint was 7.1.0 (the stable package is now 7.2.0); no release, tag, publish, commit, or deploy is performed here.

## Headless Public API and Packaging

- `lib/index.js` exposes `createZCalc()` as the supported package API.
- `package.json#main` and the CommonJS export target `lib/index.js`; the ESM export targets `lib/index.mjs`; `bin.z-calc` targets `cli.js`.
- `index.js` remains a backward-compatible direct CLI launcher while imports expose the library.
- `cli.js` contains the existing terminal application.
- `index.d.ts` describes the public API.
- API results use a stable envelope with `result.kind`, JSON-safe `result.value`, `formatted`, `unit`, `verification`, `warnings`, `assumptions`, and version metadata.
- BigInt and Decimal values are serialized as strings instead of leaking engine-specific instances.
- No storage, dashboard, terminal, or AI runtime is initialized by `createZCalc()`.

## Session Isolation and Security

- Each session owns an independent Pipeline instance, including its `ans`, variables, user-function store, language, and angle mode.
- Session IDs are validated and must be namespaced by the host platform/tenant where relevant.
- `maxSessions` bounds in-memory session count; at capacity, new sessions are rejected instead of silently evicting active user state.
- `sessionTtlMs` expires idle sessions during the next API access; no background timer is started.
- Optional `rateLimit: { maxRequests, windowMs }` applies a fixed-window request limit per session in memory.
- Per-instance configuration is resolved and validated at construction, then applied with `AsyncLocalStorage` scopes during execution. It does not mutate the process-global config singleton.
- Numeric locale is also execution-scoped to prevent one host/session from changing another session's parsing behavior.
- Headless mode forces persistence off and does not instantiate the storage subsystem.
- Input is type-checked and byte-limited before parser execution. Existing core limits, including BigInt digit and recursion limits, remain active.
- The synchronous Pipeline cannot be forcibly interrupted by a JavaScript timeout. This API does not claim that `timeoutMs` cancels CPU-bound work. Hard preemption requires a worker thread or child process and is a separate optional adapter concern.

## API example

```js
const { createZCalc } = require('z-calc');

const calc = createZCalc({ language: 'auto', verification: true });
const result = calc.execute('what is 15% of 80', {
  sessionId: 'telegram:tenant-1:chat-42',
});

console.log(result.result.formatted); // "12"
console.log(result.verification.status);
```

`execute()` is synchronous because the current core pipeline is synchronous. It can still be used with `await` (await accepts non-Promise values), but this does not make execution non-blocking.

## Session isolation example

```js
const calc = createZCalc();
calc.execute('x = 10', { sessionId: 'chat:a' });
calc.execute('x = 3', { sessionId: 'chat:b' });

calc.execute('x + 1', { sessionId: 'chat:a' }); // 11
calc.execute('x + 1', { sessionId: 'chat:b' }); // 4
```

## Verification notes

The package version deliberately remains unchanged. The release guardian's signed baseline is not regenerated automatically; owners who use an external Guardian trust directory must explicitly validate the resulting source and refresh their local trusted baseline using the documented Guardian procedure. No guardian checks are disabled by this implementation.
