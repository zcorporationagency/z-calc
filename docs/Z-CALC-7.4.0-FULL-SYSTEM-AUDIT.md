# Z-CALC 7.4.0 — Full System Audit & Bugfix Report

**Audit date:** 21 December 2026  
**Candidate:** 7.4.0  
**Runtime exercised locally:** Node.js 22.16.0 / npm 10.9.2

## Scope

The audit reviewed the release candidate across numerical/unit conversion, SI unit symbols, quantity parsing, geometric parsing, calendar verification, public API safety, package exports, CLI/batch regressions, NLP, Layer 07 integration, benchmark datasets, independent verification, package contents, and release workflows.

This is a broad regression and adversarial audit, not a mathematical proof that no undiscovered defects exist.

## Confirmed defects fixed

1. **Scientific notation corrupted during unit conversion.** A normalization expression split exponent notation such as `1e-320` into the constant `e` and subtraction, which could return an incorrect numeric answer instead of rejecting an unrepresentable result. The token boundary now preserves exponent notation; non-finite conversion and non-zero underflow are rejected explicitly.
2. **SI prefix symbols lost case sensitivity.** Lowercasing unit symbols conflated mega and milli variants (`MN`/`mN`, `MW`/`mW`, `MPa`/`mPa`, `MJ`/`mJ`, `MHz`/`mHz`, `Mm`/`mm`). Exact case-sensitive symbols are now resolved before case-insensitive word aliases, with corresponding independent reference factors and pairwise regressions.
3. **Leap-day age verification disagreed with solver policy.** For a 29-February birth date in a non-leap year, the solver uses month-end clamping but the verifier used month/day comparison. The verifier now independently checks the clamped anniversary.
4. **Session API options were spread before validation.** `session.execute()` accepted invalid option primitives and could invoke accessors before validation. Options are now required to be plain safe records and validated before spreading.
5. **Symbol-key accessors bypassed safe-data validation.** The options validator inspected string-key descriptors only. It now checks all own keys and rejects Symbols before any getter can run.
6. **Scientific notation was not consistently accepted in geometry inputs.** Shape parameters, positional shape arguments, and quantity scanning now accept exponent notation while preserving Indonesian/English decimal and grouped-number forms.

Every confirmed defect above has regression coverage in the existing module, unit, or verification test suites.

## Validation results

| Check | Result |
|---|---:|
| `npm test` | 108 passed, 0 failed |
| JavaScript syntax | 255/255 |
| Golden regression | 141/141 |
| Full calculation corpus | 16,128/16,128 |
| Quick benchmark | 2,357/2,357 |
| Release benchmark | 8/8 |
| Bug Slasher regression | 23/23 |
| Cross-route | 72/72 |
| Performance audit | 16/16 VERIFIED |
| NLP benchmark | 42/42 plus ambiguity 4/4, unknown 4/4, typo 5/5 |
| Package consumer smoke | 253 package files; CommonJS, ESM, adapters, LLM bridge, CLI |
| Full verifier corpus | 16,269 records processed; 16,148 VERIFIED, 70 EXPECTED-ERROR, 45 CALCULATION_OK, 6 NOT_APPLICABLE; 0 PARTIAL, FAILED, UNEXPECTED-ERROR, or fatal |
| `npm audit --omit=dev` | 0 runtime dependency vulnerabilities |
| `npm run release:check` | Passed in a clean synthetic Git preflight |
| `npm run quality:check` | 6/6 passed in a clean synthetic Git preflight |

## Release and environment boundaries

- Locally executable runtime validation was performed on Node.js 22.16.0 only. Node.js 24.x and 26.x are configured in the repository CI/release matrix, but a remote workflow run on the final candidate was not performed in this audit.
- The source input is a ZIP without its original `.git` metadata. Release and quality guardians were exercised in a separate synthetic Git preflight with a clean committed snapshot. This does **not** assert that the upstream GitHub repository is synchronized, clean, or tagged.
- No GitHub push, official commit, Git tag, GitHub Release, or npm publication was made.
- The benchmark scores describe the included corpus, not every possible mathematical expression or workload.

## Reproduction commands

```bash
npm ci --ignore-scripts
npm test
npm run check:syntax
npm run test:golden
npm run dataset:check
npm run bench
npm run bench:release
npm run bench -- --file bug_slasher_7_0
npm run bench:cross
npm run perf:audit
npm run test:package
npm audit --omit=dev
npm run release:check
npm run quality:check
```
