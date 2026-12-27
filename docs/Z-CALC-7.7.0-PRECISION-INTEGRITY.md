# Z-CALC 7.7.0 — Precision Integrity & Adaptive Numerics

Dokumen ini mencatat perubahan akurasi yang sudah ada di source 7.7.0, tambahan integrasi numerik yang disertakan pada workspace ini, dan pekerjaan lanjutan yang belum boleh dianggap selesai.

## Tujuan

Meningkatkan keandalan hasil dengan empat aturan:

1. Pertahankan representasi internal selama mungkin; format tampilan tidak boleh mengubah nilai API.
2. Pilih metode sesuai sifat operasi: aritmetika rasional eksak tidak dicampur dengan pendekatan floating-point tanpa alasan.
3. Untuk metode numerik iteratif, laporkan estimasi galat, jumlah evaluasi, dan status konvergensi bila tersedia.
4. Verifikasi harus memeriksa hasil dengan toleransi yang relevan; keberhasilan eksekusi saja bukan bukti akurasi.

## Bagian yang sudah tersedia

### 1. Jalur eksak untuk ekspresi rasional

`core/precision/rational.js` mencoba mengevaluasi ekspresi yang hanya memuat bilangan rasional, operasi `+`, `-`, `*`, `/`, pangkat bulat, unary sign, dan `abs` menggunakan pecahan BigInt dari `core/exact.js`.

Hasil integer dapat dikembalikan sebagai `Number` hanya bila masih aman. Pecahan desimal yang tidak dapat direpresentasikan dengan aman dipertahankan sebagai `Decimal`. Jalur ini tidak berlaku otomatis untuk fungsi transendental seperti `sin`, `cos`, `exp`, atau pangkat non-integer.

### 2. Akumulasi statistik yang lebih stabil

`core/precision/stable.js` menyediakan penjumlahan Neumaier dan perhitungan deviasi yang digeser. Engine statistik dan verifier statistik memakainya untuk mengurangi kehilangan digit pada data besar yang nilainya berdekatan.

### 3. Hasil kuantitas: nilai API terpisah dari format langkah

`modules/lib/quantities.js` menggunakan `Number` untuk model kuantitas fisika/elektronika. Helper `result()` sekarang mempertahankan nilai `Number` yang dihitung sebagai `result`; pembulatan untuk kalimat langkah default dilakukan hanya saat membuat teks dengan `utils/format.num()`.

Konsekuensinya, konsumen API dapat melihat nilai floating-point penuh, misalnya `196.13299999999998`, sedangkan teks yang ditampilkan dapat diringkas menjadi `196.133`. Perbedaan kecil seperti ini adalah karakteristik representasi IEEE-754, bukan bukti bahwa nilai internal merupakan desimal eksak. Tes numerik untuk hasil domain harus menggunakan toleransi yang sesuai, bukan selalu `assert.equal()`.

Batas yang masih berlaku: `quantities.read()` dan solver domain terkait masih mengubah input menjadi `Number`. Jalur ini belum menjadi mesin Decimal/Fraction untuk seluruh fisika dan elektronika. Jangan mengklaim presisi arbitrer untuk modul domain hanya karena helper hasil tidak lagi membulatkan ke 12 digit.

## Kalkulus numerik adaptif

`core/engines/advanced_numerics.js` sudah menyediakan adaptive Simpson dan sekarang dapat menerima nama variabel ekspresi melalui `options.variable`.

`core/engines/calculus.js` menyediakan dua entry point tambahan. Fallback integral numerik pada solver percakapan `modules/kalkulus.js` juga sudah menggunakan adaptive Simpson, bukan Simpson interval tetap:

### Integral adaptif

```js
const Calculus = require('./core/engines/calculus');

const estimate = Calculus.integrate('y^2', 'y', 0, 1, {
  method: 'adaptive',
  tolerance: 1e-12,
  maxDepth: 20
});

// {
//   value, estimatedError, evaluations, converged,
//   method: 'adaptive-simpson'
// }
```

- `integrate(expr, variable, a, b)` tanpa opsi tetap menggunakan Simpson komposit dengan hasil numerik scalar agar kompatibel dengan pemanggil lama.
- `integrate(..., { method: 'adaptive' })` memilih adaptive Simpson dan mengembalikan objek diagnostik.
- Integral tentu yang tidak memiliki antiturunan simbolik yang didukung memakai adaptive Simpson; bila metode tidak konvergen, solver menolak mengembalikan hasil sebagai jawaban final.
- `integrateAdaptive(expr, variable, a, b, options)` dapat dipanggil langsung.
- `converged: false` harus diperlakukan sebagai hasil yang belum memenuhi toleransi, bukan hasil terverifikasi.
- `estimatedError` adalah estimasi berdasarkan selisih pendekatan Simpson bertingkat, bukan batas galat tersertifikasi untuk fungsi dengan singularitas/diskontinuitas yang tidak terdeteksi sampling.

