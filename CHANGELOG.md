# Changelog

## 7.7.0 — Stable (2026-12-26) · "7.7.7.7.7 update"

Rilis akurasi.

- Easter egg baru `rm -rf ~/memory` (`terminal/easter-egg-memory.js`): sinematik simulasi penghapusan memori; tidak menjalankan perintah shell dan tidak menyentuh file.
- Tema Halloween kini punya Jack-o'-Lantern di kotak hasil dan Calc Dashboard (`config/halloween.js`); disederhanakan pada terminal sempit.

- Konversi satuan berfaktor desimal dihitung eksak lalu dibulatkan sekali (`core/precision/unit_factors.js`).
- Modul internal baru: ketidakpastian pengukuran (`uncertainty.js`), Calculation Certificate (`certificate.js`), dan `leastSquares` berbasis QR.

- Peringatan matriks sensitif kini juga muncul untuk `inverse`/`inv`; hasil `solve` dilabeli `x1, x2` (sebelumnya `λ1, λ2`).

- Eigen decomposition umum memakai matrix balancing; `[[1,1e12],[1,2]]` kini terjawab.
- Diagnostik stabilitas matriks (`core/engines/matrix_diagnostics.js`): condition number, scaled residual, dan peringatan pada solve/invers yang sensitif.
- Property test matriks deterministik (200 putaran).

- Integral adaptif tidak lagi menjawab 0 untuk fungsi periodik seperti `sin(x)^2` pada 0..4π: interval dibagi 17 panel awal.
- Toleransi integral kini relatif terhadap skala integran; aturan integral/turunan adaptif dipusatkan di `core/precision/precision_policy.js`.

- P-value uji t dihitung langsung dari ekor distribusi.
- Fixture kalkulus dibuat JSON valid, versi di dokumen diselaraskan, dan audit konversi Number dicatat di `docs/AUDIT-NUMBER-7.7.0.md`.

- Eigenvector: komponen kecil tidak lagi terhapus, residual dihitung dari vektor final, dan entri kecil di bawah diagonal tidak lagi dianggap nol.
- Normal CDF memakai `erfc` yang stabil (`normal -10` tidak lagi 0); ditambah `normalSurvival` untuk ekor atas dan p-value uji z.
- Normalisasi satuan tidak lagi memotong nilai ke 15 angka penting.
- Ekspresi rasional (+ − × ÷, pangkat bulat) dihitung eksak dengan BigInt (`core/precision/rational.js`).
- Pembagian desimal menjaga minimal 30 angka penting, bukan 30 angka di belakang koma.
- Normalisasi nol trigonometri kini hanya untuk kuadran yang dikenali tepat; hasil kecil nonzero seperti `sin(1e-13 rad)` tetap dipertahankan.
- Operasi tambah/kurang tidak lagi menghapus residual representable yang kecil relatif terhadap operand besar; hanya `-0` yang dinormalisasi.
- Variansi dan kovarians stabil untuk data besar yang berdekatan (`core/precision/stable.js`).
- Verifikator statistik memakai penjumlahan Neumaier dan Welford bergeser.
- Koma desimal kini diterima di dalam kurung dan bersama notasi e.
- Aturan pembulatan jalur modul dipindah ke `core/precision/ops.js`.
- Akar persamaan kuadrat bersuku besar tidak lagi salah divonis FAILED.
- Grup test baru `test/accuracy/`.
- Helper hasil kuantitas tidak lagi membulatkan field API `result` ke 12 digit signifikan; teks langkah default diformat terpisah.
- Adaptive Simpson kini tersedia melalui `calculus.integrate(..., { method: 'adaptive' })` dan menjadi fallback integral tentu pada solver kalkulus; hasil membawa estimasi galat, jumlah evaluasi, serta status konvergensi tanpa mengubah default Simpson engine lama.
- Turunan numerik adaptif berbasis beda pusat + ekstrapolasi Richardson menambahkan diagnostik galat dan konvergensi.
- Dokumentasi arsitektur dan batas presisi diperluas di `docs/Z-CALC-7.7.0-PRECISION-INTEGRITY.md`.

- Persamaan dan sistem persamaan tanpa solusi atau bersolusi tak hingga kini menampilkan keterangannya; sebelumnya hasil CLI/batch kosong.
- `x = x` diperlakukan sebagai persamaan bila `x` belum ada; sapaan pendek seperti `apa kabar` dijawab "belum paham".
- Persamaan konstanta tanpa solusi berstatus `NOT_APPLICABLE`; keterangan terkait diterjemahkan pada `lang:en`.
- `docs/push-to-github.md` ditulis ulang untuk pembuat proyek turunan, termasuk kewajiban lisensi Apache-2.0.
- Menambahkan regression test `test/unit/empty-equation-output.test.js`.
- Memperbarui `docs/ARCHITECTURE.md`, `docs/push-to-github.md`, dan catatan arsip `docs/RELEASE-CHECKLIST.md`.

### Fitur presisi

#### Ditambahkan
- Perintah `ukur` (perambatan ketidakpastian, mendukung variabel dan melacak korelasi), `lstsq`, `svd`, dan `sertifikat`; tersedia di CLI, mode pipe/batch, `help`, dan autocomplete.
- API publik `measure()`, `leastSquares()`, `svd()`, `certificate()` beserta deklarasi TypeScript.
- Iterative refinement pada `solve` matriks persegi dengan residual eksak, serta pemantauan pivot.
- `npm run bench:matrix` dan regression test `test/accuracy/phase7.test.js`.

#### Diubah
- Ambang matriks serta toleransi dasar akar dan verifier dipusatkan di `core/precision/precision_policy.js` (nilai lama tidak berubah).
- Rumus rasional fisika/elektronika dan konversi satuannya dihitung eksak, dibulatkan sekali (`core/precision/exact_ops.js`). Akar, π, dan trigonometri tetap floating point.

#### Diperbaiki
- Peringatan matriks sensitif kini tampil di kotak hasil, mode sekali jalan, pipe, dan batch (TXT/JSON/CSV).

### Perbaikan akhir sebelum rilis
- `svd` pada matriks rank-deficient (termasuk matriks nol) tidak lagi gagal; condition number tampil `∞ (rank-deficient)`.
- `sertifikat` menampilkan nilai eksak sebagai pecahan (mis. `1/3`), bukan JSON.
- `lang:id` / `lang:en` kini berfungsi di mode pipe/file.
- Output fitur presisi diterjemahkan pada `lang:en`.
- `ukur` memberi pesan jelas untuk fungsi yang belum didukung; `(0±0.1)^0` tidak lagi galat.

## 7.6.0 — Stable (2026-12-24)

Z-CALC 7.6.0 consolidates the P0–P8 development program while preserving the local-first architecture, the 22 domain solvers, CommonJS/ESM public API, bilingual Indonesian/English interface, and zero runtime dependencies.

### Reliability and terminal output (P0–P3)
- Added terminal-width-aware wrapping for result boxes while preserving ANSI styling across wrapped lines.
- Added compact display for very large integers and explicit `--full` / `--full-output` output modes; machine-readable batch JSON/CSV values remain untruncated.
- Reduced default explanation verbosity while retaining an explicit detailed-steps option; fixed language consistency and success-marker handling for partial/unverified results.
- Corrected API root completeness, numeric precision handling, unit duplication, and piped command processing for `mode rad`, `mode deg`, `help`, and `keluar`.
- Added shared numeric tolerance policy, reusable range checks, root residual checks, equation-system verification, and matrix residual verification.

### NLP and local domain coverage (P4–P6)
- Added validated schemas for finance, arithmetic, geometry, statistics, dates, and conversions, wired to intent routing and module execution.
- Added NLP diagnostic trace via `--debug-nlp`, including normalization, intent candidates, schema, slot extraction, and solver/verifier outcome.
- Expanded local solvers and routing for compound finance, multi-number GCD/LCM, word problems, physics, electronics, geometry, statistics, dates, conversions, and probability.
- Expanded bilingual intent phrases, synonyms, typo variants, spoken Indonesian number aliases, and separated development/held-out NLP datasets.
- Added a reproducible local solve-rate corpus. On the same 25-case corpus, the P5 source snapshot produced 21/25 (84.0%) correct-and-verified local solves, the pre-stabilization P7 snapshot 24/25 (96.0%), and the final source 25/25 (100%). This is a bounded regression corpus, not a claim of universal language coverage.

### Clarification and optional AI (P7)
- Added deterministic clarification for ambiguous numeric separators, missing required values, conflicting values, invalid units, and ambiguous intents.
- Made AI Brain opt-in by default. Local calculation is attempted first; AI fallback requires explicit enablement and configured provider credentials.
- Added opt-in local failure logging with bounded storage, basic redaction, and private file permissions.
- AI tool results are not presented as verified calculations unless the local verifier accepts the result status.

### Release and quality (P8)
- Updated package metadata, lockfile, README, catalog, and release checks to stable version 7.6.0.
- Added `npm run bench:local-solve` and included it in CI, release workflow, and the local quality gate.
- Fixed multi-item purchase stories where the single-item pattern preempted the multi-item solver; the two-item Rp-prefixed regression now returns Rp30,000 with VERIFIED status.
- Kept runtime dependencies at zero; Node.js >=22 remains the minimum runtime.

### Pre-release input fixes
- Two numbers without an operator (`2 3`, `1.2.3`, `1 000 000`) are rejected instead of silently multiplied; `1,000,000 + 1` now returns `1000001`.
- **Behavior change:** `n!!` is the double factorial (`5!!` = 15, `3!!` = 3); write `(5!)!` for a repeated factorial.
- **Behavior change:** `rata-rata 2,5` asks for clarification; `minus 5 tambah 2` is -3 instead of a follow-up.
- Decimal commas work in `r=1,5` and unit-suffixed values (`1,5 km`); `exit` works during first-run setup.
- Removed 24 duplicate reports from `docs/` (kept in `docs/history/`).
- Space- or semicolon-separated decimal commas in statistics commands (`median 1,5 2,5 3,5`) are read as decimals.
- Shopping sentences containing "total" are no longer answered by summing every number; repeated coin tosses are no longer read as favorable/total.
- `P(5,2)`/`nPr(5,2)` work; `constructor` no longer produces an internal parser error.

### Validation scope
- Local verification executed on Node.js 22.16.0. The single-process `npm test` suite passed **122/122** with exit code 0; the eight test groups also passed individually. CI remains configured for Node.js 22.x, 24.x, and 26.x; 24.x/26.x were not directly executed in this environment.
- Additional checks: syntax **286/286**, smoke **77/77**, golden **141/141**, all-pattern benchmark **1,485/1,485**, release correctness **8/8**, cross-route **72/72**, NLP DEV **42/42**, NLP TEST **84/84**, and local solve **25/25** correct+verified.
- Dataset validation: **16,128** examples / **1,515** patterns. Full verification audit: **16,269** inputs comprising **16,148 VERIFIED**, **70 EXPECTED-ERROR**, **45 CALCULATION_OK**, and **6 NOT_APPLICABLE**, with no fatal statuses.
- Performance audit: **16/16** scenarios VERIFIED. Package consumer smoke passed for **233** package files with no runtime user-data leaks.
- The seven constituent steps of `tools/quality-check.js` were each validated; the standalone Git-based `release:check` exited successfully. The composite wrapper did not print its final summary before the container command budget expired, so no wrapper-level exit code is claimed.
- No GitHub Release, npm publication, remote push, or public version tag is created by this local release preparation.


## 7.5.0 — Christmas update

> Status: kandidat lokal, disiapkan 23 Desember 2026. Belum ada Git tag, GitHub Release, atau npm publication. Tema rilis: **jawaban yang jujur** (kalau tidak paham, bilang tidak paham).

### Baru untuk Natal
- Tema `christmas` (`theme christmas` atau `--theme=christmas`): banner putih ke biru es dengan topi sinterklas, panel HASIL dan Calc Dashboard TUI dengan salju dan boneka salju, serta versi ASCII. Boneka salju disembunyikan pada layar di bawah 60 kolom.
- Easter egg `salju`: hujan salju, boneka salju, dan kotak pesan. `Ctrl+C` untuk keluar.

### Perbaikan jawaban salah
- Soal cerita umur perbandingan, jumlah & selisih, dan harga satuan tidak lagi jatuh ke modul statistik; soal yang tidak dipahami ditolak.
- `200+10%+10%` = 242. Integral tentu yang divergen ditolak. Diskon bertingkat dihitung berurutan.
- Verifikasi rank memakai toleransi pivot. `eigen` menghitung eigenvalue, juga untuk matriks non-simetris.
- `gabungan {..} dan {..}` dan beberapa frasa Inggris jalan di mode default.

### Fitur matematika
- Pertidaksamaan, `|ax+b|=c`, akar kompleks, `jabarkan`, pencoretan pecahan aljabar, `sin^2(x)`, `log(x,basis)`, akar pangkat ganjil negatif, bunga tunggal ringkas, konversi `m^2`/basis bilangan, dan `biseksi`.

### Perubahan perilaku
- `log(8,2)` sekarang berarti log basis 2 dari 8 (dulu ditolak).
- File penerus `core/answer_verifier.js`, `core/explainer.js`, `core/problem_solver.js` dihapus.
- `img/` tidak lagi ikut paket npm; laporan fase dipindah ke `docs/history/`; `modules/soal.js` dipecah ke `modules/soal-families/`.

### Validasi
- Node.js 22.x: `npm test` 110/110, cek sintaks 266/266, golden 141/141, benchmark `--per-pattern 3` 3092/3092, package consumer smoke lulus. `npm run audit` penuh dan Node.js 24/26 belum dijalankan.

## 7.4.0 — Stable

