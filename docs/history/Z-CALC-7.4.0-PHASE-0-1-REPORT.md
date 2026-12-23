# Z-CALC 7.4.0 — Phase 0 & Phase 1 Completion Report

**Tanggal:** 21 Desember 2026

**Source:** `z-calc,projek.zip`

**Working package version:** `7.3.1`

**Target:** `7.4.0`

**Branch kerja:** `z-calc-7.4.0-phase-0-1`

**Baseline checkpoint:** `61f6ff4`

## 1. Ringkasan akhir

Phase 0 dan Phase 1 telah diselesaikan pada branch kerja. Tiga bug kritis diperbaiki, seluruh 16.269 input audit verifier telah diperiksa melalui rentang yang berurutan dan tidak tumpang tindih, serta perubahan 7.3.1 yang sebelumnya hanya berada di working tree telah dikunci ke commit lokal.

Git `HEAD` kini menyatakan versi `7.3.1`, sama dengan `package.json` dan `package-lock.json`. Working tree bersih dan `npm run release:check` lulus setelah commit.

Tidak ada tag atau push ke remote. Versi package tetap `7.3.1`; bump ke `7.4.0` tetap ditunda sampai fase release engineering.

## 2. Phase 0 — Baseline & Project Integrity

### 2.1 Kondisi awal

- Git metadata tersedia di ZIP.
- Git `HEAD` awal: `10f1491` (`v7.3.0`).
- Versi `package.json` working tree: `7.3.1`.
- Versi `package-lock.json` working tree: `7.3.1`.
- Sebelum implementasi Phase 1, terdapat 33 file tracked berubah, 13 penghapusan staged, serta 13 file untracked.
- Semua perubahan tersebut dipertahankan; tidak ada reset atau penghapusan perubahan lokal.

### 2.2 Penyelesaian baseline Git

Seluruh working tree yang telah diaudit—termasuk pekerjaan 7.3.1 yang sudah ada dan perubahan Phase 1—dikunci dalam commit lokal:

```text
Branch : z-calc-7.4.0-phase-0-1
Commit : 61f6ff4
Message: chore: checkpoint Z-CALC 7.3.1 baseline and Phase 1 fixes
```

Hasil pasca-commit:

- `HEAD:package.json` = `7.3.1`.
- Working `package.json` = `7.3.1`.
- Working `package-lock.json` = `7.3.1`.
- `git status --short --branch` menunjukkan branch aktif tanpa perubahan.
- `npm run release:check` lulus dengan Git checkout yang bersih.

Commit ini lokal pada branch kerja. Branch `main` dan remote GitHub tidak diubah; tidak ada push atau tag.

## 3. Phase 1 — Critical Bug Elimination

### BUG-01 — Parser batch satu soal bernomor

**Status: FIXED**

`core/batch.js` mengaktifkan numbered mode ketika menemukan minimal satu baris bernomor. Baris lanjutan digabung ke soal terakhir, sementara komentar dan baris kosong dilewati. Pola nomor tetap mensyaratkan whitespace setelah `.` atau `)`, sehingga angka desimal seperti `1.5` tidak dianggap nomor soal.

Regression coverage mencakup satu soal `1.` dan `1)`, beberapa soal, soal multi-baris, CRLF, komentar, baris kosong, tanpa newline terakhir, serta format biasa tanpa nomor.

### BUG-02 — `-o` menimpa file input

**Status: FIXED**

`core/batch.js` menyediakan `canonicalOutputPath()`, `assertDistinctPaths()`, dan `writeReportAtomic()`. Pemeriksaan menolak path yang sama setelah normalisasi, termasuk alias relatif/absolut, symlink, dan hardlink. Laporan ditulis ke temporary file pada direktori target lalu di-rename secara atomik.

`cli.js` memvalidasi input/output sebelum proses batch. Kegagalan baca/tulis menghasilkan pesan CLI dan exit code `2`; file input tidak dijadikan target output.

### BUG-03 — Audit menerima `TANPA-VERIFIKASI`

**Status: FIXED**

`tools/audit.js` mengekspor `FATAL_STATUSES` dan `exitCodeForCounts()`. `TANPA-VERIFIKASI` termasuk status fatal. `PARTIAL` tetap dilaporkan sebagai `PARTIAL` dan tidak dipromosikan menjadi `VERIFIED`.

Regression tests memeriksa semua status fatal serta memastikan `PARTIAL` tidak fatal secara global.

## 4. Full verifier audit — 16.269 input

Semua input dari indeks 0 sampai 16.268 telah diperiksa. Rentang yang diproses berurutan dan tidak tumpang tindih:

```text
[0, 800)
[800, 2800)
[2800, 4800)
[4800, 6800)
[6800, 8800)
[8800, 10800)
[10800, 12800)
[12800, 14800)
[14800, 16128)
[16128, 16269)  # 141 golden cases, diproses bersama
```

Hasil agregat:

| Status | Jumlah |
|---|---:|
| `VERIFIED` | 16.145 |
| `EXPECTED-ERROR` | 70 |
| `CALCULATION_OK` | 45 |
| `NOT_APPLICABLE` | 6 |
| `PARTIAL` | 3 |
| Status fatal | **0** |
| **Total** | **16.269** |

