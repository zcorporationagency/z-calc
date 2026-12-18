<p align="center">
  <img src="https://files.catbox.moe/as5vs6.png" alt="Z-CALC — Math, Science & Electronics Solver" width="100%">
</p>

<h1 align="center">Z-CALC</h1>

<p align="center">
  <strong>Math • Science • Electronics Solver</strong><br>
  Engine kalkulasi terminal <em>Local-First</em> untuk Bahasa Indonesia & English.<br>
  <sub>CLI lintas perangkat · 22 modul solver · AI Brain opsional</sub>
</p>

<p align="center">
  <a href="https://nodejs.org/">
    <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 22+">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-Apache--2.0-2563EB?style=for-the-badge" alt="Apache License 2.0">
  </a>
  <img src="https://img.shields.io/badge/Release-7.1.0-0F766E?style=for-the-badge" alt="Stable release 7.1.0">
  <img src="https://img.shields.io/badge/Developer%3A-ZEPARDON%20DECODE-111827?style=for-the-badge" alt="Developer: ZEPARDON DECODE">
  <img src="https://img.shields.io/badge/Math%20Solver%20Engine-CORE-7C3AED?style=for-the-badge" alt="Math Solver Engine">
  <img src="https://img.shields.io/badge/Multi%20Device-SUPPORTED-0284C7?style=for-the-badge" alt="Multi Device Support">
  <img src="https://img.shields.io/badge/Mode-LOCAL--FIRST-16A34A?style=for-the-badge" alt="Local First">
</p>

<p align="center">
  <a href="#fitur-utama">Fitur</a> ·
  <a href="#instalasi">Instalasi</a> ·
  <a href="#contoh-penggunaan">Contoh</a> ·
  <a href="#struktur-proyek">Struktur Proyek</a> ·
  <a href="#dukungan">Dukungan</a>
</p>

---

## Tentang Z-CALC

**Z-CALC** adalah mesin penyelesai soal matematika, sains, dan elektronika yang dijalankan melalui terminal. Aplikasi ini memproses pola input Bahasa Indonesia dan English yang telah didukung, lalu meneruskannya ke modul solver lokal yang sesuai.

Di dalamnya terdapat parser ekspresi, router bahasa, 22 modul domain, sistem satuan, penjelasan langkah, penyimpanan lokal, serta pemeriksa hasil independen untuk jenis soal tertentu. **AI Brain bersifat opsional** dan digunakan sebagai lapisan bantuan bahasa serta orkestrasi tool internal—bukan sebagai pengganti mesin kalkulasi.

Repository ini menyediakan **Z-CALC 7.1.0 — Understanding and Experience Update** sebagai rilis stabil. Rilis ini menyertakan Interactive TUI, perluasan Scientific Engine, Natural Language Intelligence 2.0, dan Calculation Experience 2.0. Metadata paket, lockfile, dan banner CLI disinkronkan pada `7.1.0`.

> **Local First, AI When Needed.** Hasil kalkulasi inti berasal dari engine lokal. Input yang belum didukung seharusnya ditolak atau diberi status yang sesuai, bukan dijawab dengan tebakan.

## Daftar Isi

