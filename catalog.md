# Z-CALC 7.7.0 — Katalog Fitur · "7.7.7.7.7 update"

**Versi:** `7.7.0` (Stable) · **Cakupan:** MATHEMATICS, SCIENCE, ELECTRONICS & WORKFLOW
**Integration tag:** `— layer 07 // connected`

Katalog ini adalah referensi fitur Z-CALC 7.7.0, termasuk peningkatan P0–P8 dan fitur dasar yang dipertahankan dari versi sebelumnya. Isinya mencakup 22 modul solver, core engines, Expression Analyzer, language intelligence bilingual, Layer 07 adapters dan LLM integrations, batch CLI, penyimpanan/integritas, serta batas dan asumsi setiap domain. Nama modul merujuk pada file implementasi di `modules/`. Contoh input menunjukkan pola yang didukung, bukan jaminan bahwa semua variasi kalimat bebas dapat dipahami.

> **Status versi:** `7.7.0` adalah versi source saat ini. Perubahannya dicatat di `CHANGELOG.md`; publikasi (GitHub Release/npm) diperiksa terpisah dari katalog ini.

Dokumentasi struktur: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Referensi internal Expression Analyzer: [`docs/EXPRESSION-ANALYZER.md`](docs/EXPRESSION-ANALYZER.md).

## Baru di 7.7.0 — "7.7.7.7.7 update"

| Fitur | Contoh | API | Batas |
|---|---|---|---|
| Ketidakpastian pengukuran | `ukur x=10±0.1; x*x` | `measure()` | Orde pertama; tiap literal ± independen; pangkat tidak boleh berketidakpastian. |
| Least squares (QR Householder) | `lstsq [[1,1],[1,2],[1,3]] b=[1,2,2]` | `leastSquares()` | Baris ≥ kolom; kolom bergantung linear ditolak. |
| SVD (Jacobi satu sisi) | `svd [[3,0],[4,5]]` | `svd()` | Hasil numerik; mengikuti batas ukuran matriks. |
| Calculation Certificate | `sertifikat 0.1+0.2` | `certificate()` | Meringkas status verifikasi perhitungan asal, bukan bukti formal. |

Sistem linear persegi (`solve`) memakai iterative refinement, dan peringatan matriks sensitif tampil di semua mode output. Benchmark: `npm run bench:matrix`.

### Easter egg `rm -rf ~/memory`

Ketik `rm -rf ~/memory` di prompt Z-CALC untuk memutar sinematik "penghapusan memori" (sekitar 38 detik). `Ctrl+C` untuk keluar; non-TTY memakai fallback statis. Ini hanya simulasi: tidak ada perintah shell yang dijalankan dan tidak ada file yang dibaca atau dihapus. **Jangan ketik di bash atau Termux**, karena di shell perintah itu benar-benar menghapus folder.

## Baru di 7.6.0 — Stable release

### Reliability dan output
- Result box mengikuti lebar terminal dan mempertahankan ANSI styling saat baris terbungkus.
- Output angka sangat panjang diringkas secara default; `--full`/`--full-output` menampilkan nilai utuh. JSON/CSV batch tetap menyimpan angka lengkap.
- Output langkah default lebih ringkas; langkah detail tetap tersedia sesuai permintaan. Status `PARTIAL`/belum terverifikasi tidak diberi indikator sukses.
- API mengembalikan seluruh akar dan menerapkan perbaikan presisi numerik, unit, serta pipe command.
- Verification Engine memakai kebijakan toleransi bersama, residual akar, pemeriksaan rentang, residual sistem persamaan, dan residual baris matriks.

### NLP dan domain lokal
- Schema keuangan, aritmatika, geometri, statistik, tanggal, dan konversi terhubung ke loader, intent routing, dan tahap eksekusi.
- `--debug-nlp` menampilkan trace normalisasi, intent, schema, ekstraksi slot, solver, dan verifier pada `stderr`.
- Solver lokal mencakup transaksi keuangan berurutan, FPB/KPK multi-bilangan, soal cerita, fisika, elektronika, dan penggunaan domain yang sudah ada.
- Database bahasa Indonesia/Inggris diperluas dengan frasa, sinonim, variasi ketik, angka lisan, dan dataset DEV/TEST terpisah.
- Klarifikasi lokal menangani angka ambigu, nilai wajib yang belum ada, satuan tidak valid, dan intent ganda tanpa menebak.
- AI Brain default OFF dan hanya dapat menjadi fallback setelah jalur lokal gagal serta pengguna mengaktifkannya. Pencatatan gagal bersifat opt-in dan lokal.

### Reproducible local solve benchmark

Gunakan `npm run bench:local-solve` untuk menjalankan 25 prompt lokal yang mencakup domain utama dan angka lisan. Hasil pembanding yang diukur dengan corpus sama: snapshot P5 **21/25 (84%)**; snapshot P7 pra-stabilisasi **24/25 (96%)**; source final 7.6.0 **25/25 (100%)** correct+verified. Angka ini hanya berlaku untuk corpus tersebut.

### Final release validation

- `npm test`: **122/122** lulus dalam satu proses; syntax **286/286**; smoke **77/77**; golden **141/141**.
- Full pattern benchmark **1.485/1.485**; cross-route **72/72**; release benchmark **8/8**; NLP DEV/TEST **42/42** dan **84/84**.
- Full verification audit **16.269 input**: 16.148 VERIFIED, 70 EXPECTED-ERROR, 45 CALCULATION_OK, 6 NOT_APPLICABLE; tidak ada status fatal.
- Performance audit **16/16 VERIFIED**; package consumer smoke **233 file**; paket npm tidak menyertakan data runtime pengguna.

## Fitur dasar 7.5.0 — Christmas update

### Tema christmas

Ketik `theme christmas` atau jalankan `node index.js --theme=christmas`.

