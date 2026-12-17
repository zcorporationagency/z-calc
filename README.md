# Z-CALC 7.0 — Bug Slasher Update

<p align="center">
  <img src="https://files.catbox.moe/as5vs6.png" alt="Z-CALC — Math, Science & Electronics Solver" width="100%">
</p>

<p align="center">
  <strong>Z-CALC 7.0 Math/Science/Electronics Solver Module • Local-First • Bilingual • Terminal-Based</strong>
</p>

<p align="center">
  <strong>Release 7.0.0</strong> · Bug Slasher Update · Node.js ≥ 22 · MIT License
</p>

Z-CALC adalah **mesin penyelesai soal matematika, sains, dan elektronika berbasis terminal**. Versi 7.0 berfokus pada stabilisasi parser, ketepatan pemilihan modul, konsistensi hasil, penanganan angka ekstrem, serta perluasan pengujian regresi. Input Bahasa Indonesia dan English yang didukung diproses oleh engine lokal; koneksi internet tidak dibutuhkan untuk solver inti.

Z-CALC menggabungkan parser ekspresi, router bahasa, 22 modul domain, sistem satuan, penjelasan langkah, penyimpanan lokal, serta pemeriksa hasil independen untuk jenis soal yang dapat diverifikasi. **AI Brain bersifat opsional** dan hanya membantu memahami maksud bahasa atau memilih tool terdaftar. AI bukan pengganti engine hitung lokal.

> **Prinsip utama: Local First, AI When Needed.** Hasil numerik berasal dari modul solver lokal. Input yang tidak didukung harus ditolak atau ditandai dengan status yang sesuai, bukan ditebak.

## Daftar Isi