Tiga `PARTIAL` tetap dipertahankan karena kelengkapan solusi belum dapat dibuktikan:

- `(x-1.003)^2*(x+2)*(x-3)=0` — kelengkapan akar polinomial derajat 4 belum dijamin.
- `x^3-6x^2+11x-6=0` — kelengkapan akar polinomial derajat 3 belum dijamin.
- `sin x = 0.5` — himpunan solusi periodik lengkap belum dijamin.

Tidak ada status `FAILED`, `INCOMPLETE`, `APPROXIMATE`, `TANPA-VERIFIKASI`, `UNEXPECTED-ERROR`, atau `EXPECTED-ERROR-MISSED` pada audit penuh.

### 4.1 Audit yang dapat dilanjutkan per rentang

`tools/audit.js` sekarang mendukung rentang indeks half-open:

```bash
node tools/audit.js --from 0 --to 2000
node tools/audit.js --from 2000 --to 4000
```

Perintah tanpa rentang menggunakan orchestrator batch yang menjalankan tiap shard melalui proses Node terpisah; bagian golden tidak dipecah agar urutan kasus yang saling bergantung tetap terjaga. Pada lingkungan eksekusi ini, satu pemanggilan otomatis penuh terkena batas waktu tool setelah beberapa shard. Karena itu, hasil penuh di atas dikonfirmasi dari seluruh rentang manual yang selesai, bukan diklaim dari satu pemanggilan otomatis yang timeout.

## 5. Hasil QA

| Pemeriksaan | Hasil |
|---|---:|
| Legacy smoke | 77/77 lulus |
| Engine tests | 8/8 lulus |
| Integration tests | 10/10 lulus |
| Module tests | 24/24 lulus |
| Quality tests | 1/1 lulus |
| Security tests | 2/2 lulus |
| Stress tests | 3/3 lulus |
| Unit tests | 53/53 lulus |
| Verification tests | 2/2 lulus |
| **Total test file** | **103/103 lulus** |
| JavaScript syntax | 246/246 lulus |
| Golden cases | 141/141 lulus |
| Dataset | valid — 16.128 records, 1.515 pola |
| Package consumer smoke | lulus — 242 file, CommonJS, ESM, Layer 07, CLI |
| Release check | lulus — metadata, Git state, package, workflow, regression dataset |

Catatan eksekusi:

- Semua delapan kategori test dijalankan terpisah dan lulus. Satu pemanggilan `npm test` gabungan melampaui batas runtime tool; tidak ada assertion failure yang tercatat pada kategori yang selesai. Karena itu, laporan ini menyatakan hasil per kategori, bukan mengklaim pemanggilan gabungan tersebut lulus.
- `npm run release:check` dijalankan setelah commit `61f6ff4` dan lulus. Package audit melaporkan 242 file dan ukuran unpacked 5.318,4 KiB.
- Runtime lokal yang tersedia adalah Node.js `22.16.0`. Node.js 24.x dan 26.x belum diverifikasi secara lokal; CI remote belum dijalankan dari sesi ini.
- `npm run quality:check` gabungan belum dinyatakan lulus. Hasil kategori quality terpisah adalah 1/1.

## 6. File Phase 1

**Diubah:**

- `core/batch.js`
- `cli.js`
- `tools/audit.js`
- `tools/release-check.js`
- `test/unit/verification-audit.test.js`
- `test/run.js` hanya memuat perubahan baseline yang sudah ada sebelum Phase 1; tidak ada perubahan runner baru pada follow-up ini.

**Ditambahkan:**

- `test/unit/batch-parser.test.js`
- `test/unit/batch-file-io.test.js`
- `test/unit/audit-exit-code.test.js`
- `test/integration/batch-cli.test.js`
- Dokumen laporan fase ini.

## 7. Acceptance status

| Kriteria Phase 0/1 | Status |
|---|---|
| Branch kerja 7.4.0 dibuat | Selesai |
| Perubahan lokal sebelumnya dipertahankan | Selesai |
| Working tree dan Git `HEAD` sinkron | Selesai |
| Baseline 7.3.1 dikunci dalam commit lokal | Selesai — `61f6ff4` |
| Working tree bersih | Selesai |
| BUG-01 parser batch | Selesai |
| BUG-02 perlindungan input/output dan atomic write | Selesai |
| BUG-03 status `TANPA-VERIFIKASI` fatal | Selesai |
| Regression tests bug baru | Selesai |
| Full verifier audit | Selesai — 16.269 input, 0 status fatal |
| Package/release check pada commit bersih | Selesai |
| Full `npm test` gabungan dan `quality:check` | Belum tuntas dalam satu pemanggilan karena batas runtime; seluruh grup test terpisah lulus |
| Node.js 24.x/26.x dan remote CI | Belum diverifikasi |

## 8. Kesimpulan

Dua blocker yang diminta telah ditutup: seluruh 16.269 input verifier sudah diaudit tanpa status fatal, dan baseline 7.3.1 sekarang berada di commit lokal dengan Git `HEAD` dan working tree sinkron. `npm run release:check` lulus pada commit bersih.

Phase 0 dan Phase 1 selesai untuk branch lokal. Belum ada push, tag, atau perubahan versi menjadi 7.4.0. Fase berikutnya dapat dimulai setelah keputusan terpisah untuk melanjutkan roadmap.
