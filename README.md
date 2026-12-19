<p align="center">
  <img src="https://files.catbox.moe/as5vs6.png" alt="Z-CALC — Math, Science & Electronics Solver" width="100%">
</p>

<h1 align="center">Z-CALC</h1>


<p align="center">
  <strong>Math · Science · Electronics Solver</strong><br>
  Engine kalkulasi <em>local-first</em> untuk Bahasa Indonesia dan English.<br>
  <sub>CLI lintas platform · Public API headless · 22 modul solver · Integrasi LLM dan platform pesan</sub>
</p>

<p align="center">
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22%2B-183A2A?style=flat-square&logo=nodedotjs&logoColor=9BE7B0" alt="Node.js 22+"></a>
  &nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-26352E?style=flat-square&labelColor=101813&color=26352E" alt="Apache License 2.0"></a>
  <br>
  <img src="https://img.shields.io/badge/Release-7.2.0-174C3A?style=flat-square&labelColor=101813" alt="Stable release 7.2.0">
  &nbsp;
  <img src="https://img.shields.io/badge/Mode-Local--First-315B3D?style=flat-square&labelColor=101813" alt="Local first">
  <br><br>
  <sub><code>IDENTITY RECORD // NODE 07</code></sub>
  <br>
  <img src="https://img.shields.io/badge/DEVELOPER-ZEPARDON%20DECODE-9BE7B0?style=for-the-badge&labelColor=07110C&color=183A2A" alt="Developer: ZEPARDON DECODE">
  <br><br>
  <img src="https://img.shields.io/badge/-LARP%20lain%20iwakura-202B25?style=flat-square&labelColor=101813" alt="LARP lain iwakura">
  &nbsp;
  <img src="https://img.shields.io/badge/-%E2%80%94%20layer%2007%20%2F%2F%20connected-174C3A?style=flat-square&labelColor=101813" alt="— layer 07 // connected">
</p>

<p align="center">
  <a href="#mulai-cepat">Mulai Cepat</a> ·
  <a href="#fitur-utama">Fitur</a> ·
  <a href="#memilih-jalur-integrasi">Integrasi</a> ·
  <a href="#contoh-penggunaan">Contoh</a> ·
  <a href="#dokumentasi">Dokumentasi</a> ·
  <a href="#dukungan">Dukungan</a>
</p>

<p align="center"><sub>░▒▓█ &nbsp;<code>PRESENT DAY, PRESENT TIME</code>&nbsp; █▓▒░</sub></p>

```text
 ┌────────────────────────────────────────────────────────────────┐
 │ Z-CALC // WIRED INTERFACE                         LAYER 07     │
 │ > protocol 7 ........................... connected             │
 │ > engine ............................... local-first           │
 │ > "No matter where you are, everyone is always connected"      │
 └────────────────────────────────────────────────────────────────┘
```

---

## Tentang Z-CALC

**Z-CALC** adalah engine penyelesaian soal matematika, sains, dan elektronika yang berjalan secara lokal, baik melalui terminal maupun sebagai pustaka JavaScript. Z-CALC memproses pola input Bahasa Indonesia dan English yang didukung, meneruskannya ke modul solver yang sesuai, lalu menyajikan hasil beserta langkah penyelesaian dan status verifikasi independen.

Arsitekturnya mencakup parser ekspresi, router bahasa, 22 modul domain, sistem satuan, penjelasan langkah, penyimpanan lokal, dan pemeriksa hasil independen untuk jenis soal tertentu. **AI Brain bersifat opsional**: fungsinya sebatas lapisan bantuan bahasa dan orkestrasi tool internal, bukan pengganti engine kalkulasi.

> **Local first, AI when needed.** Hasil kalkulasi inti berasal dari engine lokal. Input yang belum didukung ditolak atau diberi status yang sesuai, bukan dijawab dengan perkiraan.

### Ikhtisar Rilis 7.2.0

**Z-CALC 7.2.0 — Headless Embedding & Integration Release** adalah rilis stabil dengan identitas integrasi **layer 07 // connected**. Rilis ini mempertahankan seluruh kemampuan solver dan pengalaman terminal sebelumnya, lalu menambahkan jalur integrasi baru:

| Area | Pembaruan pada 7.2.0 |
|---|---|
| **Public API headless** | `createZCalc()` untuk CommonJS dan ESM, TypeScript declarations, serta isolasi sesi tanpa CLI dan tanpa persistence. |
| **Adapter platform** | Telegram, Discord, WhatsApp Cloud API, dan web, dilengkapi deduplikasi webhook, retry balasan, dan pemrosesan batch. |
| **LLM Tool Bridge** | Schema function/tool calling native untuk OpenAI, Anthropic, dan Gemini. |
| **Custom LLM Adapter SDK** | Antarmuka universal untuk model privat, model lokal, atau layanan dengan protokol sendiri melalui REST, JSON-RPC, WebSocket, runtime lokal, atau protokol custom. |
| **Kualitas rilis** | Metadata paket, lisensi, dan lockfile disinkronkan ke `7.2.0`; gerbang kualitas rilis dan package consumer smoke test tersedia. |

