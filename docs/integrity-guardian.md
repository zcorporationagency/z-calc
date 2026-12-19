# Z-CALC Integrity Guardian (V6.2.0 Stable)

Integrity Guardian membuat inventaris file source dengan SHA-256 dan menandatangani manifest menggunakan Ed25519. Kunci tepercaya dan **trusted manifest head** disimpan di luar folder proyek secara default (`~/.zcalc/guardian`). Manifest proyek berada di `integrity/manifest.json`.

## Setup dan penggunaan

```bash
node index.js guardian init
node index.js guardian verify
node index.js guardian status
node index.js guardian watch --interval 5
```

`Ctrl+C` menghentikan mode watch.

## Perintah

```text
guardian help
guardian init [--root "folder proyek"] [--key-dir "folder kunci"]
guardian keygen [--root "folder proyek"] [--key-dir "folder kunci"]
guardian baseline [--root "folder proyek"] [--key-dir "folder kunci"]
guardian verify [--json] [--root "folder proyek"] [--key-dir "folder kunci"]
guardian status [--root "folder proyek"] [--key-dir "folder kunci"]
guardian restore-manifest [--root "folder proyek"] [--key-dir "folder kunci"]
guardian watch [--interval 5] [--root "folder proyek"] [--key-dir "folder kunci"]
```

- `init`: buat kunci jika belum ada dan buat baseline awal.
- `keygen`: buat pasangan kunci baru; tidak pernah menimpa kunci yang ada.
- `baseline`: setujui kondisi source saat ini sebagai baseline baru. Ini menaikkan nomor generasi.
- `verify`: verifikasi tanda tangan, trusted head, lalu bandingkan daftar file.
- `status`: menampilkan metadata **beserta hasil verifikasi**, bukan metadata saja.
- `restore-manifest`: pulihkan hanya `integrity/manifest.json` dari salinan bertanda tangan di trusted head eksternal. Source code tidak diubah.
- `watch`: jalankan pemeriksaan berulang dengan interval detik (2–3600).
- `verify --json`: keluarkan objek hasil agar dapat dipakai oleh skrip.

`ZCALC_GUARDIAN_HOME` menentukan direktori trust; `--key-dir` memiliki prioritas lebih tinggi. Simpan backup kunci privat secara offline/aman. Jangan masukkan kunci privat ke ZIP atau repository.

## Anti-rollback / trusted head

Mulai 6.1, Guardian menyimpan salinan manifest bertanda tangan di `manifest-head.json` pada direktori kunci eksternal. Pemeriksaan membandingkan hash manifest proyek dengan trusted head ini. Manifest yang hilang, diganti, atau dikembalikan ke versi lama menghasilkan `ROLLBACK_DETECTED`. `restore-manifest` menyalin kembali manifest tepercaya; setelah itu jalankan `guardian verify` untuk memeriksa source.

Manifest mencatat `generation` dan `previousManifestSha256`. Manifest V6.0 tanpa metadata generasi masih dapat diverifikasi; ketika `guardian baseline` dijalankan, Guardian membentuk trusted head eksternal.

## Cakupan pemindaian

Guardian memindai source, core, modules, konfigurasi, integrasi, tes, dataset, dokumentasi, dan file proyek biasa. Pengecualian: `storage/data`, `.git`, `node_modules`, cache/coverage, `integrity/manifest.json`, log, file sementara/backup, `.env*`, ekstensi kunci/sertifikat (`.pem`, `.key`, `.p12`, `.pfx`), `.sha256`, dan `.DS_Store`. Symlink di area pemindaian ditolak, bukan diikuti.

Batas default: 100.000 file, 100 MiB per file, 500 MiB total, dan 32 MiB per manifest. File kunci/manifest dibaca melalui descriptor tanpa-follow jika didukung OS dan diperiksa identitas serta metadata sebelum/sesudah pembacaan.

## Hasil

- `VALID`: signature, trusted head (jika tersedia), dan semua file cocok.
- `MODIFIED`: terdapat file `MODIFIED`, `MISSING`, atau `ADDED`.
- `ROLLBACK_DETECTED`: manifest proyek tidak cocok dengan salinan trusted head eksternal.
- `INVALID_SIGNATURE`: tanda tangan atau fingerprint trust key tidak cocok.
- `ERROR`: file trust hilang, rusak, tidak aman, atau tidak dapat dibaca.

Jangan jalankan `guardian baseline` hanya untuk menghilangkan peringatan. Tinjau temuan lebih dulu. Setelah perubahan resmi dan tepercaya, jalankan baseline secara sengaja.

## Batas keamanan

Guardian bukan antivirus, sandbox, atau bukti source bebas bug. Trusted head melindungi dari penggantian manifest proyek selama direktori kunci eksternal tetap tepercaya dan tidak ikut dikuasai penyerang. Jika akun pengguna dan direktori kunci ikut dikompromikan, mekanisme lokal ini dapat dilewati. Untuk ancaman lebih kuat, simpan private key offline dan backup trust anchor pada media terpisah.

`restore-manifest` **tidak memulihkan source code**. Backup source harus dikelola terpisah dan dipulihkan secara manual setelah verifikasi asal-usulnya.


V6.2 menambahkan Merkle root deterministik ke baseline dan mengembalikannya pada hasil verifikasi untuk konsumsi Calc Dashboard. Manifest lama yang belum memuat `merkleRoot` tetap bisa diverifikasi; baseline berikutnya akan menyertakan root tersebut.
