'use strict';

/**
 * Panduan input untuk setiap modul yang terpasang.
 * Contoh-contoh di sini sengaja berbentuk input CLI, bukan dokumentasi API.
 */
const MODULE_GUIDES = [
  {
    module: 'aritmatika', title: 'Aritmatika',
    how: 'Tulis ekspresi langsung. Gunakan tanda kurung bila ingin mengatur urutan operasi.',
    examples: ['12 * (5 + 3)', '20% dari 150', '1/3 + 1/6'],
    note: 'Operator umum: +, -, *, /, ^, %, mod, faktorial (!). Fungsi: abs(), round(), floor(), ceil(), min(), max().',
  },
  {
    module: 'pangkat_akar', title: 'Pangkat dan akar',
    how: 'Tulis pangkat dengan ^ atau **. Akar bisa memakai √, sqrt(), cbrt(), atau bentuk pangkat pecahan.',
    examples: ['2^10', 'sqrt(81)', 'cbrt(27)', '√8'],
    note: 'Untuk akar pangkat-n, gunakan bentuk a^(1/n).',
  },
  {
    module: 'trigonometri', title: 'Trigonometri',
    how: 'Panggil fungsi trigonometri lalu masukkan sudut. Mode awal adalah derajat.',
    examples: ['sin 30', 'cos(60)', 'sin(pi/6)'],
    note: 'Gunakan perintah mode deg atau mode rad untuk memilih satuan sudut. Mode awal adalah derajat.',
  },
  {
    module: 'logaritma', title: 'Logaritma dan eksponensial',
    how: 'Gunakan log() untuk basis 10, ln() untuk basis e, log2() untuk basis 2, dan logb(basis, nilai) untuk basis khusus.',
    examples: ['log(100)', 'ln(e)', 'log2(8)', 'logb(2,8)', 'exp(2)'],
    note: 'Argumen logaritma harus positif. Basis logaritma harus positif dan tidak sama dengan 1.',
  },
  {
    module: 'aljabar', title: 'Aljabar dan persamaan',
    how: 'Tulis persamaan memakai variabel seperti x atau y. Untuk sistem dua persamaan, pisahkan persamaan dengan titik koma.',
    examples: ['2x+3=7', 'x^2-5x+6=0', '2x+y=5; x-y=1'],
    note: 'Persamaan kuadrat dapat menghasilkan akar real atau kompleks. Tulis seluruh persamaan yang diketahui agar sistem bisa diselesaikan.',
  },
  {
    module: 'kalkulus', title: 'Kalkulus: turunan, integral, limit',
    how: 'Awali dengan kata turunan, integral, atau limit; lanjutkan dengan ekspresi matematikanya.',
    examples: ['turunan x^3+2x', 'integral 2x dx', 'integral 0 sampai 2 x^2', 'limit sqrt(x) x->0+'],
    note: 'Dukungan simbolik bergantung pada bentuk fungsi yang dikenali engine. Integral tentu memakai batas bawah dan batas atas.',
  },
  {
    module: 'symbolic', title: 'Aljabar simbolik',
    how: 'Awali dengan sederhanakan, kembangkan, faktorkan, atau substitusi.',
    examples: ['sederhanakan 2x+3x', 'kembangkan (x+1)*(x+2)', 'faktorkan x^2-2', 'substitusi x=2 pada x^2+3*x'],
    note: 'Hasil simbolik ditampilkan sebagai ekspresi; tidak semua bentuk aljabar umum dapat difaktorkan otomatis.',
  },
  {
    module: 'geometri_2d', title: 'Geometri 2D',
    how: 'Sebutkan operasi (luas atau keliling), bentuk, lalu ukuran. Parameter boleh ditulis dengan label seperti r= atau p=.',
    examples: ['luas lingkaran r=7', 'luas segitiga a=6 t=4', 'luas persegi panjang p=8 l=4', 'keliling lingkaran r=7'],
    note: 'Pastikan ukuran yang diberikan cukup untuk menentukan luas atau keliling bangun tersebut.',
  },
  {
    module: 'geometri_3d', title: 'Geometri 3D',
    how: 'Tulis volume atau luas permukaan, nama bangun, dan dimensinya.',
    examples: ['volume balok p=10 l=5 t=3', 'volume bola r=7', 'luas permukaan tabung r=3 t=10'],
    note: 'Gunakan satuan panjang yang konsisten untuk semua dimensi.',
  },
  {
    module: 'statistik', title: 'Statistik deskriptif',
    how: 'Tulis nama statistik, lalu daftar data yang dipisahkan koma atau spasi.',
    examples: ['mean 1,2,3,4', 'median 1 2 3 4 5', 'modus 2 3 3 4 5', 'simpangan baku 2 4 4 4 5 5 7 9'],
    note: 'Tersedia jumlah, rata-rata, median, modus, varians, simpangan baku, nilai minimum, maksimum, dan jangkauan.',
  },
  {
    module: 'probabilitas', title: 'Probabilitas dan distribusi',
    how: 'Untuk peluang sederhana, masukkan banyak kejadian dan total. Untuk distribusi, ikuti urutan parameter pada contoh.',
    examples: ['peluang 3 10', 'bersyarat 0.2 0.4', 'binomial 10 3 0.5', 'binomial-cdf 10 3 0.5', 'normal 0', 'harapan 0,1 vs 0.5,0.5'],
    note: 'Urutan binomial adalah n, k, p. Bersyarat memakai P(A∩B), P(B). Untuk data distribusi, nilai dan probabilitas harus berpasangan.',
  },
  {
    module: 'matriks', title: 'Matriks',
    how: 'Tulis matriks sebagai array baris: [[baris1],[baris2]]. Letakkan operasi sebelum atau di antara matriks.',
    examples: ['matriks det [[1,2],[3,4]]', 'matriks inv [[1,2],[3,4]]', 'matriks [[1,2],[3,4]] * [[5,6],[7,8]]', 'matriks transpose [[1,2],[3,4]]'],
    note: 'Penjumlahan/pengurangan memerlukan ukuran sama. Perkalian matriks mengikuti aturan jumlah kolom matriks pertama = jumlah baris matriks kedua.',
  },
  {
    module: 'matematika_diskrit', title: 'Matematika diskrit',
    how: 'Tulis jenis operasi lalu dua bilangan bulat. Tambahkan kata diskrit di depan kombinasi/permutasi agar diarahkan ke modul ini.',
    examples: ['fpb 12 18', 'kpk 4 6', 'diskrit kombinasi 5 2', 'diskrit permutasi 5 2'],
    note: 'Operasi menggunakan integer eksak untuk FPB, KPK, kombinasi, dan permutasi.',
  },
  {
    module: 'bilangan', title: 'Teori bilangan',
    how: 'Sebutkan operasi dan bilangan yang akan diproses.',
    examples: ['faktor prima 60', 'bilangan prima 17', 'ubah 255 ke heksadesimal', 'sisa pembagian 934 oleh 15', 'fibonacci 20'],
    note: 'Tersedia uji prima, faktor/faktorisasi prima, Fibonacci, faktorial, sisa pembagian, dan konversi basis.',
  },
  {
    module: 'konversi', title: 'Konversi satuan',
    how: 'Gunakan pola nilai + satuan asal + kata ke + satuan tujuan.',
    examples: ['5 km ke m', '100 F ke C', '36 km/jam ke m/s', '2500 g ke kg'],
    note: 'Satuan harus dikenali dan dimensinya harus cocok. Konversi suhu memakai skala yang didukung engine.',
  },
  {
    module: 'fisika', title: 'Fisika',
    how: 'Tulis nama besaran yang ingin dicari. Masukkan data yang diketahui memakai label=nilai satuan, misalnya massa=10 kg.',
    examples: ['fisika gaya massa=10 kg percepatan=2 m/s2', 'fisika kecepatan jarak=100 m waktu=5 s', 'fisika energi kinetik massa=2 kg kecepatan=3 m/s', 'fisika tekanan gaya=100 N luas=2 m2'],
    note: 'Label yang umum: massa, percepatan, jarak, kecepatan, waktu, tinggi, gaya, luas, volume, periode, dan sudut. Satuan SI beserta prefiks yang didukung akan dinormalisasi.',
  },
  {
    module: 'elektronika', title: 'Elektronika',
    how: 'Sebutkan operasi listrik lalu nilai yang diketahui. Format label=nilai satuan paling aman; gunakan dua besaran untuk hukum Ohm.',
    examples: ['elektronika hukum ohm tegangan=12 V hambatan=4 ohm', 'elektronika daya listrik tegangan=12 V arus=2 A', 'elektronika resistor seri 100 ohm 220 ohm', 'elektronika energi kapasitor kapasitansi=100 uF tegangan=10 V'],
    note: 'Tersedia hukum Ohm, daya, resistor seri/paralel, pembagi tegangan, muatan, energi kapasitor, konstanta waktu RC, frekuensi, dan resistor LED. Ini kalkulator rumus ideal, bukan simulator SPICE.',
  },
  {
    module: 'keuangan', title: 'Keuangan',
    how: 'Tulis jenis transaksi, nominal pokok/harga, persentase bunga atau diskon, dan jangka waktu bila diperlukan.',
    examples: ['diskon 20% 250000', 'bunga majemuk 1000000 5% 3 tahun', 'bunga tunggal 100000 dengan 10% selama 2 tahun', 'cicilan 100000000 dengan bunga 12% per tahun selama 5 tahun'],
    note: 'Tersedia diskon, PPN, bunga tunggal, bunga majemuk, dan estimasi cicilan anuitas. Periksa apakah persentase dan satuan waktunya sudah benar.',
  },
  {
    module: 'tanggal', title: 'Tanggal dan kalender',
    how: 'Gunakan format YYYY-MM-DD untuk tanggal numerik, atau tulis nama bulan dalam bahasa Indonesia.',
    examples: ['hari apa 17 agustus 1945', 'selisih 2026-12-07 2027-01-01', '2026-12-07 + 30 hari', 'umur 2000-05-17'],
    note: 'Tersedia pencarian nama hari, selisih tanggal, pergeseran hari/bulan/tahun, dan perhitungan umur.',
  },
  {
    module: 'soal', title: 'Soal cerita',
    how: 'Tulis kalimat soal secara utuh. Cantumkan semua angka, hubungan antarbesaran, dan pertanyaan yang harus dijawab.',
    examples: ['Harga 4 buku 34000 rupiah. Berapa harga 8 buku?', 'Barang dibeli 296000 dan dijual 384800. Berapa persentase untungnya?', 'pecahan 1/2 ditambah 1/3'],
    note: 'Soal cerita yang dikenali dapat diproses engine lokal. Uraian panjang/multi-baris atau kalimat bebas yang tidak dipahami lokal memerlukan AI Brain aktif.',
  },
  {
    module: 'tabel', title: 'Tabel nilai fungsi',
    how: 'Tuliskan fungsi, batas awal dan akhir, lalu langkah kenaikan x.',
    examples: ['tabel x^2 dari 1 sampai 5 langkah 1', 'tabel sin(x) 0 90 30', 'tabel 1/x dari -1 sampai 1 langkah 1'],
    note: 'Tabel menampilkan nilai fungsi pada titik-titik yang diminta. Titik yang tidak terdefinisi akan ditandai, bukan diisi angka buatan.',
  },
  {
    module: 'graphing', title: 'Grafik fungsi',
    how: 'Awali dengan plot lalu tulis fungsi terhadap x. Domain dan range boleh ditentukan untuk mengatur rentang grafik.',
    examples: ['plot x^2', 'plot sin(x)', 'plot x^2 and sin(x) domain -5..5 range -1..1'],
    note: 'Grafik terminal adalah plot ASCII/Unicode Cartesian; ini bukan jendela grafik interaktif.',
  },
];

