# Z-CALC — Math/Science/Electronics Solver Module Catalog

**Stable release:** `7.3.0` · **Track:** LAYER 7 UPDATE
**Integration tag:** `— layer 07 // connected`

Katalog ini mencatat 22 modul solver yang tersedia di Z-CALC. Jumlah modul tetap 22 pada rilis 7.3.0; rilis ini mengonsolidasikan dan meningkatkan konektivitas host di Layer 07 serta memperbaiki temuan numerik matriks tanpa menambah solver domain baru. Peningkatan Scientific Engine 7.1.0 tetap berlaku pada modul `fisika` dan `elektronika`. Nama modul merujuk pada file implementasi di `modules/`. Contoh input menunjukkan pola yang didukung, bukan jaminan bahwa semua variasi kalimat bebas dapat dipahami.

> **Status versi:** kemampuan solver dan pengalaman terminal dari baseline sebelumnya dipertahankan. Rilis 7.3.0 meningkatkan implementasi Adapters/Integrations, mengubah package subpaths ke `layer7/`, memperkuat validasi batch dan LLM tool calls, serta memperbaiki presisi matriks.

## Cara membaca katalog

- **Input**: contoh teks yang dapat dimasukkan ke prompt `π>` atau `node index.js "..."`.
- **Cakupan**: jenis perhitungan yang ditangani modul.
- **Batas**: asumsi model atau bentuk input yang tidak boleh dilewati.
- **Verifikasi**: `VERIFIED` berarti pemeriksaan referensi yang tersedia cocok. `NOT_APPLICABLE` berarti tidak ada verifier numerik yang tepat; status itu bukan bukti formal.

Solver inti berjalan lokal. AI Brain tidak diperlukan untuk perhitungan yang telah didukung.

## Indeks modul

| No. | Modul | Domain utama |
|---:|---|---|
| 1 | `aritmatika` | Operasi hitung, persen, faktorial |
| 2 | `aljabar` | Persamaan dan sistem linear |
| 3 | `bilangan` | Teori bilangan dan representasi |
| 4 | `elektronika` | Elektronika dasar, pemeriksaan KCL/KVL, impedansi RLC |
| 5 | `fisika` | Mekanika dasar, proyektil ideal, kalor, dan gelombang |
| 6 | `geometri_2d` | Bangun datar |
| 7 | `geometri_3d` | Bangun ruang |
| 8 | `graphing` | Tabel sampel dan plot ASCII |
| 9 | `kalkulus` | Turunan, integral, limit, ODE terpilih |
| 10 | `keuangan` | Diskon, pajak, bunga, cicilan |
| 11 | `konversi` | Konversi satuan |
| 12 | `logaritma` | Logaritma dan eksponen terkait |
| 13 | `matematika_diskrit` | Kombinatorik, FPB, KPK |
| 14 | `matriks` | Operasi matriks |
| 15 | `pangkat_akar` | Pangkat dan akar |
| 16 | `probabilitas` | Peluang dan distribusi |
| 17 | `soal` | Soal cerita terstruktur |
| 18 | `statistik` | Statistik deskriptif dan relasi data |
| 19 | `symbolic` | Aljabar simbolik terpilih |
| 20 | `tabel` | Tabel nilai fungsi |
| 21 | `tanggal` | Operasi kalender |
| 22 | `trigonometri` | Trigonometri |

---

## Layer 07 // Connected — Platform & LLM Integration (7.3.0)

**Layer 07 // Connected** adalah lapisan integrasi host pada Z-CALC 7.3.0. Tujuannya menghubungkan satu calculation engine dengan beberapa kanal/platform. Layer ini bukan modul solver ke-23 dan tidak mengubah indeks 22 modul di atas.

### Peta adaptor platform

| Adapter | Payload yang dinormalisasi | Identitas tenant/conversation | Callback balasan |
|---|---|---|---|
| `telegram` | `message`, `edited_message`, `channel_post`, dan `edited_channel_post`; teks atau caption. Bot message diabaikan. | Tenant bot, chat, user/channel, dan `message_thread_id` untuk forum topic. | `sendMessage(chatId, text, options)` |
| `discord` | Message dengan `content`; pesan bot dan webhook diabaikan. | Guild atau tenant default, channel, dan author. | `sendMessage(channelId, text, options)` |
| `whatsapp` | WhatsApp Cloud API text, button, dan interactive button/list reply. `metadata.phone_number_id` diwajibkan. | Phone number ID, nomor pengirim, dan conversation. | `sendText(userId, text, { phoneNumberId })` |
| `web` | Object pesan standar dengan `tenantId`, `userId`, `conversationId`, `messageId`, dan `text`. | Tenant, user, dan conversation yang disediakan host. | `sendReply(message)` |