> Status: kandidat rilis 7.4.0 yang siap dipublikasikan. Belum ada Git tag, GitHub Release, atau npm publication; ubah badge/label "Candidate" di `README.md` saat tag dibuat.

### Full-system audit fixes

- Preserve scientific notation in unit conversion, geometry parameters, and quantity scanning; explicitly reject non-finite conversions and non-zero underflow.
- Preserve case-sensitive SI symbols so mega and milli units remain distinct across force, power, pressure, energy, frequency, and length.
- Align independent age verification with the solver’s documented 29-February anniversary clamping policy.
- Validate public session options before object spread and reject unsafe accessor/Symbol-key data before user-controlled getters can execute.
- Batch CLI: `--format json` and `--format csv` no longer apply Indonesian display localisation (`50.000`, `2,5`), so machine-readable output is identical regardless of the saved `angka` setting. Plain TXT output keeps the display locale.
- CLI: unknown long options (for example `--bogus`, `--angka=fr`) are rejected with exit code 2 instead of being silently joined into the expression.
- Finance: interest results now note the earned interest next to the final value (`Hasil utama adalah nilai akhir … Bunga yang diperoleh saja = …`) so the answer is not misread as the interest amount.
- Module loading: built-in modules now fail fast with a clear error when any fails to load (override with `ZCALC_ALLOW_PARTIAL_MODULES=1`); custom module folders still skip broken modules with a warning.
- `release-check` reports a single clear failure when run outside a Git checkout (for example from a ZIP) instead of three confusing Git errors.
- Finance: `bunga sederhana` is accepted as a synonym for `bunga tunggal`, and both plus `simple interest` are recognised by finance intent detection.
- Add regression coverage for each confirmed bug. Full details and complete validation results: `docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md`.


### Release engineering preparation
- Pin GitHub Actions to verified Node 24-compatible commits: `actions/checkout` v7.0.1, `actions/setup-node` v7.2.0, and `softprops/action-gh-release` v3.1.0.
- Add release-guardian checks preventing regressions to Node 20-based action majors.

**Release candidate prepared:** 21 December 2026. **Publication status:** local candidate only; no Git tag, GitHub Release, or npm publication has been created.

Z-CALC 7.4.0 consolidates the Phase 3A–6 implementation checkpoints while preserving the 22-module core, embedded/local-first runtime, CommonJS/ESM public API, and zero runtime dependencies.

### Mathematics engines
- Extends numerical/algebraic foundations and independent mathematical verification.
- Deepens advanced mathematics: polynomial/function graph analysis, supported trigonometric identity proofs, directed/weighted graph algorithms, general/complex eigenpairs, selected symbolic integration, and numerical initial-value solvers.
- Adds applied-mathematics coverage across 11 domains: 2D/3D geometry, conversion, dates, tables, statistics, probability, physics, electronics, finance, and structured word problems.

### Language, integration, and CLI
- Adds bilingual intent classification across 21 module categories, conservative typo recovery, ambiguity handling, contextual intent, and explicitly heuristic confidence scoring.
- Preserves embedded/local-first Layer 07 integration. Adds an optional adopter-owned atomic idempotency store for event deduplication/delivery replay; calculator session state remains instance-owned.
- Expands batch CLI with bounded file/stdin reads, item/question limits, per-item error recovery, TXT/JSON/CSV output, atomic writes, and stable exit codes `0`, `1`, and `2`.

### Validation recorded for this candidate
- Node.js 22.16.0: `npm ci --ignore-scripts`, `npm test` 108/108, and syntax 255/255.
- Prior phase regression evidence: golden 141/141, quick benchmark 2,357/2,357, cross-route 72/72, performance audit 16/16 VERIFIED, package consumer 252 files; these are re-run as part of Phase 7 final checks below.
- Node.js 24.x and 26.x are configured in CI matrices but are not locally executed in this environment. GitHub CI must pass on the synchronized release commit before publication.

This section prepares stable release notes and metadata only. It does not assert that a public registry/GitHub release exists. Repository source must be synchronized with the candidate before an official Git tag is created.

### Development checkpoint — Phase 6 batch CLI expansion

Pada checkpoint Phase 6 sebelum sinkronisasi versi, metadata paket masih `7.3.1`. Perubahan ini kini termasuk dalam kandidat rilis lokal `7.4.0`; belum ada publikasi, Git commit, atau release tag.

- Adds bounded asynchronous batch input reading for regular files and stdin. The configured `limits.maxFileBytes` (default 2 MiB) is checked from file metadata and enforced again while streaming to close file-growth races.
- Applies `limits.maxBatchQuestions` (default 10,000) while parsing, before the first solver call. Applies `limits.inputLength` (default 4,096 characters) per item; oversized questions produce an item-level error and do not stop later questions.
- Preserves numbered (`1.`, `1)`) and plain line input, wrapped continuation lines, CRLF, blank/comment filtering, and the legacy TXT output.
- Adds `--format txt|json|csv` for file and stdin batches. JSON exposes schema version 1, aggregate summary, item-processing duration/throughput metrics, and per-question success/error details. CSV uses RFC-style cell quoting, a stable header, and apostrophe-prefix protection for formula-like text cells.
- Standardizes exit codes: `0` all items succeeded, `1` one or more calculation items failed, `2` argument/input/limit/output failure. File reports remain atomic and same-file/symlink/hardlink input-output protections remain active.
- Keeps sequential per-question recovery: one failed item is recorded with a stable error code and subsequent items continue. Both `-f` and the `solve -f` alias use bounded reads and configured limits. The numbered parser now joins continuation fragments once instead of repeatedly concatenating strings.
- Adds regression coverage for stdin/file reads, structured output and CSV formula safety, 2 MiB input cap, 10,001-item rejection, 4,096-character item limit, recovery after failure, 5,000-line wrapped questions, 2,500-item throughput, output write failures, and path alias protections.
- Validation on Node.js 22.16.0: full `npm test` **108/108** in one process; syntax **255/255**; golden **141/141**; dataset **16,128 records / 1,515 patterns**; quick benchmark **2,357/2,357**; cross-route **72/72**; performance audit **16/16 VERIFIED**; package consumer smoke **252 files**; NLP benchmark **42/42** plus ambiguity 4/4, unknown 4/4, typo recovery 5/5.
- Full verifier corpus was completed in bounded ranges: 16,128 dataset records plus 141 golden cases (16,269 total), aggregating to **16,148 VERIFIED**, **70 EXPECTED-ERROR**, **45 CALCULATION_OK**, **6 NOT_APPLICABLE**, and no fatal statuses. The all-in-one `npm run audit` orchestrator exceeded the command time limit, so the complete ranges were run directly and aggregated.
- A real-pipeline batch of 2,500 simple arithmetic items completed with 2,500 successes in 1,479.47 ms (about 1,689.8 items/s) on this Node.js 22.16.0 environment; timing is observational, not a performance guarantee.

### Development checkpoint — Phase 5 integration architecture

Pada checkpoint Phase 5 sebelum sinkronisasi versi, metadata paket masih `7.3.1`. Perubahan ini kini termasuk dalam kandidat rilis lokal `7.4.0`; belum ada publikasi, Git commit, atau release tag.

- Preserves embedded/local-first execution: the adopter loads one `createZCalc({ config })` instance in its own Node.js process and passes that exact instance to platform adapters and LLM integrations. No REST server, hosting, Redis, remote database, Docker, cloud function, domain, or dedicated port is installed or required.
- Adds an optional adopter-owned `idempotencyStore` contract to `createAdapterBridge()` with atomic `claim`, `get`, `set`, and `claimPending` operations for cross-process event deduplication and failed-delivery replay. Store outages fail closed before calculation execution.
- Exports `createMemoryIdempotencyStore()` as a bounded process-local reference implementation; it can be shared across bridge instances in one process but is not a distributed store. Delivery metadata exposes the stable `idempotencyKey` to custom adapter callbacks.
- Clarifies that the optional store persists the event/delivery ledger, not calculator pipeline state. Session variables, `ans`, user functions, language, and angle mode remain scoped to the `createZCalc()` instance; multi-process adopters own session affinity/state strategy. Delivery remains at-least-once around a provider-accepted send followed by a failed store write, so provider callbacks should use provider idempotency where available.
- Adds cross-bridge store regression coverage for atomic claims, duplicate suppression, failed-delivery replay, concurrency, storage outage handling, and capacity bounds. Adds CommonJS/ESM package-consumer checks and TypeScript declarations for the public store contract.
- Validation on Node.js 22.16.0: `npm test` 108/108 in one process; syntax 255/255; golden 141/141; calculation dataset valid (16,128 records / 1,515 patterns); quick benchmark 2,357/2,357; cross-route 72/72; performance audit 16/16 VERIFIED; package consumer smoke 251 files; strict TypeScript public API check passed. The aggregate `quality:check` release gate remains blocked only at Git status/HEAD verification because this input archive has no `.git` metadata.

### Development checkpoint — Phase 4 NLP & language intelligence

Pada checkpoint Phase 4 sebelum sinkronisasi versi, metadata paket masih `7.3.1`. Implementasi ini kini termasuk dalam kandidat lokal `7.4.0`; tidak ada publikasi atau release tag yang dibuat.

- Adds `language/data/module_intents.json`, a strictly validated bilingual catalogue of 21 reviewed solver-module intent categories. Each entry references an existing local module; the catalogue is classification metadata and does not falsely claim 21 new semantic slot handlers.
- Extends Indonesian and English reviewed typing variants to data version `1.3.0`, with correction metadata exposed by the detection API. Normalization operates on a separate detection copy and never silently rewrites the original solver input.
- Adds bounded one-edit fuzzy phrase matching for long tokens, typo correction signals, category candidate ranking, explicit ambiguity detection, and `contextIntent` disambiguation for candidates already detected. Confidence is explicitly marked heuristic and not calibrated.
- Ranks legacy keyword cues by domain specificity so generic parameter terms such as `area/luas` do not override explicit subject-domain cues such as `physics/fisika`. Competing broad legacy keywords alone do not force a clarification.
- Adds a separate 42-case bilingual NLP benchmark (`npm run bench:nlp`): 42/42 category cases, 4/4 explicit ambiguity cases, 4/4 unknown/out-of-scope cases, and 5/5 reviewed typo cases pass. Dataset is stored in `bench/nlp/`, outside the calculation benchmark corpus.
- Adds regression tests for catalog schema/module references, confidence metadata, typo correction transparency, contextual disambiguation, unknown rejection, and pipeline integration.
- Validation on Node.js 22.16.0: `npm test` 107/107 in one process; NLP benchmark 42/42 + 4/4 ambiguity + 4/4 unknown + 5/5 typos; golden 141/141; syntax 253/253; calculation dataset valid (16,128 records / 1,515 patterns); quick benchmark 2,357/2,357; cross-route 72/72; package consumer smoke 249 files. The quality-check release sub-gate remains blocked by missing `.git` metadata in the source archive.

### Development checkpoint — Phase 3C applied mathematics hardening

Pada checkpoint Phase 3C sebelum sinkronisasi versi, metadata paket masih `7.3.1`. Perubahan ini kini termasuk dalam kandidat rilis lokal `7.4.0`; belum ada publikasi atau release tag.

- **Geometry:** validates triangle inequality and rejects mixed explicit length units for a single 2D shape; expands triangular-prism volume, total surface area, and lateral area formulas, with altitude/side consistency validation and an independent reference formula using the three supplied base sides.
- **Unit conversion:** adds energy, power, pressure, force, frequency, and IEC binary data prefixes; validates absolute-zero bounds for temperature conversion and adds explicit aliases for watt-hour/kilowatt-hour and electronvolt.
- **Calendar and tables:** uses completed Gregorian calendar anniversaries for year/month/day decomposition (including leap-day/month-end clamping); table input supports signed/scientific numeric bounds and fractional steps with a strict row cap.
- **Statistics:** exposes quartile, percentile, and IQR commands using the documented linear `(n−1)p` quantile convention, plus input-bound checks and an independent interpolation verifier.
- **Probability:** exposes Poisson PMF/CDF and inverse normal quantile; production Poisson CDF starts from a numerically suitable tail, while the independent verifier uses a separate recurrence to avoid underflow at large lambda.
- **Physics and electronics:** adds ideal free-fall from rest with explicit/default gravity; capacitor series/parallel calculations accept 2–10 sequentially numbered capacitors with positivity and overflow checks.
- **Finance:** adds nominal-to-effective annual interest conversion for monthly, quarterly, semiannual, and annual compounding in Indonesian/English command forms; an independent power-form reference verifies the result.
- **Structured problem solving:** preserves and regression-tests the existing `soal` module through the public pipeline; no general free-form NLP claim is made.
- **Routing and regression:** fixes `prisma segitiga` routing to 3D, adds exact feature routing for statistical quantiles, and adds `test/modules/phase3c-applied.test.js` covering the 11 Phase 3C domains and edge cases.

### Development checkpoint — Phase 3B mathematical engine deepening

Pada checkpoint Phase 3B sebelum sinkronisasi versi, metadata paket masih `7.3.1`. Perubahan ini kini termasuk dalam kandidat rilis lokal `7.4.0`; belum ada publikasi atau release tag.

