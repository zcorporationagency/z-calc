# Z-CALC Calc Dashboard

Calc Dashboard adalah **control center berbasis CLI** untuk menampilkan status dan mengatur subsistem Z-CALC. Tidak ada web server atau port dashboard yang dibuka.

## 1. First-run setup

Pada instalasi baru, mode terminal interaktif akan meminta preferensi awal: bahasa aplikasi (`id`/`en`), format angka (`id`/`en`), mode sudut (`deg`/`rad`), dan tema terminal. Tekan Enter untuk menerima nilai default yang ditampilkan. Wizard dapat dijalankan ulang melalui:

```text
setup
```

Preferensi disimpan di database lokal. Konfigurasi AI tidak diwajibkan; Z-CALC tetap menyediakan engine lokal tanpa API key.

Lokasi data default adalah `~/.zcalc/data/` (atau `%USERPROFILE%\.zcalc\data` pada Windows). Lokasi ini berada di luar folder instalasi agar package npm global dapat digunakan tanpa menulis ke `node_modules`. Tetapkan `ZCALC_DATA_DIR` untuk lokasi khusus. Instalasi source checkout lama dengan `storage/data/database.json` reguler tetap memakai lokasi legacy. Instalasi NPM di `node_modules` selalu memakai direktori home; data lama di `node_modules/z-calc/storage/data` disalin secara idempotent sebelum database dibuka. File tujuan yang sudah ada tidak ditimpa dan sumber lama tidak dihapus.

## 2. Setup akun operator

Di prompt `π>`:

```text
setusn:"operator"
setpw
```

`setusn` menyimpan username lokal. Perintah `setpw` meminta password dua kali melalui prompt tersembunyi. Password harus 10–128 karakter. Format inline `setpw:"password"` dinonaktifkan. Gunakan prompt tersembunyi agar password tidak masuk ke command history atau process arguments.

Password tidak disimpan sebagai teks. Calc Dashboard menggunakan scrypt (`N=32768, r=8, p=1`) dengan salt acak 16-byte dan hash 32-byte. File akun berada di:

```text
~/.zcalc/dashboard/auth.json
```

Pada sistem POSIX, direktori dibuat dengan permission `0700` dan file akun `0600`. Lima kegagalan login berturut-turut memicu lockout sementara 60 detik. Sesi dashboard hanya berlaku selama proses Z-CALC berjalan.

Login:

```text
calc-dashboard login
```

Setelah login, username dan password diminta. Input password tidak ditampilkan dan tidak disimpan ke readline history. Keluar dari sesi dashboard:

```text
calc-dashboard logout
```

Perubahan username/password pada akun yang sudah aktif mensyaratkan login terlebih dahulu.

## 3. Dashboard dan pengaturan

```text
calc-dashboard status
calc-dashboard settings
calc-dashboard set ai on
calc-dashboard set ai off
calc-dashboard set ai.provider openrouter
calc-dashboard set ai.model "provider/model-id"
calc-dashboard set ai.max_tokens 512
calc-dashboard set ai.timeout 60000
calc-dashboard set theme matrix
calc-dashboard set metrics off
calc-dashboard set metrics on
calc-dashboard set guardian.interval 10
calc-dashboard set module.fisika off
calc-dashboard set module.fisika on
calc-dashboard set plugin.calculator.solve off
calc-dashboard set plugin.calculator.solve on
```

Panel menampilkan:

