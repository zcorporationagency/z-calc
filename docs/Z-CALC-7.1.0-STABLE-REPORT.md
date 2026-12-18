# Z-CALC 7.1.0 — Stable Release Report

**Tanggal pemeriksaan:** 18 Desember 2026  
**Versi paket/lockfile/CLI:** `7.1.0`  
**Branch lokal:** `v7.1.0`  
**Runtime pemeriksaan:** Node.js `v22.16.0` · Linux x64

## Ringkasan perubahan

- Memperluas data Natural Language Intelligence Indonesia dan English ke versi data `1.1.0`: variasi ejaan/chat shorthand, typo yang dibatasi token, sinonim, pola intent, dan validasi silang.
- Menambah variasi kalimat untuk empat intent yang sudah memiliki handler: gerak proyektil ideal, energi kinetik, KCL, dan KVL. Perluasan ini tidak mengklaim solver baru di luar cakupan modul yang telah tersedia.
- Memperkuat ekstraksi naratif untuk kata kerja gerak/peluncuran, istilah massa/kecepatan, dan deskripsi arus masuk/keluar.
- Menyinkronkan `package.json`, `package-lock.json`, dokumentasi, dan CLI pada rilis stabil `7.1.0`.
- Mengganti quality gate bernama development dengan `npm run quality:check`; catatan fase sebelum rilis tetap disimpan sebagai arsip historis.

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
|---|---:|
| Suite tes gabungan | **87 lulus · 0 gagal** |
| Legacy smoke suite | 77 kasus |
| Tes unit | 38 lulus · 0 gagal |
| Pemeriksaan sintaks JavaScript | 215/215 file |
| Dataset utama | 16.109 kasus · 1.498 pola |
| Quick benchmark | 2.342/2.342 · 100% |
| Benchmark silang | 72/72 · 100% |
| Regression dataset 7.1 | 7/7 · 100% |
| Release/package check | Lulus; 147 file NPM · 1.247,8 KiB unpacked |

### Snapshot performa

Di Node.js `v22.16.0` pada Linux x64, 50 iterasi terukur setelah warm-up menghasilkan median berikut:

| Jalur | p50 |
|---|---:|
| Aritmetika kanonis | 0,772 ms |
| Energi kinetik | 3,334 ms |
| Narasi gerak proyektil | 2,943 ms |
| KCL | 2,947 ms |
| Determinan matriks | 0,444 ms |

Angka performa adalah observasi pada satu lingkungan, bukan ambang atau jaminan lintas perangkat.

## Batasan dan pekerjaan yang belum dilakukan

- NLP tetap mengenali pola yang tercakup dalam database/handler; ini bukan pemahaman bebas untuk semua kalimat manusia.
- Model proyektil memakai asumsi ideal; KCL/KVL hanya memeriksa keseimbangan total besaran yang diberikan.
- Pemeriksaan manual pada Termux/Android dan terminal desktop belum dilakukan pada perangkat fisik.
- Tidak ada commit, tag Git, push GitHub, publikasi NPM, ataupun deployment eksternal yang dibuat dalam pemeriksaan ini.
- `npm run quality:check` disediakan sebagai quality gate gabungan; komponen tes, sintaks, dataset, benchmark, performa, dan release-check telah diperiksa. Hasil di atas mencatat masing-masing pemeriksaan, bukan klaim bahwa satu pemanggilan umbrella command telah selesai.

## Integritas sumber

Arsip unggahan asli tidak diubah. Perubahan dilakukan pada salinan kerja dan dikemas sebagai source ZIP terpisah. Folder database runtime pengguna tidak disertakan; Git metadata tetap dipertahankan untuk memudahkan pemeriksaan dan kelanjutan kerja lokal.
