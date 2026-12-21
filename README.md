<p align="center">
  <img src="https://files.catbox.moe/as5vs6.png" alt="Z-CALC — Math, Science & Electronics Solver" width="100%">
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
  <img src="https://img.shields.io/badge/Release-7.4.0-174C3A?style=flat-square&labelColor=101813" alt="Z-CALC 7.4.0 release">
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

### Z-CALC 7.4.0 — RELEASE

Z-CALC 7.4.0 menyatukan 22 modul solver, engine matematika lanjut dan terapan, language intelligence bilingual, public API embedded, integrasi Layer 07, serta batch CLI dengan batas input yang eksplisit. Semua jalur menggunakan calculation core lokal yang sama.

| Area | Fitur utama pada 7.4.0 |
|---|---|
| **Numerical & algebraic core** | Aritmetika eksak berbasis pecahan/BigInt pada jalur yang didukung, validasi finite value, polynomial engine, penyederhanaan simbolik yang menjaga domain, stable quadratic solving, serta verifier independen untuk kelas soal terdaftar. |
| **Advanced mathematics** | Analisis polinomial dengan Sturm untuk isolasi akar; analisis numerik fungsi umum; matriks, LU, eigenpairs kompleks dan residual; pembuktian identitas trigonometri melalui rewrite rules; teori himpunan, logika, barisan, dan algoritma graf. |
| **Applied mathematics** | Geometri 2D/3D, konversi satuan, tanggal/kalender, tabel fungsi, statistik, probabilitas, fisika, elektronika, keuangan, serta pemecahan soal terstruktur. |
| **Expression Analyzer** | Membaca AST kanonis dan menyediakan metadata struktur ekspresi secara advisory/fail-open. Analyzer tidak menggantikan evaluator atau solver. |
| **Language Intelligence** | Klasifikasi intent untuk 21 kategori, pola Indonesia/English, sinonim, koreksi typo konservatif, ambiguity handling, contextual intent, dan confidence heuristik. Empat topik sains/elektronika memiliki semantic slot handlers khusus. |
| **Headless API** | `createZCalc()` untuk CommonJS/ESM, TypeScript declarations, session isolation, serta integrasi tanpa menyalakan CLI atau server. |
| **Layer 07** | Adapter Telegram, Discord, WhatsApp Cloud API, web, native LLM tool bridge, Custom LLM Adapter SDK, callback milik host, deduplikasi lokal, dan optional adopter-owned atomic idempotency store. |
| **Batch CLI** | File/stdin, TXT/JSON/CSV, batas 2 MiB, 10.000 soal, 4.096 karakter per soal, error recovery, atomic output, serta exit code `0/1/2`. |
| **Integrity & operations** | Hash/HMAC, Integrity Guardian, Merkle Tree/Ed25519 pada fitur terkait, dashboard TUI, backup/restore lokal, regression, benchmark, dan release quality gates. |

**Batas kemampuan:** dukungan bahasa bukan pemahaman kalimat bebas tanpa batas. Integral simbolik, pembuktian identitas trig, analisis fungsi nonpolinomial, eigen-decomposition umum, ODE, dan model fisika/elektronika tetap memiliki domain serta asumsi yang dijelaskan di [`catalog.md`](catalog.md). Hasil numerik aproksimatif tidak dipromosikan menjadi eksak.

**Status distribusi:** source/package rilis ini memakai metadata `7.4.0`. Source ZIP dan tarball dapat diuji secara lokal; publikasi npm, tag Git, GitHub Release, serta CI Node.js 24/26 pada repository rilis tetap merupakan langkah terpisah. Verifikasi runtime lokal yang tercatat dilakukan pada Node.js 22.16.0.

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

Ekstrak arsip ke direktori kerja, masuk ke folder hasil ekstraksi, lalu jalankan `node index.js`. Arsip source tidak memuat `node_modules`, database pengguna, backup, atau kredensial. Untuk menerapkan arsip ke clone Git yang sudah ada, salin isi folder `z-calc/` ke root clone, jalankan `npm test`, lalu commit dan push seperti biasa. Lihat [`docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md`](docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md) untuk batas dan checklist rilis.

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

> **Public API 7.4.0:** API headless merupakan antarmuka paket yang didukung untuk CommonJS dan ESM. Integrasi platform dan LLM memakai subpath Layer 07 yang tercantum pada `package.json` exports.

Paket Z-CALC 7.4.0 menyediakan public API CommonJS/ESM melalui root package. API berjalan di proses aplikasi host, tidak menyalakan CLI, tidak membuat HTTP server, tidak memuat AI Brain secara otomatis, dan tidak mewajibkan persistence ke disk.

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

Kontrak API dan batas arsitektur dijelaskan di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) serta [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md). Deklarasi tipe tersedia melalui `index.d.ts`.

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

> **Path integrasi 7.4.0:** gunakan `z-calc/layer7/adapters` untuk platform pesan dan `z-calc/layer7/integrations` untuk LLM. `ai/` tetap merupakan orkestrasi AI internal, bukan konektor LLM eksternal.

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

