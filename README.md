# Z-CALC 6.2.0 — Stable Release

<p align="center">
  <img src="https://files.catbox.moe/as5vs6.png" alt="Z-CALC — Math & Science Solver" width="100%">
</p>


<p align="center">
  <strong>Math & Science Solver • Local-First • Bilingual • Terminal-Based</strong>
</p>

Z-CALC adalah **mesin penyelesai soal matematika dan sains berbasis terminal** yang dirancang untuk memproses ekspresi, persamaan, dan bentuk soal terstruktur dalam Bahasa Indonesia maupun English. Z-CALC mengutamakan pemrosesan lokal: perhitungan dilakukan oleh engine internal, tanpa memerlukan koneksi internet atau API eksternal.

Z-CALC bukan sekadar kalkulator empat operasi. Sistem ini menggabungkan parser ekspresi, router bahasa, modul domain, pengolahan satuan, penjelasan langkah, serta pemeriksa hasil independen. Untuk kalimat alami yang belum dikenali oleh aturan lokal, tersedia **AI Brain opsional** sebagai penerjemah maksud dan pengarah tool. AI Brain bukan mesin hitung pengganti; hasil numerik tetap dihitung oleh engine lokal.

> **Prinsip utama: Local First, AI When Needed.** Input yang dikenali diproses secara lokal. AI hanya digunakan jika diaktifkan, dikonfigurasi, dan diperlukan untuk membantu memahami bahasa alami.

