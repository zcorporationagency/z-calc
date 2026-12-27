# Z-CALC Architecture Guide

Panduan ini menjelaskan batas tanggung jawab source tree Z-CALC 7.7.0. Dokumen mengikuti implementasi dan `package.json` saat ini; catatan fase dan release lama tetap menjadi arsip historis.

## 1. Prinsip arsitektur

Z-CALC memisahkan lima tanggung jawab:

1. **Entry points dan API** menerima permintaan dari CLI atau aplikasi host.
2. **Core** menormalkan, mem-parsing, mengevaluasi, memverifikasi, dan mengorkestrasi perhitungan.
3. **Domain solvers** menangani soal yang membutuhkan algoritma khusus.
4. **Reasoning dan language** mengidentifikasi intent serta menyusun penjelasan dari data yang tersedia.
5. **Layer 07 dan AI** menyediakan integrasi/orkestrasi di tepi sistem; keduanya bukan sumber kebenaran hasil hitung.

Prinsip yang perlu dipertahankan: satu operasi matematika mempunyai satu implementasi kanonis. Analyzer, reasoning, verifier, dan adapter boleh menambah konteks atau memeriksa hasil, tetapi tidak diam-diam mengganti hasil solver.

## 2. Entry points dan batas package

```text
node index.js / npm start
        |
        v
     index.js ------------------------> cli.js
        |
        +-- saat di-require() --------> lib/index.js

package.json exports "."
        +-- CommonJS -----------------> lib/index.js
        +-- ESM ----------------------> lib/index.mjs

package.json bin "z-calc" -----------> cli.js
```

- `index.js` adalah wrapper root. Saat dieksekusi langsung, ia menjalankan `cli.js`; saat di-require dari source tree, ia meneruskan ke `lib/`.
- `cli.js` adalah implementasi CLI/TUI dan menyiapkan storage, konfigurasi, registry solver, serta pipeline.
- `lib/index.js` dan `lib/index.mjs` adalah pintu masuk Headless Public API. API ini tidak menjalankan CLI atau server.
- Package consumer mengikuti `exports` di `package.json`. Jangan menganggap setiap file internal sebagai public API.
- `index.d.ts` mendeskripsikan public API root. Deklarasi pada `layer7/` mendeskripsikan subpath masing-masing.

Entry point bernama sama di folder berbeda memiliki cakupan masing-masing. `index.js` root, `lib/index.js`, `config/index.js`, `storage/index.js`, `dashboard/index.js`, `dashboard/tui/index.js`, `layer7/adapters/index.js`, dan `layer7/integrations/index.js` tidak saling menggantikan.

## 3. Alur pipeline kalkulasi

```text
CLI / Headless API
        |
        v
core/pipeline.js
        |
        +--> definisi fungsi / assignment / tanggal khusus
        |
        +--> prepare + canonical expression parser
        |          |
        |          +--> Expression Analyzer (advisory metadata)
        |          |
        |          +--> canonical expression evaluator
        |
        +--> core/router.js --> modules/*.js --> domain solver
        |
        +--> verification attachment
        |
        +--> reasoning/explainer + calculation_experience
        |
        v
hasil + penjelasan + status verifikasi yang tersedia
```

Urutan aktual memiliki jalur khusus: definisi fungsi, assignment variabel, dan tanggal dapat ditangani sebelum parser ekspresi umum. Untuk ekspresi yang diterima parser kanonis, pipeline menganalisis AST yang sama dan tidak melakukan parsing kedua. Jika input perlu diselesaikan oleh domain solver, metadata analyzer (bila ada) ditempel setelah solver menghasilkan hasil.

`core/pipeline.js` adalah orchestrator, bukan tempat menaruh seluruh algoritma. Implementasi parser/evaluator, numeric, symbolic, calculus, polynomial, matrix, statistics, graphing, dan engine lain berada di `core/` atau `core/engines/`.

## 4. Core, engines, solver, dan reasoning