- **Graphing:** adds exact rational Sturm root counting/isolation and polynomial function analysis for degrees 0–8, domain-filtered roots/critical points/inflections, monotonicity and concavity intervals, and polynomial global-range classification. General functions use available symbolic derivatives plus numerical root searches and remain explicitly approximate.
- **Trigonometry:** adds a symbolic rational-function normalizer/prover for supported Pythagorean, quotient, sum/difference-angle, double-angle, and parity transformations. Unsupported identities return a non-proof result rather than being treated as proven. This is not a universal theorem prover.
- **Discrete graph theory:** adds directed/undirected and weighted/unweighted graph parsing, Dijkstra shortest paths for nonnegative weights, Kahn topological sorting, and Kruskal minimum spanning tree/forest for undirected weighted graphs.
- **General matrix eigen-decomposition:** adds numerical eigenvalues/eigenvectors for real square matrices up to 12×12, including complex eigenpairs and residual reporting. Non-diagonalizable matrices are rejected; non-structured cases are approximate.
- **Calculus:** extends selected symbolic antiderivative patterns through integration by parts/substitution and inverse-trigonometric forms; adds first-/second-order explicit IVP solvers with RK4 and finite/step-count safeguards. IVP results are numerical approximations.
- Adds/extends regression coverage for domain-restricted polynomial roots, graph weights (including negative-weight rejection), supported identity proofs and false-proof rejection, general/complex eigenpairs and defective matrices, symbolic integration patterns, and RK4 initial-value problems.
- At the Phase 3B checkpoint, `package.json`/lock remained at `7.3.1`; Phase 7 later synchronizes the local release candidate to `7.4.0`.

### Post-7.3.1 accuracy fixes

Found by an independent answer audit; each fix has a regression test in `test/unit/post-release-bugfix-regressions.test.js`.

- **Fixed (tax):** `pajak 10% dari 500000` returned 550000 (price + tax) because it was normalized to `ppn 10% 500000`. "pajak/ppn X% dari Y" (also `tax X% of Y`, `harga … dikenai pajak X%, berapa pajaknya`) now returns the tax amount only (50000). `ppn X% Y` / `pajak Y X%` still mean total, as the bench datasets define. Word forms such as `harga barang 500000 dikenai ppn 11%, berapa total` previously returned 500011 (11 added as a plain number) and now return 555000.
- **Fixed (precision):** `+ - *` on two safe integers whose result exceeds 2^53 silently became a float (`123456789 * 987654321` → 121932631113000000); they are now exact (BigInt). `x mod y` was routed to the Number-only legacy evaluator (`9007199254740993 mod 10` → 2); it is now evaluated canonically. Safe integers with more than 12 digits were displayed rounded to 12 significant digits.
- **Fixed (precision):** `abs/min/max/sign/floor/ceil/trunc/round` coerced BigInt/Decimal to Number; BigInt next to a fractional Number (`10% dari 99999999999999999`) crashed; BigInt-vs-Number comparisons were wrong. All are exact now. `sum()` of safe integers is exact.
- **Changed (finance):** `modules/keuangan.js` now uses exact BigInt/Decimal arithmetic (cent rounding half-up per step, exact annuity fraction up to 100 years); results above 12 significant digits are returned as Decimal. New independent verifier kinds `finance-exact` and `statistics-exact`; statistics on data that does not fit Number is computed with exact fractions.
- **Fixed (verifier):** `gcd(big, 3)`, `selisih big dan big`, `diskon 15% 33.33`, `ppn 11% 10,5` were reported FAILED although correct; Number-based references can no longer return VERIFIED for expressions containing integers beyond 2^53. Legacy Number-based modules (konversi, geometri, …) now emit a warning and `PRECISION_LIMITED` for inputs/results beyond 2^53.
- **Fixed:** `deret aritmetika a=2 b=3 n=10` returned 15 (sum of the numbers) because "deret" was routed to statistics; it now returns S10 = 155. Compact `a= b|d= n=` / `a= r= n=` forms work for arithmetic and geometric sequences, and unrecognised sequence questions are rejected with a clear message.
- **Fixed:** `luas selimut` (lateral area) was ignored and returned the total surface area. Added a `selimut` goal for cylinder, cone, prism and pyramid.
- **Fixed:** built-in functions silently ignored extra arguments (`log(8,2)` returned log10(8)). Argument counts are now validated with hints.
- **Fixed:** `fpb(48,36)`, `kpk(4,6)`, `permutasi(5,2)`, `kombinasi(5,2)` rejected a comma between arguments inside call parentheses.
- **Fixed:** `mod` after a BigInt result crashed with an internal error.
- **Fixed:** rational equations such as `4/x = 2` reported "division by zero"; they now fall back to numeric root finding.
- **Docs:** README project tree synchronised with the repository.

## 7.3.1 — Stable · STRUCTURAL REFINEMENT

**Release date:** 20 December 2026.

Z-CALC 7.3.1 is a maintenance/patch release built on the 7.3.0 Layer 07 baseline. It improves internal structure and expression analysis without replacing the canonical calculation engine or changing the public package entry points. The local source/package candidate and its release checks are synchronized to `7.3.1`; registry publication and Git tag creation remain separate repository operations.

- Replaces the unused legacy `utils/symbolic.js` implementation with `utils/expression_analyzer.js`, a structural analyzer that reuses the canonical AST and polynomial engine rather than duplicating symbolic/calculus operations.
- Adds advisory Expression Analyzer metadata to the pipeline and reasoning. Existing domain solvers remain the authority for calculation results, and analyzer failures fail open so the prior calculation path can continue.
- Adds architecture and analyzer documentation plus regression coverage for analyzer boundaries, pipeline metadata, fail-open behavior, and the 22-module solver discovery contract.
- Removes the nonexistent `training` test group from the test runner and clarifies the root CLI launcher documentation.
- Keeps root `index.js`, solver locations, the 22-solver registry, public package exports, runtime dependency list, and Node.js `>=22` requirement unchanged.
- Synchronizes `package.json`, `package-lock.json`, release checks, README, catalog, and CLI version reporting to `7.3.1`.

## 7.3.0 — Stable · LAYER 7 UPDATE

**Release date:** 19 December 2026.

The 7.3.0 source/package metadata, Layer 07 exports, language datasets, solver audit, and documentation are synchronized. This changelog describes the local stable release candidate; publication and Git tag creation are separate repository operations.

### Additional fixes from independent pre-use bug audit
- Preflight every selected custom LLM tool call before executing any call, so a malformed later call cannot leave earlier calculations partially applied to a stateful session.
- Correct matrix `solve` parsing for 1×1 systems and signed decimal/scientific-notation vectors.
- Reject non-finite, fractional, and unsafe numeric platform identifiers; require large upstream IDs to be passed as strings to preserve exact identity.
- Treat OpenAI Chat Completions choices as alternative completions (first-choice default) and parse Responses API `output` calls separately rather than merging response shapes.
- Preserve all storage implementation modules in the regenerated source ZIP while excluding only runtime data; verify the extracted source archive with the full test suite and release check.
- Add independent audit documentation and regression tests for each finding.

### Layer 07 consolidation and implementation upgrade
- Consolidates platform adapters and external LLM integrations under `layer7/adapters/` and `layer7/integrations/` while keeping their responsibilities separate.
- Adds public package paths `z-calc/layer7/adapters` and `z-calc/layer7/integrations` for CommonJS, ESM, and TypeScript consumers.
- Removes root-level `adapters/` and `integrations/` and intentionally does not retain the 7.2.0 subpaths as compatibility wrappers.
- Validates custom adapter output as a plain data-only message contract before session derivation or calculation execution.
- Validates provider names in `normalizeCall()`, prevents returned provider schema objects from mutating later schema results, and tightens host session-context validation.
- Rejects oversized adapter batches before validating individual message records, preventing partial execution when a custom adapter exceeds the configured batch budget.
- Validates built-in provider responses as plain JSON data and preflights every selected calculation tool call before executing the first call, avoiding partial state changes from malformed later calls.
- Adds baseline, migration, stabilization, and implementation reports for the release audit.
- Updates README visual documentation with actual CLI, solver, KCL verification, and Calc Dashboard TUI captures; documents the image paths in `img/README.md`.

### Layer 07 stabilization — Phase 3
- Adds focused regression coverage for hostile adapter/provider accessors, custom and WhatsApp batch limits, trusted host session identity, and all-or-nothing validation for multi-call LLM responses.
- Keeps provider credentials, live network transport, webhook signature checks, distributed deduplication, and provider-side conversation follow-up owned by the host application.

### Bilingual language dataset expansion — Phase 4
- Advances Indonesian and English typing-variant datasets and synonym datasets to data version `1.2.0`.
- Adds reviewed typo corrections for supported math/science vocabulary and additional alternate phrases for the existing projectile-motion, kinetic-energy, KCL, and KVL topics.
- Leaves `intent_patterns.json` and `domain_schemas.json` at `1.1.0`: no new intent, solver handler, slot, dimension, numeric token, operator, unit, negation, or exception rule is introduced.
- Adds regression checks that every synonym resolves to exactly one intended topic and spelling normalization preserves numeric/operator and negation text.

### Solver evolution — Phase 5
- Audits all 22 registered solver modules against their module-specific tests, engine/regression suites, benchmark corpus, and verification audit.
- Fixes matrix inversion's absolute determinant cutoff, which incorrectly classified uniformly small but well-conditioned matrices as singular; determinant/inverse now use the shared matrix engine's relative pivot logic.
- Validates matrix JSON cells as finite numbers before legacy expression evaluation, preventing JavaScript string coercion from silently affecting results.
- Preserves small legitimate determinant values in explanations and rejects non-finite matrix arithmetic results.
- Adds matrix regressions for small-scale inversion, non-numeric cells, and arithmetic overflow. No unrelated solver rewrite or unsupported NLP coverage claim is introduced.

### Documentation overhaul — Phase 6
- Updates README to describe the stable 7.3.0 release, the breaking Layer 07 path change, the 22 runtime-registered solvers, and the current validation boundaries.
- Adds a complete Layer 07 setup/use guide for a Z-CALC source folder inside the host project, including adapter/integration files, import paths, sessions, security, callbacks, and troubleshooting.
- Adds a solver evolution audit report and an `img/` asset directory with exact screenshot filenames and capture guidance.
- Includes real CLI help, solver result, KCL verification, and Calc Dashboard TUI screenshots captured from the 7.3.0 source; each image is placed in the README section for the feature it documents.

## 7.2.0 — Stable · Headless Embedding & Integration Release

### Additive update — Custom LLM Adapter SDK
- Menambahkan `createCustomLlmAdapter()` dan alias `createUniversalLlmAdapter()` untuk model LLM buatan developer/private/local melalui kontrak protocol-neutral `rest`, `json-rpc`, `websocket`, `local`, dan `custom`.
- Menambahkan callback `normalizeRequest`, `normalizeResponse`, `send`, dan `formatToolResults`, plus helper `createRequest()`, `executeResponse()`, dan `run()`.
- Menambahkan pemeriksaan struktur JSON, penolakan accessor/circular reference, allowlist tool name/argumen, trusted host session ID, serta batas jumlah tool call.
- Menjaga transport, provider credentials, autentikasi, retry, dan kelanjutan percakapan sebagai tanggung jawab host; tidak menambah dependency runtime atau koneksi jaringan internal.
- Menambahkan deklarasi TypeScript, ekspor CommonJS/ESM, dokumentasi katalog, dan uji consumer package untuk API custom.

### Headless API and session model
- Mempromosikan `createZCalc()` sebagai public API untuk CommonJS dan ESM, lengkap dengan deklarasi TypeScript, result contract JSON-safe, dan package subpath exports.
- Memisahkan public library dari CLI; import root tidak menjalankan prompt interaktif, membuka server, atau mengaktifkan persistence.
- Menyediakan session isolation untuk variabel, `ans`, fungsi pengguna, bahasa, dan mode sudut, dengan batas jumlah sesi, idle TTL, dan rate limit opsional per sesi.

### Platform adapters and LLM tools
- Menambahkan adapter bridge tanpa SDK wajib untuk Telegram, Discord, WhatsApp Cloud API, dan web app.
- Menambahkan normalisasi event dan callback pengiriman pesan dengan session identity berbasis platform, tenant, conversation, dan user.
- Menambahkan schema/tool bridge native untuk OpenAI, Anthropic, dan Gemini; session identity berasal dari host dan provider credentials tetap di luar package.
- Menambahkan bounded webhook deduplication dan cached reply replay setelah kegagalan delivery agar retry provider tidak menjalankan kalkulasi stateful dua kali.
- Menambahkan `handleBatch()` untuk payload multi-message, dengan batas batch terkonfigurasi.

### Bug fixes from final audit
- Memperbaiki Telegram `channel_post` dan `edited_channel_post` yang tidak memiliki `from`; channel/sender identity kini menjadi fallback yang stabil.
- Mengisolasi Telegram forum topics berdasarkan `message_thread_id` tanpa mengubah chat ID yang dipakai untuk mengirim balasan.
- Memperbaiki pemrosesan webhook WhatsApp yang membawa beberapa pesan; seluruh pesan yang didukung diproses melalui `handleBatch()`.
- Menyinkronkan metadata lisensi paket/lockfile ke `Apache-2.0` sesuai `LICENSE` dan badge README; release check kini menguji konsistensinya.

### Security, quality, and release engineering
- Menambahkan validasi input dan session identifier, perlindungan accessor/getter pada konteks tool, batas ukuran pesan, dedupe-cache bounds, serta error redaction pada adapter.
- Menambahkan regression tests untuk Telegram channel post/forum topics dan batch webhook WhatsApp.
- Menambahkan NPM consumer smoke test untuk CommonJS, ESM, adapter/LLM subpaths, CLI, dan TypeScript strict declarations.
- Memperbarui release quality gate, benchmark regresi 7.2, metadata package/lockfile, dokumentasi, dan ringkasan rilis.

**Runtime:** Node.js `>=22`. **License:** Apache-2.0. **Breaking note:** integrasi WhatsApp yang menerima webhook multi-message harus menggunakan `bridge.handleBatch()`; `bridge.handle()` tetap memproses satu pesan pertama demi kompatibilitas.

