# Z-CALC 7.3.1 — Fase 1 & 2: Baseline, Dependency Map, dan Structural Cleanup

Tanggal audit: 20 Desember 2026
Sumber: `z-calc-layer7-clean.zip` (arsip asli tidak diubah)
Versi source saat audit: 7.3.0
Runtime audit: Node.js v22.16.0

## 1. Tujuan dan batasan

Fase 1 mengunci kondisi awal 7.3.0, memetakan entry point dan dependensi antar-lapisan, serta mengidentifikasi nama file berulang berdasarkan path dan fungsi. Fase 2 hanya melakukan cleanup yang berisiko rendah dan tidak mengubah perilaku kalkulasi.

Batasan yang dijaga:

- `index.js` tetap berada di root.
- `img/` dan aset gambar tidak diubah.
- File non-kepentingan, metadata Git, dataset, dan struktur direktori yang sudah berfungsi dipertahankan.
- Solver tetap berada langsung di `modules/` karena router melakukan auto-discovery hanya pada file `.js` tingkat teratas folder tersebut.
- Tidak ada perubahan versi package; bump ke 7.3.1 dilakukan pada fase final release.
- Tidak ada dependensi runtime baru.

## 2. Identitas baseline

SHA-256 arsip sumber:

`5fc79b203e845f08a4165c85ba5beb547b37c09d0600ddf45bcb3da91c08964d`

Inventaris arsip: 1.148 entri ZIP termasuk direktori dan metadata Git. Di luar `.git/`, source tree berisi 376 file, termasuk 237 file JavaScript, 48 PNG, 38 Markdown, dan 35 JSON.

Kontrak package yang diverifikasi dari `package.json`:

- `main`: `lib/index.js`
- CommonJS export root: `lib/index.js`
- ESM export root: `lib/index.mjs`
- binary `z-calc`: `cli.js`
- root wrapper: `index.js`
- runtime requirement: Node.js `>=22`
- runtime dependencies: tidak ada
- package subpath exports yang dinyatakan: `.`, `./cli`, `./package.json`, `./layer7/adapters`, dan `./layer7/integrations`.

## 3. Hasil baseline sebelum perubahan

Semua hasil berikut diambil dari source tree 7.3.0 sebelum cleanup Fase 2.

| Pemeriksaan | Hasil baseline |
|---|---:|
| `npm test` | 95/95 lulus |
| Legacy smoke | 77-case suite lulus |
| JavaScript syntax | 237/237 lulus |
| Quick benchmark | 1.485/1.485 lulus |
| Carried-forward regression corpus | 8/8 lulus |
| Dataset schema validation | Lulus |
| Quality gate | 6/6 tahap lulus |
| `npm run release:check` | Lulus |
| `npm run test:package` | Lulus; 234 file package |
| Package consumers | CommonJS, ESM, adapters, LLM bridge, CLI lulus |

Quality gate juga melaporkan seluruh skenario observasi runtime sebagai `VERIFIED`. Angka latensi dan penggunaan memori bersifat observasional, bukan threshold lintas mesin.

## 4. Peta dependensi dan alur sistem

### 4.1 Entry points dan package API

```text
index.js
  ├─ dijalankan langsung ──> cli.js
  └─ di-require() ─────────> lib/index.js

package.json
  ├─ main / require ───────> lib/index.js
  ├─ import (ESM) ─────────> lib/index.mjs
  └─ bin z-calc ───────────> cli.js

lib/index.js
  └─ core/pipeline.js
```

`index.js` adalah wrapper kompatibilitas root, bukan implementasi CLI. `cli.js` memuat UI terminal/dashboard dan memakai `core/router.js`, `core/evaluator.js`, `core/pipeline.js`, `core/animator.js`, serta storage/config/terminal. Public headless API disediakan dari `lib/`.

### 4.2 Pipeline, reasoning, dan engine

```text
cli.js / lib/index.js
        │
        ▼
core/pipeline.js
        ├─ reasoning/explainer.js
        ├─ reasoning/problem_solver.js
        ├─ reasoning/formula_selector.js
        ├─ reasoning/nlp.js
        └─ reasoning/calculation_experience.js

modules/*.js
        └─ core/engines/* + core AST/parser/evaluator/helpers
```

`core/pipeline.js` mengorkestrasi proses hitung dan reasoning. Engine matematika berada di `core/engines/`; solver domain berada di `modules/`.