| Lokasi | Tanggung jawab | Batas yang perlu dijaga |
|---|---|---|
| `core/` | AST, tokenizer/parser, evaluator, pipeline, router domain, unit handling, exact form, verifier attachment, kompatibilitas | Jangan jadikan satu file sebagai tempat seluruh solver atau UI. |
| `core/engines/` | Algoritma matematika yang digunakan lintas solver: numeric, polynomial, symbolic, calculus, matrix, graphing, dan engine terkait | Operasi kanonis tetap berada di engine ini, bukan diduplikasi di analyzer atau UI. |
| `modules/*.js` | 22 solver domain yang dipilih berdasarkan intent/keyword/pattern | File solver harus berada langsung di `modules/` selama loader menggunakan discovery tingkat teratas. |
| `modules/lib/` | Helper yang digunakan solver, termasuk quantity handling | Bukan folder solver dan tidak didaftarkan sebagai modul domain. |
| `reasoning/` | Intent/problem explanation, formula selection, NLP, calculation experience | Menjelaskan data yang tersedia; jangan mengarang hasil, konversi, atau status verifikasi. |
| `utils/` | Helper umum, validasi, format, locale, serta Expression Analyzer internal | Hindari menaruh implementasi kedua untuk engine matematika yang sudah ada. |

### 4.1 Domain solver discovery

`core/router.js` membaca file `.js` yang berada langsung di direktori `modules/`, mengurutkannya, lalu me-load export tiap file. File yang gagal dimuat dilewati dengan peringatan. Kontrak modul yang dipakai router mencakup `name`, `file` (diisi oleh loader), `description`, `keywords`, `patterns`, dan `solve()`.

Konsekuensinya:

- `modules/aljabar.js`, `modules/graphing.js`, `modules/symbolic.js`, dan solver lain harus tetap berada langsung di `modules/`.
- `modules/lib/*.js` tidak ikut terdaftar sebagai solver.
- Memindahkan solver ke `modules/math/` atau subfolder lain akan membuatnya tidak ditemukan oleh loader yang sekarang.
- Jika mekanisme discovery kelak diubah, perbarui tes `test/unit/module-discovery.test.js`, katalog, dan dokumentasi sebelum release.

### 4.2 Dua router berbeda

- `core/router.js` memilih **solver domain**.
- `language/router.js` memilih **jalur bahasa**; implementasi bahasa berada di `language/`.

Keduanya tidak boleh digabung berdasarkan kesamaan nama.

### 4.3 Precision integrity dan numerik adaptif

- `core/precision/` menampung jalur aritmetika rasional eksak, helper kestabilan numerik, dan aturan operasi floating-point.
- `config/precision.js` menjadi sumber konfigurasi digit desimal, digit signifikan, toleransi, dan batas iterasi; setiap engine tetap wajib menjelaskan bila suatu parameter belum dipakai oleh semua jalur.
- `core/engines/advanced_numerics.js` menyediakan adaptive Simpson, bisection, dan ODE solver. `core/engines/calculus.js` mempertahankan API Simpson lama dan menyediakan opsi `method: 'adaptive'` dengan diagnostik galat/konvergensi, serta turunan Richardson adaptif.
- `modules/lib/quantities.js` mempertahankan nilai Number pada field `result`; pembulatan hanya untuk teks langkah default. Input dan solver fisika/elektronika masih menggunakan IEEE-754 Number, bukan Decimal end-to-end.

Detail batas representasi, kontrak hasil, contoh API internal, dan pekerjaan akurasi lanjutan ada di [Precision Integrity & Adaptive Numerics](Z-CALC-7.7.0-PRECISION-INTEGRITY.md).

## 5. Expression Analyzer di dalam pipeline

`utils/expression_analyzer.js` adalah utility internal untuk klasifikasi struktur ekspresi. Ia memakai `core/expr-parser.js`, representasi `core/ast.js`, dan `core/engines/polynomial.js`; ia bukan evaluator dan tidak mengimplementasikan ulang symbolic calculus.

Saat dipakai pipeline:

- analisis berjalan setelah parser kanonis berhasil dan menggunakan AST yang telah dibuat;
- metadata ditambahkan secara selektif untuk bentuk yang informatif (variabel, fungsi, satuan, relasi, matriks, atau assignment AST yang sampai ke analyzer);
- `reasoning/explainer.js` dan `reasoning/calculation_experience.js` hanya membaca ringkasan/koefisien yang disediakan;
- analisis bersifat **advisory dan fail-open**. Bila analyzer gagal, jalur hitung lama tetap berjalan tanpa metadata;
- analyzer tidak memilih solver, tidak mengubah input solver, tidak mengevaluasi ekspresi, dan tidak menentukan jawaban.

Jalur assignment sederhana seperti `x = 3` ditangani oleh langkah assignment khusus sebelum parser ekspresi umum, sehingga assignment tersebut tidak otomatis memperoleh metadata analyzer pada pipeline. API analyzer sendiri tetap dapat mengklasifikasikan `Assignment` AST.

Rincian kontrak, field hasil, batas, dan contoh tersedia di [Expression Analyzer](EXPRESSION-ANALYZER.md).

## 6. Language, AI, dan Layer 07

| Lokasi | Peran |
|---|---|
| `language/` | Router bahasa, lexicon, template output, dan data bahasa. |
| `ai/` | AI Brain/provider/tool registry internal yang bersifat opsional. AI bukan evaluator matematika kanonis. |
| `layer7/adapters/` | Normalisasi event, bridge platform, deduplikasi local-first, dan interface idempotency store milik adopter. |
| `layer7/integrations/` | Tool/function calling dan Custom LLM Adapter SDK. |

Adapters dan Integrations menggunakan engine/API yang sama. Mereka bukan solver domain tambahan. Kredensial, transport jaringan, webhook, autentikasi, dan kebijakan retry tetap menjadi tanggung jawab aplikasi host sesuai kontrak dokumentasi Layer 07.

## 7. Storage, konfigurasi, UI, dan integritas

- `storage/`: database, serializer, session, history, variables, settings, atomic writer, dan validasi.
- `config/`: konfigurasi fitur, precision, limits, theme, dan runtime.
- `dashboard/` dan `terminal/`: dashboard/TUI serta komponen antarmuka terminal.
- `integrity/`: pemeriksaan integritas source dan guardian.
- `bench/`: dataset evaluasi/benchmark; bukan implementasi solver.
- `tools/`: audit, benchmark runner, syntax checker, package smoke, quality gate, performance audit, dan release checker.
- `test/`: regression tests yang dikelompokkan menurut engines, integration, modules, quality, security, stress, unit, dan verification.
- `img/`: screenshot dan aset visual. Aset tidak menjadi bagian dari alur kalkulasi.
- `docs/`: dokumentasi pengguna, contributor, arsitektur, dan catatan fase/rilis.

## 8. Kontrak package dan aturan perubahan

Package saat ini mensyaratkan Node.js `>=22` dan tidak mendeklarasikan runtime dependency pihak ketiga. Public exports secara eksplisit mencakup root API, `./cli`, `./package.json`, `./layer7/adapters`, dan `./layer7/integrations`. Utility seperti `utils/expression_analyzer.js` adalah internal kecuali export map diubah secara sengaja.

Sebelum memindahkan atau menghapus file:

1. Cari seluruh `require()`/`import` dan akses berbasis filesystem.
2. Periksa loader otomatis, `package.json` exports/files, deklarasi TypeScript, dokumentasi, dan test discovery.
3. Periksa file dengan nama sama berdasarkan path dan tanggung jawab, bukan nama saja.
4. Tambahkan regression test yang menggambarkan kontrak yang ingin dijaga.
5. Jalankan `npm test`, `npm run check:syntax`, `npm run quality:check`, `npm run release:check`, dan `npm run test:package` sesuai cakupan perubahan.

Untuk source 7.4.0, pertahankan `index.js` di root dan jangan memindahkan solver dari root `modules/` tanpa perubahan loader terencana. Perubahan struktur besar sebaiknya dilakukan dalam release terpisah, bukan disisipkan sebagai cleanup patch.