- Banner putih ke biru es dengan topi sinterklas di huruf Z.
- Panel HASIL dan Calc Dashboard TUI memakai salju di ujung panel dan boneka salju.
- Tersedia versi ASCII (`--ascii`). Boneka salju disembunyikan pada layar di bawah 60 kolom.
- Dirancang untuk latar terminal gelap; di latar putih teks sulit terbaca.

### Easter egg salju

Ketik `salju` di mode interaktif. `Ctrl+C` untuk keluar. Easter egg `gua - dia` tetap ada.

### Jawaban yang jujur

| Input | Hasil 7.5.0 |
|---|---|
| `umur ayah 3 kali umur anak. jumlah umur mereka 48. berapa umur anak?` | 12 tahun |
| `jumlah dua bilangan 20 dan selisihnya 4. berapa bilangan terbesar?` | 12 |
| `jumlah 3 buku 15000. berapa harga 1 buku?` | Rp 5.000 |
| `200+10%+10%` | 242 |
| `integral -1 sampai 1 1/x` | Ditolak karena divergen |

Soal cerita yang tidak dikenali ditolak, bukan ditebak sebagai data statistik.

### Kemampuan matematika baru

| Contoh input | Hasil / cakupan |
|---|---|
| `x^2>4`, `2x+1>7` | Pertidaksamaan polinomial sampai derajat 4 |
| `\|x-2\|=5` | Nilai mutlak linear |
| `x^4-1=0` | Akar real dan kompleks |
| `jabarkan (x+1)^3` | `x^3 + 3x^2 + 3x + 1` |
| `simplify (x^2-1)/(x-1)` | `x + 1`, dengan `x ≠ 1` |
| `sin^2(30)` | 0,25 |
| `log(8,2)` | 3 (basis di argumen kedua) |
| `akar pangkat 3 dari -27` | -3 |
| `eigen [[4,1],[2,3]]` | 5 dan 2 |
| `bunga tunggal 1000000 5% 3 bulan` | Bunga Rp 12.500 (tarif per tahun) |
| `harga 100000 diskon 20% 10%` | Rp 72.000 |
| `1 m^2 ke cm^2` | 10.000 cm² |
| `1010 biner ke desimal` | 10 |
| `biseksi x^3-x-2 dari 1 sampai 2` | Akar hampiran |

Sebagian kemampuan baru (misalnya pertidaksamaan dan `jabarkan`) belum punya verifikasi independen. Akar kompleks derajat 3 ke atas berstatus `PARTIAL`.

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
| 4 | `elektronika` | Hukum Ohm, KCL/KVL, resistor dan 2–10 kapasitor seri/paralel, RC, reaktansi, impedansi RLC |
| 5 | `fisika` | Kinematika, jatuh bebas/proyektil ideal, energi, momentum, kalor, dan gelombang |
| 6 | `geometri_2d` | Bangun datar |
| 7 | `geometri_3d` | Volume, luas permukaan/selimut; prisma segitiga |
| 8 | `graphing` | Tabel sampel dan plot ASCII |
| 9 | `kalkulus` | Turunan, integral, limit, ODE terpilih |
| 10 | `keuangan` | Diskon, pajak, bunga tunggal/majemuk/efektif, cicilan |
| 11 | `konversi` | Konversi panjang, massa, waktu, suhu, energi, daya, tekanan, gaya, frekuensi, data |
| 12 | `logaritma` | Logaritma dan eksponen terkait |
| 13 | `matematika_diskrit` | Kombinatorik, FPB, KPK |
| 14 | `matriks` | Operasi matriks |
| 15 | `pangkat_akar` | Pangkat dan akar |
| 16 | `probabilitas` | Binomial, Poisson, normal PDF/CDF/kuantil, peluang bersyarat |
| 17 | `soal` | Soal cerita terstruktur |
| 18 | `statistik` | Deskriptif/bivariat, kuartil, persentil, IQR, korelasi, regresi |
| 19 | `symbolic` | Aljabar simbolik terpilih |
| 20 | `tabel` | Tabel nilai fungsi |
| 21 | `tanggal` | Operasi kalender |
| 22 | `trigonometri` | Trigonometri |


## Mesin Matematika Lanjutan

| Mesin | Cakupan kemampuan | Batas dan ketentuan |
|---|---|---|
| `matriks` | Matrix operations, determinant/inverse, linear systems, LU, eigenvalues/eigenvectors, complex eigenpairs, residual reporting, SVD, least squares, iterative refinement, and pivot monitoring. | General numerical eigenvector decomposition requires diagonalizability; defective cases may return eigenvalues but reject a complete eigenbasis. Numerical tolerance is scale-aware and results remain approximate. |
| `kalkulus` | Differentiation, selected symbolic antiderivatives, limits, numerical integration, and first-/second-order initial-value solvers. | Symbolic integration is a documented pattern catalogue, not a universal CAS. RK4/RK45 initial-value results are numerical approximations with finite step/tolerance bounds. |
| `trigonometri` | Exact special-angle values, equation solving in supported ranges, and symbolic identity normalization/proofs for Pythagorean, quotient, sum/difference, double-angle, product-to-sum, and parity rules. | Proofs apply only when the expression reduces under the implemented rewrite system; this is not a general theorem prover. Domain restrictions and singular points remain relevant. |
| `graphing` | Polynomial root isolation/counting with Sturm for supported degrees, domain-filtered critical points, monotonicity/concavity intervals, and sampled analysis for general functions. | Polynomial completeness claims are limited to the exact supported polynomial path. General-function extrema, roots, and intersections are numerical candidates and may miss behavior between samples. |
| `matematika_diskrit` | Set operations, logic/truth tables, sequences, directed/undirected weighted graphs, BFS, Dijkstra, Bellman–Ford, topological sorting, and Kruskal minimum spanning forest. | Dijkstra requires nonnegative edge weights; Bellman–Ford detects relevant negative cycles; MST applies only to undirected weighted graphs. |