Semua adaptor memakai kontrak pesan internal yang sama. Callback pengiriman opsional; bila tidak diberikan, hasil tetap dikembalikan oleh bridge agar host dapat mengirimnya melalui transport miliknya sendiri.

### Kemampuan bersama

- **Session isolation:** session identifier di-hash dari platform, tenant, conversation, dan user. Default `sessionScope: 'user-conversation'` memisahkan state kalkulasi antarpengguna dalam ruang percakapan yang sama. Telegram forum topics memperoleh konteks terpisah.
- **Perintah sesi:** `/zcalc help`, `/zcalc clear`, `/zcalc lang id|en`, dan `/zcalc angle deg|rad`.
- **Input hardening:** validasi identifier, batas ukuran pesan dan balasan, serta pembatasan batch WhatsApp melalui `maxBatchMessages` (default 50).
- **Webhook deduplication:** event dengan `messageId` dideduplikasi menggunakan cache memori per instance (default TTL 5 menit, maksimum 5.000 entri).
- **Delivery retry:** jika kalkulasi selesai tetapi callback pengiriman gagal, pemrosesan ulang event yang sama mencoba mengirim balasan tersimpan tanpa menjalankan kalkulasi stateful sekali lagi.
- **Batch WhatsApp:** `handleBatch('whatsapp', payload)` memproses pesan yang didukung dari satu webhook. `handle()` tetap mempertahankan kontrak hasil tunggal dan menggunakan pesan pertama.

### Contoh pemasangan adaptor

```js
const { createZCalc } = require('z-calc');
const {
  createAdapterBridge,
  createTelegramAdapter,
  createDiscordAdapter,
  createWhatsAppAdapter,
  createWebAdapter,
} = require('z-calc/layer7/adapters');

const calc = createZCalc({ maxSessions: 5000 });

// Implement callback ini dengan SDK/transport milik aplikasi host.
const sendMessage = async (destination, text, options) => { /* kirim lewat SDK platform */ };
const sendText = async (recipient, text, options) => { /* kirim lewat WhatsApp Cloud API */ };
const sendReply = async (reply) => { /* kirim ke transport web milik host */ };

const adapters = [
  createTelegramAdapter({ tenantId: 'bot-production', sendMessage }),
  createDiscordAdapter({ tenantId: 'discord-production', sendMessage }),
  createWhatsAppAdapter({ sendText }),
  createWebAdapter({ sendReply }),
];
const bridge = createAdapterBridge({ calc, adapters });

// Panggil dari handler event yang telah diverifikasi oleh aplikasi host.
await bridge.handle('telegram', telegramUpdate);
await bridge.handle('discord', discordMessage);
await bridge.handleBatch('whatsapp', whatsappWebhook);
await bridge.handle('web', webChatMessage);
```

Fungsi callback `sendMessage`, `sendText`, dan `sendReply` pada contoh adalah fungsi milik aplikasi host. Contoh ini menunjukkan wiring adapter; bukan koneksi langsung ke akun provider.

### LLM Tool Bridge

Subpath `z-calc/layer7/integrations` menyediakan tool schema dan response normalizer untuk OpenAI, Anthropic, dan Gemini. Alurnya:

1. Host meminta schema melalui `tools('openai')`, `tools('anthropic')`, atau `tools('gemini')`.
2. Host mengirim schema tersebut ke provider memakai SDK/API key miliknya.
3. Ketika provider meminta tool `zcalc`, host memanggil `executeResponse(provider, response, { sessionId })`.
4. Hasil kalkulasi dikirim kembali ke provider oleh host untuk melanjutkan giliran model.

Argumen tool dari model hanya memuat `input`; identitas sesi berasal dari host. Bridge membatasi jumlah tool call (default empat). Bridge tidak menyimpan API key, tidak membuat request jaringan, dan tidak menjadikan jawaban model sebagai sumber hasil matematika.

