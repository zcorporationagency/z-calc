# Z-CALC 7.3.0 — Release Quality Gate

**Release line:** `7.3.0 — LAYER 7 UPDATE`
**Release candidate date:** 19 December 2026
**Package:** `z-calc@7.3.0`
**License:** Apache-2.0
**Runtime:** Node.js `>=22`

## 1. Release status and scope

The local source and npm package metadata are synchronized to stable semver `7.3.0`. The source tree, package tarball, tests, benchmark corpus, TypeScript entry points, and release-safety checks were validated in the supplied working archive.

This report records a **locally validated stable source/package candidate**. It does not claim that a Git tag was created, a GitHub Release was published, a branch was pushed, or a package was published to the npm registry. Those operations require the repository owner's credentials and approval and were not performed in this workspace.

## 2. Final release identity checks

- `package.json.version`: `7.3.0`.
- `package-lock.json.version`: `7.3.0`.
- `package-lock.json.packages[""].version`: `7.3.0`.
- Package license and lockfile license: `Apache-2.0`.
- Minimum Node.js engine: `>=22`.
- No runtime dependencies are declared.
- `NOTICE` is included in the package file allowlist.
- Public Layer 07 exports are `z-calc/layer7/adapters` and `z-calc/layer7/integrations` for CommonJS, ESM, and TypeScript.
- Root-level `adapters/` and `integrations/` directories and their old public exports are absent. No compatibility wrappers are shipped.
- The internal `ai/` subsystem remains separate from Layer 07.

## 3. Test results

Full suite:

```text
TEST SUMMARY: 95 passed, 0 failed, 95 total
```

Test groups (run independently as well as through the full suite):

| Group | Result |
|---|---:|
| Unit | 45/45 |
| Engines | 8/8 |
| Modules | 24/24 |
| Integration | 9/9 |
| Security | 2/2 |
| Stress | 3/3 |
| Verification | 2/2 |
| Quality properties | 1/1 |
| Legacy smoke suite | 77/77 |

Additional checks:

| Check | Result |
|---|---:|
| JavaScript syntax | 237/237 files |
| Dataset schema validation | Passed; 16,128 questions and 1,515 patterns |
| Full benchmark | 16,128/16,128 passed |
| Release correctness benchmark | 8/8 passed |
| Canonical/module cross-check | 72/72 agreed and passed |
| Golden tests | 141 passed, 0 failed |
| Calculation audit | 16,269 inputs; status breakdown below |
| Package consumer smoke | Passed; 191 package files, CommonJS, ESM, CLI, both Layer 07 subpaths |
| TypeScript consumer | Passed with `tsc --strict --noEmit`, NodeNext module resolution |
| `quality:check` | All 6/6 steps passed |
| `release:check` | Passed for 7.3.0 metadata, exports, package contents, and workflow configuration |

### Calculation audit status

| Status | Count |
|---|---:|
| `VERIFIED` | 16,145 |
| `EXPECTED-ERROR` | 70 |
| `CALCULATION_OK` | 45 |
| `NOT_APPLICABLE` | 6 |
| `PARTIAL` | 3 |
| **Total** | **16,269** |

The three `PARTIAL` results remain explicitly partial. They are not relabelled as independently verified. The audit completed without unexpected failed or incomplete cases.

### Performance observation

Observed on Node.js `v22.16.0`, Linux x64, with one warmup and five measured iterations:

| Scenario | p50 | p95 |
|---|---:|---:|
| Canonical arithmetic | 0.696 ms | 9.378 ms |
| Physics kinetic energy | 2.027 ms | 62.127 ms |
| Physics projectile narrative | 1.901 ms | 21.764 ms |
| Electronics KCL | 1.642 ms | 22.979 ms |
| Matrix determinant | 0.463 ms | 0.513 ms |

RSS delta was 17,346,560 bytes and heap-used delta was 10,073,192 bytes in that observation. These are environment-specific measurements, not universal performance guarantees or enforced thresholds.

## 4. Package artifact audit

`npm pack --dry-run --json` and the installed-tarball consumer test passed. The package contains **191 files** and approximately **1,944.6 KiB unpacked**. The four README screenshots are included so relative image references remain available when the package README is rendered.

The release checks verify that:

- both Layer 07 directories are present;
- the TypeScript, CommonJS, and ESM entry points referenced by `exports` exist;
- legacy root paths are not exported or packaged;
- test and benchmark datasets are not included in the npm package;
- local runtime data and known credential/key file patterns are excluded;
- `NOTICE` and `LICENSE` are present.

The source archive was also built from a staged Git tree using `git archive`; `.gitattributes` applies `export-ignore` to `storage/data/**`. This local workspace did not execute the remote GitHub Actions release job or create a Git tag.

## 5. Documentation and asset status

- README and catalog identify the stable 7.3.0 line.
- The Layer 07 guide documents project-local setup, new imports, adapter and LLM responsibilities, host-owned transport/security, and troubleshooting.
- The solver evolution report records the matrix correctness finding and regression coverage.
- Historical phase reports remain available for traceability.
- `img/README.md` catalogs four real screenshot assets: CLI help, a solver result, KCL verification, and Calc Dashboard TUI. The CLI/solver images come from real command output; the TUI image comes from the actual dashboard page model and ANSI renderer using isolated demo state. Each image is embedded in the README section for the feature it documents. All local Markdown image/link references were checked; no broken local targets remain.

## 6. Environment and remaining release-owner actions

Local verification used Node.js `v22.16.0`, npm `10.9.2`, and TypeScript `5.8.3` for the strict consumer declaration check. CI and release workflows are configured for Node.js `22.x`, `24.x`, and `26.x`, but those remote matrix jobs were not executed from this environment.

Before publishing externally, the repository owner should:

1. Review the final source diff and release notes.
2. Run the configured CI matrix on Node.js 22, 24, and 26 in the repository.
3. Commit the reviewed source, push the intended branch, and create tag `v7.3.0` only after CI succeeds.
4. Publish the npm tarball only if registry publication is intended; the local `npm pack` test is not a publish operation.
5. Capture and add real screenshots later if they are desired for the README.

No commit, push, tag, GitHub Release, provider account connection, or npm registry publication was performed as part of this phase.
