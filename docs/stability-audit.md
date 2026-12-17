# Z-CALC 6.2.0 Stable — Stability Audit

Audit ini memperbarui catatan stabilitas lama untuk rilis 6.2.0. Fokus audit mencakup konsistensi routing bahasa, parser fisika/elektronika, engine kalkulus, database, backup/restore, proteksi input berbahaya, packaging, serta regresi pada modul dan command-line.

## Temuan Phase 1–2 yang ditemukan ulang dan diperbaiki

- Source ZIP awal membawa `storage/data/database.json` dan backup runtime lokal. Proses paket rilis sekarang mengecualikan data perangkat; release check memeriksa isi NPM package dan workflow GitHub memeriksa source archive.
- Rollback restore sebelumnya memakai jalur backup portable yang menyamarkan key rahasia. Rollback lokal kini membuat snapshot privat terpisah yang mempertahankan database pra-restore secara persis, termasuk nilai yang disamarkan pada backup portable.
- Mode `--merge` sebelumnya mengganti sejumlah map bersarang dan array history/recent. Merge kini menggabungkan map secara rekursif, menyatukan entri array tanpa duplikasi, dan menghormati batas penyimpanan.
- Penanganan key `__proto__` pada sanitasi/merge diperkuat dengan definisi properti own-property dan validasi input sebelum import.
- Direktori backup yang berupa symlink ditolak. Diagnostics kini memeriksa konfigurasi angka, mode sudut, tema, direktori data, dan validitas backup pengguna.
- Workflow release diperketat agar artefak hanya dibuat setelah seluruh job uji matrix berhasil. Test runner mengisolasi database CLI di direktori sementara agar test tidak mengotori checkout.

## Regression dan quality validation

Hasil validasi lokal pada Node.js 22.16.0:

- Automated test suite: **75 passed, 0 failed**.
- Deterministic property-based tests: **1 suite passed** dengan seed tetap; mencakup aritmetika, identitas trigonometri, turunan numerik-vs-simbolik, integral polinomial, dan invers matriks.
- Full benchmark: **16,061/16,061 passed**, termasuk **149/149** English natural-language cases.
- Curated 6.2.0 release cases: **21/21 passed**.
- Golden tests: **141 passed, 0 failed**.
- Cross-engine/module comparison: **72/72 matched**.
- Independent verification audit: **16,202 inputs**; 16,141 `VERIFIED`, 59 `EXPECTED-ERROR`, 2 `NOT_APPLICABLE`.
- Dataset schema validation: passed; **16,061 records** and **1,452 patterns**.
- JavaScript syntax checks: **193/193 files passed**.
- Release metadata/package check: passed; NPM dry-run contains **125 files** and excludes runtime user data, tests, and benchmark corpora.

Jalankan pemeriksaan dengan Node.js 22 atau lebih baru:

```bash
npm ci --ignore-scripts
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

## Cakupan dan batasan

- Corpus benchmark mengukur data yang tersedia, bukan semua kemungkinan input. Rasio soal/pola masih tinggi pada aritmetika, aljabar, dan teori bilangan; variasi redaksi serta cakupan konsep perlu terus diperluas.
- Property-based tests bersifat deterministik dan meliputi sifat yang disebutkan, bukan pembuktian formal seluruh engine.
- English router adalah parser offline berbasis pola, bukan penerjemah bahasa Inggris serbaguna.
- Fisika dan elektronika menggunakan model formula ideal yang didukung; Z-CALC bukan simulator rangkaian SPICE.
- Node.js 24.x dan 26.x sudah tercantum pada CI matrix, tetapi hasil kedua runtime tersebut baru terkonfirmasi setelah workflow GitHub Actions benar-benar dijalankan.
- Test dan benchmark yang lulus mengurangi risiko regresi yang diketahui, tetapi tidak membuktikan tidak adanya bug laten. Tambahkan expected result independen dan regression test setiap kali bentuk input baru didukung.