### 4.3 Auto-discovery solver

`core/router.js` memanggil `fs.readdirSync()` terhadap folder `modules/`, memilih file `.js` yang berada langsung di folder tersebut, mengurutkannya, lalu memuat tiap solver. Karena itu:

- `modules/aljabar.js`, `modules/graphing.js`, `modules/symbolic.js`, dan solver domain lain harus tetap di root `modules/`.
- `modules/lib/` adalah folder helper dan tidak otomatis didaftarkan sebagai solver.
- Memindahkan solver ke `modules/math/` atau subfolder lain tanpa mengubah loader akan menghilangkan solver dari registry.

Ini alasan utama tidak ada pemindahan file solver dalam Fase 2.

### 4.4 Router bahasa berbeda dari router solver

- `core/router.js`: memilih solver domain.
- `language/router.js`: mengatur dispatch bahasa.
- `language/router.id.js` dan `language/router.en.js`: jalur bahasa spesifik.

Kedua router tidak boleh digabung hanya karena nama file sama.

### 4.5 Layer 07

- `layer7/adapters/`: adapter platform dan bridge.
- `layer7/integrations/`: integrasi LLM.
- `ai/`: orkestrasi/provider AI internal, tetap terpisah dari integrasi Layer 07.

### 4.6 Penyimpanan dan pendukung

- `storage/`: database, session, history, serializer, settings, dan validasi.
- `integrity/`: verifikasi integritas proyek.
- `config/`: konfigurasi runtime, limit, tema, dan fitur.
- `terminal/` dan `dashboard/`: antarmuka terminal/dashboard.
- `tools/`: audit, benchmark, syntax, package, dan release checks.
- `bench/`: dataset evaluasi; bukan source solver.
- `test/`: tes dipisah berdasarkan engines, modules, integration, unit, security, stress, quality, dan verification.

## 5. Nama file berulang yang sudah diverifikasi

Nama yang sama tidak otomatis berarti implementasi yang sama. Semua path di bawah dipertahankan kecuali dinyatakan lain.

| Nama | Path | Fungsi / keputusan |
|---|---|---|
| `index.js` | root | Wrapper root; tetap di tempat |
| `index.js` | `lib/` | Public API CommonJS |
| `index.js` | `config/` | Config facade |
| `index.js` | `storage/` | Storage facade |
| `index.js` | `dashboard/` | Dashboard controller |
| `index.js` | `dashboard/tui/` | TUI entry |
| `index.js` | `layer7/adapters/` | Adapter exports |
| `index.js` | `layer7/integrations/` | Integration exports |
| `symbolic.js` | `utils/` | Implementasi simbolik lama; dipertahankan sebagai bahan transformasi Fase 3 |
| `symbolic.js` | `core/engines/` | Engine simbolik aktif |
| `symbolic.js` | `modules/` | Solver symbolic yang dimuat router |
| `graphing.js` | `core/engines/` | Sampling dan pembuatan plot |
| `graphing.js` | `modules/` | Solver graphing untuk input pengguna |
| `explainer.js` | `reasoning/` | Implementasi reasoning explainer |
| `explainer.js` | `core/` | Compatibility shim ke `reasoning/` |
| `problem_solver.js` | `reasoning/` | Implementasi dekomposisi/penyelesaian soal |
| `problem_solver.js` | `core/` | Compatibility shim ke `reasoning/` |
| `intent.js` | `reasoning/` | Implementasi intent |
| `intent.js` | `core/` | Compatibility shim; dipakai `tools/bench.js` |
| `router.js` | `core/` | Router solver |
| `router.js` | `language/` | Router bahasa |
| `audit.js` | `tools/` | Audit dataset/hasil |
| `audit.js` | `dashboard/` | Security audit log dashboard |
| `index.mjs` | `lib/`, `layer7/adapters/`, `layer7/integrations/` | Entry ESM di tiap batas package |
| `index.d.ts` | root, `layer7/adapters/`, `layer7/integrations/` | Deklarasi TypeScript untuk API berbeda |
| `graphing.test.js` | `test/engines/`, `test/modules/` | Tes engine dan tes solver; keduanya berbeda |
| `symbolic.test.js` | `test/engines/`, `test/modules/` | Tes engine dan tes solver; keduanya berbeda |
| `README.md` | root, `img/` | README utama dan katalog gambar |

