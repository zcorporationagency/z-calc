> **Arsip historis:** handoff ini mencatat tahapan sebelum rilis source package 7.1.0. Instruksi lama mengenai `v7.1-dev`, metadata `7.0.1`, dan larangan promosi versi telah superseded; jangan gunakan sebagai status aktif.

# Z-CALC 7.1 — Staged Continuation Handoff

**Project:** Z-CALC 7.1 Full — Understanding and Experience Update  
**Snapshot:** 18 December 2026  
**Development branch:** `v7.1-dev`  
**Current HEAD:** `ac84b82` (`feat: release Z-CALC 7.1 Engineering Experience Update`)  
**Package metadata:** `7.0.1` (stable package identity; 7.1 remains unreleased)  
**Runtime:** Node.js `>=22`; checked on Node.js `v22.16.0`  
**Runtime dependencies:** none

This is the continuation handoff after completing the staged work described below. Read this file together with the original `Z-CALC_7_1_FULL_HANDOFF_2026-12-18_v2.md` supplied by the project owner. The original handoff remains the source of the product vision and detailed root-cause analysis; this document records what was implemented after it.

## 1. Product constraints that remain binding

- Keep the runtime 100% JavaScript. JSON is declarative data/configuration only; JavaScript performs NLP, matching, validation, reasoning, routing, and execution.
- Keep AI Brain as the last-resort language bridge. All calculated results must come from local Z-CALC solvers and the local verifier.
- Never guess missing/ambiguous values. Local clarification is preferred.
- Do not replace or discard existing worktree modifications.
- Do not commit, push, publish NPM, create release tags, or deploy without explicit owner approval.
- Do not change package metadata to `7.1.0` before all release criteria and owner approval are satisfied.
- `7.1 Full` means completion of the 7.1 update, not the end of Z-CALC's long-term vision or equivalence to a general LLM.

## 2. Stage status

| Stage | Scope | Status |
|---|---|---|
| 0 | Git/repo audit and baseline | Complete |
| 1 | Reproduce wrong-routing cases and add negative tests | Complete |
| 2 | Anti-wrong-routing F1–F7 | Complete; automated gates green |
| 3 | Active version/name audit (`7.0.0` vs `7.0.1`) | Complete; historical references retained |
| 4 | P0 NLP JSON data layer | Complete for the initial four supported topic families |
| 5 | Local clarification and semantic tool routing | Complete for the four registered NLP topic families |
| 6 | Language outcome/fallback observability | Complete; automatic gates green |
| 7 | Release-readiness audit and handoff | Automated audit complete; manual device checks remain |

### Stage 0 — Audit and baseline

- Preserved the archived local changes and kept work on `v7.1-dev`.
- Verified package metadata and lockfile stay synchronized at `7.0.1`.
- Original baseline before the continuation: `npm test` 83/83, dataset 16,101 questions / 1,490 patterns, quick benchmark 2,334/2,334, syntax 209/209.
- No reset, destructive checkout, or global replacement was performed.

### Stage 1 — Negative regression tests

Added:
- `test/integration/anti-misrouting.test.js`
- `bench/dataset/anti_misrouting_7_1.json`

The initial five-case set contains the three reported failures and two existing controls. The benchmark/audit judges were extended to accept a specific safe clarification in addition to a correct answer. The benchmark dataset was extended later in Stage 5 to eight cases.

### Stage 2 — Anti-wrong-routing (F1–F7)

- Added unit-aware quantity scanning and dimensions checks for geometry/statistics paths.
- Added bounded Indonesian natural-language physics/projectile cues and single-word `proyektil` recognition.
- Added quantity-first handling and a straight-line speed/time slot path; `mobil 60 km/jam selama 2.5 jam jaraknya brp` now returns `150 km`.
- Added a guard so long unrecognized natural-language sentences do not get evaluated as algebraic expressions using fake variables such as `mobil`.
- Router exposes candidate evidence and margins; ambiguous generic words are not sufficient by themselves to dispatch a module.
- Calculation verification and interpretation match are separate statuses. Pure arithmetic can correctly remain `Interpretation Match [UNCHECKED]`.
- The original projectile narrative cases now return `35.3240058036 m` with the solver's ideal projectile assumptions; the sphere/statistics controls still pass.

### Stage 3 — Version and identity audit

- Active documentation uses **Understanding and Experience Update**.
- Active stable package references use `7.0.1`.
- Historical release notes, baseline tag, old dataset names, and actual historical checkpoints mentioning `7.0.0` were retained intentionally. There was no global replace.
- Package metadata was not bumped to `7.1.0`.

### Stage 4 — NLP JSON data layer

Added:
- `language/data.js`
- `language/data/typing_variants.id.json`
- `language/data/synonyms.id.json`
- `language/data/intent_patterns.json`
- `language/data/domain_schemas.json`
- `docs/language-data.md`

The loader validates the JSON shape, allowed fields, aliases/references, and immutability. Token-aware normalizations such as `brp` → `berapa` do not use substring-wide replacement. The first data-backed topic families are projectile motion, kinetic energy, KCL, and KVL. The broader language system is not claimed to be fully JSON-driven; JavaScript remains the execution layer.