**Batas operasional:** signature verification webhook, kredensial provider, request jaringan, shared idempotency untuk deployment multi-instance, serta hard timeout worker tetap menjadi tanggung jawab aplikasi host. Tes provider lokal memakai fixture/mock; tidak ada klaim bahwa akun provider nyata telah dihubungkan.

## 7.1.0 — Stable · Understanding and Experience Update

### Natural Language Intelligence — perluasan bahasa manusia
- Memperluas database leksikal Indonesia dan English dengan variasi ejaan/typo yang dibatasi token, sinonim domain, dan pola kalimat untuk gerak proyektil, energi kinetik, KCL, serta KVL.
- Menambahkan normalisasi chat shorthand yang konservatif, termasuk `itungin`, `tambahin`, `kaliin`, `plz`, dan typo umum `calcluate`, tanpa mengganti substring di dalam kata lain.
- Memperluas ekstraksi narasi gerak dan energi kinetik untuk kata kerja sehari-hari seperti `meluncur`, `melempar`, `tossed`, dan `released`, tetap meminta klarifikasi ketika nilai wajib tidak ada atau ambigu.
- Memperluas pengenalan narasi KCL/KVL dan menambah validasi lintas-referensi agar frasa database tidak mengarah ke intent yang bertabrakan.
- Menambah regresi bilingual untuk alias percakapan, normalisasi typo, satuan, serta anti-salah-routing.

### Anti-wrong-routing and intent safety
- Menambahkan pemindaian quantity-first untuk angka bersatuan dan pemeriksaan dimensi agar kecepatan/sudut tidak diterima sebagai parameter geometri atau data statistik mentah.
- Memperluas pengenalan narasi proyektil Bahasa Indonesia, termasuk kata kerja `ditendang`, dan memperbaiki dua pola salah-routing proyektil.
- Menambahkan pengisian slot soal gerak lurus berbasis satuan untuk kecepatan/waktu serta pelindung agar kalimat bebas yang tidak dikenali tidak dipaksa menjadi ekspresi variabel.
- Memisahkan `Interpretation Match` dari status verifikasi aritmetika, dan menambahkan bukti keyword, unit, pola, serta margin kandidat pada hasil router.
- Menambahkan tes negatif anti-salah-routing dan audit benchmark yang menerima klarifikasi lokal spesifik sebagai hasil aman.

### Interactive TUI Control Center
- Memisahkan sorotan halaman di panel navigasi dari halaman aktif pada panel kontrol; halaman baru hanya dimuat setelah `Enter`.
- Memindahkan fokus ke panel kanan setelah konfirmasi, menyediakan perpindahan panel melalui panah horizontal/`Tab`, dan mempertahankan posisi kontrol per halaman selama sesi.
- Menambahkan toggle tervalidasi untuk AI Brain, AI tools internal, modul, dan Metrics melalui `CalcDashboard.setSetting()`.
- Menampilkan penolakan saat perubahan akan menonaktifkan modul terakhir tanpa mengubah konfigurasi tersimpan.
- Menyelaraskan renderer lebar/sempit dan panduan teknis dashboard dengan pemetaan tombol aktual.

### Interactive TUI Control Center
- Memisahkan sorotan halaman di panel navigasi dari halaman aktif pada panel kontrol; halaman baru hanya dimuat setelah `Enter`.
- Memindahkan fokus ke panel kanan setelah konfirmasi, menyediakan perpindahan panel melalui panah horizontal/`Tab`, dan mempertahankan posisi kontrol per halaman selama sesi.
- Menambahkan toggle tervalidasi untuk AI Brain, AI tools internal, modul, dan Metrics melalui `CalcDashboard.setSetting()`.
- Menampilkan penolakan saat perubahan akan menonaktifkan modul terakhir tanpa mengubah konfigurasi tersimpan.
- Menyelaraskan renderer lebar/sempit dan panduan teknis dashboard dengan pemetaan tombol aktual.

### Calculation Experience 2.0
- Menambahkan `run.experience` sebagai envelope penjelasan delapan tahap tanpa menghapus kontrak `run.final` dan `run.reasoning` yang sudah ada.
- Menyajikan problem recognition, variable detection, formula selection, unit trace yang tersedia, calculation process, result verification, final answer, dan explanation.
- Menampilkan delapan tahap pada hasil interaktif satu segmen dan mode batch `--langkah`; perhitungan multi-segmen tetap memakai trace setiap segmen.
- Menandai verifikasi yang tidak tersedia sebagai `UNVERIFIED`; report tidak mengarang status, faktor konversi, maupun variabel.

### Quality and release hardening
- Menambahkan regresi bilingual Stage 2–5 untuk projectile motion, kinetic energy dengan konversi SI, pemeriksaan KCL/KVL, dan input yang wajib meminta klarifikasi.
- Menambahkan tes kualitas penyimpanan untuk allowlist schema, prototype pollution, depth/map limits, dan atomic rejection atas impor berbahaya.
- Menambahkan `npm run quality:check` untuk menjalankan regresi 7.1, suite penuh, syntax, dataset/diversity, quick benchmark, observasi performa/memori, dan pemeriksaan paket rilis 7.1.0.
- Menambahkan `npm run perf:audit` untuk merekam p50/p95/max latency dan delta RSS/heap pada lima jalur kalkulasi representatif; hasil observasional tidak memakai ambang waktu lintas mesin.
- Menambahkan pengenalan pola narasi proyektil yang memerlukan gabungan kata kerja peluncuran, label kecepatan atau satuan kecepatan yang didukung, dan sudut; memperbaiki fall-through ke interpretasi statistik pada pola tersebut. Menormalkan residu floating-point sangat kecil di sekitar resonansi seri RLC ideal.
- Menyinkronkan `package.json`, `package-lock.json`, dan banner CLI ke versi stabil `7.1.0`.


## 7.0.1 — Stable

### Metadata paket dan kompatibilitas
- Menyinkronkan versi `package.json`, `package-lock.json`, dan banner CLI ke metadata patch `7.0.1`.
- Mempertahankan persyaratan Node.js `>=22`, format CommonJS, dan tanpa dependensi runtime pihak ketiga baru.
- Pada saat patch 7.0.1 disiapkan, perubahan pada branch `v7.1-dev` masih terpisah dan belum dinyatakan sebagai rilis stabil; perubahan tersebut kemudian dipromosikan pada catatan rilis 7.1.0 di atas.

**Status publikasi:** pembaruan metadata dan quality gate telah disiapkan pada worktree lokal; belum ada tag rilis, publikasi NPM, atau deployment yang dilakukan.


## 7.0.0 — Stable · Bug Slasher Update

### Parser dan routing
- Memperbaiki auto-detection permintaan English saat profil bahasa aktif masih Indonesia, tanpa mengubah preferensi bahasa tersimpan; pola geometri seperti `area of a circle` ikut diarahkan ke solver geometri.
- Menangani prefix `system` dan `solve system` sebagai instruksi sistem persamaan, bukan nama variabel.
- Memperbaiki routing pembagi tegangan untuk kapitalisasi `Vin`, `R1`, `R2`, termasuk kalimat `Find voltage output`.
- Memperluas cerita perjalanan English agar kecepatan tetap dikenali meskipun kata `at` dihilangkan.
- Memperbaiki frasa diskon English, termasuk `percent off`, final price, dan cerita harga barang.
- Mengarahkan `Find the derivative of ...` dan `Differentiate implicitly ...` dengan relasi dua variabel ke turunan implisit, sambil membersihkan kata instruksi dari ekspresi.
- Menangani permintaan limit dengan frasa `as x approaches infinity`.
- Mendukung operasi tanggal English dalam urutan `Add 1 month to YYYY-MM-DD` serta bentuk tanggal diikuti operasi.
- Mendukung limit natural-language menuju negatif tak hingga.
- Memperbaiki routing English untuk permutasi, kombinasi, serta peluang satu sisi dadu.

### Kalkulus, simbolik, dan verifikasi
- Menambahkan fallback Simpson untuk integral tentu numerik ketika antiturunan simbolik tidak tersedia.
- Memperjelas validasi integral tentu yang kehilangan batas.
- Menormalkan superskrip Unicode pada interpreter referensi untuk pemeriksaan ekspresi simbolik.
- Memisahkan status verifikasi numerik dari hasil simbolik yang memang tidak memiliki pemeriksa numerik yang cocok.

### Statistik dan satuan
- Menggunakan mean berskala untuk mengurangi overflow pada data dengan magnitudo ekstrem.
- Menghitung hanya statistik yang diminta, agar mean/min/max/median tidak gagal karena total atau varians yang tidak diperlukan.
- Membuat median pasangan angka besar lebih stabil dan menghindari spread-array untuk mencari frekuensi modus.
- Mendukung notasi ilmiah pada input statistik.
- Mendefinisikan konversi `cup` sebagai US customary cup (236,5882365 ml).

### Regresi dan dokumentasi
- Menambahkan `test/modules/bug-slasher.test.js` untuk kasus parser, kalkulus, sistem persamaan, keuangan, elektronika, tanggal, probabilitas, unit, dan statistik.
- Menambahkan `bench/dataset/bug_slasher_7_0.json` dan mewajibkan dataset ini lulus pada `release:check`.
- Memperbaiki audit verifikasi agar setiap input menggunakan state `ans`/variabel bersih dan hasil tidak bergantung pada urutan dataset.
- Menambahkan katalog 22 modul pada `catalog.md`.
- Menulis ulang README untuk Z-CALC 7.0 Math/Science/Electronics Solver Module dan panduan instalasi/pemeriksaan Termux.
- Menyinkronkan metadata paket dan lockfile ke versi 7.0.0.


## 6.3.0 — Stable

### Perbaikan kalkulus
- Menerima batas integral ringkas (`integral 0 5 x^2 dx`) dan batas konstanta `pi`, `tau`, serta `e`.
- Menambahkan antiturunan simbolik `sin(u)^2` dan `cos(u)^2` dengan identitas sudut ganda. Integral tentu tanpa batas kini memberi pesan validasi yang menjelaskan format yang diperlukan.
- Menambahkan limit menuju `+inf`/`-inf` melalui substitusi variabel yang stabil dan memperbaiki sampling limit tak hingga.
- Menambahkan turunan implisit untuk persamaan dua variabel serta ODE linear homogen orde dua dengan koefisien konstan (`a*y'' + b*y' + c*y = 0`).

### Perbaikan bahasa dan domain
- Menghapus kata awalan `sistem` sebelum menghitung jumlah variabel persamaan linear.
- Menormalkan cerita perjalanan berbahasa Inggris menjadi model jarak = kecepatan × waktu.
- Melonggarkan pola diskon agar nominal harga tidak wajib diikuti kata `rupiah`/`rp`.
- Mendukung input pembagi tegangan dengan susunan `tegangan R1=1k R2=2k Vin=12 pembagi` dan suffix `k` sebagai kilo-ohm.

### Dataset dan kualitas
- Menambahkan 10 kasus regresi terkurasi untuk integral, limit, turunan implisit, ODE, sistem persamaan, cerita English, diskon, dan pembagi tegangan.
- Menaikkan batas minimum katalog unik menjadi 16.071 kasus dan menambah tes modul yang mereproduksi laporan bug.

## 6.2.0 — Stabil

### Fase 1 — Stabilisasi Inti
- Metadata paket kini menjadi satu-satunya sumber acuan untuk versi aplikasi.
- Diagnostik runtime melaporkan versi Node.js yang digunakan beserta versi mayor minimum yang didukung.
- Modul kalkulus kini memproses turunan simbolik, integral, dan limit melalui engine kanonis `core/engines/calculus.js`.
- Memperluas integrasi simbolik kanonis untuk ekspresi linear resiprokal, pangkat linear, tangen, dan bentuk akar kuadrat linear.
- Menonaktifkan penetapan kata sandi dashboard secara inline; kata sandi wajib dimasukkan melalui input interaktif tersembunyi.

### Fase 2 — Dashboard dan Penyimpanan
- Menambahkan pengaturan awal (first-run setup) untuk bahasa, format angka, mode sudut, dan tema terminal.
- Menambahkan diagnostik sistem melalui `calc-dashboard doctor [--full]`, mencakup pemeriksaan format angka, mode sudut, tema terminal, keamanan direktori cadangan, dan berkas cadangan yang tidak valid.
- Menambahkan pencadangan/ekspor data pengguna yang portabel, daftar cadangan, pratinjau, verifikasi checksum, dan pemulihan dengan konfirmasi.
- Cadangan portabel menyamarkan API key, kata sandi, secret, kredensial, private key, dan field token generik. Snapshot rollback hanya disimpan secara lokal, mempertahankan database sebelum pemulihan secara utuh, serta menggunakan izin akses privat (10 snapshot terakhir dipertahankan).
- Opsi `--merge` kini menggabungkan data settings/variables/session secara rekursif dan menambahkan entri history/recent yang unik sesuai batas yang dikonfigurasi.

### Fase 3 — Engine dan Kualitas
- Menambahkan dataset rilis dwibahasa berisi 21 kasus terkurasi yang mencakup aritmetika, aljabar, statistik, geometri, fisika, elektronika, dan kalkulus.
- Menambahkan pengujian berbasis properti yang deterministik untuk identitas aritmetika, trigonometri derajat, turunan simbolik, integrasi kubik, dan invarian invers matriks.
- Menambahkan validasi sintaks JavaScript untuk seluruh proyek serta perintah pengujian kualitas khusus.

