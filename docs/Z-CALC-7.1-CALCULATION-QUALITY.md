# Z-CALC 7.1 — Calculation Experience and Quality Gates

**Status:** development-only; not a stable release.
**Branch:** `v7.1-dev`
**Stable package metadata:** `7.0.1` (patch line; Z-CALC 7.1 remains development-only)

## Calculation Experience 2.0

Every pipeline result now has an additive `run.experience` object. Existing fields such as `run.final`, `run.reasoning`, `run.suggestedFormula`, `resultLines`, and history records remain available for compatibility.

The experience envelope has eight ordered sections:

1. **Problem Recognition** — reported domain, topic, interpreted input, and requested output.
2. **Variable Detection** — only variables explicitly exposed by NLP or the domain solver. Missing extraction is labelled partial; values are not reverse-inferred.
3. **Formula Selection** — the executed formula from the final result, its selection reason, or a clearly labelled candidate with `candidate` status when only a suggestion exists.
4. **Unit Normalization** — detected unit labels, the substitution representation exposed by the module, and the output unit. The report does not invent conversion factors or claim a conversion trace that the module did not expose.
5. **Calculation Process** — the actual substitution and calculation steps supplied by the solver.
6. **Result Verification** — the verifier's exact status, method, reason, residual, and tolerance when provided. Missing verification remains `unavailable` and the overall experience is marked `UNVERIFIED`.
7. **Final Answer** — all result lines or the scalar value and unit.
8. **Explanation** — the existing explanation summary and solver notes.

The API helpers are exported from `reasoning/calculation_experience.js`:

```js
const experience = require('./reasoning/calculation_experience');

const run = pipeline.execute('2+3');
console.log(run.experience.status);
console.log(experience.render(run.experience));
```

Interactive single-segment calculations display the eight stages. Batch mode with `--langkah` uses the same structured stages. Multi-segment calculations retain the existing per-segment trace so intermediate results are not hidden.

## Parser regression found during integration

The development regression suite includes Indonesian and English narrative projectile inputs (for example, a body being launched with a stated speed and angle). Previously, some of these inputs could fall through to generic numeric/statistics routing when the explicit phrase `projectile motion` / `gerak proyektil` was absent. The NLI trigger now requires a launch verb together with an explicit speed cue (a speed label or a supported numeric speed unit) and an angle cue before classifying such a narrative as projectile motion.

This remains a deterministic, bounded pattern matcher. It is not unrestricted language understanding.

## Database and data-quality checks

The current storage schema and database safety behavior are retained. Additional tests cover:

- root-field allowlisting;
- unsupported database structure and prototype-pollution keys;
- nesting-depth and map-size limits;
- rejection of malicious import data;
- preservation of the on-disk database when an import is rejected.

The benchmark dataset `bench/dataset/zcalc_7_1_stage45.json` stores curated bilingual regression cases for projectile motion, SI unit conversion in kinetic energy, balanced KCL/KVL checks, and expected clarification errors. It is quality evidence for the supported examples, not a claim of broad scientific coverage.

## Cumulative development quality gate

Run:

```bash
npm run dev:check
```

The command executes, in order:

- the dedicated 7.1 Stage 2–5 regression dataset;
- the complete automated test suite;
- JavaScript syntax checks;
- dataset schema and diversity checks;
- quick benchmark cases;
- a non-gating runtime latency/memory observation across arithmetic, physics/NLP, electronics, and matrix scenarios;
- the existing stable-package/release safety gate.

The `perf:audit` output is observational (p50/p95, max latency, and process memory deltas), not a performance pass/fail threshold. Hardware and Node.js differences make fixed latency thresholds unsuitable. The existing `release:check` validates package metadata `7.0.1` and package contents. Passing it does not declare Z-CALC 7.1 released. The `dev:check` script never creates commits, tags, or pushes.

## Known boundaries

- Variable extraction and formula selection remain limited to supported deterministic patterns and existing solver modules.
- Unit detail is only as complete as the information exposed by the source module; the experience renderer explicitly reports that limitation.
- KCL/KVL remain aggregate consistency checks for supplied totals, not arbitrary network solvers.
- The projectile model remains ideal (no air resistance and equal launch/landing elevation unless the user works within the stated model assumptions).
- The package patch metadata target is `7.0.1`; this remains separate from the `v7.1-dev` source track. No Git commit, release tag, NPM publication, or GitHub push is performed by the development quality gate.
