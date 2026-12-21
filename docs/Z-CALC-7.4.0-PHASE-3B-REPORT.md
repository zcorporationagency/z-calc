# Z-CALC 7.4.0 — Phase 3B Development Report

**Status:** In progress — initial gap-completion checkpoint  
**Basis:** `Z-CALC-7.4.0-PHASE-3A.zip` and the accompanying project handover  
**Validation runtime:** Node.js 22.16.0  
**Package version retained:** 7.3.1 (release version synchronization remains Phase 7)

## 1. Scope and approach

Phase 3B was treated as a gap-completion effort, not a rewrite. Existing matrix and calculus engines were retained. Changes were concentrated on graph analysis, discrete mathematics, trigonometric support, and regression coverage for the five Advanced Mathematics modules.

No `.git` directory was present in the supplied source archive. Therefore this checkpoint does not claim a verified working branch, Git status, or new commit.

## 2. Implementation checkpoint

### 3B.1 — Matrix engine

The existing matrix implementation was retained. Regression coverage was strengthened for:

- eigenvector normalization and residual relation `A·v = λ·v`;
- pivoted LU decomposition relation `P·A = L·U`;
- symmetric-matrix eigenvalue/eigenvector behavior;
- small-scale matrices, determinant underflow, invalid dimensions/tolerances, and inconsistent systems.

**Current mathematical boundary:** the Jacobi eigenvalue/eigenvector implementation is for real symmetric square matrices. LU decomposition uses pivoting. Matrix dimensions and cell counts remain configuration-limited.

### 3B.2 — Calculus engine

The existing symbolic/numerical calculus engine was retained. Regression coverage now includes higher-order derivatives, partial derivatives evaluated against an AST, reversed integration bounds, Simpson integration of a trigonometric function, limit convergence and stability boundaries, and interval-count validation.

**Current mathematical boundary:** symbolic antiderivatives and supported ODE classes remain limited to recognized forms. Simpson integration and sampling-based limits are numerical approximations, not symbolic proofs.

### 3B.3 — Trigonometry

Added/expanded:

- exact special-angle representations for supported reference angles and quadrants, surfaced through `eksak trig` / `exact trig` commands;
- exact reciprocal values for secant and cosecant, plus cotangent special values;
- recognition of three standard Pythagorean identities, including `sederhanakan identitas` / `buktikan identitas` command routing;
- analytical solving for simple equations `sin x = c`, `cos x = c`, and `tan x = c` over one degree period `[0°, 360°)`;
- explicit periodicity notes and real-domain validation.

**Current mathematical boundary:** equation solving is limited to the three simple forms above and a single displayed period. Identity simplification recognizes only the implemented standard Pythagorean identities; it is not a general-purpose trigonometric identity prover.

### 3B.4 — Graphing

Added engine capabilities:

- function sampling with finite-domain and configured sample-count validation;
- observed numerical range and contiguous intervals where samples are defined;
- root candidates from exact sampled zeros and sign-change brackets refined with bisection;
- residual checking to reject common sign changes across poles;
- sampled local-extrema detection with parabolic interpolation;
- estimated intersections by solving the sampled difference of two functions;
- validation for invalid or overflowing domains and plot dimensions.

The module exposes commands for analysis, roots, extrema, and intersections while retaining ASCII plot behavior.

**Current mathematical boundary:** all graph analysis is approximate and sampling-based. It does not prove complete domain/range, root, extrema, or intersection sets. Tangential roots between sample points, sharp features, oscillations, singularities, and discontinuities can be missed. Output explicitly identifies this limitation.

### 3B.5 — Discrete mathematics

Added:

- set union, intersection, difference, symmetric difference, and subset checks;
- propositional truth tables with NOT, AND, OR, XOR, implication, and biconditional;
- basic undirected, unweighted graph operations: vertex degree, connectedness, and BFS shortest path;
- arithmetic and geometric sequences, including BigInt arithmetic for integer parameters;
- explicit `diskrit barisan ...` routing so legacy unprefixed sequence prompts are not captured away from their prior solver.

**Current boundaries:** truth tables are limited to 8 propositions; graph input is limited to 1,000 vertices and 1,000 edges; supported graphs are undirected and unweighted; sequence length is limited to 1,000 terms and configured BigInt limits apply.

### 3B.6 — Integration and compatibility

The new routing paths were regression-tested against existing probability, legacy word-problem, golden-output, and cross-module behavior. An overbroad English `difference` matcher was found during testing and narrowed so it does not intercept unrelated probability input. Symmetric difference is evaluated before ordinary difference.

## 3. Changed files

- `core/engines/graphing.js`
- `modules/graphing.js`
- `modules/matematika_diskrit.js`
- `modules/trigonometri.js`
- `test/engines/calculus.test.js`
- `test/engines/graphing.test.js`
- `test/engines/matrix.test.js`
- `test/modules/graphing.test.js`
- `test/modules/matematika_diskrit.test.js`
- `test/modules/trigonometri.test.js`
- `test/modules/matriks.test.js`
- `catalog.md`
- `README.md`

## 4. Verification results

All groups were run separately (or integration files individually) on Node.js 22.16.0:

| Verification group | Result |
|---|---:|
| Unit | 54/54 passed |
| Engines | 8/8 passed |
| Modules | 24/24 passed |
| Integration | 10/10 passed individually |
| Security | 2/2 passed |
| Stress | 3/3 passed |
| Verification | 2/2 passed |
| Quality | 1/1 passed |
| **Test files total** | **104/104 passed** |
| Golden regression | 141/141 passed |
| JavaScript syntax | 249/249 passed |
| Dataset validation | 16,128 records; 1,515 patterns; valid |
| Cross-route benchmark | 72/72 matched |
| Quick benchmark | 2,357/2,357 passed |
| Package consumer smoke | Passed; 246 package files; CommonJS, ESM, adapters, LLM bridge, CLI |
| Quick benchmark | 2,357/2,357 passed (100.0%) |

### Aggregate-run limitation

A combined `npm test` run exceeded the execution time limit. The complete test groups were therefore executed separately, and integration test files were executed one at a time. The report does not claim that one aggregate `npm test` process completed successfully.

Node.js 24 and 26 were not tested as part of this checkpoint. A full `npm run audit` completion and release QA remain outstanding.

## 5. Remaining Phase 3B work

This checkpoint does **not** close Phase 3B. Remaining work includes:

1. Broaden trigonometric identities and equation forms with verifier-backed coverage.
2. Improve graph analysis around tangential roots, domain boundaries, and difficult discontinuities while preserving approximate-result labels.
3. Expand discrete graph capabilities only with explicit complexity limits and regression tests.
4. Continue testing matrix/calculus boundaries and improve API-level documentation/examples.
5. Run broader multi-version CI and the project-wide audit in the release phase.

## 6. Integrity notes

- Package version remains 7.3.1 by design; release version synchronization is reserved for Phase 7.
- Existing APIs and legacy solver routes were retained in the tested paths.
- No claim is made that all mathematical functions are complete or analytically exact.
- This archive is a working checkpoint, not the final 7.4.0 release artifact.