Panduan integrasi dan kontrak idempotency terkini tersedia di [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md) dan [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

<a id="layer-07-connected"></a>
## Adapter Platform — Layer 07 // Connected

> `LAYER 07` — *no matter where you are, everyone is always connected.*

> **— layer 07 // connected** adalah lapisan konektivitas Z-CALC 7.4.0. Lapisan ini menghubungkan calculation engine yang sama ke beberapa platform tanpa menjadikan setiap platform sebagai solver baru. Jumlah solver domain tetap **22 modul**.

Z-CALC 7.4.0 menyediakan bridge tanpa ketergantungan SDK platform untuk Telegram, Discord, WhatsApp Cloud API, dan web app. Adapter menormalisasi event masuk menjadi pesan standar lalu meneruskannya ke `createZCalc()` melalui `createAdapterBridge()`. Token, webhook HTTP, koneksi jaringan, verifikasi signature, SDK platform, dan kebijakan retry jaringan tetap dikelola aplikasi host.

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

Envelope request menyediakan schema tool netral dengan satu argumen `input`. `normalizeResponse` wajib mengembalikan array `{ id?, name, args }`; hanya tool Z-CALC yang cocok yang dijalankan. Opsi transport juga dapat dipakai tanpa `send`: host mengirim sendiri request dari `createRequest()` lalu memproses response melalui `executeResponse()`. Detail kontrak integrasi tersedia di [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md).

**Batas integrasi:** SDK ini tidak membuka koneksi REST/WebSocket, tidak memanggil runtime lokal secara otomatis, tidak menyimpan API key, dan tidak melakukan siklus percakapan lanjutan secara otomatis. Seluruh transport, autentikasi, kredensial, retry, dan pengiriman hasil tool kembali ke model tetap dikelola host. Argumen kalkulasi dibatasi ke `input`, session ID hanya berasal dari host, dan jumlah eksekusi dibatasi melalui `maxToolCalls` (default 4).

Panduan dan kontrak integrasi terkini: [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md).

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

Saat mode interaktif dibuka, Z-CALC menampilkan banner startup lalu prompt `π>`. Tema default adalah **NEON**; empat tema lain tersedia dan dapat dipilih, misalnya melalui `calc-dashboard set theme matrix`.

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

**Batas dan exit code batch:** input file/stdin dibatasi `limits.maxFileBytes` (default 2 MiB), jumlah soal dibatasi `limits.maxBatchQuestions` (default 10.000), dan tiap soal dibatasi `limits.inputLength` (default 4.096 karakter). Soal yang terlalu panjang dilaporkan sebagai error per soal; pemrosesan soal berikutnya tetap berjalan. Input yang melampaui batas byte/jumlah soal ditolak sebelum solver dijalankan. Exit code: `0` semua berhasil, `1` satu atau lebih soal gagal, `2` argumen/input/output tidak valid atau melewati batas. Laporan file ditulis atomik dan input/output yang menunjuk file sama tetap ditolak. Detail kontrak: [`docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md`](docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md).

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
```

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
  <img src="./img/screenshots/08_aritmatika_pangkat_akar.png" alt="Contoh hasil Modul aritmatika dan pangkat_akar pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `aritmatika` dan `pangkat_akar`._

#### Modul `aljabar`

Persamaan linear, kuadrat, dan sistem persamaan linear (SPLTV).

<p align="center">
  <img src="./img/screenshots/09_aljabar_sistem_persamaan.png" alt="Contoh hasil Modul aljabar pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `aljabar`._

#### Modul `trigonometri` dan `logaritma`

Fungsi trigonometri dengan derajat sebagai default, serta berbagai basis logaritma.

<p align="center">
  <img src="./img/screenshots/10_trigonometri_logaritma.png" alt="Contoh hasil Modul trigonometri dan logaritma pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `trigonometri` dan `logaritma`._

#### Modul `bilangan` dan `matematika_diskrit`

Konversi basis, faktor prima, FPB/KPK, kombinasi, dan permutasi.

<p align="center">
  <img src="./img/screenshots/11_bilangan_diskrit.png" alt="Contoh hasil Modul bilangan dan matematika_diskrit pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `bilangan` dan `matematika_diskrit`._

#### Modul `geometri_2d` dan `geometri_3d`

Luas, keliling, volume, dan luas permukaan.

<p align="center">
  <img src="./img/screenshots/12_geometri_2d_3d.png" alt="Contoh hasil Modul geometri_2d dan geometri_3d pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `geometri_2d` dan `geometri_3d`._

#### Modul `matriks` dan `statistik`

Operasi matriks serta ukuran pemusatan dan penyebaran data.

<p align="center">
  <img src="./img/screenshots/13_matriks_statistik.png" alt="Contoh hasil Modul matriks dan statistik pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `matriks` dan `statistik`._

#### Modul `probabilitas` dan `symbolic`

Peluang dan nilai harapan, serta penyederhanaan dan ekspansi simbolik.

<p align="center">
  <img src="./img/screenshots/14_probabilitas_symbolic.png" alt="Contoh hasil Modul probabilitas dan symbolic pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `probabilitas` dan `symbolic`._

#### Fungsi pengguna dan modul `tabel`

Definisi fungsi, evaluasi, dan tabel nilai pada interval tertentu.

<p align="center">
  <img src="./img/screenshots/15_fungsi_dan_tabel.png" alt="Contoh hasil Fungsi pengguna dan modul tabel pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Fungsi pengguna dan modul `tabel`._

#### Modul `kalkulus`

Turunan implisit, integral, limit, dan ODE terpilih.

<p align="center">
  <img src="./img/screenshots/16_kalkulus_lengkap.png" alt="Contoh hasil Modul kalkulus pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `kalkulus`._

#### Modul `graphing`

Plot Cartesian ASCII untuk `x^2`.

<p align="center">
  <img src="./img/screenshots/17_graphing_ascii_plot.png" alt="Contoh hasil Modul graphing pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `graphing`._

#### Modul `fisika`

Kecepatan, gaya, dan gerak proyektil.

<p align="center">
  <img src="./img/screenshots/18_fisika.png" alt="Contoh hasil Modul fisika pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `fisika`._

#### Modul `elektronika`

Hukum Ohm, daya listrik, dan pembagi tegangan.

<p align="center">
  <img src="./img/screenshots/19_elektronika.png" alt="Contoh hasil Modul elektronika pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `elektronika`._

#### Modul `keuangan`, `konversi`, dan `tanggal`

Diskon dan PPN, konversi satuan, serta perhitungan tanggal.

<p align="center">
  <img src="./img/screenshots/20_keuangan_konversi_tanggal.png" alt="Contoh hasil Modul keuangan, konversi, dan tanggal pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `keuangan`, `konversi`, dan `tanggal`._

#### Modul `soal`

Soal cerita terstruktur dalam Bahasa Indonesia dan English.

<p align="center">
  <img src="./img/screenshots/21_soal_cerita_en_id.png" alt="Contoh hasil Modul soal pada Z-CALC 7.4.0" width="100%">
</p>

_Contoh hasil Modul `soal`._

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

Z-CALC 7.4.0 menyertakan Calc Dashboard TUI interaktif berbasis ANSI dan API terminal Node.js tanpa dependensi runtime pihak ketiga. TUI merupakan mode tambahan; CLI dashboard dan prompt kalkulator tetap tersedia.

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

Ini bukan solver rangkaian multi-cabang, simulator SPICE, model proyektil dengan hambatan udara, atau pemahaman percakapan bebas. Detail cakupan, contoh, dan batas model: [`docs/physics-electronics.md`](docs/physics-electronics.md).

#### Calculation Experience 2.0

Contoh `run.experience` untuk input `what is 15% of 80` (hasil `12`, status `CALCULATION_OK`):

<p align="center">
  <img src="./img/screenshots/23_calculation_experience_2.png" alt="Contoh run.experience Calculation Experience 2.0 untuk what is 15% of 80" width="92%">
</p>

_Keluaran `run.experience` untuk `what is 15% of 80` dengan hasil 12 dan status `CALCULATION_OK`._

Hasil pipeline memperoleh objek tambahan `run.experience` yang memuat delapan tahap: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, dan Explanation. Mode batch `--langkah` memakai struktur tahap yang sama. Field public API `run.final` dan `run.reasoning` tetap dipertahankan agar consumer dapat memakai hasil dan penjelasan secara konsisten. Status formula kandidat dan hasil yang belum diverifikasi tidak dinaikkan secara otomatis menjadi selesai/terverifikasi.

Laporan implementasi: [`docs/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md`](docs/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md). Rincian pengalaman kalkulasi dan batas jejak satuan/verifikasi: [`docs/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md`](docs/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md).

#### Quality gate rilis

Untuk menjalankan seluruh gerbang kualitas rilis, jalankan:

```bash
npm run quality:check
```

Gerbang ini menjalankan regression corpus baseline, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, serta `release:check` untuk metadata paket versi yang tercantum pada manifest (`7.4.0`). Suite lengkap dan package consumer smoke dijalankan sebagai langkah CI tersendiri. `npm run perf:audit` dapat dijalankan secara terpisah untuk mengamati p50/p95 tanpa ambang waktu lintas perangkat. Perintah ini tidak membuat commit, tag, atau push. Kompatibilitas terminal Android/Termux dan desktop tetap harus diuji langsung pada perangkat target.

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

Untuk memvalidasi seluruh komponen rilis 7.4.0, gunakan gerbang kumulatif berikut:

```bash
npm run quality:check
```

`npm run quality:check` menjalankan regression corpus baseline, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, dan pemeriksaan paket versi yang tercantum di `package.json` (7.4.0). Jalankan `npm test` untuk seluruh suite otomatis dan `npm run test:package` untuk menginstal tarball NPM lokal lalu menguji CommonJS, ESM, adapter, LLM bridge, serta CLI. CI menjalankan seluruh langkah tersebut secara terpisah. Jalankan `npm run perf:audit` untuk observasi performa terpisah. Angka p50/p95 bergantung pada perangkat dan bukan jaminan performa universal.

Menjalankan evaluasi English atau dataset tertentu:

```bash
npm run bench -- --file english_natural_language
npm run bench -- --file bug_slasher_7_0
npm run bench -- --show 20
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

Pohon berikut menunjukkan seluruh file pada source Z-CALC 7.4.0 (tanpa `.git` dan `node_modules`). Folder `storage/data` dan data pengguna tidak ikut diarsipkan. Dokumen laporan fase di `docs/` dan di root adalah arsip rilis; referensi aktif ada pada bagian Dokumentasi di bawah.

```text
z-calc/
├── .github/                                  # CI dan release workflow
│   └── workflows/                            # CI Node.js 22/24/26 dan release workflow
│       ├── ci.yml
│       └── release.yml
├── ai/                                       # AI Brain opsional dan tool registry
│   ├── brain.js
│   ├── config.js
│   ├── doctor.js
│   ├── logger.js
│   ├── provider.js
│   └── tool-registry.js
├── bench/                                    # corpus dan benchmark
│   ├── contoh/                               # contoh soal untuk batch
│   │   └── soal_matematika.txt
│   ├── dataset/                              # corpus kalkulasi, regression, dan NLP
│   │   ├── anti_misrouting_7_1.json
│   │   ├── bug_slasher_7_0.json
│   │   ├── english_natural_language.json
│   │   ├── kasus_error.json
│   │   ├── keuangan_persen.json
│   │   ├── math_correctness_7_2.json
│   │   ├── natural_language_regression_2026.json
│   │   ├── parser_language_7_2.json
│   │   ├── quality_6_2_0.json
│   │   ├── regresi.json
│   │   ├── silang_jalur.json
│   │   ├── soal_cerita_tambahan.json
│   │   ├── soal_cerita_variasi.json
│   │   ├── soal_sekolah_40.json
│   │   ├── tanggal.json
│   │   ├── trigonometri.json
│   │   ├── variasi_kalimat.json
│   │   ├── zcalc_7_1_stage45.json
│   │   ├── zcalc_math_dataset.json
│   │   ├── zcalc_math_dataset_2.json
│   │   ├── zcalc_math_dataset_3.json
│   │   ├── zcalc_math_dataset_4.json
│   │   └── zcalc_math_dataset_5.json
│   └── nlp/                                  # benchmark intent bilingual
│       └── nlp_intent_phase4.json
├── config/                                   # defaults, precision, limits, themes
│   ├── defaults.js
│   ├── features.js
│   ├── index.js
│   ├── limits.js
│   ├── precision.js
│   ├── runtime.js
│   ├── terminal-theme.js
│   └── theme.js
├── core/                                     # pipeline, router, parser, evaluator, batch
│   ├── engines/                              # numeric, polynomial, matrix, graphing, calculus, symbolic, probability, statistics, verifier
│   │   ├── advanced_numerics.js
│   │   ├── calculus.js
│   │   ├── fraction.js
│   │   ├── graphing.js
│   │   ├── independent_verifier.js
│   │   ├── matrix.js
│   │   ├── numeric.js
│   │   ├── polynomial.js
│   │   ├── polynomial_completeness.js
│   │   ├── probability.js
│   │   ├── reference_constants.js
│   │   ├── statistics.js
│   │   ├── symbolic.js
│   │   └── trigonometric_identity.js
│   ├── animator.js                           # tampilan hasil/animasi terminal
│   ├── answer_verifier.js
│   ├── ast.js
│   ├── bahasa.js
│   ├── batch.js                              # batch runner dan output TXT/JSON/CSV
│   ├── evaluator.js
│   ├── exact.js
│   ├── examples.js
│   ├── explainer.js
│   ├── expr-parser.js
│   ├── expression-evaluator.js
│   ├── functions.js
│   ├── intent.js
│   ├── legacy_adapter.js
│   ├── parser.js
│   ├── pipeline.js                           # orkestrasi pipeline kalkulasi
│   ├── prepare.js
│   ├── problem_solver.js
│   ├── router.js                             # auto-discovery dan skor routing modul
│   ├── tokenizer.js
│   ├── units.js
│   └── verification_attach.js
├── dashboard/                                # Calc Dashboard (auth, audit, metrik, backup)
│   ├── tui/                                  # dashboard terminal interaktif
│   │   ├── index.js
│   │   ├── pages.js
│   │   ├── renderer.js
│   │   └── terminal.js
│   ├── audit.js
│   ├── auth.js
│   ├── backup.js
│   ├── index.js
│   ├── metrics.js
│   └── user-data-backup.js
├── docs/                                     # arsitektur, panduan, dan laporan 7.4.0
│   ├── ai.md
│   ├── ARCHITECTURE.md
│   ├── BATCH-CLI.md
│   ├── calc-dashboard.md
│   ├── database-safety-6.2.0.md
│   ├── EXPRESSION-ANALYZER.md
│   ├── hashing.md
│   ├── initial-implementation.md
│   ├── integrity-guardian.md
│   ├── language-data.md
│   ├── LANGUAGE-INTELLIGENCE.md
│   ├── language-routing.md
│   ├── physics-electronics.md
│   ├── PLATFORM-INTEGRATION.md
│   ├── push-to-github.md
│   ├── release-6.2.0.md
│   ├── release-7.0.0.md
│   ├── RELEASE-CHECKLIST.md
│   ├── RELEASE-STATUS.md                     # status rilis dan pemeriksaan yang tersisa
│   ├── stability-audit.md
│   ├── Z-CALC-7.1-CALCULATION-QUALITY.md
│   ├── Z-CALC-7.1-IMPLEMENTATION-STATUS.md
│   ├── Z-CALC-7.1-PRERELEASE-HANDOFF.md
│   ├── Z-CALC-7.1-SCIENCE-NLP.md
│   ├── Z-CALC-7.1.0-STABLE-REPORT.md
│   ├── Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md
│   ├── Z-CALC-7.2-HEADLESS-API.md
│   ├── Z-CALC-7.2-PLATFORM-AND-LLM-INTEGRATION.md
│   ├── Z-CALC-7.2-RELEASE-QA.md
│   ├── Z-CALC-7.2-VERIFIER-AND-MATH-ENGINE.md
│   ├── Z-CALC-7.2.0-BASELINE.md
│   ├── Z-CALC-7.2.0-RELEASE.md
│   ├── Z-CALC-7.3-HEADLESS-API.md
│   ├── Z-CALC-7.3-LAYER-07-GUIDE.md
│   ├── Z-CALC-7.3-LAYER-07-MIGRATION.md
│   ├── Z-CALC-7.3-PHASE-1-2-REPORT.md
│   ├── Z-CALC-7.3-PHASE-3-4-REPORT.md
│   ├── Z-CALC-7.3-PHASE-5-6-REPORT.md
│   ├── Z-CALC-7.3-SOLVER-EVOLUTION.md
│   ├── Z-CALC-7.3.0-BUG-AUDIT.md
│   ├── Z-CALC-7.3.0-RELEASE.md
│   ├── Z-CALC-7.3.1-PHASE-1-2-REPORT.md
│   ├── Z-CALC-7.3.1-PHASE-3-REPORT.md
│   ├── Z-CALC-7.3.1-PHASE-4-REPORT.md
│   ├── Z-CALC-7.3.1-PHASE-5-REPORT.md
│   ├── Z-CALC-7.3.1-RELEASE-REPORT.md
│   ├── Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md
│   ├── Z-CALC-7.4.0-PHASE-0-1-REPORT.md
│   ├── Z-CALC-7.4.0-PHASE-2-REPORT.md
│   ├── Z-CALC-7.4.0-PHASE-3B-REPORT.md
│   ├── Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md
│   ├── Z-CALC-7.4.0-PHASE-5-INTEGRATION.md
│   ├── Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md
│   └── Z-CALC-7.4.0-PHASE-7-RELEASE.md
├── img/                                      # screenshot dan indeks capture
│   ├── screenshots/                          # contoh terminal dan solver
│   │   ├── 01_startup_neon.png
│   │   ├── 02_startup_mono.png
│   │   ├── 03_startup_matrix.png
│   │   ├── 04_startup_sunset.png
│   │   ├── 05_startup_halloween.png
│   │   ├── 06_startup_ascii_fallback.png
│   │   ├── 07_cli_node_version_check.png
│   │   ├── 08_aritmatika_pangkat_akar.png
│   │   ├── 09_aljabar_sistem_persamaan.png
│   │   ├── 10_trigonometri_logaritma.png
│   │   ├── 11_bilangan_diskrit.png
│   │   ├── 12_geometri_2d_3d.png
│   │   ├── 13_matriks_statistik.png
│   │   ├── 14_probabilitas_symbolic.png
│   │   ├── 15_fungsi_dan_tabel.png
│   │   ├── 16_kalkulus_lengkap.png
│   │   ├── 17_graphing_ascii_plot.png
│   │   ├── 18_fisika.png
│   │   ├── 19_elektronika.png
│   │   ├── 20_keuangan_konversi_tanggal.png
│   │   ├── 21_soal_cerita_en_id.png
│   │   ├── 22_bahasa_dan_isolasi_sesi.png
│   │   ├── 23_calculation_experience_2.png
│   │   ├── 24_hash_dan_hmac.png
│   │   ├── 25_integrity_guardian.png
│   │   ├── 26_calc_dashboard_status.png
│   │   ├── 27_batch_file_soal_part1.png
│   │   ├── 28_batch_file_soal_part2.png
│   │   ├── 29_check_syntax.png
│   │   ├── 30_test_smoke.png
│   │   ├── 31_bench_english_nl.png
│   │   ├── 32_test_golden.png
│   │   ├── 33_guardian_init.png
│   │   ├── 34_guardian_status.png
│   │   ├── 35_guardian_verify_ok.png
│   │   ├── 36_guardian_verify_json.png
│   │   ├── 37_guardian_tamper_detected.png
│   │   ├── 38_tui_overview.png
│   │   ├── 39_tui_science.png
│   │   ├── 40_tui_electronics.png
│   │   ├── 41_tui_ai_language.png
│   │   ├── 42_tui_database.png
│   │   ├── 43_tui_modules.png
│   │   ├── 44_tui_monitoring.png
│   │   ├── 45_tui_security.png
│   │   ├── 46_tui_settings.png
│   │   ├── 47_tui_overview_valid.png
│   │   └── 48_tui_security_valid.png
│   └── README.md
├── integrity/                                # Integrity Guardian
│   ├── guardian.js
│   └── merkle.js
├── language/                                 # router, lexicon, schema bahasa
│   ├── data/                                 # dataset bahasa (synonym, typo, intent)
│   │   ├── domain_schemas.json
│   │   ├── intent_patterns.json
│   │   ├── module_intents.json
│   │   ├── synonyms.en.json
│   │   ├── synonyms.id.json
│   │   ├── typing_variants.en.json
│   │   └── typing_variants.id.json
│   ├── data.js
│   ├── lexicon.en.js
│   ├── output.en.js
│   ├── router.en.js
│   ├── router.id.js
│   └── router.js
├── layer7/                                   # Layer 07 integrasi embedded
│   ├── adapters/                             # Telegram, Discord, WhatsApp, web
│   │   ├── bridge.js
│   │   ├── common.js
│   │   ├── discord.js
│   │   ├── idempotency-store.js
│   │   ├── index.d.ts
│   │   ├── index.js
│   │   ├── index.mjs
│   │   ├── telegram.js
│   │   ├── web.js
│   │   └── whatsapp.js
│   └── integrations/                         # LLM tool bridge dan custom adapter
│       ├── index.d.ts
│       ├── index.js
│       ├── index.mjs
│       ├── llm.d.ts
│       └── llm.js
├── lib/                                      # Headless Public API CJS/ESM
│   ├── index.js                              # createZCalc (CJS)
│   ├── index.mjs                             # wrapper ESM
│   ├── result.js                             # format hasil JSON-safe
│   └── session-manager.js                    # manajemen sesi
├── modules/                                  # 22 domain solver
│   ├── lib/                                  # helper solver (bukan solver)
│   │   ├── bigint-combinatorics.js
│   │   ├── quantities.js
│   │   └── resistor-input.js
│   ├── aljabar.js
│   ├── aritmatika.js
│   ├── bilangan.js
│   ├── elektronika.js
│   ├── fisika.js
│   ├── geometri_2d.js
│   ├── geometri_3d.js
│   ├── graphing.js
│   ├── kalkulus.js
│   ├── keuangan.js
│   ├── konversi.js
│   ├── logaritma.js
│   ├── matematika_diskrit.js
│   ├── matriks.js
│   ├── pangkat_akar.js
│   ├── probabilitas.js
│   ├── soal.js
│   ├── statistik.js
│   ├── symbolic.js
│   ├── tabel.js
│   ├── tanggal.js
│   └── trigonometri.js
├── reasoning/                                # intent, NLP, problem solving, explanation
│   ├── calculation_experience.js
│   ├── explainer.js
│   ├── formula_selector.js
│   ├── intent.js
│   ├── nlp.js
│   ├── problem_solver.js
│   └── semantic_tool_registry.js
├── storage/                                  # state, session, history, backup primitives
│   ├── atomic_writer.js
│   ├── database.js
│   ├── history.js
│   ├── index.js
│   ├── serializer.js
│   ├── session.js
│   ├── settings.js
│   ├── validator.js
│   └── variables.js
├── terminal/                                 # perintah terminal (guardian, hash), bantuan, easter egg
│   ├── easter-egg.js
│   ├── guardian-command.js
│   ├── hash-command.js
│   ├── help-content.js
│   └── help-screen.js
├── test/                                     # suite unit, module, engine, integration, QA
│   ├── engines/                              # test engine matematika
│   │   ├── advanced-numerics.test.js
│   │   ├── calculus.test.js
│   │   ├── graphing.test.js
│   │   ├── matrix.test.js
│   │   ├── numeric.test.js
│   │   ├── probability.test.js
│   │   ├── statistics.test.js
│   │   └── symbolic.test.js
│   ├── fixtures/                             # fixture test
│   │   ├── calculus.json
│   │   ├── expressions.json
│   │   ├── matrices.json
│   │   └── statistics.json
│   ├── golden/                               # kasus golden regression
│   │   └── cases.txt
│   ├── integration/                          # test CLI, batch, guardian, dashboard, storage
│   │   ├── anti-misrouting.test.js
│   │   ├── batch-cli.test.js
│   │   ├── cli-options-regression.test.js
│   │   ├── compatibility.test.js
│   │   ├── dashboard.test.js
│   │   ├── guardian.test.js
│   │   ├── help.test.js
│   │   ├── npm-data-migration.test.js
│   │   ├── phase5-idempotency-store.test.js
│   │   ├── phase8-final-qa.test.js
│   │   ├── storage.test.js
│   │   └── terminal.test.js
│   ├── modules/                              # test per modul solver
│   │   ├── aljabar.test.js
│   │   ├── aritmatika.test.js
│   │   ├── bilangan.test.js
│   │   ├── bug-slasher.test.js
│   │   ├── elektronika.test.js
│   │   ├── fisika.test.js
│   │   ├── geometri_2d.test.js
│   │   ├── geometri_3d.test.js
│   │   ├── graphing.test.js
│   │   ├── kalkulus.test.js
│   │   ├── keuangan.test.js
│   │   ├── konversi.test.js
│   │   ├── logaritma.test.js
│   │   ├── matematika_diskrit.test.js
│   │   ├── matriks.test.js
│   │   ├── pangkat_akar.test.js
│   │   ├── phase3c-applied.test.js
│   │   ├── probabilitas.test.js
│   │   ├── quantities.test.js
│   │   ├── soal.test.js
│   │   ├── statistik.test.js
│   │   ├── symbolic.test.js
│   │   ├── tabel.test.js
│   │   ├── tanggal.test.js
│   │   └── trigonometri.test.js
│   ├── quality/                              # property-based test
│   │   └── property-based.test.js
│   ├── security/                             # test input dan limit
│   │   ├── input.test.js
│   │   └── limits.test.js
│   ├── stress/                               # stress dan boundary
│   │   ├── adversarial-boundaries.test.js
│   │   ├── bigint-discrete.test.js
│   │   └── mathematical-stress.test.js
│   ├── types/                                # test deklarasi TypeScript
│   │   └── public-api.test.ts
│   ├── unit/                                 # test unit dan regression
│   │   ├── ai-tools.test.js
│   │   ├── ai.test.js
│   │   ├── ast.test.js
│   │   ├── atomic-writer.test.js
│   │   ├── audit-exit-code.test.js
│   │   ├── bahasa.test.js
│   │   ├── batch-file-io.test.js
│   │   ├── batch-parser.test.js
│   │   ├── bench-judge.test.js
│   │   ├── calculation-experience.test.js
│   │   ├── dashboard-metrics.test.js
│   │   ├── dashboard-tui.test.js
│   │   ├── dataset-sample.test.js
│   │   ├── dataset-schema.test.js
│   │   ├── easter-egg.test.js
│   │   ├── english-lexicon.test.js
│   │   ├── evaluator.test.js
│   │   ├── exact-arithmetic-regressions.test.js
│   │   ├── expression-analyzer-integration.test.js
│   │   ├── expression-analyzer.test.js
│   │   ├── features.test.js
│   │   ├── format.test.js
│   │   ├── golden.test.js
│   │   ├── hash.test.js
│   │   ├── help-screen.test.js
│   │   ├── independent-verifier-engine.test.js
│   │   ├── language-data.test.js
│   │   ├── language-routing.test.js
│   │   ├── layer7-migration.test.js
│   │   ├── layer7-stabilization.test.js
│   │   ├── legacy-adapter.test.js
│   │   ├── module-discovery.test.js
│   │   ├── natural-language-intelligence.test.js
│   │   ├── nlp-phase4.test.js
│   │   ├── parser.test.js
│   │   ├── performance-audit.test.js
│   │   ├── phase1-parser-regression.test.js
│   │   ├── phase2-3-upgrade.test.js
│   │   ├── phase6-7-integration.test.js
│   │   ├── phase72-regressions.test.js
│   │   ├── pipeline-regression.test.js
│   │   ├── pipeline.test.js
│   │   ├── polynomial-completeness.test.js
│   │   ├── post-release-bugfix-regressions.test.js
│   │   ├── prepare.test.js
│   │   ├── public-api-phase4-5.test.js
│   │   ├── router.test.js
│   │   ├── runtime.test.js
│   │   ├── semantic-tool-registry.test.js
│   │   ├── storage-quality.test.js
│   │   ├── theme.test.js
│   │   ├── tokenizer.test.js
│   │   ├── unit-dimensions.test.js
│   │   ├── verification-audit.test.js
│   │   └── verifier.test.js
│   ├── verification/                         # test verifier independen
│   │   ├── domain-verification.test.js
│   │   └── independent-engine.test.js
│   ├── run.js
│   ├── smoke.js
│   └── util.js
├── tools/                                    # benchmark, audit, syntax, quality, release
│   ├── audit.js
│   ├── bench.js
│   ├── check-syntax.js
│   ├── golden.js
│   ├── nlp-benchmark.js
│   ├── package-smoke.js
│   ├── performance-audit.js
│   ├── quality-check.js
│   └── release-check.js
├── utils/                                    # helper, validasi, Expression Analyzer
│   ├── expression_analyzer.js
│   ├── format.js
│   ├── guard.js
│   ├── hash.js
│   ├── locale.js
│   ├── modulo.js
│   └── shape.js
├── .gitattributes
├── .gitignore
├── .npmignore                                # pengecualian paket npm
├── .nvmrc
├── catalog.md                                # katalog fitur lengkap 7.4.0
├── CHANGELOG.md                              # catatan perubahan
├── cli.js                                    # CLI/TUI dan npm binary
├── index.d.ts                                # deklarasi TypeScript public API
├── index.js                                  # source entry wrapper
├── LICENSE                                   # Apache-2.0
├── NOTICE                                    # notice lisensi
├── package-lock.json                         # lockfile
├── package.json                              # versi dan package exports 7.4.0
├── README.md                                 # dokumentasi utama
└── Z-CALC-7.4.0-PHASE-3C-REPORT.md           # laporan Phase 3C
```

## Dokumentasi

### Referensi aktif 7.4.0

| Dokumen | Isi |
|---|---|
| [`catalog.md`](catalog.md) | Katalog lengkap 22 solver, engine bersama, NLP, Layer 07, batch CLI, batas kemampuan, dan audit hardening 7.4.0. |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Entry points, pipeline, solver discovery, Expression Analyzer, layer boundary, storage, package contract, dan aturan perubahan source. |
| [`docs/EXPRESSION-ANALYZER.md`](docs/EXPRESSION-ANALYZER.md) | Kontrak internal AST analyzer, metadata, batas input, dan penggunaan pipeline. |
| [`docs/Z-CALC-7.4.0-PHASE-0-1-REPORT.md`](docs/Z-CALC-7.4.0-PHASE-0-1-REPORT.md) | Baseline repository dan perbaikan bug kritis. |
| [`docs/Z-CALC-7.4.0-PHASE-2-REPORT.md`](docs/Z-CALC-7.4.0-PHASE-2-REPORT.md) | Verifier independen dan mathematical reliability. |
| [`docs/Z-CALC-7.4.0-PHASE-3B-REPORT.md`](docs/Z-CALC-7.4.0-PHASE-3B-REPORT.md) | Advanced mathematics: matriks, kalkulus, trigonometri, graphing, dan matematika diskrit. |
| [`docs/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md`](docs/Z-CALC-7.4.0-PHASE-4-NLP-REPORT.md) | Intent bilingual, synonym/typo handling, ambiguity, contextual intent, dan benchmark NLP. |
| [`docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md`](docs/Z-CALC-7.4.0-PHASE-5-INTEGRATION.md) | Public API embedded, adapter/bridge, LLM integration, adopter idempotency store, dan batas host. |
| [`docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md`](docs/Z-CALC-7.4.0-PHASE-6-BATCH-CLI.md) | Input file/stdin, resource bounds, TXT/JSON/CSV, per-item recovery, exit codes, dan atomic output. |
| [`docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md`](docs/Z-CALC-7.4.0-PHASE-7-RELEASE.md) | Release engineering, version checks, CI matrix, artefak, dan batas publikasi resmi. |
| [`docs/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md`](docs/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md) | Enam bug yang ditemukan audit, regression tests, hasil validasi, dan batas lingkungan. |
| [`docs/calc-dashboard.md`](docs/calc-dashboard.md) | Dashboard CLI/TUI, autentikasi operator, kontrol, metrik, backup, dan restore. |
| [`docs/language-data.md`](docs/language-data.md) | Struktur dataset bahasa, synonym, typo variants, intent schemas, serta panduan kontribusi. |
| [`docs/language-routing.md`](docs/language-routing.md) | Router bahasa dan normalisasi input. |
| [`docs/physics-electronics.md`](docs/physics-electronics.md) | Model fisika dan elektronika serta batas asumsinya. |
| [`docs/ai.md`](docs/ai.md) | Konfigurasi dan penggunaan AI Brain opsional. |
| [`docs/hashing.md`](docs/hashing.md) | Hashing dan HMAC. |
| [`docs/integrity-guardian.md`](docs/integrity-guardian.md) | Integrity Guardian, manifest, dan pemeriksaan integritas. |
| [`img/README.md`](img/README.md) | Indeks screenshot dan sumber capture. |

### Catatan distribusi

README dan katalog menjelaskan perilaku rilis 7.4.0. Dokumen arsip internal yang mungkin masih tersimpan dalam `docs/` bukan panduan perilaku aktif. Untuk penggunaan, integrasi, dan batas sistem, gunakan referensi 7.4.0 pada tabel di atas.

## Catatan Perubahan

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

### Audit hardening pada source 7.4.0

- Mempertahankan scientific notation pada konversi dan parsing geometri.
- Menjaga case-sensitive SI prefix mega/milli.
- Menyamakan verifier usia untuk anniversary kelahiran 29 Februari dengan kebijakan kalender solver.
- Memvalidasi opsi `session.execute()` sebelum object spread dan menolak accessor/Symbol keys berbahaya.
- Menambahkan regression coverage untuk seluruh temuan audit tersebut.

### Status validasi rilis

- Full test suite: 109/109.
- Golden regression: 141/141.
- Syntax checks: 256/256.
- Full math corpus: 16.128/16.128.
- Full verifier corpus: 16.269 record diproses tanpa PARTIAL/FAILED/UNEXPECTED-ERROR/fatal.
- Runtime dependency audit: 0 vulnerability pada pemeriksaan yang dijalankan.
- Validasi runtime langsung dilakukan pada Node.js 22.16.0; Node.js 24/26 tetap memerlukan hasil CI pada repository rilis.
- Validasi lokal belum otomatis berarti tag Git, GitHub Release, atau publikasi npm sudah dilakukan.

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

Pada mode terminal interaktif, masukkan perintah berikut:

```text
gua - dia
```

Perintah tersebut membuka layar terminal rahasia. Tekan `Ctrl+C` untuk menghentikan animasi dan kembali ke prompt. Pada mode non-TTY seperti pipe atau CI, program menggunakan fallback statis.

## Lisensi

Z-CALC menggunakan **Apache License 2.0 (Apache-2.0)**. Lihat file [`LICENSE`](LICENSE) untuk ketentuan lengkap dan [`NOTICE`](NOTICE) untuk informasi atribusi proyek.

---

<p align="center">
  <strong>Z-CALC · 7.4.0 Release</strong><br>
  ADVANCED & APPLIED MATHEMATICS · LANGUAGE INTELLIGENCE · LAYER 07<br>
  Math • Science • Electronics Solver · Local-First · Bahasa Indonesia / English
</p>

<p align="center"><sub>░▒▓█ &nbsp;<code>LET'S ALL LOVE LAYER 07</code>&nbsp; █▓▒░</sub></p>

<p align="center"><sub>Estetika terinspirasi dari anime <em>Serial Experiments Lain</em>.</sub></p>
