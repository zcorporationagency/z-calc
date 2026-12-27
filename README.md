<p align="center">
  <img src="https://files.catbox.moe/68g9ne.png" alt="Z-CALC — Math, Science & Electronics Solver" width="100%">
</p>

<h1 align="center">Z-CALC</h1>

<p align="center">
  <strong>MATH · SCIENCE · ELECTRONICS SOLVER</strong><br>
  Local-first calculation engine untuk Bahasa Indonesia dan English.<br>
  <sub>CLI lintas platform · 22 modul solver · Headless API · Layer 07 integrations</sub>
</p>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22%2B-183A2A?style=flat-square&logo=nodedotjs&logoColor=9BE7B0" alt="Node.js 22+"></a>
  &nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-26352E?style=flat-square&labelColor=101813&color=26352E" alt="Apache License 2.0"></a>
  &nbsp;
  <img src="https://img.shields.io/badge/Release-7.7.0%20%C2%B7%207.7.7.7.7%20update-174C3A?style=flat-square&labelColor=101813" alt="Z-CALC Release 7.7.0 - 7.7.7.7.7 update">
  <br>
  <img src="https://img.shields.io/badge/22-SOLVER%20MODULES-315B3D?style=flat-square&labelColor=101813" alt="22 solver modules">
  &nbsp;
  <img src="https://img.shields.io/badge/Mode-Local--First-315B3D?style=flat-square&labelColor=101813" alt="Local first">
  &nbsp;
  <img src="https://img.shields.io/badge/LAYER-07%20CONNECTED-174C3A?style=flat-square&labelColor=101813" alt="Layer 07 connected">
  <br><br>
  <sub><code>IDENTITY RECORD // NODE 07</code></sub><br>
  <img src="https://img.shields.io/badge/DEVELOPER-ZEPARDON%20DECODE-9BE7B0?style=for-the-badge&labelColor=07110C&color=183A2A" alt="Developer: ZEPARDON DECODE">
  <br><br>
  <img src="https://img.shields.io/badge/-LARP%20lain%20iwakura-202B25?style=flat-square&labelColor=101813" alt="LARP lain iwakura">
  &nbsp;
  <img src="https://img.shields.io/badge/THE-wired-315B3D?style=flat-square&labelColor=101813" alt="THE wired">
  &nbsp;
  <img src="https://img.shields.io/badge/FANDOM-serial%20experiment%20lain-174C3A?style=flat-square&labelColor=101813" alt="Fandom Serial Experiment Lain">
  &nbsp;
  <img src="https://img.shields.io/badge/-%E2%80%94%20layer%2007%20%2F%2F%20connected-174C3A?style=flat-square&labelColor=101813" alt="— layer 07 // connected">
</p>

<p align="center">
  <a href="#mulai-cepat">Mulai Cepat</a> ·
  <a href="#toolset-overview">Toolset</a> ·
  <a href="#22-modul-solver">22 Solver</a> ·
  <a href="#layer-07-connected">Layer 07</a> ·
  <a href="#contoh-penggunaan">Contoh</a> ·
  <a href="#dokumentasi">Dokumentasi</a>
</p>

<p align="center"><sub>░▒▓█ &nbsp;<code>PRESENT DAY, PRESENT TIME</code>&nbsp; █▓▒░</sub></p>

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Z-CALC // WIRED INTERFACE                                  NODE 07   │
│                                                                      │
│  ENGINE       local-first              STATUS       connected       │
│  SOLVERS      22 domain modules        INTERFACE    CLI / API / TUI  │
│  BRIDGES      platform + LLM           POLICY       host-controlled │
│                                                                      │
│  "No matter where you are, everyone is always connected."           │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Tentang Z-CALC

**Z-CALC** adalah engine penyelesaian soal matematika, sains, dan elektronika yang berjalan secara lokal. Engine ini dapat digunakan langsung melalui terminal, ditanamkan ke aplikasi JavaScript, atau dihubungkan ke platform pesan dan model bahasa melalui Layer 07.

Z-CALC memproses pola input Bahasa Indonesia dan English yang didukung, meneruskannya ke modul solver yang sesuai, lalu menyajikan hasil, langkah penyelesaian, serta status verifikasi independen bila pemeriksaan tersedia. **AI Brain bersifat opsional**: ia membantu pemahaman bahasa dan orkestrasi tool internal, bukan menggantikan mesin kalkulasi.

> **LOCAL FIRST, AI WHEN NEEDED.** Kalkulasi inti dilakukan oleh engine lokal. Input yang belum didukung ditolak atau diberi status yang sesuai—bukan dijawab dengan perkiraan.

## Toolset Overview

Z-CALC bukan hanya kalkulator terminal. Satu engine kalkulasi yang sama menjadi pusat untuk penggunaan langsung, embedding JavaScript, konektivitas platform, dan integrasi LLM.

| TOOLSET / LAYER | APA YANG DISEDIAKAN | ENTRY POINT / LOKASI |
|---|---|---|
| **Core Solver Engine** | 22 modul untuk aritmatika, aljabar, kalkulus terpilih, fisika, elektronika, geometri, statistik, matriks, keuangan, dan domain terkait. Berjalan lokal tanpa API key. | `core/` · `modules/` |
| **CLI & Interactive TUI** | REPL interaktif, kalkulasi sekali jalan, pemrosesan file soal, stdin, serta Calc Dashboard TUI dengan sembilan halaman. | `node index.js` · `node index.js calc-dashboard tui` |
| **Headless JavaScript API** | `createZCalc()` untuk CommonJS dan ESM, TypeScript declarations, serta sesi yang diisolasi oleh aplikasi host. Tidak menyalakan CLI atau server. | `require('z-calc')` · `import ... from 'z-calc'` |
| **Layer 07 Adapters** | Bridge event untuk Telegram, Discord, WhatsApp Cloud API, dan web. Menangani normalisasi event, batas payload, isolasi sesi, deduplikasi terbatas, dan batch sesuai kontrak adapter. | `layer7/adapters/` |
| **Layer 07 LLM Integrations** | Tool/function calling untuk provider yang didukung serta Custom LLM Adapter SDK untuk model atau protokol milik developer. Transport, autentikasi, dan kredensial tetap dikelola host. | `layer7/integrations/` |
| **Integrity & Operations** | Hash dan HMAC, Integrity Guardian dengan Merkle Tree/Ed25519, dashboard, backup data, serta pemeriksaan kualitas dan paket rilis. | `utils/hash.js` · `integrity/` · `dashboard/` · `tools/` |
| **Optional AI Brain** | Lapisan bantuan bahasa dan orkestrasi tool internal yang terdaftar. Solver lokal tetap menjadi sumber hasil kalkulasi. | `ai/` · konfigurasi melalui CLI |

### Cara komponen terhubung

```text
  USER / APPLICATION HOST
           │
           ├── CLI / Interactive TUI
           ├── Headless JavaScript API
           ├── Layer 07 Platform Adapters
           └── Layer 07 LLM Integrations
                         │
                         ▼
               Z-CALC CALCULATION CORE
          input → normalization → language router
                         │
                         ▼
                 22 DOMAIN SOLVERS
                         │
                         ▼
           result + explanation + verification
```

Adapter dan integrasi menyediakan jalur masuk ke engine yang sama; keduanya bukan solver terpisah. Untuk koneksi jaringan, webhook, autentikasi, API key provider, dan pengiriman hasil kembali ke model, aplikasi host tetap memegang kendali.

### Z-CALC in action

<table>
  <tr>
    <td align="center" width="33%"><strong>Solver Output</strong></td>
    <td align="center" width="33%"><strong>Electronics Solver</strong></td>
    <td align="center" width="33%"><strong>Control Dashboard</strong></td>
  </tr>
  <tr>
    <td align="center"><img src="./img/screenshots/23_calculation_experience_2.png" alt="Contoh hasil kalkulasi Z-CALC dengan status calculation OK" width="100%"></td>
    <td align="center"><img src="./img/screenshots/19_elektronika.png" alt="Contoh kalkulasi elektronika dan pemeriksaan hasil VERIFIED" width="100%"></td>
    <td align="center"><img src="./img/screenshots/47_tui_overview_valid.png" alt="Calc Dashboard TUI halaman Overview dengan status Guardian VALID" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub>Hasil kalkulasi dan status proses.</sub></td>
    <td align="center"><sub>Ohm, daya, dan pembagi tegangan.</sub></td>
    <td align="center"><sub>Monitoring engine dan sembilan halaman TUI.</sub></td>
  </tr>
</table>

### Z-CALC 7.7.0 — "7.7.7.7.7 update"

**Release 7.7.0** · Akurasi & Precision Integrity

Z-CALC 7.7.0 memperkuat akurasi melalui evaluasi rasional eksak, akumulasi statistik yang lebih stabil, pemisahan nilai API dari format tampilan pada helper kuantitas, serta metode integral/turunan numerik adaptif dengan diagnostik galat. Fondasi 7.6.0 tetap dipertahankan: local-first, 22 solver domain, API CommonJS/ESM, dan tanpa runtime dependencies.

