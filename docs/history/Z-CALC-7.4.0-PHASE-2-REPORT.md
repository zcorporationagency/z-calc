# Z-CALC 7.4.0 — Phase 2 Verifier & Mathematical Reliability

**Tanggal:** 21 Desember 2026
**Basis:** checkpoint Phase 0–1, source baseline `7.3.1`
**Fokus:** bukti kelengkapan himpunan akar polinomial real dan persamaan trigonometri satu periode.

## Ringkasan

Phase 2 memperkuat verifier independen tanpa mengubah kontrak umum hasil solver. Verifier sekarang memiliki dua jalur bukti tambahan:

1. **Polinomial koefisien rasional derajat 3–8:** koefisien dibaca dari AST dan dipertahankan sebagai rasional eksak berbasis `BigInt`. Bagian square-free menghilangkan multiplicity tanpa menghilangkan akar berbeda. Sturm sequence menghitung jumlah akar real berbeda pada batas Cauchy, kemudian isolasi interval rasional menghasilkan interval terpisah untuk setiap akar.
2. **Persamaan `sin x = c`, `cos x = c`, dan `tan x = c`:** solusi analitik diverifikasi untuk satu periode derajat `[0°, 360°)`, ketika argumen fungsi tepat berupa variabel dan sisi lainnya berupa konstanta skalar yang dapat dievaluasi secara independen.

Pemeriksaan substitusi ke persamaan asli tetap wajib. Kecocokan jumlah dan posisi akar terhadap referensi independen juga diwajibkan sebelum status `VERIFIED` diberikan.

## Perubahan source

- `core/engines/polynomial_completeness.js` — parser polinomial AST → koefisien rasional eksak, square-free reduction, Sturm sequence, penghitungan akar, dan isolasi interval.
- `core/engines/reference_constants.js` — evaluator terbatas untuk AST konstanta skalar; tidak mengizinkan variabel, unit, atau pemanggilan fungsi yang tidak di-whitelist.
- `core/engines/independent_verifier.js` — integrasi bukti Sturm dan solusi trig analitik untuk verifikasi himpunan akar, termasuk kasus daftar akar kosong.
- `test/unit/polynomial-completeness.test.js` — regression tests khusus Phase 2.
- `test/unit/phase2-3-upgrade.test.js` — ekspektasi kasus polinomial tingkat tinggi diperbarui berdasarkan bukti independen.

## Batas jaminan yang disengaja

### Polinomial

- Jaminan kelengkapan mencakup **semua akar real berbeda** dari polinomial berkoefisien rasional/decimal yang bisa direpresentasikan AST, dengan derajat 3 sampai 8.
- Akar berulang dihitung satu kali dalam himpunan akar real berbeda.
- Implementasi memakai batas sumber daya: derajat maksimum 8, batas nilai pencarian akar, panjang koefisien rasional, kedalaman isolasi, dan jumlah node isolasi.
- Persamaan yang tidak dapat diparse sebagai polinomial rasional, derajat di luar rentang, fungsi rasional dengan penyebut variabel, atau kasus yang melampaui batas sumber daya **tidak dipromosikan**. Verifier kembali ke perilaku konservatif dan dapat mempertahankan `PARTIAL`.
- Bukti ini bukan bukti kelengkapan akar kompleks. Cakupannya adalah himpunan akar **real**.
- Persamaan linear/kuadrat tetap memakai jalur referensi tertutup yang sudah ada; tidak perlu menjalankan Sturm.

### Trigonometri

- Jaminan hanya untuk `sin x = c`, `cos x = c`, dan `tan x = c` dengan `x` sebagai argumen langsung dan `c` konstanta skalar.
- Domain yang dibuktikan adalah satu periode derajat setengah terbuka `[0°, 360°)`, sesuai kontrak solver yang menampilkan satu putaran.
- Bentuk `sin(2*x)`, argumen majemuk lain, mode radian, atau konstanta yang tidak dapat dievaluasi secara aman tetap di luar cakupan bukti dan tidak dinaikkan menjadi `VERIFIED`.
- Solusi trig periodik di luar satu periode tidak diklaim telah dienumerasi.

### Toleransi numerik

- Kandidat akar numerik tetap diuji melalui substitusi ke persamaan asli menggunakan toleransi absolut yang diberikan konteks verifier.
- Perbandingan kandidat dengan akar referensi memakai toleransi relatif default `1e-5` agar kandidat numerik yang ditampilkan dengan presisi terbatas, seperti `1.002999` untuk akar `1.003`, dapat dibandingkan secara wajar.
- Toleransi kandidat tidak menggantikan uji substitusi dan tidak dapat mengubah himpunan akar yang jumlahnya tidak cocok menjadi lulus.

