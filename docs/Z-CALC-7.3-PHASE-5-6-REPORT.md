# Z-CALC 7.3.0 — Phase 5–6 Implementation Report

**Status:** Historical Phase 5–6 checkpoint, recorded before the final release phase. At the time of this snapshot, `package.json` and `package-lock.json` still declared `7.2.0`; the stable 7.3.0 metadata and final validation are documented in [`Z-CALC-7.3.0-RELEASE.md`](Z-CALC-7.3.0-RELEASE.md).

## Phase 5 — Solver Evolution

### Scope audited

The runtime registry contains 22 solver modules. The audit reviewed all 22 module implementations and their dedicated tests, along with shared engine, regression, stress, benchmark, and verification paths. The audit intentionally did not rewrite solvers without a reproducible defect.

### Verified issue corrected in `modules/matriks.js`

The legacy matrix path had three correctness issues:

1. An absolute determinant cutoff of `1e-12` incorrectly marked small but well-conditioned invertible matrices as singular. For example, `diag(1e-7, 1e-7)` has determinant `1e-14`, but its inverse is valid.
2. Some parsed matrix expressions could admit string or non-finite cells and allow JavaScript coercion to influence calculations.
3. A formatter clamped every value with absolute magnitude below `1e-12` to zero, which could misrepresent a legitimate small determinant in the explanation.

The correction delegates determinant and inverse operations to the shared matrix engine with relative pivot tolerance; validates matrix shape and finite numeric cells before calculation; preserves legitimate small values in explanations; and rejects non-finite results from matrix multiplication, addition, subtraction, and scalar operations.

Regression coverage was added for a small-scale invertible matrix, the reported determinant, string-valued cells, non-numeric addition input, and arithmetic overflow. The matrix module suite passes.

No broad rewrite was made to the other 21 solvers because this audit did not reproduce a further defect that justified changing their behavior or public contracts.

## Phase 6 — README and Documentation

- Updated `README.md` to describe the 7.3.0 development line, the Layer 07 path change, the 22 solver modules, and current validation boundaries.
- Added `docs/Z-CALC-7.3-LAYER-07-GUIDE.md` with project-local setup, CommonJS/ESM source imports, the public package subpaths, adapter and integration responsibilities, actual API examples, session behavior, security boundaries, host responsibilities, and troubleshooting.
- Added `docs/Z-CALC-7.3-SOLVER-EVOLUTION.md` with the 22-module inventory, scope of audit, the matrix issue and correction, and validation results.
- Added `img/README.md` with exact screenshot filenames and instructions. The actual CLI, solver, KCL verification, and Calc Dashboard TUI screenshots were captured and embedded in the later README visual update; see `img/README.md` and the current release report.
- Updated `CHANGELOG.md`, `catalog.md`, package file inclusion, and README documentation links/tree.

Required screenshot assets, once captured from the real application, belong at:

- `img/screenshots/cli-overview.png`
- `img/screenshots/solver-example.png`
- `img/screenshots/verification-example.png`

## Validation results after Phase 5–6 changes

| Test group / check | Result |
|---|---:|
| Unit | 45/45 passed |
| Engines | 8/8 passed |
| Modules | 24/24 passed |
| Integration | 9/9 passed |
| Security | 2/2 passed |
| Stress | 3/3 passed |
| Verification | 2/2 passed |
| Quality properties | 1/1 passed |
| Smoke tests | 77/77 passed |
| JavaScript syntax | 237/237 files passed |
| Strict TypeScript declaration check | Passed |
| Dataset validation | Passed; 16,128 questions and 1,515 patterns |
| `npm run audit` | Passed; 16,269 inputs, 16,145 `VERIFIED`, 70 `EXPECTED-ERROR`, 45 `CALCULATION_OK`, 6 `NOT_APPLICABLE`, 3 `PARTIAL` |
| Quick benchmark | 2,357/2,357 passed; 1,485 patterns exercised |
| Package consumer smoke | Passed; 182 packaged files, CJS, ESM, CLI, new Layer 07 paths; legacy paths rejected |
| `npm run quality:check` | All 6/6 steps passed |
| `npm run release:check` | Passed for the currently declared 7.2.0 metadata and package |
| Markdown relative links | No broken local links found |

The test groups were run independently and each completed with zero failures. A single aggregate `npm test` invocation exceeded the 180-second command limit in this environment; it is not reported as a successful aggregate run. The separate group results above are the verified results.

`release:check` and `quality:check` still evaluate the package as version `7.2.0`. They do not certify a 7.3.0 release. Package version bumping and the final release gate remain future work.