- [Tentang Z-CALC](#tentang-z-calc)
- [Fitur Utama](#fitur-utama)
- [Cakupan dan Batasan](#cakupan-dan-batasan)
- [Persyaratan Sistem](#persyaratan-sistem)
- [Instalasi](#instalasi)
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

## Fitur Utama

| Fitur | Keterangan |
|---|---|
| **Local-first** | Kalkulasi inti berjalan secara lokal dan tidak membutuhkan API key. |
| **Bilingual** | Router Bahasa Indonesia dan English untuk pola input yang telah didukung. Natural Language Intelligence deterministik memahami variasi Indonesia dan English untuk empat topik sains/elektronika terpilih. |
| **22 modul solver** | Mencakup matematika, kalkulus, fisika dasar, elektronika, keuangan, tanggal, dan domain terkait. Jumlah modul tetap 22; peningkatan 7.1 memperluas beberapa modul yang sudah ada. |
| **Scientific Engine 7.1.0** | Menambahkan model gerak proyektil ideal, pemeriksaan residual KCL/KVL, serta keluaran impedansi kompleks dan sudut fase seri RLC. |
| **Interactive TUI 7.1.0** | Dashboard terminal dua panel dan sembilan halaman, navigasi berbasis konfirmasi, kontrol keyboard, autentikasi operator, serta toggle tervalidasi untuk AI Brain, AI tools, modul, dan Metrics. |
| **Calculation Experience 2.0** | Menyediakan `run.experience` dengan delapan tahap penyelesaian tanpa menghapus kontrak hasil 7.0 yang sudah ada. |
| **Release quality gate** | `npm run quality:check` menjalankan regresi 7.1, seluruh tes, pemeriksaan sintaks, validasi dataset, benchmark, observasi performa, dan pemeriksaan paket patch. |
| **Hasil eksak** | Mendukung pecahan, integer besar, dan penyederhanaan akar pada operasi tertentu. |
| **Langkah penyelesaian** | Menampilkan rumus, substitusi, dan uraian sesuai kemampuan modul. |
| **Verifikasi independen** | Sebagian hasil numerik diperiksa ulang melalui interpreter referensi terpisah. |
| **Sistem satuan** | Konversi dan pemeriksaan dimensi untuk besaran yang didukung. |
| **Fungsi pengguna** | Definisi fungsi, evaluasi, turunan, tabel nilai, dan plot untuk bentuk tertentu. |
| **CLI fleksibel** | Mendukung prompt interaktif, argumen terminal, file soal, dan stdin. |
| **Penyimpanan lokal** | Menyimpan riwayat, pengaturan, variabel, fungsi, dan state pengguna. |
| **Integritas proyek** | Menyediakan hashing, HMAC, Merkle Tree, dan Ed25519 melalui modul terkait. |
| **AI Brain opsional** | Membantu memahami maksud input dan mengorkestrasi tool internal yang terdaftar. |

## Cakupan dan Batasan

| Didukung | Di luar cakupan |
|---|---|
| Aritmatika, aljabar, kalkulus terpilih, geometri, statistik, dan matriks | Pemahaman sempurna atas seluruh kalimat bebas |
| Soal cerita terstruktur dalam Bahasa Indonesia dan English | AI sebagai pengganti mesin hitung lokal |
| Fisika dasar; termasuk pada rilis 7.1.0 gerak proyektil ideal | Simulasi rangkaian kompleks atau SPICE penuh |
| Elektronika dasar; termasuk pada rilis 7.1.0 pemeriksaan total KCL/KVL dan fase seri RLC | Solver jaringan multi-cabang/nodal/mesh umum |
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

Ekstrak arsip ke direktori kerja, masuk ke folder hasil ekstraksi, lalu jalankan `node index.js`. Arsip source tidak memuat `node_modules`, database pengguna, backup, atau kredensial. Untuk menerapkan arsip ke clone Git yang sudah ada, ikuti [`docs/push-to-github.md`](docs/push-to-github.md). Panduan tersebut memisahkan tahap pemasangan dan validasi dari proses commit/push.

### Dependensi

Tidak ada dependensi runtime pihak ketiga yang wajib dipasang untuk menjalankan solver inti. Karena itu, `npm install` tidak diperlukan untuk penggunaan dasar. Perintah `npm` digunakan untuk menjalankan script pengujian dan audit proyek.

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
NLI domain terpilih (rilis 7.1.0)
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
Calculation Experience 2.0 (rilis 7.1.0)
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
- `reasoning/nlp.js` — ekstraksi variabel, deteksi informasi kurang/ambigu, dan pemilihan topik untuk pola bahasa alami yang didukung pada rilis 7.1.0.
- `reasoning/calculation_experience.js` — menyusun delapan tahap pengalaman kalkulasi pada hasil pipeline 7.1.0.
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

#### Interactive TUI Dashboard (7.1.0)

Rilis 7.1.0 menyediakan dashboard terminal interaktif berbasis ANSI dan API terminal Node.js tanpa dependensi runtime pihak ketiga. TUI merupakan mode tambahan; CLI dashboard dan prompt kalkulator tetap tersedia.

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

#### Scientific Engine dan Natural Language Intelligence (7.1.0)

Peningkatan pada modul yang sudah ada mencakup:

- **Fisika:** gerak proyektil ideal untuk jangkauan horizontal, waktu terbang, dan tinggi maksimum. Model mengasumsikan tanpa hambatan udara dan ketinggian awal/akhir sama; gravitasi default `9.80665 m/s²` bila tidak diberikan.
- **Elektronika:** pemeriksaan residual KCL untuk total arus masuk/keluar dan KVL untuk tegangan sumber/total jatuh tegangan. Seri RLC melaporkan impedansi kompleks, magnitudo, serta sudut fase.
- **Natural Language Intelligence 2.0:** pola deterministik Bahasa Indonesia dan English untuk gerak proyektil, energi kinetik, KCL, dan KVL. Variabel yang kurang, nilai yang bertentangan, serta satuan yang tidak didukung pada jalur terkait diminta untuk diperjelas/ditolak, bukan ditebak.

Ini bukan solver rangkaian multi-cabang, simulator SPICE, model proyektil dengan hambatan udara, atau pemahaman percakapan bebas. Detail cakupan, contoh, dan batas model: [`docs/Z-CALC-7.1-SCIENCE-NLP.md`](docs/Z-CALC-7.1-SCIENCE-NLP.md).

#### Calculation Experience 2.0 (7.1.0)

Hasil pipeline memperoleh objek tambahan `run.experience` yang memuat delapan tahap: Problem Recognition, Variable Detection, Formula Selection, Unit Normalization, Calculation Process, Result Verification, Final Answer, dan Explanation. Mode batch `--langkah` memakai struktur tahap yang sama. Field lama seperti `run.final` dan `run.reasoning` serta label output 7.0 tetap dipertahankan. Status formula kandidat dan hasil yang belum diverifikasi tidak dinaikkan secara otomatis menjadi selesai/terverifikasi.

Laporan implementasi: [`docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md`](docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md). Rincian pengalaman kalkulasi dan batas jejak satuan/verifikasi: [`docs/Z-CALC-7.1-CALCULATION-QUALITY.md`](docs/Z-CALC-7.1-CALCULATION-QUALITY.md).

#### Quality gate rilis

Untuk menjalankan seluruh gerbang kualitas rilis, jalankan:

```bash
npm run quality:check
```

Gerbang ini menjalankan dataset regresi 7.1, seluruh tes otomatis, pemeriksaan sintaks, validasi dan diversitas dataset, quick benchmark, observasi performa/memori, serta `release:check` untuk metadata paket `7.1.0`. `npm run perf:audit` dapat dijalankan secara terpisah untuk mengamati p50/p95 tanpa ambang waktu lintas perangkat. Perintah ini tidak membuat commit, tag, atau push. Kompatibilitas terminal Android/Termux dan desktop tetap harus diuji langsung pada perangkat target.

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
```

Untuk memvalidasi seluruh komponen rilis 7.1.0, gunakan gerbang kumulatif berikut:

```bash
npm run quality:check
```

Gerbang kualitas menjalankan regresi `zcalc_7_1_stage45`, seluruh tes, pemeriksaan sintaks, validasi dataset, quick benchmark, observasi performa/memori, dan pemeriksaan paket `7.1.0`. Jalankan `npm run perf:audit` untuk observasi performa terpisah. Angka p50/p95 bergantung pada perangkat dan bukan jaminan performa universal.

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

Pohon berikut menunjukkan struktur repository **Z-CALC 7.1.0**. Direktori aplikasi, konfigurasi, data bahasa, dataset benchmark, dokumentasi, test, dan tools dicantumkan. File `LICENSE` dan `NOTICE` berada di root repository untuk informasi lisensi dan atribusi. Metadata internal `.git/` tidak ditampilkan.

```text
z-calc/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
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
│       ├── natural_language_regression_2026.json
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
│   ├── integrity-guardian.md
│   ├── language-data.md
│   ├── language-routing.md
│   ├── phase-1-2-implementation.md
│   ├── physics-electronics.md
│   ├── push-to-github.md
│   ├── release-6.2.0.md
│   ├── release-7.0.0.md
│   ├── stability-audit.md
│   ├── Z-CALC-7.1-CALCULATION-QUALITY.md
│   ├── Z-CALC-7.1-IMPLEMENTATION-STATUS.md
│   ├── Z-CALC-7.1-PHASED-HANDOFF.md
│   ├── Z-CALC-7.1-SCIENCE-NLP.md
│   └── Z-CALC-7.1.0-STABLE-REPORT.md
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
│   │   ├── pipeline-regression.test.js
│   │   ├── pipeline.test.js
│   │   ├── prepare.test.js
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
├── index.js
├── LICENSE
├── NOTICE
├── package-lock.json
├── package.json
└── README.md
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`catalog.md`](catalog.md) | Katalog 22 modul solver, contoh input, cakupan, dan batasannya. |
| [`docs/ai.md`](docs/ai.md) | Konfigurasi dan penggunaan AI Brain. |
| [`docs/calc-dashboard.md`](docs/calc-dashboard.md) | Panduan Calc Dashboard. |
| [`docs/hashing.md`](docs/hashing.md) | Hashing dan HMAC. |
| [`docs/integrity-guardian.md`](docs/integrity-guardian.md) | Pemeriksaan integritas source dan Merkle Tree. |
| [`docs/physics-electronics.md`](docs/physics-electronics.md) | Referensi fisika dan elektronika. |
| [`docs/Z-CALC-7.1-SCIENCE-NLP.md`](docs/Z-CALC-7.1-SCIENCE-NLP.md) | Cakupan Scientific Engine dan NLP pada rilis 7.1.0. |
| [`docs/language-data.md`](docs/language-data.md) | Schema JSON NLP, normalisasi token, sinonim, intent, slot, validasi, dan panduan contributor. |
| [`docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md`](docs/Z-CALC-7.1-IMPLEMENTATION-STATUS.md) | Arsip checkpoint implementasi sebelum promosi 7.1.0 (historis). |
| [`docs/Z-CALC-7.1-PHASED-HANDOFF.md`](docs/Z-CALC-7.1-PHASED-HANDOFF.md) | Arsip handoff tahapan pra-rilis 7.1.0 (historis). |
| [`docs/Z-CALC-7.1-CALCULATION-QUALITY.md`](docs/Z-CALC-7.1-CALCULATION-QUALITY.md) | Calculation Experience 2.0, batas unit trace, regresi, dan quality gate rilis. |
| [`docs/Z-CALC-7.1.0-STABLE-REPORT.md`](docs/Z-CALC-7.1.0-STABLE-REPORT.md) | Ringkasan perubahan, hasil uji, snapshot performa, dan batasan rilis stabil 7.1.0. |
| [`docs/database-safety-6.2.0.md`](docs/database-safety-6.2.0.md) | Penyimpanan, backup, dan keamanan database. |
| [`docs/push-to-github.md`](docs/push-to-github.md) | Penerapan source ZIP dan validasi Termux/GitHub. |
| [`docs/language-routing.md`](docs/language-routing.md) | Penjelasan router bahasa. |
| [`docs/stability-audit.md`](docs/stability-audit.md) | Dokumentasi audit stabilitas. |
| [`docs/phase-1-2-implementation.md`](docs/phase-1-2-implementation.md) | Catatan implementasi tahap sebelumnya. |
| [`docs/release-6.2.0.md`](docs/release-6.2.0.md) | Catatan rilis 6.2.0 sebagai referensi historis. |
| [`docs/release-7.0.0.md`](docs/release-7.0.0.md) | Catatan rilis 7.0.0 sebagai baseline sebelum patch 7.0.1. |

## Catatan Perubahan

### Catatan rilis 7.1.0 — Understanding and Experience Update

**Status:** rilis stabil 7.1.0.

**Tanggal catatan:** 18 Desember 2026

**Metadata paket/CLI:** `7.1.0` (rilis stabil).

Ringkasan perubahan yang tersedia pada rilis stabil 7.1.0:

- **Interactive TUI Dashboard:** menambahkan mode terminal dua panel dengan sembilan halaman, konfirmasi konteks melalui `Enter`, fokus otomatis ke panel kontrol, navigasi keyboard, autentikasi operator, serta toggle tervalidasi untuk AI Brain, AI tools, modul, dan Metrics melalui layanan dashboard resmi. Dashboard CLI lama tetap dipertahankan.
- **Scientific Engine:** menambahkan model gerak proyektil ideal; pemeriksaan keseimbangan agregat KCL/KVL; serta keluaran impedansi kompleks, magnitudo, dan sudut fase untuk seri RLC.
- **Natural Language Intelligence 2.0:** menambahkan ekstraksi variabel dan pemilihan formula deterministik bilingual untuk gerak proyektil, energi kinetik, KCL, dan KVL, termasuk penanganan variabel yang kurang, nilai ambigu, serta unit yang tidak didukung pada jalur terkait.
- **Calculation Experience 2.0:** menambahkan `run.experience` dengan delapan tahap terstruktur dan mode batch `--langkah`, tanpa menghapus kontrak hasil lama.
- **Quality dan observability:** menambahkan regresi khusus 7.1, pengujian TUI/NLP/Calculation Experience, pemeriksaan kualitas penyimpanan, `npm run quality:check`, dan `npm run perf:audit`.
- **Perbaikan regresi:** mencakup interpretasi pemisah angka ID/EN, alias satuan naratif yang didukung, input RLC simbolik, kasus sudut proyektil/resonansi, dan pemulihan lifecycle terminal.

**Breaking changes:** tidak ada breaking change CLI yang disengaja; field hasil lama dipertahankan. Perubahan tetap harus melalui pengujian integrasi pada perangkat target sebelum rilis.

**Migrasi:** tidak ada migrasi database yang diwajibkan untuk perubahan 7.1 yang dijelaskan pada catatan ini. Gunakan Node.js `>=22`. Fitur TUI dan perluasan Natural Language Intelligence termasuk dalam rilis stabil 7.1.0.

**Batas penting:** gerak proyektil memakai model ideal; KCL/KVL hanya membandingkan total besaran yang diberikan; NLP hanya mengenali pola terpilih; TUI masih memerlukan pengujian langsung pada Termux dan terminal desktop. Rincian berada pada dokumen implementasi 7.1 di folder `docs/`.

Untuk metadata rilis 7.1.0 dan riwayat versi sebelumnya, lihat [`CHANGELOG.md`](CHANGELOG.md) serta [`docs/release-7.0.0.md`](docs/release-7.0.0.md) sebagai dokumentasi baseline 7.0.0.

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
  <strong>Z-CALC · Stable release 7.1.0</strong><br>
  Understanding and Experience Update<br>
  Math • Science • Electronics Solver · Local-First · Bahasa Indonesia / English
</p>
