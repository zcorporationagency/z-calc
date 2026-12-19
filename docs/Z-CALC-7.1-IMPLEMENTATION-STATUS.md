> **Arsip historis:** dokumen ini merekam keadaan worktree sebelum promosi metadata 7.1.0. Angka validasi dan kebijakan branch/package di dalam checkpoint lama bukan status saat ini; lihat `CHANGELOG.md` dan `docs/Z-CALC-7.1-SCIENCE-NLP.md` untuk keadaan source package 7.1.0.

# Z-CALC 7.1 — Implementation Status

**Track:** Understanding and Experience Update
**Status date:** 18 December 2026
**Development branch:** `v7.1-dev` (local)
**Protected baseline:** `baseline-v7.0.0-2026-12-18` (local tag)
**Baseline commit:** `ae32b7cd472f709790b667461fb556e845f18a4a`
**Source snapshot before this continuation:** `ac84b82f79e99e56ade478ea341ae59453fceff7`

> The uploaded archive contained the `main`/`origin/main` refs but not the earlier local development branch or baseline tag. The local `v7.1-dev` branch was recreated from the archived `main` snapshot. The baseline tag was recreated at the historical `7.0.0` release commit after checking its package metadata. These refs are local only.

> This document records engineering work in progress. It does not mean that Z-CALC 7.1 has been released. The final patch metadata target for the current source snapshot is `7.0.1`; the 7.1 development track remains separate.

## Earlier cumulative status — Stage 0–5

Stages 0–5 describe the earlier development sequence; their validation figures and all `7.0.0` package statements in those historical checkpoints must not be read as current metadata. The current stable patch metadata is `7.0.1`; the 7.1 development track remains unreleased. The anti-wrong-routing continuation and its latest validation are recorded below.

## Continuation checkpoint — anti-wrong-routing and version consistency

**Checkpoint:** 18 December 2026 · **Branch:** `v7.1-dev` · **Package metadata:** `7.0.1`

- Added negative regression cases for two projectile misroutes and one unhandled straight-line story, with two existing geometry/statistics controls.
- Added unit-aware quantity scanning, geometry/statistics dimensional guards, bounded Indonesian projectile cues, speed/time slot extraction for straight-line distance, and a guard against treating unrecognized natural-language sentences as algebraic expressions.
- Added separate interpretation-match metadata so arithmetic verification does not imply that the input intent was independently confirmed.
- Router output now exposes keyword/pattern/unit evidence and candidate margin; ambiguity safeguards are restricted to known generic natural-language terms to preserve established expression and solver routes.
- The dedicated anti-misrouting dataset passes **5/5**; the original three failing inputs now return projectile results or `150 km`, and the two controls remain correct.
- Latest `npm run dev:check`: **ALL PASSED** on Node.js `v22.16.0`; complete suite **84/84**, syntax **210/210**, dataset **16,106** questions / **1,495** wording patterns, quick benchmark **2,339/2,339**, cross benchmark **72/72**, dedicated Stage 2–5 dataset **7/7**, performance observation passed, and stable package `7.0.1` release safety gate passed.
- `npm run release:check` validates stable package metadata only; this checkpoint does not declare a 7.1 release. Android/Termux and desktop TUI manual checks remain outstanding. No commit, push, publication, release tag, or deployment was performed.

### Continuation Stage 4 — NLP JSON data layer (18 December 2026)

