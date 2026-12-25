# Push proyek turunan Z-CALC ke GitHub

Panduan untuk siapa pun yang memakai, memodifikasi, atau membangun proyek di atas Z-CALC dan ingin mempublikasikannya di repository sendiri.

## 1. Kewajiban lisensi (Apache License 2.0)

Z-CALC dibuat oleh **Zepardon Decode**: https://github.com/zcorporationagency/z-calc

Saat membagikan salinan atau turunan, termasuk lewat repository publik:

1. **Sertakan file `LICENSE`** (Pasal 4a).
2. **Tandai file yang kamu ubah** dengan keterangan yang jelas (Pasal 4b).
3. **Pertahankan notice** copyright, paten, merek, dan atribusi yang relevan di source (Pasal 4c).
4. **Bawa isi `NOTICE`** yang relevan: di file `NOTICE`, dokumentasi, atau tampilan aplikasi (Pasal 4d).
5. **Jangan memakai nama Z-CALC seolah proyekmu rilis resmi** (Pasal 6). Menyebut asal proyek tetap diperbolehkan.

Kamu boleh menambahkan copyright untuk perubahanmu sendiri. Ringkasan ini bukan nasihat hukum; yang berlaku adalah teks [`LICENSE`](../LICENSE).

Contoh penanda di awal file yang diubah:

```js
// Modified by <nama kamu>, <tahun>: <ringkasan perubahan>.
// Original work: Z-CALC, Copyright 2026 Zepardon Decode (Apache-2.0).
```

Contoh bagian credit di README proyekmu:

```markdown
## Credit
Proyek ini dibangun di atas [Z-CALC](https://github.com/zcorporationagency/z-calc)
oleh Zepardon Decode, di bawah Apache License 2.0. Lihat `LICENSE` dan `NOTICE`.
Perubahan yang kami buat: <daftar singkat>.
```

## 2. Siapkan (contoh di Termux)

```bash
pkg install -y git nodejs-lts
node --version   # wajib v22 atau lebih baru
```

Buat repository **kosong** di GitHub (tanpa README atau lisensi otomatis).

## 3. Periksa sebelum push

```bash
cd ~/proyek-kamu
ls LICENSE NOTICE
npm test
git status --short
```

Pastikan `.env`, API key, password, `storage/data/`, dan backup pribadi tidak ikut.

## 4. Push

Proyek yang belum punya Git:

```bash
git init -b main
git add -A
git commit -m "Initial commit: proyek turunan Z-CALC"
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

Jika kamu meng-clone repository Z-CALC, ganti remote dulu agar push tidak mengarah ke repository asli:

```bash
git remote rename origin upstream
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git add -A
git commit -m "Tambahkan perubahan turunan"
git push -u origin main
```

Fork lewat tombol **Fork** di GitHub juga bisa. GitHub meminta Personal Access Token, bukan password akun, untuk push lewat HTTPS.