### Fase 4 — Gerbang Rilis Stabil
- Memperluas validasi CI dan rilis berbasis tag ke Node.js 22, 24, dan 26.
- CI kini menjalankan pemeriksaan sintaks, seluruh pengujian otomatis, validasi dataset, benchmark penuh dan terkurasi, pemeriksaan lintas jalur, golden test, verifikasi independen, serta pemeriksaan paket rilis.
- Alur rilis menunggu seluruh pemeriksaan matriks Node.js selesai, kemudian membuat artefak NPM dan ZIP kode sumber dari Git archive yang bersih, disertai checksum SHA-256.
- Arsip kode sumber mengecualikan seluruh berkas di `storage/data/`, termasuk database lokal, cadangan, kredensial, dan materi training yang diimpor.

### Perbaikan Hasil Audit Fase 1–2
- Menonaktifkan argumen API key AI secara inline. Kredensial hanya dimasukkan melalui prompt terminal tersembunyi, dan input inline yang tidak sengaja dihapus dari riwayat readline. Panjang API key dibatasi sesuai ukuran yang diterima pembaca aman.
- Instalasi npm baru dan global kini menyimpan data lokal di `~/.zcalc/data` (atau direktori home setara pada platform terkait), bukan di dalam direktori paket. Checkout sumber yang sudah memiliki berkas reguler `storage/data/database.json` tetap menggunakan lokasi tersebut. `ZCALC_DATA_DIR` tetap menjadi override eksplisit.
- Memperbaiki `doctor` agar menegakkan versi minimum Node.js 22+ dan melaporkan berkas API key yang tidak valid atau berupa symlink tanpa mengalami crash.
- Mencegah mutasi prototype saat penyamaran secret pada cadangan dan penggabungan database bertingkat.
- Menolak direktori cadangan berupa symlink dan membuka direktori privat tanpa mengikuti symlink pada komponen akhir.
- Mempertahankan field lokal yang berisi secret pada snapshot rollback, sementara ekspor portabel tetap disamarkan.
- Memperbaiki diagnostik yang sebelumnya meloloskan format angka, mode sudut, tema, atau cadangan data pengguna yang rusak. Daftar cadangan kini memvalidasi skema dan checksum.
- Mengisolasi penyimpanan pengujian integrasi CLI di direktori sementara agar pengujian CI tidak menulis database pengguna ke dalam checkout.

### Audit Keamanan Akhir Seluruh Proyek
- Memperketat allowlist skema untuk envelope cadangan data pengguna portabel dan manifest Integrity Guardian sebelum kanonikalisasi checksum/HMAC/signature. Field asing bertingkat ditolak sebelum penelusuran rekursif.
- Membatasi body respons provider AI native hingga 2 MiB dengan pembacaan streaming, mencatat jumlah byte sebelum penolakan, dan meringkas metadata galat upstream yang tidak tepercaya tanpa serialisasi rekursif.
- Menambahkan cakupan regresi untuk injeksi payload/manifest bertingkat dan respons provider berukuran berlebih, tanpa dependensi runtime baru.

### Catatan Rilis
- Runtime minimum tetap Node.js 22.
- Cadangan kode sumber tepercaya tetap terpisah dari cadangan data pengguna.
- Checksum SHA-256 data pengguna mendeteksi perubahan yang tidak disengaja, tetapi bukan tanda tangan digital atau bukti asal data.

---

## 6.2.0-alpha.1 — Calc Dashboard Control Center

- **Calc Dashboard CLI:** panel terminal futuristik yang menampilkan status Core, Modules, AI Brain, Storage, tool/plugin AI, memori runtime, Merkle root, penggunaan token, jumlah permintaan, byte body TX/RX, permintaan gagal, dan latensi rata-rata.
- **Akun operator lokal:** `setusn:\"nama\"`, `setpw`, dan `calc-dashboard login`. Kata sandi disimpan menggunakan scrypt (`N=32768, r=8, p=1`) dengan salt acak, mode berkas `0600` dan folder `0700` pada POSIX, input tersembunyi untuk `setpw`, constant-time comparison, serta penguncian setelah lima kali gagal.
- **Pengaturan sistem CLI:** pengaktifan AI, provider, model, max tokens, timeout, tema, metrics, interval pemantauan Guardian, aktivasi/nonaktivasi modul, serta tool/plugin AI internal.
- **Telemetri AI:** penggunaan token dari metadata provider serta byte body permintaan/respons dan latensi diukur pada lapisan HTTP provider. Metrics lokal tidak menyimpan prompt, isi soal, teks respons, atau API key.
- **Merkle Integrity:** Merkle root deterministik mengikat path, ukuran, dan SHA-256 setiap berkas. Root ditampilkan oleh Guardian/Calc Dashboard dan disertakan dalam baseline bertanda tangan.
- **Pemantauan runtime:** `calc-dashboard watch` memeriksa Guardian secara berkala, memantau RSS/heap/uptime, mencatat peringatan, dan dapat dihentikan dengan Ctrl+C tanpa keluar dari Z-CALC.
- **Security Event Logger:** metadata login, konfigurasi, peringatan Guardian, dan pencadangan dicatat ke JSONL lokal dengan izin terbatas, tanpa menyimpan kredensial.
- **Trusted Backup Manager:** membuat, mendaftar, dan memverifikasi snapshot kode sumber dengan mengecualikan secret runtime, `.env`, private key, log, cache, dan folder dependensi. Manifest cadangan dilindungi HMAC-SHA256; pemulihan kode sumber tidak dilakukan secara otomatis.
- **Perbaikan dan penguatan keamanan:** telemetri provider tetap kompatibel dengan adapter Fetch yang hanya menyediakan `json()`; input kata sandi tersembunyi dikeluarkan dari riwayat readline; berkas auth/metrics/audit/backup menolak symlink dengan pemeriksaan berkas yang lebih ketat; kehilangan kunci cadangan kini menghasilkan galat, bukan membuat kunci tepercaya pengganti secara diam-diam.
- **Regresi:** menambahkan pengujian integrasi untuk autentikasi, password hashing, penguncian, metrics, audit, determinisme Merkle, manipulasi cadangan, dan pencatatan trafik provider.
- **Keterbatasan alpha:** plugin pihak ketiga belum dapat diinstal; pengaturan plugin hanya mencakup tool AI internal yang terdaftar. Trafik tidak mencakup seluruh jaringan perangkat, penggunaan token bergantung pada metadata provider, cadangan tidak dipulihkan otomatis, dan kunci HMAC lokal perlu dicadangkan secara offline.

## 6.1.0-alpha.1 — Penguatan Guardian

- Menambahkan external trusted manifest head di direktori kunci di luar proyek untuk mendeteksi penggantian atau pemunduran manifest.
- Manifest kini memuat nomor generasi dan hash manifest sebelumnya, serta tetap dapat membaca manifest V6.0 yang belum memiliki metadata generasi.
- Menambahkan `guardian restore-manifest` untuk memulihkan metadata manifest dari trusted head. Kode sumber tidak pernah dipulihkan secara otomatis.
- `guardian status` kini menjalankan validasi signature dan pemeriksaan integritas, tidak hanya membaca metadata.
- Menambahkan `guardian watch --interval <detik>` dan keluaran verifikasi JSON (`guardian verify --json`).
- Memperkuat pembacaan berkas kunci/manifest dengan descriptor `O_NOFOLLOW` (jika tersedia) serta pemeriksaan identitas inode, ukuran, dan perubahan metadata.
- Memperketat validasi path manifest lintas platform dan memastikan root pemindaian bukan symlink.
- Memperbaiki status yang dapat terlihat siap meskipun signature belum diverifikasi, menambahkan deteksi manifest lama/replay yang belum tersedia di 6.0, dan menolak symlink pada pemeriksaan berkas trust.

## 6.0.0-alpha.1 — Integrity Guardian dan Baseline Bertanda Tangan

- **Integrity Guardian:** menambahkan inventaris SHA-256 untuk kode sumber, core, modul, konfigurasi, dokumentasi, dataset, integrasi, dan test suite. Perubahan konten, berkas hilang, dan berkas baru ditandai secara terpisah.
- **Tanda tangan manifest:** manifest ditandatangani dengan Ed25519 dan verifikasinya memerlukan trust key eksternal. Secara default, kunci privat/publik disimpan di `~/.zcalc/guardian` (di luar source tree), dan private key dibuat dengan izin `0600` pada POSIX.
- **Pemindaian defensif:** berkas diproses secara streaming; symlink ditolak, perubahan berkas selama pemindaian dideteksi, path manifest divalidasi, serta batas jumlah dan ukuran berkas diterapkan. Data runtime, kredensial, log, cache, dan manifest dikecualikan.
- **CLI baru:** `guardian init`, `keygen`, `baseline`, `verify`, `status`, dan `help`, tersedia melalui CLI one-shot dan prompt interaktif.
- **Pengujian regresi:** mencakup baseline valid, modifikasi berkas, berkas hilang/baru, signature tidak valid, symlink, izin kunci/no-overwrite, dan CLI end-to-end.
- **Versi:** dinaikkan ke `6.0.0-alpha.1`; tetap CommonJS, Node.js >= 22, tanpa dependensi eksternal baru.

## 5.1.0-beta.2 — Utilitas Hash, Penguatan Core, dan Integrasi

- **Toolkit hash:** `utils/hash.js` menyediakan SHA-256 (default), SHA-384/SHA-512, SHA-3, BLAKE2b-512 (sesuai dukungan runtime), hashing berkas secara streaming, verifikasi checksum constant-time, serta HMAC beserta verifikasinya. MD5/SHA-1 ditolak sebagai checksum keamanan.
- **Integrasi terminal:** menambahkan `hash text`, `hash file`, `hash verify`, dan `hash algorithms`. Perintah didokumentasikan di README dan pusat bantuan, serta tersedia untuk CLI one-shot dan prompt interaktif.
- **Penyimpanan atomik:** opsi `overwrite:false` kini di-commit dengan hard link eksklusif atomik, menutup celah race condition dan kasus dangling symlink yang sebelumnya lolos dari `existsSync()`.
- **Penyimpanan secret AI:** berkas sementara API key menggunakan nama acak dan `open(..., 'wx')`, di-fsync, lalu di-rename secara atomik. Direktori AI diperketat ke mode privat.
- **Integrasi tool AI:** registry menolak nama tool provider yang bertabrakan setelah normalisasi (misalnya titik dan underscore yang sama-sama diubah menjadi underscore).
- **Pengujian regresi:** menambahkan pengujian hash teks/berkas/HMAC, verifikasi checksum, pemanggilan CLI, atomic no-clobber, berkas API key privat, dan tabrakan nama tool.
- **Kompatibilitas:** tetap CommonJS, Node.js >= 22, tanpa dependensi eksternal.

## 5.1.0-beta.1 — AI Brain Bahasa Inggris, Fisika/Elektronika, dan Node.js LTS

- **AI Brain dwibahasa:** prompt sistem, fallback JSON, konteks riwayat eksplisit, klarifikasi, penanda `NOT_SUPPORTED`, dan galat lokal mendukung bahasa Inggris saat `lang:en` aktif. Pesan CLI untuk pengaturan, status, log, dan uji koneksi AI juga mengikuti bahasa aktif.
- **Routing bahasa Inggris:** istilah `inductive reactance`, `capacitive reactance`, `resonant frequency`, impedansi RLC, dan kombinasi kapasitor kini diarahkan ke modul elektronika; sebelumnya dapat salah masuk ke jalur fisika. Field `fluid density` tidak lagi diduplikasi sebagai density umum.
- **Peningkatan fisika:** menambahkan atau memperluas tekanan hidrostatis, gaya apung, kecepatan gelombang, panjang gelombang, kecepatan akhir, perpindahan dengan percepatan konstan, impuls, dan konversi massa jenis. Besar gaya Hooke kini dinyatakan eksplisit sebagai `|F| = k|x|`, dengan catatan bahwa arah gaya berlawanan dengan simpangan.
- **Peningkatan elektronika:** menambahkan kapasitansi dua kapasitor seri/paralel, reaktansi induktif/kapasitif, resonansi LC ideal, impedansi seri RLC, serta satuan induktansi dan frekuensi yang lebih luas. Memperbaiki perhitungan frekuensi dari periode.
- **Perbaikan dan pengujian regresi:** validasi field besaran kini mengenali label multikata seperti `panjang gelombang` setelah parameter frekuensi. Verifikasi Hooke menggunakan magnitudo yang sama dengan nilai yang dilaporkan.
- **Node.js:** baseline runtime minimum dinaikkan ke Node.js 22; `.nvmrc` memilih Node.js 26.14.0 LTS sebagai versi utama yang direkomendasikan. Tidak ada dependensi eksternal baru.
- **Dataset bahasa Inggris:** menambahkan 14 kasus benchmark fisika/elektronika, termasuk pengujian ejaan satuan lengkap seperti `millihenry`, `microhenry`, dan `hertz`.
- **Validasi:** seluruh suite unit/integrasi/stress dijalankan pada Node.js v22.16.0. Runtime Node 26.14.0 menjadi target `.nvmrc` dan CI, tetapi tidak tersedia di lingkungan audit lokal.

## Belum Dirilis — Audit Stabilitas: Bahasa, Fisika/Elektronika, dan Penyimpanan