`VERIFIED` is reserved for checks backed by an independent reference. Numerical root/graph/eigen/ODE results are not re-labelled exact merely because they pass regression tests.


## Matematika Terapan dan Sains

Kemampuan matematika terapan dan sains berjalan di paket lokal yang sama. Tidak diperlukan service eksternal maupun dependency runtime tambahan.

| Modul | Perintah/contoh baru atau diperkuat | Batas penting |
|---|---|---|
| `geometri_2d` | Validasi ketaksamaan segitiga dan satuan panjang campuran | Untuk satu bangun, seluruh panjang eksplisit harus memakai satu satuan yang sama; tidak ada konversi implisit pada parameter geometri. |
| `geometri_3d` | `volume prisma segitiga a=3 b=4 c=5 ta=4 t=10`; luas total dan selimut | Alas segitiga harus memenuhi ketaksamaan segitiga; tinggi segitiga harus konsisten dengan tiga sisi bila semuanya diberikan. |
| `konversi` | Energi, daya, tekanan, gaya, frekuensi, satuan data IEC, serta validasi nol mutlak | Faktor adalah faktor konversi satuan konvensional yang didokumentasikan; angka tetap tunduk pada presisi Number. |
| `tanggal` | Perincian tahun-bulan-hari memakai ulang tahun kalender yang telah selesai | UTC/Gregorian untuk menghindari pergeseran zona waktu; hari kalender dan durasi jam bukan konsep yang sama. |
| `tabel` | Angka scientific notation dan langkah pecahan, dengan batas jumlah baris | Maksimum 200 baris; titik akhir hanya disertakan bila tercapai oleh langkah. |
| `statistik` | `kuartil 1`, `persentil 90`, `iqr` | Menggunakan interpolasi linear posisi `(n−1)p`; bukan definisi kuartil Tukey/median-of-halves. |
| `probabilitas` | `poisson k lambda`, `poisson-cdf k lambda`, `normal-quantile p [mu] [sigma]` | CDF dibatasi iterasi; kuantil normal memakai aproksimasi rasional, bukan bentuk tertutup eksak. |
| `fisika` | `fisika jatuh bebas tinggi=20 m gravitasi=10 m/s2` | Model dari keadaan diam, gravitasi konstan, dan tanpa hambatan udara. |
| `elektronika` | Dua sampai sepuluh kapasitor seri/paralel | Komponen ideal; toleransi, ESR, suhu, dan efek parasitik tidak dimodelkan. |
| `keuangan` | `bunga efektif 12% majemuk per bulan` / `effective annual rate 12% compounded per month` | Menghitung tarif efektif tahunan dari tarif nominal dan frekuensi; biaya, pajak, dan rekomendasi investasi tidak dicakup. |
| `soal` | Regression jalur pemecahan soal terstruktur pada pipeline publik | Hanya pola soal yang dikenali modul yang dihitung; narasi bebas yang ambigu harus diklarifikasi/ditolak. |

`VERIFIED` diberikan hanya ketika verifier independen memiliki rumus referensi yang sesuai. Hasil numerik aproksimatif tidak dipromosikan menjadi hasil eksak.

---

## Pemrosesan Batch melalui CLI

CLI batch menerima input dari file maupun stdin dan memproses soal secara berurutan. Parser mempertahankan format teks biasa serta format bernomor, menyediakan pemulihan per soal, dan menerapkan batas sumber daya sebelum solver dijalankan.

| Pengaturan / opsi | Default | Perilaku |
|---|---:|---|
| `limits.maxFileBytes` | 2 MiB | Hard byte limit for file and stdin input; enforced during stream reads. |
| `limits.maxBatchQuestions` | 10,000 | Maximum parsed questions; the whole batch is rejected before calculation when exceeded. |
| `limits.inputLength` | 4,096 chars | Maximum individual question length; an overlong item is marked as an error and later items continue. |
| `--format txt` | `txt` | Default human-readable output. |
| `--format json` | — | Versioned JSON with summary, metrics, and per-item result/error. |
| `--format csv` | — | Escaped CSV with stable columns for number, input, status, result, error, and steps. |

Kode keluar: `0` seluruh soal berhasil; `1` sedikitnya satu soal gagal; `2` argumen tidak valid, kegagalan baca/tulis, atau batas seluruh batch terlampaui. Laporan file ditulis melalui temporary file dan atomic rename; file input dan output tidak boleh menunjuk lokasi yang sama. See [`docs/BATCH-CLI.md`](docs/BATCH-CLI.md).

---

## Layer 07 // Connected — Integrasi Platform dan LLM (sejak 7.4.0)

**Layer 07 // Connected** adalah lapisan integrasi host pada Z-CALC 7.7.0. Tujuannya menghubungkan satu calculation engine dengan beberapa kanal/platform. Layer ini bukan modul solver ke-23 dan tidak mengubah indeks 22 modul di atas.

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

### Penyimpanan idempotensi opsional milik aplikasi adopter

`createAdapterBridge({ idempotencyStore })` accepts an optional adopter-owned atomic store. The store must implement `claim`, `get`, `set`, and `claimPending`; `createMemoryIdempotencyStore()` is available as a bounded process-local reference. The shared store covers only event deduplication and delivery replay, not calculator session variables or `ans`. Detailed contract: [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md).

### Penghubung Tool LLM

Subpath `z-calc/layer7/integrations` menyediakan tool schema dan response normalizer untuk OpenAI, Anthropic, dan Gemini. Alurnya:

1. Host meminta schema melalui `tools('openai')`, `tools('anthropic')`, atau `tools('gemini')`.
2. Host mengirim schema tersebut ke provider memakai SDK/API key miliknya.
3. Ketika provider meminta tool `zcalc`, host memanggil `executeResponse(provider, response, { sessionId })`.
4. Hasil kalkulasi dikirim kembali ke provider oleh host untuk melanjutkan giliran model.

Argumen tool dari model hanya memuat `input`; identitas sesi berasal dari host. Bridge membatasi jumlah tool call (default empat). Bridge tidak menyimpan API key, tidak membuat request jaringan, dan tidak menjadikan jawaban model sebagai sumber hasil matematika.

#### SDK Adaptor LLM Kustom — model developer, privat, dan lokal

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

**Batas integrasi:** protocol labels tidak berarti package memiliki HTTP client, WebSocket client, atau runtime LLM lokal. Developer harus menyediakan transport, kredensial, autentikasi, request/retry, dan normalizer format model. `run()` tidak otomatis mengirim hasil tool kembali ke model untuk melanjutkan turn berikutnya. Model text-only memerlukan parser/normalizer terstruktur yang dikembangkan host; jangan menjalankan kode atau teks bebas dari model. Detail kontrak dan contoh: [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md).

### Batas dan tanggung jawab host

Layer 07 bukan server webhook atau bot yang berjalan sendiri. Aplikasi host tetap bertanggung jawab atas credential, autentikasi, verifikasi signature webhook, request/retry jaringan, rate limit lintas instance, dan pengiriman pesan ke provider. Default deduplikasi tetap process-local. Untuk idempotency lintas proses, bridge menerima `idempotencyStore` milik adopter dengan operasi atomik `claim`, `get`, `set`, dan `claimPending`; tidak ada Redis/database yang diwajibkan atau dipasang oleh Z-CALC. State kalkulator sendiri (variabel, `ans`, fungsi, dan preferensi sesi) tetap hidup pada instance engine sehingga host perlu session affinity/state strategy saat menjalankan beberapa proses. Jalankan `npm run test:package` untuk menguji subpath adapter dan LLM dari tarball lokal.

Dokumentasi implementasi: [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md), arsitektur: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), dan release checklist: [`docs/history/RELEASE-CANDIDATE-STATUS.md`](docs/history/RELEASE-CANDIDATE-STATUS.md).

---

## Fitur Lintas-Sistem

Bagian ini melengkapi katalog 22 modul. Fitur di bawah bekerja lintas modul atau menyediakan jalur operasional untuk menggunakan solver.

### Inti Numerik, Expression Analyzer, dan Verifier

| Komponen | Kemampuan | Batas dan ketentuan |
|---|---|---|
| Exact arithmetic | Pecahan rasional dan BigInt pada operasi yang memiliki jalur eksak; konversi angka, pembulatan, dan finite validation. | Jalur floating-point tetap tunduk pada presisi Number dan toleransi yang dinyatakan. Tidak semua solver mengembalikan bentuk eksak. |
| Polynomial engine | Ekstraksi polinomial, operasi rasional, akar, dan Sturm sequence untuk isolasi/kelengkapan akar pada derajat yang didukung. | Kelengkapan akar hanya diklaim pada kelas polinomial dan koefisien yang didukung; bukan solver semua persamaan. |
| Expression Analyzer | Membaca AST kanonis dan menyediakan metadata bentuk ekspresi (variabel, fungsi, relasi, matriks, dan fitur AST terkait) untuk reasoning. | Advisory/fail-open: tidak mengevaluasi ekspresi, tidak memilih solver, dan tidak mengubah jawaban kanonis. |
| Independent verifier | Memeriksa ulang hasil yang memiliki referensi terpisah dan memberi status eksplisit. | `CALCULATION_OK` dan `NOT_APPLICABLE` bukan bukti formal. Hanya `VERIFIED` yang menunjukkan referensi independen yang tersedia cocok dalam batas pengujiannya. |
| Numeric safety | Validasi finite, overflow/underflow checks pada jalur terkait, toleransi relatif pada matriks, dan batas input. | Tidak menjanjikan presisi arbitrer untuk semua operasi floating-point. |

### Pemahaman Bahasa Indonesia dan Inggris

- **Intent taxonomy:** 21 kategori intent yang dipetakan ke domain/module topics.
- **Bilingual:** pola Bahasa Indonesia dan English, sinonim, variasi pengetikan, dan normalisasi ejaan untuk istilah yang terdaftar.
- **Typo recovery:** koreksi konservatif mengembalikan kandidat/saran; input asli tidak diam-diam diganti.
- **Ambiguity handling:** konflik intent yang eksplisit dapat meminta klarifikasi; kata parameter umum tidak otomatis dianggap sebagai intent kedua.
- **Context:** `contextIntent` dapat membantu menyelesaikan konteks yang tersedia; tidak menyimpan percakapan bebas tanpa batas.
- **Confidence:** skor heuristik untuk ranking/diagnostik, bukan probabilitas terkalibrasi.
- **Semantic slot handlers:** empat topik memiliki ekstraksi slot khusus: projectile motion, kinetic energy, KCL, dan KVL. Kategori lain memakai router/solver deterministik yang tersedia, bukan universal natural-language handler.

Referensi: [`docs/LANGUAGE-INTELLIGENCE.md`](docs/LANGUAGE-INTELLIGENCE.md), [`docs/language-data.md`](docs/language-data.md), dan [`docs/language-routing.md`](docs/language-routing.md).

### API Publik Headless dan Kontrak Paket

- Root package menyediakan CommonJS dan ESM melalui `createZCalc()`; TypeScript declarations disertakan.
- API berjalan dalam proses aplikasi host dan tidak menyalakan CLI, HTTP server, maupun transport jaringan.
- Session ID memisahkan variabel, fungsi pengguna, `ans`, bahasa, dan mode sudut. Namespace session harus ditentukan oleh host.
- `session.execute()` dan public options divalidasi sebelum digunakan; opsi harus berupa plain safe data record dan accessor/Symbol keys ditolak pada jalur tervalidasi.
- Package exports yang didukung: root API, `./cli`, `./package.json`, `./layer7/adapters`, dan `./layer7/integrations`.

