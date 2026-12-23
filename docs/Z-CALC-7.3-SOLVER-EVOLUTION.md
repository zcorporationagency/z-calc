# Z-CALC 7.3.0 — Solver Evolution Audit (Phase 5)

Status: **Phase 5 implementation checkpoint.** The historical measurements below were recorded before the final release metadata update. The current stable source/package is `7.3.0`; see [`Z-CALC-7.3.0-RELEASE.md`](history/Z-CALC-7.3.0-RELEASE.md) and [`Z-CALC-7.3.0-BUG-AUDIT.md`](history/Z-CALC-7.3.0-BUG-AUDIT.md) for the final release and independent audit status.

## 1. Audit scope and method

The runtime registry reports 22 solver modules under `modules/`. Each has a matching module-specific test file under `test/modules/`. The audit combined:

- Runtime solver inventory (`createPipeline().modules()`).
- Review of module implementation and input/output boundaries.
- Existing module-level unit tests, engine tests, regression tests, and stress/property tests.
- The test runner's unit, engine, module, integration, security, stress, verification, and quality groups, executed separately so each group could finish within the local command time limit.
- The full benchmark dataset and `npm run audit`.
- `npm run audit`, which separately reports verification states across benchmark records and golden cases.

The scope is the current source and the current built-in test corpus. Passing tests do not prove correctness for every possible real-world input or every unsupported solver domain.

## 2. The 22 solver inventory

| # | Module | Runtime description | Module-specific test |
|---:|---|---|---|
| 1 | `aljabar` | Linear/quadratic equations and linear systems with 2–3 variables. | `test/modules/aljabar.test.js` |
| 2 | `aritmatika` | Basic operations, modulo, parentheses, factorial, and percent. | `test/modules/aritmatika.test.js` |
| 3 | `bilangan` | Remainder, base conversion, primes/factors, Fibonacci, and factorial. | `test/modules/bilangan.test.js` |
| 4 | `elektronika` | Ohm's law, KCL/KVL, power, series/parallel components, divider, RC/reactance, and RLC impedance. | `test/modules/elektronika.test.js` |
| 5 | `fisika` | SI mechanics, kinematics/projectiles, forces, energy, momentum, work/power, pressure, heat, springs, and waves. | `test/modules/fisika.test.js` |
| 6 | `geometri_2d` | Area and perimeter of supported plane shapes. | `test/modules/geometri_2d.test.js` |
| 7 | `geometri_3d` | Volume and surface area of supported solids. | `test/modules/geometri_3d.test.js` |
| 8 | `graphing` | Cartesian function plots with multiple curves, axes, grids, domain, and range. | `test/modules/graphing.test.js` |
| 9 | `kalkulus` | Supported nth derivatives, definite/indefinite integrals, limits, implicit derivatives, and ODE forms. | `test/modules/kalkulus.test.js` |
| 10 | `keuangan` | Annuity installments, simple/compound interest, discounts, and VAT. | `test/modules/keuangan.test.js` |
| 11 | `konversi` | Supported length, mass, time, angle, area, volume, speed, data, and temperature conversions. | `test/modules/konversi.test.js` |
| 12 | `logaritma` | Common, natural, base-2/base-10, arbitrary-base logarithms, and exponentials. | `test/modules/logaritma.test.js` |
| 13 | `matematika_diskrit` | GCD/LCM, combinations, permutations, factorials, and exact counting. | `test/modules/matematika_diskrit.test.js` |
| 14 | `matriks` | Matrix arithmetic, scalar operations, determinant, transpose, inverse, and advanced engine-backed operations. | `test/modules/matriks.test.js` |
| 15 | `pangkat_akar` | Exponents and square/cube/nth roots. | `test/modules/pangkat_akar.test.js` |
| 16 | `probabilitas` | Simple/conditional probability, combinations/permutations, binomial/normal distributions, and expectation. | `test/modules/probabilitas.test.js` |
| 17 | `soal` | Structured word problems, fractions, discounts, interest, motion, Pythagorean, sequences, probability, and exact special-angle trigonometry. | `test/modules/soal.test.js` |
| 18 | `statistik` | Mean, median, mode, standard deviation, variance, sum, min/max, and range. | `test/modules/statistik.test.js` |
| 19 | `symbolic` | Supported simplification, expansion, quadratic polynomial factorization, and substitution. | `test/modules/symbolic.test.js` |
| 20 | `tabel` | Function-value tables over supported intervals. | `test/modules/tabel.test.js` |
| 21 | `tanggal` | Weekday, date difference, date arithmetic, and age calculations. | `test/modules/tanggal.test.js` |
| 22 | `trigonometri` | Trigonometric and inverse functions; degree default and radian suffix support. | `test/modules/trigonometri.test.js` |

The additional `test/modules/quantities.test.js` verifies quantity/unit handling shared across solver paths. Other cross-module regression, engine, verification, security, and stress suites are listed in the full test runner.