- **Input elektronika:** menambahkan parser daftar resistor bersama untuk `ohm`, `Ω`, `Ω`, dan bentuk berprefiks SI. Ekspresi seri sederhana seperti `1ohm+1ohm`, `1Ω+1Ω`, dan `1 ohm + 1 ohm` kini diarahkan ke modul elektronika, baik dalam bahasa Inggris maupun Indonesia.
- **Fisika/elektronika bahasa Inggris:** memperluas pemahaman bahasa alami untuk perubahan kecepatan, usaha, kalor, rangkaian resistor, serta nama dan singkatan satuan umum, termasuk notasi lengkap “meters per second squared” dan mikrogram. Satuan akhir yang tidak dikenal seperti `parsecs` kini ditolak, tidak lagi diabaikan secara diam-diam.
- **Satuan fisika:** memperluas konversi untuk pound/ounce, mile/feet/inch, mph, lbf/dyn, satuan luas/volume, satuan energi, selisih suhu, dan notasi kalor jenis.
- **Keluaran bahasa Inggris:** lokalisasi frasa kini mencocokkan kata/frasa utuh sehingga mencegah kerusakan substring seperti `Hasilnya` → `Resultnya` dan `daring` → `ofng`.
- **Keamanan database:** impor objek parsial dinormalisasi menjadi root database lengkap, root JSON non-objek ditolak, dan batas ukuran berkas ditegakkan sebelum penulisan atomik. Hal ini mencegah database berhasil disimpan tetapi ditolak saat aplikasi dijalankan kembali.
- **Leksikon bahasa Inggris:** mempertahankan dan memperluas pola kenaikan/penurunan persentase; set regresi bahasa Inggris diperluas menjadi 135 kasus dengan 132 pola berbeda.
- **Pengujian regresi:** menambahkan pengujian untuk sintaks resistor, narasi dan satuan fisika, penolakan satuan tak dikenal, batas lokalisasi keluaran, impor database parsial, dan rollback penulisan berukuran berlebih.

## Belum Dirilis Sebelumnya — Leksikon Bahasa Inggris

- Menambahkan database pola `language/lexicon.en.js` untuk kalimat bahasa Inggris serta dukungan bentuk jamak satuan bahasa Inggris pada `konversi`.
- Memperbaiki: variabel `a` terhapus dalam mode bahasa Inggris, hasil `integral ... from .. to ..` yang salah, `1,000` yang terbaca sebagai 1, serta \"to the power of\" dan \"interest\" yang salah diarahkan ke modul fisika.

## 5.0.0-alpha.1 — Peningkatan Intelligence dan Solver

- Menambahkan Dual Language Routing System (`lang:id` dan `lang:en`) dengan pilihan yang tersimpan dan bahasa Indonesia sebagai default.
- Menambahkan normalizer bahasa Inggris deterministik yang memetakan input yang didukung ke kosakata perintah kanonis.
- `core/router.js`, modul domain, engine perhitungan, dan verifikasi tetap digunakan bersama tanpa duplikasi modul khusus bahasa Inggris.
- Menambahkan lokalisasi label keluaran serta dokumentasi perintah/bantuan dalam bahasa Inggris.
- Menambahkan 120 data benchmark bahasa Inggris dengan 117 pola input berbeda, serta pengujian regresi untuk pemilihan bahasa, persistensi, paritas, dan routing domain.
- Implementasi dan konfigurasi AI Brain tidak diubah; AI tetap bersifat opsional dan tidak digunakan untuk perhitungan numerik.
- Rilis ini merupakan milestone alpha untuk routing dwibahasa. Planner yang lebih luas, grafik eksekusi lintas modul, dan penelusuran langkah yang diperluas direncanakan untuk pengembangan V5.0 berikutnya.

## 4.5.5 — Pusat Bantuan Terminal dan Panduan 22 Modul
- **Pusat bantuan layar penuh:** `help`, `bantuan`, `contoh`, dan `?` membuka alternate screen khusus dengan navigasi panah, Page Up/Down, Home/End, serta Ctrl+C untuk kembali ke prompt.
- **Panduan per modul:** seluruh 22 modul dilengkapi cara penulisan soal, contoh input siap salin, serta catatan parameter atau batas dukungan. Modul yang ditambahkan kemudian tetap menampilkan panduan minimum dari metadata registry.
- **Panduan input umum:** menjelaskan penulisan ekspresi, label besaran `nama=nilai satuan`, format angka, prefiks SI, variabel, fungsi, dan operasi berantai dalam satu tempat.
- **AI Brain:** menambahkan penjelasan bahwa bahasa bebas memerlukan provider/model/API key yang telah dikonfigurasi. AI menerjemahkan maksud pengguna lalu memanggil `calculator.solve`, sedangkan hasil hitung tetap berasal dari engine lokal. Disertakan perintah konfigurasi, pengujian, dan aktivasi, serta peringatan untuk menjaga API key.
- **Keamanan terminal:** layar bantuan memulihkan alternate screen dan kursor, lalu mengembalikan kontrol ke readline. Pada mode non-TTY, bantuan dicetak statis tanpa menunggu input.
- **Kompatibilitas AI:** enam berkas di `ai/` tidak diubah; provider, model, strategi pemilihan model, dan kebijakan token dipertahankan.
- Pengujian regresi memvalidasi 22 panduan, 85 contoh input, tata letak frame, bantuan CLI, dan sesi TTY Ctrl+C → prompt → kalkulasi (uji terminal PTY manual).

## 4.5.4 — Verifikasi Domain, Bahasa Alami, dan Klasifikasi Peluang
- **Verifikasi domain diperluas:** tersedia referensi independen untuk statistik, probabilitas, geometri, soal cerita, operasi bilangan diskret, konversi satuan, kalender, anuitas, trigonometri, matriks, tabel fungsi, dan ekuivalensi polinomial kuadrat. Kasus tanpa pemeriksaan yang sah tidak dipaksakan menjadi `VERIFIED`.
- **Peluang bersyarat:** frasa `peluang A dengan syarat B` kini menggunakan rumus `P(A|B)=P(A∩B)/P(B)`, bukan peluang sederhana yang kebetulan dapat menghasilkan rasio numerik sama.
- **Peluang berbasis jumlah:** bentuk `Dari 40 tiket, 9 merupakan tiket hadiah` dan `9 dari 40 tiket adalah hadiah` kini mengurai jumlah total dan kejadian yang diharapkan dengan urutan yang benar.
- **Input ambigu:** peluang sederhana menolak parameter berlebih. Binomial, binomial-CDF, normal, normal-PDF, kejadian independen, dan bersyarat mewajibkan jumlah parameter yang tepat agar angka tambahan tidak diabaikan secara diam-diam.
- **Dataset bahasa alami:** menambahkan 17 kasus regresi untuk statistik, probabilitas, geometri, dan cicilan tanpa bunga. Seluruhnya lulus melalui pipeline utama.
- **Audit berurutan:** pengujian audit menggunakan seluruh korpus karena beberapa golden test sengaja bergantung pada definisi fungsi dari langkah sebelumnya, sehingga sampling acak dapat melewatkan prasyarat.
- **AI:** konfigurasi, model, provider, dan token AI tidak diubah.
- Pengujian baru mencakup rumus peluang bersyarat, urutan jumlah tiket, parameter ambigu, dan hasil verifikasi pada pipeline.

## 4.5.3 — Audit Lanjutan, Integer Eksak, dan Validasi Input
- **Ketepatan prefiks SI:** parser besaran membedakan mili dan mega berdasarkan kapitalisasi (`mΩ`/`MΩ`, `mV`/`MV`, `mHz`/`MHz`) serta menerima variasi simbol mikro dan omega tanpa menyamakan skala.
- **Dimensi fisika:** setiap parameter hanya menerima satuan sesuai dimensinya; massa tidak menerima meter, gaya tidak menerima kilogram, dan frekuensi tidak menerima satuan periode.
- **Input tidak valid:** sufiks satuan tak dikenal dan format angka rusak kini ditolak, tidak dipotong atau dihitung dengan faktor 1. Konvensi titik desimal, koma desimal, dan pemisah ribuan didokumentasikan secara konsisten.
- **Hukum Ohm/resistor:** perhitungan dengan tiga parameter menguji residual secara relatif; resistor paralel dan pembagi tegangan menggunakan bentuk numerik yang lebih stabil. Resistor seri LED menolak tegangan sumber yang sama dengan tegangan maju karena akan menghasilkan resistor bernilai nol.
- **Penyimpanan:** penulisan database atomik disertai cadangan, mode privat, batas ukuran impor, validasi kedalaman/struktur, dan penolakan kunci prototype pollution. Pencarian variabel, pengaturan, sesi, dan database hanya membaca properti milik sendiri.
- **Nama bawaan:** nama variabel dan fungsi bawaan dicadangkan secara konsisten; kunci settings/session divalidasi.
- **BigInt lintas modul:** FPB/KPK, kombinasi/permutasi, dan sisa pembagian mempertahankan integer besar hingga keluaran CLI tanpa konversi diam-diam ke `Number`.
- **Argumen diskret ketat:** FPB, KPK, kombinasi, dan permutasi mewajibkan tepat dua integer; input desimal tidak dipecah menjadi beberapa integer. Pemisah ribuan mengikuti locale (`1.000` dalam mode Indonesia).
- **Database lama:** izin akses berkas database yang sudah ada diperketat saat dibaca, sehingga mode privat juga berlaku pada berkas lama.
- **Registry fungsi:** evaluator hanya memanggil fungsi dari registry yang diizinkan; nama warisan seperti `toString`/`constructor` tidak dapat dipanggil sebagai fungsi kalkulator.
- **Batas elektronika:** kalkulator resistor LED menolak kondisi tegangan sumber sama dengan tegangan maju karena menghasilkan resistor 0 Ω.
- **AI:** provider, model, pemilihan model, dan konfigurasi token tidak diubah.
- Menambahkan pengujian regresi untuk prefiks SI, satuan tak dikenal, batas dimensi, sudut 90°, residual Hukum Ohm, prototype pollution, dan properti warisan JavaScript.

## 4.5.2 — Easter Egg Terminal dan Ketahanan Input Interaktif
- **Easter egg `gua - dia`:** menampilkan animasi hujan emotikon `:(` dan kotak pesan khusus dengan tata letak yang menyesuaikan ukuran terminal.
- **Kontrol keluar:** Ctrl+C menghentikan animasi serta memulihkan layar, kursor, dan prompt. Input lain selama animasi tidak diteruskan sebagai soal.
- **Mode non-TTY:** pipe/CI tidak masuk ke mode animasi yang menunggu input, melainkan menampilkan fallback statis lalu melanjutkan atau keluar secara normal.
- **Terminal one-shot:** pemicu juga didukung sebagai argumen CLI pada TTY.
- **Batas input:** input satu baris dan blok multibaris yang melebihi 4.096 karakter ditolak, tidak lagi dipotong secara diam-diam. Klarifikasi AI yang tertunda dipertahankan jika blok baru ditolak.
- **Argumen CLI:** opsi `-f` dan `-o` tanpa path kini gagal dengan kode keluar dan petunjuk yang jelas.
- **Pemulihan terminal:** layar dan kursor juga dipulihkan saat stream ditutup atau proses menerima SIGTERM. Kegagalan startup/runtime ditangani secara eksplisit.
- **Ketahanan runtime:** penolakan async saat startup/runtime ditangani agar tidak menjadi unhandled rejection.
- Pengujian baru mencakup pencocokan pemicu secara persis, ukuran terminal sempit/lebar, rendering animasi, siklus Ctrl+C, pemulihan alternate screen, dan fallback non-TTY.
- Enam berkas `ai/` tidak diubah; konfigurasi model, provider, dan token tetap sama dengan 4.5.1.

## 4.5.1 — Perbaikan Audit dan Verifikasi Soal Cerita
- **Adapter legacy:** satuan gabungan (`km/jam`, `liter/menit`, dan bentuk laju lainnya) dinormalisasi sebelum satuan tunggal dihapus, sehingga operator `/` tidak tertinggal dan merusak ekspresi verifier.
- **Persentase:** verifier menggunakan rumus yang sesuai dengan nilai akhir untuk kerugian/penurunan (nilai absolut), diskon, dan perubahan persentase. Jawaban benar tidak lagi ditandai `FAILED` akibat tanda pada hasil antara.
- **Skala peta:** substitusi verifikasi kini menyertakan konversi cm ke km (`/100000`) agar nilai akhir diuji dalam satuan yang sama.
- **Debit:** waktu diverifikasi sebagai volume/debit tanpa kesalahan parsing satuan `liter/menit`.
- **Audit penuh:** dari 16.015 input, 13.499 `VERIFIED`, 2.458 `TANPA-VERIFIKASI`, dan 58 `EXPECTED-ERROR`, tanpa `FAILED`, `INCOMPLETE`, atau `APPROXIMATE`.
- **AI:** strategi model/provider, konfigurasi token, dan pemilihan model tidak diubah.
- Menambahkan pengujian regresi untuk normalisasi satuan majemuk dan empat kelompok soal cerita di atas.

## 4.5.0 — Verifikasi Independen, Stress Test, Fisika, Elektronika, dan Tema Halloween
- **Independent Verification Engine:** implementasi referensi dipisahkan ke `core/engines/independent_verifier.js`, dengan `core/answer_verifier.js` tetap sebagai entry point kompatibilitas. Evaluasi numerik, substitusi akar/sistem persamaan, serta sampling turunan dan integral menggunakan interpreter AST referensi, bukan evaluator utama. Residual sistem linear dinormalisasi terhadap skala matriks dan solusi.
- **Stress testing matematis:** suite deterministik untuk 201 ekspresi beserta mutasi jawaban, matriks berskala `1e-14` hingga `1e14`, invers, determinan, batas BigInt, domain, dan singularitas. Jalankan dengan `npm run test:stress`.
- **Tema Halloween:** palet oranye, ungu, dan hijau lendir dengan kontras teks yang terjaga; dipilih melalui `theme halloween` / `theme helloween` atau `--theme=halloween` dan disimpan sebagai preferensi terminal.
- **Modul Fisika:** gerak (kecepatan, jarak, waktu, percepatan), gaya, berat, energi kinetik/potensial, momentum, usaha, daya, massa jenis, tekanan, kalor, frekuensi, gaya sentripetal, dan hukum Hooke. Mengenali satuan SI umum beserta konversi dasar; gravitasi default `9,80665 m/s²`.
- **Modul Elektronika:** hukum Ohm, daya listrik, resistor seri/paralel, pembagi tegangan, muatan, energi kapasitor, konstanta waktu RC, dan resistor LED. Menggunakan model komponen/rangkaian ideal, bukan simulator SPICE.
- **Verifikasi domain:** hasil fisika/elektronika menyertakan rumus numerik yang diperiksa ulang oleh interpreter independen. Input atau jenis rumus yang tidak didukung dinyatakan gagal atau tidak lengkap secara eksplisit.
- **AI:** strategi pemilihan model, batas token, tool, dan konfigurasi provider tidak diubah. Pengguna tetap menentukan model dan provider sesuai kebutuhan.
- Menambahkan pengujian modul dan stress test; versi paket dan CLI dinaikkan ke `4.5.0`.

