# Z-CALC 7.1 — Implementation Status

**Track:** Engineering Experience Update
**Status date:** 18 December 2026
**Development branch:** `v7.1-dev` (local)
**Protected baseline:** `baseline-v7.0.0-2026-12-18` (local tag)
**Baseline commit:** `ae32b7cd472f709790b667461fb556e845f18a4a`
**Source snapshot before this continuation:** `ac84b82f79e99e56ade478ea341ae59453fceff7`

> The uploaded archive contained the `main`/`origin/main` refs but not the earlier local development branch or baseline tag. The local `v7.1-dev` branch was recreated from the archived `main` snapshot. The baseline tag was recreated at the historical `7.0.0` release commit after checking its package metadata. These refs are local only.

> This document records engineering work in progress. It does not mean that Z-CALC 7.1 has been released. The final patch metadata target for the current source snapshot is `7.0.1`; the 7.1 development track remains separate.

## Current cumulative status — Phase 0–5

Phases 0–5 are present in the current development worktree. The Phase 0–3 validation figures below are historical checkpoints; later pre-commit bug/feature audit results are recorded in the final section below. The implementation is still development-only; the package patch metadata target is now `7.0.1`.

### Phase 4 — Calculation Experience 2.0

- Added `reasoning/calculation_experience.js`, which builds a versioned `run.experience` structure with eight ordered sections: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, and Explanation.
- Integrated the experience object into normal pipeline results, sequence results, and multi-question results without removing the existing `run.final` or `run.reasoning` contract.
- Interactive single-segment calculations render the eight stages. Batch mode with `--langkah` uses the same structured stages. Multi-segment calculations retain the existing per-segment trace.
- Unit reporting uses only explicit variable/unit data and substitutions exposed by the module. It does not fabricate conversion factors or imply that a conversion trace exists when one is unavailable.
- Missing verification is labelled `UNVERIFIED`; the experience object does not upgrade a calculation to verified.
- Added regression coverage for the eight-stage order, a verified projectile calculation in both languages, unit-converted kinetic energy, ordinary arithmetic without physical unit normalization, and an unavailable-verification path.
- Integration testing found that some natural projectile narratives were routed to statistics when the explicit words `projectile motion` / `gerak proyektil` were absent. `reasoning/nlp.js` now recognizes a bounded narrative pattern only when launch, speed, and angle cues are all present.

### Phase 5 — Quality and release hardening

- Added `bench/dataset/zcalc_7_1_stage45.json` with seven curated cases: Indonesian/English narrative projectile motion, kinetic-energy SI conversion, balanced KCL/KVL, and expected clarification errors.
- Added storage-quality tests for database root allowlisting, forbidden prototype keys, nesting limits, map entry limits, rejected imports, and proof that a rejected import does not change the on-disk database.
- Added `tools/development-check.js` and `npm run dev:check`. The cumulative gate executes the dedicated Stage 2–5 benchmark, complete test suite, syntax check, dataset schema/diversity checks, quick benchmark, a runtime performance/memory observation, and the existing stable-package release check.
- Added `tools/performance-audit.js` / `npm run perf:audit`, which measures warm p50/p95/max latency plus process RSS/heap deltas across canonical arithmetic, physics/NLP, electronics, and matrix scenarios. It records observations without machine-independent pass/fail timing limits.
- Kept the `release:check` semantics intact: it checks stable package `7.0.0`; passing it is not a 7.1 release declaration.
- No new runtime dependency was added. Package version remains `7.0.0`; no release metadata bump was made. The lockfile remains in sync.

### Current worktree policy

All Phase 0–5 changes are cumulative and remain uncommitted on local branch `v7.1-dev`. The continuation keeps source changes uncommitted for a combined review after all stages. No commit or push is performed. Use `npm run dev:check` before the eventual combined review and commit. `npm run perf:audit` may be run independently to capture a local performance baseline.

## Phase 0 — Baseline protection

- Created local development branch `v7.1-dev` from `main`.
- Created lightweight local tag `baseline-v7.0.0-2026-12-18` at the original 7.0.0 commit.
- Confirmed the starting working tree was clean.
- Baseline checks on Node.js 22.16.0:
  - `npm test`: 78 passed, 0 failed.
  - `npm run check:syntax`: 196/196 JavaScript files passed.
  - `npm run release:check`: passed for the 7.0.0 package metadata and quality gate.
- No dependency was added.

The baseline tag and branch are local repository refs. They have not been pushed to GitHub. Per the project owner's instruction, all development source changes intentionally remain uncommitted so the completed stages can be reviewed and committed together later. No commit or push has been performed.

## Phase 1 — Interactive TUI foundation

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
9. Settings — current preferences and service configuration (read-only in this initial phase).

### Keyboard controls

- `↑` / `↓`: move selection.
- `Enter` / `→`: open selected page.
- `Tab`: switch focus between navigation and page content.
- `Space`: enable/disable the selected module on Module Manager.
- `1`–`9`: jump directly to a page.
- `R`: refresh current page.
- `Esc`: return focus to navigation.
- `Q` / `Ctrl+C`: exit and restore terminal state.

### Validation after Phase 1 changes

- `npm test`: 79 passed, 0 failed at the Phase 1 checkpoint (80 passed after Phase 2–3 additions).
- `npm run check:syntax`: 198/198 JavaScript files passed at the Phase 1 checkpoint.
- `npm run release:check`: passed; package metadata intentionally remains `7.0.0`.
- `npm run bench:quick`: 2,327/2,327 benchmark cases passed.
- Pseudo-terminal smoke test: username/password prompt, password non-echo, Overview, Electronics Lab, Module Manager, module toggle audit event, and terminal cursor/alternate-screen restoration passed.
- Password prompt input was verified not to be echoed in the pseudo-terminal test.

### Current boundaries

- Launch the TUI from a shell as a standalone command. Typing `calc-dashboard tui` inside the already-running legacy REPL prints this instruction instead of attempting to take over the active readline session.
- Settings are read-only in this foundation except module enable/disable through Module Manager.
- The TUI is an initial engineering foundation and remains unreleased.
- The TUI is not a replacement for the stable CLI mode.


## Phase 2 — Scientific Engine gap update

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

### Phase 2 boundaries

- No SPICE engine, transient circuit simulator, arbitrary multi-branch DC solver, or general AC phasor network solver is claimed.
- No resistor-color decoder or broad component database is claimed.
- Projectile motion is an ideal model only; it does not model drag, changing gravity, or unequal launch/landing elevation.

## Phase 3 — Natural Language Intelligence 2.0 foundation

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

### Phase 3 boundaries

- This is not general-purpose natural-language understanding or a generative reasoning engine.
- The supported topic families are explicit and limited; all other requests continue through the existing language router and solver behavior.
- Unit conversion still depends on the existing quantity/unit definitions. A known token that is dimensionally inappropriate is not made valid by NLP extraction.
- Ambiguous phrasing outside the covered patterns may still require a more explicit label/value form.
- No external LLM/API is required for this NLP path.

## Cumulative validation after Phase 0–3 changes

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

## Cumulative validation checkpoint after Phase 0–5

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
