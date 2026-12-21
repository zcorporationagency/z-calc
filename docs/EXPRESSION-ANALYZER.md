# Expression Analyzer

`utils/expression_analyzer.js` menyediakan analisis struktur ekspresi matematika. Modul ini merupakan utility internal dan **bukan** bagian dari public package export map.

## 1. Tanggung jawab dan non-goals

Analyzer mengidentifikasi bentuk dan fitur sebuah AST. Analyzer tidak menghitung nilai ekspresi, memilih solver, menyelesaikan persamaan, atau menjalankan kalkulus simbolik.

Komponen yang digunakan kembali:

- `core/expr-parser.js` dan `core/ast.js` untuk parser kanonis dan representasi AST.
- `core/engines/polynomial.js` untuk ekstraksi koefisien polinomial satu variabel.
- `core/engines/symbolic.js` tetap menjadi engine operasi simbolik seperti simplify, derivative, integral, expansion, dan factorization.

Tidak ada parser atau calculus engine kedua di dalam Analyzer.

## 2. Pemakaian internal

```js
const Analyzer = require('./utils/expression_analyzer');

const result = Analyzer.analyze('3*x^2 + 5*x - 7');
console.log(result.kind); // 'quadratic'
console.log(result.variables); // ['x']
console.log(result.polynomial.coefficients); // [-7, 5, 3]
console.log(Analyzer.summarize(result));
// Bentuk: polinomial kuadrat; variabel: x; derajat: 2
```

`analyze()` menerima string ekspresi atau AST yang dibentuk parser kanonis. Untuk AST yang memuat satuan, parsing perlu menggunakan opsi satuan parser sebelum AST diserahkan ke analyzer:

```js
const Parser = require('./core/expr-parser');
const ast = Parser.parse('3 kg + 2 kg', { units: true });
const result = Analyzer.analyze(ast);
console.log(result.features.hasUnits); // true
console.log(result.polynomial.isPolynomial); // false
```

## 3. Batas input

Opsi `analyze(input, options)`:

| Opsi | Default | Batas |
|---|---:|---:|
| `maxInputLength` | 10.000 | Integer 1..1.000.000; berlaku untuk input string |
| `maxNodes` | 10.000 | Integer 1..1.000.000 |
| `maxDepth` | 256 | Integer 1..1.024 |
| `maxPolynomialDegree` | Konfigurasi `config.limits.symbolicDegree` melalui polynomial engine | Integer nonnegatif bila ditentukan |

Analyzer memvalidasi tipe node, operator, struktur child, nilai numeric finite, kedalaman, jumlah node, dan siklus AST. Opsi batas bukan pengganti validasi input pada entry point aplikasi; pipeline tetap menerapkan batas inputnya sendiri.

## 4. Bentuk hasil

Hasil `analyze()` mempunyai bentuk utama berikut:

| Field | Arti |
|---|---|
| `type`, `version` | Penanda schema hasil (`ExpressionAnalysis`, versi 1) |
| `expression` | Bentuk ekspresi yang diformat dari AST |
| `kind` | Klasifikasi utama |
| `variables` | Daftar variabel terurut; konstanta `pi`, `e`, `tau` dikecualikan |
| `functions` | Nama fungsi unik dan terurut |
| `functionCalls` | Jumlah pemanggilan untuk tiap nama fungsi |
| `terms` | Suku aditif tingkat teratas; tanda (`sign`) disimpan terpisah dari teks ekspresi |
| `structure` | Jumlah node, kedalaman maksimum, jenis node, dan jumlah operator |
| `features` | Flag fitur/struktur yang terdeteksi |
| `polynomial` | Status polinomial, derajat, variabel, dan koefisien jika dapat diekstrak |

Nilai `kind` yang dikenali:

