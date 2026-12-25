# Z-CALC 7.3.1 — Fase 5: Documentation & Quality Assurance

Tanggal pengerjaan: 20 Desember 2026
Basis kerja: checkpoint `z-calc-phase4-controlled-integration.zip`
Runtime verifikasi: Node.js v22.16.0 (linux/x64)
Versi package: tetap `7.3.0`; version bump dan release final ditunda sampai Fase 6.

## 1. Tujuan dan batasan

Fase 5 menyelaraskan dokumentasi dengan arsitektur aktual setelah Fase 1–4, memperluas regression coverage untuk Expression Analyzer dan integrasi pipeline, serta menjalankan quality/package checks lintas kelompok.

Tidak ada algoritma kalkulasi, solver, router, parser, public API, package export map, atau runtime dependency yang diubah pada fase QA ini. Perubahan implementasi Fase 1–4 tetap menjadi bagian dari checkpoint; perubahan baru khusus Fase 5 berfokus pada dokumentasi dan tes.

## 2. Dokumentasi yang ditambahkan/diperbarui

| File | Perubahan |
|---|---|
| `docs/ARCHITECTURE.md` | Peta entry points, package exports, pipeline, core/engines, module discovery, reasoning, language, AI, Layer 07, storage, tools, dan aturan perubahan struktur. |
| `docs/EXPRESSION-ANALYZER.md` | Memperjelas API internal, field hasil, klasifikasi, opsi batas, satuan, polynomial degree exactness, perilaku pipeline, dan batas khusus assignment. |
| `README.md` | Menambahkan tautan ke Architecture Guide dan Expression Analyzer pada indeks dokumentasi. |
| `CHANGELOG.md` | Menambahkan catatan `7.3.1 — In preparation (not released)` tanpa mengubah metadata package. |
| `docs/history/Z-CALC-7.3.1-PHASE-5-REPORT.md` | Laporan ini. |

Dokumentasi historis versi 7.0–7.3.0 dipertahankan sebagai arsip. README badge, contoh release stabil, dan versi CLI tidak diubah karena package masih berstatus 7.3.0 hingga Fase 6.

## 3. Pengujian yang ditambahkan/diperluas

### 3.1 Module discovery contract

File baru `test/unit/module-discovery.test.js` mengunci 22 solver yang saat ini didaftarkan dari file `.js` tingkat teratas `modules/`. Tes memverifikasi:

- inventaris nama file sesuai katalog yang diharapkan;
- daftar hasil `core/router.js` sama dengan daftar file yang dapat ditemukan;
- nama solver unik;
- setiap solver menyediakan `name`, `description`, `keywords`, `patterns`, dan `solve()`;
- helper di `modules/lib/` tidak ikut terdaftar sebagai solver.

Tes ini sengaja membuat perubahan inventaris solver menjadi perubahan kontrak yang perlu diperbarui secara eksplisit, bukan perubahan diam-diam akibat pemindahan file.

### 3.2 Expression Analyzer boundary coverage

`test/unit/expression-analyzer.test.js` diperluas untuk memeriksa comparison AST, assignment AST, konstanta `pi`/`e`/`tau`, ekspresi bersatuan, batas kedalaman, opsi derajat tidak valid, dan ringkasan input kosong. Pengujian yang sudah ada tetap mencakup polinomial, rasional, eksponensial, fungsi, matriks, AST bersiklus, serta batas input dan node.

### 3.3 Pipeline integration coverage

`test/unit/expression-analyzer-integration.test.js` diperluas untuk memeriksa metadata pada hasil matriks dan ekspresi bersatuan serta memastikan kalkulasi matriks tetap berjalan saat Analyzer dipaksa gagal. Tes sebelumnya tetap memeriksa canonical expression, solver aljabar, reasoning, tidak adanya metadata pada angka biasa, serta fail-open untuk jalur canonical dan domain solver.

## 4. Verifikasi

Seluruh perintah dijalankan pada working tree Fase 5. Angka di bawah merupakan hasil eksekusi lokal pada Node.js v22.16.0.