- Instance API juga menyediakan `measure()`, `leastSquares()`, `svd()`, dan `certificate()`.

### Layer 07 // Connected

| Area | Fitur | Tanggung jawab host |
|---|---|---|
| Platform adapters | Telegram, Discord, WhatsApp Cloud API, dan web; normalisasi pesan, identitas tenant/conversation, session isolation, command handling, message bounds. | SDK platform, request HTTP, webhook endpoint, signature verification, credential, otorisasi, rate limit lintas instance. |
| Batch webhook | `handleBatch()` untuk payload WhatsApp yang berisi beberapa pesan; batas jumlah pesan. | Kebijakan queue, retry jaringan, observabilitas, dan delivery provider. |
| Deduplication | Process-local cache dengan TTL/capacity; replay delivery yang gagal tanpa kalkulasi ulang pada event tersimpan. | Adopter dapat menyediakan shared store dengan atomic `claim`, `get`, `set`, dan `claimPending` untuk lintas bridge/worker. |
| LLM native bridge | Tool schema dan response normalization untuk OpenAI, Anthropic, dan Gemini. | API key, provider SDK, request jaringan, percakapan lanjutan model, dan retry. |
| Custom LLM Adapter SDK | Kontrak normalisasi request/response untuk `rest`, `json-rpc`, `websocket`, `local`, dan `custom`. | Transport callback/SDK dan protocol parser yang benar-benar sesuai provider. |

**Penting:** idempotency store menyimpan ledger event/delivery, bukan calculator session state (`ans`, variabel, fungsi, atau preferensi). Exactly-once delivery tidak dapat dijanjikan bila provider menerima pesan tetapi acknowledgement/status storage gagal. Gunakan provider idempotency bila tersedia.

Dokumentasi: [`docs/PLATFORM-INTEGRATION.md`](docs/PLATFORM-INTEGRATION.md).

### Batch CLI

| Pengaturan | Default | Perilaku |
|---|---:|---|
| `limits.maxFileBytes` | 2 MiB | Membatasi file dan stdin; byte dihitung selama stream dibaca. |
| `limits.maxBatchQuestions` | 10.000 | Batas jumlah soal; batch ditolak sebelum solver berjalan jika terlampaui. |
| `limits.inputLength` | 4.096 karakter | Soal yang melewati batas menjadi error per item; item berikutnya tetap diproses. |
| `--format txt` | `txt` | Output manusia yang mempertahankan format default. |
| `--format json` | — | JSON schema version 1 dengan summary, metrics, dan hasil/error per soal. |
| `--format csv` | — | CSV escaped dengan perlindungan formula injection pada text cells. |

Exit code: `0` semua soal berhasil; `1` satu atau lebih soal gagal tetapi batch selesai; `2` argumen/input/output atau whole-batch limit ditolak. Output file ditulis dengan temporary file dan atomic rename; file input/output yang sama ditolak. Proses berjalan berurutan memakai session pipeline yang tersedia.

Dokumentasi: [`docs/BATCH-CLI.md`](docs/BATCH-CLI.md).

### Dashboard, Penyimpanan, dan Integritas

- **Calc Dashboard TUI:** antarmuka terminal interaktif dengan sembilan halaman, navigasi, halaman konfigurasi, metrics, data/backup, serta Integrity Guardian.
- **Local storage:** data pengguna dipisahkan dari source tree; lokasi dapat diatur melalui konfigurasi/environment yang didukung.
- **Backup/restore:** operasi preview, verify, export, restore terkonfirmasi, dan rollback snapshot sesuai implementasi dashboard/storage.
- **Hashing:** hash dan HMAC untuk integritas data/file sesuai helper yang tersedia.
- **Integrity Guardian:** pemeriksaan manifest/integritas dan mekanisme Merkle Tree/Ed25519 pada fitur yang mendukung.

Referensi: [`docs/calc-dashboard.md`](docs/calc-dashboard.md), [`docs/hashing.md`](docs/hashing.md), dan [`docs/integrity-guardian.md`](docs/integrity-guardian.md).

### Profil Validasi Kandidat Rilis

Kandidat lokal 7.4.0 telah diuji pada Node.js 22.16.0. Hasil yang tercatat pada source audit mencakup full test 108/108, syntax 255/255, golden 141/141, corpus kalkulasi 16.128/16.128, full verifier 16.269 input tanpa PARTIAL/FAILED/UNEXPECTED-ERROR/fatal, serta runtime dependency audit 0 vulnerability. Node.js 24/26 dan status repository/tag resmi tetap memerlukan CI dan sinkronisasi repository rilis.

## 1. `aritmatika` — Operasi hitung

**Cakupan:** penjumlahan, pengurangan, perkalian, pembagian, modulo, persen, faktorial, dan ekspresi numerik umum.

**Contoh:**

```text
6²
12 x 12
1/3 + 1/6
100 + 10%
200+10%+10%
```

**Batas:** pembagian dengan nol, akar real bilangan negatif, dan hasil non-finite ditolak. Mode angka memengaruhi interpretasi pemisah ribuan/desimal.

## 2. `aljabar` — Persamaan dan sistem linear

**Cakupan:** bentuk aljabar dan persamaan linear/kuadrat yang didukung; sistem persamaan linear dua hingga tiga variabel.

**Contoh:**