const GENERAL = [
  { type: 'title', text: 'BILINGUAL LANGUAGE ROUTING' },
  { type: 'body', text: 'Z-CALC memakai router bahasa terpisah dan satu shared calculation engine. Pilih bahasa input terlebih dahulu agar sistem tidak perlu menebak bahasa setiap soal.' },
  { type: 'code', text: 'lang:id   aktifkan router Bahasa Indonesia (router.id.js)' },
  { type: 'code', text: 'lang:en   activate the English router (router.en.js)' },
  { type: 'code', text: 'lang      tampilkan router bahasa aktif' },
  { type: 'code', text: 'lang:info | lang:reset' },
  { type: 'code', text: '--lang=en  pilih English untuk satu sesi CLI' },
  { type: 'body', text: "Contoh input English: Calculate force mass=10 kg acceleration=2 m/s2; Calculate Ohm's law voltage=12 V resistance=4 ohm; What is the area of a circle with radius=7?; Find the mean of 1, 2, 3, 4." },
  { type: 'body', text: 'Catatan: lang mengatur bahasa input/router. angka id|en mengatur konvensi pemisah angka secara terpisah. AI Brain tetap opsional; router lokal mengenali pola English yang didukung tanpa API key.' },
  { type: 'title', text: 'PANDUAN MEMASUKKAN SOAL' },
  { type: 'body', text: 'Pilih pola sesuai jenis perhitungan. Untuk ekspresi langsung, ketik rumus. Untuk soal dengan beberapa besaran, tulis nama besaran diikuti tanda =, nilai, dan satuan.' },
  { type: 'code', text: '12 * (5 + 3)' },
  { type: 'code', text: 'fisika gaya massa=10 kg percepatan=2 m/s2' },
  { type: 'body', text: 'Setiap input biasanya satu soal per baris. Untuk soal cerita, tulis data lengkap dan akhiri dengan pertanyaan yang spesifik. Jangan hilangkan satuan jika besaran fisika/elektronika memerlukannya.' },
  { type: 'section', text: 'FORMAT ANGKA DAN SATUAN' },
  { type: 'body', text: 'Format angka awal adalah Indonesia: koma untuk desimal (1,5) dan titik dengan tiga digit sesudahnya sebagai pemisah ribuan (1.234 = seribu dua ratus tiga puluh empat). Gunakan angka id atau angka en untuk mengganti format.' },
  { type: 'code', text: 'angka id' },
  { type: 'code', text: 'angka en' },
  { type: 'code', text: 'mode deg | mode rad' },
  { type: 'body', text: 'Satuan harus ditulis dengan benar, misalnya m, km, kg, s, m/s, m/s2, V, A, ohm, uF, W, N, J, dan Hz. Prefiks SI peka huruf besar-kecil: mV berbeda dari MV, mA berbeda dari MA.' },
  { type: 'section', text: 'VARIABEL, FUNGSI, DAN PERHITUNGAN LANJUTAN' },
  { type: 'code', text: 'simpan 10 sebagai x' },
  { type: 'code', text: 'f(x) = x^2 + 1' },
  { type: 'code', text: 'f(3)' },
  { type: 'body', text: 'Gunakan ans untuk merujuk hasil terakhir. Kata lalu/kemudian/terus dapat dipakai untuk menyusun beberapa operasi berurutan.' },
  { type: 'code', text: 'volume bola r=7 lalu dibagi 2' },
  { type: 'section', text: 'MENGGUNAKAN BAHASA NORMAL DENGAN AI BRAIN' },
  { type: 'body', text: 'Bahasa sehari-hari boleh digunakan. Namun, agar AI Brain dapat menerjemahkan kalimatmu menjadi input matematika dan melakukan tool calling ke calculator.solve, atur provider, model, dan API key terlebih dahulu, lalu aktifkan AI Brain.' },
  { type: 'code', text: 'aisetting provider openrouter' },
  { type: 'code', text: 'aisetting model <MODEL_ID>' },
  { type: 'code', text: 'aisetting key          (masukkan key pada prompt tersembunyi)' },
  { type: 'code', text: 'ai test' },
  { type: 'code', text: 'ai on' },
  { type: 'body', text: 'Ganti MODEL_ID dengan ID model yang tersedia pada provider pilihanmu. Provider dan model harus mendukung Chat Completions serta tool/function calling untuk orkestrasi penuh. AI memerlukan internet, API key valid, dan kuota provider.' },
  { type: 'body', text: 'PENTING: AI Brain bukan mesin hitung. AI menerjemahkan permintaan dan memanggil tool kalkulator; hasil angka tetap dihitung engine lokal Z-CALC. Jika AI tidak diatur, gunakan sintaks matematika langsung. Perhitungan lokal yang dikenali tetap dapat digunakan offline.' },
  { type: 'body', text: 'Jangan menaruh API key ke source code, screenshot, atau repository publik. Key disimpan di penyimpanan lokal Z-CALC.' },
  { type: 'section', text: 'CALC DASHBOARD // SYSTEM CONTROL CENTER' },
  { type: 'body', text: 'Calc Dashboard adalah panel status dan pengaturan berbasis CLI untuk Core, Modules, AI Brain, Storage, dan tool/plugin yang terdaftar. Setup username dengan setusn:"nama", lalu atur password dengan setpw (prompt tersembunyi). Login dengan calc-dashboard login.' },
  { type: 'code', text: 'setusn:"operator"          simpan username lokal' },
  { type: 'code', text: 'setpw                     atur password secara tersembunyi' },
  { type: 'code', text: 'calc-dashboard login      login dan buka panel' },
  { type: 'code', text: 'calc-dashboard status     status sistem dan token/traffic AI' },
  { type: 'code', text: 'calc-dashboard settings   lihat pengaturan CLI' },
  { type: 'code', text: 'calc-dashboard set ai off|on' },
  { type: 'code', text: 'calc-dashboard set module.fisika off|on' },
  { type: 'code', text: 'calc-dashboard set plugin.calculator.solve off|on' },
  { type: 'code', text: 'calc-dashboard security   lihat security event log' },
  { type: 'code', text: 'calc-dashboard backup create|list|verify <id>' },
  { type: 'code', text: 'calc-dashboard doctor [--full] diagnostik sistem' },
  { type: 'code', text: 'calc-dashboard data backup|list' },
  { type: 'code', text: 'calc-dashboard data export <file>' },
  { type: 'code', text: 'calc-dashboard data verify|preview <file>' },
  { type: 'code', text: 'calc-dashboard data restore <file> --confirm [--merge]' },
  { type: 'code', text: 'setup                  jalankan First Run Setup' },
  { type: 'code', text: 'calc-dashboard watch [interval]' },
  { type: 'code', text: 'calc-dashboard logout' },
  { type: 'body', text: 'Password disimpan sebagai scrypt hash + salt acak, bukan teks asli. Password inline setpw:"password" sudah dinonaktifkan; gunakan setpw tanpa nilai agar input tersembunyi. User-data backup terpisah dari source backup, memverifikasi checksum, menyamarkan secret, dan membuat rollback sebelum restore. Metrics bersifat lokal. Traffic menghitung body request/response AI API, bukan seluruh trafik perangkat.' },
  { type: 'section', text: 'ALAT PRESISI' },
  { type: 'code', text: 'ukur (10±0.1)*(5±0.2)' },
  { type: 'code', text: 'ukur x=10±0.1; x*x' },
  { type: 'code', text: 'lstsq [[1,1],[1,2],[1,3]] b=[1,2,2]' },
  { type: 'code', text: 'svd [[3,0],[4,5]]' },
  { type: 'code', text: 'sertifikat 0.1+0.2' },
  { type: 'body', text: 'ukur memakai perambatan orde pertama; +- boleh dipakai sebagai pengganti ±. sertifikat menampilkan nilai, status verifikasi, dan asal hasil.' },
  { type: 'section', text: 'PERINTAH CEPAT' },
  { type: 'code', text: 'help                 buka pusat bantuan' },
  { type: 'code', text: 'modules              daftar modul terpasang' },
  { type: 'code', text: 'module fisika        detail modul fisika' },
  { type: 'code', text: 'aisetting            konfigurasi AI Brain' },
  { type: 'code', text: 'ai status | ai test  status dan tes AI' },
  { type: 'code', text: 'mode deg | mode rad  satuan sudut' },
  { type: 'code', text: 'angka id | angka en  format angka' },
  { type: 'code', text: 'lang:id | lang:en    router bahasa input' },
  { type: 'code', text: 'hash text "teks"     hitung SHA-256 teks' },
  { type: 'code', text: 'hash file "path"    hitung checksum file (streaming)' },
  { type: 'code', text: 'hash verify "path" algoritma:digest  verifikasi file' },
  { type: 'code', text: 'hash algorithms     daftar algoritma hash aman' },
  { type: 'code', text: 'guardian init       buat kunci dan baseline integritas' },
  { type: 'code', text: 'guardian verify     periksa integritas file proyek' },
  { type: 'code', text: 'guardian status     lihat status baseline integritas' },
  { type: 'code', text: 'riwayat | variables  data sesi' },
  { type: 'code', text: 'clear | exit         bersihkan layar / keluar' },
  { type: 'body', text: 'Di pusat bantuan: panah atas/bawah untuk menggulir, Page Up/Page Down untuk satu layar, Home/End untuk awal/akhir. Tekan Ctrl+C untuk menutup bantuan dan kembali ke prompt π>.' },
];