#### Custom LLM Adapter SDK — model developer, private, dan lokal

`createCustomLlmAdapter()` (alias `createUniversalLlmAdapter()`) menyediakan interface netral bagi LLM yang API/protokolnya tidak termasuk tiga provider native di atas. Nilai `protocol` yang diterima:

| Protocol | Penggunaan | Penghubung aktual |
|---|---|---|
| `rest` | Endpoint model melalui HTTP/REST | Callback `send` milik host dan normalizer request/response |
| `json-rpc` | Model server dengan JSON-RPC request/response | Callback `send` milik host dan normalizer JSON-RPC |
| `websocket` | Model streaming/socket gateway | Callback `send`/socket wrapper milik host |
| `local` | Runtime inference dalam proses/mesin lokal | Callback `send` ke runtime lokal milik host |
| `custom` | Protokol privat buatan developer | Callback dan normalizer yang ditentukan developer |

Contoh kontrak minimum:

```js
const { createZCalc } = require('z-calc');
const { createCustomLlmAdapter } = require('z-calc/layer7/integrations');

const calc = createZCalc();
const adapter = createCustomLlmAdapter({
  calc,
  protocol: 'json-rpc',
  normalizeRequest: ({ request, tools }) => ({
    jsonrpc: '2.0', method: 'model.generate',
    params: { ...request, tools },
  }),
  normalizeResponse: (response) => response.result.toolCalls.map((call) => ({
    id: call.id, name: call.functionName, args: call.arguments,
  })),
  send: (payload) => hostRpcClient.call(payload),
});

const result = await adapter.run(
  { messages: [{ role: 'user', content: 'Calculate 125 * 8' }] },
  { sessionId: 'tenant-1:user-2:chat-3' },
);
// Host mengirim result.toolResults kembali ke percakapan model.
```

`normalizeRequest` menerima envelope `{ protocol, request, tools, toolChoice }`; `tools` berisi satu schema netral dengan argumen `input`. `normalizeResponse` wajib mengembalikan array panggilan terstruktur `{ id?, name, args }`. `executeResponse()` hanya mengeksekusi nama tool Z-CALC yang dikonfigurasi, membatasi eksekusi dengan `maxToolCalls` (default 4), dan meneruskan `sessionId` tepercaya host ke instance kalkulator. Data request/response JSON diperiksa agar accessor, prototype tak dikenal, circular reference, dan bentuk data tak valid ditolak.

`send` bersifat opsional. Tanpa `send`, host dapat memanggil `createRequest(request)`, melakukan transport dengan SDK/jaringannya sendiri, lalu memberi response ke `executeResponse(response, { sessionId })`. `run()` adalah helper async yang melakukan ketiga tahap request → send → execute dan mengembalikan raw response, hasil eksekusi, serta `toolResults` yang bisa diformat melalui `formatToolResults`.

**Batas integrasi:** protocol labels tidak berarti package memiliki HTTP client, WebSocket client, atau runtime LLM lokal. Developer harus menyediakan transport, kredensial, autentikasi, request/retry, dan normalizer format model. `run()` tidak otomatis mengirim hasil tool kembali ke model untuk melanjutkan turn berikutnya. Model text-only memerlukan parser/normalizer terstruktur yang dikembangkan host; jangan menjalankan kode atau teks bebas dari model. Detail kontrak dan contoh terbaru: [`docs/Z-CALC-7.3-LAYER-07-GUIDE.md`](docs/Z-CALC-7.3-LAYER-07-GUIDE.md).

### Batas dan tanggung jawab host

Layer 07 bukan server webhook atau bot yang berjalan sendiri. Aplikasi host tetap bertanggung jawab atas credential, autentikasi, verifikasi signature webhook, request/retry jaringan, rate limit lintas instance, persistent idempotency bersama, serta pengiriman pesan ke provider. Cache deduplikasi adaptor hanya hidup di memori satu proses; deployment multi-instance memerlukan penyimpanan/koordinasi bersama pada gateway, Redis, atau database. Jalankan `npm run test:package` untuk menguji subpath adapter dan LLM dari tarball lokal.