```text
x^2-5x+6=0
2x+y=5; x-y=1
system x+y+z=6; x-y=2; z=1
x^2>4
|x-2|=5
x^4-1=0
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

**Cakupan:** Hukum Ohm, daya listrik, resistor dan kapasitor seri/paralel, pembagi tegangan, muatan, energi kapasitor, konstanta waktu RC, reaktansi, dan impedansi RLC ideal. Modul menyediakan pemeriksaan residual total KCL/KVL serta keluaran bentuk kompleks dan fase pada perhitungan seri RLC.

**Contoh dasar:**

```text
elektronika hukum ohm tegangan=12 V hambatan=4 ohm
elektronika daya listrik tegangan=12 V arus=2 A
elektronika pembagi tegangan Vin=12V R1=1kΩ R2=2kΩ
Vin=12 R1=1k R2=2k voltage divider
```

**Contoh tambahan:**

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

**Batas:** pemeriksaan KCL/KVL bukan solver jaringan multi-cabang, nodal, atau mesh. Modul bukan simulator SPICE. Toleransi komponen, suhu, ESR, noise, parasitik, beban output, transien, dan proteksi rangkaian tidak dihitung kecuali model khusus menyatakannya. Seluruh perhitungan tetap mengikuti batas model dan satuan yang didokumentasikan.

## 5. `fisika` — Fisika dasar

**Cakupan:** persamaan mekanika, gerak, gaya, energi, usaha, momentum, kalor, gelombang, dan besaran yang memiliki model serta satuan terdaftar. Model gerak proyektil ideal tersedia dengan asumsi tanpa hambatan udara.

**Contoh dasar:**

```text
fisika kecepatan jarak=100 m waktu=5 s
Calculate force mass=10 kg acceleration=2 m/s2
```

**Contoh gerak proyektil:**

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

## 8. `graphing` — Plot dan analisis fungsi

**Cakupan:** pembuatan grafik ASCII dan analisis fungsi. Untuk polinomial derajat 0–8, engine mengekstrak koefisien rasional, menghitung jumlah akar real dengan Sturm, mengisolasi akar, serta menganalisis akar, titik kritis, klasifikasi ekstrem, titik belok, interval monoton, kecekungan, dan batas range global polinomial. Hasil akar dibatasi ke domain x yang diminta. Untuk fungsi umum, turunan simbolik yang tersedia dipakai untuk mencari akar turunan dan turunan kedua secara numerik, disertai interval valid, range teramati, dan estimasi titik potong dua fungsi.

**Contoh:**

```text
plot x^2 - 4
analisis fungsi x^2 - 4 domain -5..5
akar fungsi x^2 - 2 domain 0..2
ekstrem fungsi x^2 domain -5..5
titik potong grafik x dan -x domain -2..2
```

**Batas penting:** kelengkapan isolasi akar hanya diklaim untuk polinomial rasional derajat 0–8 dalam domain real yang didukung. Koordinat akar irasional disajikan sebagai midpoint interval isolasi numerik. Klasifikasi titik kritis menggunakan evaluasi turunan pada koordinat pendekatan. Untuk fungsi nonpolinomial, pencarian akar/titik kritis/titik belok dan titik potong tetap bergantung pada sampling, aturan turunan yang tersedia, dan toleransi; akar singgung, singularitas, diskontinuitas, atau osilasi cepat dapat terlewat. Ini bukan analisis simbolik lengkap untuk semua fungsi. Jumlah sampel dibatasi oleh `graphSamples` pada konfigurasi.

## 9. `kalkulus` — Kalkulus

**Cakupan:** turunan simbolik, turunan parsial/implisit pada bentuk tertentu, integral simbolik untuk pola yang dikenali (termasuk tambahan integrasi parsial dan substitusi), integral tentu numerik, limit berbasis sampling, ODE linear homogen orde dua berkoefisien konstan, serta solver IVP numerik RK4 untuk persamaan eksplisit orde satu dan dua.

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
biseksi x^3-x-2 dari 1 sampai 2
ode ivp y'=x+y x0=0 y0=1 x1=1 h=0.05
ode ivp y''=-y x0=0 y0=0 dy0=1 x1=1.57 h=0.01
```

**Batas penting:**

- Integral tentu membutuhkan dua batas eksplisit. Tidak ada batas yang ditebak.
- Integral tentu yang divergen ditolak. Deteksinya numerik, berdasarkan titik nol penyebut.
- Antiturunan simbolik hanya tersedia untuk pola yang didukung. Integrasi parsial/substitusi tambahan tidak membuat engine menjadi CAS universal; fallback numerik Simpson memberi aproksimasi, bukan bentuk antiturunan.
- Limit tak hingga dan limit berbasis sampling adalah estimasi numerik pada titik sampel dan toleransi yang ditentukan.
- Turunan implisit ditujukan untuk relasi dua variabel yang didukung; rumus `dy/dx` mensyaratkan `F_y ≠ 0` di titik yang dibahas.
- ODE simbolik mencakup kelas persamaan linear homogen orde dua dengan koefisien konstan. Perintah `ode ivp` menyelesaikan RHS eksplisit orde satu (`y'=f(x,y)`) atau orde dua (`y''=f(x,y)`) dengan RK4, titik awal, kondisi awal, endpoint, dan langkah yang ditentukan. Hasilnya selalu berlabel aproksimasi numerik; kestabilan/error bergantung pada ukuran langkah dan perilaku RHS. Ini bukan solver ODE simbolik umum.

## 10. `keuangan` — Keuangan harian

**Cakupan:** diskon harga, PPN, bunga sederhana/majemuk, dan perhitungan cicilan anuitas.

**Contoh:**

```text
diskon 25% 200000
Harga baju 200000 diskon 25%, berapa harga akhir?
A shirt costs 200000 and has a 25% discount. What is the final price?
ppn 11% 100000
bunga majemuk 1000000 5% 2 tahun
bunga tunggal 1000000 5% 3 bulan
harga 100000 diskon 20% 10%
```

