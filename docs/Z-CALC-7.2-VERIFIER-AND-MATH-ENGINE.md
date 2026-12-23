> **Release note:** this file is a historical implementation checkpoint. The documented work has since been consolidated into the Z-CALC 7.2.0 stable source/package. See [`Z-CALC-7.2.0-RELEASE.md`](history/Z-CALC-7.2.0-RELEASE.md) for current release scope.

# Z-CALC 7.2 — Semantic Verifier and Mathematical Engine Notes

Status: implementation work on the 7.1.0 source baseline. This document records the changes made to the semantic verifier and the mathematical engine. It is not a release declaration.

## Semantic verifier

### Status model

The verifier now exports `UNVERIFIED`, `CALCULATION_OK`, `PARTIAL`, and `PRECISION_LIMITED` in addition to the existing statuses. `INCOMPLETE` remains exported as a deprecated compatibility constant; unsupported or unavailable checks now return `UNVERIFIED`.

- `VERIFIED`: the applicable independent checks pass, including exact root-set comparison for supported linear/quadratic polynomials.
- `CALCULATION_OK`: numerical calculation is independently consistent, but natural-language interpretation has not been independently confirmed.
- `PARTIAL`: returned candidates pass substitution, but completeness is not established for the solver scope (notably higher-degree numeric root-finding).
- `PRECISION_LIMITED`: the result is retained but a reliable independent numeric comparison is not available within Number range.
- `UNVERIFIED`: no supported independent check can establish correctness.
- `FAILED`: an applicable independent check contradicts the submitted result.

### Independent equation checks

The verifier checks both substitution residuals and the expected root set for supported linear/quadratic polynomial equations. It can detect a missing root, including a missing complex conjugate. For unsupported polynomial forms and higher-degree numerical results, it does not claim completeness and reports `PARTIAL` when the returned roots themselves pass substitution.

### Interpretation status

Natural-language routes that produce a correct calculation but whose intent is not independently confirmed are demoted to `CALCULATION_OK`, rather than overstating semantic verification.

## Mathematical engine

### Exact integer arithmetic

Integer powers with integer operands use the BigInt path and retain exact results beyond `Number.MAX_SAFE_INTEGER`. The verifier independently evaluates supported integer AST operations under configured digit/exponent limits. Examples include `2^1000` and `2^53+1`.

### Rational arithmetic

For fraction expressions supported by the exact engine, result metadata retains the exact numerator/denominator and formatted fraction. The verifier uses a separate BigInt rational evaluator for supported literals, unary signs, `+`, `-`, `*`, `/`, integer powers (bounded), and `abs`.

### Root candidates

The numerical solver now searches both sign changes and local minima of `|f(x)|`, allowing it to find some even-multiplicity/tangent roots. Candidate search remains bounded to the solver's configured intervals and is not a proof of completeness. The verifier reports `PARTIAL` for higher-degree numerical equations.

### Finance

The finance module accepts explicit combined inputs for discount followed by tax, including Indonesian and English phrasing. The verifier independently checks the stated operation order and post-discount tax base. Example `200000`, discount `15%`, then tax `11%` yields `188700` under those explicitly supplied assumptions. This example is arithmetic only; it does not claim that 11% is a currently applicable tax rate or that the model covers every tax regime.

### Language routing

The English lexicon recognizes `factorize`/`factorise`; the English router preserves combined discount-and-tax intent rather than reducing it to a single-discount calculation; and natural-language limits retain the actual variable name (for example, `n` rather than being rewritten to `x`). The resistor quantity parser treats a leading component count such as `two resistors` as a count descriptor, checks it against the number of unitized values, and keeps resistor order invariant for parallel calculations.

## Reused components

The implementation extends the existing expression evaluator, exact fraction utility, independent verifier, algebra module, finance module, and language routing. It does not replace those components or introduce runtime dependencies.

## Known limitations carried forward

1. The exact BigInt verifier intentionally supports a bounded set of AST operators/functions; unsupported expressions remain `UNVERIFIED` or `PRECISION_LIMITED` rather than receiving an optimistic status.
2. The rational verifier covers core rational arithmetic, not arbitrary symbolic functions or unit-aware expressions.
3. The root candidate search is numerical and interval-bounded. General higher-degree root isolation, rigorous multiplicity analysis, and a proof of all real/complex roots remain future work.
4. `Pipeline.execute()` can return a JavaScript `BigInt`. A stable JSON/public API serialization contract is part of the later public API work, not this checkpoint.
5. The finance profile uses rates and ordering stated in the input; it does not fetch or infer official jurisdictional tax rules.
6. Package version at this checkpoint was `7.1.0` (the stable package is now `7.2.0`). No release, tag, commit, push, or publication was performed.