## Daftar Isi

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
- [Pengujian dan Benchmark](#pengujian-dan-benchmark)
- [Struktur Proyek](#struktur-proyek)
- [Dokumentasi](#dokumentasi)
- [Batasan yang Diketahui](#batasan-yang-diketahui)

## Fitur Utama

- **Offline-first:** kalkulasi inti berjalan secara lokal dan tidak membutuhkan API key.
- **Bilingual:** router input Bahasa Indonesia dan English yang terpisah.
- **22 modul domain:** matematika, fisika dasar, elektronika dasar, keuangan, tanggal, dan lainnya.
- **Perhitungan eksak:** mendukung pecahan eksak, integer besar, serta penyederhanaan akar pada operasi yang didukung.
- **Langkah penyelesaian:** menampilkan rumus dan penjelasan sesuai kemampuan modul.
- **Verifikasi independen:** hasil tertentu diperiksa ulang menggunakan interpreter referensi terpisah.
- **Satuan SI:** konversi dan pemeriksaan dimensi untuk besaran yang didukung.
- **Fungsi buatan pengguna:** definisi fungsi, evaluasi, turunan, tabel, dan plot untuk bentuk yang didukung.
- **CLI interaktif dan batch:** dapat digunakan melalui prompt, argumen terminal, file soal, maupun stdin.
- **Penyimpanan lokal:** riwayat, pengaturan, variabel, fungsi, dan state pengguna disimpan secara lokal.
- **Keamanan integritas:** hashing, HMAC, Merkle Tree, dan tanda tangan Ed25519 melalui modul yang tersedia.
- **AI Brain opsional:** membantu memahami kalimat alami yang belum dikenali oleh router lokal.

## Cakupan dan Batasan

| Termasuk | Tidak termasuk dalam cakupan 6.2.0 |
|---|---|
| Aritmatika, aljabar, kalkulus, geometri, statistik, matriks | AI sebagai pengganti mesin hitung lokal |
| Soal cerita terstruktur dalam Bahasa Indonesia dan English | Pemahaman sempurna atas semua kalimat bebas |
| Fisika dasar dan elektronika dasar berbasis rumus serta satuan SI | Simulasi rangkaian kompleks atau SPICE penuh |
| Konversi satuan, fungsi pengguna, tabel, dan plot | Solver kimia khusus |
| Tanggal dan perhitungan keuangan harian | Pencarian dokumen atau web sebagai fungsi solver |
| AI untuk penerjemahan maksud dan orkestrasi tool terdaftar | Marketplace plugin eksternal bebas |

Z-CALC hanya mengklaim dukungan untuk pola dan model yang telah diimplementasikan serta diuji. Jika suatu bentuk soal belum didukung, sistem dapat menolak input atau memberikan status belum lengkap; hasil yang tidak terverifikasi tidak boleh dianggap pasti benar.

## Persyaratan Sistem

| Komponen | Persyaratan |
|---|---|
| Runtime | Node.js **22 atau lebih baru** |
| Rekomendasi | Node.js 22.x sesuai `.nvmrc` |
| Platform | Linux, macOS, Windows, dan Termux (Android) |
| Dependensi runtime | Tidak ada dependensi pihak ketiga wajib |
| Koneksi internet | Tidak diperlukan untuk solver lokal; diperlukan untuk AI Brain |
| Terminal | Terminal yang mendukung input interaktif disarankan |

Periksa versi Node.js dan npm:

```bash
node --version
npm --version
```

Pastikan Node.js yang digunakan memenuhi persyaratan versi.

## Instalasi

Z-CALC dapat dijalankan dari source project. Tidak ada dependensi runtime pihak ketiga yang wajib diunduh.

### 1. Siapkan Node.js

**Linux / macOS dengan NVM**

Jika NVM sudah terpasang:

```bash
nvm install
nvm use
node --version
```

File `.nvmrc` menentukan versi Node.js rekomendasi proyek. Jika NVM belum tersedia, pasang Node.js 22 atau versi lebih baru melalui pengelola versi atau installer resmi Node.js.

**Windows**

1. Pasang Node.js versi 22 atau lebih baru.
2. Buka PowerShell atau Windows Terminal.
3. Periksa instalasi:

```powershell
node --version
npm --version
```

**Termux (Android)**

1. Pasang dan buka Termux dari sumber distribusi tepercaya.
2. Perbarui paket:

```bash
pkg update && pkg upgrade
```

3. Pasang Git dan Node.js:

```bash
pkg install git nodejs
```

4. Periksa versinya:

```bash
node --version
npm --version
```

Jika Node.js yang tersedia masih di bawah versi 22, gunakan pengelola versi Node.js yang kompatibel dengan lingkungan Termux atau perbarui paket Termux. Z-CALC memerlukan Node.js 22 atau lebih baru.

### 2. Dapatkan source project

Jika source tersedia melalui repository Git:

```bash
git clone https://github.com/zcorporationagency/z-calc
cd z-calc
```

Jika menggunakan arsip ZIP release, ekstrak arsip tersebut lalu masuk ke direktori hasil ekstraksi.

### 3. Verifikasi file dan versi

Pastikan file utama tersedia:

```bash
ls
```

Direktori proyek seharusnya berisi `index.js`, `package.json`, `core/`, `modules/`, dan direktori pendukung lainnya.

Kemudian periksa versi Node.js:

```bash
node --version
```

### 4. Jalankan Z-CALC

```bash
node index.js
```

Pada penggunaan pertama, Z-CALC dapat menampilkan **First-Run Setup** untuk memilih bahasa, format angka, mode sudut, dan tema terminal. Ikuti instruksi di layar.

> Karena tidak ada dependensi runtime pihak ketiga, `npm install` tidak diperlukan untuk menjalankan solver inti. Perintah `npm` digunakan untuk menjalankan script pengujian dan pemeriksaan proyek.

### Instalasi Termux: akses penyimpanan Android

Untuk membaca file soal yang berada di penyimpanan bersama Android:

```bash
termux-setup-storage
```

Setujui permintaan izin Android. Setelah itu, file bersama biasanya dapat diakses melalui:

```text
~/storage/shared/
```

Contoh menjalankan file soal:

```bash
node index.js -f ~/storage/shared/soal.txt
```

## Menjalankan Z-CALC

### Mode interaktif

```bash
node index.js
```

Prompt interaktif menggunakan simbol `π>`. Ketik soal atau ekspresi, lalu tekan Enter.

Perintah bantuan:

```text
help
bantuan
contoh
?
```

Keluar dari program menggunakan `Ctrl+C` atau perintah keluar yang tersedia di prompt.

### Mode sekali jalan

```bash
node index.js "6²"
node index.js "12 x 12"
node index.js "x^2-5x+6=0"
```

### Mode file soal

```bash
node index.js -f soal.txt
```

Format file: satu soal per baris atau format bernomor. Baris kosong dan baris yang diawali `#` diabaikan. Hasil lengkap disimpan ke file `<nama-file>.hasil.txt`.

Untuk menyertakan langkah penyelesaian, gunakan opsi `-langkah` sesuai bantuan CLI:

```bash
node index.js -f soal.txt -langkah
```

Di dalam prompt interaktif, tersedia juga pola `solve -loc <file>`.

### Mode stdin

```bash
echo "sin 30" | node index.js
```

### Bantuan CLI

```bash
node index.js --help
```

## Pengaturan Bahasa dan Format Angka

Z-CALC memiliki router bahasa input terpisah:

```text
lang:id       # router Bahasa Indonesia
lang:en       # router English
lang          # tampilkan bahasa aktif
lang:info     # informasi konfigurasi bahasa
lang:reset    # kembali ke Bahasa Indonesia
```

Pilihan bahasa disimpan di pengaturan lokal. Untuk satu sesi tanpa mengubah pilihan tersimpan:

```bash
node index.js --lang=en "Calculate force mass=10 kg acceleration=2 m/s2"
```

Bahasa input dan format angka adalah dua pengaturan berbeda.

```text
angka id      # format angka Indonesia
angka en      # format angka internasional
```

Pada format Indonesia:

- `1.234` dibaca sebagai 1234.
- `1,234` dibaca sebagai angka desimal.
- `1.234,56` dibaca sebagai 1234,56.

Dalam argumen fungsi, misalnya `round(2.567,2)`, titik digunakan sebagai desimal dan koma sebagai pemisah argumen.

Mode sudut default adalah **derajat**. Input yang memuat `pi` atau `rad` otomatis menggunakan radian. Operasi kalkulus menggunakan radian.

## AI Brain (Opsional)

AI Brain merupakan lapisan bantuan bahasa alami dan orkestrasi tool. AI Brain **tidak menggantikan calculation engine** dan tidak menghitung hasil matematika secara mandiri. AI membantu mengubah maksud kalimat menjadi input/tool yang dikenali; tool kalkulasi lokal tetap menjadi sumber hasil numerik.

### Kebutuhan AI Brain

- Koneksi internet.
- API key provider yang valid.
- Kuota atau saldo provider.
- Model yang mendukung tool/function calling.

Tanpa AI Brain, seluruh fitur lokal yang didukung tetap dapat digunakan.

### Konfigurasi

Di prompt `π>`:

```text
aisetting provider <nama-provider>
aisetting model <nama-model>
aisetting key
ai test
ai on
```

`aisetting key` meminta API key melalui prompt tersembunyi. Jangan menaruh API key langsung di README, source code, screenshot, atau repository publik.

Perintah pengelolaan:

```text
ai status
ai test
ai models
ai logs
ai on
ai off
```

AI Brain menggunakan batas token dan tool registry internal. Endpoint AI non-lokal harus menggunakan HTTPS. Log metadata tidak menyimpan prompt, isi soal, API key, atau password secara default.

Dokumentasi konfigurasi: [`docs/ai.md`](docs/ai.md).

## 22 Modul Solver

Z-CALC memiliki 22 modul domain:

1. `aritmatika` — operasi hitung dasar dan persentase.
2. `aljabar` — persamaan dan bentuk aljabar.
3. `bilangan` — operasi dan sifat bilangan.
4. `elektronika` — rumus dasar elektronika.
5. `fisika` — perhitungan fisika dasar.
6. `geometri_2d` — geometri dua dimensi.
7. `geometri_3d` — geometri tiga dimensi.
8. `graphing` — fungsi dan visualisasi plot yang didukung.
9. `kalkulus` — turunan dan integral yang didukung.
10. `keuangan` — diskon, bunga, dan cicilan.
11. `konversi` — konversi satuan.
12. `logaritma` — logaritma dan eksponen terkait.
13. `matematika_diskrit` — kombinasi, permutasi, FPB, KPK, dan topik terkait.
14. `matriks` — operasi matriks.
15. `pangkat_akar` — pangkat dan bentuk akar.
16. `probabilitas` — peluang.
17. `soal` — pemrosesan soal cerita terstruktur.
18. `statistik` — ukuran statistik.
19. `symbolic` — operasi simbolik yang didukung.
20. `tabel` — pembuatan tabel nilai fungsi.
21. `tanggal` — operasi tanggal dan umur.
22. `trigonometri` — fungsi dan persamaan trigonometri.

Pusat bantuan interaktif melalui `help` atau `contoh` di dalam program memuat pola input, contoh, dan catatan batasan tiap modul.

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
| Tabel | `tabel f 1 5` |
| Plot | `plot f` |
| Aljabar | `x^2-5x+6=0` |
| Sistem persamaan | `2x+y=5; x-y=1` |
| Tanggal | `hari apa 17 agustus 1945` |
| Keuangan | `diskon 20% 250000` |
| Fisika | `fisika kecepatan jarak=100 m waktu=5 s` |
| Elektronika | `elektronika hukum ohm tegangan=12 V hambatan=4 ohm` |
| Bilangan besar | `fpb 9007199254740993 3` |
| Soal cerita | `Harga 4 buku 34000 rupiah. Berapa harga 8 buku?` |

Contoh English:

```text
Calculate force mass=10 kg acceleration=2 m/s2
Calculate Ohm's law voltage=12 V resistance=4 ohm
Calculate electrical power voltage=12 V current=2 A
What is the area of a circle with radius=7?
Find the mean of 1, 2, 3, 4
Derivative of x^3
Convert 5 kilometers to meters
```

Router English bekerja secara lokal berdasarkan pola yang telah didukung, bukan penerjemah bebas untuk semua kalimat. Dataset evaluasi English tersedia di `bench/dataset/english_natural_language.json`.

## Pemrosesan Soal

Alur umum pemrosesan input:

```text
Input pengguna
     |
     v
Sanitasi dan pemeriksaan input
     |
     v
Router bahasa (ID / EN)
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
Engine dan modul menghitung secara lokal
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

Komponen penting:

- `language/router.js` memilih router berdasarkan bahasa aktif.
- `language/router.id.js` menormalisasi pola input Bahasa Indonesia.
- `language/router.en.js` menormalisasi pola input English.
- `core/prepare.js` membersihkan dan menormalkan input.
- `core/pipeline.js` mengatur alur pemrosesan soal.
- `core/router.js` memilih modul domain.
- `core/exact.js` menangani pecahan eksak dan penyederhanaan akar.
- `core/engines/independent_verifier.js` memeriksa ulang hasil tertentu menggunakan interpreter referensi terpisah.
- `modules/` berisi implementasi solver per domain.

Verifikasi independen merupakan pemeriksaan silang numerik dan bukan bukti formal untuk semua bentuk matematika. Bentuk yang tidak dapat diverifikasi tidak boleh dilaporkan sebagai lolos verifikasi.

## Hash dan Integritas Proyek

Z-CALC menyediakan utilitas hash berbasis modul bawaan `crypto` dari Node.js. Tidak diperlukan library tambahan.

### Perintah hash

```text
hash text "teks yang ingin dihitung"
hash text "teks" --alg sha512
hash file "arsip dengan spasi.zip"
hash verify "arsip dengan spasi.zip" sha256:<digest>
hash algorithms
```

SHA-256 adalah algoritma default. Algoritma kuat lain yang tersedia pada runtime dapat dipilih. MD5 dan SHA-1 tidak ditawarkan untuk pemeriksaan keamanan. File dihitung secara streaming agar tidak perlu dimuat seluruhnya ke memori.

Hash biasa cocok untuk checksum dan mendeteksi perubahan jika digest pembanding berasal dari sumber tepercaya. Hash bukan enkripsi dan tidak membuktikan identitas pembuat file. Untuk autentikasi pesan, modul `utils/hash.js` menyediakan HMAC-SHA-2/HMAC-SHA-3 dan verifikasi constant-time.

### Contoh API JavaScript

```javascript
const Hash = require('./utils/hash');

async function main() {
    const textHash = Hash.hashText('Z-CALC 6.2.0');
    console.log('Digest:', textHash.digest);

    const textValid = Hash.verifyText(
        'Z-CALC 6.2.0',
        textHash.digest
    );
    console.log('Teks valid:', textValid);

    const fileHash = await Hash.hashFile('./backup.zip');
    console.log('File digest:', fileHash.digest);

    const fileValid = await Hash.verifyFile(
        './backup.zip',
        fileHash.digest
    );
    console.log('File valid:', fileValid);
}

main().catch(console.error);
```

Referensi: [`docs/hashing.md`](docs/hashing.md).

## Integrity Guardian

Integrity Guardian memeriksa integritas source project. Sistem ini menghitung SHA-256 untuk file yang masuk cakupan pemindaian, membangun Merkle root, dan menandatangani manifest menggunakan Ed25519.

Secara default, kunci privat dan trust key disimpan di luar direktori proyek pada `~/.zcalc/guardian`. Manifest berada di `integrity/manifest.json`, sedangkan trusted head disimpan di luar proyek pada `~/.zcalc/guardian/manifest-head.json`.

### Inisialisasi pertama

Jalankan satu kali setelah mendapatkan source yang dipercaya:

```bash
node index.js guardian init
```

### Verifikasi integritas

```bash
node index.js guardian verify
node index.js guardian status
node index.js guardian verify --json
```

### Perintah lainnya

```bash
node index.js guardian watch --interval 5
node index.js guardian restore-manifest
node index.js guardian keygen
node index.js guardian baseline
```

`guardian baseline` memperbarui baseline. **Tinjau seluruh perubahan terlebih dahulu** sebelum menjalankannya. Jangan menerima perubahan yang tidak dikenal hanya agar status verifikasi kembali valid.

Guardian tidak membuktikan source code bebas bug atau malware. Jika akun sistem operasi dan lokasi trust eksternal sama-sama dikuasai pihak lain, perlindungan lokal dapat dikalahkan. Untuk threat model yang lebih kuat, simpan kunci privat secara offline dan public trust anchor di lokasi independen.

## Calc Dashboard

Calc Dashboard adalah control center berbasis CLI untuk melihat dan mengatur Core, Modules, AI Brain, Storage, serta tool AI internal yang terdaftar. Dashboard tidak membuka web server atau port jaringan.

Pada instalasi baru, First-Run Setup dapat dibuka kembali menggunakan:

```text
setup
```

### Perintah status dan pengaturan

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
calc-dashboard set plugin.calculator.solve off
calc-dashboard set plugin.calculator.solve on
calc-dashboard set theme matrix
calc-dashboard watch 10
calc-dashboard logout
```

Modul dapat diaktifkan atau dinonaktifkan melalui `module.<nama-file>`. Tool AI internal dapat dikendalikan melalui `plugin.<nama-tool>`.

### Akun Dashboard

Dari prompt interaktif:

```text
setusn:"operator"
setpw
calc-dashboard login
```

`setpw` meminta password dua kali melalui prompt tersembunyi. Password 10–128 karakter diproses menggunakan scrypt dan salt acak; teks password tidak disimpan. Format inline `setpw:"password"` dinonaktifkan agar password tidak masuk ke command history atau process arguments. Lima kali login gagal memicu lockout selama 60 detik.

Dashboard menampilkan metrik proses dan AI, seperti token yang dilaporkan provider, jumlah request, ukuran body request/response AI, kegagalan, latency, memori proses, status Guardian, dan status modul/tool. Statistik traffic hanya mencakup body panggilan AI API melalui Z-CALC, bukan seluruh trafik jaringan perangkat. Metrik lokal tidak menyimpan prompt, isi soal, API key, atau password.

Dokumentasi: [`docs/calc-dashboard.md`](docs/calc-dashboard.md).

## Penyimpanan dan Backup

Database dan state lokal secara default disimpan di:

```text
~/.zcalc/data/
```

Pada Windows, direktori home mengikuti lokasi profil pengguna. Lokasi dapat diubah menggunakan environment variable `ZCALC_DATA_DIR`.

Data pengguna dipisahkan dari direktori instalasi agar instalasi global atau source project yang read-only tetap dapat berjalan. Instalasi NPM di dalam `node_modules` menggunakan direktori home. Migrasi data lama dilakukan secara idempotent: file tujuan yang sudah ada tidak ditimpa dan data sumber lama tidak dihapus.

### Backup data pengguna

```text
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm --merge
```

Restore memerlukan `--confirm` dan membuat rollback snapshot lokal sebelum penggantian. Opsi `--merge` menggabungkan map/setting bertingkat dan menambahkan riwayat tanpa duplikasi.

Portable backup menyamarkan field yang tampak seperti API key, password, atau token. SHA-256 pada backup portable mendeteksi perubahan, tetapi bukan tanda tangan digital. Trusted Backup Manager menggunakan manifest HMAC untuk source dan dokumentasi nonrahasia; file runtime, `.env*`, key/certificate, log, cache, `.git`, dan `node_modules` tidak disertakan.

Database lokal ditulis secara atomik dan menggunakan izin file privat. Data dengan schema lebih baru, file terlalu besar, serta permission/I/O error tidak ditimpa secara diam-diam. JSON rusak dapat dikarantina dengan salinan asli dipertahankan. Fingerprint membantu mendeteksi penulisan dari instance yang sudah tertinggal, tetapi bukan pengganti mekanisme locking untuk semua skenario penulisan simultan.

Panduan: [`docs/database-safety-6.2.0.md`](docs/database-safety-6.2.0.md).

## Pengujian dan Benchmark

Dataset benchmark adalah **alat evaluasi dan regresi**, bukan data training. Dataset digunakan untuk mengukur apakah solver memberikan hasil yang sesuai dengan kunci pengujian.

Jalankan dari direktori proyek:

```bash
npm test
npm run bench
npm run bench:release
npm run test:quality
npm run test:stress
npm run audit
npm run test:golden
npm run check:syntax
npm run release:check
```

Evaluasi khusus router English:

```bash
npm run bench -- --file english_natural_language
```

Tampilkan sebagian kegagalan benchmark:

```bash
npm run bench -- --show 20
```

Tambahkan kasus golden dengan menulis pola `input => hasil` ke `test/golden/cases.txt`, kemudian jalankan:

```bash
node tools/golden.js --update
```

Selalu periksa hasil yang dihasilkan sebelum menerima perubahan dataset. Fitur baru sebaiknya disertai unit/golden test dan lolos benchmark sebelum dimasukkan ke rilis.

## Struktur Proyek

```text
z-calc/
├── .github/                                          # GitHub
│   └── workflows/                                    # GitHub Actions
│       ├── ci.yml                                    # Pipeline CI
│       └── release.yml                               # Pipeline rilis
├── ai/                                               # Lapisan AI (provider kompatibel OpenAI)
│   ├── brain.js (246)                                # AIBrain + system prompt ID/EN
│   ├── config.js (153)                               # Config AI, endpoint provider, baca secret
│   ├── doctor.js (83)                                # Diagnosis perintah `doctor`
│   ├── logger.js (57)                                # ExperienceLogger
│   ├── provider.js (198)                             # Klien provider kompatibel OpenAI
│   └── tool-registry.js (71)                         # Daftar tool yang boleh dipanggil AI
├── bench/                                            # Data benchmark akurasi
│   ├── contoh/                                       # Contoh input batch
│   │   └── soal_matematika.txt                       # Contoh soal
│   └── dataset/                                      # Soal + kunci jawaban (JSON)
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
│       ├── zcalc_math_dataset.json
│       ├── zcalc_math_dataset_2.json
│       ├── zcalc_math_dataset_3.json
│       ├── zcalc_math_dataset_4.json
│       └── zcalc_math_dataset_5.json
├── config/                                           # Konfigurasi
│   ├── defaults.js (13)                              # Nilai default
│   ├── features.js (2)                               # Saklar fitur
│   ├── index.js (53)                                 # Gabung, validasi, muat config
│   ├── limits.js (10)                                # Batas keamanan/komputasi
│   ├── precision.js (2)                              # Presisi & toleransi
│   ├── runtime.js (186)                              # Folder data, migrasi, versi Node
│   ├── terminal-theme.js (138)                       # Tema neon/mono/matrix/sunset, banner
│   └── theme.js (4)                                  # Akses tema
├── core/                                             # Mesin inti: parsing, routing, evaluasi
│   ├── engines/                                      # Mesin hitung
│   │   ├── advanced_numerics.js (102)                # Simpson adaptif, bisection, IVP
│   │   ├── calculus.js (190)                         # Turunan, integral, limit
│   │   ├── fraction.js (38)                          # Pecahan eksak BigInt
│   │   ├── graphing.js (5)                           # Sampling & plot ASCII
│   │   ├── independent_verifier.js (1109)            # Verifikasi jawaban independen
│   │   ├── matrix.js (346)                           # Operasi matriks, RREF, LU, eigen
│   │   ├── numeric.js (55)                           # FPB, KPK, faktorial, akar, pangkat
│   │   ├── polynomial.js (12)                        # Operasi polinomial
│   │   ├── probability.js (170)                      # Kombinatorik & distribusi
│   │   ├── statistics.js (128)                       # Statistik deskriptif, regresi, uji-t
│   │   └── symbolic.js (149)                         # Simplify, turunan/integral simbolik
│   ├── animator.js (132)                             # Animasi langkah di terminal
│   ├── answer_verifier.js (3)                        # Alias → engines/independent_verifier
│   ├── ast.js (19)                                   # Definisi node AST
│   ├── bahasa.js (262)                               # Bahasa sehari-hari Indonesia (offline)
│   ├── batch.js (83)                                 # Mode batch (file/stdin)
│   ├── evaluator.js (208)                            # Eksekusi AST + langkah penyelesaian
│   ├── exact.js (74)                                 # Bentuk eksak (pecahan, akar)
│   ├── examples.js (35)                              # Contoh input & saran
│   ├── explainer.js (2)                              # Alias → reasoning/explainer
│   ├── expr-parser.js (68)                           # Parser ekspresi → AST
│   ├── expression-evaluator.js (199)                 # Evaluator ekspresi + fungsi bawaan
│   ├── functions.js (107)                            # Fungsi buatan pengguna f(x)
│   ├── intent.js (2)                                 # Alias → reasoning/intent
│   ├── legacy_adapter.js (51)                        # Adapter ke evaluator lama
│   ├── parser.js (200)                               # Normalisasi input → token → AST
│   ├── pipeline.js (309)                             # Alur utama semua input
│   ├── prepare.js (222)                              # Lapisan input (angka Indonesia, simbol)
│   ├── problem_solver.js (2)                         # Alias → reasoning/problem_solver
│   ├── router.js (81)                                # Skoring & pemilihan modul
│   ├── tokenizer.js (56)                             # Tokenizer ekspresi
│   ├── units.js (183)                                # Analisis satuan & dimensi
│   └── verification_attach.js (132)                  # Menempelkan verifikasi ke hasil
├── dashboard/                                        # Calc Dashboard
│   ├── audit.js (57)                                 # Log audit keamanan
│   ├── auth.js (132)                                 # Login (scrypt + lockout)
│   ├── backup.js (214)                               # Trusted backup
│   ├── index.js (394)                                # CalcDashboard (utama)
│   ├── metrics.js (99)                               # Metrik pemakaian
│   └── user-data-backup.js (257)                     # Backup portabel data pengguna
├── docs/                                             # Dokumentasi teknis
│   ├── ai.md                                         # AI
│   ├── calc-dashboard.md                             # Dashboard
│   ├── database-safety-6.2.0.md                      # Keamanan database
│   ├── hashing.md                                    # Hashing
│   ├── integrity-guardian.md                         # Integrity Guardian
│   ├── language-routing.md                           # Routing bahasa
│   ├── phase-1-2-implementation.md                   # Implementasi fase 1–2
│   ├── physics-electronics.md                        # Fisika & elektronika
│   ├── push-to-github.md                             # Cara push ke GitHub
│   ├── release-6.2.0.md                              # Catatan rilis
│   └── stability-audit.md                            # Audit stabilitas
├── integrity/                                        # Integrity Guardian
│   ├── guardian.js (511)                             # Baseline, tanda tangan, verifikasi, restore
│   └── merkle.js (28)                                # Merkle root file
├── language/                                         # Router bahasa Indonesia & Inggris
│   ├── lexicon.en.js (103)                           # Pola kalimat Inggris → perintah
│   ├── output.en.js (69)                             # Terjemahan tampilan
│   ├── router.en.js (377)                            # Router Inggris
│   ├── router.id.js (26)                             # Router Indonesia
│   └── router.js (20)                                # Pilih router bahasa
├── modules/                                          # Modul solver per topik (auto-discovery)
│   ├── lib/                                          # Helper modul
│   │   ├── bigint-combinatorics.js (71)              # Kombinatorik BigInt
│   │   ├── quantities.js (160)                       # Parsing besaran & satuan
│   │   └── resistor-input.js (60)                    # Parsing daftar resistor
│   ├── aljabar.js (147)                              # Linear, kuadrat, SPL 2–3 variabel
│   ├── aritmatika.js (25)                            # + − × ÷ mod, faktorial, persen
│   ├── bilangan.js (112)                             # Basis, prima, faktor prima, fibonacci
│   ├── elektronika.js (134)                          # Ohm, daya, resistor, kapasitor, RC
│   ├── fisika.js (198)                               # Gerak, gaya, energi, kalor, gelombang
│   ├── geometri_2d.js (101)                          # Luas & keliling
│   ├── geometri_3d.js (72)                           # Volume & luas permukaan
│   ├── graphing.js (42)                              # Grafik fungsi
│   ├── kalkulus.js (131)                             # Turunan, integral, limit
│   ├── keuangan.js (130)                             # Cicilan, bunga, diskon, PPN
│   ├── konversi.js (79)                              # Konversi satuan
│   ├── logaritma.js (24)                             # log, ln, log basis-n
│   ├── matematika_diskrit.js (43)                    # FPB, KPK, kombinasi, permutasi
│   ├── matriks.js (176)                              # Determinan, invers, transpose
│   ├── pangkat_akar.js (32)                          # Pangkat & akar
│   ├── probabilitas.js (134)                         # Peluang, binomial, normal
│   ├── soal.js (634)                                 # Soal cerita Indonesia
│   ├── statistik.js (95)                             # Mean, median, modus, varians
│   ├── symbolic.js (86)                              # Sederhanakan, ekspansi, faktorisasi
│   ├── tabel.js (56)                                 # Tabel nilai fungsi
│   ├── tanggal.js (91)                               # Hari, selisih tanggal, umur
│   └── trigonometri.js (45)                          # sin/cos/tan & invers
├── reasoning/                                        # Intent, penjelasan, pemecahan soal
│   ├── explainer.js (20)                             # Penjelasan hasil
│   ├── formula_selector.js (4)                       # Katalog & pemilihan rumus
│   ├── intent.js (4)                                 # Deteksi niat soal
│   └── problem_solver.js (5)                         # Pecah & selesaikan soal
├── storage/                                          # Penyimpanan data lokal
│   ├── atomic_writer.js (87)                         # Tulis file atomik
│   ├── database.js (293)                             # Database lokal
│   ├── history.js (3)                                # Riwayat
│   ├── index.js (4)                                  # Pembuat storage
│   ├── serializer.js (6)                             # Stringify/parse data
│   ├── session.js (28)                               # Sesi
│   ├── settings.js (28)                              # Pengaturan
│   ├── validator.js (45)                             # Validasi data
│   └── variables.js (31)                             # Variabel pengguna
├── terminal/                                         # Perintah & layar terminal
│   ├── easter-egg.js (239)                           # Easter egg
│   ├── guardian-command.js (74)                      # Perintah guardian
│   ├── hash-command.js (86)                          # Perintah hash
│   ├── help-content.js (249)                         # Isi panduan per modul
│   └── help-screen.js (197)                          # Layar bantuan
├── test/                                             # Pengujian
│   ├── engines/                                      # Tes mesin hitung
│   │   ├── advanced-numerics.test.js (16)
│   │   ├── calculus.test.js (19)
│   │   ├── graphing.test.js (1)
│   │   ├── matrix.test.js (32)
│   │   ├── numeric.test.js (19)
│   │   ├── probability.test.js (22)
│   │   ├── statistics.test.js (17)
│   │   └── symbolic.test.js (19)
│   ├── fixtures/                                     # Data uji JSON
│   │   ├── calculus.json
│   │   ├── expressions.json
│   │   ├── matrices.json
│   │   └── statistics.json
│   ├── golden/                                       # Kasus emas
│   │   └── cases.txt                                 # input => hasil yang diharapkan
│   ├── integration/                                  # Tes integrasi
│   │   ├── compatibility.test.js (1)
│   │   ├── dashboard.test.js (276)
│   │   ├── guardian.test.js (172)
│   │   ├── help.test.js (14)
│   │   ├── npm-data-migration.test.js (58)
│   │   ├── storage.test.js (171)
│   │   └── terminal.test.js (125)
│   ├── modules/                                      # Tes modul solver
│   │   ├── aljabar.test.js (1)
│   │   ├── aritmatika.test.js (1)
│   │   ├── bilangan.test.js (21)
│   │   ├── elektronika.test.js (35)
│   │   ├── fisika.test.js (44)
│   │   ├── geometri_2d.test.js (1)
│   │   ├── geometri_3d.test.js (1)
│   │   ├── graphing.test.js (14)
│   │   ├── kalkulus.test.js (11)
│   │   ├── keuangan.test.js (16)
│   │   ├── konversi.test.js (1)
│   │   ├── logaritma.test.js (16)
│   │   ├── matematika_diskrit.test.js (5)
│   │   ├── matriks.test.js (1)
│   │   ├── pangkat_akar.test.js (15)
│   │   ├── probabilitas.test.js (39)
│   │   ├── quantities.test.js (70)
│   │   ├── soal.test.js (22)
│   │   ├── statistik.test.js (1)
│   │   ├── symbolic.test.js (16)
│   │   ├── tabel.test.js (17)
│   │   ├── tanggal.test.js (14)
│   │   └── trigonometri.test.js (1)
│   ├── quality/                                      # Property-based test
│   │   └── property-based.test.js (94)
│   ├── security/                                     # Tes keamanan
│   │   ├── input.test.js (1)
│   │   └── limits.test.js (27)
│   ├── stress/                                       # Stress test
│   │   ├── adversarial-boundaries.test.js (18)
│   │   ├── bigint-discrete.test.js (39)
│   │   └── mathematical-stress.test.js (49)
│   ├── unit/                                         # Unit test
│   │   ├── ai-tools.test.js (171)
│   │   ├── ai.test.js (136)
│   │   ├── ast.test.js (1)
│   │   ├── atomic-writer.test.js (48)
│   │   ├── bahasa.test.js (38)
│   │   ├── bench-judge.test.js (27)
│   │   ├── dataset-sample.test.js (20)
│   │   ├── dataset-schema.test.js (15)
│   │   ├── easter-egg.test.js (80)
│   │   ├── english-lexicon.test.js (52)
│   │   ├── evaluator.test.js (1)
│   │   ├── features.test.js (80)
│   │   ├── format.test.js (8)
│   │   ├── golden.test.js (8)
│   │   ├── hash.test.js (55)
│   │   ├── help-screen.test.js (92)
│   │   ├── independent-verifier-engine.test.js (15)
│   │   ├── language-routing.test.js (95)
│   │   ├── legacy-adapter.test.js (20)
│   │   ├── parser.test.js (1)
│   │   ├── pipeline-regression.test.js (99)
│   │   ├── pipeline.test.js (49)
│   │   ├── prepare.test.js (27)
│   │   ├── router.test.js (1)
│   │   ├── runtime.test.js (76)
│   │   ├── theme.test.js (18)
│   │   ├── tokenizer.test.js (1)
│   │   ├── unit-dimensions.test.js (20)
│   │   ├── verification-audit.test.js (25)
│   │   └── verifier.test.js (21)
│   ├── verification/                                 # Tes verifikasi
│   │   ├── domain-verification.test.js (146)
│   │   └── independent-engine.test.js (2)
│   ├── run.js (73)                                   # Runner tes
│   ├── smoke.js (48)                                 # Smoke test
│   └── util.js (3)                                   # Helper tes
├── tools/                                            # Skrip audit, benchmark, rilis
│   ├── audit.js (90)                                 # Audit verifikasi dataset
│   ├── bench.js (272)                                # Benchmark akurasi
│   ├── check-syntax.js (42)                          # Cek sintaks
│   ├── golden.js (50)                                # Jalankan golden test
│   └── release-check.js (64)                         # Cek sebelum rilis
├── utils/                                            # Utilitas umum
│   ├── format.js (93)                                # Format angka & teks
│   ├── guard.js (65)                                 # Validasi input & error ramah
│   ├── hash.js (166)                                 # Checksum & HMAC
│   ├── locale.js (35)                                # Format angka tampilan
│   ├── modulo.js (26)                                # Modulo Euclidean
│   ├── shape.js (120)                                # Mesin generik bangun datar/ruang
│   └── symbolic.js (284)                             # Mesin simbolik kecil (tidak di-require file lain)
├── .gitattributes                                    # Aturan atribut Git
├── .gitignore                                        # File yang diabaikan Git
├── .npmignore                                        # File yang tidak ikut publish npm
├── .nvmrc                                            # Versi Node yang dipakai
├── CHANGELOG.md                                      # Riwayat versi
├── LICENSE                                           # Lisensi
├── README.md                                         # Dokumentasi utama
├── index.js (1065)                                   # Entry point & CLI (bin: z-calc)
├── package-lock.json                                 # Lockfile npm
└── package.json                                      # Metadata, script npm; tanpa dependensi runtime
```

Angka dalam kurung menunjukkan jumlah baris pada file JavaScript (`.js`).

## Dokumentasi

- [Panduan AI Brain](docs/ai.md)
- [Calc Dashboard](docs/calc-dashboard.md)
- [Hashing dan HMAC](docs/hashing.md)
- [Integrity Guardian](docs/integrity-guardian.md)
- [Fisika dan Elektronika](docs/physics-electronics.md)
- [Keamanan Database](docs/database-safety-6.2.0.md)
- [Catatan implementasi fase 1–2](docs/phase-1-2-implementation.md)
- [Catatan rilis 6.2.0](docs/release-6.2.0.md)
- [Persiapan push ke GitHub](docs/push-to-github.md)

## Easter Egg Terminal

Pada mode terminal interaktif, masukkan tepat:

```text
gua - dia
```

Perintah tersebut membuka layar terminal rahasia. Tekan `Ctrl+C` untuk menghentikan animasi dan kembali ke prompt. Dalam mode non-TTY seperti pipe atau CI, program menampilkan fallback statis.

---

**Z-CALC 6.2.0 Stable**  
Math & Science Solver • Local-First • Bahasa Indonesia / English
