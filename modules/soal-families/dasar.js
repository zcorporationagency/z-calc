'use strict';
/** Pecahan, operasi, diskon, untung-rugi, bunga, gerak, barisan, dan peluang. */
const { ZError } = require('../../utils/guard');
const { Fraction } = require('../../core/engines/fraction');
const numeric = require('../../core/engines/numeric');
const { NUM, n, show, rp, out, fractionInteger, fractionOut, word } = require('./shared');

const OPS = { ditambah: ['+', 'tambah'], tambah: ['+', 'tambah'], dikurangi: ['-', 'kurang'], kurang: ['-', 'kurang'], dikali: ['*', 'kali'], kali: ['*', 'kali'], dibagi: ['/', 'bagi'], bagi: ['/', 'bagi'] };

const FAMILIES = [
  { // pecahan a/b ○ c/d
    id: 'pecahan', re: new RegExp(`\\bpecahan\\s+${NUM}\\s*/\\s*(\\d+)\\s+(ditambah|tambah|dikurangi|kurang|dikali|kali|dibagi|bagi)\\s+${NUM}\\s*/\\s*(\\d+)`, 'i'),
    run(m) {
      const A = Fraction.of(fractionInteger(m[1], 'Pembilang pertama'), fractionInteger(m[2], 'Penyebut pertama'));
      const B = Fraction.of(fractionInteger(m[4], 'Pembilang kedua'), fractionInteger(m[5], 'Penyebut kedua'));
      const [op, word] = OPS[m[3].toLowerCase()];
      const r = { '+': A.add(B), '-': A.sub(B), '*': A.mul(B), '/': A.div(B) }[op];
      const steps = [];
      if (op === '+' || op === '-') steps.push(`Samakan penyebut: KPK(${A.d}, ${B.d})`);
      steps.push(`${A} ${op === '*' ? '×' : op === '/' ? '÷' : op} ${B} = ${r}`);
      return fractionOut(r, { formula: ['a/b ' + (op === '/' ? '÷' : op === '*' ? '×' : op) + ' c/d (disederhanakan dengan FPB)'], subst: `${A} ${op} ${B}`, steps });
    },
  },
  { // hasil penjumlahan / pengurangan / perkalian / pembagian a dan b
    id: 'hasil-operasi', re: new RegExp(`\\bhasil\\s+(penjumlahan|pengurangan|perkalian|pembagian)\\s+${NUM}\\s+dan\\s+${NUM}`, 'i'),
    run(m) {
      const a = n(m[2]), b = n(m[3]), k = m[1].toLowerCase();
      const op = { penjumlahan: '+', pengurangan: '-', perkalian: '*', pembagian: '/' }[k];
      if (op === '/' && b === 0) throw new ZError('Pembagian dengan nol');
      const v = { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[op];
      return out({ formula: [`${k}: a ${op} b`], subst: `${show(a)} ${op} ${show(b)}`, steps: [`${show(a)} ${op} ${show(b)} = ${show(v)}`], result: v });
    },
  },
  { // diskon
    id: 'diskon', re: new RegExp(`\\b(?:harga|berharga)\\b.*?${NUM}(?:\\s*(?:rupiah|rp))?\\b.*?\\bdiskon\\s+${NUM}\\s*(?:persen|%)`, 'i'),
    run(m, text) {
      const h = n(m[1]), d = n(m[2]), pot = h * d / 100, v = h - pot;
      if (/\b(?:potongan\w*|dihemat|hemat|diskonnya)\b[^.]*$/i.test(text) && !/\b(?:setelah|harga akhir|dibayar|bayar)\b[^.]*$/i.test(text)) return out({ formula: ['Potongan = harga × diskon%'], subst: `${rp(h)} × ${d}%`, steps: [`${show(h)} × ${d}/100 = ${show(pot)}`], result: pot, unit: 'rupiah', verification: { kind: 'numeric-substitution', input: `${h}*${d}/100` } });
      return out({ formula: ['Harga akhir = harga − (diskon% × harga)'], subst: `${rp(h)} − ${d}% × ${rp(h)}`, steps: [`Potongan = ${d}/100 × ${show(h)} = ${show(pot)}`, `Harga akhir = ${show(h)} − ${show(pot)} = ${show(v)}`], result: v, unit: 'rupiah' });
    },
  },
  { // persentase untung/rugi
    id: 'persen-untung', re: new RegExp(`\\bdibeli\\s+${NUM}\\s*(?:rupiah|rp)\\b.*?\\bdijual\\s+${NUM}\\s*(?:rupiah|rp)\\b.*?\\bpersentase\\b`, 'i'),
    run(m) {
      const b = n(m[1]), j = n(m[2]), sel = j - b, p = sel / b * 100;
      return out({ formula: ['Persentase untung/rugi = abs((jual − beli) / beli × 100%)'], subst: `abs((${show(j)} − ${show(b)}) / ${show(b)} × 100)`, steps: [`Selisih = ${show(j)} − ${show(b)} = ${show(sel)}`, `abs(${show(sel)} / ${show(b)} × 100) = ${show(Math.abs(p))}%`], result: Math.abs(p), unit: sel >= 0 ? '% untung' : '% rugi', verification: { kind: 'numeric-substitution', input: `abs((${j}-${b})/${b}*100)` } });
    },
  },
  { // harga jual dengan untung/rugi %
    id: 'harga-jual', re: new RegExp(`\\bdibeli\\s+${NUM}\\s*(?:rupiah|rp)\\b.*?\\bdijual\\s+dengan\\s+(untung|rugi)\\s+${NUM}\\s*(?:persen|%)`, 'i'),
    run(m) {
      const b = n(m[1]), s = m[2].toLowerCase() === 'untung' ? 1 : -1, p = n(m[3]), v = b * (1 + s * p / 100);
      return out({ formula: [`Harga jual = beli × (1 ${s > 0 ? '+' : '−'} persen/100)`], subst: `${show(b)} × (1 ${s > 0 ? '+' : '−'} ${p}/100)`, steps: [`${show(b)} × ${show(1 + s * p / 100)} = ${show(v)}`], result: v, unit: 'rupiah' });
    },
  },
  { // harga satuan
    id: 'harga-satuan', re: new RegExp(`\\bharga\\s+${NUM}\\s+([a-z]+)\\s+adalah\\s+${NUM}\\s*(?:rupiah|rp)\\b.*?\\bharga\\s+${NUM}\\s+\\2\\b`, 'i'),
    run(m) {
      const q = n(m[1]), total = n(m[3]), q2 = n(m[4]);
      if (q === 0) throw new ZError('Jumlah barang tidak boleh 0');
      const unitPrice = total / q, v = unitPrice * q2;
      return out({ formula: ['Harga satuan = total / jumlah ; harga baru = satuan × jumlah baru'], subst: `${show(total)} / ${show(q)} × ${show(q2)}`, steps: [`Harga 1 ${m[2]} = ${show(total)} / ${show(q)} = ${show(unitPrice)}`, `${show(q2)} ${m[2]} = ${show(unitPrice)} × ${show(q2)} = ${show(v)}`], result: v, unit: 'rupiah' });
    },
  },
  { // bunga tunggal / majemuk
    id: 'bunga', re: new RegExp(`\\b(?:tabungan|modal|uang|pinjaman)\\s+awal\\s+${NUM}\\s*(?:rupiah|rp)?\\b.*?\\bbunga\\s+(tunggal|majemuk)\\s+${NUM}\\s*(?:persen|%)\\s*(?:per|/)\\s*tahun.*?\\bsetelah\\s+${NUM}\\s+tahun`, 'i'),
    run(m) {
      const P = n(m[1]), r = n(m[3]) / 100, t = n(m[4]), compound = m[2].toLowerCase() === 'majemuk';
      const v = compound ? P * Math.pow(1 + r, t) : P * (1 + r * t);
      return out({
        formula: [compound ? 'M = P × (1 + r)^t' : 'M = P × (1 + r × t)  (bunga tunggal)'],
        subst: compound ? `${show(P)} × (1 + ${r})^${t}` : `${show(P)} × (1 + ${r} × ${t})`,
        steps: compound ? [`(1 + ${r})^${t} = ${show(Math.pow(1 + r, t))}`, `${show(P)} × ${show(Math.pow(1 + r, t))} = ${show(v)}`] : [`Bunga = ${show(P)} × ${r} × ${t} = ${show(P * r * t)}`, `Total = ${show(P)} + ${show(P * r * t)} = ${show(v)}`],
        result: v, unit: 'rupiah',
      });
    },
  },
  { // waktu tempuh
    id: 'waktu', re: new RegExp(`\\bwaktu\\b.*?\\bmenempuh\\s+${NUM}\\s*km\\s+dengan\\s+kecepatan\\s+${NUM}\\s*km\\s*/\\s*jam`, 'i'),
    run(m) { const s = n(m[1]), v = n(m[2]); if (v === 0) throw new ZError('Kecepatan tidak boleh 0'); const t = s / v; return out({ formula: ['t = s / v'], subst: `${show(s)} km / ${show(v)} km/jam`, steps: [`${show(s)} / ${show(v)} = ${show(t)}`], result: t, unit: 'jam', verification: { kind: 'word-problem', context: { operation: 'travel-time', givens: { distance: s, speed: v } } } }); },
  },
  { // jarak
    id: 'jarak', re: new RegExp(`\\bmelaju\\s+${NUM}\\s*km\\s*/\\s*jam\\s+selama\\s+${NUM}\\s*jam`, 'i'),
    run(m) { const v = n(m[1]), t = n(m[2]), s = v * t; return out({ formula: ['s = v × t'], subst: `${show(v)} km/jam × ${show(t)} jam`, steps: [`${show(v)} × ${show(t)} = ${show(s)}`], result: s, unit: 'km', verification: { kind: 'word-problem', context: { operation: 'travel-distance', givens: { speed: v, time: t } } } }); },
  },
  { // jarak dari "kecepatan 60 km/jam selama 3 jam"
    id: 'jarak-kecepatan', re: new RegExp(`\\bkecepatan\\s+${NUM}\\s*km\\s*/\\s*jam\\s+selama\\s+${NUM}\\s*jam`, 'i'),
    run(m) { const v = n(m[1]), t = n(m[2]), s = v * t; return out({ formula: ['s = v × t'], subst: `${show(v)} km/jam × ${show(t)} jam`, steps: [`${show(v)} × ${show(t)} = ${show(s)}`], result: s, unit: 'km', verification: { kind: 'word-problem', context: { operation: 'travel-distance', givens: { speed: v, time: t } } } }); },
  },
  { // kecepatan rata-rata
    id: 'kecepatan', re: new RegExp(`\\bjarak\\s+${NUM}\\s*km\\s+(?:ditempuh\\s+)?dalam\\s+(?:waktu\\s+)?${NUM}\\s*jam`, 'i'),
    run(m) { const s = n(m[1]), t = n(m[2]); if (t === 0) throw new ZError('Waktu tidak boleh 0'); const v = s / t; return out({ formula: ['v = s / t'], subst: `${show(s)} km / ${show(t)} jam`, steps: [`${show(s)} / ${show(t)} = ${show(v)}`], result: v, unit: 'km/jam', verification: { kind: 'word-problem', context: { operation: 'travel-speed', givens: { distance: s, time: t } } } }); },
  },
  { // Pythagoras
    id: 'pythagoras', re: /\bsiku-?\s?siku\b(?=.*\bsisi\b)/i,
    run(m, text) {
      const hyp = text.match(new RegExp(`sisi\\s+miring\\s+${NUM}`, 'i'));
      const legs = [...text.matchAll(new RegExp(`sisi\\s+tegak\\s+${NUM}(?:\\s*(?:cm|m|km))?(?:\\s+dan\\s+${NUM})?`, 'gi'))][0];
      if (hyp && legs) {
        const c = n(hyp[1]), a = n(legs[1]);
        if (a >= c) throw new ZError('Sisi tegak harus lebih pendek dari sisi miring');
        const b = Math.sqrt(c * c - a * a);
        return out({ formula: ['b = √(c² − a²)'], subst: `√(${show(c)}² − ${show(a)}²)`, steps: [`${show(c)}² − ${show(a)}² = ${show(c * c)} − ${show(a * a)} = ${show(c * c - a * a)}`, `√${show(c * c - a * a)} = ${show(b)}`], result: b, label: 'sisi tegak lainnya', verification: { kind: 'word-problem', context: { operation: 'pythagoras-leg', givens: { c, a } } } });
      }
      if (legs && legs[2] !== undefined) {
        const a = n(legs[1]), b = n(legs[2]), c = Math.sqrt(a * a + b * b);
        return out({ formula: ['c = √(a² + b²)'], subst: `√(${show(a)}² + ${show(b)}²)`, steps: [`${show(a)}² + ${show(b)}² = ${show(a * a + b * b)}`, `√${show(a * a + b * b)} = ${show(c)}`], result: c, label: 'sisi miring', verification: { kind: 'word-problem', context: { operation: 'pythagoras-hypotenuse', givens: { a, b } } } });
      }
      throw new ZError('Soal Pythagoras: sebutkan sisi miring/sisi tegak', 'Contoh: segitiga siku-siku sisi tegak 6 dan 8, berapa sisi miringnya');
    },
  },
  { // lingkaran dengan pendekatan pi
    id: 'lingkaran-pi', re: new RegExp(`\\b(luas|keliling)\\s+lingkaran\\b.*?(?:jari-?\\s?jari|r\\s*=)\\s*${NUM}\\s*(cm|m|km|mm)?.*?\\bpi\\s*=\\s*(\\d+(?:\\.\\d+)?(?:\\s*/\\s*\\d+)?)`, 'i'),
    run(m) {
      const r = n(m[2]), u = m[3] || 'satuan', piText = m[4].replace(/\s+/g, '');
      const pi = piText.includes('/') ? Number(piText.split('/')[0]) / Number(piText.split('/')[1]) : Number(piText);
      const luas = m[1].toLowerCase() === 'luas', v = luas ? pi * r * r : 2 * pi * r;
      return out({ formula: [luas ? 'L = π × r²' : 'K = 2 × π × r'], subst: luas ? `${piText} × ${show(r)}²` : `2 × ${piText} × ${show(r)}`, steps: [`π ≈ ${piText}`, luas ? `${show(r)}² = ${show(r * r)}` : `2 × ${show(r)} = ${show(2 * r)}`, `hasil = ${show(v)}`], result: v, unit: luas ? `${u}²` : u, verification: { kind: 'word-problem', context: { operation: luas ? 'circle-area' : 'circle-circumference', givens: { r, pi } } } });
    },
  },
  { // barisan aritmetika: suku ke-n
    id: 'barisan-aritmetika', re: new RegExp(`\\bbarisan\\s+aritmetika\\b.*?suku\\s+pertama\\s+${NUM}\\s+dan\\s+beda\\s+${NUM}.*?\\bsuku\\s+ke\\s*-?\\s*(\\d+)`, 'i'),
    run(m) {
      const a = fractionInteger(m[1], 'Suku pertama'), b = fractionInteger(m[2], 'Beda'), k = fractionInteger(m[3], 'Indeks suku');
      if (k < 1n) throw new ZError('Suku ke-n butuh n ≥ 1');
      if (k > 2000n) throw new ZError('Indeks suku terlalu besar (maks 2000)');
      const v = numeric.assertBigIntSize(a + (k - 1n) * b);
      return out({ formula: ['Uₙ = a + (n − 1) × b'], subst: `${a} + (${k} − 1) × ${b}`, steps: [`${k} − 1 = ${k - 1n}`, `${a} + ${k - 1n} × ${b} = ${v}`], result: v, label: `U${k}`, resultLines: [`U${k} = ${v}`], verification: { kind: 'integer-sequence', context: { operation: 'arithmetic-term', first: String(a), difference: String(b), n: String(k) } } });
    },
  },
  { // deret aritmetika: jumlah n suku
    id: 'deret-aritmetika', re: new RegExp(`\\bderet\\s+aritmetika\\b.*?suku\\s+pertama\\s+${NUM}\\s+dan\\s+beda\\s+${NUM}.*?\\bjumlah\\s+(\\d+)\\s+suku`, 'i'),
    run(m) {
      const a = fractionInteger(m[1], 'Suku pertama'), b = fractionInteger(m[2], 'Beda'), k = fractionInteger(m[3], 'Indeks suku');
      if (k < 1n || k > 2000n) throw new ZError('Jumlah suku harus antara 1 dan 2000');
      const bracket = numeric.assertBigIntSize(2n * a + (k - 1n) * b);
      const numerator = numeric.assertBigIntSize(k * bracket);
      if (numerator % 2n !== 0n) throw new ZError('Jumlah deret menghasilkan pecahan yang tidak diharapkan untuk suku integer');
      const v = numeric.assertBigIntSize(numerator / 2n);
      return out({ formula: ['Sₙ = n/2 × (2a + (n − 1) × b)'], subst: `${k}/2 × (2 × ${a} + (${k} − 1) × ${b})`, steps: [`2 × ${a} + ${k - 1n} × ${b} = ${bracket}`, `${k}/2 × ${bracket} = ${v}`], result: v, label: `S${k}`, resultLines: [`S${k} = ${v}`], verification: { kind: 'integer-sequence', context: { operation: 'arithmetic-sum', first: String(a), difference: String(b), n: String(k) } } });
    },
  },
  { // barisan geometri: suku ke-n
    id: 'barisan-geometri', re: new RegExp(`\\bbarisan\\s+geometri\\b.*?suku\\s+pertama\\s+${NUM}\\s+dan\\s+rasio\\s+${NUM}.*?\\bsuku\\s+ke\\s*-?\\s*(\\d+)`, 'i'),
    run(m) {
      const a = fractionInteger(m[1], 'Suku pertama'), r = fractionInteger(m[2], 'Rasio'), k = fractionInteger(m[3], 'Indeks suku');
      if (k < 1n) throw new ZError('Suku ke-n butuh n ≥ 1');
      if (k > 2000n) throw new ZError('n terlalu besar (maks 2000 untuk deret geometri)');
      const power = numeric.bigintPow(r, k - 1n), v = numeric.assertBigIntSize(a * power);
      return out({ formula: ['Uₙ = a × r^(n − 1)'], subst: `${a} × ${r}^(${k} − 1)`, steps: [`${r}^${k - 1n} = ${power}`, `${a} × ${power} = ${v}`], result: v, label: `U${k}`, resultLines: [`U${k} = ${v}`], verification: { kind: 'integer-sequence', context: { operation: 'geometric-term', first: String(a), ratio: String(r), n: String(k) } } });
    },
  },
  { // deret geometri: jumlah n suku
    id: 'deret-geometri', re: new RegExp(`\\bderet\\s+geometri\\b.*?suku\\s+pertama\\s+${NUM}\\s+dan\\s+rasio\\s+${NUM}.*?\\bjumlah\\s+(\\d+)\\s+suku`, 'i'),
    run(m) {
      const a = fractionInteger(m[1], 'Suku pertama'), r = fractionInteger(m[2], 'Rasio'), k = fractionInteger(m[3], 'Indeks suku');
      if (k < 1n || k > 2000n) throw new ZError('Jumlah suku harus antara 1 dan 2000');
      const power = numeric.bigintPow(r, k);
      const numerator = numeric.assertBigIntSize(a * (power - 1n));
      const v = r === 1n ? numeric.assertBigIntSize(a * k) : numerator / (r - 1n);
      const formula = r === 1n ? 'Sₙ = a × n (karena r = 1)' : 'Sₙ = a × (rⁿ − 1) / (r − 1)';
      const steps = r === 1n
        ? [`Karena r = 1, S${k} = ${a} × ${k} = ${v}`]
        : [`${r}^${k} = ${power}`, `${a} × ${power - 1n} / (${r} − 1) = ${v}`];
      return out({ formula: [formula], subst: r === 1n ? `${a} × ${k}` : `${a} × (${r}^${k} − 1) / (${r} − 1)`, steps, result: v, label: `S${k}`, resultLines: [`S${k} = ${v}`], verification: { kind: 'integer-sequence', context: { operation: 'geometric-sum', first: String(a), ratio: String(r), n: String(k) } } });
    },
  },
  { // peluang terambil
    id: 'peluang-kotak', re: new RegExp(`\\b(?:berisi|terdapat|ada)\\s+(\\d+)\\s+(?:bola|kelereng|kartu|permen|apel)\\s+([a-z]+)\\s+dan\\s+(\\d+)\\s+(?:bola|kelereng|kartu|permen|apel)\\s+([a-z]+).*?\\bpeluang\\b.*?\\b(?:terambil|diambil|terpilih)\\s+(?:bola\\s+|kelereng\\s+|kartu\\s+|permen\\s+|apel\\s+)?([a-z]+)`, 'i'),
    run(m) {
      const A = Number(m[1]), B = Number(m[3]), want = m[5].toLowerCase();
      const fav = want === m[2].toLowerCase() ? A : want === m[4].toLowerCase() ? B : null;
      if (fav === null) throw new ZError(`Warna "${want}" tidak ada di soal`, `Pilihan: ${m[2]} atau ${m[4]}`);
      const f = Fraction.of(fav, A + B);
      return fractionOut(f, { formula: ['P(A) = banyak kejadian / seluruh kemungkinan'], subst: `${fav}/${A + B}`, steps: [`Total = ${A} + ${B} = ${A + B}`, `P = ${fav}/${A + B} = ${f}`] });
    },
  },
  { // kombinasi (urutan tidak penting)
    id: 'cara-memilih', re: /\bcara\s+memilih\s+(\d+)\s+[a-z]+\s+dari\s+(\d+)\s+[a-z]+(?=.*\btanpa\s+memperhatikan\s+urutan)/i,
    run(m) {
      const k = fractionInteger(m[1], 'Jumlah pilihan'), N = fractionInteger(m[2], 'Jumlah total');
      if (k > N) throw new ZError('Yang dipilih tidak boleh lebih banyak dari jumlah total');
      const count = k > N - k ? N - k : k;
      if (count > BigInt(require('../../config').get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah kombinasi melewati batas ${require('../../config').get().limits.bigIntFactorial}`);
      let r = 1n;
      for (let i = 1n; i <= count; i++) r = numeric.assertBigIntSize((r * (N - count + i)) / i);
      return out({ formula: ['C(n, k) = n! / (k! × (n − k)!)'], subst: `C(${N}, ${k})`, steps: [`C(${N}, ${k}) = ${r}`], result: r, resultLines: [String(r)], verification: { kind: 'integer-combinatorics', context: { operation: 'combination', n: String(N), k: String(k) } } });
    },
  },
  { // permutasi (urutan penting)
    id: 'susunan-berurutan', re: /\bsusunan\s+berurutan\s+(\d+)\s+[a-z]+\s+dari\s+(\d+)\s+[a-z]+/i,
    run(m) {
      const k = fractionInteger(m[1], 'Jumlah pilihan'), N = fractionInteger(m[2], 'Jumlah total');
      if (k > N) throw new ZError('Yang disusun tidak boleh lebih banyak dari jumlah total');
      if (k > BigInt(require('../../config').get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah permutasi melewati batas ${require('../../config').get().limits.bigIntFactorial}`);
      let r = 1n;
      for (let i = 0n; i < k; i++) r = numeric.assertBigIntSize(r * (N - i));
      return out({ formula: ['P(n, k) = n! / (n − k)!'], subst: `P(${N}, ${k})`, steps: [`P(${N}, ${k}) = ${r}`], result: r, resultLines: [String(r)], verification: { kind: 'integer-combinatorics', context: { operation: 'permutation', n: String(N), k: String(k) } } });
    },
  },
];

// ---- nilai eksak trigonometri sudut istimewa --------------------------------

module.exports = FAMILIES;
