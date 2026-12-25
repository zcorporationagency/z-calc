# Z-CALC README screenshot assets

> Catatan 7.6.0: sebagian besar gambar diambil pada Z-CALC 7.3.0, jadi tampilan dan nomor versi di gambar bisa berbeda dari rilis sekarang.

Folder ini berisi 48 screenshot terminal untuk README Z-CALC 7.3.0. Gambar berasal dari eksekusi nyata (bukan mockup fitur) pada Node.js v18.20.4. Karena CLI `index.js` mensyaratkan Node.js >= 22, screenshot CLI `--help` merekam pesan penolakan runtime yang asli, sedangkan banner dan lima tema startup diambil langsung dari `config/theme.js` tanpa mengubah kode proyek.

| File | Letak di README | Fitur | Perintah / sumber capture |
|---|---|---|---|
| `img/screenshots/01_startup_neon.png` | Tampilan Startup dan Tema | Tampilan Startup - Tema NEON (default) | `node index.js` |
| `img/screenshots/02_startup_mono.png` | Tampilan Startup dan Tema | Tampilan Startup - Tema MONO | `node index.js  # theme mono` |
| `img/screenshots/03_startup_matrix.png` | Tampilan Startup dan Tema | Tampilan Startup - Tema MATRIX | `node index.js  # theme matrix` |
| `img/screenshots/04_startup_sunset.png` | Tampilan Startup dan Tema | Tampilan Startup - Tema SUNSET | `node index.js  # theme sunset` |
| `img/screenshots/05_startup_halloween.png` | Tampilan Startup dan Tema | Tampilan Startup - Tema HALLOWEEN | `node index.js  # theme halloween` |
| `img/screenshots/06_startup_ascii_fallback.png` | Tampilan Startup dan Tema | Tampilan Startup - Mode ASCII Fallback | `node index.js --ascii` |
| `img/screenshots/07_cli_node_version_check.png` | Persyaratan Sistem | CLI --help (cek runtime Node.js) | `node index.js --help` |
| `img/screenshots/08_aritmatika_pangkat_akar.png` | Modul `aritmatika` dan `pangkat_akar` | Modul: aritmatika & pangkat_akar | `node -e "/* aritmatika & pangkat_akar */"` |
| `img/screenshots/09_aljabar_sistem_persamaan.png` | Modul `aljabar` | Modul: aljabar (linear, kuadrat, SPLTV) | `node -e "/* aljabar */"` |
| `img/screenshots/10_trigonometri_logaritma.png` | Modul `trigonometri` dan `logaritma` | Modul: trigonometri & logaritma | `node -e "/* trigonometri & logaritma */"` |
| `img/screenshots/11_bilangan_diskrit.png` | Modul `bilangan` dan `matematika_diskrit` | Modul: bilangan & matematika_diskrit | `node -e "/* bilangan & matematika_diskrit */"` |
| `img/screenshots/12_geometri_2d_3d.png` | Modul `geometri_2d` dan `geometri_3d` | Modul: geometri_2d & geometri_3d | `node -e "/* geometri_2d & geometri_3d */"` |
| `img/screenshots/13_matriks_statistik.png` | Modul `matriks` dan `statistik` | Modul: matriks & statistik | `node -e "/* matriks & statistik */"` |
| `img/screenshots/14_probabilitas_symbolic.png` | Modul `probabilitas` dan `symbolic` | Modul: probabilitas & symbolic | `node -e "/* probabilitas & symbolic */"` |
| `img/screenshots/15_fungsi_dan_tabel.png` | Fungsi pengguna dan modul `tabel` | Fungsi Pengguna & Modul: tabel | `node -e "/* fungsi pengguna & tabel */"` |
| `img/screenshots/16_kalkulus_lengkap.png` | Modul `kalkulus` | Modul: kalkulus (implisit, integral, limit, ODE) | `node -e "/* kalkulus */"` |
| `img/screenshots/17_graphing_ascii_plot.png` | Modul `graphing` | Modul: graphing (plot Cartesian ASCII) | `node -e "/* graphing: plot x^2 */"` |
| `img/screenshots/18_fisika.png` | Modul `fisika` | Modul: fisika (kecepatan, gaya, proyektil) | `node -e "/* fisika */"` |
| `img/screenshots/19_elektronika.png` | Modul `elektronika` | Modul: elektronika (Ohm, daya, pembagi tegangan) | `node -e "/* elektronika */"` |
| `img/screenshots/20_keuangan_konversi_tanggal.png` | Modul `keuangan`, `konversi`, dan `tanggal` | Modul: keuangan, konversi & tanggal | `node -e "/* keuangan, konversi & tanggal */"` |
| `img/screenshots/21_soal_cerita_en_id.png` | Modul `soal` | Modul: soal (EN/ID natural language) | `node -e "/* soal cerita EN/ID */"` |
| `img/screenshots/22_bahasa_dan_isolasi_sesi.png` | Bahasa dan Format Angka | Router Bahasa & Isolasi Sesi | `node -e "/* isolasi sesi & lang=en */"` |
| `img/screenshots/23_calculation_experience_2.png` | Calculation Experience 2.0 | Calculation Experience 2.0 (8 tahap) | `node -e "/* run.experience 8 tahap */"` |
| `img/screenshots/24_hash_dan_hmac.png` | Hash dan Integritas | Hash & Integritas (SHA-256, SHA-512, HMAC) | `node -e "/* utils/hash.js */"` |
| `img/screenshots/25_integrity_guardian.png` | Integrity Guardian | Integrity Guardian (scanTree & info) | `node -e "/* integrity/guardian.js */"` |
| `img/screenshots/26_calc_dashboard_status.png` | Calc Dashboard | Calc Dashboard (modul & runtime status) | `node -e "/* dashboard/index.js */"` |
| `img/screenshots/27_batch_file_soal_part1.png` | Mode file soal | Batch bench/contoh/soal_matematika.txt | `node -e "/* batch soal_matematika.txt */"` |
| `img/screenshots/28_batch_file_soal_part2.png` | Mode file soal | Batch bench/contoh/soal_matematika.txt | `node -e "/* batch soal_matematika.txt */"` |
| `img/screenshots/29_check_syntax.png` | Contoh hasil quality gate | Quality Gate: check-syntax.js | `node tools/check-syntax.js` |
| `img/screenshots/30_test_smoke.png` | Contoh hasil quality gate | Pengujian: test/smoke.js | `node test/smoke.js` |
| `img/screenshots/31_bench_english_nl.png` | Contoh hasil quality gate | Benchmark: english_natural_language | `node tools/bench.js --file english_natural_language` |
| `img/screenshots/32_test_golden.png` | Contoh hasil quality gate | Pengujian Golden: tools/golden.js | `node tools/golden.js` |
| `img/screenshots/33_guardian_init.png` | Contoh Guardian langkah demi langkah | Guardian: Init (Ed25519 + Merkle Root) | `node index.js guardian init` |
| `img/screenshots/34_guardian_status.png` | Contoh Guardian langkah demi langkah | Guardian: Status | `node index.js guardian status` |
| `img/screenshots/35_guardian_verify_ok.png` | Contoh Guardian langkah demi langkah | Guardian: Verify (VALID) | `node index.js guardian verify` |
| `img/screenshots/36_guardian_verify_json.png` | Contoh Guardian langkah demi langkah | Guardian: Verify (--json) | `node index.js guardian verify --json` |
| `img/screenshots/37_guardian_tamper_detected.png` | Contoh Guardian langkah demi langkah | Guardian: Deteksi Tamper File | `node index.js guardian verify` |
| `img/screenshots/38_tui_overview.png` | 1. Overview | Calc Dashboard TUI: 1. Overview (Guardian MODIFIED, setelah tamper) | `calc-dashboard tui [overview]` |
| `img/screenshots/39_tui_science.png` | 2. Scientific Engine | Calc Dashboard TUI: 2. Scientific Engine | `calc-dashboard tui [science]` |
| `img/screenshots/40_tui_electronics.png` | 3. Electronics Lab | Calc Dashboard TUI: 3. Electronics Lab | `calc-dashboard tui [electronics]` |
| `img/screenshots/41_tui_ai_language.png` | 4. AI & Language | Calc Dashboard TUI: 4. AI & Language | `calc-dashboard tui [ai]` |
| `img/screenshots/42_tui_database.png` | 5. Database Manager | Calc Dashboard TUI: 5. Database Manager | `calc-dashboard tui [database]` |
| `img/screenshots/43_tui_modules.png` | 6. Module Manager | Calc Dashboard TUI: 6. Module Manager | `calc-dashboard tui [modules]` |
| `img/screenshots/44_tui_monitoring.png` | 7. System Monitoring | Calc Dashboard TUI: 7. System Monitoring | `calc-dashboard tui [monitoring]` |
| `img/screenshots/45_tui_security.png` | 8. Security | Calc Dashboard TUI: 8. Security (Guardian MODIFIED, setelah tamper) | `calc-dashboard tui [security]` |
| `img/screenshots/46_tui_settings.png` | 9. Settings | Calc Dashboard TUI: 9. Settings | `calc-dashboard tui [settings]` |
| `img/screenshots/47_tui_overview_valid.png` | 1. Overview | Calc Dashboard TUI: 1. Overview (Guardian VALID, sebelum tamper) | `calc-dashboard tui [overview]` |
| `img/screenshots/48_tui_security_valid.png` | 8. Security | Calc Dashboard TUI: 8. Security (Guardian VALID, sebelum tamper) | `calc-dashboard tui [security]` |

## Catatan penting tentang isi screenshot

Screenshot modul, Guardian, dan TUI adalah **pengujian terfokus per modul/fitur** untuk membuktikan setiap bagian bekerja, bukan alur pemakaian sehari-hari. Pemakaian normal cukup membuka `node index.js` dan mengetik soal di prompt `π>`. Screenshot Guardian dan TUI dijalankan pada salinan demo terisolasi.

## Fitur yang belum punya screenshot

| Fitur | Alasan |
|---|---|
| AI Brain (`ai on` / `ai test`) | Membutuhkan internet dan API key provider eksternal. |
| Easter egg animasi | Membutuhkan terminal interaktif (TTY) dan Node.js >= 22. |
| Layer 07 (adapters dan integrations) | Dikecualikan; fitur ini ditujukan untuk developer. |

## Aturan pemeliharaan

- Pertahankan nama file dan path yang sama dengan referensi Markdown di README.
- Jika screenshot diambil ulang, gunakan source dan perintah yang terdokumentasi, jangan mengganti output dengan gambar ilustratif.
- Jangan menampilkan API key, password, token, data pribadi, path home pengguna, atau isi database nyata.
- Setelah mengganti nama atau memindahkan gambar, perbarui README dan tabel ini dalam perubahan yang sama.
