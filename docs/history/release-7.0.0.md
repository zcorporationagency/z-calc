# Z-CALC 7.0.0 — Bug Slasher Update

**Product:** Z-CALC 7.0 Math/Science/Electronics Solver Module  
**Release line:** 7.0 · **Package version:** 7.0.0  
**Runtime:** Node.js >= 22  
**Mode:** local-first; AI Brain remains optional

## Ringkasan

Bug Slasher 7.0 memprioritaskan perbaikan parser dan routing bahasa, konsistensi modul kalkulus/elektronika/keuangan/statistik, serta pemisahan state antar-kasus pada audit. Perbaikan yang diklaim di README memiliki regression test. Dataset khusus versi ini berada pada `bench/dataset/bug_slasher_7_0.json`, sedangkan tes modul ada di `test/modules/bug-slasher.test.js`.

## Hasil pemeriksaan pada source lokal

| Pemeriksaan | Hasil |
|---|---:|
| Automated test runner (`npm test`) | **78/78 lulus** (termasuk 77-case legacy smoke suite) |
| Quality/property test | **1/1 lulus** |
| Stress test group | **3/3 lulus** |
| Full benchmark dataset | **16.094/16.094 lulus** (100%) |
| Bug Slasher 7.0 dataset | **23/23 lulus** |
| Historical curated release dataset | **21/21 lulus** |
| English/natural-language regression dataset | **27/27 lulus** |
| Canonical-vs-module cross-check | **72/72 cocok** |
| Golden tests | **141 lulus, 0 gagal** |
| JavaScript syntax check | **196/196 file lulus** |
| Dataset schema / diversity | **16.094 soal unik, 1.483 pola** |
| Verification audit | **16.235 input**: 16.169 VERIFIED, 60 EXPECTED-ERROR, 6 NOT_APPLICABLE |

Tidak ada status `FAILED`, `INCOMPLETE`, `APPROXIMATE`, `UNEXPECTED-ERROR`, atau `EXPECTED-ERROR-MISSED` pada audit terakhir.

## Catatan interpretasi

- Angka benchmark mengukur record pada dataset proyek, bukan seluruh kemungkinan variasi soal.
- `EXPECTED-ERROR` berarti input memang dirancang untuk ditolak dengan galat yang aman/terkendali.
- `NOT_APPLICABLE` berarti verifier numerik tidak sesuai dengan jenis hasil, misalnya bentuk simbolik tertentu. Status tersebut bukan klaim verifikasi formal.
- Integral numerik Simpson dan limit dengan sampling adalah pendekatan numerik.
- ODE yang didukung terbatas pada persamaan linear homogen orde dua dengan koefisien konstan; model SPICE penuh dan solver kimia tidak termasuk.

## Cara menjalankan ulang

```bash
npm test
npm run test:quality
npm run test:stress
npm run dataset:check
npm run bench -- --show 25
npm run bench -- --file bug_slasher_7_0 --show 30
npm run bench -- --file natural_language_regression_2026
npm run bench:release
npm run bench:cross
npm run test:golden
npm run audit
npm run check:syntax
npm run release:check
git diff --check
```

## GitHub publication status

Dokumen ini mencatat hasil pemeriksaan source lokal. Perubahan **belum di-commit, belum diberi tag, dan belum di-push** ke GitHub. Gunakan `docs/push-to-github.md` untuk menerapkan source ZIP di Termux dan menjalankan validasi lokal. Publikasi sebaiknya dilakukan setelah hasil di perangkat pengguna juga diperiksa.