- Added `language/data.js`, a dependency-free loader that validates and freezes the NLP data files and their cross-references.
- Added `typing_variants.id.json`, `synonyms.id.json`, `intent_patterns.json`, and `domain_schemas.json` as a small P0 seed for Indonesian normalization and four bilingual topic families: projectile motion, kinetic energy, KCL, and KVL.
- Connected token-aware typing normalization to `core/bahasa.js`; connected synonym/phrase matching to `reasoning/intent.js`; connected schema-defined required slots and local clarification prompts to `reasoning/nlp.js`.
- Added malformed-data, duplicate, unknown-field, unsupported-dimension, immutability, and token-boundary tests in `test/unit/language-data.test.js`; expanded natural-language topic regressions.
- Added `docs/language-data.md` with schema and contributor guidance. Broader natural-language rules remain in JavaScript and are not claimed to be fully migrated.
- CLI smoke checks: `brp 2+2` returns `4`; a kinetic-energy synonym input resolves to `9 J`; the straight-line word problem still returns `150 km`. Pure expression input retains `Interpretation Match [UNCHECKED]`, which avoids claiming a structured NLP intent was confirmed.
- Latest validation after this stage: `npm test` **85/85**, unit tests **36/36**, dataset valid (**16,106 questions / 1,495 wording patterns**), `bench:quick` **2,339/2,339**, `bench:cross` **72/72**, and syntax **212/212**. The full `dev:check` still needs to be rerun after all phase-4 changes.

### Continuation Stage 5 — Local clarification and semantic tool routing (18 December 2026)

- Added `reasoning/semantic_tool_registry.js` to bind canonical topics to explicit JavaScript handlers and JSON route metadata. The registry rejects duplicate handlers, verifies complete intent-to-handler coverage, exposes tool/slot metadata, and refuses execution unless exactly one route was resolved.
- Extended `intent_patterns.json` with stable `domain.topic` tool IDs, user-facing labels, and short descriptions; strengthened loader validation for those fields.
- Added `intent.matchTopics()` so the system can enumerate all supported topic matches. `intent.detect()` now reports `ambiguous` when more than one of the four registered topic families appears; the NLP pipeline asks which calculation to handle first instead of selecting the first match.
- Applied schema slot dimensions to explicitly unit-bearing values before solver dispatch. Recognized mismatches (for example speed expressed in degrees or kilograms) produce a local clarification/error; unknown units remain rejected. Unitless legacy inputs are preserved where the existing solver accepts them.
- Expanded `bench/dataset/anti_misrouting_7_1.json` with competing-intent and wrong-dimension negatives. The dedicated set now passes **8/8**.
- Added `test/unit/semantic-tool-registry.test.js` plus natural-language regressions for multi-intent clarification and wrong-dimension rejection.
- Broader ambiguity handling across all 22 legacy modules is not claimed; the new registry currently covers the four declared NLP topic families only.

### Continuation Stage 6 — Local-language observability (18 December 2026)

- Extended schema-1 dashboard metrics additively with language outcome counters: inputs, local resolutions, local clarifications, unresolved inputs, AI fallback attempts, and provider failures. Existing schema-1 metrics files without a `language` section remain readable and preserve AI token/traffic counters.
- Instrumented the local pipeline to record only outcome/reason enums. AI-internal `calculator.solve` calls are excluded from external-input counts so one translated request is not counted twice.
- AI fallback records a bounded `fallbackReason`; provider failures are counted separately. The AI experience log accepts only the allowlisted reason identifiers.
- Added summary rows to CLI dashboard Overview and TUI System Monitoring. Reason counts distinguish local outcomes from fallback triggers.
- Metrics deliberately exclude raw input, question text, prompt, provider response, API key, and raw error text. Telemetry errors are caught and cannot interrupt the calculation or replace the original provider error.
- Added unit tests for schema-1 migration, disabled metrics, category allowlisting, no-content persistence, pipeline outcome classification, AI fallback metadata, provider failure events, and TUI display.
- CLI smoke validation with an isolated HOME recorded one local success and one local clarification with the `ambiguous_input` reason, and confirmed that metrics storage contains no input text.
- Latest cumulative validation after Stage 6: full suite **87/87**, unit tests **38/38**, dataset **16,109 questions / 1,498 wording patterns**, anti-misrouting **8/8**, quick benchmark **2,342/2,342**, cross benchmark **72/72**, syntax **215/215**, Stage 2–5 dataset **7/7**, performance audit passed, and `npm run dev:check` **ALL PASSED**. Stable package `7.0.1` release safety check passed.
- Android/Termux and desktop TUI manual checks remain outstanding. No commit, push, NPM publication, release tag, or deployment was performed.