Dokumentasi implementasi aktif: [`docs/Z-CALC-7.3-LAYER-07-GUIDE.md`](docs/Z-CALC-7.3-LAYER-07-GUIDE.md), migrasi package: [`docs/Z-CALC-7.3-LAYER-07-MIGRATION.md`](docs/Z-CALC-7.3-LAYER-07-MIGRATION.md), dan checklist rilis: [`docs/Z-CALC-7.3.0-RELEASE.md`](docs/Z-CALC-7.3.0-RELEASE.md).

---

## Understanding and Experience Update — Z-CALC 7.1.0

Bagian ini mencatat kemampuan lintas-modul dan pengalaman pengguna. Fitur-fitur berikut **tidak menambah jumlah modul solver**; semuanya merupakan peningkatan pada modul dan alur yang sudah tersedia.

| Area | Implementasi pada rilis 7.1.0 | Batas utama |
|---|---|---|
| Interactive TUI Dashboard | Sembilan halaman terminal: Overview, Scientific Engine, Electronics Lab, AI & Language, Database Manager, Module Manager, System Monitoring, Security, dan Settings. | Settings menyediakan toggle Metrics tervalidasi melalui layanan konfigurasi; editor bebas untuk semua nilai belum disediakan. Uji langsung Termux/desktop tetap diperlukan. |
| Natural Language Intelligence 2.0 | Pola deterministik Indonesia/English untuk gerak proyektil, energi kinetik, KCL, dan KVL; ekstraksi variabel, pemilihan formula, dan permintaan klarifikasi. | Bukan pemahaman kalimat bebas; hanya pola dan satuan yang didukung. |
| Calculation Experience 2.0 | `run.experience` dengan delapan fase: pengenalan masalah, variabel, formula, satuan, proses, verifikasi, jawaban, dan penjelasan. | Jejak satuan/verifikasi mengikuti data yang benar-benar disediakan modul; status tidak dinaikkan secara otomatis. |
| Release quality gate | Dataset regresi 7.1, test tambahan, `npm run quality:check`, dan `npm run perf:audit`. | Pemeriksaan tetap terikat pada kemampuan yang benar-benar diimplementasikan dan diuji. |

Dokumentasi cakupan: [`docs/Z-CALC-7.1-SCIENCE-NLP.md`](docs/Z-CALC-7.1-SCIENCE-NLP.md), [`docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md`](docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md), dan [`docs/Z-CALC-7.1-CALCULATION-QUALITY.md`](docs/Z-CALC-7.1-CALCULATION-QUALITY.md).

## 1. `aritmatika` — Operasi hitung

**Cakupan:** penjumlahan, pengurangan, perkalian, pembagian, modulo, persen, faktorial, dan ekspresi numerik umum.

**Contoh:**

```text
6²
12 x 12
1/3 + 1/6
100 + 10%
```

**Batas:** pembagian dengan nol, akar real bilangan negatif, dan hasil non-finite ditolak. Mode angka memengaruhi interpretasi pemisah ribuan/desimal.

## 2. `aljabar` — Persamaan dan sistem linear

**Cakupan:** bentuk aljabar dan persamaan linear/kuadrat yang didukung; sistem persamaan linear dua hingga tiga variabel.

**Contoh:**

```text
x^2-5x+6=0
2x+y=5; x-y=1
system x+y+z=6; x-y=2; z=1
```

**Batas:** sistem yang ditangani adalah sistem linear pada batas dimensi modul. Kata pembuka `system` atau `sistem persamaan` adalah instruksi, bukan variabel. Sistem nonlinier umum tidak termasuk solver ini.

## 3. `bilangan` — Teori bilangan

**Cakupan:** representasi basis, bilangan prima, faktor prima, FPB/KPK, Fibonacci, dan operasi bilangan yang didukung.

**Contoh:**

```text
fpb 9007199254740993 3
kpk 12 18
prima 97
```

**Batas:** operasi integer besar memakai batas digit dan komputasi yang dikonfigurasi. Perhitungan di luar batas akan ditolak, bukan dipotong diam-diam.

## 4. `elektronika` — Elektronika dasar

**Cakupan:** Hukum Ohm, daya listrik, resistor dan kapasitor seri/paralel, pembagi tegangan, muatan, energi kapasitor, konstanta waktu RC, reaktansi, dan impedansi RLC ideal. Rilis 7.1.0 menambahkan pemeriksaan total KCL/KVL serta keluaran bentuk kompleks dan fase pada perhitungan seri RLC.

**Contoh dasar:**