function buildHelpLines(registry = []) {
  const lines = [...GENERAL, { type: 'title', text: 'PANDUAN SETIAP MODUL' }];
  const byFile = new Map((registry || []).map((m) => [String(m.file || `${m.name}.js`).replace(/\.js$/i, ''), m]));
  const documented = new Set();
  for (const guide of MODULE_GUIDES) {
    if (lines.length) lines.push({ type: 'blank', text: '' });
    const mod = byFile.get(guide.module);
    documented.add(guide.module);
    lines.push({ type: 'section', text: `${guide.title}  ·  modules/${guide.module}.js` });
    if (mod && mod.description) lines.push({ type: 'body', text: mod.description });
    lines.push({ type: 'body', text: guide.how });
    lines.push({ type: 'label', text: 'Contoh input:' });
    for (const example of guide.examples) lines.push({ type: 'code', text: example });
    if (guide.note) lines.push({ type: 'muted', text: `Catatan: ${guide.note}` });
  }
  // Jika modul baru ditambahkan kelak, tetap tampilkan panduan minimalnya agar tidak hilang dari help.
  for (const mod of registry || []) {
    const key = String(mod.file || `${mod.name}.js`).replace(/\.js$/i, '');
    if (documented.has(key)) continue;
    lines.push({ type: 'section', text: `${mod.name || key}  ·  modules/${key}.js` });
    if (mod.description) lines.push({ type: 'body', text: mod.description });
    const formulas = Object.entries(mod.formulas || {}).slice(0, 4).map(([name, formula]) => `${name}: ${formula}`);
    for (const formula of formulas) lines.push({ type: 'muted', text: formula });
    lines.push({ type: 'body', text: `Gunakan kata kunci modul dan berikan seluruh parameter yang diperlukan. Lihat detail dengan: module ${mod.name || key}` });
  }
  return lines;
}

module.exports = { MODULE_GUIDES, GENERAL, buildHelpLines };
