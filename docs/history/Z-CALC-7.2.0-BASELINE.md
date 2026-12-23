# Z-CALC 7.2.0 — Baseline Audit (Fase 1)

Status: **baseline captured** before Layer 07 migration. This report describes the uploaded `z-calc.zip` working tree, not a published release verification.

## Environment and source identity

- Source package: `z-calc.zip` (3,196,878 bytes).
- Repository commit in archive: `ba820a7` (`Add files via upload`).
- Package name/version at baseline: `z-calc@7.2.0`.
- Runtime used: Node.js `v22.16.0`; npm `10.9.2`.
- Runtime dependencies: none.
- License: `Apache-2.0`.
- Baseline Git working tree: clean before changes.

## Baseline test results

| Check | Result | Notes |
|---|---:|---|
| `npm ci --ignore-scripts` | PASS | No dependency install errors; 0 reported vulnerabilities. |
| `npm test` | PASS | 93 passed, 0 failed. |
| `npm run test:smoke` | PASS | 77/77 smoke checks. |
| `npm run check:syntax` | PASS | 235/235 JavaScript files. |
| `npm run dataset:check` | PASS | Schema, IDs, and questions valid; 16,128 questions and 1,515 patterns. |
| `npm run test:package` | PASS | 173 files; CommonJS, ESM, adapters, LLM bridge, and CLI consumer probes. |
| `npm run audit` | PASS | 16,269 inputs: 16,145 VERIFIED; 70 EXPECTED-ERROR; 45 CALCULATION_OK; 6 NOT_APPLICABLE; 3 PARTIAL. |
| `npm run quality:check` | PASS | All six release-quality groups passed. |
| `npm run release:check` | NOT CONFIRMED | The command exceeded the execution time limit in the combined baseline run. It is not counted as a pass. |

### Quick benchmark and performance observations

`quality:check` reported a 1,485/1,485 quick-benchmark sample pass (100% for the tested patterns). The performance audit was observational, not a universal performance guarantee:

| Scenario | p50 | p95 |
|---|---:|---:|
| Canonical arithmetic | 0.735 ms | 9.825 ms |
| Physics kinetic energy | 2.190 ms | 84.456 ms |
| Physics projectile narrative | 2.004 ms | 22.530 ms |
| Electronics KCL | 1.733 ms | 34.167 ms |
| Matrix determinant | 0.432 ms | 0.734 ms |

Observed RSS delta was 17,760,256 bytes and heap-used delta was 10,085,904 bytes for that run. These values depend on machine, runtime, and process state.

## Inventory at baseline

- 22 solver source files in `modules/`.
- Six declarative JSON language datasets in `language/data/`.
- Platform adapter sources in root `adapters/`.
- LLM tool bridge in root `integrations/`.
- Public baseline subpaths: `z-calc/adapters` and `z-calc/integrations/llm`.
- `ai/` is a separate internal orchestration subsystem and is not part of the external platform/LLM connectivity layer.

## Phase 1 conclusion

The 7.2.0 baseline is sufficiently testable to proceed with a controlled Layer 07 refactor. The main correctness, syntax, dataset, package-consumer, and quality gates passed. `release:check` remains unverified and must be rerun as a standalone gate during the later release-quality phase.