- `constant`, `zero`
- `linear`, `quadratic`, `polynomial`, `multivariate-polynomial`
- `rational`, `exponential`, `variable-power`
- `transcendental`, `algebraic-function`, `function-expression`, `algebraic-expression`
- `equation`, `comparison`, `matrix`, `assignment`

### Polynomial result

Jika polinomial satu variabel dapat diekstrak, `polynomial.coefficients` disimpan dengan urutan **ascending power**: konstanta lebih dulu, lalu pangkat satu, dua, dan seterusnya. Untuk `3*x^2 + 5*x - 7`, hasilnya `[-7, 5, 3]`.

- `degreeIsExact: true` berarti derajat dihitung dari koefisien yang diekstrak.
- `degreeIsExact: false` berarti derajat hanya struktural atau ekstraksi koefisien tidak dilakukan.
- Polinomial multivariabel dikenali secara struktural, tetapi implementasi ini tidak mengembangkan koefisien multivariabel dan tidak mengklaim total degree eksak.
- Ekspresi bersatuan atau yang mengandung fungsi tidak diperlakukan sebagai polinomial pada iterasi ini.
- Batas derajat dapat menyebabkan ekstraksi koefisien tidak tersedia; klasifikasi struktural dapat tetap dilaporkan dengan `degreeIsExact: false`.

### Feature flags

`features` saat ini mencakup `hasFunction`, `hasDivision`, `hasPower`, `hasNegativePower`, `hasVariableExponent`, `hasExponential`, `hasUnits`, `hasMatrix`, `hasRelation`, dan `hasVariableDenominator`.

## 5. Pipeline integration (Phase 4)

Pipeline menganalisis AST hanya setelah parser kanonis menerima ekspresi. AST yang sama digunakan; tidak ada parsing ulang. Metadata ditambahkan secara selektif ketika ekspresi memiliki variabel, fungsi, satuan, relasi, atau matriks. Aritmetika numerik biasa seperti `2 + 3` sengaja tidak memperoleh metadata.

Metadata analisis yang relevan dapat ditemukan pada `run.expressionAnalysis`, `run.final.expressionAnalysis`, dan hasil segmen yang berkaitan. Metadata menyertakan `source: 'canonical-ast'` dan `summary` untuk konsumsi reasoning.

`reasoning/explainer.js` menampilkan ringkasan dan koefisien polinomial univariat yang tersedia. `reasoning/calculation_experience.js` menambahkan ringkasan bentuk ekspresi pada bagian problem recognition. Keduanya hanya menyampaikan informasi dari analyzer dan tidak menjalankan operasi matematika baru.

Untuk persamaan yang dialihkan ke domain solver, metadata ditempel setelah solver lama mengembalikan hasil. Solver tetap menjadi satu-satunya otoritas jawaban. Jalur assignment sederhana (misalnya `x = 3`) ditangani oleh cabang assignment khusus sebelum parser ekspresi umum, sehingga tidak otomatis memperoleh metadata di pipeline. API analyzer dapat menerima `Assignment` AST dan mengklasifikasikannya secara langsung.

Analisis bersifat **advisory dan fail-open**. Jika analyzer menolak AST atau mengalami error, kalkulasi tetap menggunakan jalur lama tanpa metadata. Parser error tidak ditafsirkan ulang oleh analyzer.

## 6. Tes dan regresi

- `test/unit/expression-analyzer.test.js`: klasifikasi polinomial, rasional, eksponensial, fungsi, persamaan/perbandingan, matriks, satuan, assignment AST, konstanta, batas, dan AST tidak valid.
- `test/unit/expression-analyzer-integration.test.js`: jalur canonical, solver aljabar, fungsi, matriks, satuan, omission untuk angka biasa, reasoning, dan fail-open.
- `test/unit/module-discovery.test.js`: memastikan analyzer/pipeline tidak mengubah inventaris 22 solver serta lokasi discovery.

Jalankan `npm test` untuk suite penuh. Analyzer tetap internal dan tidak menambah public package export.
