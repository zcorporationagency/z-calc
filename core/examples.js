'use strict';
/** Daftar contoh input — satu sumber untuk `help`, tab-completion, dan saran "maksudmu ini?". */
const EXAMPLES = [
  ['Hitung', ['(2+3)×4', '6²', '12 x 12', '100 + 10%', '20% dari 150', '5!', '10 mod 3', '1/3 + 1/6', '√8']],
  ['Trigonometri', ['sin 30', 'cos(60)', 'asin 0.5', 'sin(pi/6)', 'sin 45 derajat', 'mode rad']],
  ['Satuan', ['20cm*20cm*20cm', '5km + 200m', 's=20cm*s=20cm*s=20cm', '5 km ke m', '100 F ke C', '36 km/jam ke m/s']],
  ['Aljabar', ['2x+3=7', 'x^2-5x+6=0', 'x^3-6x^2+11x-6=0', 'sin x = 0.5', '2x+y=5; x-y=1', 'faktorkan x^2-5x+6']],
  ['Kalkulus', ['turunan x^3+2x', 'integral 2x dx', 'integral 0 sampai 2 x^2']],
  ['Fungsi buatan', ['f(x) = x^2 + 1', 'f(3)', 'turunan f(x)', 'tabel f 1 5', 'plot f']],
  ['Tabel & grafik', ['tabel x^2 dari 1 sampai 5', 'tabel sin(x) 0 90 30', 'plot x^2']],
  ['Geometri', ['volume balok p=10 l=5 t=3', 'luas lingkaran r=7', 'luas segitiga a=6 t=4', 'volume bola r=7']],
  ['Matriks', ['det([[1,2],[3,4]])', 'inv([[1,2],[3,4]])', '[[1,2],[3,4]] + [[5,6],[7,8]]']],
  ['Statistik & peluang', ['mean 1,2,3,4', 'median 1 2 3 4 5', 'simpangan baku 2 4 4 4 5 5 7 9', 'kombinasi 5 2', 'peluang 3 10']],
  ['Bilangan', ['fpb 12 18', 'kpk 4 6', 'faktor prima 60', 'bilangan prima 17', 'ubah 255 ke heksadesimal', 'sisa pembagian 934 oleh 15']],
  ['Tanggal', ['hari apa 17 agustus 1945', 'selisih 2026-12-07 2027-01-01', '2026-12-07 + 30 hari', '30 hari setelah 7 desember 2026', 'umur 2000-05-17']],
  ['Keuangan', ['cicilan 100.000.000 bunga 12% 5 tahun', 'bunga majemuk 1000000 5% 3 tahun', 'diskon 20% 250000', 'ppn 11% 100000']],
  ['Soal cerita', ['Harga 4 buku 34000 rupiah. Berapa harga 8 buku?', 'Barang dibeli 296000 dan dijual 384800. Berapa persentase untungnya?']],
  ['Bahasa sehari-hari', ['1 dikali 6 ,7 di kurang 6', '12 di tambah 5 terus dikali 3', 'dua puluh lima ditambah tujuh belas', 'berapa sih 15% dari 2jt', 'kurangi 100 dengan 35', 'simpan 10 sebagai x']],
  ['Berantai', ['volume bola r=7 lalu dibagi 2', 'ans * 2']],
];
const flat = () => EXAMPLES.flatMap(([, list]) => list);

const words = (s) => new Set(String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((w) => w.length > 1 && !/^\d+$/.test(w)));
/** Contoh terdekat dengan input (berdasar kata yang sama); null bila tidak ada yang cukup mirip. */
function suggest(line) {
  const q = words(line); if (!q.size) return null;
  let best = null, bestScore = 0;
  for (const ex of flat()) {
    const w = words(ex); let shared = 0; for (const t of q) if (w.has(t)) shared++;
    const score = shared / Math.sqrt(q.size * w.size);
    if (shared && score > bestScore) { best = ex; bestScore = score; }
  }
  return bestScore >= 0.3 ? best : null;
}
module.exports = { EXAMPLES, flat, suggest };