## 6. Keputusan Fase 2

### Perubahan yang diterapkan

| File | Perubahan | Dampak runtime |
|---|---|---|
| `test/run.js` | Menghapus grup `training` dari daftar grup valid karena `test/training/` tidak ada | Tidak mengubah tes default; `npm test training` kini ditolak secara konsisten |
| `cli.js` | Memperbaiki komentar header agar menjelaskan bahwa file ini implementasi CLI | Tidak ada |
| `core/explainer.js` | Memformat ulang sebagai compatibility shim dengan komentar sumber canonical | Tidak ada |
| `core/problem_solver.js` | Memformat ulang sebagai compatibility shim dengan komentar sumber canonical | Tidak ada |
| `core/intent.js` | Memformat ulang sebagai compatibility shim dengan komentar sumber canonical | Tidak ada |
| `README.md` | Memperjelas peran root `index.js` vs `cli.js` | Tidak ada |
| `docs/history/Z-CALC-7.3.1-PHASE-1-2-REPORT.md` | Menambahkan laporan ini | Dokumentasi saja |

### Sengaja tidak dihapus

- `utils/symbolic.js`: akan ditransformasikan menjadi `utils/expression_analyzer.js` pada Fase 3. Menghapusnya sekarang akan membuang bahan implementasi yang ingin dipakai kembali.
- `core/explainer.js` dan `core/problem_solver.js`: tidak punya caller internal pada source tree saat ini, tetapi riwayat Git menunjukkan keduanya baru ditambahkan sebagai shim kompatibilitas. Karena rilis ini patch dan path itu mungkin dipakai konsumen yang mengakses source secara langsung, keduanya dipertahankan.
- `core/intent.js`: selain shim, masih dipakai oleh `tools/bench.js`.
- `.npmignore`: dipertahankan karena berisi aturan untuk mengecualikan data runtime, kredensial, dan private key dari artefak npm.
- `index.js`, `img/`, `.git/`, dataset, dan file non-kepentingan lainnya tidak dipindahkan atau dibersihkan.

### Tidak ada pemindahan file

Tidak ditemukan perpindahan yang memberikan manfaat tanpa menyentuh import atau loader aktif. Struktur folder saat ini sudah memisahkan entry points, core, engines, solver modules, reasoning, language, storage, dan Layer 07. Menahan perpindahan adalah keputusan yang disengaja untuk menjaga stabilitas 7.3.0.

## 7. Verifikasi setelah cleanup Fase 2

Pemeriksaan dijalankan kembali pada working tree setelah perubahan diterapkan.

| Pemeriksaan | Hasil setelah Fase 2 |
|---|---:|
| `npm test` | 95/95 lulus |
| JavaScript syntax | 237/237 lulus |
| Quick benchmark | 1.485/1.485 lulus |
| Quality gate | 6/6 tahap lulus |
| `npm run release:check` | Lulus |
| `npm run test:package` | Lulus; 235 file package |
| Solver auto-discovery | 22/22 solver terdeteksi |
| Compatibility shims | 3/3 mengarah ke implementasi canonical |
| `node index.js --version` | Menampilkan `Z-CALC V.7.3.0` |
| `git diff --check` | Lulus |
| `npm test -- training` | Ditolak dengan exit code 2 sesuai harapan |

Tidak ada kegagalan regression yang ditemukan. Jumlah file package bertambah dari 234 menjadi 235 karena laporan fase ini ikut terkemas di bawah `docs/`. Versi package tetap 7.3.0 sampai Fase 6.

## 8. Hal yang belum dikerjakan (fase berikutnya)

- Transformasi `utils/symbolic.js` menjadi `utils/expression_analyzer.js` — Fase 3.
- Integrasi analyzer dengan reasoning/solver — Fase 4.
- Test module-discovery khusus, regression lanjutan, dan dokumentasi arsitektur yang lebih luas — Fase 5.
- Bump versi package menjadi 7.3.1 dan pembuatan release artifact — Fase 6.

## 9. Kesimpulan

Baseline 7.3.0 sehat dan semua quality gate baseline lulus. Fase 2 sengaja membatasi perubahan pada konsistensi test-group, dokumentasi, dan komentar compatibility shim. Tidak ada solver dipindah, tidak ada aset disentuh, tidak ada public export diganti, dan tidak ada perubahan algoritma kalkulasi.