## 3. Reproducible issue found and corrected: matrix numerical scale

The review found three related correctness problems in `modules/matriks.js`:

1. The legacy inverse helper treated `abs(det) < 1e-12` as singular. This was an absolute cutoff and incorrectly rejected a well-conditioned matrix such as `diag(1e-7, 1e-7)`, whose determinant is `1e-14` but whose inverse exists.
2. Matrix JSON input checked row lengths but did not consistently reject non-number or non-finite cells in the legacy expression path. JavaScript coercion could therefore accept a numeric string such as `"2"` as a matrix element.
3. The module formatter forced every value with absolute magnitude below `1e-12` to display as zero. A legitimate small determinant could therefore appear as `det = 0` in the explanation even when the inverse had been calculated.

### Correction

- Determinant and inverse calculations now use the shared `core/engines/matrix.js` implementation, which validates matrix dimensions and finite numeric elements, enforces configured size limits, applies relative pivot thresholds, and detects numerical overflow/underflow.
- The matrix solver validates parsed matrices before using its legacy expression parser, including normal arithmetic expressions.
- Small legitimate values are formatted using the normal significant-digit formatter instead of an absolute zero clamp.
- Matrix multiplication, scalar multiplication, addition, and subtraction reject non-finite results rather than returning an invalid matrix.

### Regression cases

`test/modules/matriks.test.js` now covers:

- A standard 2×2 determinant.
- Inversion of `[[1e-7,0],[0,1e-7]]`, with the expected diagonal inverse `1e7` and a displayed determinant of `1e-14`.
- Rejection of a string-valued matrix cell.
- Rejection of a non-numeric cell during matrix addition.
- Rejection of matrix multiplication that overflows JavaScript `Number`.

The module group passed **24/24**, including the matrix regressions. The other post-change test groups also passed: unit **45/45**, engines **8/8**, integration **9/9**, security **2/2**, stress **3/3**, verification **2/2**, and quality **1/1**. The smoke suite passed **77/77**.

An aggregate `npm test` invocation exceeded the 180-second command limit in this environment; it is not recorded as a successful aggregate run. The test groups listed above were then run independently and each completed with zero failures.

## 4. Audit results and interpretation

The current benchmark/audit corpus reports:

- 16,128 benchmark questions.
- 2,357/2,357 cases passed in the quick benchmark run (100% for the cases in that run).
- 1,485 patterns exercised by that quick run.
- 16,269 inputs in `npm run audit`, including benchmark records and golden cases.
- Audit statuses: 16,145 `VERIFIED`, 70 `EXPECTED-ERROR`, 45 `CALCULATION_OK`, 6 `NOT_APPLICABLE`, and 3 `PARTIAL`.

The 3 `PARTIAL` statuses are not silently re-labelled as `VERIFIED`; the audit command exits successfully because there are no `FAILED`, `INCOMPLETE`, `APPROXIMATE`, `UNEXPECTED-ERROR`, or missed expected-error cases in this run. A status of `CALCULATION_OK` means calculation completed without the same independent-verification status as `VERIFIED`; it is reported separately.

## 5. Deliberate non-changes

No broad rewrite was applied to the other 21 solver modules. Their existing implementations and public result contracts were preserved because this audit did not reproduce another concrete defect that justified a semantic change. Their behavior remains limited to the inputs and capabilities documented in `catalog.md`, module source descriptions, and tests. No general solver coverage or universal accuracy claim is made.

The solver layer remains local-first. Domain-specific verification still depends on a verifier supported for the result type; unsupported or partial cases retain their appropriate status rather than being presented as independently verified.

## 6. Additional release and package checks

- `npm run check:syntax`: **237/237** JavaScript files passed.
- `npm run dataset:check`: schema and dataset consistency passed (16,128 questions, 1,515 patterns).
- `npm run test:package`: consumer install and CommonJS/ESM/CLI checks passed; the tarball contained **182 files**, including both Layer 07 subpaths and no root-level legacy directories.
- At this Phase 5 checkpoint, `quality:check` and `release:check` were run while the development manifest still declared `7.2.0`. These are historical phase results, not the final 7.3.0 release gates. The final package metadata, test suite, and release checks are recorded in [`Z-CALC-7.3.0-RELEASE.md`](history/Z-CALC-7.3.0-RELEASE.md).
- At the Phase 5 checkpoint, screenshot captures had not yet been added. The later README visual update now includes real CLI, solver, KCL verification, and Calc Dashboard TUI captures; see [`img/README.md`](../img/README.md) for provenance and placements.

## 7. Re-run checks

```bash
npm test
npm run test:modules
npm run audit
npm run bench:quick
npm run dataset:check
npm run check:syntax
npm run quality:check
```

Performance values are environment-specific. Quick benchmark accuracy applies only to the included cases and does not guarantee correctness for unsupported or arbitrary free-form questions.