- [Bug Slasher 7.0](#bug-slasher-70)
- [Fitur Utama](#fitur-utama)
- [Cakupan dan Batasan](#cakupan-dan-batasan)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi](#instalasi)
- [Menjalankan Z-CALC](#menjalankan-z-calc)
- [Pengaturan Bahasa dan Format Angka](#pengaturan-bahasa-dan-format-angka)
- [AI Brain Opsional](#ai-brain-opsional)
- [22 Modul Solver](#22-modul-solver)
- [Contoh Penggunaan](#contoh-penggunaan)
- [Pemrosesan Soal](#pemrosesan-soal)
- [Hash dan Integritas Proyek](#hash-dan-integritas-proyek)
- [Integrity Guardian](#integrity-guardian)
- [Calc Dashboard](#calc-dashboard)
- [Penyimpanan dan Backup](#penyimpanan-dan-backup)
- [Katalog Modul](#katalog-modul)
- [Pengujian dan Benchmark](#pengujian-dan-benchmark)
- [Struktur Proyek](#struktur-proyek)
- [Dokumentasi](#dokumentasi)
- [Easter Egg Terminal](#easter-egg-terminal)

## Bug Slasher 7.0

Rilis 7.0 memperluas audit regresi melewati laporan sebelumnya. Perbaikan berikut memiliki tes reproduksi; cakupan setiap item tetap dibatasi oleh bentuk input yang didukung.

### Perbaikan parser, routing, dan bahasa

1. Input English yang jelas kini diarahkan ke router English meskipun bahasa default pengguna adalah Indonesia; pola geometri seperti `area of a circle` juga tidak lagi salah masuk ke parser matematika umum.
2. Kata `system` di awal sistem persamaan tidak lagi dianggap sebagai nama variabel.
3. Variasi `system ...`, `solve system ...`, dan `system of equations ...` diarahkan ke solver sistem persamaan.
4. Pembagi tegangan menerima label `Vin`, `R1`, dan `R2` dengan kapitalisasi campuran.
5. Frasa `Find voltage output ...` tidak lagi salah dipilih sebagai perhitungan Hukum Ohm ketika pola `Vin/R1/R2` menunjukkan pembagi tegangan.
6. Suffix resistor `k` dan satuan kilo-ohm dinormalisasi pada input pembagi tegangan yang didukung.
7. Cerita perjalanan English menerima kalimat dengan atau tanpa kata `at` sebelum kecepatan, termasuk contoh persis `A car travels at 60 km/h for 2.5 hours`.
8. Soal harga dan diskon English mengenali pola `25% off`, harga setelah diskon, serta cerita harga barang.
9. Frasa `Find the derivative of ...` dan `Differentiate implicitly ...` dapat mengenali persamaan implisit tanpa menyisakan kata instruksi di dalam ekspresi turunan.
10. Limit English dengan bentuk `as x approaches infinity` dikonversi ke input limit kanonis.
11. Aritmetika tanggal English menerima urutan tanggal-plus-operasi dan operasi-plus-tanggal, termasuk rollover akhir bulan.
12. Limit natural-language menerima arah positif maupun negatif tak hingga.
13. Kata `permutation`, `combination`, `die`, dan `dice` diarahkan ke modul matematika diskrit/probabilitas yang sesuai.

### Perbaikan kalkulus dan verifikasi

14. Format integral berbatas ringkas `integral 0 5 x^2 dx` diproses sebagai integral tentu.
15. Integral trigonometri kuadrat `sin(x)^2`/`cos(x)^2` didukung untuk bentuk dan batas yang dikenali.
16. Integral numerik memiliki fallback Simpson untuk integran yang dapat dievaluasi tetapi belum memiliki antiturunan simbolik yang didukung.
17. Input integral tentu tanpa batas bawah dan atas ditolak dengan pesan format yang jelas.
18. Limit menuju `+inf`/`-inf`, turunan implisit dua variabel, dan ODE linear homogen orde dua dengan koefisien konstan mendapatkan jalur pemrosesan khusus.
19. Verifier menormalkan superskrip Unicode seperti `x²` sebelum evaluasi referensi simbolik.

### Perbaikan statistik, unit, dan kestabilan numerik

20. Perhitungan mean memakai akumulasi berskala agar data dengan magnitudo besar tidak overflow hanya ketika dijumlahkan langsung.
21. Statistik min, max, median, dan mean tidak lagi dipaksa menghitung total atau varians yang tidak diperlukan.
22. Median dua angka besar memakai bentuk rata-rata yang tidak overflow pada penjumlahan antara.
23. Jalur modus tidak lagi menggunakan spread argument besar untuk mencari frekuensi maksimum.
24. Input statistik menerima notasi ilmiah seperti `1e308`.
25. Konversi `cup` menggunakan definisi **US customary cup** (1 cup = 236,5882365 ml).
26. Peluang munculnya satu sisi dadu tertentu memiliki pemeriksaan referensi independen.
27. Benchmark rilis memiliki dataset khusus `bug_slasher_7_0.json` sehingga kasus baru tetap dijalankan sebagai regression gate.
28. Audit dataset mengisolasi state jawaban dan variabel setiap kasus agar hasil audit tidak dipengaruhi jawaban kasus sebelumnya.

Beberapa bentuk simbolik seperti turunan implisit dan solusi ODE ditandai `NOT_APPLICABLE` oleh verifier numerik karena verifier tersebut tidak membuktikan bentuk simboliknya secara formal. Itu bukan status `VERIFIED`. Perbedaan status dijelaskan pada [Cakupan dan Batasan](#cakupan-dan-batasan).

## Fitur Utama

- **Offline-first:** kalkulasi inti berjalan secara lokal dan tidak membutuhkan API key.
- **Bilingual:** router input Bahasa Indonesia dan English untuk pola yang telah didukung.
- **22 modul domain:** matematika, kalkulus, fisika dasar, elektronika dasar, keuangan, tanggal, dan lainnya.
- **Bentuk eksak:** pecahan, integer besar, serta penyederhanaan akar pada operasi yang didukung.
- **Langkah penyelesaian:** menampilkan rumus, substitusi, dan penjelasan sesuai kemampuan modul.
- **Verifikasi independen:** hasil numerik tertentu diperiksa ulang oleh interpreter referensi terpisah.
- **Satuan SI:** konversi dan pemeriksaan dimensi untuk besaran yang didukung.
- **Fungsi pengguna:** definisi fungsi, evaluasi, turunan, tabel, dan plot untuk bentuk yang didukung.
- **CLI interaktif dan batch:** prompt, argumen terminal, file soal, dan stdin.
- **Penyimpanan lokal:** riwayat, pengaturan, variabel, fungsi, serta state pengguna.
- **Keamanan integritas:** hashing, HMAC, Merkle Tree, dan Ed25519 melalui modul yang tersedia.
- **AI Brain opsional:** bantuan bahasa dan orkestrasi tool internal yang terdaftar.

## Cakupan dan Batasan

| Termasuk | Tidak termasuk dalam cakupan 7.0 |
|---|---|
| Aritmatika, aljabar, kalkulus terpilih, geometri, statistik, matriks | Pemahaman sempurna atas seluruh kalimat bebas |
| Soal cerita terstruktur dalam Bahasa Indonesia dan English | AI sebagai pengganti mesin hitung lokal |
| Fisika dasar dan elektronika dasar dengan rumus serta satuan SI | Simulasi rangkaian kompleks atau SPICE penuh |
| Kalkulus numerik pada ekspresi yang dapat dievaluasi | Integral simbolik universal untuk semua fungsi |
| Persamaan diferensial linear homogen orde dua dengan koefisien konstan | Solver ODE umum untuk sistem nonlinier atau koefisien berubah |
| Konversi satuan, fungsi pengguna, tabel, dan plot | Solver kimia khusus atau simulasi ilmiah multiphysics |
| Tanggal dan perhitungan keuangan harian | Saran finansial atau data harga pasar real-time |
| AI untuk penerjemahan maksud dan orkestrasi tool terdaftar | Marketplace plugin eksternal bebas |

Z-CALC hanya menjamin pola dan model yang telah diimplementasikan serta diuji. Status verifikasi memiliki arti berikut:

- `VERIFIED`: pemeriksaan independen yang tersedia cocok dengan hasil solver dalam toleransi pengujian.
- `FAILED`: pemeriksaan independen menemukan ketidaksesuaian.
- `INCOMPLETE`: verifier tidak dapat menyelesaikan pemeriksaan yang diharapkan; jangan anggap hasil sudah terverifikasi.
- `NOT_APPLICABLE`: tidak ada pemeriksaan numerik independen yang sesuai, misalnya untuk sebagian hasil simbolik. Status ini bukan bukti formal kebenaran.

Integral numerik menghasilkan pendekatan numerik. Limit berbasis sampling juga merupakan estimasi numerik. Turunan implisit dan ODE menghasilkan bentuk simbolik untuk kelas persamaan yang didukung; validasi simbolik formal umum belum dijanjikan.

## Persyaratan Sistem

| Komponen | Persyaratan |
|---|---|
| Runtime | Node.js **22 atau lebih baru** |
| Rekomendasi | Node.js 22.x sesuai `.nvmrc` |
| Platform | Linux, macOS, Windows, dan Termux (Android) |
| Dependensi runtime | Tidak ada dependensi pihak ketiga wajib |
| Koneksi internet | Tidak diperlukan untuk solver lokal; diperlukan untuk AI Brain |
| Terminal | Terminal interaktif disarankan untuk prompt dan dashboard |

Periksa runtime:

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

Jika tidak menggunakan NVM, pasang Node.js versi 22 atau lebih baru melalui installer atau pengelola versi yang sesuai.

### Windows

1. Pasang Node.js 22 atau lebih baru.
2. Buka PowerShell atau Windows Terminal.
3. Clone repository dan jalankan:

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

Z-CALC membutuhkan Node.js >=22. Jika paket `nodejs-lts` di repositori Termux perangkat Anda masih berada di bawah versi tersebut, gunakan runtime Node.js 22+ yang kompatibel sebelum menjalankan program.

### Menjalankan source ZIP

Ekstrak arsip rilis ke direktori kerja, masuk ke folder hasil ekstraksi, kemudian jalankan `node index.js`. ZIP source tidak memuat `.git`, `node_modules`, database pengguna, backup, atau kredensial. Untuk menerapkan arsip ke clone Git yang sudah ada, lihat [`docs/push-to-github.md`](docs/push-to-github.md). Panduan itu memisahkan tahap pemasangan dan validasi dari commit/push; rilis ini tidak membuat commit secara otomatis.

### Dependensi

Tidak ada dependensi runtime pihak ketiga wajib, sehingga `npm install` tidak diperlukan untuk menjalankan solver inti. Perintah `npm` digunakan untuk script pengujian dan audit proyek.

## Menjalankan Z-CALC

### Mode interaktif

```bash
node index.js
```

Prompt interaktif menggunakan simbol `π>`. Ketik soal atau ekspresi, lalu tekan Enter.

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

Satu soal per baris. Baris kosong dan baris berawalan `#` diabaikan. Hasil lengkap ditulis ke file `<nama-file>.hasil.txt`.

### Mode stdin

```bash
echo "sin 30" | node index.js
```

### Bantuan CLI

```bash
node index.js --help
```

## Pengaturan Bahasa dan Format Angka

Router bahasa input dan format angka adalah dua pengaturan yang berbeda.

```text
lang:id       # router Bahasa Indonesia
lang:en       # router English
lang          # tampilkan bahasa aktif
lang:info     # informasi konfigurasi bahasa
lang:reset    # kembali ke Bahasa Indonesia
angka id      # format angka Indonesia
angka en      # format angka internasional
```

Untuk satu sesi tanpa mengganti pilihan tersimpan:

```bash
node index.js --lang=en "Calculate force mass=10 kg acceleration=2 m/s2"
```

Pada format Indonesia, `1.234` dibaca sebagai 1234, `1,234` sebagai desimal, dan `1.234,56` sebagai 1234,56. Dalam argumen fungsi, titik desimal dan koma pemisah argumen tetap digunakan sesuai sintaks fungsi.

Mode sudut default adalah derajat. Input yang memuat `pi` atau `rad` memakai radian. Operasi kalkulus memakai radian.

## AI Brain Opsional

AI Brain adalah lapisan bantuan bahasa alami dan orkestrasi tool. AI Brain tidak menggantikan calculation engine dan tidak menghitung hasil matematika secara mandiri. Tool kalkulasi lokal tetap menjadi sumber hasil numerik.

### Kebutuhan

- Koneksi internet.
- API key provider yang valid dan kuota provider.
- Model yang mendukung tool/function calling.

Tanpa AI Brain, semua fitur lokal yang didukung tetap dapat digunakan.

### Konfigurasi

Di prompt `π>`:

```text
aisetting provider <nama-provider>
aisetting model <nama-model>
aisetting key
ai test
ai on
```

`aisetting key` meminta API key melalui prompt tersembunyi. Jangan menaruh API key di README, source code, screenshot, atau repository publik.

```text
ai status
ai test
ai models
ai logs
ai on
ai off
```

Endpoint AI non-lokal harus menggunakan HTTPS. Log metadata tidak menyimpan prompt, isi soal, API key, atau password secara default.

Dokumentasi: [`docs/ai.md`](docs/ai.md).

## 22 Modul Solver

1. `aritmatika` — operasi dasar, persen, faktorial, dan ekspresi numerik.
2. `aljabar` — persamaan linear dan kuadrat serta sistem persamaan 2–3 variabel.
3. `bilangan` — representasi bilangan, faktor, prima, FPB/KPK, dan operasi terkait.
4. `elektronika` — Hukum Ohm, daya, resistor/kapasitor seri-paralel, pembagi tegangan, RC, reaktansi, dan impedansi dasar.
5. `fisika` — gerak, gaya, energi, kalor, gelombang, dan besaran mekanika yang didukung.
6. `geometri_2d` — luas dan keliling bangun datar.
7. `geometri_3d` — volume dan luas permukaan bangun ruang.
8. `graphing` — sampling fungsi dan plot ASCII.
9. `kalkulus` — turunan, integral, limit, turunan implisit, dan ODE pada bentuk yang didukung.
10. `keuangan` — diskon, PPN, bunga, dan cicilan anuitas.
11. `konversi` — konversi satuan dan besaran yang didukung.
12. `logaritma` — logaritma, log natural, dan basis terkait.
13. `matematika_diskrit` — kombinasi, permutasi, FPB, KPK, dan topik terkait.
14. `matriks` — operasi matriks, determinan, invers, dan bentuk terkait.
15. `pangkat_akar` — eksponen, pangkat, dan akar.
16. `probabilitas` — peluang, dadu, distribusi binomial/normal, dan perhitungan peluang yang didukung.
17. `soal` — pemrosesan pola soal cerita terstruktur.
18. `statistik` — mean, median, modus, varians, simpangan baku, min/max, dan ukuran terkait.
19. `symbolic` — penyederhanaan, ekspansi, dan faktorisasi simbolik yang didukung.
20. `tabel` — tabel nilai fungsi.
21. `tanggal` — hari, selisih tanggal, umur, dan aritmetika tanggal.
22. `trigonometri` — fungsi dan persamaan trigonometri.

Setiap modul memiliki pola input dan batas kemampuan tersendiri. Referensi rinci, contoh, dan batasan disediakan di [`catalog.md`](catalog.md). Bantuan interaktif juga dapat dibuka melalui `help` atau `contoh`.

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
| Integral trigonometrik | `integral tentu sin(x)^2 dari 0 sampai pi` |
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

Contoh English tambahan:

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

Router English bekerja secara lokal berdasarkan pola yang telah didukung, bukan penerjemah bebas untuk semua kalimat. Kalimat natural yang belum didukung dapat ditolak. Dataset evaluasi tersedia di `bench/dataset/`.

### Catatan khusus kalkulus

- Integral tentu harus memiliki dua batas. `integral tentu sin(x)^2` tanpa batas akan meminta batas bawah dan atas; engine tidak mengarang interval.
- Integral numerik Simpson memberikan pendekatan dengan toleransi dan jumlah interval terbatas. Perhatikan catatan hasil jika engine menyebut pendekatan numerik.
- Limit menuju tak hingga dihitung melalui prosedur numerik pada bentuk yang didukung, bukan pembuktian limit simbolik umum.
- Turunan implisit memodelkan persamaan dua variabel yang didukung dan memerlukan kondisi lokal `Fᵧ ≠ 0` untuk rumus `dy/dx`.
- ODE yang didukung pada jalur ini adalah persamaan linear homogen orde dua dengan koefisien konstan. Solusi umum mengandung konstanta integrasi; kondisi awal diperlukan untuk menentukan konstanta tertentu.

### Catatan konversi cup

`cup` merujuk pada **US customary cup**, yaitu 236,5882365 ml. Jangan menafsirkan nilai ini sebagai metric cup (250 ml) atau ukuran cangkir khusus negara lain.

## Pemrosesan Soal

Alur umum pemrosesan input:

```text
Input pengguna
     |
     v
Sanitasi dan pemeriksaan input
     |
     v
Router bahasa (ID / EN + deteksi English eksplisit)
     |
     v
Normalisasi simbol, angka, dan satuan
     |
     v
Pipeline dan deteksi jenis soal
     |
     v
Parser / router modul domain
     |
     v
Engine lokal menghitung
     |
     v
Verifikasi independen (jika didukung)
     |
     v
Penjelasan, langkah, dan hasil
     |
     v
Penyimpanan riwayat lokal (jika aktif)
```

Komponen utama:

- `language/router.js` memilih router bahasa.
- `language/router.id.js` menormalisasi pola input Bahasa Indonesia.
- `language/router.en.js` menormalisasi pola input English.
- `core/prepare.js` membersihkan dan menormalkan input.
- `core/pipeline.js` mengatur alur pemrosesan.
- `core/router.js` memilih modul domain.
- `core/exact.js` menangani pecahan eksak dan penyederhanaan akar.
- `core/engines/independent_verifier.js` memeriksa ulang hasil tertentu dengan interpreter referensi.
- `modules/` berisi implementasi solver per domain.

Verifikasi independen merupakan pemeriksaan silang untuk jenis soal yang terdaftar. Itu bukan bukti formal untuk seluruh ekspresi simbolik maupun seluruh kalkulasi numerik.

## Hash dan Integritas Proyek

Z-CALC menyediakan utilitas hash berbasis modul bawaan `crypto` Node.js.

```text
hash text "teks yang ingin dihitung"
hash text "teks" --alg sha512
hash file "arsip dengan spasi.zip"
hash verify "arsip dengan spasi.zip" sha256:<digest>
hash algorithms
```

SHA-256 adalah algoritma default. Hash bukan enkripsi dan tidak membuktikan identitas pembuat file. Untuk autentikasi pesan, `utils/hash.js` menyediakan HMAC dan verifikasi constant-time.

Referensi: [`docs/hashing.md`](docs/hashing.md).

## Integrity Guardian

Integrity Guardian memeriksa integritas source project. Sistem ini menghitung SHA-256, membangun Merkle root, dan menandatangani manifest menggunakan Ed25519.

Inisialisasi pertama setelah memperoleh source tepercaya:

```bash
node index.js guardian init
```

Pemeriksaan:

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

`guardian baseline` memperbarui baseline. Tinjau semua perubahan terlebih dahulu. Guardian tidak membuktikan source code bebas bug atau malware; lindungi private key dan trusted head secara terpisah.

Dokumentasi: [`docs/integrity-guardian.md`](docs/integrity-guardian.md).

## Calc Dashboard

Calc Dashboard adalah control center CLI untuk Core, Modules, AI Brain, Storage, dan tool AI internal yang terdaftar. Dashboard tidak membuka web server atau port jaringan.

First-Run Setup dapat dibuka kembali melalui:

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

Akun dashboard menggunakan password yang di-hash dengan scrypt dan salt acak; password dimasukkan melalui prompt tersembunyi. Jangan menggunakan format inline yang menaruh password di command history.

Dashboard menampilkan metrik proses dan AI yang tersedia, termasuk request, latency, memori proses, status Guardian, serta status modul/tool. Statistik traffic hanya mencakup panggilan AI API melalui Z-CALC, bukan seluruh trafik jaringan perangkat.

Dokumentasi: [`docs/calc-dashboard.md`](docs/calc-dashboard.md).

## Penyimpanan dan Backup

Database dan state lokal secara default berada di:

```text
~/.zcalc/data/
```

Lokasi dapat diubah menggunakan environment variable `ZCALC_DATA_DIR`. Data pengguna dipisahkan dari direktori instalasi agar source read-only tetap dapat berjalan.

Perintah backup yang tersedia melalui dashboard:

```text
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm --merge
```

Restore memerlukan `--confirm` dan membuat rollback snapshot lokal sebelum penggantian. Backup portable menyamarkan field yang tampak seperti API key, password, atau token. SHA-256 mendeteksi perubahan tetapi bukan tanda tangan digital. Jangan mengunggah backup yang berisi data pribadi ke repository publik.

Panduan: [`docs/database-safety-6.2.0.md`](docs/database-safety-6.2.0.md).

## Katalog Modul

Dokumentasi katalog yang lebih terperinci, termasuk input contoh, cakupan, dan batasan setiap solver, berada di [`catalog.md`](catalog.md). Katalog juga mencatat kelompok regresi Bug Slasher.

## Pengujian dan Benchmark

Dataset benchmark adalah **alat evaluasi dan regresi**, bukan data training. Setiap record digunakan untuk membandingkan keluaran solver dengan jawaban yang diharapkan.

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
```

Evaluasi English atau Bug Slasher secara terpisah:

```bash
npm run bench -- --file english_natural_language
npm run bench -- --file bug_slasher_7_0
npm run bench -- --show 20
```

Golden case baru dapat ditambahkan ke `test/golden/cases.txt`, kemudian diuji melalui:

```bash
node tools/golden.js
```

Jangan memperbarui expected result secara otomatis tanpa memeriksa apakah hasilnya benar. Perubahan dataset harus ditinjau dan disertai tes regresi. Nilai benchmark hanya bermakna untuk pola soal yang diuji; skor tinggi tidak berarti engine memahami semua variasi bahasa.

## Struktur Proyek

```text
z-calc/
├── .github/workflows/       # CI multi-Node dan workflow rilis
├── ai/                      # AI Brain opsional dan registry tool
├── bench/dataset/            # Kumpulan data benchmark/regresi
├── config/                  # Konfigurasi dan batas runtime
├── core/                    # Parser, pipeline, engines, verifier
├── dashboard/               # Calc Dashboard, auth, backup, metrics
├── docs/                    # Dokumentasi teknis dan panduan Termux
├── integrity/               # Integrity Guardian dan Merkle Tree
├── language/                # Router Bahasa Indonesia dan English
├── modules/                 # 22 modul solver per domain
├── reasoning/               # Intent, formula selector, explainer
├── storage/                 # Database, history, settings, variables
├── terminal/                # Command, help, theme, easter egg
├── test/                    # Unit, integration, golden, stress, security
├── tools/                   # Benchmark, audit, syntax dan release checks
├── utils/                   # Format, guards, hash, locale
├── catalog.md               # Katalog Math/Science/Electronics solver
├── CHANGELOG.md             # Riwayat perubahan
├── index.js                 # Entry point CLI (bin: z-calc)
├── package.json             # Metadata dan script npm
└── package-lock.json        # Lockfile proyek
```

## Dokumentasi

- [Katalog 22 modul](catalog.md)
- [Panduan AI Brain](docs/ai.md)
- [Calc Dashboard](docs/calc-dashboard.md)
- [Hashing dan HMAC](docs/hashing.md)
- [Integrity Guardian](docs/integrity-guardian.md)
- [Fisika dan Elektronika](docs/physics-electronics.md)
- [Keamanan Database](docs/database-safety-6.2.0.md)
- [Penerapan source ZIP dan validasi Termux](docs/push-to-github.md)
- [Catatan rilis 7.0.0](docs/release-7.0.0.md)

## Easter Egg Terminal

Pada mode terminal interaktif, masukkan tepat:

```text
gua - dia
```

Perintah tersebut membuka layar terminal rahasia. Tekan `Ctrl+C` untuk menghentikan animasi dan kembali ke prompt. Pada mode non-TTY seperti pipe atau CI, program menggunakan fallback statis.

---

**Z-CALC 7.0 — Bug Slasher Update (package version 7.0.0)**
**Math/Science/Electronics Solver Module** · Local-First · Bahasa Indonesia / English
