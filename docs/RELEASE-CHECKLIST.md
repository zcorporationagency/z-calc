# Z-CALC 7.4.0 — Release Engineering Record

> **Arsip historis:** angka dan status di bawah hanya berlaku untuk kandidat 7.4.0. Untuk 7.6.0, lihat [`CHANGELOG.md`](../CHANGELOG.md).

**Status:** local release candidate; not published or tagged.  
**Prepared:** 21 December 2026.  
**Source basis:** the current Z-CALC 7.4.0 release-candidate source archive.

## Version synchronization

The following release metadata is synchronized to `7.4.0`:

- `package.json.version` and package description.
- `package-lock.json.version` and `packages[""].version`.
- `tools/release-check.js` target version.
- Package-version regression assertion in the package-version regression suite under `test/unit/`.
- README current-candidate badge and release summary.
- `catalog.md` release-candidate status and QA version.
- `CHANGELOG.md` stable release-notes section.

The CLI obtains the application version from package metadata and should report `Z-CALC V.7.4.0`.

## Runtime / CI matrix

- Locally verified: Node.js 22.16.0.
- CI configured: Node.js 22.x, 24.x, and 26.x in both `.github/workflows/ci.yml` and `.github/workflows/release.yml`.
- GitHub Actions runtime compatibility: pinned `actions/checkout` v7.0.1 (`3d3c42e5aac5ba805825da76410c181273ba90b1`), `actions/setup-node` v7.2.0 (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`), and `softprops/action-gh-release` v3.1.0 (`b8fc24e13ab96efed5a0dd7ec0e96411a26065e3`). Upstream `action.yml` metadata confirms all three run on Node 24.
- Release guardian now rejects the older Node 20 action majors.
- Not locally verified: Node.js 24.x and 26.x, because those executables are not installed in this environment.
- `engines.node` remains `>=22`; there are no runtime dependencies.

The 24.x and 26.x matrix jobs must pass on the synchronized repository commit before the release can be declared fully cleared. GitHub Actions removed the Node 20 action runtime on 23 September 2026, so the workflows were updated to Node 24-compatible action releases before artifact generation.

## Release-gate design

The repository's release guardian validates Git cleanliness, HEAD/package metadata consistency, lockfile synchronization, package exports, package allowlist, absence of runtime user data/secrets, CI matrices, release workflow, archive-safety attributes, and regression corpora. The cumulative quality gate also runs a carried-forward correctness corpus, syntax validation, dataset validation, quick benchmark, performance observation, and release guardian.

This source arrived as a ZIP archive without `.git`. For local release-gate execution only, a separate disposable Git validation repository is created from the candidate contents. That synthetic Git history validates the gate's mechanics; it does **not** establish upstream repository ancestry, a real project branch, or a legitimate upstream commit.

## Upstream synchronization blocker

The supplied repository URL is `https://github.com/zcorporationagency/z-calc`. At the time of this preparation, the connected repository reports default branch `main` at package version `7.3.0`, whereas the current local candidate is version `7.4.0`. The repository branch listing did not contain a matching local-candidate branch. The connected GitHub permission is read-only (`push: false`).

Therefore:

- No remote branch is changed.
- No commit or tag is created in the upstream repository.
- No npm publication or GitHub Release is created.
- The local candidate must be reviewed and reconciled with the actual repository before official release.

## Final QA results recorded on Node.js 22.16.0

| Gate | Result |
|---|---:|
| `npm ci --ignore-scripts` | Passed; 0 vulnerabilities reported |
| Full `npm test` | 108/108 passed |
| JavaScript syntax | 255/255 passed |
| Golden regression | 141/141 passed |
| Dataset schema/diversity | 16,128 records / 1,515 patterns valid |
| Quick benchmark | 2,357/2,357 passed |
| Full benchmark | 16,128/16,128 passed |
| Release correctness corpus | 8/8 passed |
| Bug Slasher corpus | 23/23 passed |
| Cross-route | 72/72 passed |
| NLP benchmark | 42/42; ambiguity 4/4; unknown 4/4; typo recovery 5/5 |
| Performance audit | 16/16 VERIFIED; timings/memory observational |
| Package consumer smoke | 253 files; CommonJS, ESM, adapters, LLM bridge, CLI passed |
| Full verifier audit | 16,269 inputs: 16,148 VERIFIED; 70 EXPECTED-ERROR; 45 CALCULATION_OK; 6 NOT_APPLICABLE; 0 PARTIAL; 0 fatal |
| `release:check` | Passed in disposable synthetic Git preflight repository |
| `quality:check` | 6/6 gates passed in disposable synthetic Git preflight repository |

The synthetic Git preflight was made from this candidate solely to validate Git-dependent guard scripts. Its commit and branch are not upstream project history and must not be represented as the project's real commit or release tag.

## Final artifact requirements

An official release workflow is already configured to wait for its Node.js matrix, run the full test/package checks, validate `v${package.json.version}`, build `npm pack`, build a clean source ZIP from `git archive`, exclude runtime user data under `storage/data/`, generate checksums, and create a GitHub Release from the tag.

This report is not a substitute for the upstream Git commit/tag or successful GitHub Actions runs.
