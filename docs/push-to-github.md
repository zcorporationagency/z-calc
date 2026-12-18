# Terapkan Z-CALC 7.0 Bug Slasher dari Termux

> **Catatan historis:** panduan dan nama arsip pada dokumen ini khusus untuk penerapan rilis 7.0.0 Bug Slasher. Untuk source package 7.1.0, periksa konfigurasi workflow rilis saat ini dan lakukan tag/publikasi hanya setelah review serta persetujuan pemilik proyek.

Repository tujuan: `https://github.com/zcorporationagency/z-calc` (branch `main`). Dokumen ini sengaja berakhir pada tahap **validasi lokal**. Tidak ada commit atau push otomatis. Jangan commit sebelum seluruh hasil uji Anda periksa dan Anda memang siap.

## 1. Siapkan Termux

```bash
pkg update && pkg upgrade -y
pkg install -y git nodejs-lts unzip python
termux-setup-storage
node --version
git --version
```

Z-CALC membutuhkan Node.js **22 atau lebih baru**. Pastikan `node --version` menunjukkan `v22.x` atau lebih baru sebelum menjalankan pemeriksaan.

## 2. Masuk ke clone Git yang benar

Jika belum memiliki clone:

```bash
cd ~
git clone https://github.com/zcorporationagency/z-calc.git
cd ~/z-calc
```

Jika clone sudah ada:

```bash
cd ~/z-calc
git status --short
```

Periksa status sebelum sinkronisasi. Jika ada pekerjaan lokal yang belum disimpan, jangan menimpanya; buat salinan cadangan atau simpan perubahan sendiri terlebih dahulu. Setelah working tree aman, sinkronkan secara fast-forward:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
```

Jangan gunakan `git reset --hard`, `git clean -fd`, atau `git push --force` untuk mengatasi konflik.

## 3. Salin source ZIP 7.0

Simpan `z-calc-7.0.0-bug-slasher.zip` ke folder **Download** Android. Arsip berisi source dan dokumentasi, tetapi tidak menyertakan `.git`, `node_modules`, database pribadi, backup, atau kredensial.

```bash
mkdir -p ~/zcalc-7.0.0-update
unzip -o ~/storage/downloads/z-calc-7.0.0-bug-slasher.zip -d ~/zcalc-7.0.0-update

# Salin source baru ke clone. Arsip tidak memiliki direktori .git.
cp -a ~/zcalc-7.0.0-update/. ~/z-calc/
cd ~/z-calc
```

Jika memakai arsip di lokasi selain `~/storage/downloads`, ubah nama/path ZIP pada perintah `unzip` sesuai lokasi sebenarnya.

## 4. Validasi lokal — berhenti sebelum commit

Pastikan versi proyek:

```bash
node -p "require('./package.json').version"
# Harus menampilkan 7.0.0
node --version
```

Jalankan pemeriksaan inti:

```bash
npm test
npm run test:quality
npm run test:stress
npm run dataset:check
npm run bench -- --file bug_slasher_7_0 --show 20
npm run bench -- --file natural_language_regression_2026
npm run bench:release
npm run bench:cross
npm run test:golden
npm run audit
npm run check:syntax
npm run release:check
git diff --check
git status --short
```

Semua pemeriksaan harus selesai tanpa error. Periksa kasus yang gagal satu per satu; jangan mengubah expected answer hanya untuk membuat benchmark berwarna hijau. Jalankan ulang soal yang biasa Anda gunakan di perangkat Termux, terutama soal kalkulus, sistem persamaan, keuangan, dan elektronika.

### Pemeriksaan dataset Bug Slasher saja

```bash
node tools/bench.js --file bug_slasher_7_0 --show 30
```

File dataset dapat dibaca di `bench/dataset/bug_slasher_7_0.json`; regression test modul berada di `test/modules/bug-slasher.test.js`.

## 5. Tahap GitHub ditunda

Setelah validasi, biarkan perubahan berada di working tree dan tinjau `git diff` serta `git status`. **Jangan jalankan `git add`, `git commit`, `git tag`, atau `git push` sekarang.** Tahap publikasi dilakukan terpisah setelah Anda menyatakan siap dan seluruh pemeriksaan perangkat lokal sudah memuaskan.

Jangan pernah memasukkan `.env`, API key, password, `storage/data/`, backup pribadi, atau file kredensial ke commit.