> The Stage 4 and Stage 5 sections below preserve records from earlier engineering checkpoints. Their historical package-version and test-count statements are not the current cumulative state; see Continuation Stages 6–7 above.

### Stage 4 — Calculation Experience 2.0

- Added `reasoning/calculation_experience.js`, which builds a versioned `run.experience` structure with eight ordered sections: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, and Explanation.
- Integrated the experience object into normal pipeline results, sequence results, and multi-question results without removing the existing `run.final` or `run.reasoning` contract.
- Interactive single-segment calculations render the eight stages. Batch mode with `--langkah` uses the same structured stages. Multi-segment calculations retain the existing per-segment trace.
- Unit reporting uses only explicit variable/unit data and substitutions exposed by the module. It does not fabricate conversion factors or imply that a conversion trace exists when one is unavailable.
- Missing verification is labelled `UNVERIFIED`; the experience object does not upgrade a calculation to verified.
- Added regression coverage for the eight-stage order, a verified projectile calculation in both languages, unit-converted kinetic energy, ordinary arithmetic without physical unit normalization, and an unavailable-verification path.
- Integration testing found that some natural projectile narratives were routed to statistics when the explicit words `projectile motion` / `gerak proyektil` were absent. `reasoning/nlp.js` now recognizes a bounded narrative pattern only when launch, speed, and angle cues are all present.

### Stage 5 — Quality and release hardening

- Added `bench/dataset/zcalc_7_1_stage45.json` with seven curated cases: Indonesian/English narrative projectile motion, kinetic-energy SI conversion, balanced KCL/KVL, and expected clarification errors.
- Added storage-quality tests for database root allowlisting, forbidden prototype keys, nesting limits, map entry limits, rejected imports, and proof that a rejected import does not change the on-disk database.
- Added `tools/development-check.js` and `npm run dev:check`. The cumulative gate executes the dedicated Stage 2–5 benchmark, complete test suite, syntax check, dataset schema/diversity checks, quick benchmark, a runtime performance/memory observation, and the existing stable-package release check.
- Added `tools/performance-audit.js` / `npm run perf:audit`, which measures warm p50/p95/max latency plus process RSS/heap deltas across canonical arithmetic, physics/NLP, electronics, and matrix scenarios. It records observations without machine-independent pass/fail timing limits.
- Kept the `release:check` semantics intact: it checks stable package `7.0.0`; passing it is not a 7.1 release declaration.
- No new runtime dependency was added. Package version remains `7.0.0`; no release metadata bump was made. The lockfile remains in sync.

### Continuation Stage 7 — Release-readiness audit (18 December 2026)

- Confirmed active branch `v7.1-dev` and local baseline tag `baseline-v7.0.0-2026-12-18`; current package and lockfile metadata remain synchronized at `7.0.1`.
- Confirmed `package.json` still declares Node.js `>=22` and no runtime dependencies. No dependency was added for the continuation.
- Re-ran the cumulative development gate successfully: **87/87** tests, **215/215** JavaScript syntax files, dataset validation (**16,109 / 1,498 patterns**), quick benchmark **2,342/2,342**, Stage 2–5 regression **7/7**, performance audit passed, and stable `7.0.1` package release safety audit passed. Cross benchmark separately passed **72/72**.
- NPM package audit included **145 files / 1,240.3 KiB unpacked**. This checks package contents and metadata; no package was published.
- Automated TUI tests and CLI integration passed, but the application was not manually exercised on a physical Android/Termux device or a separate desktop terminal. These remain pre-release manual checks.
- 7.1 is still unreleased. There is no 7.1.0 version bump, release tag, GitHub push, NPM publish, or deployment.

### Current worktree policy

All Stage 0–7 changes are cumulative and remain uncommitted on local branch `v7.1-dev`. Preserve the existing local modifications. No commit, push, package publication, release tag, or deployment has been performed. The owner should review the combined diff and perform any later release action explicitly.

## Stage 0 — Baseline protection