- **Core Engine:** status integritas Guardian dan jumlah file core.
- **Modules:** jumlah modul aktif dan total; modul dapat diaktifkan/dinonaktifkan per sesi dan status tersimpan untuk restart berikutnya.
- **AI Brain:** status aktif, provider, model, dan status API key (nilai key tidak pernah ditampilkan).
- **Storage:** ketersediaan direktori data dan jumlah file.
- **Plugin / AI Tools:** status tool internal (misalnya `calculator.solve`); tool dapat diaktifkan/dinonaktifkan agar tidak dikirim ke provider dan tidak dapat dipanggil. Calc Dashboard tidak menyediakan instalasi atau pengelolaan plugin eksternal pihak ketiga; kontrol Plugin / AI Tools hanya berlaku untuk tool internal yang sudah terdaftar.
- **AI tokens:** prompt, completion, dan total token yang dilaporkan provider.
- **AI API traffic:** byte body request/response, jumlah request, kegagalan, dan latency rata-rata.
- **Local language telemetry:** jumlah input yang selesai secara lokal, klarifikasi lokal, input yang belum terselesaikan, AI fallback, dan kegagalan provider. Alasan lokal/fallback dibatasi pada kategori seperti `unknown_intent`, `unsupported_domain`, `ambiguous_input`, `parser_failure`, `missing_data`, `unit_mismatch`, dan `conflicting_values`.
- **Runtime:** RSS, heap, uptime, backup count, tema, dan Merkle root Guardian.

Traffic yang diukur adalah body request/response dari panggilan AI provider melalui Z-CALC. Ini **bukan** pengukuran semua trafik jaringan perangkat dan tidak memasukkan seluruh overhead header/TLS. Jumlah token hanya akurat ketika provider mengirim data usage.

Metrics disimpan lokal di `~/.zcalc/dashboard/metrics.json`, tanpa prompt, isi soal, response teks, atau API key. Metrik bahasa hanya menyimpan penghitung kategori dan waktu pembaruan; AI fallback ditautkan ke alasan terpilih tanpa menyimpan teks input. Logging metrics dapat dimatikan menggunakan `calc-dashboard set metrics off`. Modul dapat dikontrol dengan `calc-dashboard set module.<nama-file> on|off`; tool internal dapat dikontrol dengan `calc-dashboard set plugin.<tool-name> on|off`. Perubahan ini disimpan di Storage settings dan diterapkan lagi saat Z-CALC dimulai ulang.

## 4. Integrity, runtime watch, dan security log

Untuk menyiapkan baseline Guardian pertama kali, gunakan:

```text
guardian init
```

Calc Dashboard memanggil verifikasi Guardian saat menampilkan status. Manifest Guardian sekarang memuat Merkle root yang mengikat path, ukuran file, dan SHA-256 setiap file. Manifest yang ditandatangani tetap menjadi sumber keputusan integritas.

Pemantauan berkala:

```text
calc-dashboard watch
calc-dashboard watch 10
```

Interval default dapat diubah dengan `calc-dashboard set guardian.interval 10`. Tekan Ctrl+C untuk menghentikan watch tanpa menutup Z-CALC.

Event login, perubahan setting, peringatan Guardian, dan aktivitas backup dicatat di `~/.zcalc/dashboard/security-events.jsonl`. Log hanya menyimpan metadata yang diizinkan; bukan password, API key, prompt, atau isi soal.

```text
calc-dashboard security
```

## 5. Trusted Backup Manager

```text
calc-dashboard backup create
calc-dashboard backup list
calc-dashboard backup verify <backup-id>
calc-dashboard doctor --full
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
```

Backup menyalin source dan dokumentasi yang aman ke `~/.zcalc/dashboard/backups/`, lalu membuat manifest HMAC-SHA256 untuk mendeteksi perubahan backup. File `.env*`, key/certificate (`.pem`, `.key`, `.p12`, `.pfx`), runtime data `storage/data`, log, cache, `.git`, dan `node_modules` tidak disertakan.

Backup hanya dibuat, didaftar, dan diverifikasi. Calc Dashboard **tidak otomatis menimpa source code** saat restore. Sebelum memulihkan file, verifikasi backup dan tinjau file secara manual.

Kunci HMAC backup berada di `~/.zcalc/dashboard/backup-hmac.key` dengan permission `0600` pada POSIX. Simpan salinan offline jika backup perlu diverifikasi setelah pindah perangkat. Karena kunci dan backup berada pada akun/perangkat lokal yang sama secara default, mekanisme ini mendeteksi kerusakan/perubahan biasa tetapi tidak memberikan perlindungan penuh jika seluruh akun OS atau direktori dashboard telah diambil alih. Simpan backup dan key di media terpisah untuk threat model yang lebih kuat.

