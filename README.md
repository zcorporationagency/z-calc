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
git clone https://github.com/zcorporationagency/z-calc.git
cd z-calc
```

Ganti placeholder dengan URL repository dan nama folder proyek yang benar. Jika menggunakan arsip ZIP release, ekstrak arsip tersebut lalu masuk ke direktori hasil ekstraksi.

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
Z-CALC/
├── index.js
├── package.json
├── .nvmrc
├── core/
│   ├── pipeline.js
│   ├── prepare.js
│   ├── router.js
│   ├── exact.js
│   └── engines/
├── modules/
│   ├── aritmatika.js
│   ├── aljabar.js
│   ├── fisika.js
│   ├── elektronika.js
│   └── ... (22 modul domain)
├── language/
│   ├── router.js
│   ├── router.id.js
│   └── router.en.js
├── ai/
├── reasoning/
├── storage/
├── dashboard/
├── integrity/
├── utils/
├── terminal/
├── bench/
├── test/
└── docs/
```

Struktur di atas merupakan gambaran direktori utama. File dan subdirektori tambahan dapat tersedia sesuai versi source release.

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