- Created local development branch `v7.1-dev` from `main`.
- Created lightweight local tag `baseline-v7.0.0-2026-12-18` at the original 7.0.0 commit.
- Confirmed the starting working tree was clean.
- Baseline checks on Node.js 22.16.0:
  - `npm test`: 78 passed, 0 failed.
  - `npm run check:syntax`: 196/196 JavaScript files passed.
  - `npm run release:check`: passed for the 7.0.0 package metadata and quality gate.
- No dependency was added.

The baseline tag and branch are local repository refs. They have not been pushed to GitHub. Per the project owner's instruction, all development source changes intentionally remain uncommitted so the completed stages can be reviewed and committed together later. No commit or push has been performed.

## Stage 1 — Interactive TUI foundation

### Added

- `dashboard/tui/index.js`: navigation state and TUI event loop.
- `dashboard/tui/pages.js`: page data adapters for the nine dashboard areas.
- `dashboard/tui/renderer.js`: responsive ANSI screen renderer.
- `dashboard/tui/terminal.js`: raw-mode, cursor, alternate-screen, signal and resize lifecycle controller.
- Standalone launch command: `node index.js calc-dashboard tui`.
- Dashboard authentication is required before entering the TUI. Password input is hidden.
- Existing `CalcDashboard` services are reused rather than duplicated.
- Existing CLI dashboard commands remain available; the new TUI is a separate startup mode.
- Module Manager can enable or disable a module with Space through the existing `CalcDashboard.setSetting()` service.
- Raw mode, cursor visibility, alternate screen, resize handling, `SIGINT`, and `SIGTERM` cleanup are handled by the terminal controller.
- Responsive rendering has a compact layout for narrow terminals.

### Initial pages

1. Overview — system matrix, Guardian status, modules, AI, storage and runtime.
2. Scientific Engine — inventory of existing scientific modules and the implemented ideal projectile model.
3. Electronics Lab — registered electronics formulas, implemented KCL/KVL checks, RLC phase output, and remaining gap candidates.
4. AI & Language — current AI provider, language settings and tools.
5. Database Manager — local record counts and backup inventory.
6. Module Manager — module registry with enable/disable action.
7. System Monitoring — process memory, uptime and recorded AI traffic metrics.
8. Security — Guardian status and recent audit entries.
9. Settings — current preferences and service configuration (read-only in this initial stage).

### Keyboard controls

- `↑` / `↓`: move selection.
- `Enter` / `→`: open selected page.
- `Tab`: switch focus between navigation and page content.
- `Space`: enable/disable the selected module on Module Manager.
- `1`–`9`: jump directly to a page.
- `R`: refresh current page.
- `Esc`: return focus to navigation.
- `Q` / `Ctrl+C`: exit and restore terminal state.

### Validation after Stage 1 changes

- `npm test`: 79 passed, 0 failed at the Stage 1 checkpoint (80 passed after Stage 2–3 additions).
- `npm run check:syntax`: 198/198 JavaScript files passed at the Stage 1 checkpoint.
- `npm run release:check`: passed; package metadata intentionally remains `7.0.0`.
- `npm run bench:quick`: 2,327/2,327 benchmark cases passed.
- Pseudo-terminal smoke test: username/password prompt, password non-echo, Overview, Electronics Lab, Module Manager, module toggle audit event, and terminal cursor/alternate-screen restoration passed.
- Password prompt input was verified not to be echoed in the pseudo-terminal test.

### Current boundaries

- Launch the TUI from a shell as a standalone command. Typing `calc-dashboard tui` inside the already-running legacy REPL prints this instruction instead of attempting to take over the active readline session.
- Settings are read-only in this foundation except module enable/disable through Module Manager.
- The TUI is an initial engineering foundation and remains unreleased.
- The TUI is not a replacement for the stable CLI mode.


## Stage 2 — Scientific Engine gap update

### Implemented in the development worktree