## Daftar Isi

- [Tentang Z-CALC](#tentang-z-calc)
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
- [Bahasa dan Format Angka](#bahasa-dan-format-angka)
- [AI Brain Opsional](#ai-brain-opsional)
- [22 Modul Solver](#22-modul-solver)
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

> **Catatan distribusi:** rilis 7.2.0 disiapkan sebagai source repository. Pemasangan melalui registry NPM belum tersedia pada saat dokumen ini ditulis.

## Fitur Utama

### Inti kalkulasi

| Fitur | Keterangan |
|---|---|
| **Local-first** | Kalkulasi inti berjalan secara lokal dan tidak membutuhkan API key. |
| **Bilingual** | Router Bahasa Indonesia dan English untuk pola input yang didukung. Natural Language Intelligence deterministik mengenali variasi kedua bahasa untuk empat topik sains dan elektronika terpilih. |
| **22 modul solver** | Matematika, kalkulus, fisika dasar, elektronika, keuangan, tanggal, dan domain terkait. |
| **Scientific Engine** | Model gerak proyektil ideal, pemeriksaan residual KCL/KVL, serta impedansi kompleks dan sudut fase untuk rangkaian seri RLC. |
| **Calculation Experience 2.0** | Objek `run.experience` dengan delapan tahap penyelesaian, tanpa mengubah kontrak hasil 7.0 yang sudah ada. |
| **Hasil eksak** | Pecahan, integer besar, dan penyederhanaan akar pada operasi tertentu. |
| **Langkah penyelesaian** | Rumus, substitusi, dan uraian sesuai kemampuan masing-masing modul. |
| **Verifikasi independen** | Sebagian hasil numerik diperiksa ulang melalui interpreter referensi terpisah. |
| **Sistem satuan** | Konversi dan pemeriksaan dimensi untuk besaran yang didukung. |
| **Fungsi pengguna** | Definisi fungsi, evaluasi, turunan, tabel nilai, dan plot untuk bentuk tertentu. |

### Integrasi (7.2.0)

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

Ekstrak arsip ke direktori kerja, masuk ke folder hasil ekstraksi, lalu jalankan `node index.js`. Arsip source tidak memuat `node_modules`, database pengguna, backup, atau kredensial. Untuk menerapkan arsip ke clone Git yang sudah ada, salin isi folder `z-calc/` ke root clone, jalankan `npm test`, lalu commit dan push seperti biasa. Panduan lama [`docs/push-to-github.md`](docs/push-to-github.md) bersifat historis (rilis 7.0.0).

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

> **Catatan versi:** Public API headless, adapter, dan LLM bridge termasuk dalam source/package stabil `7.2.0`. Konsumen yang masih menggunakan `7.1.0` belum memiliki subpath integrasi tersebut.

Source pengembangan menyediakan public API CommonJS/ESM melalui root package. API ini berjalan di proses aplikasi host, tidak menyalakan CLI, tidak membuat HTTP server, tidak memuat AI Brain, dan tidak menulis persistence ke disk.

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

Dokumentasi implementasi dan kontrak tersedia di [`docs/Z-CALC-7.2-HEADLESS-API.md`](docs/Z-CALC-7.2-HEADLESS-API.md).

## Memilih Jalur Integrasi

> `THE WIRED` — dua jalur menuju engine yang sama: manusia dan mesin.

Z-CALC dapat dihubungkan ke lingkungan luar melalui dua jalur yang terpisah. Keduanya memakai engine kalkulasi yang sama, sehingga hasil dan status verifikasinya konsisten.

### Ikhtisar

```text
Jalur 1 — Platform pesan (pengguna manusia)
  Pengguna ──> Telegram / Discord / WhatsApp / Web ──> z-calc/adapters ──> Z-CALC ──> balasan ke pengguna

Jalur 2 — Model AI (LLM)
  Model AI ──> permintaan tool ──> z-calc/integrations/llm ──> Z-CALC ──> hasil + status verifikasi ──> kembali ke model
```

| | `z-calc/adapters` | `z-calc/integrations/llm` |
|---|---|---|
| **Menghubungkan ke** | Platform pesan: Telegram, Discord, WhatsApp Cloud API, web | Model AI (LLM) |
| **Pihak yang berinteraksi** | Pengguna manusia | Model AI melalui tool/function calling |
| **Contoh kasus** | Bot Telegram yang dapat menyelesaikan soal | LLM buatan sendiri yang memanggil Z-CALC untuk perhitungan |
| **API utama** | `createAdapterBridge()`, `createTelegramAdapter()`, dan sejenisnya | `createLlmToolBridge()`, `createCustomLlmAdapter()` |

> **Catatan penamaan:** `createCustomLlmAdapter` memakai kata "adapter", tetapi berada di `integrations/llm`, bukan di folder `adapters`. Folder `adapters` khusus untuk platform pesan.

### Panduan pemilihan

| Kebutuhan | Gunakan |
|---|---|
| Menjalankan Z-CALC dari terminal | `node index.js` (tanpa integrasi) |
| Memakai Z-CALC di dalam kode JavaScript | `createZCalc()` — lihat [Public API Headless](#public-api-headless) |
| Membuat bot Telegram, Discord, WhatsApp, atau web | `z-calc/adapters` |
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
| `normalizeRequest` | Mengubah permintaan menjadi format yang dikenali model | Wajib |
| `send` | Mengirim permintaan ke model (HTTP, socket, atau runtime lokal) | Wajib untuk `run()`; opsional pada mode manual |
| `normalizeResponse` | Mengekstrak daftar tool call dari balasan model dalam bentuk `[{ id, name, args }]` | Wajib |
| `formatToolResults` | Mengubah hasil perhitungan ke format yang diterima model | Disarankan |

Contoh lengkap (ganti `myModel.generate` dengan client model Anda):

```js
const { createZCalc } = require('z-calc');
const { createCustomLlmAdapter } = require('z-calc/integrations/llm');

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

Kontrak lengkap: [`docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md`](docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md). Detail teknis tiap jalur tersedia di [Adapter Platform](#layer-07-connected) dan [LLM Tool Bridge](#llm-tool-bridge).

<a id="layer-07-connected"></a>
## Adapter Platform — Layer 07 // Connected

> `LAYER 07` — *no matter where you are, everyone is always connected.*

> **— layer 07 // connected** adalah lapisan konektivitas Z-CALC 7.2.0. Lapisan ini menghubungkan engine kalkulasi yang sama ke beberapa platform tanpa menjadikan setiap platform sebagai solver baru. Jumlah solver domain tetap **22 modul**.

Source `7.2.0` menyediakan bridge tanpa ketergantungan SDK untuk Telegram, Discord, WhatsApp Cloud API, dan web app. Adapter menormalisasi event masuk menjadi pesan standar lalu meneruskannya ke `createZCalc()` melalui `createAdapterBridge()`. Token, webhook HTTP, koneksi jaringan, verifikasi signature, SDK platform, dan kebijakan retry jaringan tetap dikelola aplikasi host.

```js
const { createZCalc } = require('z-calc');
const { createAdapterBridge, createTelegramAdapter } = require('z-calc/adapters');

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

Bridge juga melakukan deduplikasi event yang memiliki `messageId` (default TTL 5 menit, maksimum 5.000 entri per instance). Jika kalkulasi sudah dijalankan tetapi pengiriman balasan gagal, webhook retry akan mengirim ulang balasan tersimpan tanpa menjalankan kalkulasi stateful sekali lagi. Cache ini hanya di memori proses; deployment multi-instance perlu dedupe bersama di gateway/Redis/database. Signature webhook wajib diverifikasi di host sebelum payload diteruskan, dan delivery callback sebaiknya memakai mekanisme idempotensi provider bila tersedia.

**Fitur adaptor yang tersedia:**

- **Normalisasi event:** payload platform diubah menjadi bentuk pesan internal (`tenantId`, `userId`, `conversationId`, `messageId`, dan `text`).
- **Isolasi sesi:** identitas sesi di-hash dari platform, tenant, conversation, dan user; Telegram forum topic juga dipisahkan.
- **Perintah sesi:** `/zcalc help`, `/zcalc clear`, `/zcalc lang id|en`, dan `/zcalc angle deg|rad`.
- **Batas operasional:** validasi ID/payload, batas ukuran pesan/balasan, batas ukuran batch WhatsApp, TTL cache dedupe, serta batas jumlah entri cache.
- **Pengiriman opsional:** callback `sendMessage`, `sendText`, atau `sendReply` disediakan oleh host; tanpa callback, bridge tetap dapat mengembalikan hasil terstruktur ke aplikasi.
- **Retry aman untuk state:** ketika delivery gagal setelah kalkulasi berhasil, bridge menyimpan balasan pada cache lokal agar event yang sama dapat mencoba delivery kembali tanpa mengulang kalkulasi.

Adapter bukan server webhook dan tidak melakukan login ke platform. Aplikasi host tetap harus menerima request, memverifikasi signature/token, melakukan autentikasi/otorisasi, menerapkan rate limit lintas instance, dan memanggil `handle()` atau `handleBatch()` dari handler platform.

## LLM Tool Bridge

Z-CALC menyediakan schema function/tool calling native untuk OpenAI, Anthropic, dan Gemini. LLM tidak menghitung sendiri melalui bridge ini; model meminta tool, lalu engine Z-CALC menghitung dan hasilnya dikembalikan ke host. API key dan request provider tetap milik host.

```js
const { createZCalc } = require('z-calc');
const { createLlmToolBridge } = require('z-calc/integrations/llm');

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
const { createCustomLlmAdapter } = require('z-calc/integrations/llm');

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

Envelope request menyediakan schema tool netral dengan satu argumen `input`. `normalizeResponse` wajib mengembalikan array `{ id?, name, args }`; hanya tool Z-CALC yang cocok yang dijalankan. Opsi transport juga dapat dipakai tanpa `send`: host mengirim sendiri request dari `createRequest()` lalu memproses response melalui `executeResponse()`. Detailnya ada di [`docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md`](docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md).

**Batas integrasi:** SDK ini tidak membuka koneksi REST/WebSocket, tidak memanggil runtime lokal secara otomatis, tidak menyimpan API key, dan tidak melakukan siklus percakapan lanjutan secara otomatis. Seluruh transport, autentikasi, kredensial, retry, dan pengiriman hasil tool kembali ke model tetap dikelola host. Argumen kalkulasi dibatasi ke `input`, session ID hanya berasal dari host, dan jumlah eksekusi dibatasi melalui `maxToolCalls` (default 4).

Detail kontrak dan batasan integrasi platform: [`docs/Z-CALC-7.2-PLATFORM-AND-LLM-INTEGRATION.md`](docs/Z-CALC-7.2-PLATFORM-AND-LLM-INTEGRATION.md). Hasil verifikasi integrasi dan catatan QA rilis: [`docs/Z-CALC-7.2-RELEASE-QA.md`](docs/Z-CALC-7.2-RELEASE-QA.md).

## Menjalankan Z-CALC

### Mode interaktif

```bash
node index.js
```

Prompt interaktif menggunakan simbol `π>`. Masukkan soal atau ekspresi, kemudian tekan Enter.

Perintah bantuan dasar:

```text
help
bantuan
contoh
?
```

Keluar menggunakan `Ctrl+C` atau perintah keluar yang tersedia di prompt.

### Mode sekali jalan

```bash
node index.js "6²"
node index.js "12 x 12"
node index.js "x^2-5x+6=0"
node index.js "integral 0 5 x^2 dx"
```

### Mode file soal

```bash
node index.js -f soal.txt
node index.js -f soal.txt -langkah
```

Format file: satu soal per baris. Baris kosong dan baris yang diawali `#` akan diabaikan. Hasil lengkap ditulis ke file `<nama-file>.hasil.txt`.

### Mode stdin

```bash
echo "sin 30" | node index.js
```

### Bantuan CLI

```bash
node index.js --help
```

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

## 22 Modul Solver

| No. | Modul | Cakupan utama |
|---:|---|---|
| 1 | `aritmatika` | Operasi dasar, persen, faktorial, dan ekspresi numerik. |
| 2 | `aljabar` | Persamaan linear dan kuadrat serta sistem persamaan 2–3 variabel. |
| 3 | `bilangan` | Representasi bilangan, faktor, bilangan prima, FPB/KPK, dan operasi terkait. |
| 4 | `elektronika` | Hukum Ohm, daya, rangkaian resistor/kapasitor seri-paralel, pembagi tegangan, RC, reaktansi, dan impedansi dasar. |
| 5 | `fisika` | Gerak, gaya, energi, kalor, gelombang, dan besaran mekanika yang didukung. |
| 6 | `geometri_2d` | Luas dan keliling bangun datar. |
| 7 | `geometri_3d` | Volume dan luas permukaan bangun ruang. |
| 8 | `graphing` | Sampling fungsi dan plot ASCII. |
| 9 | `kalkulus` | Turunan, integral, limit, turunan implisit, dan ODE untuk bentuk yang didukung. |
| 10 | `keuangan` | Diskon, PPN, bunga, dan cicilan anuitas. |
| 11 | `konversi` | Konversi satuan dan besaran yang didukung. |
| 12 | `logaritma` | Logaritma, log natural, dan basis terkait. |
| 13 | `matematika_diskrit` | Kombinasi, permutasi, FPB/KPK, dan topik terkait. |
| 14 | `matriks` | Operasi matriks, determinan, invers, dan bentuk terkait. |
| 15 | `pangkat_akar` | Eksponen, pangkat, dan akar. |
| 16 | `probabilitas` | Peluang, dadu, distribusi binomial/normal, dan perhitungan terkait. |
| 17 | `soal` | Pemrosesan pola soal cerita terstruktur. |
| 18 | `statistik` | Mean, median, modus, varians, simpangan baku, min/max, dan ukuran terkait. |
| 19 | `symbolic` | Penyederhanaan, ekspansi, dan faktorisasi simbolik yang didukung. |
| 20 | `tabel` | Tabel nilai fungsi. |
| 21 | `tanggal` | Hari, selisih tanggal, umur, dan aritmetika tanggal. |
| 22 | `trigonometri` | Fungsi dan persamaan trigonometri. |

Setiap modul memiliki pola input dan batas kemampuan tersendiri. Referensi rinci, contoh, dan batasan tersedia di [`catalog.md`](catalog.md). Bantuan interaktif juga dapat dibuka melalui perintah `help` atau `contoh`.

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

Router English bekerja secara lokal berdasarkan pola yang telah didukung, bukan penerjemah bebas untuk semua kalimat. Input natural language yang belum didukung dapat ditolak. Dataset evaluasi tersedia di `bench/dataset/`.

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
- `reasoning/nlp.js` — ekstraksi variabel, deteksi informasi kurang/ambigu, dan pemilihan topik untuk pola bahasa alami yang didukung pada rilis 7.2.0.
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

Dokumentasi: [`docs/integrity-guardian.md`](docs/integrity-guardian.md).

## Calc Dashboard

Calc Dashboard adalah pusat kendali berbasis CLI untuk Core, Modules, AI Brain, Storage, dan tool AI internal yang terdaftar. Dashboard tidak menjalankan web server atau membuka port jaringan.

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

Rilis 7.2.0 menyediakan dashboard terminal interaktif berbasis ANSI dan API terminal Node.js tanpa dependensi runtime pihak ketiga. TUI merupakan mode tambahan; CLI dashboard dan prompt kalkulator tetap tersedia.

Akun operator dashboard harus disiapkan melalui `setusn` dan `setpw`. Setelah itu, jalankan perintah dari shell, bukan dari prompt REPL yang sedang aktif:

```bash
node index.js calc-dashboard tui
```

TUI menyediakan sembilan halaman: Overview, Scientific Engine, Electronics Lab, AI & Language, Database Manager, Module Manager, System Monitoring, Security, dan Settings. Panel kiri digunakan untuk memilih halaman; panel kanan menampilkan informasi atau kontrol sesuai halaman yang telah dikonfirmasi. Pada terminal dengan lebar di bawah 76 kolom, tata letak berubah menjadi format vertikal ringkas.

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

Ini bukan solver rangkaian multi-cabang, simulator SPICE, model proyektil dengan hambatan udara, atau pemahaman percakapan bebas. Detail cakupan, contoh, dan batas model: [`docs/Z-CALC-7.1-SCIENCE-NLP.md`](docs/Z-CALC-7.1-SCIENCE-NLP.md).

#### Calculation Experience 2.0

Hasil pipeline memperoleh objek tambahan `run.experience` yang memuat delapan tahap: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, dan Explanation. Mode batch `--langkah` memakai struktur tahap yang sama. Field lama seperti `run.final` dan `run.reasoning` serta label output 7.0 tetap dipertahankan. Status formula kandidat dan hasil yang belum diverifikasi tidak dinaikkan secara otomatis menjadi selesai/terverifikasi.

Laporan implementasi: [`docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md`](docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md). Rincian pengalaman kalkulasi dan batas jejak satuan/verifikasi: [`docs/Z-CALC-7.1-CALCULATION-QUALITY.md`](docs/Z-CALC-7.1-CALCULATION-QUALITY.md).

#### Quality gate rilis

Untuk menjalankan seluruh gerbang kualitas rilis, jalankan:

```bash
npm run quality:check
```

Gerbang ini menjalankan dataset correctness 7.2, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, serta `release:check` untuk metadata paket `7.2.0`. Suite lengkap dan package consumer smoke dijalankan sebagai langkah CI tersendiri. `npm run perf:audit` dapat dijalankan secara terpisah untuk mengamati p50/p95 tanpa ambang waktu lintas perangkat. Perintah ini tidak membuat commit, tag, atau push. Kompatibilitas terminal Android/Termux dan desktop tetap harus diuji langsung pada perangkat target.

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

Panduan: [`docs/database-safety-6.2.0.md`](docs/database-safety-6.2.0.md).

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

Untuk memvalidasi seluruh komponen rilis 7.2.0, gunakan gerbang kumulatif berikut:

```bash
npm run quality:check
```

`npm run quality:check` menjalankan regresi release, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, dan pemeriksaan paket `7.2.0`. Jalankan `npm test` untuk seluruh suite otomatis dan `npm run test:package` untuk menginstal tarball NPM lokal lalu menguji CommonJS, ESM, adapter, LLM bridge, serta CLI. CI menjalankan seluruh langkah tersebut secara terpisah. Jalankan `npm run perf:audit` untuk observasi performa terpisah. Angka p50/p95 bergantung pada perangkat dan bukan jaminan performa universal.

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

Jangan memperbarui expected result secara otomatis tanpa memeriksa kebenaran hasilnya. Perubahan dataset perlu ditinjau dan disertai tes regresi. Skor benchmark hanya berlaku untuk pola soal yang diuji; skor tinggi tidak berarti engine memahami seluruh variasi bahasa.

## Struktur Proyek

Pohon berikut menunjukkan struktur repository **Z-CALC 7.2.0**. Direktori aplikasi, public API (`lib/`), adapter platform (`adapters/`), integrasi LLM (`integrations/`), konfigurasi, data bahasa, dataset benchmark, dokumentasi, test, dan tools dicantumkan. Entry point tersedia di `index.js` (CLI interaktif), `cli.js` (binary `z-calc`), dan `index.d.ts` (TypeScript declarations). File `LICENSE` dan `NOTICE` berada di root repository untuk informasi lisensi dan atribusi. Metadata internal `.git/` tidak ditampilkan.

```text
z-calc/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
├── adapters/
│   ├── bridge.js
│   ├── common.js
│   ├── discord.js
│   ├── index.d.ts
│   ├── index.js
│   ├── index.mjs
│   ├── telegram.js
│   ├── web.js
│   └── whatsapp.js
├── ai/
│   ├── brain.js
│   ├── config.js
│   ├── doctor.js
│   ├── logger.js
│   ├── provider.js
│   └── tool-registry.js
├── bench/
│   ├── contoh/
│   │   └── soal_matematika.txt
│   └── dataset/
│       ├── anti_misrouting_7_1.json
│       ├── bug_slasher_7_0.json
│       ├── english_natural_language.json
│       ├── kasus_error.json
│       ├── keuangan_persen.json
│       ├── math_correctness_7_2.json
│       ├── natural_language_regression_2026.json
│       ├── parser_language_7_2.json
│       ├── quality_6_2_0.json
│       ├── regresi.json
│       ├── silang_jalur.json
│       ├── soal_cerita_tambahan.json
│       ├── soal_cerita_variasi.json
│       ├── soal_sekolah_40.json
│       ├── tanggal.json
│       ├── trigonometri.json
│       ├── variasi_kalimat.json
│       ├── zcalc_7_1_stage45.json
│       ├── zcalc_math_dataset.json
│       ├── zcalc_math_dataset_2.json
│       ├── zcalc_math_dataset_3.json
│       ├── zcalc_math_dataset_4.json
│       └── zcalc_math_dataset_5.json
├── config/
│   ├── defaults.js
│   ├── features.js
│   ├── index.js
│   ├── limits.js
│   ├── precision.js
│   ├── runtime.js
│   ├── terminal-theme.js
│   └── theme.js
├── core/
│   ├── engines/
│   │   ├── advanced_numerics.js
│   │   ├── calculus.js
│   │   ├── fraction.js
│   │   ├── graphing.js
│   │   ├── independent_verifier.js
│   │   ├── matrix.js
│   │   ├── numeric.js
│   │   ├── polynomial.js
│   │   ├── probability.js
│   │   ├── statistics.js
│   │   └── symbolic.js
│   ├── animator.js
│   ├── answer_verifier.js
│   ├── ast.js
│   ├── bahasa.js
│   ├── batch.js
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
│   ├── pipeline.js
│   ├── prepare.js
│   ├── problem_solver.js
│   ├── router.js
│   ├── tokenizer.js
│   ├── units.js
│   └── verification_attach.js
├── dashboard/
│   ├── tui/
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
├── docs/
│   ├── ai.md
│   ├── calc-dashboard.md
│   ├── database-safety-6.2.0.md
│   ├── hashing.md
│   ├── initial-implementation.md
│   ├── integrity-guardian.md
│   ├── language-data.md
│   ├── language-routing.md
│   ├── physics-electronics.md
│   ├── push-to-github.md
│   ├── release-6.2.0.md
│   ├── release-7.0.0.md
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
│   └── Z-CALC-7.2.0-RELEASE.md
├── integrations/
│   ├── index.js
│   ├── index.mjs
│   ├── llm.d.ts
│   └── llm.js
├── integrity/
│   ├── guardian.js
│   └── merkle.js
├── language/
│   ├── data/
│   │   ├── domain_schemas.json
│   │   ├── intent_patterns.json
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
├── lib/
│   ├── index.js
│   ├── index.mjs
│   ├── result.js
│   └── session-manager.js
├── modules/
│   ├── lib/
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
├── reasoning/
│   ├── calculation_experience.js
│   ├── explainer.js
│   ├── formula_selector.js
│   ├── intent.js
│   ├── nlp.js
│   ├── problem_solver.js
│   └── semantic_tool_registry.js
├── storage/
│   ├── atomic_writer.js
│   ├── database.js
│   ├── history.js
│   ├── index.js
│   ├── serializer.js
│   ├── session.js
│   ├── settings.js
│   ├── validator.js
│   └── variables.js
├── terminal/
│   ├── easter-egg.js
│   ├── guardian-command.js
│   ├── hash-command.js
│   ├── help-content.js
│   └── help-screen.js
├── test/
│   ├── engines/
│   │   ├── advanced-numerics.test.js
│   │   ├── calculus.test.js
│   │   ├── graphing.test.js
│   │   ├── matrix.test.js
│   │   ├── numeric.test.js
│   │   ├── probability.test.js
│   │   ├── statistics.test.js
│   │   └── symbolic.test.js
│   ├── fixtures/
│   │   ├── calculus.json
│   │   ├── expressions.json
│   │   ├── matrices.json
│   │   └── statistics.json
│   ├── golden/
│   │   └── cases.txt
│   ├── integration/
│   │   ├── anti-misrouting.test.js
│   │   ├── compatibility.test.js
│   │   ├── dashboard.test.js
│   │   ├── guardian.test.js
│   │   ├── help.test.js
│   │   ├── npm-data-migration.test.js
│   │   ├── phase8-final-qa.test.js
│   │   ├── storage.test.js
│   │   └── terminal.test.js
│   ├── modules/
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
│   │   ├── probabilitas.test.js
│   │   ├── quantities.test.js
│   │   ├── soal.test.js
│   │   ├── statistik.test.js
│   │   ├── symbolic.test.js
│   │   ├── tabel.test.js
│   │   ├── tanggal.test.js
│   │   └── trigonometri.test.js
│   ├── quality/
│   │   └── property-based.test.js
│   ├── security/
│   │   ├── input.test.js
│   │   └── limits.test.js
│   ├── stress/
│   │   ├── adversarial-boundaries.test.js
│   │   ├── bigint-discrete.test.js
│   │   └── mathematical-stress.test.js
│   ├── types/
│   │   └── public-api.test.ts
│   ├── unit/
│   │   ├── ai-tools.test.js
│   │   ├── ai.test.js
│   │   ├── ast.test.js
│   │   ├── atomic-writer.test.js
│   │   ├── bahasa.test.js
│   │   ├── bench-judge.test.js
│   │   ├── calculation-experience.test.js
│   │   ├── dashboard-metrics.test.js
│   │   ├── dashboard-tui.test.js
│   │   ├── dataset-sample.test.js
│   │   ├── dataset-schema.test.js
│   │   ├── easter-egg.test.js
│   │   ├── english-lexicon.test.js
│   │   ├── evaluator.test.js
│   │   ├── features.test.js
│   │   ├── format.test.js
│   │   ├── golden.test.js
│   │   ├── hash.test.js
│   │   ├── help-screen.test.js
│   │   ├── independent-verifier-engine.test.js
│   │   ├── language-data.test.js
│   │   ├── language-routing.test.js
│   │   ├── legacy-adapter.test.js
│   │   ├── natural-language-intelligence.test.js
│   │   ├── parser.test.js
│   │   ├── performance-audit.test.js
│   │   ├── phase1-parser-regression.test.js
│   │   ├── phase2-3-upgrade.test.js
│   │   ├── phase6-7-integration.test.js
│   │   ├── phase72-regressions.test.js
│   │   ├── pipeline-regression.test.js
│   │   ├── pipeline.test.js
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
│   ├── verification/
│   │   ├── domain-verification.test.js
│   │   └── independent-engine.test.js
│   ├── run.js
│   ├── smoke.js
│   └── util.js
├── tools/
│   ├── audit.js
│   ├── bench.js
│   ├── check-syntax.js
│   ├── golden.js
│   ├── package-smoke.js
│   ├── performance-audit.js
│   ├── quality-check.js
│   └── release-check.js
├── utils/
│   ├── format.js
│   ├── guard.js
│   ├── hash.js
│   ├── locale.js
│   ├── modulo.js
│   ├── shape.js
│   └── symbolic.js
├── .gitattributes
├── .gitignore
├── .npmignore
├── .nvmrc
├── catalog.md
├── CHANGELOG.md
├── cli.js
├── index.d.ts
├── index.js
├── LICENSE
├── NOTICE
├── package-lock.json
├── package.json
└── README.md
```

## Dokumentasi

### Dokumentasi utama

| Dokumen | Isi |
|---|---|
| [`catalog.md`](catalog.md) | Katalog 22 modul solver, adapter platform Layer 07, contoh integrasi, cakupan, dan batasan. |
| [`docs/Z-CALC-7.2.0-RELEASE.md`](docs/Z-CALC-7.2.0-RELEASE.md) | Ringkasan rilis 7.2.0, perbaikan bug integrasi, hasil validasi, dan batas operasional. |
| [`docs/Z-CALC-7.2-HEADLESS-API.md`](docs/Z-CALC-7.2-HEADLESS-API.md) | Kontrak public API headless, packaging, isolasi sesi, dan konfigurasi per instance. |
| [`docs/Z-CALC-7.2-PLATFORM-AND-LLM-INTEGRATION.md`](docs/Z-CALC-7.2-PLATFORM-AND-LLM-INTEGRATION.md) | Adapter bridge platform dan kontrak tool calling LLM. |
| [`docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md`](docs/Z-CALC-7.2-CUSTOM-LLM-ADAPTER.md) | Custom LLM Adapter SDK: protokol yang didukung, kontrak callback, contoh, dan batas integrasi. |
| [`docs/Z-CALC-7.2-RELEASE-QA.md`](docs/Z-CALC-7.2-RELEASE-QA.md) | Hasil QA akhir, deduplikasi webhook, batas keamanan, dan checklist keputusan rilis. |
| [`docs/Z-CALC-7.1-SCIENCE-NLP.md`](docs/Z-CALC-7.1-SCIENCE-NLP.md) | Cakupan Scientific Engine dan Natural Language Intelligence. |
| [`docs/Z-CALC-7.1-CALCULATION-QUALITY.md`](docs/Z-CALC-7.1-CALCULATION-QUALITY.md) | Calculation Experience 2.0, batas unit trace, regresi, dan quality gate rilis. |
| [`docs/ai.md`](docs/ai.md) | Konfigurasi dan penggunaan AI Brain. |
| [`docs/calc-dashboard.md`](docs/calc-dashboard.md) | Panduan Calc Dashboard. |
| [`docs/hashing.md`](docs/hashing.md) | Hashing dan HMAC. |
| [`docs/integrity-guardian.md`](docs/integrity-guardian.md) | Pemeriksaan integritas source dan Merkle Tree. |
| [`docs/physics-electronics.md`](docs/physics-electronics.md) | Referensi fisika dan elektronika. |
| [`docs/language-data.md`](docs/language-data.md) | Schema JSON NLP, normalisasi token, sinonim, intent, slot, validasi, dan panduan kontributor. |
| [`docs/language-routing.md`](docs/language-routing.md) | Penjelasan router bahasa. |
| [`docs/database-safety-6.2.0.md`](docs/database-safety-6.2.0.md) | Penyimpanan, backup, dan keamanan database. |
| [`docs/stability-audit.md`](docs/stability-audit.md) | Dokumentasi audit stabilitas. |
| [`docs/push-to-github.md`](docs/push-to-github.md) | Panduan penerapan source ZIP dan validasi Termux/GitHub (historis, rilis 7.0.0). |

### Arsip riwayat rilis

| Dokumen | Isi |
|---|---|
| [`docs/Z-CALC-7.2-VERIFIER-AND-MATH-ENGINE.md`](docs/Z-CALC-7.2-VERIFIER-AND-MATH-ENGINE.md) | Catatan implementasi verifier semantik dan engine matematika (checkpoint historis 7.2). |
| [`docs/Z-CALC-7.1.0-STABLE-REPORT.md`](docs/Z-CALC-7.1.0-STABLE-REPORT.md) | Ringkasan perubahan, hasil uji, dan batasan rilis stabil 7.1.0. |
| [`docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md`](docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md) | Arsip checkpoint implementasi sebelum rilis 7.1.0. |
| [`docs/Z-CALC-7.1-PRERELEASE-HANDOFF.md`](docs/Z-CALC-7.1-PRERELEASE-HANDOFF.md) | Arsip handoff pra-rilis 7.1.0. |
| [`docs/release-7.0.0.md`](docs/release-7.0.0.md) | Catatan rilis 7.0.0. |
| [`docs/release-6.2.0.md`](docs/release-6.2.0.md) | Catatan rilis 6.2.0. |
| [`docs/initial-implementation.md`](docs/initial-implementation.md) | Catatan implementasi dan audit awal (6.2.0). |

## Catatan Perubahan

### Catatan rilis 7.2.0 — Headless Embedding & Integration Release

**Status:** rilis stabil source/package `7.2.0`.

**Tanggal:** 19 Desember 2026.

**Metadata paket:** `package.json`, `package-lock.json`, dan CLI disinkronkan ke `7.2.0`; lisensi SPDX paket disinkronkan ke `Apache-2.0` sesuai file `LICENSE`.

Ringkasan perubahan:

- Public API `createZCalc()` untuk penggunaan headless CommonJS/ESM dengan TypeScript declarations dan isolasi sesi.
- **Layer 07 // Connected:** adapter bridge Telegram, Discord, WhatsApp Cloud API, dan web, termasuk normalisasi payload, session scoping, batas pesan, deduplikasi webhook, retry delivery, dan batch processing.
- Perbaikan Telegram channel posts tanpa `from` dan isolasi session per forum topic.
- `handleBatch()` untuk memproses seluruh pesan yang terdapat dalam satu payload webhook WhatsApp, dengan batas batch yang dapat dikonfigurasi.
- LLM function/tool bridge untuk OpenAI, Anthropic, dan Gemini; session identity tetap berasal dari host dan kredensial provider tidak disimpan oleh package.
- Custom LLM Adapter SDK universal untuk model developer/private/local melalui REST, JSON-RPC, WebSocket, atau protokol khusus dengan request/response normalizer dan transport callback milik host.
- Security/reliability regression tests, NPM consumer smoke test, release metadata/license checks, dan updated release workflow.

**Batas integrasi:** token, autentikasi webhook/signature verification, request provider, rate limiting lintas instance, serta penyimpanan idempotency bersama tetap menjadi tanggung jawab aplikasi host. Pengujian ini tidak mengklaim telah terhubung ke akun/platform provider sungguhan.

**Breaking changes:** `handle()` mempertahankan kontrak satu pesan; integrasi webhook WhatsApp yang menerima payload multi-message harus menggunakan `handleBatch()`.

Riwayat rilis sebelumnya tersedia di [`CHANGELOG.md`](CHANGELOG.md).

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
  <strong>Z-CALC · Stable release 7.2.0</strong><br>
  Headless Embedding & Integration Release<br>
  Math • Science • Electronics Solver · Local-First · Bahasa Indonesia / English
</p>

<p align="center"><sub>░▒▓█ &nbsp;<code>LET'S ALL LOVE LAYER 07</code>&nbsp; █▓▒░</sub></p>

<p align="center"><sub>Estetika terinspirasi dari anime <em>Serial Experiments Lain</em>.</sub></p>