**Batas:** modul ini menghitung berdasarkan rumus yang dinyatakan, bukan rekomendasi investasi/kredit. Metode bunga/cicilan aktual dapat berbeda dari model anuitas yang digunakan. Tarif harus disebutkan secara eksplisit.

## 11. `konversi` — Konversi satuan

**Cakupan:** konversi panjang, massa, waktu, volume, temperatur, dan besaran SI lain yang terdaftar.

**Contoh:**

```text
5 kilometers to meters
convert 32 F to C
convert 1 cup to ml
1 m^2 ke cm^2
1010 biner ke desimal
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
log(8,2)
```

**Batas:** argumen logaritma harus positif dalam domain real. Basis harus valid dan bukan 1.

## 13. `matematika_diskrit` — Matematika diskrit

**Cakupan:** FPB/KPK, faktorial terkait, permutasi, kombinasi, operasi himpunan, tabel kebenaran proposisional, graf berarah/tak berarah dan berbobot/tanpa bobot, serta barisan aritmetika/geometri. Tersedia pencarian lintasan BFS untuk graf lama, Dijkstra untuk graf berbobot nonnegatif, topological sort untuk graf berarah, dan Kruskal untuk minimum spanning tree/forest graf tak berarah.

**Contoh:**

```text
permutasi 5 2
kombinasi 5 2
gabungan himpunan {1,2,3} dan {2,3,4}
gabungan {1,2} dan {2,3}
beda setangkup himpunan {1,2,3} dan {2,3,4}
tabel kebenaran p AND (q OR r)
derajat simpul A pada graf A-B, A-C, B-C
lintasan dari A ke D pada graf A-B, B-C, C-D
dijkstra dari A ke D pada graf berarah berbobot A->B:2, A->C:10, B->C:1, C->D:2
urutan topologis pada graf berarah A->B, A->C, B->D, C->D
minimum spanning tree pada graf berbobot A-B:4, B-C:2, A-C:9
diskrit barisan aritmetika a=2 d=3 n=5
diskrit barisan geometri a=2 r=3 n=5
```

**Batas penting:** tabel kebenaran dibatasi hingga 8 proposisi. Graf lanjutan dibatasi 1.000 simpul dan 10.000 sisi; Dijkstra menolak bobot negatif, topological sort hanya bermakna untuk DAG, dan MST Kruskal hanya menerima graf tak berarah. Graf legacy tetap memakai BFS tanpa bobot dengan batas 1.000 simpul/sisi. Barisan dipilih melalui awalan eksplisit `diskrit barisan` agar tidak mengambil alih format barisan lama yang ditangani modul `soal`. Parameter integer barisan menggunakan BigInt selama batas konfigurasi terpenuhi; parameter pecahan memakai floating-point Number. Input kombinatorik tetap tunduk pada batas integer aman dan batas faktorial/BigInt yang dikonfigurasi.

## 14. `matriks` — Matriks

**Cakupan:** operasi matriks, determinan, invers, transpose, perkalian, rank, eliminasi Gauss, RREF, penyelesaian sistem linear, dekomposisi LU dengan pivoting, serta eigenvalues/eigenvectors. Matriks simetris real memakai metode Jacobi; matriks non-simetris (atau perintah `general`) memakai eigen-decomposition numerik untuk matriks real persegi umum, termasuk pasangan eigen kompleks dan residual.

**Contoh:**

```text
matriks determinan [[1,2],[3,4]]
matriks invers [[1,2],[3,4]]
matriks rank [[1,2],[2,4]]
matriks eigenvalues [[2,1],[1,2]]
eigen [[4,1],[2,3]]
matriks eigenvectors [[2,1],[1,2]]
matriks eigenvalues general [[0,-1],[1,0]]
matriks eigenvectors general [[0,-1],[1,0]]
matriks eigendecomposition general [[1,2],[0,3]]
matriks lu decomposition [[0,1],[1,1]]
```

**Batas penting:** ukuran operasi umum dibatasi oleh `matrixRows`, `matrixCols`, dan `matrixCells`; eigen-decomposition general dibatasi hingga 12×12. Jalur umum memakai polynomial characteristic + Durand–Kerner/complex nullspace dan bersifat numerik selain kasus struktur khusus; residual dilaporkan. Matriks defective/tidak dapat didiagonalisasi ditolak karena tidak memiliki basis eigenvector lengkap. Eigenvalue berulang dan akar polinomial yang berdekatan dapat menantang konvergensi; hasil tetap perlu dinilai dari residual. Matriks singular tidak memiliki invers.

**Tambahan:** `svd`, `lstsq`, iterative refinement pada `solve`, laporan pivot pada langkah, dan peringatan condition number.

```text
svd [[3,0],[4,5]]
lstsq [[1,1],[1,2],[1,3]] b=[1,2,2]
```

## 15. `pangkat_akar` — Pangkat dan akar

**Cakupan:** pangkat, akar, dan operasi yang berkaitan untuk domain real/format yang didukung.

**Contoh:**

