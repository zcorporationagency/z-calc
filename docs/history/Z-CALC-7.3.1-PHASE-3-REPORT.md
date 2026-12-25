# Z-CALC 7.3.1 — Fase 3: Expression Analyzer

Tanggal pengerjaan: 20 Desember 2026
Basis kerja: `z-calc-phase1-2-cleanup.zip` (checkpoint setelah Fase 1 dan 2)
Runtime verifikasi: Node.js v22.16.0
Versi package: tetap 7.3.0; version bump ditunda sampai Fase 6.

## 1. Tujuan

Mengubah peran `utils/symbolic.js` yang tidak memiliki pemanggil internal menjadi utilitas analisis struktur ekspresi. Fitur baru diberi nama `utils/expression_analyzer.js`.

Analyzer dimaksudkan untuk memahami bentuk ekspresi sebelum nantinya digunakan reasoning atau solver. Ia tidak menghitung ulang hasil kalkulasi dan tidak mengambil alih pekerjaan symbolic calculus engine.

## 2. Keputusan arsitektur

Analyzer tidak membuat parser, AST, evaluator, polynomial engine, atau symbolic calculus engine baru.

| Komponen | Tanggung jawab |
|---|---|
| `core/expr-parser.js` | Parsing input ke AST kanonis |
| `core/ast.js` | Bentuk dan traversal AST |
| `core/engines/polynomial.js` | Ekstraksi koefisien polinomial univariat |
| `core/engines/symbolic.js` | Simplifikasi, turunan, integral, ekspansi, dan faktorisasi |
| `utils/expression_analyzer.js` | Klasifikasi dan analisis struktur ekspresi |

Pemeriksaan referensi source tidak menemukan pemanggil internal `utils/symbolic.js`. File lama juga bukan bagian dari `package.json` public export map. Implementasi lamanya berisi operasi evaluasi, simplifikasi, turunan, integral, printer, dan konversi polinomial yang tumpang tindih dengan parser/engine kanonis. Karena itu file tersebut dihapus setelah digantikan analyzer.

File `core/engines/symbolic.js` dan `modules/symbolic.js` tetap dipertahankan karena keduanya masih merupakan bagian dari jalur kalkulasi simbolik aktif.

## 3. Fitur yang diterapkan

- Menerima source string atau AST kanonis.
- Mengidentifikasi variabel dan konstanta bawaan `pi`, `e`, dan `tau`.
- Menghitung jumlah node AST, kedalaman, tipe node, serta operator.
- Mengidentifikasi function call dan jumlah pemanggilannya.
- Memecah suku penjumlahan/pengurangan tingkat atas sambil menjaga tanda.
- Mengidentifikasi polinomial konstan, linear, kuadrat, dan derajat lebih tinggi.
- Mengambil koefisien polinomial univariat dalam urutan pangkat menaik (konstanta lebih dahulu).
- Mengenali bentuk polinomial multivariabel secara struktural tanpa mengklaim koefisien atau derajat total yang belum dihitung.
- Mengklasifikasikan bentuk rasional, eksponensial, variable-power, fungsi aljabar, fungsi transendental, persamaan, perbandingan, dan matriks.
- Memberlakukan batas panjang input, jumlah node, kedalaman AST, dan batas derajat polinomial.
- Menolak AST dengan tipe tak dikenal atau siklus.

## 4. Contoh hasil

Input:

```js
const Analyzer = require('./utils/expression_analyzer');
const result = Analyzer.analyze('3*x^2 + 5*x - 7');
```

Hasil utama:

```js
{
  kind: 'quadratic',
  variables: ['x'],
  polynomial: {
    isPolynomial: true,
    classification: 'quadratic',
    variable: 'x',
    degree: 2,
    coefficients: [-7, 5, 3],
    coefficientOrder: 'ascending',
    leadingCoefficient: 3,
    constantTerm: -7
  }
}
```

Contoh klasifikasi lain yang diuji:

| Input | Klasifikasi |
|---|---|
| `2*x + 1` | `linear` |
| `x - x` | `zero` |
| `x*y + 1` | `multivariate-polynomial` |
| `1/(x+1)` | `rational` |
| `x^(-2)` | `rational` |
| `2^x` | `exponential` |
| `x^y` | `variable-power` |
| `sqrt(x)` | `algebraic-function` |
| `sin(x)` | `transcendental` |
| `x^2 = 4` | `equation` |
| `[[1,2],[3,4]]` | `matrix` |

## 5. File yang berubah pada Fase 3

| Path | Tindakan |
|---|---|
| `utils/symbolic.js` | Dihapus setelah pemeriksaan referensi internal dan public export map |
| `utils/expression_analyzer.js` | Baru; implementasi Expression Analyzer |
| `test/unit/expression-analyzer.test.js` | Baru; tes unit analyzer |
| `docs/EXPRESSION-ANALYZER.md` | Baru; kontrak dan batas fitur |
| `docs/history/Z-CALC-7.3.1-PHASE-3-REPORT.md` | Baru; laporan fase |

Tidak ada file solver, entry point, aset gambar, dataset, package export, atau pipeline yang diubah pada Fase 3. `index.js` root tetap tidak berubah.

## 6. Batasan yang disengaja

- Analyzer belum dihubungkan ke `core/pipeline.js`, reasoning, atau solver. Integrasi tersebut masuk Fase 4 setelah API mandiri ini stabil.
- Untuk polinomial multivariabel, analyzer hanya memastikan bentuk polinomial secara struktural. Koefisien multivariabel dan derajat total eksak belum diekspansi.
- Ekspresi yang mengandung fungsi atau satuan belum diklasifikasikan sebagai polinomial pada iterasi pertama.
- Analyzer merupakan utilitas internal; tidak ditambahkan ke `package.json` public exports.
- Tidak ada dependensi runtime baru.

## 7. Verifikasi akhir Fase 3

Semua pemeriksaan di bawah dijalankan pada working tree akhir Fase 3.

| Pemeriksaan | Hasil |
|---|---:|
| `npm test` | 96/96 lulus (termasuk legacy smoke 77-case) |
| `node test/run.js unit` | 46/46 lulus |
| `node test/run.js stress` | 3/3 lulus |
| `npm run check:syntax` | 238/238 JavaScript files lulus |
| `npm run quality:check` | 6/6 tahap lulus |
| Carried-forward correctness corpus | 8/8 lulus |
| Quick benchmark dalam quality gate | 1.485/1.485 lulus |
| `npm run release:check` | Lulus |
| `npm run test:package` | Lulus; CommonJS, ESM, adapters, LLM bridge, CLI |
| Package audit | 237 file; 5.220,1 KiB unpacked |
| `git diff --check` | Lulus |

Tidak ada kegagalan regression yang ditemukan. Package version tetap 7.3.0 dan tidak ada commit, tag, atau push yang dibuat.

## 8. Status menuju Fase 4

Expression Analyzer kini tersedia sebagai modul internal mandiri dengan tes unit sendiri. Fase 4 dapat mulai menghubungkan metadata hasil analisis ke reasoning dan solver secara selektif. Pipeline lama harus tetap menjadi fallback, dan semua jalur kalkulasi yang ada harus tetap lulus regression.
