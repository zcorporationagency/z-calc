# Z-CALC 7.3.1 — Final Release Preparation Report

**Date:** 20 December 2026
**Release line:** `7.3.1 — STRUCTURAL REFINEMENT`
**Status:** Local stable source/package candidate; not published to a registry.

## 1. Release summary

Z-CALC 7.3.1 is a patch release based on the 7.3.0 Layer 07 baseline. It improves internal structure and integrates the Expression Analyzer as advisory metadata while preserving the existing calculation engines, domain solver authority, root entry point, package exports, and runtime dependency profile.

The release preparation does not create a Git commit or tag, push a branch, publish to npm, deploy a service, or perform any network publication action.

## 2. Version synchronization

The following metadata is synchronized to `7.3.1`:

- `package.json.version`.
- `package-lock.json.version`.
- `package-lock.json.packages[""].version`.
- `tools/release-check.js` expected stable version.
- `test/unit/phase72-regressions.test.js` package-version expectation.
- README release badge, current release summary, change notes, and footer.
- `CHANGELOG.md` stable release heading and notes.
- `catalog.md` current stable release line.
- Headless API documentation now describes the compatible 7.3.x contract.

The CLI obtains its displayed application version from project configuration/package metadata; `node cli.js --version` and `node cli.js -v` both report `Z-CALC V.7.3.1`.

Historical references to 7.3.0 remain where they describe the previous Layer 07 release, the 7.3.0 screenshots, or historical audit/release documents. They are not current package metadata.

## 3. Changes included from phases 1–5

- Retains the root `index.js` and all 22 solver files directly under `modules/` so filesystem-based solver discovery continues to work.
- Keeps image assets and unrelated project files in place.
- Removes the unused legacy `utils/symbolic.js` implementation and replaces its role with `utils/expression_analyzer.js`, reusing the canonical AST and existing polynomial engine.
- Integrates advisory Expression Analyzer metadata into the pipeline and reasoning. Domain solvers and canonical engines continue to own calculation results; analyzer failures fail open.
- Adds architecture and Expression Analyzer documentation, analyzer/integration tests, and a module-discovery contract test for the 22 solvers.
- Removes the nonexistent `training` test group from the test runner and clarifies compatibility-shim/entry-point documentation.
- Preserves CommonJS/ESM package paths, Layer 07 package exports, and the empty runtime dependency list.

## 4. Final verification results

All checks below were run against the 7.3.1 working tree after version synchronization and documentation updates.

| Check | Result |
|---|---:|
| Full test suite | 98/98 passed |
| JavaScript syntax | 240/240 passed |
| Release check | Passed; metadata, exports, package contents, CI/workflow, and release-safety validation |
| Cumulative quality gate | 6/6 passed |
| Carried-forward correctness corpus | 8/8 passed |
| Quick benchmark | 1,485/1,485 passed |
| Golden tests | 141/141 passed |
| Dataset validation | Passed; 16,128 questions and 1,515 patterns |
| Package consumer smoke | Passed; 241 package files across CommonJS, ESM, Layer 07 adapters, LLM bridge, CLI |
| Package dry-run inventory | 241 files; 5,261.6 KiB unpacked |
| Diff whitespace validation | Passed |

The audit command processed 16,269 inputs and reported:

- 16,145 `VERIFIED`
- 70 `EXPECTED-ERROR`
- 45 `CALCULATION_OK`
- 6 `NOT_APPLICABLE`
- 3 `PARTIAL`

Performance audit is observational only; latency and memory figures vary by hardware/runtime and are not represented as machine-independent guarantees.

## 5. Protected files and compatibility

Compared with the Phase 5 checkpoint:

- Root `index.js` is byte-for-byte identical.
- The entire `img/` directory is identical.
- Solver locations remain unchanged, and the module-discovery test protects all 22 solver registrations.
- Public exports and runtime dependencies remain unchanged.
- Node.js minimum remains `>=22`.

## 6. Release artifacts

The final handoff contains:

- `z-calc-7.3.1-release.zip` — full project source checkpoint, retaining the supplied project structure and repository metadata.
- `z-calc-7.3.1.tgz` — npm package tarball built from the `package.json` distribution allowlist.

The source ZIP is a local working-tree handoff. The repository's tagged GitHub release workflow remains responsible for producing the official clean `git archive` source ZIP after the reviewed changes are committed and tagged.

## 7. Publication boundary

This phase verifies and packages a local 7.3.1 source/package candidate. It does not claim that `z-calc@7.3.1` has been published to npm or that a GitHub release exists. Commit, tag, push, registry publication, and deployment remain separate actions requiring the repository owner's review and authorization.