- `modules/fisika.js`: ideal projectile-motion model with horizontal range, flight time, and maximum height.
  - Explicit launch speed and launch angle are required.
  - Gravity defaults to `9.80665 m/s²` only when omitted.
  - Angles are normalized by the existing quantity/unit layer; the accepted launch-angle range is 0–90 degrees.
  - Assumptions are explicit: no air resistance and equal launch/landing heights.
  - The returned primary result is horizontal range; `resultLines` also report flight time and maximum height. Degree and radian launch-angle input are normalized by the quantity layer before the formula is evaluated; cardinal 0°/90° sine values are stabilized to exact zero.
- `modules/elektronika.js`: bounded KCL and KVL checks.
  - KCL compares aggregate incoming and outgoing current magnitudes at one node and reports the absolute residual and balance status.
  - KVL compares a source-voltage magnitude with the aggregate voltage-drop magnitude for one loop and reports the absolute residual and balance status.
  - These are consistency checks for supplied totals, not automatic branch-current analysis or a general network solver.
- `modules/elektronika.js`: series RLC output now includes the complex impedance form, magnitude, and phase angle. Magnitude remains the primary scalar result.
- `modules/lib/quantities.js`: quantity-field boundary recognition is extended for KCL/KVL labels; longer labels are matched first to avoid prefix collisions.

### Stage 2 boundaries

- No SPICE engine, transient circuit simulator, arbitrary multi-branch DC solver, or general AC phasor network solver is claimed.
- No resistor-color decoder or broad component database is claimed.
- Projectile motion is an ideal model only; it does not model drag, changing gravity, or unequal launch/landing elevation.

## Stage 3 — Natural Language Intelligence 2.0 foundation

### Implemented in the development worktree

- New `reasoning/nlp.js` provides deterministic, local-first extraction for a deliberately bounded bilingual subset:
  - Projectile motion.
  - Kinetic energy.
  - KCL aggregate current checks.
  - KVL aggregate voltage checks.
- `reasoning/intent.js` now returns explicit domain/topic information for these topic families and selected existing engineering intents.
- `reasoning/formula_selector.js` includes a topic-to-formula catalog and a human-readable selection reason.
- `core/pipeline.js` invokes the NLP front end before the established router for supported topic families, then forwards canonical variable/value input to the existing solver modules.
- Missing required variables and conflicting values produce clarification errors instead of silently inventing values.
- Unknown unit tokens encountered in supported extraction patterns are rejected rather than silently discarded. Supported spoken SI aliases include examples such as `grams`, `meters per second`, `kilometers per hour`, `amps`, and `volts`; only aliases mapped to existing downstream unit conversions are accepted.
- Variable detection, topic/formula reasoning, a heuristic confidence indicator (not a calibrated probability), and explicit model assumptions are added to supported calculation results.
- `reasoning/explainer.js` renders the detected-variable stage when NLP metadata is available.

### Stage 3 boundaries

- This is not general-purpose natural-language understanding or a generative reasoning engine.
- The supported topic families are explicit and limited; all other requests continue through the existing language router and solver behavior.
- Unit conversion still depends on the existing quantity/unit definitions. A known token that is dimensionally inappropriate is not made valid by NLP extraction.
- Ambiguous phrasing outside the covered patterns may still require a more explicit label/value form.
- No external LLM/API is required for this NLP path.

## Cumulative validation after Stage 0–3 changes

The current development worktree was validated on Node.js 22 with:

- `npm test`: **80 passed, 0 failed**.
- `npm run test:modules`: **24 passed, 0 failed**.
- `node test/run.js unit`: **32 passed, 0 failed**.
- `npm run check:syntax`: **203/203 JavaScript files passed**.
- `npm run bench:quick`: **2,327/2,327 benchmark cases passed**.
- `npm run dataset:check`: dataset schema/IDs/questions passed; diversity report covered 16,094 questions across 1,483 patterns.
- `npm run release:check`: package metadata remains `7.0.0`; no 7.1 release is claimed.
- Regression tests cover projectile motion, KCL/KVL balanced and unbalanced checks, RLC phase output, Indonesian/English supported examples, missing/contradictory variables, and unknown units.

All source changes remain uncommitted on local branch `v7.1-dev`, as requested so every stage can be committed together after the complete implementation is ready. Nothing has been pushed to GitHub. Package version and release changelog have not been advanced.