## 4.4.2 — Numerik, Verifikasi, Privasi, dan Efisiensi AI
- **Limit numerik:** memeriksa kedua sisi dan tiga fase skala langkah untuk mengurangi aliasing pada fungsi osilatif/log-periodik. Hasil yang tidak stabil tidak dipaksakan menjadi satu angka. Opsi `side: left|right` tersedia untuk limit satu sisi, dan ekstrapolasi geometrik dibatasi pada urutan sampel yang stabil. Sampling numerik bukan pembuktian matematis formal.
- **Matriks:** pivot dan toleransi dihitung relatif terhadap skala matriks/baris/kolom. Determinan, invers, rank, eliminasi, LU, dan eigenvalue tidak lagi otomatis menganggap matriks bernilai kecil sebagai singular.
- **Decimal/BigInt:** literal desimal dan operasi dasar menggunakan koefisien BigInt agar `0.1 + 0.2` eksak; integer di luar `Number.MAX_SAFE_INTEGER` dipertahankan sebagai BigInt. Memperbaiki `sum`, `mean`, `gcd`, `lcm`, `fact`, `comb`, dan `perm` agar tidak kehilangan digit atau mencampur tipe numerik. Menerapkan batas langkah kombinasi/permutasi. Nilai yang tidak aman diperiksa dengan Number ditandai `INCOMPLETE`, bukan `VERIFIED`.
- **Verifikasi:** evaluasi aritmetika menggunakan evaluator referensi terpisah; bentuk yang belum didukung dinyatakan belum terverifikasi.
- **Efisiensi AI:** memadatkan prompt sistem, memangkas skema tool menjadi `calculator.solve`, dan menurunkan batas default ke 256 token/3 langkah/3 tool call. Model tidak dipanggil ulang setelah tool berhasil, CLI menggunakan hasil engine tanpa menghitung ulang, serta metrik token/permintaan ditampilkan dengan fallback total token jika provider hanya mengirim token input/output.
- **Privasi dan keamanan:** logging nonaktif secara default dan hanya menyimpan metadata. Teks soal, prompt, payload, dan pesan galat mentah dibuang, termasuk saat migrasi log lama. Endpoint HTTP jarak jauh ditolak, HTTPS diwajibkan, dan redirect provider tidak diikuti agar header API key tidak diteruskan.
- **Migrasi:** konfigurasi yang masih menggunakan default 4.4.1 dimigrasikan ke default hemat token dengan logging nonaktif.
- Memperbaiki parser dan formatter agar `round(2.567,2)` tidak salah dibaca atau ditampilkan sebagai `round(2567.2)` maupun bentuk ambigu, dengan tetap mendukung `1.234,56` sebagai format Indonesia di luar argumen fungsi.
- Menambahkan regresi untuk limit dua sisi/satu sisi, desimal eksak, integer besar, agregasi/fungsi bilangan besar, desimal di luar rentang Number, matriks berskala kecil, pemakaian token, dan pembersihan log lama.

