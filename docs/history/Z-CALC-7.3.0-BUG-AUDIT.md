# Z-CALC 7.3.0 — Independent Bug Audit

Audit date: 19 December 2026.

This audit was performed against a fresh extraction of the 7.3.0 source candidate. It is separate from the phase implementation report.

> **Scope note:** package file counts in this audit were recorded before the later README screenshot update. The current README, four image assets, and updated package inventory are documented in [`Z-CALC-7.3.0-RELEASE.md`](Z-CALC-7.3.0-RELEASE.md).

## Findings fixed

1. **Custom LLM batch preflight.** `createCustomLlmAdapter().executeResponse()` previously began executing calls as it iterated. A malformed later tool call could be discovered after an earlier call had already mutated the session. All selected calls are now structurally inspected and their calculation inputs validated before the first execution. Regression coverage verifies that a malformed second call leaves the calculation execution count at zero.
2. **Matrix linear-system input parsing.** The `solve` command parser rejected valid one-dimensional right-hand-side vectors and scientific-notation values. It now accepts one or more signed decimal/scientific values, and regression tests cover 1×1 systems and scientific notation.
3. **Adapter numeric identity validation.** Numeric platform identifiers now must be safe integers. `NaN`, infinities, fractions, and unsafe integers are rejected; large upstream identifiers remain supported as strings to preserve all digits.
4. **OpenAI response selection safety.** Chat Completions choices are alternative completions, not a combined batch. The parser uses the first choice by default and never merges tool calls across alternatives. Responses API `output` function calls are parsed as a separate response shape and are not merged with Chat Completions choices.
5. **Source ZIP packaging.** Independent extraction testing caught an overly broad exclusion rule in the first regenerated ZIP, which had omitted storage implementation files along with runtime data. The archive rule was corrected to keep all `storage/*.js` source modules and exclude only content under `storage/data/` (apart from safe placeholders). The rebuilt ZIP was extracted and its full 95-test suite and release check passed.

## Verification performed

- Full test suite: 95/95 passed.
- JavaScript syntax check: 237/237 passed.
- Dataset validation: passed (16,128 records; 1,515 patterns).
- Golden tests: 141/141 passed.
- Release benchmark: 8/8 passed.
- Cross-engine/module check: 72/72 passed.
- Quick benchmark sample: 1,485/1,485 passed in the release quality gate.
- Full calculation audit: 16,269 inputs; 16,145 VERIFIED, 70 EXPECTED-ERROR, 45 CALCULATION_OK, 6 NOT_APPLICABLE, 3 PARTIAL.
- Package consumer: 186 files; CommonJS, ESM, Layer 07 exports, legacy-path rejection, and CLI passed.
- Rebuilt source ZIP: storage implementation files present, no runtime-data leak, archive integrity passed; extracted ZIP full suite 95/95 and release check passed.
- TypeScript strict consumer check: passed with TypeScript 5.8.3.
- Release quality gate: all six stages passed.
- Dependency audit: 0 vulnerabilities (the package has no runtime dependencies).

## Remaining verification limits

- The local environment was Node.js 22.16.0. Node 24 and 26 are declared in CI, but their remote GitHub Actions runs were not executed in this audit.
- Live network behavior and webhook signature verification were not exercised against real provider accounts. These remain host-application responsibilities and should be tested in staging.
- Three audit inputs intentionally remain `PARTIAL` because independent verification cannot guarantee root-set completeness for those expressions. They are not counted as VERIFIED.

## Readiness decision

The source candidate passes the available local correctness, regression, security, package, and type checks. It is suitable for local use and staging evaluation under the documented host security requirements. A blanket production-readiness claim is withheld until the CI matrix is green on Node 22/24/26 and the host application's real provider/webhook configuration has passed staging tests.