```text
elektronika hukum ohm tegangan=12 V hambatan=4 ohm
elektronika daya listrik tegangan=12 V arus=2 A
elektronika pembagi tegangan Vin=12V R1=1kΩ R2=2kΩ
Vin=12 R1=1k R2=2k voltage divider
```

**Contoh tambahan `7.1.0`:**

```text
elektronika KCL arus masuk=2 A arus keluar=2 A
elektronika KVL tegangan sumber=12 V total jatuh tegangan=12 V
```

Untuk RLC seri, input parameter `R`, `L`, `C`, dan `f` yang dikenali menghasilkan `Z = R + j(XL − XC)`, magnitudo `|Z|`, serta sudut fase `φ`.

```text
elektronika impedansi rlc R=10 ohm L=100 mH C=100 uF f=50 Hz
```

Parser menerima parameter bernama maupun simbol `R`, `L`, `C`, dan `f` pada konteks impedansi RLC.

**Asumsi:** komponen dan model rangkaian ideal. Pembagi tegangan menggunakan `Vout = Vin × R2 / (R1 + R2)` dengan `R1` sebagai resistor sisi sumber dan `R2` sebagai resistor sisi ground. KCL membandingkan dua magnitudo total arus yang diberikan; KVL membandingkan tegangan sumber dengan jumlah jatuh tegangan pada satu loop.

**Batas:** pemeriksaan KCL/KVL bukan solver jaringan multi-cabang, nodal, atau mesh. Modul bukan simulator SPICE. Toleransi komponen, suhu, ESR, noise, parasitik, beban output, transien, dan proteksi rangkaian tidak dihitung kecuali model khusus menyatakannya. Fitur tambahan 7.1.0 tetap mengikuti batas model dan satuan yang didokumentasikan.

## 5. `fisika` — Fisika dasar

**Cakupan:** persamaan mekanika, gerak, gaya, energi, usaha, momentum, kalor, gelombang, dan besaran yang memiliki model serta satuan terdaftar. Rilis 7.1.0 menambahkan gerak proyektil ideal.

**Contoh dasar:**

```text
fisika kecepatan jarak=100 m waktu=5 s
Calculate force mass=10 kg acceleration=2 m/s2
```

**Contoh gerak proyektil `7.1.0`:**

```text
fisika gerak proyektil kecepatan awal=20 m/s sudut=30 derajat
A ball is launched with initial speed 20 m/s at an angle of 30 degrees.
```

Model menghitung jangkauan horizontal `R = v₀² sin(2θ) / g`, waktu terbang `T = 2v₀ sin(θ) / g`, dan tinggi maksimum `H = v₀² sin²(θ) / (2g)`. Gravitasi default `9.80665 m/s²` digunakan bila tidak diberikan. Sudut yang diterima adalah 0–90 derajat; pembaca satuan juga mendukung masukan radian pada jalur solver.

**Asumsi dan batas:** model mengabaikan hambatan udara dan menganggap ketinggian peluncuran sama dengan ketinggian pendaratan. Input harus menyebutkan kecepatan awal dan sudut. NLP mengenali pola bilingual terpilih, bukan narasi bebas apa pun. Konsistensi dimensi dan konversi satuan mengikuti daftar satuan yang didukung; model fisika tingkat lanjut tidak otomatis disimpulkan dari konteks.

## 6. `geometri_2d` — Geometri dua dimensi

**Cakupan:** luas dan keliling bangun datar yang terdaftar, termasuk lingkaran, persegi, persegi panjang, segitiga, dan bentuk lain yang tersedia di helper geometri.

**Contoh:**

```text
luas lingkaran jari-jari 7
area of a circle with radius=7
perimeter of a square with side=4
keliling persegi sisi 5
```

**Batas:** input harus menyediakan dimensi yang dibutuhkan. Satuan luas diturunkan dari satuan panjang jika dikenali; jika tidak, keluaran memakai satuan generik.

## 7. `geometri_3d` — Geometri tiga dimensi

**Cakupan:** volume dan luas permukaan bangun ruang yang didukung, seperti kubus, balok, tabung, kerucut, dan bola.

**Contoh:**

```text
volume kubus sisi 4
volume tabung jari-jari 3 tinggi 10
volume of a cylinder with radius=2 height=5
```

