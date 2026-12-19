# Z-CALC 6.2.0 — Stage 1–4 implementation and audit notes

## Stage 1 — Core stabilization

- `package.json` is the single application-version source.
- Minimum runtime is Node.js 22. `.nvmrc` selects Node.js 22 and runtime diagnostics report the actual version, platform, and architecture.
- Symbolic calculus routes through `core/engines/calculus.js` and `core/engines/symbolic.js`.
- The canonical integrator covers constants, powers, reciprocal/linear denominators, and selected elementary functions of linear arguments. Unsupported symbolic forms remain explicit errors.
- Rational polynomial coefficients use canonical denominator formatting (for example, `x³ / 3`).
- Dashboard passwords must be entered through the concealed prompt; inline `setpw:"..."` is disabled.
- API-key and database reads reject symlink/non-regular files where supported and verify file identity before and after reading.
- NPM package contents are allowlisted and exclude local runtime databases, backups, and temporary files.

## Stage 2 — Dashboard and storage

- First Run Setup selects language, number format, angle mode, and terminal theme. Run `setup` to repeat it.
- `calc-dashboard doctor --full` checks runtime, package version, data directory, database schema, module registry, language, number format, angle mode, terminal theme, backup directories, Guardian, AI configuration, and invalid user-data backups.
- Portable user-data backup supports local backup, list, export, verify, preview, and confirmed restore.
- Portable backups use schema `Z-CALC-USER-DATA`, database validation, and SHA-256 integrity checksum. API keys, passwords, secrets, credentials, private keys, and generic token fields are redacted. SHA-256 is an integrity checksum, not a digital signature.
- Exact rollback snapshots are stored separately in a private local directory, retain pre-restore fields (including secrets), and keep the last 10 snapshots.
- `--merge` recursively merges map-like stores and appends unique history/recent entries within configured limits.

## Stage 1–2 audit fixes

A second audit found defects not covered by the original test suite:

1. A previously generated source ZIP included `storage/data/database.json` and its `.bak` file. Release source ZIP generation now uses Git archive with an `export-ignore` rule for all of `storage/data/`; NPM content checks also reject runtime user data.
2. The first rollback implementation reused portable backup redaction, so it was not an exact rollback for secret-bearing local settings. Rollback snapshots now preserve the exact database in a private local-only path.
3. `--merge` previously replaced complete nested settings/variables/session maps and history arrays. It now recursively merges records and appends unique history/recent entries.
4. Redaction/merge used ordinary property assignment for untrusted `__proto__` keys. Both paths now use safe own-property definitions and database validation still rejects prototype-pollution keys. A follow-up also expanded portable redaction to catch a generic `token` field, not only named token variants.
5. Backup directories were not checked for symlinks. The manager now verifies and opens backup directories without following the final symlink.
6. Diagnostics previously checked only the selected language and backup count. They now validate number format, angle mode, theme, safe backup directories, and invalid backup files. Backup listing now verifies the schema, checksum, and database validator; tampered but parseable JSON is marked invalid.

Regression coverage now includes those cases in `test/integration/dashboard.test.js` and `test/integration/storage.test.js`. The test runner also gives child CLI processes an isolated temporary `ZCALC_DATA_DIR`, then removes it, preventing test runs from writing device data into the source tree.

## Stage 3 — Engine and quality

- `bench/dataset/quality_6_2_0.json` adds 21 curated cases with 21 distinct natural-language/input patterns across arithmetic, algebra, statistics, geometry, physics, electronics, and calculus.
- `test/quality/property-based.test.js` uses a fixed PRNG seed so failing cases are reproducible. It checks arithmetic metamorphic identities, degree-mode trigonometry, symbolic derivatives against central differences, Simpson integration for cubic polynomials, and matrix inverse invariants.
- `npm run test:quality` runs the property suite; `npm run bench:release` runs the curated release dataset.

## Stage 4 — Stable release gates

- CI and tagged release run Node.js 22.x, 24.x, and 26.x matrices.
- Gates include syntax validation, the complete test suite, property tests, dataset schema/diversity validation, full benchmark, curated release benchmark, cross-path checks, golden tests, independent verification audit, and NPM package/release checks.
- The release job is blocked until every Node.js matrix has passed. It then builds an NPM tarball, a clean Git-archive source ZIP, and SHA-256 checksums.
- The Git source archive excludes all files under `storage/data/` so runtime databases, backups, API credentials, imported training data, and device-local state are not packaged.

## Commands

```text
setup
calc-dashboard doctor --full
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm --merge

npm run check:syntax
npm test
npm run test:quality
npm run dataset:check
npm run bench
npm run bench:release
npm run bench:cross
npm run test:golden
npm run audit
npm run release:check
```

## Local validation status

Validated in this build environment on Node.js v22.16.0. Node.js 24 and 26 are configured in GitHub Actions but were not available for separate local runs during this build.