### Turunan numerik adaptif

```js
const estimate = Calculus.numericalDerivativeAdaptive(
  x => x ** 3,
  2,
  { absoluteTolerance: 1e-12, relativeTolerance: 1e-12 }
);

// {
//   value, estimatedError, evaluations, levels,
//   converged, method: 'richardson-central-difference'
// }
```

Metode ini memakai beda pusat dan ekstrapolasi Richardson untuk mengurangi galat truncation orde dua. Estimasi galat diperoleh dari perubahan antar-level ekstrapolasi. Fungsi dapat tidak konvergen; pemanggil harus memeriksa `converged`.

## Kontrak presisi

| Jenis operasi | Jalur yang disarankan | Catatan |
|---|---|---|
| Integer/rational expression | BigInt/Fraction/Decimal | Eksak dalam batas digit konfigurasi. |
| Desimal berulang seperti `1/3` | Decimal | Hasil desimal tetap terbatas skala digit yang dikonfigurasi. |
| Trigonometri, logaritma, eksponensial | IEEE-754 Number | Pendekatan numerik; jangan labeli sebagai eksak. |
| Integral/turunan numerik | Metode adaptif dengan diagnostik | Periksa `converged` dan `estimatedError`. |
| Kuantitas fisika/elektronika | IEEE-754 Number | Belum mendukung presisi arbitrer end-to-end. |
| Statistik | Number + akumulasi stabil | Mengurangi cancellation, tetapi bukan aritmetika eksak. |

Normalisasi hasil trigonometri kini hanya mengubah nol pada kuadran yang dikenali tepat (misalnya `sin(pi)` atau `sin(180°)`). Tidak ada lagi ambang absolut `1e-12` yang otomatis menghapus hasil kecil seperti `sin(1e-13 rad)`. Operasi tambah/kurang juga tidak lagi menganggap residual kecil relatif terhadap operand besar sebagai nol; hanya representasi `-0` yang dinormalisasi.

Format tampilan seperti `fmt.num()` atau `expression-evaluator.format()` hanya untuk presentasi. Jangan menggunakan string hasil format sebagai nilai input untuk kalkulasi berikutnya.

## Pekerjaan lanjutan yang belum diklaim selesai

### P0 — Audit batas representasi

- Audit konversi `Number()` pada input domain, konversi satuan, matriks, dan verifier.
- Tolak atau beri status keterbatasan untuk integer input yang melampaui rentang aman apabila jalur tersebut hanya mendukung Number.
- Tandai hasil domain yang memakai binary64 agar tidak disalahartikan sebagai hasil desimal eksak.
- Audit jalur domain lain agar hasil kecil nonzero tidak diubah menjadi nol oleh ambang tetap yang tidak mempertimbangkan konteks operasi; perlindungan trigonometri dan cancellation sudah diterapkan pada evaluator kanonis.

### P1 — Kebijakan presisi yang konsisten

- Hubungkan seluruh konsumen ke `config.precision` untuk `significantDigits`, toleransi, batas iterasi, dan batas digit.
- Pisahkan toleransi absolut dan relatif pada operasi yang skala nilainya berubah-ubah.
- Tambahkan pengujian cancellation, underflow, overflow, subnormal, dan input yang hampir tidak dapat dibedakan dalam binary64.

### P2 — Kestabilan domain

- Tambahkan diagnostik conditioning untuk sistem linear/matriks yang hampir singular.
- Perkuat operasi probabilitas ekor ekstrem tanpa mengubah status hasil menjadi `VERIFIED` bila referensi independen tidak tersedia.
- Migrasikan kuantitas fisika/elektronika ke representasi desimal/rasional hanya pada jalur yang dapat mempertahankan kompatibilitas dan satuan.

### P3 — Verifikasi lebih informatif

- Simpan metode, residual, toleransi, estimasi galat, dan status konvergensi pada metadata hasil bila tersedia.
- Bedakan `VERIFIED`, `PARTIAL`, `UNVERIFIED`, dan `NOT_APPLICABLE` berdasarkan bukti yang benar-benar ada.
- Perluas regression corpus dengan pasangan magnitude ekstrem, cancellation, satuan majemuk, dan fungsi numerik sulit.

## Pengujian

Cakupan khusus ditambahkan pada:

- `test/accuracy/cases.test.js`
- `test/engines/calculus.test.js`
- `test/modules/quantities.test.js`
- `test/modules/fisika.test.js`

Jalankan minimal:

```bash
npm test
node test/run.js accuracy
node test/run.js engines
node test/run.js modules
npm run check:syntax
```

Untuk pelaporan release, catat Node.js yang dipakai, grup yang selesai, dan exit code masing-masing. Jangan menyebut seluruh quality gate lulus bila hanya tes terpilih yang dijalankan.