**Batas:** bangun majemuk, irisan tidak beraturan, dan model CAD bukan cakupan modul ini.

## 8. `graphing` — Plot fungsi

**Cakupan:** sampling fungsi yang dapat dievaluasi dan pembuatan grafik ASCII pada domain serta resolusi terbatas.

**Contoh:**

```text
f(x)=x^2-4
plot f
tabel f 1 5
```

**Batas:** grafik merupakan sampling diskret, bukan representasi kontinu sempurna. Diskontinuitas, singularitas, osilasi cepat, dan domain kompleks dapat tidak tertangkap oleh resolusi sampling.

## 9. `kalkulus` — Kalkulus

**Cakupan:** turunan simbolik, turunan parsial/implisit pada bentuk tertentu, integral simbolik yang dikenali, integral tentu numerik, limit berbasis sampling, dan ODE linear homogen orde dua berkoefisien konstan.

**Contoh:**

```text
turunan x^3
integral 0 5 x^2 dx
integral tentu sin(x)^2 dari 0 sampai pi
integral tentu 0 sampai 1 exp(-x^2) dx
lim x->inf (1+1/x)^x
turunan implisit x^2+y^2=25
Differentiate implicitly x^2+y^2=25
ODE y''+y=0
```

**Batas penting:**

- Integral tentu membutuhkan dua batas eksplisit. Tidak ada batas yang ditebak.
- Antiturunan simbolik hanya tersedia untuk pola yang didukung. Fallback numerik Simpson memberi aproksimasi, bukan bentuk antiturunan.
- Limit tak hingga dan limit berbasis sampling adalah estimasi numerik pada titik sampel dan toleransi yang ditentukan.
- Turunan implisit ditujukan untuk relasi dua variabel yang didukung; rumus `dy/dx` mensyaratkan `F_y ≠ 0` di titik yang dibahas.
- ODE mencakup kelas persamaan linear homogen orde dua dengan koefisien konstan. Kondisi awal diperlukan untuk menetapkan konstanta solusi khusus.

## 10. `keuangan` — Keuangan harian

**Cakupan:** diskon harga, PPN, bunga sederhana/majemuk, dan perhitungan cicilan anuitas.

**Contoh:**

```text
diskon 25% 200000
Harga baju 200000 diskon 25%, berapa harga akhir?
A shirt costs 200000 and has a 25% discount. What is the final price?
ppn 11% 100000
bunga majemuk 1000000 5% 2 tahun
```

**Batas:** modul ini menghitung berdasarkan rumus yang dinyatakan, bukan rekomendasi investasi/kredit. Metode bunga/cicilan aktual dapat berbeda dari model anuitas yang digunakan. Tarif harus disebutkan secara eksplisit.

## 11. `konversi` — Konversi satuan

**Cakupan:** konversi panjang, massa, waktu, volume, temperatur, dan besaran SI lain yang terdaftar.

**Contoh:**

```text
5 kilometers to meters
convert 32 F to C
convert 1 cup to ml
```

**Catatan cup:** `cup` tanpa qualifier dipetakan ke US customary cup = 236,5882365 ml. Metric cup 250 ml tidak boleh diasumsikan.

**Batas:** hanya konversi dalam keluarga satuan yang memiliki faktor yang diketahui. Konversi dimensi berbeda ditolak.

## 12. `logaritma` — Logaritma dan eksponen

**Cakupan:** `log`, `ln`, serta logaritma dengan basis yang ditentukan untuk domain yang valid.

**Contoh:**

```text
log 100
ln(e)
log basis 2 dari 8
```

**Batas:** argumen logaritma harus positif dalam domain real. Basis harus valid dan bukan 1.

## 13. `matematika_diskrit` — Matematika diskrit

**Cakupan:** FPB/KPK, faktorial terkait, permutasi, kombinasi, dan perhitungan kombinatorik lain yang terdaftar.

**Contoh:**

```text
permutasi 5 2
kombinasi 5 2
permutation 5 2
combination 5 2
```

**Batas:** input kombinatorik harus memenuhi batas integer aman dan batas faktorial/BigInt yang dikonfigurasi.

## 14. `matriks` — Matriks

**Cakupan:** operasi matriks, determinan, invers, transpose, perkalian, dan reduksi bentuk yang didukung.

**Contoh:**

```text
matriks determinan [[1,2],[3,4]]
matriks invers [[1,2],[3,4]]
```