## Validation commands

```bash
npm run dev:check
node index.js calc-dashboard tui
```

The TUI command requires an interactive TTY and a configured Calc Dashboard account (`setusn` and `setpw`).

## Cumulative validation checkpoint after Stage 0–5

Validated on Node.js `v22.16.0`:

- Dedicated `zcalc_7_1_stage45` dataset: **7/7 passed**.
- `npm test`: **82 passed, 0 failed** (including the 77-case legacy smoke suite).
- `npm run check:syntax`: **207/207 JavaScript files passed**.
- `npm run dataset:check`: schema/ID/question validation passed; diversity report covered **16,101 records across 1,490 wording patterns**.
- `npm run bench:quick`: **2,334/2,334 passed**.
- `npm run perf:audit`: five scenarios produced results with `VERIFIED` status. On the recorded Node.js 22.16.0 Linux x64 run, p50 ranged from 0.209 to 0.706 ms and p95 ranged from 0.410 to 1.103 ms. These are observations, not portable performance guarantees.
- `npm run release:check`: stable package `7.0.0` passed. NPM dry-run audited 137 package files (1,116.0 KiB unpacked); the existing curated regression datasets passed.
- `npm run dev:check`: all seven cumulative gates passed.

No new runtime dependency was added. Package metadata remains `7.0.0`, and no commit or push was performed.

## Pre-commit bug and feature audit — after automatic fixes

A separate regression-oriented review was performed before handing the worktree to the project owner for direct terminal testing. The review exercised the existing CLI contract, TUI lifecycle, bilingual parsing, physical-unit normalization, formula selection, calculation verification, database import validation, and package contents. Reproducible findings were fixed in the development worktree and covered by regression tests.

### Defects found and fixed

- Accepted `gram` / `grams` in the supported kinetic-energy path and added full spoken English electrical units (`amps`, `amperes`, `milliamps`, `volts`, `millivolts`, etc.).
- Accepted selected spoken speed units including `meters per second`, `kilometers per hour`, and `feet per second`, mapped only to existing solver unit conversions.
- Fixed English KVL extraction for plural wording such as `voltage drops are ...` and KCL narrative extraction using spoken current units.
- Preserved symbolic RLC inputs (`R`, `L`, `C`, `f`) through English routing.
- Corrected English/Indonesian thousands and decimal separator handling before the numeric parser; for example English `1,000 kg` and Indonesian `1.000 kg` both represent one thousand kilograms, while English `1.234 kg` remains a decimal value.
- Recognized English projectile narratives with a launch verb, supported numeric speed unit, and angle even when the literal word `speed` is omitted.
- Stabilized exact projectile cardinal-angle results; added explicit radian-angle regression coverage.
- Normalized negligible floating-point reactance residuals at ideal series-RLC resonance and made the phase of exactly zero complex impedance explicitly undefined. A formula suggestion that was not exposed as the executed formula is now marked `candidate`, not `complete`, in Calculation Experience.
- Corrected TUI terminal-state restoration when the initial screen write fails, and made `Q` exit return promptly while an asynchronous page load remains pending.
- Prevented late TUI page refreshes from writing after exit, removed duplicate module-toggle audit events, sanitized terminal control sequences from displayed content, preserved long unbroken identifiers during wrapping, and covered content scrolling.

### Final checks run on this worktree

Validated on Node.js `v22.16.0`, Linux x64:

