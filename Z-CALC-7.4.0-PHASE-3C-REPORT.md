# Z-CALC 7.4.0 — Phase 3C Completion Report

**Status:** Phase 3C implementation checkpoint complete within the documented acceptance scope.  
**Package version:** `7.3.1` (intentionally unchanged; this is not the `7.4.0` release).  
**Runtime tested:** Node.js `22.16.0`.  
**Git metadata:** unavailable in the input/source archive; branch, commit, and working-tree cleanliness cannot be verified.

## Scope and implementation

Phase 3C strengthens the eleven applied-mathematics domains while preserving existing public entry points and legacy behavior. This checkpoint is an unreleased source archive, not a package publication or Git release.

| Domain | Changes and verified behavior | Explicit boundaries |
|---|---|---|
| 2D geometry | Triangle inequality validation; rejects mixed explicit length units within one shape operation. | Does not infer or convert mixed units implicitly. |
| 3D geometry | Triangular-prism volume, lateral area, and total surface area; base-triangle inequality and altitude/side consistency checks; corrected routing to 3D. | Formula inputs must describe a consistent triangular base and prism length. |
| Unit conversion | Energy, power, pressure, force, frequency, IEC binary data prefixes; absolute-zero validation for temperature conversions; explicit aliases for Wh/kWh and electronvolt. | Conversion is limited to registered units and defined dimensions. |
| Calendar/date | Completed Gregorian year/month/day decomposition with leap-day and month-end clamping. | Uses Gregorian calendar anniversary semantics, not business-day or locale-specific calendars. |
| Tables | Signed and scientific-notation numeric bounds; fractional steps; strict row-count cap. | Maximum row count remains enforced. |
| Statistics | Quartiles, percentiles, IQR; documented linear quantile convention at position `(n−1)p`; range validation and independent interpolation verifier. | Quartile and percentile outputs follow the documented interpolation convention, not every statistical package's default convention. |
| Probability | Poisson PMF/CDF, including numerically stable large-λ tail handling; inverse normal quantile. | Numerical approximations retain floating-point limitations and parameter-domain checks. |
| Physics | Ideal free fall from rest with explicit or default gravity, reporting time and final speed. | Idealized model; air resistance and nonzero initial velocity are outside this new command's contract. |
| Electronics | Series/parallel equivalent capacitance for 2–10 sequentially labelled capacitors; positivity, ordering, and overflow checks. | Uses ideal lumped components and the supported command/input format. |
| Finance | Nominal-to-effective annual rate for monthly, quarterly, semiannual, and annual compounding; Indonesian and English command forms. | Supports the documented periodic compounding frequencies, not arbitrary cash-flow schedules. |
| Structured problems | Existing `soal` module preserved and tested through the public pipeline. | No claim of unrestricted natural-language mathematical understanding. |

## Routing and reliability fixes

- `prisma segitiga` is routed to the 3D geometry module rather than a 2D triangle path.
- Quartile, percentile, and IQR phrases reach the statistics module instead of falling through to the generic expression parser.
- Effective annual-rate commands are recognized in Indonesian and English and have an independent verifier reference.
- The independent Poisson CDF reference uses a tail-appropriate recurrence, avoiding underflow from starting at `P(X=0)` for large λ.
- New Phase 3C regression coverage is in `test/modules/phase3c-applied.test.js` and exercises the eleven domains through the public pipeline.
- Performance audit coverage was expanded to 16 scenarios, including the 11 new applied-domain cases.

## Final verification record

Environment: Node.js `22.16.0`, package metadata `7.3.1`.

| Check | Result |
|---|---:|
| `npm test` | 106 passed, 0 failed, 106 total (single process) |
| Module suite | 25 passed, 0 failed |
| Golden regression | 141 passed, 0 failed |
| JavaScript syntax | 251/251 files passed |
| Dataset validation | 16,128 records; 1,515 patterns; valid |
| Quick benchmark | 2,357/2,357 (100% on the benchmark corpus; known-fail exclusions are documented by the runner) |
| Cross-route benchmark | 72/72 matched; 0 mismatches |
| Performance audit | 16/16 scenarios `VERIFIED`; latency/memory figures are observational, machine-dependent |
| Package consumer smoke | Passed; 247 package files; CommonJS, ESM, adapters, LLM bridge, and CLI |

### Full verifier audit

A completed full-corpus audit on the same Phase 3C mathematical implementation processed **16,269 inputs** with:

- `VERIFIED`: 16,148
- `EXPECTED-ERROR`: 70
- `CALCULATION_OK`: 45
- `NOT_APPLICABLE`: 6
- `PARTIAL`: 0
- Fatal statuses: 0

A later repeat attempt during final packaging exceeded the execution time limit before completion. No new successful result is claimed for that repeat. Since the previously completed audit, only performance-audit scenario metadata/tests and documentation were changed; no mathematical engine or pipeline implementation changed.

## Release and compatibility notes

- `package.json` and lock metadata remain at `7.3.1` by design.
- No Git commit, branch, or tag is claimed because the supplied source did not include `.git` metadata.
- Node.js 24 and 26 were not tested in this environment; those checks remain for the release/CI phase.
- Phase 4, Phase 5, Phase 6, and Phase 7 have not been started by this Phase 3C work.
- The checkpoint is not an official `7.4.0` release.

## Reproduction commands

Run from the repository root:

```bash
npm test
npm run test:golden
npm run check:syntax
npm run dataset:check
npm run bench:quick
npm run bench:cross
npm run perf:audit
npm run test:package
npm run audit
```