**Batas:** ukuran dibatasi oleh `matrixRows`, `matrixCols`, dan `matrixCells` pada konfigurasi. Matriks singular tidak memiliki invers.

## 15. `pangkat_akar` — Pangkat dan akar

**Cakupan:** pangkat, akar, dan operasi yang berkaitan untuk domain real/format yang didukung.

**Contoh:**

```text
2^10
√8
akar pangkat 3 dari 27
```

**Batas:** akar real bilangan negatif dan overflow numerik ditolak kecuali tersedia representasi khusus yang sesuai.

## 16. `probabilitas` — Probabilitas

**Cakupan:** peluang sederhana, bersyarat/independen, nilai harapan, distribusi yang tersedia, dan peluang kejadian dadu tunggal.

**Contoh:**

```text
probabilitas 3 dari 6
probability of rolling 6 on a 6-sided die
probability of rolling 7 on a 6-sided die
```

**Batas:** hasil bergantung pada model distribusi dan asumsi yang disebutkan. Kasus dadu mengasumsikan dadu fair dengan semua sisi sama peluang.

## 17. `soal` — Soal cerita

**Cakupan:** keluarga soal cerita terstruktur yang dapat dipetakan ke rumus, termasuk model harga/jumlah, perjalanan, dan pola besaran tertentu.

**Contoh:**

```text
Harga 4 buku 34000 rupiah. Berapa harga 8 buku?
A car travels at 60 km/h for 2.5 hours
Find the distance: a car travels 60 km/h for 2.5 hours
```

**Batas:** bukan pemahaman bahasa umum. Soal yang mengandung kondisi hilang, asumsi ganda, atau hubungan yang tidak dapat dipetakan tidak boleh ditebak.

## 18. `statistik` — Statistik deskriptif

**Cakupan:** mean, median, modus, varians, simpangan baku, jumlah, minimum, maksimum, jangkauan, serta kovarians/korelasi/regresi pada bentuk yang didukung.

**Contoh:**

```text
mean 1,2,3,4
median 7,1,9,3,5
maximum 1e308,1e308
correlation 1,2,3 vs 2,4,6
```

**Batas:** input numerik dibatasi panjangnya. Jumlah atau varians yang secara matematis berada di luar rentang representasi `Number` ditolak. Mean dapat memakai akumulasi berskala walaupun penjumlahan mentahnya tidak terwakili sebagai satu `Number` finite.

## 19. `symbolic` — Aljabar simbolik

**Cakupan:** simplifikasi, ekspansi, faktorisasi, dan operasi simbolik pada bentuk yang didukung.

**Contoh:**

```text
factor x^2+2x+1
factor x²+2x+1
expand (x+1)^2
```

**Batas:** bukan Computer Algebra System universal. Verifier mengubah superskrip Unicode menjadi notasi pangkat untuk pemeriksaan bentuk yang dikenali; bentuk simbolik umum mungkin tidak mendapat verifikasi independen.

## 20. `tabel` — Tabel fungsi

**Cakupan:** pembuatan tabel nilai fungsi pengguna pada rentang yang ditentukan.

**Contoh:**

```text
f(x)=x^2+1
tabel f 1 5
```

**Batas:** fungsi dan rentang harus dapat dievaluasi. Jumlah baris dibatasi agar tidak membebani terminal.

## 21. `tanggal` — Operasi kalender

**Cakupan:** hari dalam kalender, selisih tanggal, umur, dan penambahan/pengurangan hari, minggu, bulan, atau tahun pada pola yang dikenali.

**Contoh:**

```text
hari apa 17 agustus 1945
2024-01-31 + 1 bulan
Add 1 month to 2024-01-31
```

**Batas:** rollover bulan dan tahun mengikuti kalender Gregorian yang digunakan runtime. Penambahan bulan mempertahankan hari maksimum yang valid pada bulan tujuan, bukan selalu menggeser jumlah hari tetap.

## 22. `trigonometri` — Trigonometri

**Cakupan:** fungsi sinus, cosinus, tangen, invers yang tersedia, dan bentuk trigonometri yang didukung. Mode sudut dan notasi radian memengaruhi interpretasi.

**Contoh:**

```text
sin 30
sin 45 derajat
sin(pi/6)
```

