# Z-CALC 7.3.0 — Phase 3 & 4 Implementation Report

> **Catatan historis:** snapshot ini dibuat sebelum metadata paket dinaikkan ke 7.3.0. Angka versi 7.2.0 di laporan adalah kondisi saat Fase 3–4 dikerjakan, bukan versi paket saat ini. Status final ada di [`Z-CALC-7.3.0-RELEASE.md`](Z-CALC-7.3.0-RELEASE.md).

Status: **Phase 3 and Phase 4 implementation completed in the development working tree.** Package metadata remains `7.2.0`; this is not a 7.3.0 release declaration.

## Phase 3 — Layer 07 stabilization

### Adapter bridge

- `handleBatch()` now checks the number of records returned by `normalizeMany()` before running the bridge's per-record validation pass.
- A custom adapter that returns more than `maxBatchMessages` is rejected as one batch with `reason: 'batch_too_large'`.
- The oversized-batch path does not inspect message properties, call the calculation engine, or partially process the records.
- Built-in WhatsApp multi-message webhooks use the same all-or-nothing batch limit.

### LLM tool bridge

- Built-in OpenAI, Anthropic, and Gemini provider responses are checked as bounded plain JSON data before parsing. Accessors/getters, class instances, circular references, unsupported values, and structures exceeding the validator's node/depth limits are rejected.
- Direct normalized tool calls accept only data fields `id`, `name`, and `args`; accessors and unexpected keys are rejected.
- The calculation argument remains exactly one non-empty string property: `args.input`.
- `executeResponse()` validates every selected Z-CALC tool call's structure and input shape before the first call reaches `calc.execute()`. A structurally invalid selected call therefore causes no earlier call in that selected batch to execute.
- `sessionId` continues to be taken only from the trusted host context.

### Regression coverage

Added `test/unit/layer7-stabilization.test.js` covering:

- Oversized custom adapter batches are rejected before hostile message accessors are inspected.
- Oversized WhatsApp webhook batches do not execute any calculation.
- Built-in provider response accessors are rejected without invoking their getter.
- A malformed later LLM tool call prevents execution of an earlier selected call.
- Valid tool execution uses the host-provided session ID.
- Direct normalized tool calls reject accessors and unexpected properties.

No live provider credentials, platform accounts, webhook endpoints, or network transports were used. Tests use local fixtures/mocks; the host application still owns network delivery, webhook verification, credentials, distributed deduplication, and LLM conversation follow-up.

## Phase 4 — bilingual language dataset expansion

### Data changes

| Dataset | Previous version | Current version | Additions |
|---|---:|---:|---:|
| `typing_variants.id.json` | 1.1.0 | 1.2.0 | 8 reviewed Indonesian spelling corrections |
| `typing_variants.en.json` | 1.1.0 | 1.2.0 | 8 reviewed English spelling corrections |
| `synonyms.id.json` | 1.1.0 | 1.2.0 | 4 aliases per existing topic (16 total) |
| `synonyms.en.json` | 1.1.0 | 1.2.0 | 4 aliases per existing topic (16 total) |
| `intent_patterns.json` | 1.1.0 | 1.1.0 | Unchanged |
| `domain_schemas.json` | 1.1.0 | 1.1.0 | Unchanged |

Typing corrections are limited to spelling errors in existing domain vocabulary. They do not map digits, operators, variables, units, negation, or exception words.

Aliases are limited to the four existing topics that already have schema and JavaScript handlers:

- `projectileMotion`
- `kineticEnergy`
- `kcl`
- `kvl`

The resulting synonym totals are 38 Indonesian phrases and 35 English phrases. The current typing-variant totals are 50 Indonesian tokens and 13 English tokens. No new topic, solver handler, required/optional slot, or dimension is introduced. This change does not claim NLP coverage for all 22 solver modules.

### Regression coverage

`test/unit/language-data.test.js` now checks:

- Data versions for the four updated JSON files.
- Representative Indonesian and English typo normalization.
- Every synonym resolves to exactly one expected topic in `reasoning/intent.js`.
- Numeric/operator text and negative/exception tokens remain unchanged by typing normalization.
- Existing schema and data-validation checks remain active.

## Validation results

Environment: Node.js `v22.16.0`, npm `10.9.2`.

| Check | Result |
|---|---:|
| `npm test` | **95/95 passed** |
| `npm run check:syntax` | **237/237 passed** |
| `npm run dataset:check` | **Valid**, 16,128 benchmark questions / 1,515 patterns |
| `npm run bench:quick` | **2,357/2,357 passed (100%)** |
| `npm run test:package` | **Passed**, 177 packed files; CommonJS, ESM, Layer 07 imports, and CLI consumer checks |
| TypeScript strict consumer compile | **Passed** (`NodeNext`, `ES2022`, `--strict`) |
| `npm run quality:check` | **All 6/6 groups passed** |
| `git diff --check` | **Clean** |

The quality gate's own benchmark sample also passed 1,485/1,485 cases. Performance observations are machine-specific and are not treated as a cross-machine guarantee.

## Remaining boundaries

- `package.json` and `package-lock.json` are intentionally still version `7.2.0`; version bump and final release checks belong to the release phase.
- Fase 3 fixture tests do not establish successful live delivery to external services.
- Phase 4 expands only the four existing semantic topics, not the natural-language intent inventory for every solver.
- Solver evolution, full README redesign/assets, and the final 7.3.0 release gate remain future phases.