### Stage 5 — Local clarification and semantic routing

Added `reasoning/semantic_tool_registry.js` and its unit tests. Four canonical routes are registered to JavaScript handlers:
- `physics.projectileMotion`
- `physics.kineticEnergy`
- `electronics.kcl`
- `electronics.kvl`

The registry rejects duplicate/incomplete handlers and only executes a uniquely resolved route. Multiple supported intents trigger local clarification. Explicit quantities are validated against slot dimensions before solver dispatch. The eight-case anti-misrouting dataset passes 8/8.

**Boundary:** the new semantic registry currently covers these four declared NLP topic families. General ambiguity handling across all 22 legacy modules is not claimed.

### Stage 6 — Observability

- `dashboard/metrics.js` now adds a `language` section to schema-1 metrics: inputs, local resolutions, local clarifications, local unresolved inputs, AI fallback attempts, provider failures, reason counts, and fallback reason counts.
- Existing schema-1 metric files without this section are migrated additively in memory; existing AI token and traffic counts are preserved.
- `core/pipeline.js` records outcome/reason enums only. AI-internal solver calls are excluded from external-input counts to prevent double-counting.
- `ai/brain.js` records bounded fallback reasons and provider failures. `ai/logger.js` accepts only allowlisted fallback reason identifiers.
- CLI Overview and TUI System Monitoring expose the added metrics.
- Metrics do not store user input, question text, prompt, provider response, API key, or raw error text. Telemetry errors cannot interrupt calculation/provider behavior.
- Isolated-HOME CLI smoke test: one local resolved input and one `ambiguous_input` clarification were recorded; persisted metrics contained no input text.

### Stage 7 — Release-readiness audit

- Active branch: `v7.1-dev`; baseline tag: `baseline-v7.0.0-2026-12-18`.
- `package.json`, `package-lock.json`, and root lock metadata all report `7.0.1`.
- Node engine remains `>=22`; no runtime dependencies were added.
- NPM package audit in the release gate: 145 files / 1,240.3 KiB unpacked.
- Automated TUI tests and CLI integration pass. A physical Android/Termux device and a separate desktop terminal have **not** been manually exercised in this session.
- 7.1 remains unreleased; no `7.1.0` version bump, commit, push, release tag, NPM publication, or deployment was done.

## 3. Latest verification snapshot

Checked on Node.js `v22.16.0`, branch `v7.1-dev`, package metadata `7.0.1`:

| Gate | Latest result |
|---|---:|
| `npm test` | 87 passed / 0 failed |
| `npm run test:unit` | 38 passed / 0 failed |
| `npm run dataset:check` | Valid; 16,109 questions / 1,498 wording patterns |
| Anti-misrouting benchmark | 8/8 |
| `npm run bench:quick` | 2,342/2,342 |
| `npm run bench:cross` | 72/72 |
| `npm run check:syntax` | 215/215 JavaScript files |
| Stage 2–5 regression dataset | 7/7 |
| `npm run perf:audit` | Passed (observational; no hardware-independent latency thresholds) |
| `npm run release:check` | Passed for stable package `7.0.1` |
| `npm run dev:check` | ALL PASSED |
| `git diff --check` | Clean |

`dev:check` includes the complete test suite, syntax, dataset checks, quick benchmark, performance observation, and stable-package release safety check. `bench:cross` is run separately.

To repeat the gates:

```bash
npm test
npm run dataset:check
npm run bench:quick
npm run bench:cross
npm run check:syntax
npm run perf:audit
npm run release:check
npm run dev:check
```

## 4. Worktree and source control state

- Branch: `v7.1-dev`
- HEAD at the handoff snapshot: `ac84b82`
- Baseline tag: `baseline-v7.0.0-2026-12-18`
- Changes remain uncommitted. There are modifications to the archived worktree plus new Stage 1–6 files.
- The original archive is not overwritten. The continuation archive is a separate file.
- Preserve these changes; do not reset/rebase/checkout in a way that discards the worktree.

## 5. Required next steps before a release decision

1. Manually run the TUI on an Android/Termux device and at least one supported desktop terminal. Verify raw mode, key behavior, resize, narrow layouts, authentication, and terminal restoration.
2. Review the combined source diff and the expanded negative dataset with the project owner. In particular, assess whether reason categories and the new semantic adapter cover the intended local-first experience.
3. Continue P1 language coverage carefully: ambiguous domain terms, more natural variations, slot-based discount/percentage stories, `why` diagnostics, and fallback-reason coverage. Measure false positives as well as successful parses.
4. Re-run all gates on the final reviewed snapshot after any further changes.
5. Only after explicit owner approval, decide whether to prepare the `7.1.0` metadata/release workflow. Do not publish or deploy automatically.

## 6. Important scope boundaries

This continuation improves local language routing and safeguards but does not create a general-purpose natural-language model. It does not add SPICE/general network simulation, complete physics coverage, general solving for all ambiguities, or automatic self-training. Learning remains curated data plus measured evaluation; local solvers remain the source of calculation results.