**Batas:** fungsi tidak terdefinisi atau titik singular mengikuti domain matematis. Operasi kalkulus memakai radian.

---

## Bug Slasher regression suite

Dataset stabil 7.0 tersedia pada `bench/dataset/bug_slasher_7_0.json`. Suite ini mereproduksi masalah di kategori:

- routing English pada profil bahasa Indonesia, termasuk pola geometri natural-language;
- sistem persamaan dengan kata pembuka `system`;
- pembagi tegangan dengan `Vin`, `R1`, dan `R2`;
- cerita perjalanan dan diskon English;
- turunan implisit dan limit natural-language;
- integral polinomial, trigonometri, dan Simpson;
- date arithmetic lintas akhir bulan;
- faktorisasi dengan superskrip Unicode;
- probabilitas dadu, permutasi, dan kombinasi;
- statistik pada rentang angka ekstrem;
- konversi US cup ke ml;
- isolasi state pada audit untuk mencegah kebocoran jawaban antarkasus.

Jalankan suite khusus:

```bash
node tools/bench.js --file bug_slasher_7_0 --show 20
node test/run.js modules
```

Jalankan seluruh gerbang rilis:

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
```

Dataset bukan data training dan benchmark bukan pembuktian bahwa semua soal dunia nyata benar. Tambahkan golden/unit test untuk setiap perbaikan; jangan ubah expected output hanya untuk membuat benchmark hijau.

### Regression set rilis 7.1.0

Rilis 7.1.0 menambahkan `bench/dataset/zcalc_7_1_stage45.json` dengan tujuh kasus terkurasi: narasi proyektil Indonesia/English, konversi satuan pada energi kinetik, KCL/KVL seimbang, serta input proyektil yang harus meminta klarifikasi karena variabel hilang atau ambigu.

Jalankan kasus khusus dan gerbang kumulatif:

```bash
node tools/bench.js --file zcalc_7_1_stage45
npm run quality:check
npm run perf:audit
```

`quality:check` memvalidasi corpus correctness regresi bawaan yang dipertahankan lintas rilis, syntax check, validasi dataset, quick benchmark, observasi performa/memori, dan metadata paket stabil versi 7.3.0. Full test suite, golden/cross-check, audit, dan NPM consumer smoke juga dijalankan pada CI. `perf:audit` hanya mencatat observasi p50/p95 dan penggunaan memori; hasilnya bergantung pada mesin.

## Referensi internal

- `modules/` — source code 22 modul solver.
- `layer7/adapters/` — normalisasi payload dan bridge platform Layer 07 // Connected (Telegram, Discord, WhatsApp Cloud API, dan web).
- `layer7/integrations/llm.js` — native tool/function bridge untuk OpenAI, Anthropic, dan Gemini serta Custom LLM Adapter SDK universal untuk provider REST/JSON-RPC/WebSocket/local/custom.
- Rilis 7.3.0: operasi determinan/invers matriks memakai pivot relatif dari matrix engine; input sel matriks harus numerik finite dan hasil aritmetika non-finite ditolak. Detail regresi: [`docs/Z-CALC-7.3-SOLVER-EVOLUTION.md`](docs/Z-CALC-7.3-SOLVER-EVOLUTION.md).
- `reasoning/nlp.js` — pola NLI bilingual terpilih pada rilis 7.1.0.
- `reasoning/calculation_experience.js` — delapan tahap Calculation Experience 2.0.
- `dashboard/tui/` — dashboard terminal interaktif 7.1.0.
- `core/engines/` — engine kalkulus, statistik, matriks, probabilitas, dan verifier.
- `language/` — router dan leksikon ID/EN.
- `test/modules/bug-slasher.test.js` — tes regresi tambahan 7.0.
- `bench/dataset/bug_slasher_7_0.json` — dataset benchmark stabil Bug Slasher 7.0.
- `bench/dataset/zcalc_7_1_stage45.json` — regresi tambahan rilis 7.1.0.
- `docs/Z-CALC-7.1-SCIENCE-NLP.md` — rincian batas fitur sains dan NLP 7.1.0.
- `docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md` — catatan tahap implementasi dan audit.
- `docs/Z-CALC-7.1-CALCULATION-QUALITY.md` — Calculation Experience dan quality gate.
- `docs/release-7.0.0.md` — ringkasan pengujian rilis stabil.
