# Z-CALC 7.3.1 — Fase 4: Controlled Integration

Tanggal pengerjaan: 20 Desember 2026
Basis kerja: checkpoint `z-calc-phase3-expression-analyzer.zip` setelah Fase 1–3
Runtime verifikasi: Node.js v22.16.0
Versi package: tetap 7.3.0; version bump dan release final ditunda sampai Fase 6.

## 1. Tujuan

Menghubungkan Expression Analyzer dengan pipeline, hasil solver yang relevan, dan reasoning tanpa mengubah cara solver menghitung atau cara router memilih modul.

## 2. Keputusan integrasi

- Pipeline hanya menganalisis AST yang sudah berhasil dibuat oleh `core/expr-parser.js`.
- AST yang sama diteruskan ke analyzer; tidak ada parsing ulang.
- Analisis bersifat advisory dan fail-open. Jika analyzer gagal, menolak AST, atau tidak tersedia, kalkulasi tetap memakai jalur lama.
- Metadata hanya ditambahkan untuk struktur yang informatif: ekspresi bervariabel, pemanggilan fungsi, satuan, relasi, atau matriks. Operasi aritmetika angka biasa tidak memperoleh metadata tambahan.
- Solver tetap menjadi satu-satunya otoritas hasil kalkulasi. Untuk solver domain, metadata ditempel setelah solver mengembalikan hasil.
- Tidak ada perubahan pada router, algoritma solver, parser, evaluator, public API, atau package export map.

## 3. Perubahan implementasi

| File | Perubahan |
|---|---|
| `utils/expression_analyzer.js` | Menambahkan `summarize()` untuk ringkasan struktural yang aman dipakai reasoning. |
| `core/pipeline.js` | Menambahkan analisis AST opsional, metadata pada hasil canonical dan solver domain, serta jalur fail-open. |
| `reasoning/explainer.js` | Menampilkan bentuk ekspresi dan koefisien polinomial jika metadata tersedia. |
| `reasoning/calculation_experience.js` | Menambahkan ringkasan struktur ekspresi pada bagian problem recognition, tanpa mengubah bentuk/schema bagian pengalaman. |
| `test/unit/expression-analyzer-integration.test.js` | Tes jalur canonical, solver aljabar, reasoning, metadata selektif, dan fail-open. |
| `docs/EXPRESSION-ANALYZER.md` | Memperbarui batasan dan kontrak integrasi Fase 4. |
| `docs/history/Z-CALC-7.3.1-PHASE-4-REPORT.md` | Laporan fase ini. |

## 4. Contoh perilaku

### Jalur canonical

Input: `x = 3`, lalu `x^2 + 2*x`.

- Evaluator canonical menghasilkan `15` seperti sebelumnya.
- Analyzer menyatakan bentuk `polinomial kuadrat`, variabel `x`, derajat `2`.
- Koefisien struktural adalah `[0, 2, 1]` dalam urutan pangkat menaik.
- Metadata tersedia di `run.expressionAnalysis`, `run.final.expressionAnalysis`, dan hasil segmen yang relevan.
- Reasoning dan calculation experience menampilkan ringkasannya.

### Jalur solver domain

Input: `x^2 = 9`.

- Router/solver aljabar lama tetap menangani persamaan.
- Hasil solver tetap `3`.
- Analyzer menambahkan klasifikasi `equation` dan koefisien residu `[-9, 0, 1]`.
- Tidak ada algoritma solver yang membaca atau bergantung pada metadata tersebut.

### Input biasa

Input: `2 + 3`.

- Hasil tetap `5`.
- Tidak ada metadata analisis yang ditempel karena struktur tidak membutuhkan keterangan tambahan.

### Kegagalan analyzer

Tes sengaja mengganti `analyze()` agar melempar error. Ekspresi canonical dan persamaan yang ditangani solver aljabar tetap berhasil dihitung; metadata tidak dibuat-buat.

## 5. Kompatibilitas dan batasan

- `index.js` root tetap tidak berubah.
- `lib/`, `layer7/`, `modules/`, dan `core/engines/` tidak dipindahkan.
- `utils/expression_analyzer.js` tetap utilitas internal, bukan public package export.
- Assignment yang ditangani lebih awal dan input natural-language yang tidak dapat diparse oleh parser canonical tidak memperoleh metadata analyzer pada fase ini.
- Analyzer tidak memilih solver, tidak mengubah input solver, tidak memverifikasi jawaban, dan tidak mengimplementasikan operasi kalkulus.
- Tidak ada dependensi runtime baru.
- Package version tetap `7.3.0`.

## 6. Verifikasi akhir

Seluruh pemeriksaan dijalankan pada working tree Fase 4.

| Pemeriksaan | Hasil |
|---|---:|
| `npm test` | 97/97 lulus (termasuk legacy smoke 77-case) |
| `node test/run.js unit` | 47/47 lulus |
| `npm run check:syntax` | 239/239 file JavaScript lulus |
| `npm run bench:quick` | 2.357/2.357 lulus; akurasi 100% |
| `npm run quality:check` | 6/6 tahap lulus |
| Correctness corpus dalam quality gate | 8/8 lulus |
| Quick benchmark dalam quality gate | 1.485/1.485 lulus |
| `npm run release:check` | Lulus; 237 file package, 5.227,7 KiB unpacked |
| `npm run test:package` | Lulus; CommonJS, ESM, adapters, LLM bridge, CLI |
| `git diff --check` | Lulus |

## 7. Status menuju Fase 5

Fase 4 selesai. Expression Analyzer kini dapat memberikan konteks struktural ke hasil solver yang relevan dan ke reasoning, tetapi tidak mengambil alih pemrosesan kalkulasi.

Fase 5 dapat berfokus pada penyelarasan dokumentasi arsitektur, QA lintas jalur, audit output/kompatibilitas, dan pengujian batas analyzer sebelum Fase 6 menyiapkan release final.

Tidak ada commit, tag, push, atau version bump yang dilakukan.