## 6. Batasan Calc Dashboard

- Dashboard bersifat CLI-only; GUI/web UI tidak disediakan oleh Calc Dashboard.
- Instalasi atau pengelolaan plugin eksternal pihak ketiga tidak dilakukan oleh dashboard; kontrol tool berlaku untuk AI tools internal yang terdaftar di tool registry.
- Runtime monitor memeriksa status Guardian dan statistik proses Node.js (memori/uptime), bukan seluruh aktivitas sistem operasi.
- Token usage bergantung pada metadata usage yang dikembalikan provider; provider yang tidak mengirim metadata tersebut tidak dapat memberikan hitungan token yang akurat.
- Trusted source backup tidak melakukan auto-restore; source tidak dipulihkan tanpa keputusan operator.
- Login Dashboard membatasi akses fitur di CLI, tetapi bukan pengganti keamanan akun OS atau enkripsi disk. Pengguna OS yang sama tetap dapat membaca file lokal yang hak aksesnya ia miliki.

## 7. Diagnostics dan user-data backup

`calc-dashboard doctor` memeriksa runtime Node.js, package version, data directory, schema database, hasil migrasi data lama, pemulihan database, module registry, language routing, backup directories, Integrity Guardian, dan status konfigurasi AI. File database dengan JSON rusak dikarantina dan salinan aslinya dipertahankan; permission/I/O error, ukuran berlebih, atau schema masa depan menghentikan startup tanpa menimpa file. Jika proses lain mengubah database setelah instance ini memuatnya, penulisan stale ditolak; mulai ulang Z-CALC untuk memuat state terbaru. Tambahkan `--full` untuk informasi memori, permission directory, dan jumlah backup lokal. Status `INFO` bukan kegagalan; Guardian yang belum diinisialisasi ditampilkan sebagai informasi.

User-data backup terpisah dari trusted source backup. File portable memakai schema `Z-CALC-USER-DATA`, checksum SHA-256 untuk mendeteksi kerusakan/perubahan, dan validasi database sebelum import. Field yang namanya mengindikasikan API key, password, secret, atau access/refresh token tidak dimasukkan. Checksum bukan tanda tangan digital dan tidak membuktikan asal file.

```text
calc-dashboard data backup
calc-dashboard data list
calc-dashboard data export ./zcalc-data.zcbak.json
calc-dashboard data preview ./zcalc-data.zcbak.json
calc-dashboard data verify ./zcalc-data.zcbak.json
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm
calc-dashboard data restore ./zcalc-data.zcbak.json --confirm --merge
```

Selalu jalankan `preview` atau `verify` sebelum restore. `restore` tanpa `--confirm` ditolak. Sebelum data diubah, Z-CALC membuat rollback snapshot otomatis. Mode default mengganti database; `--merge` mempertahankan key yang tidak ada pada file backup dan menimpa key yang disertakan file.

## 7.3.0 Interactive TUI Calc Dashboard

Rilis Z-CALC 7.3.0 menyertakan **Interactive TUI Control Center** sebagai mode terminal terpisah. Mode ini melengkapi perintah Calc Dashboard yang sudah ada dan tidak menggantikan CLI. Jalankan dari shell setelah akun operator dikonfigurasi:

```bash
node index.js calc-dashboard tui
```

TUI memerlukan terminal interaktif yang mendukung TTY dan raw mode. Akun dashboard harus sudah disiapkan melalui `setusn` dan `setpw`; proses login tetap dilakukan sebelum layar TUI dibuka. Perintah ini tidak dapat mengambil alih sesi readline yang sedang berjalan.

### Navigasi dua panel