## Kasus baseline `PARTIAL`

Tiga kasus yang sebelumnya `PARTIAL` sekarang mempunyai bukti kelengkapan sesuai ruang lingkupnya:

| Kasus | Bukti baru | Status |
|---|---|---|
| `x^3-6x^2+11x-6=0` | Sturm mengisolasi 3 akar real berbeda: 1, 2, 3 | `VERIFIED` |
| `(x-1.003)^2*(x+2)*(x-3)=0` | Square-free reduction + Sturm mengisolasi 3 akar real berbeda; akar berulang hanya dihitung sekali | `VERIFIED` |
| `sin x=0.5` | Solusi analitik dalam `[0°,360°)`: 30° dan 150° | `VERIFIED` |

Jika solver menghilangkan salah satu akar yang dibuktikan referensi, verifier menghasilkan `FAILED`; status keberhasilan tidak diberikan hanya karena akar yang tersisa lolos substitusi.

## Hasil audit seluruh korpus

Audit dijalankan pada **16.269 input**: 16.128 record dataset dan 141 golden cases. Karena runner audit penuh dalam satu orkestrasi melampaui batas waktu runtime kerja, seluruh korpus dijalankan sebagai 18 rentang CLI independen yang tidak tumpang tindih; JSON hasil tiap rentang kemudian digabung dan jumlah input diverifikasi kembali.

| Status | Phase 1 | Phase 2 |
|---|---:|---:|
| `VERIFIED` | 16.145 | **16.148** |
| `EXPECTED-ERROR` | 70 | 70 |
| `CALCULATION_OK` | 45 | 45 |
| `NOT_APPLICABLE` | 6 | 6 |
| `PARTIAL` | 3 | **0** |
| Status fatal | 0 | **0** |
| Total input | 16.269 | **16.269** |

Hasil gabungan Phase 2: `16.148 VERIFIED`, `70 EXPECTED-ERROR`, `45 CALCULATION_OK`, `6 NOT_APPLICABLE`, `0 PARTIAL`. Tidak ditemukan `FAILED`, `INCOMPLETE`, `APPROXIMATE`, `TANPA-VERIFIKASI`, `UNEXPECTED-ERROR`, atau `EXPECTED-ERROR-MISSED`.

**Catatan eksekusi:** hasil audit penuh berasal dari 18 proses/rentang terisolasi, bukan klaim bahwa satu pemanggilan `npm run audit` selesai di lingkungan kerja ini. Pemanggilan orkestrasi penuh masih melewati batas runtime, sementara tiap rentang CLI yang menjadi dasar gabungan telah selesai dan hasil jumlahnya cocok tepat dengan 16.269 input.

## QA Phase 2

| Pemeriksaan | Hasil |
|---|---:|
| Unit | 54/54 lulus |
| Verification | 2/2 lulus |
| Engines | 8/8 lulus |
| Integration | 10/10 lulus |
| Modules | 24/24 lulus |
| Security | 2/2 lulus |
| Stress | 3/3 lulus |
| Quality | 1/1 lulus |
| Syntax | 249/249 lulus |
| Golden | 141/141 lulus |
| Dataset validation | 16.128 record, 1.515 pola valid |
| Package consumer smoke | 244 file; CommonJS, ESM, adapters, LLM bridge, CLI lulus |

`npm run release:check` dijalankan sebelum checkpoint dan berhenti hanya pada pemeriksaan working tree/index yang masih memiliki perubahan Phase 2. Pemeriksaan ini diulang setelah commit pada branch bersih.

## Acceptance & keputusan

- [x] Verifier mempunyai jalur independen kelengkapan akar polinomial real derajat 3–8.
- [x] Akar berulang ditangani melalui square-free reduction.
- [x] Interval isolasi dan root count disertakan dalam metadata verifier.
- [x] Persamaan trig sederhana diverifikasi dalam satu periode derajat.
- [x] Akar yang hilang menghasilkan kegagalan verifikasi.
- [x] Kasus di luar cakupan tetap konservatif; tidak dipromosikan tanpa bukti.
- [x] Semua 3 kasus baseline `PARTIAL` diselesaikan dengan bukti yang sesuai.
- [x] Full corpus 16.269 input diperiksa melalui rentang terisolasi dan tidak memiliki status fatal.
- [x] Seluruh test groups dan package consumer smoke lulus.

**Keputusan:** Phase 2 selesai untuk ruang lingkup yang dijelaskan di atas. Kompleks-root completeness, polynomial degree di atas 8, persamaan rasional/fungsional umum, serta trigonometri radian/argumen majemuk tetap menjadi batas yang belum diklaim selesai.