| Pemeriksaan | Hasil |
|---|---:|
| `npm test` | 98/98 lulus (termasuk legacy smoke 77-case) |
| `node test/run.js unit` | 48/48 lulus |
| `npm run test:engines` | 8/8 lulus |
| `npm run test:modules` | 24/24 lulus |
| `npm run test:integration` | 9/9 lulus |
| `npm run test:security` | 2/2 lulus |
| `npm run test:stress` | 3/3 lulus |
| `npm run test:verification` | 2/2 lulus |
| `npm run check:syntax` | 240/240 file JavaScript lulus |
| `npm run dataset:check` | Schema valid; 16.128 pertanyaan dan 1.515 pola terdata |
| Regression corpus dalam quality gate | 8/8 lulus |
| Quick benchmark dalam quality gate | 1.485/1.485 lulus (100%) |
| `npm run quality:check` | 6/6 tahap lulus |
| `npm run release:check` sebelum laporan fase ditambahkan | Lulus; 239 file package |
| `npm run test:package` sebelum laporan fase ditambahkan | Lulus; 239 file package |
| Pengulangan final `npm run release:check` setelah laporan ditambahkan | Lulus; 240 file package, sekitar 5.253 KiB unpacked |
| Pengulangan final `npm run test:package` setelah laporan ditambahkan | Lulus; 240 file package, CommonJS/ESM/adapters/LLM bridge/CLI |
| Local Markdown target check | Semua target file yang diperiksa tersedia |
| `git diff --check` | Lulus |

Quality gate mencakup syntax, dataset schema, correctness corpus, quick benchmark, performance/memory observation, serta release safety check. Angka latency dan memory bersifat observasional dan bukan ambang universal lintas perangkat.

Package smoke memeriksa CommonJS, ESM, adapters, LLM bridge, dan CLI. Setelah laporan fase ini dimasukkan ke `docs/`, release check dan package smoke diulang secara terpisah dan keduanya lulus pada 240 file package.

## 5. Kontrak yang tetap dipertahankan

- `index.js` tetap di root.
- 22 solver tetap berada langsung di `modules/`; `modules/lib/` tetap menjadi lokasi helper.
- `utils/expression_analyzer.js` tetap merupakan utilitas internal, bukan public package export.
- `core/engines/symbolic.js` dan `modules/symbolic.js` tetap menjadi engine dan solver symbolic aktif.
- Analyzer tetap advisory dan fail-open; tidak memilih solver atau menentukan hasil hitung.
- Package export map, Node.js requirement (`>=22`), dan dependency runtime (kosong) tidak berubah.
- `package.json` dan `package-lock.json` tetap versi `7.3.0`.
- Tidak ada pemindahan aset `img/` atau file non-kepentingan.

## 6. Batasan yang diketahui

- Tes module discovery mengunci daftar 22 solver saat ini. Ketika solver baru memang ditambahkan atau dihapus, expected inventory, `catalog.md`, dokumentasi README, dan tes discovery harus diperbarui sebagai satu perubahan.
- Jalur assignment langsung seperti `x = 3` diproses oleh cabang khusus pipeline sebelum analyzer AST umum; dokumentasi menyatakan batas ini secara eksplisit.
- Local Markdown target check menguji keberadaan target file, bukan validitas setiap anchor heading di semua arsip historis.
- Pengujian package menggunakan tarball lokal dan mock/in-process consumer; bukan pengujian koneksi live ke provider, webhook, atau deployment host.
- Tidak ada commit, tag, push, publikasi npm, atau version bump yang dilakukan.

## 7. Status

Fase 5 selesai. Dokumentasi utama kini memiliki peta arsitektur dan kontrak Expression Analyzer yang lebih eksplisit. Test suite juga melindungi batas integrasi analyzer serta mekanisme discovery 22 solver. Fase 6 dapat berfokus pada final release audit, sinkronisasi versi `7.3.1`, dan pembuatan release artifact setelah seluruh persiapan final dipastikan.