## 4.4.1 — Perbaikan Tool AI Brain dan `doctor`
- **Masalah:** `ai test` berhasil, tetapi soal cerita melalui AI gagal dengan `Provider AI menolak permintaan (400): Provider returned error`. Penyebabnya, nama tool `calculator.solve` memuat titik sementara provider (OpenAI/NVIDIA/OpenRouter) hanya menerima `[a-zA-Z0-9_-]`; dua pesan `system` juga ditolak oleh template sebagian model.
- **Perbaikan:** nama tool dikirim sebagai `calculator_solve` (nama internal tetap `calculator.solve`, keduanya dikenali), prompt digabung menjadi satu pesan `system`, `tools: []` tidak lagi dikirim, dan tersedia percobaan ulang tanpa `tool_choice`.
- **Mode teks otomatis (baru):** jika provider tetap menolak tools, AI Brain beralih ke protokol JSON di dalam teks dan mengingatnya untuk model tersebut.
- Pesan galat provider kini memuat alasan asli (`error.metadata.raw` dari OpenRouter).
- **Perintah diagnostik (baru):** `doctor` / `ai doctor` (`doctor offline` tanpa jaringan; juga `node index.js doctor`) memeriksa Node, fetch, folder data, API key, endpoint, model, nama tool, koneksi, dukungan tool calling, dan galat log terakhir.
- **AI hanya berperan sebagai penerjemah.** Teks jawaban AI tidak ditampilkan. AI menerjemahkan soal yang tidak dipahami engine menjadi input matematika lalu memanggil `calculator.solve`; hasil, langkah, dan verifikasi selalu berasal dari engine lokal, ditandai `AI Brain menerjemahkan → …`. Tanpa tool call, hanya satu kalimat pertanyaan klarifikasi yang diteruskan. Setelah tool berhasil, AI tidak dipanggil lagi dan riwayat tidak digandakan.
- Kalimat panjang (>=3 kata) yang gagal diurai (misalnya karena karakter `:` atau \"tidak dapat disederhanakan\") kini diteruskan ke AI; ekspresi pendek yang salah ketik tetap menghasilkan galat lokal.
- Jawaban atas pertanyaan klarifikasi AI kini dihubungkan dengan soal awal (berlaku 2 menit, 1 giliran). AI dilarang menebak nilai; jika diminta menebak, AI bertanya ulang.
- **Tempel multibaris:** baris yang diterima beruntun (jeda <80 ms) digabung. Jika berbentuk satu soal uraian/cerita (ada baris belum selesai, atau berpola (a)/(b)/-/Pertanyaan/Diketahui), seluruhnya dikirim ke AI sebagai satu soal. Daftar ekspresi atau soal yang diakhiri tanda baca per baris tetap diproses satu per satu.
- Untuk soal pembuktian, penurunan rumus, atau uraian, AI membalas `TIDAK_DIDUKUNG: <alasan>` dan CLI menampilkan penolakan lokal.
- Kalimat panjang dengan galat `Token berlebih`, `Ekspresi belum lengkap`, atau kurung juga diteruskan ke AI.
- Terjemahan AI yang ditolak engine karena alasan matematis (misalnya \"tidak ditemukan akar real\") kini ditampilkan sebagai galat asli engine, tanpa percobaan berulang dan tanpa pesan menyesatkan \"AI Brain tidak tersedia\". Kalimat dengan galat `Tanda \"=\" tidak valid` juga diteruskan ke AI.
- **Klarifikasi berantai:** seluruh tanya jawab disimpan bersama soal awal, sehingga rangkaian seperti \"coba tebak\", \"bunga tunggal 12%, 3 tahun\", lalu \"5 juta\" tetap terhubung. `TIDAK_DIDUKUNG` yang sebenarnya berarti data kurang atau permintaan menebak diperlakukan sebagai pertanyaan klarifikasi.
- **Penggunaan riwayat terkendali:** riwayat hasil hanya diberikan ke AI jika soal merujuknya (tadi, barusan, hasil, ans, soal N); selain itu AI tidak boleh memakai angka lama.
- **Tempel tanpa newline di akhir:** baris terakhir yang tertahan di buffer readline ikut digabungkan ke blok multibaris.
- Pesan AI yang tidak memanggil engine kini lebih ramah (\"tidak bisa mengubah ini jadi perhitungan\"), bukan \"AI Brain tidak tersedia\".
- Menambahkan `test/unit/ai-tools.test.js` (server provider tiruan).

## 4.4 — Bahasa Sehari-hari dan Penutupan 202 Celah
- Menambahkan `core/bahasa.js`: mendukung kalimat santai, salah ketik (`di kurang`, `brp`), angka dalam kata (`satu setengah juta`, `seperempat`), `rb/jt/k`, dan bentuk perintah (`kalikan 4 dan 5`, `kurangkan 5 dari 10`).
- Mendukung beberapa soal sekaligus: `1 dikali 6 ,7 di kurang 6` menghasilkan 6 dan 1 (pemisah koma berspasi atau `;`). `6,7` tanpa spasi tetap dibaca sebagai desimal.
- Mendukung operasi berantai dan lanjutan: `12 di tambah 5 terus dikali 3`, lalu `dikali 2`. Catatan \"Dipahami sebagai\" menunjukkan cara kalimat ditafsirkan.
- Menambahkan kelompok soal cerita baru; jika ada angka yang tidak terpakai, engine tidak menebak.
- **Perubahan perilaku:** `1.234` kini dibaca sebagai 1234 (format Indonesia). Untuk desimal gunakan `1,234` atau penulisan di dalam fungsi seperti `round(2.567, 2)`; `angka en` menonaktifkan aturan ini.
- Memperbaiki `berapa persen 25 dari 200` menjadi 12,5 (sebelumnya 50). Langkah berantai tidak lagi menggunakan `ans` lama jika hasil sebelumnya bukan angka.
- Menghapus 202 penanda `known_fail` yang kasusnya sudah benar. Menambahkan `test/unit/bahasa.test.js`.

## 4.3.1 — Perbaikan Peringatan Verifikasi Palsu
- **Masalah:** soal lingkaran dengan \"π = 22/7\" menampilkan `Verifikasi: FAILED` meskipun jawaban 44 cm benar. Kalimat soal yang memuat tanda \"=\" dianggap persamaan lalu diurai sebagai rumus, dan setiap galat internal pemeriksa dilaporkan sebagai FAILED.
- **Perbaikan:** galat milik pemeriksa kini berstatus `INCOMPLETE` (\"tidak dapat dijalankan\"); FAILED hanya untuk jawaban yang benar-benar tidak cocok atau galat domain matematika. Verifikasi persamaan hanya dijalankan jika input memang persamaan.
- Soal berantai (\"… lalu dikurangi 5\") menggunakan verifikasi tahap terakhir (sebelumnya 591 soal dataset berstatus INCOMPLETE dengan galat `Variabel \"ditambah\" belum didefinisikan`).
- Verifikasi turunan menggunakan selisih relatif (sebelumnya 13 turunan berpangkat besar berstatus APPROXIMATE).
- Menambahkan `npm run audit` untuk menjalankan 15 ribu soal beserta kasus golden dan menghitung status verifikasi. Hasil: 7156 VERIFIED, 0 FAILED, 0 INCOMPLETE, 0 APPROXIMATE, sisanya tanpa verifikasi (modul geometri/soal cerita belum memiliki pemeriksa), dengan pengujian penjaga.
- Tampilan: `0,625` (desimal format Indonesia dari soal) tidak lagi diubah menjadi `0.625`.

## 4.3 — Format Indonesia, Langkah Penyelesaian, dan Berkas Hasil
- Angka ditampilkan dalam format Indonesia (`24.000` dan `2,5`), diatur dengan `angka id|en` atau `--angka=en` dan tersimpan antarsesi. Perubahan hanya pada lapisan tampilan; data internal, verifikasi, dan pengujian tetap berformat mesin. Daftar/matriks (`[1.5, 2.5]`) tidak diubah agar tidak ambigu.
- Konteks mata uang tidak ambigu: `24.000 rupiah` / `Rp1.500.000,50` selalu dibaca sebagai ribuan.
- `solve -loc file -langkah` menampilkan rumus, substitusi, langkah, dan verifikasi per soal. CLI: `-f soal.txt -langkah -o hasil.txt`.
- `solve -loc file` otomatis menyimpan `<file>.hasil.txt` (soal lengkap, jawaban, dan langkah jika diminta).
- Catatan: angka hasil seperti `24.000` yang diketik ulang dalam rumus biasa dibaca sebagai 24,0 (titik tunggal = desimal). Gunakan `ans` atau tulis tanpa titik; dalam konteks uang tetap aman.

## 4.2 — Soal Sekolah Bernomor
- Mengaktifkan kembali `solve -loc <file>` (juga `-f`). Mode batch kini memahami berkas bernomor (\"1.  soal\", \"2) soal\"): kalimat yang terpotong ke beberapa baris disambung dan nomor dibuang. Ini memperbaiki galat `Karakter tidak dikenal \".\"`.
- Input: `Rp160.000` → `160.000 rupiah` dan `π` → `pi`; frasa \"hasil dari …\" / \"nilai dari …\" diabaikan; mendukung `nilai x jika …` dan `Jika …, berapakah nilai x`; `5/6 ÷ 2/3` kini dibaca (5/6) ÷ (2/3) (sebelumnya 5/36).
- Jenis soal baru: penyederhanaan pecahan, konversi desimal ↔ pecahan, bagi rata, persen dari jumlah, sisa setelah dipakai, selisih umur, harga proporsional (\"5 kg seharga …, harga 8 kg\"), pulang pergi beberapa hari, pecahan dari kapasitas, serta bangun datar/ruang dalam kalimat (persegi, persegi panjang, segitiga, lingkaran, kubus, balok; keliling/luas/volume, dengan π = 22/7 jika disebutkan).
- Soal \"besar potongannya\" kini mengembalikan nilai potongan, bukan harga akhir.
- Menambahkan `bench/dataset/soal_sekolah_40.json` (40 soal dengan jawaban dihitung manual) dan contoh `bench/contoh/soal_matematika.txt`. Benchmark: 15117/15117.

## 4.1 — Soal Cerita Tambahan
- Menambahkan 11 kelompok soal baru di `modules/soal.js`: sisa uang/kembalian, total belanja, perbandingan (rasio), skala peta (dua arah), persentase kenaikan/penurunan, persentase bagian, kerja bersama, dua kendaraan bertemu, KPK/FPB dalam cerita, dan debit/waktu pengisian bak.
- Angka berformat Indonesia dibaca dengan benar dalam soal cerita: `34.000` = 34000, `3,5` = 3.5.
- Harga ambigu (\"3 buku seharga 8000\") tidak ditebak; engine menanyakan apakah harga per satuan atau keseluruhan.
- Menambahkan `bench/dataset/soal_cerita_tambahan.json`: 25 soal cerita dengan jawaban yang dihitung manual.

## 4.0 (paket 4.0.0) — Fokus Produk

**Arah:** penyelesai soal matematika berbahasa Indonesia. Fitur di luar cakupan tersebut dihapus.

**Dihapus** (±3.100 baris + 40 berkas): seluruh sistem \"training\" (17 berkas: indeks BM25, retriever, feedback/review, quarantine, impor/ekspor, `dataset *`, `cari`, `sumber`), `knowledge/`, plugin, adapter provider, `benchmark/` lama, `audit/`, dataset fisika/kimia/dokumen, serta perintah `numerik` dan `solve -loc`. Dataset soal matematika dipindahkan ke `bench/dataset/` dan hanya digunakan oleh `npm run bench`. Engine numerik dipertahankan untuk verifikasi integral.

**Ditambahkan:**
- Pecahan dan akar eksak: `1/3 + 1/6` → `0.5 = 1/2`, `√8` → `= 2√2`.
- Fungsi buatan pengguna: `f(x) = x^2 + 1` dan `f(3)`, juga dapat digunakan pada `turunan f(x)`, `integral 0 sampai 2 f(x)`, `plot f`, dan `tabel f 1 5`.
- `tabel <ekspresi> dari a sampai b [langkah]`.
- Modul `tanggal` (nama hari, selisih, penambahan/pengurangan, umur) dan `keuangan` (cicilan anuitas, bunga tunggal/majemuk, diskon, PPN).
- Mode batch: `node index.js -f soal.txt` dan stdin.
- Saran \"Mungkin maksudmu: …\" saat input tidak dipahami, serta `contoh` sebagai satu sumber daftar contoh (`core/examples.js`).

**Perubahan:** `debug` (baris \"Jalur\") kini opsional (`--debug`); referensi dataset tidak lagi ditempelkan pada hasil.

**Pengujian:** 40 berkas pengujian lulus, 127 kasus golden, benchmark 15052/15052.

## 3.0 (paket 3.0.0) — Perombakan Arsitektur

**Arah:** satu alur input menggantikan dua jalur yang saling menambal. Dataset digunakan sebagai alat ukur akurasi.

- Menambahkan `core/prepare.js` sebagai lapisan input tunggal: menangani pembungkus soal (\"Tolong bantu:\", \"Jelaskan langkahnya.\"), tanda baca akhir, `²³`, `√`, `°`, `1.000.000`, koma desimal `3,5`, `12 x 12`, `100 + 10%`, `|x|`, `nCr`, dan angka dalam bahasa Indonesia (\"tiga tambah empat\").
- Menambahkan dukungan satuan (`core/units.js`): `20cm*20cm*20cm = 8000 cm³`, `5km + 200m = 5.2 km`; `s=20cm*s=20cm*s=20cm` dikenali sebagai kubus.
- Menambahkan mode sudut dengan default derajat. Memperbaiki `sin(30)` yang sebelumnya bernilai −0.988 (radian) sementara `sin 30` bernilai 0.5, serta kesalahan pada `cos(60)`, `sin(90)`, dan `tan(90)`. Argumen yang memuat `pi` atau `rad` otomatis menggunakan radian; tersedia perintah `mode deg|rad`.
- Menambahkan `modules/soal.js` (soal cerita, pecahan eksak, nilai eksak trigonometri) dan `modules/bilangan.js` (basis, sisa, prima, Fibonacci, faktorial).
- Menambahkan penyelesai persamaan numerik untuk derajat ≥ 3 dan bentuk non-polinomial (`x^3-6x^2+11x-6=0`, `sin x = 0.5`, `2^x=8`).
- Memperbaiki `6²`, `2³`, `1.000.000 * 2` (sebelumnya menghasilkan 0 tanpa peringatan), `100 + 10%` (sebelumnya 100.1), `round(x, n)` (sebelumnya mengabaikan n), `min 3 5 2` (sebelumnya 30), `log2 8`, serta faktorisasi `(x - (3))(x - (2))` → `(x - 2)(x - 3)`. `5!` dan `171!` tetap utuh.
- Persamaan bervariabel selalu diselesaikan (tidak lagi menghasilkan \"false\" hanya karena `x` pernah disimpan), dan galat parser yang informatif tidak lagi tertutup pesan \"Saya belum paham input ini\".
- Memindahkan verifikasi ke `core/verification_attach.js`. Catatan: verifikasi aritmetika merupakan perhitungan ulang (cek konsistensi), bukan bukti independen.
- Referensi dataset tidak ditempelkan pada hasil secara default (`sumber on` untuk mengaktifkan). Baris \"Jalur:\" hanya tampil dalam mode debug.
- Menambahkan `tools/bench.js` (`npm run bench`) untuk benchmark akurasi. Baseline 2.1: 2499/15052 (16,6%); versi 3.0: 15052/15052 pada dataset berpola templat (lihat README untuk keterbatasannya).
- Menambahkan `tools/golden.js`, `test/golden/cases.txt` (100 kasus), pengujian `prepare`, dan pengujian sampel dataset.
- Distribusi tidak lagi menyertakan data runtime (`database.json`, `knowledge-index.json`, beserta cadangannya) dan `audit/legacy-baseline.json` (7,4 MB); seluruhnya dibuat ulang otomatis bila diperlukan.

## 2.1 (paket 2.1.0) — Integritas Dataset dan Perbaikan Solver

- PATCH 3: memperbaiki snapshot `ans` untuk verifikasi, verifikasi integral tentu dan sistem persamaan, normalisasi `|x|` pada verifikasi integral, serta alias `solve` agar selalu memanggil solver meskipun variabel sudah tersimpan.
- PATCH 3: menyederhanakan suku sejenis/pecahan dan `x/x`, mendukung faktorisasi `x² - 2` dengan bentuk akar, mengizinkan jari-jari bola nol, memperbaiki spasi satuan suhu, serta menambahkan perintah `hapus <variabel>` dan `clear vars`.
- Menetapkan dan mendokumentasikan `mod` sebagai modulo Euclidean (`-7 mod 3 = 2`). Persamaan yang terbukti tidak memiliki solusi kini berstatus `NOT_APPLICABLE`; akar kompleks diverifikasi melalui substitusi kompleks.
- Menambahkan pengujian regresi untuk PATCH 3 dan temuan audit tambahan.
- Memperbaiki faktorisasi kuadrat yang gagal akibat noise floating-point dan parsing argumen one-shot yang berspasi; path `solve -loc` tetap dipertahankan sebagai argumen utuh.
- Menggabungkan suku sejenis pada ekspansi polinomial, menormalkan hasil limit yang sangat dekat dengan integer/rasional sederhana, dan memperbaiki eksponen ASCII seperti `e^x` serta `x^(n-1)`.
- Menerapkan ambang retrieval dan filter kategori berdasarkan intent, serta mencegah retrieval ulang pada operasi deterministik agar referensi lintas topik tidak muncul.
- Menambahkan alias `solve <persamaan>`, memperbarui deskripsi paket, menjelaskan cakupan migrasi legacy secara akurat, dan mengecualikan cadangan runtime dari distribusi.
- Menambahkan pengujian regresi untuk seluruh perbaikan tersebut.
- Melindungi baseline indeks 15.163 item dengan manifest ID/hash, cadangan sebelum migrasi, validasi konten, penggabungan append-only, dan cache rollback `.bak-*`.
- Menaikkan `maxRecords`, `maxChunks`, dan `maxIndexItems` menjadi 30.000; kelebihan data ditolak tanpa pemotongan diam-diam.
- Menambahkan manifest sumber SHA-256 dan pengindeksan inkremental per sumber; perubahan konten dengan ID sama disimpan sebagai versi baru.
- Mengoptimalkan lexical retrieval dengan precomputed inverted postings, cache TF/DF, BM25, filter metadata, exact-match boost, dan perluasan sinonim terkontrol.
- Menambahkan statistik, audit, verifikasi, cadangan, pemulihan, dan ekspor dataset, penilaian kualitas, deduplikasi non-destruktif, serta skema metadata v2 untuk impor baru.
- Menambahkan `solve -loc` untuk batch TXT yang menjaga urutan input, memproses baris secara terpisah, tetap berjalan setelah kegagalan, dan mengekspor TXT/JSON tanpa menimpa berkas.
- Menambahkan atomic writer, pengujian kapasitas/integritas/inkremental/batch, benchmark retrieval, dan dokumentasi 2.1.
- Tidak menambahkan data sintetis ke dataset produksi dan tidak mengklaim adanya model AI atau fine-tuning. Semantic embedding, engine matematika lanjutan, dan sandbox plugin berada di luar cakupan 2.1.

## 1.2 (paket 1.2.0)
- Alur training kini menerima path berkas secara langsung melalui mode `-json` dan `-txt`.
- Dataset JSON divalidasi sebelum disimpan ke data runtime; dokumen TXT dibersihkan, dipecah menjadi chunk, dan diindeks untuk retrieval.
- Berkas training disimpan di `storage/data/training/` (atau `$ZCALC_DATA_DIR/training/`), dan indeks diperbarui tanpa menimpa berkas impor sebelumnya.
- Mengganti branding aplikasi menjadi **Z-CALC V.1.2**.

## 3.0.0 — Parser Kanonis dan Retrieval

- Menetapkan parser/evaluator ekspresi sebagai jalur kanonis dan menambahkan adapter legacy yang menandai `path` pada hasil.
- Menambahkan referensi grammar dan pengujian regresi edge case parser/pipeline.
- Menambahkan answer verifier untuk residual numerik, domain real, substitusi seluruh akar, pemeriksaan turunan/integral numerik multititik, dan residual sistem matriks.
- Menambahkan skema dataset JSON v1, validasi duplikat, karantina, loader, registry, impor/ekspor dengan cadangan, serta contoh dataset matematika/fisika/kimia.
- Menambahkan ingestion TXT UTF-8, pembersih teks, chunker, pemuat/pengindeks dokumen, knowledge base, invalidasi cache, lexical retrieval BM25/TF-IDF, serta perintah CLI `cari` dan `sumber`.
- Menambahkan evaluator `npm run eval` dengan laporan JSON berversi, antrean feedback, dan persetujuan review khusus draf.
- Memperluas explainer, README, laporan implementasi, serta batas keamanan/ukuran di `config/limits.js`.
- **Keputusan kompatibilitas:** solver modul/bahasa alami dan ekspresi AST yang melampaui batas kedalaman dialihkan melalui adapter legacy eksplisit; ekspresi aritmetika valid tetap dievaluasi oleh engine kanonis.
- Retrieval hanya berfungsi sebagai referensi; nilai hasil hanya ditentukan engine matematika. Tidak ada training neural, embedding, semantic search, atau LLM aktif.

### Pembaruan Cakupan 2.1 — Numerik Lanjutan
- Menambahkan Adaptive Simpson untuk integral numerik dengan estimasi galat dan status konvergensi.
- Menambahkan pencarian akar metode biseksi dengan validasi bracket dan residual.
- Menambahkan solver IVP ODE orde satu (Euler dan RK4) dengan batas iterasi dan pemeriksaan nilai finite.
- Menambahkan perintah `numerik integral`, `numerik root`, dan `numerik ode`, beserta dokumentasi dan pengujian engine.

### Tindak Lanjut Keamanan Database — Migrasi dan Pemulihan Non-destruktif
- Instalasi npm di bawah `node_modules` kini selalu menggunakan direktori data di home pengguna. Data legacy di dalam paket disalin secara idempoten ke `~/.zcalc/data` sebelum database dibuka; sumber lama dipertahankan dan berkas tujuan tidak pernah ditimpa.
- Penulisan database menolak direktori data berupa symlink dan memverifikasi identitas direktori sebelum mengubah izin akses.
- Pembacaan database kini membedakan berkas yang hilang, rusak, tidak dapat diakses, terlalu besar, dan berskema tidak didukung. Untuk galat izin/I/O, ukuran berlebih, dan skema versi mendatang, berkas dipertahankan di tempatnya, tidak dikarantina atau diganti dengan nilai default.
- `doctor` melaporkan hasil migrasi data legacy dan pemulihan otomatis JSON yang rusak.
- Sebelum commit, penulisan database membandingkan fingerprint SHA-256 berkas yang dimuat dan menolak instance in-memory yang usang, sehingga perubahan dari proses Z-CALC lain tidak tertimpa.
- Menambahkan pengujian migrasi data legacy npm, pelestarian data tujuan, idempotensi, penolakan symlink, serta pelestarian database berskema mendatang dan berukuran berlebih.
- Tindak lanjut ini didokumentasikan di `docs/database-safety-6.2.0.md`, termasuk batasan migrasi dan model perlindungan stale writer yang bersifat optimistis (bukan transaksional).
