# Push Z-CALC 6.2.0 ke GitHub

Source ZIP rilis tidak menyertakan folder `.git` atau data lokal pengguna. Setelah mengekstrak ZIP ke folder proyek, jalankan perintah berikut untuk repository GitHub yang masih kosong:

```bash
git init
git branch -M main
git add -A
git status --short
git diff --cached --name-only
# Pastikan tidak ada database, backup pengguna, API key, auth.json, atau file .env.
git commit -m "Release Z-CALC 6.2.0"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
git tag v6.2.0
git push origin v6.2.0
```

Ganti `OWNER/REPOSITORY` dengan alamat repository tujuan. Jangan menaruh token GitHub atau password di dalam URL remote. Gunakan credential manager GitHub, Git Credential Manager, atau autentikasi SSH.

Jika repository GitHub sudah berisi commit, clone repository itu terlebih dahulu dan salin source rilis ke working tree yang ada. Periksa `git status` dan `git diff` sebelum commit; jangan memakai `git push --force` untuk mengatasi konflik.

Setelah tag `v6.2.0` didorong, workflow `Stable Release` akan menjalankan matriks test Node.js 22/24/26. GitHub Release hanya dibuat jika semua job test berhasil. Workflow menghasilkan NPM tarball, source ZIP, dan SHA-256 checksums.
