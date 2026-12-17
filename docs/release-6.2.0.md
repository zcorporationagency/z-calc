# Z-CALC 6.2.0 Stable — Release summary

## Highlights

- Consolidated symbolic calculus on the canonical calculus/symbolic engines.
- Stabilized version/runtime reporting and concealed dashboard password entry.
- Added First Run Setup, expanded diagnostics, portable user-data backup/export/verify/preview/restore, and exact local rollback snapshots.
- Added safe merge semantics, prototype-pollution protections, and symlink checks for backup directories.
- Added curated bilingual release cases and deterministic property-based mathematical tests.
- Added multi-Node CI and a gated release workflow for NPM/source ZIP artifacts and SHA-256 checksums.
- Re-audited Phase 1–2 and fixed source archive leakage, exact rollback preservation, merge behavior, token redaction, and checksum validation in backup listings.

## Final local validation

Validated on Node.js 22.16.0 (database hardening follow-up):

| Check | Result |
|---|---:|
| Automated test files | 77 passed, 0 failed |
| JavaScript syntax | 195/195 files passed |
| Full benchmark | 16,061/16,061 passed |
| English natural-language benchmark | 149/149 passed |
| Curated 6.2.0 release dataset | 21/21 passed |
| Golden tests | 141 passed, 0 failed |
| Cross-engine/module parity | 72/72 matched |
| Independent verification audit | 16,202 inputs: 16,141 VERIFIED, 59 EXPECTED-ERROR, 2 NOT_APPLICABLE |
| Dataset schema validation | 16,061 records, 1,452 patterns |
| NPM package audit | 126 files, 967.8 KiB unpacked; no runtime user data |
| Dependency audit | 0 vulnerabilities; no new dependencies |
| Git archive export-ignore test | No files under `storage/data/` included |
| CI/release workflow YAML | Both parse successfully |

Node.js 24.x and 26.x are included in GitHub Actions matrices, but remote CI has not run in this session. Passing local checks on Node.js 22.16.0 does not prove those matrix jobs will pass.

## Backup/security notes

- Portable backups redact API keys, passwords, secrets, credentials, private keys, and token-named fields.
- Portable backup SHA-256 checksums detect modifications only when the expected checksum is trusted; they are not digital signatures or proof of authenticity.
- Local rollback snapshots retain the exact pre-restore database and are stored separately with restrictive permissions; the last 10 are retained.
- Backup listing now validates schema, checksum, and database contents. Parseable-but-tampered JSON is reported as invalid.
- The automated test runner assigns CLI child processes a temporary `ZCALC_DATA_DIR` and deletes it after the run, so CI tests do not write into the checkout.
- Source and NPM release artifacts must not contain files under `storage/data`, API key files, or user backups.

## Scope limitations

- Dataset diversity still needs work. Arithmetic, algebra, and number theory have relatively high question-to-pattern ratios; many records vary numbers more than natural phrasing.
- Property-based tests are deterministic and broad, but not a formal proof of the engines.
- The English router is pattern-based, not a general-purpose translator.
- Physics/electronics support idealized formulas; Z-CALC is not a SPICE circuit simulator.
- GitHub Actions and release publication still require pushing the source, then creating tag `v6.2.0`. No remote release was published by this local build.

## Final whole-project audit fixes

- API keys can no longer be supplied as command arguments (`aisetting key <value>` is rejected); use `aisetting key` and enter the credential through the hidden prompt.
- New installs store mutable state under the user's home directory (`~/.zcalc/data`) instead of inside a potentially read-only global npm package. Existing source checkouts with a regular legacy database keep their current data path, and `ZCALC_DATA_DIR` overrides both.
- `doctor` now enforces the package's Node.js 22+ requirement and reports invalid/symlinked API-key files as a diagnostic failure rather than throwing.
- API key writes reject values longer than the secure reader's 2,048-character limit.


## Database safety follow-up

- npm installations under `node_modules` always use the user's home data directory. Legacy package-local files are migrated idempotently before the database opens; target files are not overwritten and the source directory is retained.
- Source checkout installations with an existing regular `storage/data/database.json` keep the legacy location. `ZCALC_DATA_DIR` remains an explicit override.
- Symlinked data directories are rejected. Permission/I/O failures, oversized files, and unsupported future database schemas are surfaced without quarantining or resetting the original database. Malformed JSON is quarantined with the original bytes preserved.
- Database write operations compare the current on-disk SHA-256 fingerprint with the fingerprint loaded by this process. Stale instances are rejected instead of silently overwriting a newer database; restart to reload the latest state.
- Added isolated npm-install migration integration coverage, permission-error preservation, future-schema preservation, oversized-database preservation, and stale-writer regression tests.
