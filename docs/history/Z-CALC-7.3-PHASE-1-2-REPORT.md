# Z-CALC 7.3.0 — Fase 1 & 2 Implementation Report

Status: **Fase 1 selesai; refactor inti Fase 2 selesai dan seluruh pemeriksaan yang dijalankan lulus.** Ini adalah working tree pengembangan, bukan rilis 7.3.0.

> **Catatan historis:** laporan ini merekam baseline awal 7.2.0 dan keadaan setelah Fase 1–2, sebelum version bump final. Lihat [`Z-CALC-7.3.0-RELEASE.md`](Z-CALC-7.3.0-RELEASE.md) untuk status paket stabil 7.3.0.

## 1. Fase 1 — Baseline 7.2.0

Source awal: arsip `z-calc.zip`, commit `ba820a7`, package `z-calc@7.2.0`.

Lingkungan pengujian: Node.js `v22.16.0`, npm `10.9.2`.

Sebelum perubahan, baseline mencatat:

- `npm ci --ignore-scripts`: lulus; 0 vulnerability dilaporkan.
- `npm test`: 93/93 lulus.
- `npm run test:smoke`: 77/77 lulus.
- `npm run check:syntax`: 235/235 file JavaScript lulus.
- `npm run dataset:check`: valid; 16.128 benchmark questions dan 1.515 patterns.
- `npm run test:package`: lulus; 173 file dalam paket dan consumer CJS/ESM/CLI.
- `npm run audit`: 16.269 input; 16.145 VERIFIED, 70 EXPECTED-ERROR, 45 CALCULATION_OK, 6 NOT_APPLICABLE, dan 3 PARTIAL.
- `npm run quality:check`: enam kelompok quality gate lulus.
- `npm run release:check`: percobaan gabungan awal melewati batas waktu; status baseline dicatat NOT CONFIRMED. Pemeriksaan terpisah setelah migrasi kemudian lulus (lihat bagian Fase 2).

Rincian benchmark baseline tercatat pada [`Z-CALC-7.2.0-BASELINE.md`](Z-CALC-7.2.0-BASELINE.md).

## 2. Fase 2 — Layer 07

### Struktur dan package API

- Memindahkan seluruh implementasi platform adapter ke `layer7/adapters/`.
- Memindahkan bridge LLM ke `layer7/integrations/`.
- Menghapus direktori root `adapters/` dan `integrations/`.
- Menambahkan package exports baru `z-calc/layer7/adapters` dan `z-calc/layer7/integrations` untuk CommonJS, ESM, dan TypeScript.
- Menghapus package exports lama `z-calc/adapters` dan `z-calc/integrations/llm`. Tidak ada compatibility wrappers.
- Memperbarui import internal, tes, README, katalog, changelog, dan dokumentasi integrasi.
- Menambahkan `layer7/integrations/index.d.ts` sebagai entry point TypeScript subsistem Integrations.
- Mempertahankan `ai/` di root, terpisah dari Layer 07.

### Penguatan implementasi

- Bridge adapter memvalidasi kembali output adapter kustom pada batas bridge. Pesan harus berupa plain data object, hanya menggunakan field kontrak yang dikenal, dan tidak boleh memiliki accessor/getter.
- Validasi tersebut berlaku untuk hasil normalisasi tunggal maupun batch.
- `normalizeCall()` kini memvalidasi provider secara eksplisit; provider yang tidak dikenal tidak lagi jatuh ke parser Gemini.
- Host context LLM diperiksa untuk field tak dikenal, symbol, dan accessor; session ID tetap berasal dari trusted host context.
- Schema tools provider dibuat sebagai objek baru setiap pemanggilan agar mutasi pada hasil sebelumnya tidak memengaruhi pemanggilan berikutnya.

### Verifikasi sesudah migrasi

| Pemeriksaan | Hasil |
|---|---:|
| Unit tests terarah | 44/44 lulus |
| Integration tests | 9/9 lulus |
| Full `npm test` | 94/94 lulus |
| `npm run test:smoke` | 77/77 lulus |
| `npm run check:syntax` | 236/236 lulus |
| `npm run dataset:check` | valid; 16.128 questions dan 1.515 patterns |
| `npm run test:package` | lulus; 176 file paket, CJS/ESM/CLI |
| TypeScript strict compile | lulus (`NodeNext`, `ES2022`, `--strict`) |
| `npm run quality:check` | 6/6 kelompok lulus |
| `npm run release:check` | lulus saat dijalankan terpisah; metadata/paket/CI matrix/quality gate terverifikasi |
| `git diff --check` | bersih |

Package smoke test memverifikasi bahwa kedua subpath baru tersedia, dua path lama menghasilkan `ERR_PACKAGE_PATH_NOT_EXPORTED`, dan direktori lama tidak terdapat dalam tarball.

## 3. Batas ruang lingkup saat ini

- `package.json` masih menyatakan versi `7.2.0`; version bump sengaja ditunda sampai proses release 7.3.0.
- Hasil release-check menyatakan metadata paket 7.2.0 masih lolos pemeriksaan. Itu bukan klaim bahwa paket sudah dirilis sebagai 7.3.0.
- Pada saat snapshot Fase 1–2 ini dibuat, Fase 3–7 belum dikerjakan. Seluruh fase tersebut kemudian diselesaikan; status akhir dan artefak rilis tercatat di [`Z-CALC-7.3.0-RELEASE.md`](Z-CALC-7.3.0-RELEASE.md), sedangkan aset screenshot README dicatat di [`../img/README.md`](../../img/README.md).
- Pengujian provider/platform memakai test suite, parser, schema, mock/fixture, dan package consumer probes. Tidak ada klaim koneksi jaringan live ke Telegram, Discord, WhatsApp, OpenAI, Anthropic, atau Gemini.

## 4. Dokumen pendamping

- [`Z-CALC-7.2.0-BASELINE.md`](Z-CALC-7.2.0-BASELINE.md) — hasil audit sebelum perubahan.
- [`Z-CALC-7.3-LAYER-07-MIGRATION.md`](../Z-CALC-7.3-LAYER-07-MIGRATION.md) — struktur, API, batasan keamanan, dan import baru Layer 07.