- `npm run dev:check`: all seven cumulative gates passed.
- Complete `npm test`: **83 passed, 0 failed** (includes the legacy smoke suite).
- `npm run check:syntax`: **209/209 JavaScript files passed**.
- Dedicated Stage 2–5 dataset: **7/7 passed**.
- Dataset schema/diversity: valid, **16,101 questions across 1,490 patterns**.
- `npm run bench:quick`: **2,334/2,334 passed**.
- `npm run perf:audit`: all five representative scenarios returned `VERIFIED`; observed p50 range **0.236–0.801 ms**, p95 range **0.396–1.087 ms** on this runner. These are observations, not portable guarantees.
- `npm run release:check`: stable package `7.0.0` passed; NPM dry-run audited **137 files / 1,131.8 KiB unpacked**.
- `git diff --check`: passed.
- CLI smoke: `node index.js --help` passed; stdin batch calculation passed and retained the 7.0 labels `Rumus`, `Substitusi`, and `Langkah`; `--langkah` appended the eight Calculation Experience sections.
- TUI non-TTY invocation exited with the documented TTY requirement; automated pseudo-terminal tests cover the nine page models, narrow/wide layouts, keyboard navigation, module toggling and audit, password non-echo, terminal restoration, failed initial writes, and exit during a pending refresh.

### Remaining validation boundary

The automated and pseudo-terminal checks do not replace testing on the project owner's actual Android/Termux and desktop terminal environments. Terminal rendering, device-specific key handling, and local account setup still require the planned direct test. The current worktree remains uncommitted on `v7.1-dev`; no commit or push has been performed. Package metadata remains `7.0.0` and this audit does not declare a stable 7.1 release.

## Continuation checkpoint — dual-pane TUI, bug audit, and pre-README readiness

**Checkpoint date:** 18 December 2026
**Worktree:** local branch `v7.1-dev`; changes remain uncommitted
**Package metadata at this checkpoint:** `7.0.0`
**README:** deliberately unchanged; editorial overhaul remains the final stage.

### Implemented in this continuation

- Separated the highlighted navigation item from the page currently committed to the right pane. Arrow keys and numeric shortcuts only move the left-pane highlight; `Enter` confirms the page and moves focus to the right pane.
- Implemented left/right pane focus movement and `Tab` as an alternative. Right Arrow changes focus without implicitly committing a different page.
- Preserved the selected control position per page for the current TUI session and clamped the position when a page's available controls change.
- Added actual toggle controls only where the existing configuration service supports them: AI Brain, registered AI tools, modules, and Metrics. Every change calls `CalcDashboard.setSetting()`; no parallel configuration store was introduced.
- Kept pages without validated setters informational/scrollable. API key values remain masked as configured/not configured.
- Expanded the AI tool listing beyond the previous first-12 display limit.
- Updated `docs/calc-dashboard.md` to describe the current 7.1 TUI behavior and its real control boundaries. README images, badges, diagrams, and content have not been edited.

### Bug audit and fixes/guards

The continuation audit found and addressed these TUI contract gaps:

- Left-pane navigation previously changed the active page immediately. It now requires explicit `Enter` confirmation.
- Page confirmation previously did not consistently shift focus to the right pane. It now does so and loads the matching page model.
- The right-pane control selection was not remembered per page. Session-local per-page positions are now retained.
- Interactive changes were previously limited to the module list. AI Brain, registered AI tools, and Metrics are now exposed only through their existing validated settings path.
- The last-active-module guard is exercised at both service and TUI levels. A rejected toggle is shown in the TUI and does not alter persisted configuration.

The existing terminal lifecycle protections remain covered: raw mode and paused input restoration, cursor/alternate-screen cleanup, terminal write failure, process signals, and exit while a page load is pending. Responsive renderer tests cover 20–120 columns. This is automated pseudo-terminal coverage, not a substitute for testing on each target terminal application.

### Pre-README verification evidence

Final run on Node.js `v22.16.0`, Linux x64, branch `v7.1-dev`:

- `npm run dev:check`: **ALL PASSED** across all seven gates.
- Dedicated `zcalc_7_1_stage45` regression dataset: **7/7 passed**.
- `npm test`: **83 passed, 0 failed** (includes the 77-case legacy smoke suite).
- `npm run check:syntax`: **209/209 JavaScript files passed**.
- `npm run dataset:check`: schema validation passed; **16,101 questions across 1,490 wording patterns**.
- `npm run bench:quick`: **2,334/2,334 passed**.
- `npm run perf:audit`: all five representative scenarios returned **VERIFIED**. On this run, p50 ranged from **0.213 to 0.807 ms** and p95 from **0.329 to 2.067 ms**. These are local observations, not portable performance guarantees.
- `npm run release:check`: current stable package `7.0.0` passed. `npm pack --dry-run` audited **137 files / 1,151.0 KiB unpacked**; runtime user-data and secret-file checks passed.
- `node index.js '2+2'`: returned **4**, verified by the independent-expression evaluator, exit code 0.
- `node index.js calc-dashboard tui` without an interactive terminal: correctly rejected the invocation with the documented TTY requirement and exit code 1.
- `git diff --check`: passed.