| Area | Pembaruan 7.7.0 |
|---|---|
| **Exact arithmetic** | Ekspresi rasional yang didukung memakai BigInt/Fraction/Decimal; hasil eksak dipertahankan selama batas digit terpenuhi. |
| **Numerical stability** | Penjumlahan Neumaier dan deviasi bergeser memperkuat statistik pada magnitude besar yang berdekatan. |
| **Adaptive calculus** | Mode adaptive Simpson dan turunan Richardson mengembalikan estimasi galat serta status konvergensi; Simpson lama tetap menjadi default kompatibel. |
| **Quantity result integrity** | Helper kuantitas mempertahankan nilai API Number; pemformatan teks langkah dilakukan terpisah. Input solver domain masih berbasis IEEE-754 Number. |
| **Perintah presisi** | `ukur`, `lstsq`, `svd`, dan `sertifikat`. Lihat [Perintah Presisi](#perintah-presisi). |
| **Matriks** | Diagnostik condition number dan peringatan matriks sensitif, iterative refinement pada `solve`, eigen decomposition dengan balancing, dan `svd` untuk matriks rank-deficient. |
| **Persamaan** | Persamaan tanpa solusi atau bersolusi tak hingga kini menampilkan keterangan, bukan hasil kosong. |
| **Tema & easter egg** | Jack-o'-Lantern pada tema `halloween` dan easter egg baru `rm -rf ~/memory`. |
| **Verification & regression** | Grup `test/accuracy/` memperluas kasus presisi dan mencegah regresi pada perilaku numerik penting. |

Batas penting: `estimatedError` pada metode adaptif merupakan estimasi numerik, bukan sertifikat matematis untuk semua fungsi. Modul fisika/elektronika juga belum menjadi Decimal end-to-end. Rincian kontrak, contoh pemakaian internal, dan roadmap tersedia di [`docs/Z-CALC-7.7.0-PRECISION-INTEGRITY.md`](docs/Z-CALC-7.7.0-PRECISION-INTEGRITY.md).

### Z-CALC 7.6.0 — Previous stable

Z-CALC 7.6.0 completed the P0–P8 upgrade: stronger calculation output and verification, broader bilingual NLP, expanded local domain coverage, contextual clarification, and opt-in AI fallback. The core remains **local-first** with 22 domain solver modules and no runtime dependencies.

| Area | Pembaruan 7.6.0 |
|---|---|
| **Terminal & output** | Responsive result boxes, ANSI-safe wrapping, compact large-number output, explicit full output, concise default explanations, and truthful verification markers. |
| **Mathematical Core & API** | Complete equation roots, tighter floating-point behavior, consistent units, and correct piped command handling. |
| **Verification Engine** | Shared numerical tolerance policy, root residuals, range checks, and per-equation/per-row residual checks. |
| **NLP Foundation** | Six additional domain schemas wired to parser routing, validated loader data, `--debug-nlp` trace, and evidence-based heuristic confidence. |
| **Local domain solvers** | Finance sequences, multi-value GCD/LCM, word problems, geometry, statistics, dates, conversions, physics, electronics, and probability coverage. |
| **Language database** | Bilingual phrases, synonyms, typing variants, spoken Indonesian number aliases, and separate DEV/TEST intent datasets. |
| **Clarification & AI** | Explicit clarification for missing/ambiguous input; AI Brain defaults OFF and is only an optional fallback after the local path. Failure logging is opt-in and local. |

**Local solve-rate regression:** a fixed corpus of 25 supported prompts measured 21/25 (84.0%) correct-and-verified local solves on the P5 source snapshot, 24/25 (96.0%) on the pre-stabilization P7 snapshot, and 25/25 (100%) on the final 7.6.0 source. The P8 release audit also fixed a multi-item purchase story that had been captured by the single-item solver. This is a bounded corpus result, not a guarantee for arbitrary free-form language. Reproduce it with `npm run bench:local-solve`.

**Release validation:** single-process `npm test` **122/122**; syntax **286/286**; all-pattern benchmark **1,485/1,485**; cross-route **72/72**; NLP DEV/TEST **42/42** and **84/84**; local solve **25/25**; full verification audit **16,269 inputs, no fatal statuses**; package consumer smoke **233 files**.

**Distribution status:** stable source/package candidate prepared locally on 24 December 2026. The local Git release check passes on this source snapshot; no GitHub Release, npm publication, remote push, or public tag has been created. Direct execution was performed on Node.js 22.16.0. CI remains configured for Node.js 22.x/24.x/26.x; Node.js 24.x and 26.x were not directly executed in this environment.

### Z-CALC 7.5.0 — Previous release: Christmas update

Z-CALC 7.5.0 berfokus pada **jawaban yang jujur**: soal yang tidak dikenali ditolak, bukan ditebak atau dialihkan ke modul yang keliru. Update ini juga membawa tema `christmas`, easter egg `salju`, perbaikan akurasi, dan perluasan fitur matematika.

| Area | Pembaruan 7.5.0 |
|---|---|
| **Problem routing** | Soal cerita umur-perbandingan, jumlah/selisih, dan harga satuan diarahkan dengan benar. Soal cerita yang tidak dipahami ditolak, bukan diperlakukan sebagai data statistik. |
| **Calculation accuracy** | Persen berantai dihitung berurutan (`200+10%+10%` = `242`), diskon bertingkat diterapkan berurutan, dan integral tentu yang divergen ditolak. |
| **Mathematics** | Pertidaksamaan polinomial, persamaan nilai mutlak linear, akar kompleks, ekspansi aljabar, penyederhanaan pecahan dengan domain, `sin^2(x)`, logaritma berbasis argumen kedua, akar pangkat ganjil negatif, bunga tunggal ringkas, konversi luas/basis bilangan, dan metode biseksi. |
| **Matrix & language handling** | Verifikasi rank memakai toleransi pivot; `eigen` juga menghitung eigenvalue matriks non-simetris; beberapa frasa gabungan dan English dikenali pada mode default. |
| **Terminal theme** | Tema `christmas` untuk startup, panel HASIL, dan Calc Dashboard TUI, termasuk dukungan ASCII. Easter egg `salju` menampilkan hujan salju dan boneka salju. |

Perubahan perilaku yang perlu diperhatikan: `log(8,2)` sekarang berarti logaritma basis 2 dari 8. Sebagian fitur baru belum memiliki verifier independen; akar kompleks derajat 3 ke atas dapat berstatus `PARTIAL`. Detail cakupan dan batasnya tersedia di [`catalog.md`](catalog.md), sedangkan daftar perubahan lengkap ada di [`CHANGELOG.md`](CHANGELOG.md).

**Status distribusi 7.5.0:** kandidat lokal yang disiapkan pada 23 Desember 2026. Belum ada Git tag, GitHub Release, atau publikasi npm. Validasi yang tercatat pada Node.js 22.x: `npm test` 110/110, pemeriksaan sintaks 266/266, golden 141/141, benchmark `--per-pattern 3` 3092/3092, dan package consumer smoke lulus. Audit penuh serta validasi Node.js 24/26 belum dijalankan.

## Daftar Isi

- [Tentang Z-CALC](#tentang-z-calc)
- [Toolset Overview](#toolset-overview)
- [Mulai Cepat](#mulai-cepat)
- [Fitur Utama](#fitur-utama)
- [Cakupan dan Batasan](#cakupan-dan-batasan)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi](#instalasi)
- [Public API Headless](#public-api-headless)
- [Memilih Jalur Integrasi](#memilih-jalur-integrasi)
- [Adapter Platform — Layer 07 // Connected](#layer-07-connected)
- [LLM Tool Bridge](#llm-tool-bridge)
- [Menjalankan Z-CALC](#menjalankan-z-calc)
  - [Tampilan Startup dan Tema](#tampilan-startup-dan-tema)
- [Bahasa dan Format Angka](#bahasa-dan-format-angka)
- [AI Brain Opsional](#ai-brain-opsional)
- [22 Modul Solver](#22-modul-solver)
  - [Galeri Contoh Solver](#galeri-contoh-solver)
- [Perintah Presisi](#perintah-presisi)
- [Contoh Penggunaan](#contoh-penggunaan)
- [Alur Pemrosesan](#alur-pemrosesan)
- [Hash dan Integritas](#hash-dan-integritas)
- [Integrity Guardian](#integrity-guardian)
- [Calc Dashboard](#calc-dashboard)
- [Penyimpanan dan Backup](#penyimpanan-dan-backup)
- [Pengujian dan Benchmark](#pengujian-dan-benchmark)
- [Struktur Proyek](#struktur-proyek)
- [Dokumentasi](#dokumentasi)
- [Catatan Perubahan](#catatan-perubahan)
- [Dukungan](#dukungan)
- [Easter Egg Terminal](#easter-egg-terminal)
- [Lisensi](#lisensi)

## Mulai Cepat

**Prasyarat:** Node.js 22 atau lebih baru. Tidak ada dependensi runtime pihak ketiga yang wajib dipasang.

**1. Jalankan dari terminal**

```bash
git clone https://github.com/zcorporationagency/z-calc.git
cd z-calc
node index.js
```

**2. Gunakan sebagai pustaka JavaScript**

```js
const { createZCalc } = require('./lib'); // atau require('z-calc') bila dipasang sebagai paket

const calc = createZCalc();
const run = calc.execute('what is 15% of 80', { sessionId: 'demo' });

console.log(run.result.formatted);      // "12"
console.log(run.verification.status);   // "CALCULATION_OK"
calc.close();
```

**3. Hubungkan ke bot atau model AI**

Lihat [Memilih Jalur Integrasi](#memilih-jalur-integrasi) untuk menentukan antara adapter platform pesan, LLM Tool Bridge, atau Custom LLM Adapter SDK.

> **Catatan distribusi:** arsip ini menyediakan source project dan paket lokal yang dapat dibangun dengan `npm pack`. Publikasi ke registry npm tidak dilakukan oleh proses pembuatan arsip ini.

## Fitur Utama

### Inti kalkulasi

| Fitur | Keterangan |
|---|---|
| **Local-first** | Kalkulasi inti berjalan secara lokal dan tidak membutuhkan API key. |
| **Bilingual** | Router Bahasa Indonesia dan English untuk pola input yang didukung. Klasifikasi intent lokal mencakup 21 kategori modul; ekstraksi slot semantic-tool khusus tetap tersedia untuk empat topik sains/elektronika. |
| **22 modul solver** | Matematika, kalkulus, fisika dasar, elektronika, keuangan, tanggal, dan domain terkait. |
| **Scientific Engine** | Model gerak proyektil ideal, pemeriksaan residual KCL/KVL, serta impedansi kompleks dan sudut fase untuk rangkaian seri RLC. |
| **Calculation Experience 2.0** | Objek `run.experience` dengan delapan tahap penyelesaian, dengan mempertahankan field hasil public API yang sudah ada. |
| **Hasil eksak** | Pecahan, integer besar, dan penyederhanaan akar pada operasi tertentu. |
| **Langkah penyelesaian** | Rumus, substitusi, dan uraian sesuai kemampuan masing-masing modul. |
| **Verifikasi independen** | Sebagian hasil numerik diperiksa ulang melalui interpreter referensi terpisah. |
| **Sistem satuan** | Konversi dan pemeriksaan dimensi untuk besaran yang didukung. |
| **Fungsi pengguna** | Definisi fungsi, evaluasi, turunan, tabel nilai, dan plot untuk bentuk tertentu. |

### Integrasi dan Layer 07

| Fitur | Keterangan |
|---|---|
| **Public API headless** | `createZCalc()` untuk CommonJS dan ESM dengan TypeScript declarations serta isolasi sesi. |
| **Layer 07 // Connected** | Adapter Telegram, Discord, WhatsApp Cloud API, dan web, dengan tenant/session isolation, deduplikasi terbatas, retry balasan, dan batch webhook. |
| **LLM Tool Bridge** | Schema function/tool calling native untuk OpenAI, Anthropic, dan Gemini. Kredensial provider tetap dikelola aplikasi host. |
| **Custom LLM Adapter SDK** | Antarmuka universal untuk LLM buatan sendiri. Normalisasi request/response dan validasi tool ditangani Z-CALC; transport tetap milik aplikasi host. |

### Antarmuka dan operasional

| Fitur | Keterangan |
|---|---|
| **CLI fleksibel** | Mode interaktif, argumen terminal, file soal, dan stdin. |
| **Interactive TUI** | Dashboard terminal dua panel dengan sembilan halaman, navigasi berbasis konfirmasi, autentikasi operator, dan toggle tervalidasi. |
| **Penyimpanan lokal** | Riwayat, pengaturan, variabel, fungsi, dan state pengguna. |
| **Integritas proyek** | Hashing, HMAC, Merkle Tree, dan Ed25519 melalui modul terkait. |
| **AI Brain opsional** | Membantu memahami maksud input dan mengorkestrasi tool internal yang terdaftar. |
| **Release quality gate** | `npm run quality:check` memvalidasi dataset correctness, regresi lintas versi, sintaks, benchmark, observasi performa, serta metadata dan paket rilis. Full suite dan package consumer smoke test dijalankan sebagai langkah CI terpisah. |

## Cakupan dan Batasan

| Didukung | Di luar cakupan |
|---|---|
| Aritmatika, aljabar, kalkulus terpilih, geometri, statistik, dan matriks | Pemahaman sempurna atas seluruh kalimat bebas |
| Soal cerita terstruktur dalam Bahasa Indonesia dan English | AI sebagai pengganti mesin hitung lokal |
| Fisika dasar, termasuk gerak proyektil ideal | Simulasi rangkaian kompleks atau SPICE penuh |
| Elektronika dasar, termasuk pemeriksaan total KCL/KVL dan fase seri RLC | Solver jaringan multi-cabang/nodal/mesh umum |
| Kalkulus numerik untuk ekspresi yang dapat dievaluasi | Integral simbolik universal untuk semua fungsi |
| ODE linear homogen orde dua dengan koefisien konstan | Solver ODE umum untuk sistem nonlinier atau koefisien berubah |
| Konversi satuan, fungsi pengguna, tabel, dan plot | Solver kimia khusus atau simulasi multiphysics |
| Tanggal dan perhitungan keuangan harian | Saran finansial atau data harga pasar real-time |
| AI untuk bantuan bahasa dan orkestrasi tool internal | Marketplace plugin eksternal bebas |

Z-CALC hanya menjanjikan dukungan untuk pola dan model yang telah diimplementasikan. Status verifikasi memiliki arti berikut:

- `VERIFIED` — pemeriksaan independen yang tersedia cocok dengan hasil solver dalam toleransi pengujian.
- `FAILED` — pemeriksaan independen menemukan ketidaksesuaian.
- `INCOMPLETE` — verifier tidak dapat menyelesaikan pemeriksaan yang diharapkan. Hasil belum dapat dianggap terverifikasi.
- `NOT_APPLICABLE` — tidak tersedia pemeriksaan numerik independen yang sesuai. Status ini bukan bukti formal kebenaran.

Integral numerik dan limit berbasis sampling menghasilkan pendekatan numerik. Turunan implisit dan ODE menghasilkan bentuk simbolik untuk kelas persamaan yang didukung; validasi simbolik formal umum tidak dijanjikan.

## Persyaratan Sistem

| Komponen | Persyaratan |
|---|---|
| Runtime | Node.js **22 atau lebih baru** |
| Rekomendasi | Node.js 22.x, sesuai konfigurasi `.nvmrc` |
| Platform | Linux, macOS, Windows, dan Termux (Android) |
| Dependensi runtime | Tidak ada dependensi pihak ketiga wajib |
| Koneksi internet | Tidak diperlukan untuk solver lokal; diperlukan untuk AI Brain |
| Terminal | Terminal interaktif disarankan untuk prompt dan dashboard |

Periksa versi runtime yang tersedia:

```bash
node --version
npm --version
```

Jika runtime di bawah Node.js 22, CLI berhenti dengan pesan yang jelas dan exit code `2`, bukan berjalan dengan perilaku tidak terdefinisi:

<p align="center">
  <img src="./img/screenshots/07_cli_node_version_check.png" alt="Z-CALC menolak berjalan di Node.js 18.20.4 dan menampilkan pesan membutuhkan Node.js 22 atau lebih baru" width="92%">
</p>

_Keluaran aktual `node index.js --help` pada Node.js 18.20.4: CLI menolak runtime yang tidak memenuhi minimum dan keluar dengan kode 2._

## Instalasi

### Linux / macOS

```bash
# Jika menggunakan NVM
nvm install
nvm use

git clone https://github.com/zcorporationagency/z-calc.git
cd z-calc
node index.js
```

Jika NVM tidak digunakan, instal Node.js versi 22 atau lebih baru melalui installer resmi atau pengelola versi yang tersedia.

### Windows

1. Instal Node.js 22 atau lebih baru.
2. Buka PowerShell atau Windows Terminal.
3. Jalankan perintah berikut:

```powershell
git clone https://github.com/zcorporationagency/z-calc.git
cd z-calc
node index.js
```

### Termux (Android)

```bash
pkg update && pkg upgrade -y
pkg install -y git nodejs-lts python
node --version

git clone https://github.com/zcorporationagency/z-calc.git
cd z-calc
node index.js
```

> **Catatan Termux:** Z-CALC membutuhkan Node.js versi 22 atau lebih baru. Jika paket `nodejs-lts` pada repositori Termux masih di bawah versi tersebut, siapkan runtime Node.js 22+ yang kompatibel sebelum menjalankan aplikasi.

### Menjalankan dari source ZIP

Ekstrak arsip ke direktori kerja, masuk ke folder hasil ekstraksi, lalu jalankan `node index.js`. Arsip source tidak memuat `node_modules`, database pengguna, backup, atau kredensial. Untuk menerapkan arsip ke clone Git yang sudah ada, salin isi folder `z-calc/` ke root clone, jalankan `npm test`, lalu commit dan push seperti biasa. Untuk batas dan status kandidat rilis, lihat [`CHANGELOG.md`](CHANGELOG.md).

### Memperbarui dari versi lama

Rilis ini berupa **satu folder `z-calc/` utuh**, bukan patch. Untuk memperbarui, ganti seluruh folder lama dengan folder baru:

1. Ekstrak arsip rilis sampai muncul folder `z-calc/`.
2. Ganti nama folder lama menjadi cadangan, misalnya `z-calc-lama`.
3. Pindahkan folder `z-calc/` yang baru ke lokasi yang sama dengan folder lama.
4. Jalankan `node index.js` untuk mencoba, atau `npm test` untuk memeriksa seluruh pengujian.

Data pengguna (database, backup, state sesi) disimpan di luar folder instalasi, yaitu `~/.zcalc/data/` (atau `ZCALC_DATA_DIR`). Karena itu mengganti folder program tidak menghapus data. Lihat [Penyimpanan dan Backup](#penyimpanan-dan-backup).

### Dependensi

Tidak ada dependensi runtime pihak ketiga yang wajib dipasang untuk menjalankan solver inti. Karena itu, `npm install` tidak diperlukan untuk penggunaan dasar. Perintah `npm` digunakan untuk menjalankan script pengujian dan audit proyek.

## Public API Headless

> **Public API 7.7.0:** API headless merupakan antarmuka paket yang didukung untuk CommonJS dan ESM. Integrasi platform dan LLM memakai subpath Layer 07 yang tercantum pada `package.json` exports.

Paket Z-CALC 7.7.0 menyediakan public API CommonJS/ESM melalui root package. API berjalan di proses aplikasi host, tidak menyalakan CLI, tidak membuat HTTP server, tidak memuat AI Brain secara otomatis, dan tidak mewajibkan persistence ke disk.

```js
const { createZCalc } = require('z-calc');

const calc = createZCalc({ language: 'auto', verification: true });
const result = calc.execute('what is 15% of 80', {
  sessionId: 'telegram:tenant-1:chat-42',
});

console.log(result.result.formatted); // "12"
console.log(result.verification.status);
```

Setiap `sessionId` memiliki Pipeline sendiri. Nilai `ans`, variabel, fungsi pengguna, bahasa, dan mode sudut tidak dibagi dengan sesi lain. Untuk aplikasi multi-tenant, namespace ID berdasarkan platform, tenant, dan conversation; jangan memakai satu ID global untuk semua pengguna.

```js
const calc = createZCalc();
calc.execute('x = 10', { sessionId: 'chat:a' });
calc.execute('x = 3', { sessionId: 'chat:b' });

console.log(calc.execute('x + 1', { sessionId: 'chat:a' }).result.value); // 11
console.log(calc.execute('x + 1', { sessionId: 'chat:b' }).result.value); // 4
```

`execute()` saat ini sinkron karena Pipeline inti juga sinkron. Memanggilnya dengan `await` tetap valid, tetapi tidak membuat kalkulasi berjalan non-blocking. Batas input, BigInt, kedalaman, dan jumlah sesi tetap berlaku. Timeout JavaScript biasa tidak dapat menghentikan operasi sinkron yang sedang memblokir event loop; preemption keras memerlukan worker thread atau child process pada host.


Untuk input persamaan, `result.kind` bernilai `roots` dan `result.value` berisi seluruh akar yang dikembalikan solver (angka real atau objek kompleks `{ re, im }`). Gunakan `result.formatted` untuk tampilan. Field `result.unit` dikosongkan ketika satuan sudah tercantum di teks hasil agar tidak terduplikasi oleh klien.

Kontrak API dan batas arsitektur dijelaskan di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) serta [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md). Deklarasi tipe tersedia melalui `index.d.ts`.

## Memilih Jalur Integrasi

> `THE WIRED` — dua jalur menuju engine yang sama: manusia dan mesin.

Z-CALC dapat dihubungkan ke lingkungan luar melalui dua jalur yang terpisah. Keduanya memakai engine kalkulasi yang sama, sehingga hasil dan status verifikasinya konsisten.

### Ikhtisar

```text
Jalur 1 — Platform pesan (pengguna manusia)
  Pengguna ──> Telegram / Discord / WhatsApp / Web ──> z-calc/layer7/adapters ──> Z-CALC ──> balasan ke pengguna

Jalur 2 — Model AI (LLM)
  Model AI ──> permintaan tool ──> z-calc/layer7/integrations ──> Z-CALC ──> hasil + status verifikasi ──> kembali ke model
```

| | `z-calc/layer7/adapters` | `z-calc/layer7/integrations` |
|---|---|---|
| **Menghubungkan ke** | Platform pesan: Telegram, Discord, WhatsApp Cloud API, web | Model AI (LLM) |
| **Pihak yang berinteraksi** | Pengguna manusia | Model AI melalui tool/function calling |
| **Contoh kasus** | Bot Telegram yang dapat menyelesaikan soal | LLM buatan sendiri yang memanggil Z-CALC untuk perhitungan |
| **API utama** | `createAdapterBridge()`, `createTelegramAdapter()`, dan sejenisnya | `createLlmToolBridge()`, `createCustomLlmAdapter()` |

> **Path integrasi 7.7.0:** gunakan `z-calc/layer7/adapters` untuk platform pesan dan `z-calc/layer7/integrations` untuk LLM. `ai/` tetap merupakan orkestrasi AI internal, bukan konektor LLM eksternal.

> **Catatan penamaan:** `createCustomLlmAdapter` memakai kata "adapter", tetapi berada di `layer7/integrations`, terpisah dari `layer7/adapters` yang khusus untuk platform pesan.

### Panduan pemilihan

| Kebutuhan | Gunakan |
|---|---|
| Menjalankan Z-CALC dari terminal | `node index.js` (tanpa integrasi) |
| Memakai Z-CALC di dalam kode JavaScript | `createZCalc()` — lihat [Public API Headless](#public-api-headless) |
| Membuat bot Telegram, Discord, WhatsApp, atau web | `z-calc/layer7/adapters` |
| Memberi LLM OpenAI, Anthropic, atau Gemini kemampuan menghitung | `createLlmToolBridge()` |
| Memberi LLM buatan sendiri, model privat, atau model lokal kemampuan menghitung | `createCustomLlmAdapter()` |

### Custom LLM Adapter SDK

Model bahasa umumnya kurang andal untuk perhitungan. Dengan adapter ini, model hanya meminta perhitungan melalui tool call; Z-CALC yang menghitung dan memverifikasi hasilnya.

```text
1. Aplikasi host ──> createRequest()      menyiapkan permintaan dan daftar tool
2. Aplikasi host ──> send()               mengirim ke model (kode milik host)
3. Model         ──> balasan berisi tool call, misalnya {"input": "sqrt(144)"}
4. Adapter       ──> normalizeResponse()  mengekstrak tool call dari balasan
5. Z-CALC        ──> menghitung dan memverifikasi hasil
6. Adapter       ──> formatToolResults()  membungkus hasil untuk dikirim kembali
7. Aplikasi host ──> memasukkan hasil ke giliran model berikutnya
```

`run()` menjalankan langkah 1 sampai 6. Langkah 7 **tidak otomatis**: aplikasi host menentukan cara mengirim hasil kembali ke model.

Callback yang disediakan oleh developer:

| Callback | Fungsi | Status |
|---|---|---|
| `normalizeRequest` | Mengubah envelope permintaan ke format yang dikenali model | Opsional; identity default |
| `send` | Mengirim permintaan ke model (HTTP, socket, atau runtime lokal) | Wajib untuk `run()`; opsional pada mode manual |
| `normalizeResponse` | Mengekstrak daftar tool call dari balasan model dalam bentuk `[{ id, name, args }]` | Wajib |
| `formatToolResults` | Mengubah hasil perhitungan ke format yang diterima model | Disarankan |

Contoh lengkap (ganti `myModel.generate` dengan client model Anda):

```js
const { createZCalc } = require('z-calc');
const { createCustomLlmAdapter } = require('z-calc/layer7/integrations');

const calc = createZCalc();

const model = createCustomLlmAdapter({
  calc,
  protocol: 'rest', // rest | json-rpc | websocket | local | custom (label kontrak)
  normalizeRequest: ({ request, tools }) => ({ prompt: request.prompt, functions: tools }),
  normalizeResponse: (res) => (res.calls || []).map((c) => ({
    id: c.id,
    name: c.tool,
    args: c.parameters, // harus berbentuk { input: "..." }
  })),
  send: async (payload) => myModel.generate(payload),
  formatToolResults: (results) => results.map((r) => ({
    tool_call_id: r.id,
    content: r.result.result.formatted,
  })),
});

const run = await model.run(
  { prompt: 'Solve 3x + 4 = 19' },
  { sessionId: 'user-1:chat-1' }, // ditetapkan oleh aplikasi host, bukan oleh model
);

console.log(run.toolResults); // kirim kembali ke model
calc.close();
```

Untuk mengendalikan transport secara mandiri (misalnya melalui WebSocket), gunakan mode manual tanpa `send`:

```js
const payload = model.createRequest({ prompt: 'Calculate 21 * 2' });
const response = await mySocket.send(payload); // transport milik host
const { results } = model.executeResponse(response, { sessionId: 'user-1:chat-1' });
```

### Ketentuan dan batasan

- Tool hanya menerima **satu argumen string bernama `input`**. Field lain, termasuk `sessionId`, ditolak.
- `sessionId` **harus berasal dari kode host**, tidak boleh dari prompt atau output model. Ketentuan ini mencegah satu pengguna mengakses sesi pengguna lain.
- Jumlah tool call per `run()` dibatasi oleh `maxToolCalls` (default 4, rentang 1 sampai 32).
- Nilai `protocol` hanya berfungsi sebagai label kontrak. Nilai tersebut tidak membuka koneksi jaringan dan tidak menjalankan model lokal.
- Koneksi, API key, autentikasi, retry, dan rate limit menjadi tanggung jawab aplikasi host. Jangan menyertakan API key dalam request yang dapat dicatat atau dikirim ke model.
- Hasil dan status verifikasi berasal dari Z-CALC dan tidak boleh digantikan oleh perkiraan model.
- Pengujian saat ini memakai mock lokal. Koneksi langsung ke endpoint REST, server WebSocket, atau runtime model tertentu belum diuji.

Panduan integrasi dan kontrak idempotency terkini tersedia di [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md) dan [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

<a id="layer-07-connected"></a>
## Adapter Platform — Layer 07 // Connected

> `LAYER 07` — *no matter where you are, everyone is always connected.*

> **— layer 07 // connected** adalah lapisan konektivitas Z-CALC 7.7.0. Lapisan ini menghubungkan calculation engine yang sama ke beberapa platform tanpa menjadikan setiap platform sebagai solver baru. Jumlah solver domain tetap **22 modul**.

Z-CALC 7.7.0 menyediakan bridge tanpa ketergantungan SDK platform untuk Telegram, Discord, WhatsApp Cloud API, dan web app. Adapter menormalisasi event masuk menjadi pesan standar lalu meneruskannya ke `createZCalc()` melalui `createAdapterBridge()`. Token, webhook HTTP, koneksi jaringan, verifikasi signature, SDK platform, dan kebijakan retry jaringan tetap dikelola aplikasi host.

```js
const { createZCalc } = require('z-calc');
const { createAdapterBridge, createTelegramAdapter } = require('z-calc/layer7/adapters');

const calc = createZCalc({ maxSessions: 5000, rateLimit: { maxRequests: 30, windowMs: 60000 } });
const telegram = createTelegramAdapter({
  tenantId: 'production-bot',
  sendMessage: (chatId, text, options) => bot.sendMessage(chatId, text, options),
});
const bridge = createAdapterBridge({ calc, adapters: [telegram] });

// Panggil dari handler update milik SDK Telegram.
await bridge.handle('telegram', update);
```

Setiap sesi di-hash dari platform, tenant, conversation, dan user. Default `sessionScope: 'user-conversation'` mencegah pengguna dalam satu grup berbagi `ans`, variabel, atau fungsi. Perintah `/zcalc help`, `/zcalc clear`, `/zcalc lang id|en`, dan `/zcalc angle deg|rad` disediakan oleh bridge. Gunakan `createDiscordAdapter`, `createWhatsAppAdapter`, atau `createWebAdapter` untuk payload dari platform terkait. Telegram forum topics memakai session scope terpisah; channel posts tanpa field `from` juga didukung.

WhatsApp Cloud API dapat mengirim lebih dari satu pesan dalam satu webhook. Gunakan `handleBatch()` agar seluruh pesan yang didukung diproses (default maksimum 50 pesan per payload); `handle()` tetap mempertahankan kontrak satu hasil dan hanya memproses pesan pertama. Contoh: `await bridge.handleBatch('whatsapp', webhookPayload)`. Atur `maxBatchMessages` sesuai batas aplikasi host.

Bridge juga melakukan deduplikasi event yang memiliki `messageId` (default TTL 5 menit, maksimum 5.000 entri per instance). Jika kalkulasi sudah dijalankan tetapi pengiriman balasan gagal, webhook retry akan mengirim ulang balasan tersimpan tanpa menjalankan kalkulasi stateful sekali lagi. Default tetap process-local. Untuk koordinasi idempotency lintas proses, adopter dapat menyuplai `idempotencyStore` dengan operasi atomik `claim`, `get`, `set`, dan `claimPending`; Z-CALC tidak memasang atau mewajibkan Redis/database. `createMemoryIdempotencyStore()` disediakan sebagai implementasi referensi dalam satu proses. State kalkulator (variabel, `ans`, fungsi, dan preferensi sesi) tetap berada di instance `createZCalc()` sehingga deployment multi-process harus mengatur session affinity atau state strategy sendiri. Signature webhook wajib diverifikasi di host sebelum payload diteruskan, dan delivery callback sebaiknya memakai mekanisme idempotensi provider bila tersedia.

**Fitur adaptor yang tersedia:**

- **Normalisasi event:** payload platform diubah menjadi bentuk pesan internal (`tenantId`, `userId`, `conversationId`, `messageId`, dan `text`).
- **Isolasi sesi:** identitas sesi di-hash dari platform, tenant, conversation, dan user; Telegram forum topic juga dipisahkan.
- **Perintah sesi:** `/zcalc help`, `/zcalc clear`, `/zcalc lang id|en`, dan `/zcalc angle deg|rad`.
- **Batas operasional:** validasi ID/payload, batas ukuran pesan/balasan, batas ukuran batch WhatsApp, TTL cache dedupe, serta batas jumlah entri cache.
- **Pengiriman opsional:** callback `sendMessage`, `sendText`, atau `sendReply` disediakan oleh host; tanpa callback, bridge tetap dapat mengembalikan hasil terstruktur ke aplikasi.
- **Retry aman untuk state:** ketika delivery gagal setelah kalkulasi berhasil, bridge menyimpan balasan pada cache lokal agar event yang sama dapat mencoba delivery kembali tanpa mengulang kalkulasi. Adopter dapat menginjeksi `idempotencyStore` untuk idempotency lintas proses dengan operasi atomik.

Adapter bukan server webhook dan tidak melakukan login ke platform. Aplikasi host tetap harus menerima request, memverifikasi signature/token, melakukan autentikasi/otorisasi, menerapkan rate limit lintas instance, mengelola session affinity/state kalkulator, dan memanggil `handle()` atau `handleBatch()` dari handler platform. Bila memakai `idempotencyStore`, implementasi store harus menjamin atomic claim; lihat spesifikasi Phase 5.

## LLM Tool Bridge

Z-CALC menyediakan schema function/tool calling native untuk OpenAI, Anthropic, dan Gemini. LLM tidak menghitung sendiri melalui bridge ini; model meminta tool, lalu engine Z-CALC menghitung dan hasilnya dikembalikan ke host. API key dan request provider tetap milik host.

```js
const { createZCalc } = require('z-calc');
const { createLlmToolBridge } = require('z-calc/layer7/integrations');

const calc = createZCalc();
const tools = createLlmToolBridge({ calc });
const providerTools = tools.tools('openai');

// `modelResponse` adalah jawaban dari SDK/provider yang dipanggil host.
const toolResults = tools.executeResponse('openai', modelResponse, {
  sessionId: 'tenant-1:user-42:conversation-7', // ditetapkan host, bukan model
});
```

Bridge mendukung format tool calls OpenAI Chat Completions/Responses, Anthropic `tool_use`, dan Gemini `functionCall`. Argumen model hanya boleh berisi `input`; `sessionId` wajib diinjeksi dari konteks tepercaya host untuk mencegah perpindahan sesi. Eksekusi dibatasi melalui `maxToolCalls` (default 4). Host tetap bertanggung jawab mengirim hasil tool kembali ke provider dan melanjutkan giliran model.

### Custom LLM Adapter SDK — provider buatan developer

Developer dapat menghubungkan model privat/buatan sendiri tanpa menambahkan kode provider ke core Z-CALC. Gunakan `createCustomLlmAdapter()` (alias: `createUniversalLlmAdapter()`) dengan protocol `rest`, `json-rpc`, `websocket`, `local`, atau `custom`. Host menyediakan `send`, `normalizeRequest`, dan `normalizeResponse` sesuai API/model miliknya:

```js
const { createZCalc } = require('z-calc');
const { createCustomLlmAdapter } = require('z-calc/layer7/integrations');

const calc = createZCalc();
const privateModel = createCustomLlmAdapter({
  calc,
  protocol: 'custom', // rest | json-rpc | websocket | local | custom
  normalizeRequest: ({ request, tools }) => ({
    prompt: request.prompt,
    functions: tools,
  }),
  normalizeResponse: (response) => response.toolCalls.map((call) => ({
    id: call.id,
    name: call.name,
    args: call.arguments,
  })),
  // Callback ini milik host: SDK, HTTP client, socket, atau local runtime.
  send: async (request) => myPrivateModel.generate(request),
});

const outcome = await privateModel.run(
  { prompt: 'Solve 3x + 4 = 19' },
  { sessionId: 'tenant-a:user-42:conversation-7' }, // ditetapkan host
);
// outcome.toolResults dapat dipetakan dan dikirim host kembali ke model.
```

Envelope request menyediakan schema tool netral dengan satu argumen `input`. `normalizeResponse` wajib mengembalikan array `{ id?, name, args }`; hanya tool Z-CALC yang cocok yang dijalankan. Opsi transport juga dapat dipakai tanpa `send`: host mengirim sendiri request dari `createRequest()` lalu memproses response melalui `executeResponse()`. Detail kontrak integrasi tersedia di [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md).

**Batas integrasi:** SDK ini tidak membuka koneksi REST/WebSocket, tidak memanggil runtime lokal secara otomatis, tidak menyimpan API key, dan tidak melakukan siklus percakapan lanjutan secara otomatis. Seluruh transport, autentikasi, kredensial, retry, dan pengiriman hasil tool kembali ke model tetap dikelola host. Argumen kalkulasi dibatasi ke `input`, session ID hanya berasal dari host, dan jumlah eksekusi dibatasi melalui `maxToolCalls` (default 4).

Panduan dan kontrak integrasi terkini: [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md).

## Menjalankan Z-CALC

### Mode interaktif

```bash
node index.js
```

Prompt interaktif menggunakan simbol `π>`. Masukkan soal atau ekspresi, kemudian tekan Enter. Z-CALC memilih modul yang sesuai secara otomatis, jadi tidak perlu memanggil modul satu per satu.

Perintah bantuan dasar:

```text
help
bantuan
contoh
?
```

Keluar menggunakan `Ctrl+C` atau perintah keluar yang tersedia di prompt.

### Tampilan Startup dan Tema

Saat mode interaktif dibuka, Z-CALC menampilkan banner startup lalu prompt `π>`. Tema default adalah **NEON**; tema lain dapat dipilih melalui perintah tema di prompt atau dashboard.

#### 🎄 New Theme: CHRISTMAS

<p align="center">
  <img src="./img/screenshots/45_startup_christmas.png" alt="New theme: tampilan startup Z-CALC tema CHRISTMAS dengan banner putih-biru es dan topi sinterklas" width="100%">
</p>

_**New theme · CHRISTMAS** (7.5.0): jalankan `node index.js --theme=christmas` atau ketik `theme christmas` di prompt._

Tema ini menghadirkan banner putih-ke-biru es dengan topi sinterklas pada huruf Z. Panel `HASIL` dan Calc Dashboard TUI menampilkan salju di ujung panel serta boneka salju. Mode ASCII tersedia melalui `--ascii`; boneka salju otomatis disembunyikan pada terminal dengan lebar di bawah 60 kolom. Tema dirancang untuk latar terminal gelap sehingga kontras teks dapat berkurang pada latar putih.

#### 🎃 Dekorasi HALLOWEEN

Sejak 7.7.0, tema `halloween` menampilkan Jack-o'-Lantern dan sedikit kelelawar bernuansa oranye-ungu pada kotak hasil serta Calc Dashboard. Dekorasinya disederhanakan pada terminal sempit. Aktifkan dengan `node index.js --theme=halloween` atau `theme halloween`.

Tema dan animasi tersembunyi lainnya ada di [Easter Egg Terminal](#easter-egg-terminal).

<p align="center">
  <img src="./img/screenshots/01_startup_neon.png" alt="Tampilan startup Z-CALC tema NEON, banner ASCII berwarna dengan prompt pi" width="100%">
</p>

_Tema **NEON** (default): banner Z-CALC dengan petunjuk `help` dan `exit`._

**Tema lainnya:**

<table>
  <tr>
    <td align="center"><img src="./img/screenshots/02_startup_mono.png" alt="Tampilan startup Z-CALC tema MONO" width="100%"><br><sub><code>MONO</code></sub></td>
    <td align="center"><img src="./img/screenshots/03_startup_matrix.png" alt="Tampilan startup Z-CALC tema MATRIX" width="100%"><br><sub><code>MATRIX</code></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./img/screenshots/04_startup_sunset.png" alt="Tampilan startup Z-CALC tema SUNSET" width="100%"><br><sub><code>SUNSET</code></sub></td>
    <td align="center"><img src="./img/screenshots/05_startup_halloween.png" alt="Tampilan startup Z-CALC tema HALLOWEEN" width="100%"><br><sub><code>HALLOWEEN</code></sub></td>
  </tr>
</table>

**Mode ASCII fallback.** Untuk terminal atau font yang tidak menampilkan karakter box-drawing dengan benar, jalankan `node index.js --ascii`.

<p align="center">
  <img src="./img/screenshots/06_startup_ascii_fallback.png" alt="Tampilan startup Z-CALC dalam mode ASCII fallback" width="92%">
</p>

_Tampilan startup dengan `--ascii`, hanya memakai karakter ASCII biasa._

### Mode sekali jalan

```bash
node index.js "6²"
node index.js "12 x 12"
node index.js "x^2-5x+6=0"
node index.js "integral 0 5 x^2 dx"
```

### Mode file soal dan batch CLI

```bash
node index.js -f soal.txt
node index.js -f soal.txt -langkah
node index.js -f soal.txt --format json -o hasil.json
node index.js -f soal.txt --format csv -o hasil.csv
```

Format file: satu soal per baris. Baris kosong dan baris yang diawali `#` diabaikan. File bernomor (`1. soal` atau `1) soal`) juga didukung; baris lanjutan digabung ke soal sebelumnya. Gunakan `-o <path>` untuk menyimpan laporan; tanpa `-o`, hasil tetap dikirim ke stdout.

Opsi output `--format txt|json|csv` (default `txt`) berlaku untuk file maupun stdin. JSON memuat `schemaVersion`, `summary`, `metrics`, serta hasil/error per soal; CSV memakai header `number,input,status,result,error_code,error_message,steps`, mengutip delimiter secara aman, dan memberi prefiks apostrof pada teks yang berpotensi dianggap formula spreadsheet. Format TXT mempertahankan tampilan CLI lama. Contoh stdin:

```bash
printf '2+3\n4*5\n' | node index.js --format json
cat soal.txt | node index.js --format csv -o hasil.csv
```

**Batas dan exit code batch:** input file/stdin dibatasi `limits.maxFileBytes` (default 2 MiB), jumlah soal dibatasi `limits.maxBatchQuestions` (default 10.000), dan tiap soal dibatasi `limits.inputLength` (default 4.096 karakter). Soal yang terlalu panjang dilaporkan sebagai error per soal; pemrosesan soal berikutnya tetap berjalan. Input yang melampaui batas byte/jumlah soal ditolak sebelum solver dijalankan. Exit code: `0` semua berhasil, `1` satu atau lebih soal gagal, `2` argumen/input/output tidak valid atau melewati batas. Laporan file ditulis atomik dan input/output yang menunjuk file sama tetap ditolak. Detail kontrak: [`docs/BATCH-CLI.md`](docs/BATCH-CLI.md).

Contoh berikut memakai file bawaan `bench/contoh/soal_matematika.txt` (hasilnya ditampilkan dalam dua bagian):

<p align="center">
  <img src="./img/screenshots/27_batch_file_soal_part1.png" alt="Hasil mode batch file soal_matematika.txt, bagian pertama" width="100%">
</p>

_Mode file soal, bagian 1: tiap baris di `bench/contoh/soal_matematika.txt` diselesaikan berurutan._

<p align="center">
  <img src="./img/screenshots/28_batch_file_soal_part2.png" alt="Hasil mode batch file soal_matematika.txt, bagian kedua" width="100%">
</p>

_Mode file soal, bagian 2: lanjutan hasil batch._

### Mode stdin

```bash
echo "sin 30" | node index.js
```

### Bantuan CLI

```bash
node index.js --help
node index.js --debug-nlp "luas lingkaran r=7"
```

`--debug-nlp` mencetak trace diagnostik terstruktur ke `stderr` (input, normalisasi, pencocokan katalog, keputusan routing, dan schema domain). Output kalkulasi tetap berada di `stdout`, sehingga aman dipakai bersama pipe atau redirect.

Perintah ini membutuhkan Node.js 22 atau lebih baru; lihat contoh pesan penolakan runtime pada bagian [Persyaratan Sistem](#persyaratan-sistem).

## Bahasa dan Format Angka

Router bahasa input dan format angka merupakan dua pengaturan yang terpisah.

```text
lang:id       # Router Bahasa Indonesia
lang:en       # Router English
lang          # Tampilkan bahasa aktif
lang:info     # Informasi konfigurasi bahasa
lang:reset    # Kembali ke Bahasa Indonesia
angka id      # Format angka Indonesia
angka en      # Format angka internasional
```

Untuk menggunakan bahasa tertentu hanya pada satu sesi:

```bash
node index.js --lang=en "Calculate force mass=10 kg acceleration=2 m/s2"
```

Pada format Indonesia:

- `1.234` dibaca sebagai `1234`.
- `1,234` dibaca sebagai bilangan desimal.
- `1.234,56` dibaca sebagai `1234,56`.

Dalam argumen fungsi, titik desimal dan koma pemisah argumen tetap mengikuti sintaks fungsi. Mode sudut default adalah derajat. Input yang menggunakan `pi` atau `rad` memakai radian, dan operasi kalkulus menggunakan radian.

Contoh isolasi sesi dan router English: dua sesi (`chat:a` dan `chat:b`) memiliki nilai `x` sendiri-sendiri, sedangkan `lang=en` memproses input English.

<p align="center">
  <img src="./img/screenshots/22_bahasa_dan_isolasi_sesi.png" alt="Isolasi sesi chat:a dan chat:b serta router bahasa English pada Z-CALC" width="92%">
</p>

_Isolasi sesi: `x=10` pada `chat:a` menghasilkan 11, `x=3` pada `chat:b` menghasilkan 4; router English mengonversi 5 kilometer menjadi 5000 meter._

## AI Brain Opsional

AI Brain merupakan lapisan bantuan bahasa alami dan orkestrasi tool internal. AI Brain **tidak menggantikan calculation engine** dan bukan sumber utama hasil matematika. Perhitungan tetap dilakukan oleh tool lokal yang tersedia.

### Kebutuhan

- Koneksi internet.
- API key provider yang valid dan kuota dari provider.
- Model yang mendukung tool/function calling.

Tanpa AI Brain, fitur lokal yang didukung tetap dapat digunakan.

### Konfigurasi

Dari prompt `π>`:

```text
aisetting provider <nama-provider>
aisetting model <nama-model>
aisetting key
ai test
ai on
```

`aisetting key` meminta API key melalui prompt tersembunyi. Jangan menaruh API key di README, source code, screenshot, maupun repository publik.

Perintah pengelolaan AI:

```text
ai status
ai test
ai models
ai logs
ai on
ai off
```

Endpoint AI non-lokal harus menggunakan HTTPS. Secara default, log metadata tidak menyimpan prompt, isi soal, API key, atau password.

Dokumentasi lebih lanjut: [`docs/ai.md`](docs/ai.md).

## Arsitektur Koneksi

```mermaid
flowchart LR
  User[Pengguna / platform pesan] --> Adapters[layer7/adapters]
  Model[LLM / tool calling] --> Integrations[layer7/integrations]
  Adapters --> Engine[createZCalc
  satu engine lokal]
  Integrations --> Engine
  Engine --> Core[core + 22 solver + verifier]
  Core --> Adapters
  Core --> Integrations
  AI[ai/ internal orchestration] -. terpisah .-> Engine
```

`layer7/adapters` dan `layer7/integrations` adalah dua subsistem konektivitas berbeda. Keduanya menerima instance engine yang sama dari host. Direktori `ai/` tetap berada di root dan bukan bagian dari Layer 07.

## 22 Modul Solver

| No. | Modul | Cakupan utama menurut registry runtime |
|---:|---|---|
| 1 | `aljabar` | Persamaan linear/kuadrat dan sistem persamaan linear 2–3 variabel. |
| 2 | `aritmatika` | Operasi dasar, modulo, prioritas operasi, faktorial, dan persen. |
| 3 | `bilangan` | Sisa pembagian, konversi basis, bilangan/faktor prima, Fibonacci, dan faktorial. |
| 4 | `elektronika` | Hukum Ohm, KCL/KVL, daya, resistor dan 2–10 kapasitor seri/paralel, pembagi tegangan, RC, reaktansi, dan impedansi RLC. |
| 5 | `fisika` | Kinematika, jatuh bebas dan proyektil ideal, gaya, energi, momentum, usaha/daya, tekanan, kalor, pegas, dan gelombang. |
| 6 | `geometri_2d` | Luas dan keliling bangun datar yang didukung. |
| 7 | `geometri_3d` | Volume, luas permukaan, dan selimut bangun ruang, termasuk prisma segitiga dengan sisi alas tervalidasi. |
| 8 | `graphing` | Plot ASCII, estimasi akar dan ekstrem lokal, interval sampel valid, rentang teramati, serta titik potong fungsi dengan sampling dan bisection. |
| 9 | `kalkulus` | Turunan orde-n, integral tentu/tak tentu, limit, turunan implisit, dan ODE terpilih. |
| 10 | `keuangan` | Cicilan anuitas, bunga tunggal/majemuk, bunga efektif tahunan, diskon, dan PPN. |
| 11 | `konversi` | Konversi panjang, massa, waktu, sudut, luas, volume, kecepatan, data biner, suhu, energi, daya, tekanan, gaya, dan frekuensi. |
| 12 | `logaritma` | Logaritma basis 10, natural, basis 2/10, basis-n, dan eksponensial. |
| 13 | `matematika_diskrit` | FPB/KPK, kombinatorik, operasi himpunan, tabel kebenaran, graf tak berarah dasar, serta barisan aritmetika/geometri. |
| 14 | `matriks` | Operasi matriks, determinan, transpose, invers, rank, eliminasi, RREF, sistem linear, LU, serta eigen untuk matriks simetris real. |
| 15 | `pangkat_akar` | Pangkat dan akar kuadrat/kubik/pangkat-n. |
| 16 | `probabilitas` | Peluang diskret, kombinasi/permutasi, binomial, Poisson, normal PDF/CDF/kuantil, peluang bersyarat, dan nilai harapan. |
| 17 | `soal` | Pola soal cerita terstruktur dan jenis soal yang terdaftar di modul. |
| 18 | `statistik` | Statistik univariat/bivariat, kuartil, persentil, IQR, mean, median, modus, simpangan baku, varians, korelasi, dan regresi. |
| 19 | `symbolic` | Penyederhanaan, ekspansi, faktorisasi kuadrat, dan substitusi simbolik. |
| 20 | `tabel` | Tabel nilai fungsi pada interval yang didukung. |
| 21 | `tanggal` | Hari, selisih tanggal, tambah/kurang hari-bulan-tahun, dan umur. |
| 22 | `trigonometri` | Fungsi/invers, sudut istimewa eksak, tiga identitas Pythagoras, dan persamaan sin/cos/tan sederhana satu periode. |

Setiap modul memiliki pola input dan batas kemampuan tersendiri. Referensi rinci, contoh, dan batasan tersedia di [`catalog.md`](catalog.md). Bantuan interaktif juga dapat dibuka melalui perintah `help` atau `contoh`.

### Galeri Contoh Solver

> `PROOF OF MODULE` — gambar-gambar ini bukti, bukan cara pakai.

**Penting:** screenshot di galeri ini adalah **pengujian yang difokuskan pada satu modul** (dijalankan lewat skrip `node -e`) untuk membuktikan bahwa tiap modul benar-benar bekerja. Itu **bukan** alur pemakaian sehari-hari. Pemakaian normal jauh lebih sederhana: buka `node index.js`, ketik soal di prompt `π>`, lalu Z-CALC memilih modul yang sesuai secara otomatis. Z-CALC tidak mengharuskan Anda menghafal perintah per modul.

Setiap gambar berikut berasal dari eksekusi nyata modul terkait. Cakupan dan batas tiap modul tetap mengacu pada tabel di atas dan [`catalog.md`](catalog.md); status verifikasi mengikuti arti yang dijelaskan pada bagian [Cakupan dan Batasan](#cakupan-dan-batasan).

#### Modul `aritmatika` dan `pangkat_akar`

Operasi dasar, persen, pangkat, dan akar.

<p align="center">
  <img src="./img/screenshots/08_aritmatika_pangkat_akar.png" alt="Contoh hasil Modul aritmatika dan pangkat_akar pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `aritmatika` dan `pangkat_akar`._

#### Modul `aljabar`

Persamaan linear, kuadrat, dan sistem persamaan linear (SPLTV).

<p align="center">
  <img src="./img/screenshots/09_aljabar_sistem_persamaan.png" alt="Contoh hasil Modul aljabar pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `aljabar`._

#### Modul `trigonometri` dan `logaritma`

Fungsi trigonometri dengan derajat sebagai default, serta berbagai basis logaritma.

<p align="center">
  <img src="./img/screenshots/10_trigonometri_logaritma.png" alt="Contoh hasil Modul trigonometri dan logaritma pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `trigonometri` dan `logaritma`._

#### Modul `bilangan` dan `matematika_diskrit`

Konversi basis, faktor prima, FPB/KPK, kombinasi, dan permutasi.

<p align="center">
  <img src="./img/screenshots/11_bilangan_diskrit.png" alt="Contoh hasil Modul bilangan dan matematika_diskrit pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `bilangan` dan `matematika_diskrit`._

#### Modul `geometri_2d` dan `geometri_3d`

Luas, keliling, volume, dan luas permukaan.

<p align="center">
  <img src="./img/screenshots/12_geometri_2d_3d.png" alt="Contoh hasil Modul geometri_2d dan geometri_3d pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `geometri_2d` dan `geometri_3d`._

#### Modul `matriks` dan `statistik`

Operasi matriks serta ukuran pemusatan dan penyebaran data.

<p align="center">
  <img src="./img/screenshots/13_matriks_statistik.png" alt="Contoh hasil Modul matriks dan statistik pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `matriks` dan `statistik`._

#### Modul `probabilitas` dan `symbolic`

Peluang dan nilai harapan, serta penyederhanaan dan ekspansi simbolik.

<p align="center">
  <img src="./img/screenshots/14_probabilitas_symbolic.png" alt="Contoh hasil Modul probabilitas dan symbolic pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `probabilitas` dan `symbolic`._

#### Fungsi pengguna dan modul `tabel`

Definisi fungsi, evaluasi, dan tabel nilai pada interval tertentu.

<p align="center">
  <img src="./img/screenshots/15_fungsi_dan_tabel.png" alt="Contoh hasil Fungsi pengguna dan modul tabel pada Z-CALC" width="100%">
</p>

_Contoh hasil Fungsi pengguna dan modul `tabel`._

#### Modul `kalkulus`

Turunan implisit, integral, limit, dan ODE terpilih.

<p align="center">
  <img src="./img/screenshots/16_kalkulus_lengkap.png" alt="Contoh hasil Modul kalkulus pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `kalkulus`._

#### Modul `graphing`

Plot Cartesian ASCII untuk `x^2`.

<p align="center">
  <img src="./img/screenshots/17_graphing_ascii_plot.png" alt="Contoh hasil Modul graphing pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `graphing`._

#### Modul `fisika`

Kecepatan, gaya, dan gerak proyektil.

<p align="center">
  <img src="./img/screenshots/18_fisika.png" alt="Contoh hasil Modul fisika pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `fisika`._

#### Modul `elektronika`

Hukum Ohm, daya listrik, dan pembagi tegangan.

<p align="center">
  <img src="./img/screenshots/19_elektronika.png" alt="Contoh hasil Modul elektronika pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `elektronika`._

#### Modul `keuangan`, `konversi`, dan `tanggal`

Diskon dan PPN, konversi satuan, serta perhitungan tanggal.

<p align="center">
  <img src="./img/screenshots/20_keuangan_konversi_tanggal.png" alt="Contoh hasil Modul keuangan, konversi, dan tanggal pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `keuangan`, `konversi`, dan `tanggal`._

#### Modul `soal`

Soal cerita terstruktur dalam Bahasa Indonesia dan English.

<p align="center">
  <img src="./img/screenshots/21_soal_cerita_en_id.png" alt="Contoh hasil Modul soal pada Z-CALC" width="100%">
</p>

_Contoh hasil Modul `soal`._

## Perintah Presisi

Empat perintah baru di 7.7.0, tersedia di prompt, mode sekali jalan, pipe, dan batch. Semuanya masuk ke `help` dan autocomplete.

| Perintah | Contoh | Hasil | API publik |
|---|---|---|---|
| Ketidakpastian pengukuran | `ukur (10±0.1)*(5±0.2)` atau `ukur x=10±0.1; x*x` | `50 ± 2,06` | `measure()` |
| Least squares (QR) | `lstsq [[1,1],[1,2],[1,3]] b=[1,2,2]` | `x1`, `x2`, dan norma residual | `leastSquares()` |
| SVD (Jacobi satu sisi) | `svd [[3,0],[4,5]]` | Nilai singular, rank, condition number, U, V | `svd()` |
| Calculation Certificate | `sertifikat 0.1+0.2` | Nilai, status verifikasi, residual | `certificate()` |

`+-` dapat dipakai sebagai pengganti `±`. `ukur` memakai perambatan orde pertama, sedangkan `sertifikat` meringkas status verifikasi dan bukan bukti formal. Benchmark matriks: `npm run bench:matrix`.

## Contoh Penggunaan

| Domain | Contoh input |
|---|---|
| Aritmatika | `6²`, `12 x 12`, `100 + 10%` |
| Pecahan | `1/3 + 1/6` |
| Akar | `√8` |
| Trigonometri | `sin(30)`, `sin 45 derajat`, `sin(pi/6)` |
| Satuan | `5km + 200m` |
| Fungsi | `f(x) = x^2 + 1`, lalu `f(3)` |
| Turunan | `turunan f(x)` |
| Turunan implisit | `turunan implisit x^2+y^2=25` |
| Integral tentu | `integral 0 5 x^2 dx` |
| Integral trigonometri | `integral tentu sin(x)^2 dari 0 sampai pi` |
| Integral numerik | `integral tentu 0 sampai 1 exp(-x^2) dx` |
| Limit | `lim x->inf (1+1/x)^x` |
| ODE | `ODE y''+y=0` |
| Sistem persamaan | `system x+y+z=6; x-y=2; z=1` |
| Keuangan | `Harga baju 200000 diskon 25%, berapa harga akhir?` |
| Fisika | `fisika kecepatan jarak=100 m waktu=5 s` |
| Elektronika | `elektronika pembagi tegangan Vin=12V R1=1kΩ R2=2kΩ` |
| Probabilitas | `probability of rolling 6 on a 6-sided die` |
| Konversi | `convert 1 cup to ml` (US customary cup) |
| Tanggal | `Add 1 month to 2024-01-31` |

Contoh input English lainnya:

```text
Calculate force mass=10 kg acceleration=2 m/s2
Calculate Ohm's law voltage=12 V resistance=4 ohm
Calculate electrical power voltage=12 V current=2 A
What is the area of a circle with radius=7?
Find the distance: a car travels 60 km/h for 2.5 hours
A shirt costs 200000 and has a 25% discount. What is the final price?
Find limit of (1+1/x)^x as x approaches infinity
Find the derivative of x^2+y^2=25
Convert 5 kilometers to meters
```

Router English bekerja secara lokal berdasarkan pola yang telah didukung, bukan penerjemah bebas untuk semua kalimat. Input natural language yang belum didukung dapat ditolak. Phase 4 menambahkan klasifikasi intent bilingual untuk 21 kategori modul, deteksi ambiguitas eksplisit, serta koreksi typo konservatif; ini bukan parser bebas untuk seluruh kalimat. Benchmark intent terpisah tersedia di `bench/nlp/`, sedangkan dataset kalkulasi tetap di `bench/dataset/`.

### Catatan kalkulus

- Integral tentu harus memiliki dua batas. Jika batas belum diberikan, engine akan meminta batas bawah dan atas; interval tidak dibuat secara otomatis.
- Integral numerik dengan metode Simpson menghasilkan pendekatan berdasarkan toleransi dan jumlah interval yang terbatas.
- Limit menuju tak hingga menggunakan prosedur numerik untuk bentuk yang didukung, bukan pembuktian limit simbolik umum.
- Turunan implisit memodelkan persamaan dua variabel yang didukung dan memerlukan kondisi lokal `Fᵧ ≠ 0` untuk rumus `dy/dx`.
- ODE yang didukung pada jalur ini adalah persamaan linear homogen orde dua dengan koefisien konstan. Solusi umum memuat konstanta integrasi; kondisi awal diperlukan untuk menentukan konstanta tertentu.

### Catatan konversi cup

`cup` menggunakan definisi **US customary cup**, yaitu `236,5882365 ml`. Nilai ini berbeda dari metric cup (`250 ml`) dan ukuran cangkir khusus negara lain.

## Alur Pemrosesan

Secara umum, input melewati tahapan berikut:

```text
Input pengguna
     │
     ▼
Sanitasi dan pemeriksaan input
     │
     ▼
Router bahasa (Indonesia / English)
     │
     ▼
Natural Language Intelligence (domain terpilih)
     │
     ▼
Normalisasi simbol, angka, dan satuan
     │
     ▼
Pipeline dan deteksi jenis soal
     │
     ▼
Parser / router modul domain
     │
     ▼
Engine lokal melakukan kalkulasi
     │
     ▼
Verifikasi independen (jika didukung)
     │
     ▼
Calculation Experience 2.0
     │
     ▼
Penjelasan, langkah, dan hasil
     │
     ▼
Penyimpanan riwayat lokal (jika aktif)
```

Komponen inti:

- `language/router.js` — memilih router bahasa.
- `language/router.id.js` — menormalisasi pola input Bahasa Indonesia.
- `language/router.en.js` — menormalisasi pola input English.
- `reasoning/intent.js` — klasifikasi intent bilingual 21 kategori, kandidat, koreksi typo, konteks, dan skor heuristik.
- `reasoning/nlp.js` — ekstraksi slot dan deteksi informasi kurang/ambigu untuk empat semantic-tool topics yang memiliki handler khusus; kategori modul lain tetap menggunakan solver/routing deterministik yang sudah tersedia.
- `reasoning/calculation_experience.js` — menyusun delapan tahap pengalaman kalkulasi pada hasil pipeline.
- `core/prepare.js` — membersihkan dan menormalkan input.
- `core/pipeline.js` — mengatur alur pemrosesan.
- `core/router.js` — memilih modul domain.
- `core/exact.js` — menangani pecahan eksak dan penyederhanaan akar.
- `core/engines/independent_verifier.js` — memeriksa ulang hasil tertentu melalui interpreter referensi.
- `modules/` — berisi implementasi solver per domain.

Verifikasi independen merupakan pemeriksaan silang untuk jenis soal yang terdaftar. Fitur ini bukan bukti formal untuk seluruh ekspresi simbolik maupun semua kalkulasi numerik.

## Hash dan Integritas

Z-CALC menyediakan utilitas hash menggunakan modul bawaan `crypto` dari Node.js.

```text
hash text "teks yang ingin dihitung"
hash text "teks" --alg sha512
hash file "arsip dengan spasi.zip"
hash verify "arsip dengan spasi.zip" sha256:<digest>
hash algorithms
```

SHA-256 merupakan algoritma default. Hash bukan enkripsi dan tidak membuktikan identitas pembuat file. Untuk autentikasi pesan, `utils/hash.js` menyediakan HMAC dan verifikasi constant-time.

<p align="center">
  <img src="./img/screenshots/24_hash_dan_hmac.png" alt="Contoh SHA-256, SHA-512, dan HMAC pada utilitas hash Z-CALC" width="92%">
</p>

_Contoh hasil SHA-256, SHA-512, dan HMAC dari `utils/hash.js`._

Dokumentasi: [`docs/hashing.md`](docs/hashing.md).

## Integrity Guardian

Integrity Guardian memeriksa integritas source project. Sistem ini menghitung SHA-256, membangun Merkle root, dan menandatangani manifest menggunakan Ed25519.

Inisialisasi pertama setelah memperoleh source tepercaya:

```bash
node index.js guardian init
```

Perintah pemeriksaan:

```bash
node index.js guardian verify
node index.js guardian status
node index.js guardian verify --json
```

Perintah tambahan:

```bash
node index.js guardian watch --interval 5
node index.js guardian restore-manifest
node index.js guardian keygen
node index.js guardian baseline
```

`guardian baseline` memperbarui baseline. Tinjau seluruh perubahan sebelum menjalankannya. Guardian tidak membuktikan bahwa source code bebas bug atau malware. Simpan private key dan trusted head secara terpisah di lokasi yang aman.

<p align="center">
  <img src="./img/screenshots/25_integrity_guardian.png" alt="Contoh keluaran scanTree dan info dari Integrity Guardian" width="92%">
</p>

_Contoh keluaran `scanTree` dan informasi dari `integrity/guardian.js`._

#### Contoh Guardian langkah demi langkah

> `WIRED INTEGRITY` — setiap file diperiksa, tidak ada yang berubah diam-diam.

Screenshot berikut dijalankan lewat `terminal/guardian-command.js` pada **salinan demo terisolasi**, bukan pada source asli, dan merupakan pembuktian fitur satu per satu. Fingerprint, path, dan key pada gambar hanya milik demo ini; jangan menampilkan key asli Anda.

**Inisialisasi**

<p align="center">
  <img src="./img/screenshots/33_guardian_init.png" alt="Guardian: Inisialisasi" width="100%">
</p>

_`node index.js guardian init` membuat keypair Ed25519 dan manifest bertanda tangan; keluaran menampilkan jumlah entri, generasi, dan fingerprint._

**Status**

<p align="center">
  <img src="./img/screenshots/34_guardian_status.png" alt="Guardian: Status" width="100%">
</p>

_`node index.js guardian status` menampilkan status manifest dan trusted head saat ini._

**Verifikasi — VALID**

<p align="center">
  <img src="./img/screenshots/35_guardian_verify_ok.png" alt="Guardian: Verifikasi — VALID" width="100%">
</p>

_`node index.js guardian verify` pada source yang tidak berubah menghasilkan status valid._

**Verifikasi — format JSON**

<p align="center">
  <img src="./img/screenshots/36_guardian_verify_json.png" alt="Guardian: Verifikasi — format JSON" width="100%">
</p>

_`node index.js guardian verify --json` memberikan keluaran yang dapat dibaca mesin, cocok untuk CI._

**Deteksi perubahan file (tamper)**

<p align="center">
  <img src="./img/screenshots/37_guardian_tamper_detected.png" alt="Guardian: Deteksi perubahan file (tamper)" width="100%">
</p>

_Setelah `README.md` pada salinan demo diubah, `guardian verify` melaporkan status `MODIFIED`, `valid: false`, dan menyebut path serta hash yang tidak cocok._

Dokumentasi: [`docs/integrity-guardian.md`](docs/integrity-guardian.md).

## Calc Dashboard

Calc Dashboard adalah pusat kendali berbasis CLI untuk Core, Modules, AI Brain, Storage, dan tool AI internal yang terdaftar. Dashboard tidak menjalankan web server atau membuka port jaringan.

<p align="center">
  <img src="./img/screenshots/26_calc_dashboard_status.png" alt="Ringkasan status Calc Dashboard: export modul, memori proses, dan jumlah file modul" width="92%">
</p>

_Ringkasan status Calc Dashboard: API yang diekspor, memori RSS proses, dan jumlah file di `modules/`._

Wizard konfigurasi awal (First-Run Setup) dapat dijalankan kembali melalui:

```text
setup
```

Perintah status dan pengaturan:

```text
calc-dashboard status
calc-dashboard settings
calc-dashboard doctor --full
calc-dashboard security
calc-dashboard set ai off
calc-dashboard set ai.provider openrouter
calc-dashboard set ai.max_tokens 512
calc-dashboard set module.fisika off
calc-dashboard set module.fisika on
calc-dashboard set theme matrix
calc-dashboard watch 10
calc-dashboard logout
```

Akun dashboard menyimpan hash password berbasis scrypt dengan salt acak. Password dimasukkan melalui prompt tersembunyi. Hindari format inline karena dapat memasukkan kredensial ke command history atau process arguments.

Dashboard menampilkan metrik proses dan AI yang tersedia, termasuk request, latency, memori proses, status Guardian, serta status modul/tool. Statistik traffic hanya mencakup panggilan AI API melalui Z-CALC, bukan seluruh trafik jaringan perangkat.

Dokumentasi: [`docs/calc-dashboard.md`](docs/calc-dashboard.md).

#### Interactive TUI Dashboard

Z-CALC 7.7.0 menyertakan Calc Dashboard TUI interaktif berbasis ANSI dan API terminal Node.js tanpa dependensi runtime pihak ketiga. TUI merupakan mode tambahan; CLI dashboard dan prompt kalkulator tetap tersedia.

Akun operator dashboard harus disiapkan melalui `setusn` dan `setpw`. Setelah itu, jalankan perintah dari shell, bukan dari prompt REPL yang sedang aktif:

```bash
node index.js calc-dashboard tui
```

TUI menyediakan sembilan halaman: Overview, Scientific Engine, Electronics Lab, AI & Language, Database Manager, Module Manager, System Monitoring, Security, dan Settings. Panel kiri digunakan untuk memilih halaman; panel kanan menampilkan informasi atau kontrol sesuai halaman yang telah dikonfirmasi. Pada terminal dengan lebar di bawah 76 kolom, tata letak berubah menjadi format vertikal ringkas.

**Galeri sembilan halaman TUI**

> `OPERATOR SESSION` — satu antarmuka, sembilan halaman.

Seluruh halaman dirender nyata melalui `dashboard/tui/pages.js` dan `dashboard/tui/renderer.js` dengan warna ANSI asli pada salinan demo terisolasi, tanpa akun atau key pengguna. Seperti galeri solver, ini pembuktian per halaman, bukan urutan pemakaian. Catatan: halaman Overview dan Security ditampilkan dua kali, sebelum (`VALID`) dan sesudah satu berkas pada salinan demo diubah (`MODIFIED`), sehingga terlihat langsung bahwa deteksi perubahan Guardian sampai ke dashboard. Nama halaman mengikuti tabel navigasi di atas.

##### 1. Overview

**Sebelum (Guardian `VALID`):**

<p align="center">
  <img src="./img/screenshots/47_tui_overview_valid.png" alt="Calc Dashboard TUI halaman 1. Overview, Guardian VALID" width="100%">
</p>

_Source utuh: baris Core engine berstatus `SECURE`, 22 dari 22 modul aktif, serta info AI Brain, storage, dan runtime._

**Sesudah satu berkas diubah (Guardian `MODIFIED`):**

<p align="center">
  <img src="./img/screenshots/38_tui_overview.png" alt="Calc Dashboard TUI halaman 1. Overview, Guardian MODIFIED" width="100%">
</p>

_Setelah satu berkas pada direktori demo sengaja diubah, baris Core engine berubah menjadi `MODIFIED`. Ini bukti Integrity Guardian bekerja dan perubahannya langsung terbaca di dashboard (lihat juga contoh deteksi tamper pada bagian Integrity Guardian)._

##### 2. Scientific Engine

<p align="center">
  <img src="./img/screenshots/39_tui_science.png" alt="Calc Dashboard TUI halaman 2. Scientific Engine" width="100%">
</p>

_Status Scientific Engine untuk fisika dan sains._

##### 3. Electronics Lab

<p align="center">
  <img src="./img/screenshots/40_tui_electronics.png" alt="Calc Dashboard TUI halaman 3. Electronics Lab" width="100%">
</p>

_Halaman Electronics Lab untuk elektronika._

##### 4. AI & Language

<p align="center">
  <img src="./img/screenshots/41_tui_ai_language.png" alt="Calc Dashboard TUI halaman 4. AI & Language" width="100%">
</p>

_Status AI Brain dan router bahasa._

##### 5. Database Manager

<p align="center">
  <img src="./img/screenshots/42_tui_database.png" alt="Calc Dashboard TUI halaman 5. Database Manager" width="100%">
</p>

_Pengelolaan database dan backup lokal._

##### 6. Module Manager

<p align="center">
  <img src="./img/screenshots/43_tui_modules.png" alt="Calc Dashboard TUI halaman 6. Module Manager" width="100%">
</p>

_Daftar 22 modul beserta toggle aktif/nonaktif._

##### 7. System Monitoring

<p align="center">
  <img src="./img/screenshots/44_tui_monitoring.png" alt="Calc Dashboard TUI halaman 7. System Monitoring" width="100%">
</p>

_Metrik proses seperti memori dan uptime._

##### 8. Security

**Sebelum (Guardian `VALID`):**

<p align="center">
  <img src="./img/screenshots/48_tui_security_valid.png" alt="Calc Dashboard TUI halaman 8. Security, Guardian VALID" width="100%">
</p>

_Source utuh: status Integrity Guardian `VALID` dan audit log keamanan kosong._

**Sesudah satu berkas diubah (Guardian `MODIFIED`):**

<p align="center">
  <img src="./img/screenshots/45_tui_security.png" alt="Calc Dashboard TUI halaman 8. Security, Guardian MODIFIED" width="100%">
</p>

_Setelah perubahan berkas pada direktori demo, status Integrity Guardian menjadi `MODIFIED`: bukti bahwa deteksi perubahan Guardian terbaca sampai halaman Security._

##### 9. Settings

<p align="center">
  <img src="./img/screenshots/46_tui_settings.png" alt="Calc Dashboard TUI halaman 9. Settings" width="100%">
</p>

_Pengaturan yang memiliki setter resmi._

| Tombol | Fungsi |
|---|---|
| `↑` / `↓` | Memilih halaman di panel kiri; memilih kontrol atau menggulir informasi di panel kanan. |
| `Enter` | Mengonfirmasi halaman, memuat konten pada panel kanan, lalu memindahkan fokus ke panel kanan. |
| `←` / `Esc` | Mengembalikan fokus ke panel kiri tanpa menghapus pilihan terakhir. |
| `→` | Memindahkan fokus ke panel kanan tanpa mengonfirmasi pilihan halaman yang berbeda. |
| `Space` | Menjalankan toggle ON/OFF hanya pada kontrol yang mendukungnya. |
| `Tab` | Alternatif untuk berpindah fokus antar-panel. |
| `1`–`9` | Memindahkan sorotan halaman di panel kiri; halaman baru tetap memerlukan `Enter`. |
| `R` | Memuat ulang halaman aktif. |
| `Q` / `Ctrl+C` | Keluar dan memulihkan kondisi terminal. |

Kontrol yang tersedia menggunakan `CalcDashboard.setSetting()` dan jalur konfigurasi resmi: AI Brain serta AI tools pada halaman AI & Language, modul pada Module Manager, dan Metrics pada Settings. Layanan konfigurasi tetap menerapkan validasi, penyimpanan, serta audit yang berlaku. TUI menolak penonaktifan modul terakhir. Halaman lain bersifat informatif atau dapat digulir; pengaturan yang belum memiliki setter tidak ditampilkan sebagai kontrol palsu. API key tidak pernah ditampilkan sebagai teks. Posisi kontrol dipertahankan per halaman selama sesi TUI berlangsung.

#### Scientific Engine dan Natural Language Intelligence

Peningkatan pada modul yang sudah ada mencakup:

- **Fisika:** gerak proyektil ideal untuk jangkauan horizontal, waktu terbang, dan tinggi maksimum. Model mengasumsikan tanpa hambatan udara dan ketinggian awal/akhir sama; gravitasi default `9.80665 m/s²` bila tidak diberikan.
- **Elektronika:** pemeriksaan residual KCL untuk total arus masuk/keluar dan KVL untuk tegangan sumber/total jatuh tegangan. Seri RLC melaporkan impedansi kompleks, magnitudo, serta sudut fase.
- **Natural Language Intelligence 2.0:** pola deterministik Bahasa Indonesia dan English untuk gerak proyektil, energi kinetik, KCL, dan KVL. Variabel yang kurang, nilai yang bertentangan, serta satuan yang tidak didukung pada jalur terkait diminta untuk diperjelas/ditolak, bukan ditebak.
- **NLP Foundation:** schema domain yang divalidasi untuk keuangan, aritmatika, geometri, statistika, tanggal, dan konversi; normalisasi typo disatukan pada loader data; intent membawa referensi schema ke tahap berikutnya. Confidence ekstraksi slot dihitung dari bukti slot dan dinyatakan sebagai skor heuristik, bukan probabilitas terkalibrasi. Trace dapat diperiksa dengan `--debug-nlp`.

Ini bukan solver rangkaian multi-cabang, simulator SPICE, model proyektil dengan hambatan udara, atau pemahaman percakapan bebas. Detail cakupan, contoh, dan batas model: [`docs/physics-electronics.md`](docs/physics-electronics.md).

#### Calculation Experience 2.0

Contoh `run.experience` untuk input `what is 15% of 80` (hasil `12`, status `CALCULATION_OK`):

<p align="center">
  <img src="./img/screenshots/23_calculation_experience_2.png" alt="Contoh run.experience Calculation Experience 2.0 untuk what is 15% of 80" width="92%">
</p>

_Keluaran `run.experience` untuk `what is 15% of 80` dengan hasil 12 dan status `CALCULATION_OK`._

Hasil pipeline memperoleh objek tambahan `run.experience` yang memuat delapan tahap: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, dan Explanation. Mode batch `--langkah` memakai struktur tahap yang sama. Field public API `run.final` dan `run.reasoning` tetap dipertahankan agar consumer dapat memakai hasil dan penjelasan secara konsisten. Status formula kandidat dan hasil yang belum diverifikasi tidak dinaikkan secara otomatis menjadi selesai/terverifikasi.

Referensi language routing dan data bahasa: [`docs/language-routing.md`](docs/language-routing.md) dan [`docs/language-data.md`](docs/language-data.md). Batas arsitektur dan alur pipeline dijelaskan di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

#### Quality gate rilis

Untuk menjalankan seluruh gerbang kualitas rilis, jalankan:

```bash
npm run quality:check
```

Gerbang ini menjalankan regression corpus baseline, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, serta `release:check` untuk metadata paket stable versi yang tercantum pada manifest (`7.7.0`). Suite lengkap dan package consumer smoke dijalankan sebagai langkah CI tersendiri. `npm run perf:audit` dapat dijalankan secara terpisah untuk mengamati p50/p95 tanpa ambang waktu lintas perangkat. Perintah ini tidak membuat commit, tag, atau push. Kompatibilitas terminal Android/Termux dan desktop tetap harus diuji langsung pada perangkat target.

## Penyimpanan dan Backup

Secara default, database dan state lokal disimpan di:

```text
~/.zcalc/data/
```

Lokasi penyimpanan dapat diubah menggunakan environment variable `ZCALC_DATA_DIR`. Data pengguna dipisahkan dari direktori instalasi agar source read-only tetap dapat dijalankan.

Perintah backup melalui dashboard:

```text
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm --merge
```

Restore memerlukan `--confirm` dan membuat rollback snapshot lokal sebelum penggantian. Backup portable menyamarkan field yang tampak seperti API key, password, atau token. SHA-256 dapat mendeteksi perubahan, tetapi bukan tanda tangan digital. Jangan mengunggah backup yang berisi data pribadi ke repository publik.

Panduan: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Pengujian dan Benchmark

Dataset benchmark digunakan untuk evaluasi dan pengujian regresi, bukan sebagai data training. Setiap record membandingkan keluaran solver dengan jawaban yang diharapkan.

Jalankan dari direktori proyek:

```bash
npm test
npm run test:quality
npm run test:stress
npm run dataset:check
npm run bench
npm run bench:release
npm run bench:cross
npm run test:golden
npm run audit
npm run check:syntax
npm run release:check
npm run test:package
```

Untuk memvalidasi seluruh komponen stable release 7.7.0, gunakan gerbang kumulatif berikut:

```bash
npm run quality:check
```

`npm run quality:check` menjalankan regression corpus baseline, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, dan pemeriksaan paket kandidat versi yang tercantum di `package.json` (7.7.0). Jalankan `npm test` untuk seluruh suite otomatis dan `npm run test:package` untuk menginstal tarball NPM lokal lalu menguji CommonJS, ESM, adapter, LLM bridge, serta CLI. CI menjalankan seluruh langkah tersebut secara terpisah. Jalankan `npm run perf:audit` untuk observasi performa terpisah. Angka p50/p95 bergantung pada perangkat dan bukan jaminan performa universal.

Menjalankan evaluasi English atau dataset tertentu:

```bash
npm run bench -- --file english_natural_language
npm run bench -- --file bug_slasher_7_0
npm run bench -- --show 20
npm run bench:local-solve
```

Golden case baru dapat ditambahkan ke `test/golden/cases.txt`, kemudian diuji dengan:

```bash
node tools/golden.js
```

#### Contoh hasil quality gate

Seperti galeri lainnya, ini pembuktian per perintah pengujian; pemakai biasa tidak perlu menjalankannya.

**Pemeriksaan sintaks** — `node tools/check-syntax.js`

<p align="center">
  <img src="./img/screenshots/29_check_syntax.png" alt="Hasil pemeriksaan sintaks check-syntax.js" width="92%">
</p>

_Hasil `node tools/check-syntax.js`._

**Smoke test** — `node test/smoke.js`

<p align="center">
  <img src="./img/screenshots/30_test_smoke.png" alt="Hasil smoke test test/smoke.js" width="92%">
</p>

_Hasil `node test/smoke.js`._

**Benchmark English natural language** — `node tools/bench.js --file english_natural_language`

<p align="center">
  <img src="./img/screenshots/31_bench_english_nl.png" alt="Hasil benchmark dataset english_natural_language" width="100%">
</p>

_Hasil benchmark dataset `english_natural_language`._

**Golden test** — `node tools/golden.js`

<p align="center">
  <img src="./img/screenshots/32_test_golden.png" alt="Hasil pengujian golden cases" width="92%">
</p>

_Hasil `node tools/golden.js`._

Jangan memperbarui expected result secara otomatis tanpa memeriksa kebenaran hasilnya. Perubahan dataset perlu ditinjau dan disertai tes regresi. Skor benchmark hanya berlaku untuk pola soal yang diuji; skor tinggi tidak berarti engine memahami seluruh variasi bahasa.

## Struktur Proyek

Pohon ringkas berikut menunjukkan komponen aktif pada source Z-CALC 7.7.0. Direktori arsip dokumentasi lama tidak dicantumkan pada README; katalog dan laporan yang relevan untuk kandidat ini ditunjukkan secara eksplisit.

```text
z-calc/
├── .github/workflows/          # CI Node.js 22/24/26 dan release workflow
├── ai/                         # AI Brain opsional dan tool registry
├── bench/
│   ├── contoh/                  # contoh file soal
│   ├── dataset/                 # corpus kalkulasi dan regression
│   ├── local-solve/             # corpus local solve-rate
│   └── nlp/                     # benchmark intent bilingual
├── config/                      # defaults, precision, limits, themes
├── core/
│   ├── engines/                 # numeric, polynomial, matrix, graphing,
│   │                            # calculus, symbolic, probability, statistics
│   └── precision/               # aritmatika eksak, ketidakpastian, sertifikat
├── dashboard/
│   └── tui/                     # dashboard terminal interaktif
├── docs/                        # arsitektur dan dokumentasi 7.7.0
├── img/
│   └── screenshots/             # contoh terminal dan solver
├── integrity/                   # Integrity Guardian
├── language/                    # router, lexicon, schema bahasa
├── layer7/
│   ├── adapters/                # Telegram, Discord, WhatsApp, web
│   └── integrations/            # LLM tool bridge dan custom adapter
├── lib/                         # Headless Public API CJS/ESM
├── modules/                     # 22 domain solvers
├── reasoning/                   # intent, NLP, problem solving, explanation
├── storage/                     # state, session, history, backup primitives
├── terminal/                    # prompt, renderer, terminal utilities
├── test/                        # unit, module, engine, accuracy, integration, QA
├── tools/                       # benchmark, audit, syntax, quality, release
├── utils/                       # helpers, validation, Expression Analyzer
├── catalog.md                   # katalog fitur 7.7.0
├── cli.js                       # CLI/TUI dan npm binary
├── index.js                     # source entry wrapper
├── index.d.ts                   # TypeScript public API declarations
├── package.json                 # versi dan package exports 7.7.0
├── package-lock.json
├── README.md
├── CHANGELOG.md
├── LICENSE
└── NOTICE
```

## Dokumentasi

### Referensi aktif 7.7.0

| Dokumen | Isi |
|---|---|
| [`catalog.md`](catalog.md) | Katalog 22 solver dan fitur baru 7.7.0, engine bersama, NLP, Layer 07, batch CLI, batas kemampuan, dan audit hardening 7.4.0 |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Entry points, pipeline, solver discovery, Expression Analyzer, layer boundary, storage, package contract, dan aturan perubahan source. |
| [`docs/EXPRESSION-ANALYZER.md`](docs/EXPRESSION-ANALYZER.md) | Kontrak internal AST analyzer, metadata, batas input, dan penggunaan pipeline. |
| [`docs/history/Z-CALC-7.4.0-PHASE-0-1-REPORT.md`](docs/history/Z-CALC-7.4.0-PHASE-0-1-REPORT.md) | Baseline repository dan perbaikan bug kritis. |
| [`docs/history/Z-CALC-7.4.0-PHASE-2-REPORT.md`](docs/history/Z-CALC-7.4.0-PHASE-2-REPORT.md) | Verifier independen dan mathematical reliability. |
| [`docs/history/Z-CALC-7.4.0-PHASE-3B-REPORT.md`](docs/history/Z-CALC-7.4.0-PHASE-3B-REPORT.md) | Advanced mathematics: matriks, kalkulus, trigonometri, graphing, dan matematika diskrit. |
| [`docs/history/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md`](docs/history/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md) | Intent bilingual, synonym/typo handling, ambiguity, contextual intent, dan benchmark NLP. |
| [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md) | Kontrak adapter platform, callback host, session isolation, deduplikasi, dan delivery retry. |
| [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md) | Catatan historis Phase 5: public API embedded, adapter/bridge, LLM integration, dan batas host. |
| [`docs/BATCH-CLI.md`](docs/BATCH-CLI.md) | Panduan batch CLI: file/stdin, resource bounds, TXT/JSON/CSV, recovery per soal, dan exit code. |
| [`docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md`](docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md) | Catatan historis Phase 6 sebelum dokumentasi batch CLI disatukan. |
| [`docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md`](docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md) | Release engineering, version checks, CI matrix, artefak, dan batas publikasi resmi. |
| [`docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md`](docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md) | Enam bug yang ditemukan audit, regression tests, hasil validasi, dan batas lingkungan. |
| [`docs/calc-dashboard.md`](docs/calc-dashboard.md) | Dashboard CLI/TUI, autentikasi operator, kontrol, metrik, backup, dan restore. |
| [`docs/language-data.md`](docs/language-data.md) | Struktur dataset bahasa, synonym, typo variants, intent schemas, serta panduan kontribusi. |
| [`docs/language-routing.md`](docs/language-routing.md) | Router bahasa dan normalisasi input. |
| [`docs/physics-electronics.md`](docs/physics-electronics.md) | Model fisika dan elektronika serta batas asumsinya. |
| [`docs/ai.md`](docs/ai.md) | Konfigurasi dan penggunaan AI Brain opsional. |
| [`docs/hashing.md`](docs/hashing.md) | Hashing dan HMAC. |
| [`docs/integrity-guardian.md`](docs/integrity-guardian.md) | Integrity Guardian, manifest, dan pemeriksaan integritas. |
| [`img/README.md`](img/README.md) | Indeks screenshot dan sumber capture. |

### Catatan distribusi

README dan katalog menjelaskan perilaku stable release 7.7.0. Dokumen berlabel 7.4.0 pada daftar di atas merupakan catatan fondasi dan riwayat pengembangan; gunakan `catalog.md`, `CHANGELOG.md`, dan dokumentasi aktif untuk perilaku versi 7.7.0.

## Catatan Perubahan

### Z-CALC 7.7.0 — Stable · "7.7.7.7.7 update"

Perbaikan akurasi (eigenvector, Normal CDF, satuan, p-value, integral adaptif), perintah presisi baru, diagnostik matriks, keterangan untuk persamaan tanpa solusi, dekorasi Halloween, dan easter egg `rm -rf ~/memory`. Rincian ada di [`CHANGELOG.md`](CHANGELOG.md).

### Z-CALC 7.6.0 — Stable

Penyempurnaan output terminal, NLP dan solver lokal, klarifikasi input ambigu, serta AI Brain yang kini opt-in. Rincian ada di [`CHANGELOG.md`](CHANGELOG.md).

### Z-CALC 7.5.0 — Christmas update

- Menambahkan tema `christmas` untuk banner startup, panel `HASIL`, dan Calc Dashboard TUI, dengan mode ASCII serta penyesuaian boneka salju untuk lebar terminal.
- Menambahkan easter egg `salju`; easter egg `gua - dia` tetap tersedia.
- Memperbaiki routing soal cerita umur-perbandingan, jumlah/selisih, dan harga satuan. Soal yang tidak dikenali kini ditolak alih-alih ditebak sebagai statistik.
- Memperbaiki perhitungan persen berantai dan diskon bertingkat, serta menolak integral tentu yang divergen.
- Menambahkan/menyempurnakan pertidaksamaan, persamaan nilai mutlak linear, akar kompleks, ekspansi dan penyederhanaan aljabar, `sin^2(x)`, logaritma basis eksplisit, akar pangkat ganjil negatif, bunga tunggal ringkas, konversi luas/basis bilangan, dan metode biseksi.
- Memperbaiki toleransi verifikasi rank dan perhitungan eigenvalue untuk matriks non-simetris.
- Mengubah arti `log(8,2)` menjadi logaritma basis 2 dari 8.
- Menghapus file penerus `core/answer_verifier.js`, `core/explainer.js`, dan `core/problem_solver.js`; memindahkan laporan fase ke `docs/history/`; serta memecah `modules/soal.js` ke `modules/soal-families/`.

### Engine matematika dan verifier

- Mempertahankan 22 modul solver dan memperkuat jalur exact rational/BigInt, numeric finite validation, polynomial engine, stable quadratic calculations, serta domain-aware symbolic transformations.
- Menyediakan isolasi akar polinomial menggunakan Sturm untuk rentang derajat yang didukung; analisis fungsi nonpolinomial tetap menggunakan metode numerik/sampling.
- Memperluas matriks melalui eliminasi, RREF, rank, LU, eigenvalue/eigenvector real dan kompleks, serta residual numerik.
- Memperluas kalkulus melalui turunan, integral simbolik untuk pola tertentu, integral numerik, limit terpilih, dan IVP ODE numerik.
- Menambahkan operasi himpunan, tabel kebenaran, graf berarah/berbobot, BFS, Dijkstra, Bellman–Ford, topological sorting, dan Kruskal pada batas yang didokumentasikan.
- Menambahkan normalisasi/pembuktian identitas trigonometri untuk katalog rewrite rules yang didukung.

### Matematika terapan

- Memperluas geometri 2D/3D, termasuk validasi segitiga dan prisma segitiga.
- Memperluas statistik (kuartil, persentil, IQR), probabilitas (Poisson dan normal), konversi satuan, tabel scientific notation, serta perhitungan kalender.
- Menambahkan model jatuh bebas ideal, kapasitor seri/paralel, dan bunga efektif tahunan.
- Menjaga asumsi eksplisit: komponen ideal, model fisika ideal, definisi kuartil yang terdokumentasi, dan hasil numerik yang tidak disebut eksak.

### Language, integration, dan workflow

- Menyediakan katalog intent 21 kategori, pola Bahasa Indonesia/English, sinonim, typo recovery konservatif, ambiguity handling, context intent, dan confidence heuristik.
- Menyediakan Expression Analyzer berbasis AST sebagai metadata advisory/fail-open.
- Menyediakan Headless API CJS/ESM/TypeScript serta Layer 07 adapters untuk Telegram, Discord, WhatsApp Cloud API, dan web.
- Menyediakan native LLM tool bridge dan Custom LLM Adapter SDK; transport, autentikasi, credential, dan webhook tetap dikelola host.
- Menambahkan optional adopter-owned atomic idempotency store; default tetap process-local dan tidak mewajibkan service eksternal.
- Memperkuat batch CLI dengan file/stdin, batas 2 MiB/10.000 soal/4.096 karakter, TXT/JSON/CSV, recovery per soal, atomic output, dan exit code konsisten.

## Dukungan

Dukungan melalui donasi membantu menyediakan waktu dan sumber daya untuk pemeliharaan serta pengembangan Z-CALC.

<p align="center">
  <a href="https://saweria.co/Zcorpegency" target="_blank" rel="noopener noreferrer">
    <img src="https://files.catbox.moe/56j043.png" alt="Dukung pengembangan Z-CALC — Buy Me a Coffee melalui Saweria" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://saweria.co/Zcorpegency"><strong>☕ Buy Me a Coffee · Donasi melalui Saweria</strong></a>
</p>

Terima kasih telah menggunakan, membagikan, atau mendukung Z-CALC. Donasi bersifat sukarela; kontribusi dalam bentuk lain juga dihargai.

## Easter Egg Terminal

> `MEMORY` — tidak semua hal bisa dihapus.

Tersedia tiga easter egg pada mode interaktif:

| Ketik di prompt `π>` | Yang muncul |
|---|---|
| `gua - dia` | Layar terminal rahasia. |
| `salju` | Hujan salju, boneka salju, dan kotak pesan. |
| `rm -rf ~/memory` | **Baru.** Sinematik "penghapusan memori" berdurasi sekitar 38 detik. Akhirnya lihat sendiri. |

> [!WARNING]
> Ketik `rm -rf ~/memory` **di dalam Z-CALC**, bukan di shell. Di Z-CALC perintah ini hanya simulasi: tidak ada perintah shell yang dijalankan dan tidak ada file yang dibaca atau dihapus. Jika diketik langsung di bash atau Termux, folder `~/memory` akan benar-benar terhapus.

Tekan `Ctrl+C` untuk menghentikan animasi dan kembali ke prompt. Pada mode non-TTY seperti pipe atau CI, program memakai fallback statis.

## Lisensi

Z-CALC menggunakan **Apache License 2.0 (Apache-2.0)**. Lihat file [`LICENSE`](LICENSE) untuk ketentuan lengkap dan [`NOTICE`](NOTICE) untuk informasi atribusi proyek.

---

<p align="center">
  <strong>Z-CALC · Release 7.7.0 · “7.7.7.7.7 update”</strong><br>
  ADVANCED & APPLIED MATHEMATICS · LANGUAGE INTELLIGENCE · LAYER 07<br>
  Math • Science • Electronics Solver · Local-First · Bahasa Indonesia / English
</p>

<p align="center"><sub>░▒▓█ &nbsp;<code>LET'S ALL LOVE LAYER 07</code>&nbsp; █▓▒░</sub></p>

<p align="center"><sub>Estetika terinspirasi dari anime <em>Serial Experiments Lain</em>.</sub></p>