- **Panel kiri — Navigation:** memilih satu dari sembilan halaman: Overview, Scientific Engine, Electronics Lab, AI & Language, Database Manager, Module Manager, System Monitoring, Security, dan Settings.
- **Panel kanan — Controls:** menampilkan data atau kontrol yang sesuai dengan halaman yang sudah dikonfirmasi. Perpindahan kursor di panel kiri tidak mengubah konteks panel kanan sampai pengguna menekan `Enter`.
- Pada terminal dengan lebar di bawah 76 kolom, renderer beralih ke tata letak ringkas vertikal. Pada terminal yang lebih lebar, navigasi dan konten ditampilkan berdampingan.

| Tombol | Fungsi |
| --- | --- |
| `↑` / `↓` | Memilih halaman di panel kiri; di panel kanan memilih kontrol yang tersedia atau menggulir informasi. |
| `Enter` | Mengonfirmasi halaman terpilih, memuat konteksnya ke panel kanan, lalu memindahkan fokus ke kanan. |
| `←` / `Esc` | Mengembalikan fokus ke panel navigasi tanpa menghapus pilihan halaman. |
| `→` | Memindahkan fokus ke panel kanan tanpa mengonfirmasi halaman lain. |
| `Space` | Menjalankan toggle ON/OFF hanya pada baris yang menyediakan kontrol toggle. |
| `Tab` | Alternatif untuk berpindah fokus antar-panel. |
| `1`–`9` | Memindahkan sorotan pilihan panel kiri; halaman baru tetap memerlukan konfirmasi `Enter`. |
| `R` | Memuat ulang halaman yang sedang aktif. |
| `Q` | Keluar dari TUI dan memulihkan keadaan terminal. |

Posisi halaman yang terakhir disorot tetap dipertahankan saat fokus kembali ke panel kiri. Posisi kontrol juga dipertahankan per halaman selama sesi TUI yang sama; state navigasi ini tidak disimpan sebagai konfigurasi lintas-restart.

### Kontrol yang tersedia

Kontrol interaktif hanya ditampilkan jika sudah memiliki jalur konfigurasi resmi:

- **AI & Language:** toggle AI Brain dan masing-masing AI tool internal yang terdaftar. Perubahan menggunakan `CalcDashboard.setSetting()` dan registry tool.
- **Module Manager:** toggle status modul. Perubahan menggunakan `CalcDashboard.setSetting()`, menyimpan daftar modul nonaktif, memperbarui registry aktif, dan mencatat security audit. Layanan menolak perubahan yang akan menonaktifkan seluruh modul.
- **Settings:** toggle Metrics melalui layanan pengaturan yang sama. Status tersimpan pada Storage settings dan diterapkan kembali ketika aplikasi dimulai ulang.

Halaman Overview, Scientific Engine, Electronics Lab, Database Manager, System Monitoring, dan Security menyajikan informasi sesuai data atau kemampuan yang tersedia. Informasi provider/model AI pada halaman konfigurasi tidak berarti tersedia editor teks langsung di TUI; perubahan nilai tersebut tetap dilakukan melalui perintah CLI yang tervalidasi. API key tidak ditampilkan sebagai teks, dan operasi autentikasi maupun pemulihan data tetap menggunakan alur CLI yang dilindungi.

### Lifecycle dan batasan

Controller terminal menangani raw mode, visibilitas kursor, alternate screen, resize, sinyal keluar, dan pemulihan terminal ketika proses berakhir atau terjadi kegagalan render. Data halaman dimuat ulang secara asinkron; tombol keluar tetap diproses ketika pemuatan berlangsung dan hasil pemuatan yang terlambat tidak boleh menulis ke terminal setelah TUI ditutup.

TUI merupakan bagian dari source/package 7.3.0 dan memerlukan Node.js 22 atau lebih baru. Automated tests mencakup pseudo-terminal, key handling, layout responsif, dan pemulihan terminal. Pengujian langsung pada Android/Termux serta terminal desktop tetap diperlukan karena perilaku TTY, raw mode, dan input keyboard bergantung pada lingkungan.