### Readiness boundary and remaining deployment checks

The automated pre-README quality and package gates pass. This is evidence that the current source passes the repository's local validation and package-content checks; it is **not** evidence that a deployment has already occurred. Interactive TUI behavior still needs a direct operator test on the intended Android/Termux and desktop terminal environments, including device-specific key handling, terminal resize, and first-run account setup. The final README/version editorial stage and its post-edit release check also remain outstanding. No commit, push, or deployment was performed.

## Final Stage 7 — README editorial and metadata synchronization

**Completion checkpoint:** 18 December 2026
**Package/CLI metadata:** `7.0.1`
**Development source identity:** `v7.1-dev` (not a Z-CALC 7.1 stable-release declaration)

### Documentation and version updates

- Updated `package.json` and both version fields in `package-lock.json` to `7.0.1`. The CLI banner reads the package metadata and now displays `Z-CALC V.7.0.1`.
- Updated the package description to identify the `7.0.1` patch metadata line without renaming the `v7.1-dev` source track.
- Added a `7.0.1 — Stable` changelog metadata entry and retained all Z-CALC 7.1 engineering work under the separate Unreleased development section. The changelog explicitly records that no NPM publication, release tag, or deployment was performed from this worktree.
- Updated the current Calc Dashboard, Calculation Experience, Scientific Engine/NLP, and implementation-status references to distinguish the `7.0.1` package patch line from unreleased 7.1 development features. Historical `7.0.0` / `6.2.0` release references remain labelled as historical records.
- Completed the README editorial overhaul in professional Indonesian while preserving official feature names, APIs, CLI commands, code examples, technical limitations, and the detailed project structure.
- Updated the TUI documentation to match the implemented two-pane flow, explicit page confirmation, focus movement, per-page control-position retention, available validated toggles, and last-active-module protection.
- Retained all seven existing HTML image elements (hero, badges, and support image), the existing remote image/badge references, and the existing text-based processing diagram. No existing image, badge, or visual asset was removed. The project tree now includes the 7.1 regression dataset and matches the current repository paths.

### Final post-README validation

Run on Node.js `v22.16.0`, Linux x64, local branch `v7.1-dev`:

- `npm run release:check`: **passed** for package metadata `7.0.1`; NPM dry-run audited **137 files / 1,159.0 KiB unpacked**, and the curated release regression datasets passed.
- `npm run dev:check`: **ALL PASSED** across all seven cumulative gates after the README and metadata updates.
- Dedicated 7.1 regression dataset: **7/7 passed**.
- `npm test`: **83 passed, 0 failed**.
- JavaScript syntax: **209/209 passed**.
- Dataset schema/diversity: **16,101 questions across 1,490 wording patterns**, valid.
- Quick benchmark: **2,334/2,334 passed**.
- Performance audit: five representative scenarios returned **VERIFIED**. Observed p50 ranged from **0.212 to 0.851 ms** and p95 from **0.471 to 1.322 ms** on this run; results are hardware/runtime dependent and are not portable guarantees.
- README local links and heading anchors: **passed**. Source-tree path check: **no missing paths**.
- README visual inventory: **7 image tags retained**; all seven previous image/badge URL references remain represented.
- CLI `--help` banner: **`Z-CALC V.7.0.1`**.
- `git diff --check`: passed.

The worktree remains local and uncommitted. No Git commit, release tag, NPM publish, GitHub push, or deployment was performed. Direct interactive TUI testing on the intended Android/Termux and desktop terminal environments remains an external validation step before public deployment.