```text
2^10
√8
akar pangkat 3 dari 27
akar pangkat 3 dari -27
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
umur ayah 3 kali umur anak. jumlah umur mereka 48. berapa umur anak?
jumlah dua bilangan 20 dan selisihnya 4. berapa bilangan terbesar?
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
jabarkan (x+1)^3
simplify (x^2-1)/(x-1)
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

**Cakupan:** fungsi trigonometri dan invers yang tersedia, representasi eksak sudut istimewa melalui `eksak trig` / `exact trig`, penyelesaian analitik persamaan sederhana `sin x = c`, `cos x = c`, dan `tan x = c`, serta pembuktian identitas melalui normalisasi simbolik. Transformasi yang dikenali mencakup identitas Pythagoras, quotient (`tan/cot/sec/csc` ke `sin/cos`), jumlah/selisih sudut untuk sin/cos, sudut ganda, dan paritas sin/cos. Mode sudut dan notasi radian memengaruhi interpretasi fungsi numerik.

**Contoh:**

```text
sin 30
sin 45 derajat
sin(pi/6)
eksak trig sin 210
identitas sin^2(x) + cos^2(x)
sederhanakan identitas 1+tan^2x=sec^2x
buktikan identitas sin(x+y)=sin(x)*cos(y)+cos(x)*sin(y)
buktikan identitas cos(2*x)=cos(x)^2-sin(x)^2
sin x = 0.5
cos(x) = 0.5
tan x = 1
```

**Batas penting:** persamaan hanya diselesaikan pada satu periode `x ∈ [0°, 360°)`; solusi umum diperoleh dengan menambahkan periodenya. Pembuktian identitas bukan theorem prover universal: identitas dinyatakan terbukti hanya bila perbedaan ruas kiri/kanan dapat dinormalisasi menjadi nol melalui transformasi yang diimplementasikan. `NOT PROVEN` berarti sistem belum dapat membuktikan, bukan otomatis membuktikan identitas salah. Transformasi quotient berlaku dengan pengecualian domain saat penyebut trigonometri nol; kesetaraan dibaca pada domain bersama yang valid. Operasi kalkulus memakai radian.

---

## Cakupan Regresi dan Jaminan Mutu

Regression corpus lintas domain tersedia pada `bench/dataset/bug_slasher_7_0.json`. Suite ini mereproduksi masalah di kategori:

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

### Regresi Sains dan Bahasa Alami

Korpus `bench/dataset/zcalc_7_1_stage45.json` memuat tujuh kasus terkurasi: narasi proyektil Indonesia/English, konversi satuan pada energi kinetik, KCL/KVL seimbang, serta input proyektil yang harus meminta klarifikasi karena variabel hilang atau ambigu.

Jalankan kasus khusus dan gerbang kumulatif:

```bash
node tools/bench.js --file zcalc_7_1_stage45
npm run quality:check
npm run perf:audit
```

`quality:check` memvalidasi corpus correctness regresi bawaan yang dipertahankan lintas rilis, syntax check, validasi dataset, quick benchmark, observasi performa/memori, dan metadata stable paket versi 7.7.0. Full test suite, golden/cross-check, audit, dan NPM consumer smoke juga dijalankan pada CI. `perf:audit` hanya mencatat observasi p50/p95 dan penggunaan memori; hasilnya bergantung pada mesin.

## Audit Keamanan dan Perbaikan 7.4.0

Audit adversarial 7.4.0 memperbaiki enam kelas masalah yang direproduksi dan dikunci dengan regression tests:

1. **Scientific notation pada konversi satuan:** exponent seperti `1e-320` tidak lagi dipecah menjadi token `e` dan pengurangan; overflow dan underflow non-zero ditangani eksplisit.
2. **Case-sensitive SI prefixes:** simbol mega dan milli seperti `MN/mN`, `MW/mW`, `MPa/mPa`, `MJ/mJ`, `MHz/mHz`, dan `Mm/mm` dibedakan secara tepat.
3. **Leap-day age verification:** verifier memakai anniversary 29 Februari yang di-clamp sesuai kebijakan kalender solver.
4. **Session API option validation:** `session.execute()` memvalidasi plain safe data sebelum object spread.
5. **Symbol-key accessor hardening:** Symbol own keys dan getter berbahaya ditolak sebelum dieksekusi.
6. **Scientific notation pada geometri:** parameter berlabel dan positional arguments menerima exponent tanpa merusak format angka lokal Indonesia/English.

Hasil audit tercatat pada [`docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md`](docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md). Regression test harus dipertahankan; expected output tidak boleh diubah hanya untuk membuat benchmark lulus.

## Peta Source Code dan Referensi Teknis

- `modules/` — 22 domain solvers; keluarga soal cerita ada di `modules/soal-families/`.
- `core/engines/` — numeric, polynomial, symbolic, calculus, matrix, graphing, probability, statistics, dan verifier engines.
- `core/pipeline.js` / `core/router.js` — normalisasi, dispatch, eksekusi, dan hasil pipeline.
- `utils/expression_analyzer.js` — AST Expression Analyzer internal (advisory/fail-open).
- `language/` dan `reasoning/` — language router, intent, NLP, explanation, dan calculation experience.
- `layer7/adapters/` — adapter bridge platform Telegram, Discord, WhatsApp, dan web.
- `layer7/integrations/` — provider tool bridge dan Custom LLM Adapter SDK.
- `storage/` — session, history, variables, settings, dan atomic storage primitives.
- `dashboard/` / `terminal/` — interactive CLI/TUI.
- `integrity/` dan `utils/hash.js` — Integrity Guardian, hashing, dan HMAC.
- `bench/` — benchmark corpus kalkulasi dan NLP.
- `test/` — unit, module, engine, integration, quality, security, stress, dan verification tests.
- `tools/` — benchmark runner, full audit, syntax checker, package smoke, quality gate, performance audit, dan release checker.
- `config/christmas.js` dan `terminal/easter-egg-salju.js` — tema christmas dan easter egg salju.
- `terminal/easter-egg-memory.js` — easter egg `rm -rf ~/memory`.
- `docs/ARCHITECTURE.md` — arsitektur source dan package.
- `docs/PLATFORM-INTEGRATION.md` — kontrak integrasi embedded.
- `docs/BATCH-CLI.md` — kontrak batch CLI.
- `docs/LANGUAGE-INTELLIGENCE.md` — katalog intent dan batas NLP.
- `docs/history/Z-CALC-7.4.0-FULL-SYSTEM-AUDIT.md` — hasil audit dan regression bugfix.
