'use strict';
/**
 * Soal cerita & kalimat matematika berbahasa Indonesia.
 * Setiap "keluarga soal" = satu regex + satu fungsi hitung. Semua angka dihitung
 * oleh engine (bukan dicari di dataset); langkah ditulis dari rumusnya.
 */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const { Fraction } = require('../core/engines/fraction');
const numeric = require('../core/engines/numeric');
const quantities = require('./lib/quantities');

const NUM = '(-?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:[.,]\\d+)?)';
/** "34.000" → 34000 (titik ribuan), "3,5" → 3.5, "3.5" → 3.5 */
const n = (s) => { const t = String(s); return /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t) ? Number(t.replace(/\./g, '').replace(',', '.')) : Number(t.replace(',', '.')); };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const PER = '(?:per|tiap|setiap|masing-masing|satuan)';
const show = (v) => fmt.num(v, { digits: 12, thousands: true });
const rp = (v) => `Rp ${show(v)}`;

function out({ formula, subst, steps, result, label, unit, resultLines, notes, verification, interpretationFit }) {
  if (typeof result === 'number' && !Number.isFinite(result)) throw new ZError('Hasil soal cerita berada di luar rentang numerik yang didukung');
  const verificationSpec = typeof verification === 'string'
    ? { kind: 'numeric', input: verification }
    : verification;
  return {
    formula: [].concat(formula || []), subst, steps: steps || [], result,
    label, unit, resultLines, notes,
    ...(verificationSpec ? { verificationSpec } : {}),
    ...(interpretationFit ? { interpretationFit } : {}),
  };
}
function fractionInteger(text, label) {
  let value = String(text).trim();
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(value)) value = value.replace(/\./g, '');
  if (!/^-?\d+$/.test(value)) throw new ZError(`${label} harus berupa integer; angka desimal tidak boleh dipotong`);
  return numeric.assertBigIntSize(BigInt(value));
}
/** Hasil pecahan eksak tetap disimpan sebagai pembilang/penyebut BigInt. */
function fractionOut(f, base) {
  numeric.assertBigIntSize(f.n);
  numeric.assertBigIntSize(f.d);
  const approximate = f.toNumber();
  const lines = f.isInteger()
    ? [String(f)]
    : [String(f), Number.isFinite(approximate) ? `≈ ${show(approximate)}` : '≈ di luar rentang Number'];
  if (base.unit) lines[0] += ` ${base.unit}`;
  return out({
    ...base,
    result: Number.isFinite(approximate) ? approximate : null,
    resultLines: lines,
    verification: base.verification || {
      kind: 'fraction-approximation',
      context: { numerator: String(f.n), denominator: String(f.d) },
    },
  });
}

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
      if (count > BigInt(require('../config').get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah kombinasi melewati batas ${require('../config').get().limits.bigIntFactorial}`);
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
      if (k > BigInt(require('../config').get().limits.bigIntFactorial)) throw new ZError(`Jumlah langkah permutasi melewati batas ${require('../config').get().limits.bigIntFactorial}`);
      let r = 1n;
      for (let i = 0n; i < k; i++) r = numeric.assertBigIntSize(r * (N - i));
      return out({ formula: ['P(n, k) = n! / (n − k)!'], subst: `P(${N}, ${k})`, steps: [`P(${N}, ${k}) = ${r}`], result: r, resultLines: [String(r)], verification: { kind: 'integer-combinatorics', context: { operation: 'permutation', n: String(N), k: String(k) } } });
    },
  },
];

// ---- nilai eksak trigonometri sudut istimewa --------------------------------
const EXACT = {
  sin: { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' },
  cos: { 0: '1', 30: '√3/2', 45: '√2/2', 60: '1/2', 90: '0' },
  tan: { 0: '0', 30: '√3/3', 45: '1', 60: '√3', 90: null },
};
function exactTrig(fn, deg) {
  const norm = ((deg % 360) + 360) % 360;
  let ref, sign = 1, f = fn;
  if (norm <= 90) ref = norm;
  else if (norm <= 180) { ref = 180 - norm; if (fn === 'cos' || fn === 'tan') sign = -1; }
  else if (norm <= 270) { ref = norm - 180; if (fn === 'sin' || fn === 'cos') sign = -1; }
  else { ref = 360 - norm; if (fn === 'sin' || fn === 'tan') sign = -1; }
  if (!(ref in EXACT[f])) return undefined;
  const v = EXACT[f][ref];
  if (v === null) return null;
  return sign < 0 && v !== '0' ? `−${v}` : v;
}
FAMILIES.push({
  id: 'trig-eksak', re: /\b(?:nilai\s+)?eksak\s+(sin|cos|tan)\s*\(?\s*(-?\d+(?:\.\d+)?)\s*(?:derajat|°|deg)?\s*\)?/i,
  run(m) {
    const fn = m[1].toLowerCase(), deg = n(m[2]);
    const exact = exactTrig(fn, deg);
    if (exact === null) throw new ZError(`${fn}(${show(deg)}°) tidak terdefinisi`);
    if (exact === undefined) throw new ZError(`${show(deg)}° bukan sudut istimewa (kelipatan 30° atau 45°)`, 'Untuk nilai desimal tulis: sin 50');
    const rad = deg * Math.PI / 180;
    const approx = +({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[fn](rad)).toPrecision(12);
    return out({ formula: ['Tabel sudut istimewa: 0°, 30°, 45°, 60°, 90°'], subst: `${fn}(${show(deg)}°)`, steps: [`${fn}(${show(deg)}°) = ${exact}`], result: Math.abs(approx) < 1e-12 ? 0 : approx, label: `${fn}(${show(deg)}°)`, resultLines: [`${fn}(${show(deg)}°) = ${exact}`, `≈ ${show(Math.abs(approx) < 1e-12 ? 0 : approx)}`], verification: { kind: 'trigonometry', context: { fn, x: deg, radians: false } } });
  },
});

// ---- keluarga soal tambahan: belanja, rasio, skala, persen, kerja bersama, bertemu, KPK/FPB cerita, debit ----
FAMILIES.push(
  { // sisa uang setelah membeli (harga per satuan)
    id: 'sisa-uang', re: new RegExp(`\\buang\\b[^.]*?${NUM}\\s*(?:rupiah|rp)?.*?\\bmembeli\\s+${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*(${PER}\\b|semuanya|seluruhnya|total)?.*?\\b(?:sisa|kembalian|kembali)`, 'i'),
    run(m) {
      const uang = n(m[1]), q = n(m[2]), harga = n(m[3]), flag = (m[4] || '').toLowerCase();
      if (!flag) throw new ZError('Harga itu per satuan atau untuk semuanya?', 'Tulis "per buku" atau "semuanya" setelah harganya');
      const total = /^(semuanya|seluruhnya|total)$/.test(flag) ? harga : q * harga, sisa = uang - total;
      if (sisa < 0) throw new ZError(`Uang kurang ${rp(-sisa)}`);
      return out({ formula: ['sisa = uang − total belanja'], subst: `${show(uang)} − ${/^(semuanya|seluruhnya|total)$/.test(flag) ? show(total) : `${show(q)} × ${show(harga)}`}`, steps: [`Total belanja = ${show(total)}`, `Sisa = ${show(uang)} − ${show(total)} = ${show(sisa)}`], result: sisa, unit: 'rupiah' });
    },
  },
  { // total belanja beberapa barang
    id: 'total-belanja', re: new RegExp(`(?=.*\\b(?:total|seluruh|semua|harus dibayar|membayar)\\b)${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+.*?${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+`, 'i'),
    run(m, text) {
      const items = [...text.matchAll(new RegExp(`${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga)\\s+${NUM}\\s*(?:rupiah|rp)?\\s*${PER}\\s+[a-z]+`, 'gi'))].map((x) => [n(x[1]), n(x[2])]);
      const total = items.reduce((a, [q, h]) => a + q * h, 0);
      return out({ formula: ['total = Σ (jumlah × harga satuan)'], subst: items.map(([q, h]) => `${show(q)} × ${show(h)}`).join(' + '), steps: [...items.map(([q, h]) => `${show(q)} × ${show(h)} = ${show(q * h)}`), `Total = ${show(total)}`], result: total, unit: 'rupiah' });
    },
  },
  { // perbandingan + jumlah
    id: 'perbandingan', re: new RegExp(`\\bperbandingan\\b.*?\\b(\\d+)\\s*:\\s*(\\d+)\\b.*?\\b(?:jumlah(?:nya)?|total)\\b\\D*?${NUM}`, 'i'),
    run(m, text) {
      const a = Number(m[1]), b = Number(m[2]), total = n(m[3]);
      if (a + b === 0) throw new ZError('Perbandingan tidak boleh 0:0');
      const names = text.match(/\bperbandingan\s+(?:[a-z]+\s+)??([a-z]+)\s+dan\s+([a-z]+)\b/i);
      const last = (text.match(/([a-z]+)\s*$/i) || [])[1];
      const A = total * a / (a + b), B = total * b / (a + b);
      let pick = 0; let nameA = 'bagian 1', nameB = 'bagian 2';
      if (names) { nameA = names[1]; nameB = names[2]; if (last && last.toLowerCase() === nameB.toLowerCase()) pick = 1; }
      return out({ formula: ['bagian = (rasio / jumlah rasio) × total'], subst: `${a}+${b} = ${a + b} bagian; 1 bagian = ${show(total / (a + b))}`, steps: [`${nameA} = ${a}/${a + b} × ${show(total)} = ${show(A)}`, `${nameB} = ${b}/${a + b} × ${show(total)} = ${show(B)}`], result: pick ? B : A, resultLines: [`${nameA} = ${show(A)}`, `${nameB} = ${show(B)}`], verification: { kind: 'word-problem', context: { operation: 'ratio-share', givens: { a, b, total, pick: pick ? 'b' : 'a' } } } });
    },
  },
  { // skala peta: jarak sebenarnya
    id: 'skala-peta', re: new RegExp(`\\bskala\\b.*?1\\s*:\\s*${NUM}.*?\\bjarak\\b.*?\\b(?:peta|gambar)\\b\\s*(?:adalah\\s+)?${NUM}\\s*cm`, 'i'),
    run(m) { const sc = n(m[1]), d = n(m[2]), cm = d * sc, km = cm / 100000; return out({ formula: ['jarak sebenarnya = jarak peta × penyebut skala'], subst: `${show(d)} cm × ${show(sc)} ÷ 100000`, steps: [`${show(d)} × ${show(sc)} = ${show(cm)} cm`, `${show(cm)} cm = ${show(km)} km`], result: km, unit: 'km', verification: { kind: 'word-problem', context: { operation: 'map-real-km', givens: { mapCm: d, scale: sc } } } }); },
  },
  { // skala peta: jarak pada peta
    id: 'skala-peta-balik', re: new RegExp(`\\bskala\\b.*?1\\s*:\\s*${NUM}.*?\\bjarak\\s+sebenarnya\\b\\D*?${NUM}\\s*km`, 'i'),
    run(m) { const sc = n(m[1]), km = n(m[2]), cm = km * 100000 / sc; return out({ formula: ['jarak peta = jarak sebenarnya / penyebut skala'], subst: `${show(km)} km = ${show(km * 100000)} cm; ÷ ${show(sc)}`, steps: [`${show(km * 100000)} / ${show(sc)} = ${show(cm)} cm`], result: cm, unit: 'cm', verification: { kind: 'word-problem', context: { operation: 'map-distance-cm', givens: { realKm: km, scale: sc } } } }); },
  },
  { // persen kenaikan / penurunan
    id: 'persen-perubahan', re: new RegExp(`\\bdari\\s+${NUM}\\s+(?:menjadi|jadi|ke)\\s+${NUM}\\b.*?\\bpersen\\b`, 'i'),
    run(m) {
      const a = n(m[1]), b = n(m[2]); if (a === 0) throw new ZError('Nilai awal tidak boleh 0');
      const p = (b - a) / a * 100;
      return out({ formula: ['persen perubahan = abs((akhir − awal) / awal × 100%)'], subst: `abs((${show(b)} − ${show(a)}) / ${show(a)} × 100)`, steps: [`Selisih = ${show(b - a)}`, `abs(${show(b - a)} / ${show(a)} × 100) = ${show(Math.abs(p))}%`], result: Math.abs(p), unit: p >= 0 ? '% kenaikan' : '% penurunan', verification: { kind: 'word-problem', context: { operation: 'percent-change-absolute', givens: { before: a, after: b } } } });
    },
  },
  { // bagian dari keseluruhan dalam persen
    id: 'persen-bagian', re: new RegExp(`^dari\\s+${NUM}\\s+[a-z]+,?\\s+(?:ada\\s+|sebanyak\\s+)?${NUM}(?:\\s+[a-z]+)?\\b.*?\\bpersen\\b`, 'i'),
    run(m) { const t = n(m[1]), a = n(m[2]); if (t === 0) throw new ZError('Total tidak boleh 0'); const p = a / t * 100; return out({ formula: ['persen = bagian / total × 100%'], subst: `${show(a)} / ${show(t)} × 100`, steps: [`${show(a)} / ${show(t)} = ${show(a / t)}`, `× 100% = ${show(p)}%`], result: p, unit: '%', verification: { kind: 'word-problem', context: { operation: 'percent-part', givens: { part: a, total: t } } } }); },
  },
  { // bekerja bersama
    id: 'kerja-bersama', re: new RegExp(`\\bdalam\\s+${NUM}\\s*(jam|hari|menit|minggu)\\b.*?\\bdalam\\s+${NUM}\\s*\\2\\b.*?\\bbersama`, 'i'),
    run(m) {
      const a = Number(String(m[1]).replace(',', '.')), b = Number(String(m[3]).replace(',', '.'));
      const f = Fraction.parse(String(a)).mul(Fraction.parse(String(b))).div(Fraction.parse(String(a)).add(Fraction.parse(String(b))));
      return fractionOut(f, { formula: ['1/t = 1/a + 1/b  →  t = a×b / (a+b)'], subst: `${a}×${b} / (${a}+${b})`, steps: [`${a}×${b} = ${a * b}`, `${a}+${b} = ${a + b}`, `t = ${f} ${m[2]}`], unit: m[2], verification: { kind: 'word-problem', context: { operation: 'work-together', givens: { a, b } } } });
    },
  },
  { // dua kendaraan saling mendekat
    id: 'bertemu', re: new RegExp(`\\bberjarak\\s+${NUM}\\s*km\\b(?!.*\\b(?:searah|menyusul)\\b).*?${NUM}\\s*km\\s*/\\s*jam.*?${NUM}\\s*km\\s*/\\s*jam.*?\\b(?:bertemu|berpapasan)`, 'i'),
    run(m) { const d = n(m[1]), v1 = n(m[2]), v2 = n(m[3]), t = d / (v1 + v2); return out({ formula: ['t = jarak / (v₁ + v₂)'], subst: `${show(d)} / (${show(v1)} + ${show(v2)})`, steps: [`Kecepatan gabungan = ${show(v1 + v2)} km/jam`, `t = ${show(d)} / ${show(v1 + v2)} = ${show(t)} jam`, `Bertemu ${show(v1 * t)} km dari titik awal kendaraan pertama`], result: t, unit: 'jam', verification: { kind: 'word-problem', context: { operation: 'meeting-time', givens: { distance: d, v1, v2 } } } }); },
  },
  { // KPK dalam cerita
    id: 'kpk-cerita', re: new RegExp(`\\b(?:tiap|setiap)\\s+${NUM}\\s*(detik|menit|jam|hari|minggu)\\b.*?\\b(?:tiap|setiap)\\s+${NUM}\\s*\\2\\b.*?\\b(?:bersamaan|bersama|serentak)`, 'i'),
    run(m, text) {
      const unit = m[2], vals = [...text.matchAll(new RegExp(`\\b(?:tiap|setiap)\\s+${NUM}\\s*${unit}\\b`, 'gi'))].map((x) => n(x[1]));
      if (vals.length < 2 || vals.some(v => !Number.isSafeInteger(v) || v <= 0)) throw new ZError('Selang waktu untuk KPK harus berupa integer positif');
      const l = vals.reduce((a, b) => a / gcd(a, b) * b);
      return out({ formula: ['KPK dari semua selang waktu'], subst: `KPK(${vals.join(', ')})`, steps: [`KPK(${vals.join(', ')}) = ${show(l)}`], result: l, unit, verification: { kind: 'word-problem', context: { operation: 'kpk-story', givens: { values: vals } } } });
    },
  },
  { // FPB dalam cerita
    id: 'fpb-cerita', re: new RegExp(`\\b${NUM}\\s+[a-z]+\\s+dan\\s+${NUM}\\s+[a-z]+\\b.*?\\b(?:dibagi|dibagikan|dikemas|dimasukkan)\\b.*?\\bsama\\b.*?\\b(?:paling banyak|maksimal|terbanyak)\\b`, 'i'),
    run(m) { const a = n(m[1]), b = n(m[2]); if (![a,b].every(Number.isSafeInteger) || a <= 0 || b <= 0) throw new ZError('Jumlah untuk FPB harus berupa integer positif'); const g = gcd(a, b); return out({ formula: ['FPB dari kedua jumlah'], subst: `FPB(${show(a)}, ${show(b)})`, steps: [`FPB(${show(a)}, ${show(b)}) = ${show(g)}`, `Tiap kelompok: ${show(a / g)} dan ${show(b / g)}`], result: g, label: 'kelompok terbanyak', verification: { kind: 'word-problem', context: { operation: 'fpb-story', givens: { a, b } } } }); },
  },
  { // debit: waktu mengisi bak
    id: 'debit', re: new RegExp(`(?=.*\\b(?:penuh|terisi|habis|dikuras|kosong|diisi)\\b)${NUM}\\s*liter\\s*/\\s*(menit|detik|jam).*?${NUM}\\s*liter`, 'i'),
    run(m) { const q = n(m[1]), v = n(m[3]); if (q === 0) throw new ZError('Debit tidak boleh 0'); const t = v / q; return out({ formula: ['waktu = volume / debit'], subst: `${show(v)} liter / ${show(q)} liter/${m[2]}`, steps: [`${show(v)} / ${show(q)} = ${show(t)} ${m[2]}`], result: t, unit: m[2], verification: { kind: 'word-problem', context: { operation: 'flow-time', givens: { volume: v, rate: q } } } }); },
  },
);

// ---- soal sekolah dasar/menengah: pecahan, bagi rata, umur, geometri dalam kalimat ----
const UNITS_RE = '(?:mm|cm|dm|km|m)';
const lastWord = (text, words) => { let best = null, at = -1; for (const w of words) { const i = text.toLowerCase().lastIndexOf(w); if (i > at) { at = i; best = w; } } return best; };
const sq = (u) => (u ? `${u}²` : '');
const cu = (u) => (u ? `${u}³` : '');

FAMILIES.push(
  { // sederhanakan pecahan
    id: 'sederhanakan-pecahan', re: /\bsederhanakan\s+pecahan\s+(-?\d+)\s*\/\s*(\d+)\b/i, // tanpa kata "pecahan" ditangani modul symbolic
    run(m) { const f = Fraction.of(Number(m[1]), Number(m[2])), g = gcd(Number(m[1]), Number(m[2])); return fractionOut(f, { formula: ['bagi pembilang dan penyebut dengan FPB'], subst: `${m[1]}/${m[2]}`, steps: [`FPB(${Math.abs(m[1])}, ${m[2]}) = ${g}`, `${m[1]}/${m[2]} = ${f}`] }); },
  },
  { // desimal → pecahan
    id: 'desimal-ke-pecahan', re: new RegExp(`\\bubah(?:lah|kan)?\\s+${NUM}\\s+(?:menjadi|ke|jadi)\\s+(?:bentuk\\s+)?pecahan`, 'i'),
    run(m) { const f = Fraction.parse(String(m[1]).replace(',', '.')); return fractionOut(f, { formula: ['desimal = pecahan per 10, 100, 1000…, lalu disederhanakan'], subst: `${m[1]}`, steps: [`${m[1]} = ${f}`] }); },
  },
  { // pecahan → desimal
    id: 'pecahan-ke-desimal', re: /\bubah(?:lah|kan)?\s+(-?\d+)\s*\/\s*(\d+)\s+(?:menjadi|ke|jadi)\s+(?:bentuk\s+)?desimal/i,
    run(m) { const v = Number(m[1]) / Number(m[2]); if (!Number(m[2])) throw new ZError('Penyebut tidak boleh 0'); return out({ formula: ['desimal = pembilang ÷ penyebut'], subst: `${m[1]} ÷ ${m[2]}`, steps: [`${m[1]} ÷ ${m[2]} = ${show(v)}`], result: v }); },
  },
  { // bagi rata
    id: 'bagi-rata', re: new RegExp(`\\b(?:memiliki|punya|mempunyai|ada)\\s+${NUM}\\s+(?:buah\\s+)?([a-z]+).*?\\b(?:membagi\\w*|dibagi\\w*)\\s+sama\\s+rata\\s+(?:kepada|ke|untuk)\\s+${NUM}`, 'i'),
    run(m) {
      const a = n(m[1]), k = n(m[3]); if (!k) throw new ZError('Pembagi tidak boleh 0');
      const q = Math.floor(a / k), r = a - q * k;
      return out({ formula: ['hasil bagi = jumlah ÷ banyak penerima'], subst: `${show(a)} ÷ ${show(k)}`, steps: [`${show(a)} ÷ ${show(k)} = ${show(q)}${r ? ` sisa ${show(r)}` : ''}`], result: r ? a / k : q, unit: m[2], notes: r ? [`Sisa ${show(r)} ${m[2]} tidak terbagi rata`] : undefined });
    },
  },
  { // persen dari jumlah (cerita)
    id: 'persen-jumlah', re: new RegExp(`\\b(?:terdapat|ada|memiliki|berjumlah)\\s+${NUM}\\s+[a-z]+.*?\\bsebanyak\\s+${NUM}\\s*(?:%|persen)`, 'i'),
    run(m) { const t = n(m[1]), p = n(m[2]), v = t * p / 100; return out({ formula: ['bagian = persen/100 × total'], subst: `${show(p)}/100 × ${show(t)}`, steps: [`${show(p)}/100 × ${show(t)} = ${show(v)}`], result: v }); },
  },
  { // sisa setelah digunakan
    id: 'sisa-pengurangan', re: new RegExp(`\\b(?:berisi|memiliki|punya|ada|terdapat)\\s+${NUM}\\s+([a-z]+).*?\\b(?:sebanyak\\s+)?${NUM}\\s+\\2\\s+(?:digunakan|dipakai|diambil|dijual|terjual|dimakan|dibuang|hilang|dikeluarkan|terpakai).*?\\b(?:tersisa|sisa)`, 'i'),
    run(m) { const a = n(m[1]), b = n(m[3]), v = a - b; if (v < 0) throw new ZError('Yang dipakai lebih banyak dari yang ada'); return out({ formula: ['sisa = awal − terpakai'], subst: `${show(a)} − ${show(b)}`, steps: [`${show(a)} − ${show(b)} = ${show(v)}`], result: v, unit: m[2] }); },
  },
  { // selisih umur
    id: 'umur', re: /\bumur\s+([a-z]+)\s+(\d+)\s+tahun\s+(lebih\s+tua|lebih\s+muda)\s+(?:daripada|dari)\s+umur\s+([a-z]+)\b.*?\bjika\s+umur\s+([a-z]+)\s+(\d+)\s+tahun.*?\bumur\s+([a-z]+)\s*$/i,
    run(m) {
      const A = m[1], d = Number(m[2]), older = /tua/i.test(m[3]), B = m[4], known = m[5], kv = Number(m[6]), ask = m[7];
      const diff = older ? d : -d; // umur A = umur B + diff
      let v;
      if (known.toLowerCase() === B.toLowerCase() && ask.toLowerCase() === A.toLowerCase()) v = kv + diff;
      else if (known.toLowerCase() === A.toLowerCase() && ask.toLowerCase() === B.toLowerCase()) v = kv - diff;
      else throw new ZError('Nama pada pertanyaan tidak cocok dengan soal');
      return out({ formula: ['umur A = umur B ± selisih'], subst: `${kv} ${known.toLowerCase() === B.toLowerCase() ? (diff >= 0 ? '+' : '−') : (diff >= 0 ? '−' : '+')} ${Math.abs(d)}`, steps: [`umur ${ask} = ${v} tahun`], result: v, unit: 'tahun' });
    },
  },
  { // harga proporsional: "5 kg beras seharga 75.000 ... harga 8 kg"
    id: 'harga-seharga', re: new RegExp(`\\b${NUM}\\s+([a-z]+)\\s+(?:[a-z]+\\s+)?seharga\\s+${NUM}\\s*(?:rupiah|rp)?\\b.*?\\bharga\\s+${NUM}\\s+\\2\\b`, 'i'),
    run(m) { const q = n(m[1]), total = n(m[3]), q2 = n(m[4]); if (!q) throw new ZError('Jumlah tidak boleh 0'); const unit = total / q, v = unit * q2; return out({ formula: ['harga satuan = total ÷ jumlah; harga baru = satuan × jumlah baru'], subst: `${show(total)} ÷ ${show(q)} × ${show(q2)}`, steps: [`Harga 1 ${m[2]} = ${show(unit)}`, `${show(q2)} ${m[2]} = ${show(v)}`], result: v, unit: 'rupiah' }); },
  },
  { // pergi-pulang beberapa hari
    id: 'pulang-pergi', re: new RegExp(`(?=.*\\b(?:pergi\\s+dan\\s+pulang|pulang\\s+pergi|pulang-pergi)\\b)\\bjarak\\b.*?${NUM}\\s*(km|m)\\b.*?${NUM}\\s*hari`, 'i'),
    run(m) { const d = n(m[1]), days = n(m[3]), v = 2 * d * days; return out({ formula: ['total = 2 × jarak × banyak hari'], subst: `2 × ${show(d)} × ${show(days)}`, steps: [`Sehari = 2 × ${show(d)} = ${show(2 * d)} ${m[2]}`, `${show(days)} hari = ${show(v)} ${m[2]}`], result: v, unit: m[2] }); },
  },
  { // pecahan dari kapasitas/total
    id: 'pecahan-dari', re: new RegExp(`\\b(\\d+)\\s*/\\s*(\\d+)\\s+bagian\\b.*?\\b(?:kapasitas|dari|total|seluruh\\w*)\\s+${NUM}\\s*([a-z]+)?`, 'i'),
    run(m) { const f = Fraction.of(Number(m[1]), Number(m[2])).mul(Fraction.parse(String(n(m[3])))); return fractionOut(f, { formula: ['bagian = pecahan × total'], subst: `${m[1]}/${m[2]} × ${show(n(m[3]))}`, steps: [`${m[1]}/${m[2]} × ${show(n(m[3]))} = ${f}`], unit: m[4] }); },
  },
  { // bangun datar & ruang dalam kalimat
    id: 'geometri-kalimat', re: /\b(?:persegi\s+panjang|persegi|segitiga|lingkaran|kubus|balok)\b(?=.*\b(?:keliling|luas|volume)\w*)/i,
    run(m, text) {
      const t = text.toLowerCase();
      const shape = (t.match(/\b(persegi\s+panjang|persegi|segitiga|lingkaran|kubus|balok)\b/) || [])[1].replace(/\s+/g, ' ');
      const ask = lastWord(t, ['keliling', 'luas permukaan', 'luas', 'volume']);
      const grab = (re) => { const x = t.match(new RegExp(`${re}(?:nya)?\\s+(?:sebesar\\s+|adalah\\s+)?${NUM}\\s*(${UNITS_RE})?`)); return x ? { v: n(x[1]), u: x[2] || '' } : null; };
      const need = (x, what) => { if (!x) throw new ZError(`Ukuran "${what}" tidak ditemukan di soal`, 'Tulis angka dan satuannya, mis. "panjang sisi 9 cm"'); return x; };
      let v, unit, formula, subst, steps, geometryVerification;
      if (shape === 'persegi') {
        const s_ = need(grab('(?:sisi|rusuk)'), 'sisi'), s = s_.v, u = s_.u;
        if (ask === 'keliling') { v = 4 * s; unit = u; formula = 'K = 4 × s'; subst = `4 × ${show(s)}`; }
        else { v = s * s; unit = sq(u); formula = 'L = s × s'; subst = `${show(s)} × ${show(s)}`; }
      } else if (shape === 'persegi panjang') {
        const p = need(grab('panjang'), 'panjang'), l = need(grab('lebar'), 'lebar');
        if (ask === 'keliling') { v = 2 * (p.v + l.v); unit = p.u; formula = 'K = 2 × (p + l)'; subst = `2 × (${show(p.v)} + ${show(l.v)})`; }
        else { v = p.v * l.v; unit = sq(p.u); formula = 'L = p × l'; subst = `${show(p.v)} × ${show(l.v)}`; }
      } else if (shape === 'segitiga') {
        const a = need(grab('alas'), 'alas'), h = need(grab('tinggi'), 'tinggi');
        if (ask !== 'luas') throw new ZError('Untuk segitiga hanya luas yang bisa dihitung dari alas dan tinggi');
        v = a.v * h.v / 2; unit = sq(a.u); formula = 'L = ½ × a × t'; subst = `½ × ${show(a.v)} × ${show(h.v)}`; geometryVerification = { kind: 'geometry', context: { family: '2d', shape: 'segitiga', parameters: { a: a.v, t: h.v }, checks: [{ goal: 'luas', actual: +v.toPrecision(12) }] } };
      } else if (shape === 'lingkaran') {
        const r_ = grab('(?:jari-?\\s?jari|radius)'), d_ = grab('diameter'), r = r_ ? r_.v : d_ ? d_.v / 2 : need(null, 'jari-jari');
        const u = (r_ || d_).u, pm = t.match(/\bpi\s*=\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)/);
        const piText = pm ? pm[1].replace(/\s+/g, '') : null, pi = piText ? (piText.includes('/') ? Number(piText.split('/')[0]) / Number(piText.split('/')[1]) : Number(piText)) : Math.PI;
        if (ask === 'keliling') { v = 2 * pi * r; unit = u; formula = 'K = 2 × π × r'; subst = `2 × ${piText || 'π'} × ${show(r)}`; }
        else { v = pi * r * r; unit = sq(u); formula = 'L = π × r²'; subst = `${piText || 'π'} × ${show(r)}²`; }
      } else if (shape === 'kubus') {
        const s_ = need(grab('(?:rusuk|sisi)'), 'rusuk'), s = s_.v;
        if (ask === 'luas permukaan' || ask === 'luas') { v = 6 * s * s; unit = sq(s_.u); formula = 'L = 6 × s²'; subst = `6 × ${show(s)}²`; }
        else { v = s ** 3; unit = cu(s_.u); formula = 'V = s³'; subst = `${show(s)}³`; }
        geometryVerification = { kind: 'geometry', context: { family: '3d', shape: 'kubus', parameters: { s }, checks: [{ goal: ask === 'luas permukaan' || ask === 'luas' ? 'luas permukaan' : 'volume', actual: +v.toPrecision(12) }] } };
      } else { // balok
        const p = need(grab('panjang'), 'panjang'), l = need(grab('lebar'), 'lebar'), h = need(grab('tinggi'), 'tinggi');
        if (ask === 'luas permukaan' || ask === 'luas') { v = 2 * (p.v * l.v + p.v * h.v + l.v * h.v); unit = sq(p.u); formula = 'L = 2(pl + pt + lt)'; subst = `2(${show(p.v)}×${show(l.v)} + ${show(p.v)}×${show(h.v)} + ${show(l.v)}×${show(h.v)})`; }
        else { v = p.v * l.v * h.v; unit = cu(p.u); formula = 'V = p × l × t'; subst = `${show(p.v)} × ${show(l.v)} × ${show(h.v)}`; }
      }
      steps = [`${subst} = ${show(v)}`];
      return out({ formula: [formula], subst, steps, result: +v.toPrecision(12), unit, verification: geometryVerification });
    },
  },
);

// ---- keluarga kalimat bebas: variasi penulisan untung/rugi, waktu, bagi rata, umur, belanja, cerita bertahap ----
const COUNT = '(\\d+|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)';
const word = (w) => ({ satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 }[String(w).toLowerCase()] ?? n(w));
const MONEY = '(?:\\s*(?:rupiah|rp))?';
const simple = (formula, subst, result, extra = {}) => out({ formula: [formula], subst, steps: [`${subst} = ${show(result)}`], result, ...extra });

const GAIN = 'diberi|dikasih|mendapat(?:kan)?|dapat|menerima|membeli|beli|menemukan|ditambah|bertambah|memperoleh';
const LOSS = 'kehilangan|hilang|memakan|dimakan|makan|memberikan|diberikan|menjual|dijual|memakai|dipakai|menggunakan|digunakan|pecah|rusak|jatuh|diambil|dibuang';

/** "Ani punya 5 apel, dikasih 3 lagi, lalu dimakan 2. Berapa apel Ani sekarang?" — semua angka harus jelas arahnya. */
const story = {
  exec(text) {
    const cash = text.match(/\b(?:punya|memiliki|mempunyai|bawa|membawa)\s+uang\s+(?:sebesar\s+|sebanyak\s+)?(\d+)(?:\s*rupiah)?/i);
    if (cash && /\b(?:sisa(?:nya)?|tersisa|kembali\w*)\b/i.test(text) && !/\b(?:tiap|setiap|per|satuan|masing|persen|diskon)\b|%/i.test(text)) {
      const rest = text.slice(cash.index + cash[0].length);
      const events = [...rest.matchAll(/\b(membeli|beli|membayar|bayar|belanja|dipakai|jajan|diberi|dikasih|mendapat|dapat|menerima)\b([^\d.?!]*?)(\d+)/gi)];
      // "beli 2 buku" berarti jumlah barang, bukan uang → jangan ditebak
      if (events.length && events.length === (rest.match(/\d+/g) || []).length && events.every((e) => Number(e[3]) >= 100)) return Object.assign([text], { start: Number(cash[1]), item: 'rupiah', events, money: true });
      return null;
    }
    if (/\b(?:rupiah|rp|harga|uang|dibagi|kali|persen|sisi|umur|km|jam|tiap|setiap|masing)\b|%/i.test(text)) return null;
    const start = text.match(new RegExp(`\\b(?:punya|memiliki|mempunyai|ada|terdapat)\\s+(\\d+)\\s+([a-z]+)`, 'i'));
    if (!start || !/\b(?:sekarang|sisa(?:nya)?|tersisa|akhirnya|jadi)\b/i.test(text)) return null;
    const rest = text.slice(start.index + start[0].length);
    const events = [...rest.matchAll(new RegExp(`\\b(${GAIN}|${LOSS})\\b([^\\d.?!]*?)(\\d+)`, 'gi'))];
    const numbers = rest.match(/\d+/g) || [];
    if (!events.length || events.length !== numbers.length) return null;
    return Object.assign([text], { start: Number(start[1]), item: start[2], events });
  },
};

FAMILIES.push(
  { // persen untung / rugi dari harga beli dan jual, tanpa/ dengan "rupiah"
    id: 'persen-untung-bebas', re: new RegExp(`\\b(?:dibeli|membeli|beli|modal(?:nya)?)\\b\\D*?${NUM}${MONEY}.*?\\b(?:dijual|menjual(?:nya)?|jual)\\b\\D*?${NUM}${MONEY}(?=.*\\b(?:persen|persentase)\\w*)(?=.*(?:untung|rugi))`, 'i'),
    run(m) { const b = n(m[1]), j = n(m[2]); if (!b) throw new ZError('Harga beli tidak boleh 0'); const p = (j - b) / b * 100; return out({ formula: ['persen untung/rugi = abs((jual − beli) / beli × 100%)'], subst: `abs((${show(j)} − ${show(b)}) / ${show(b)} × 100)`, steps: [`Selisih = ${show(j - b)}`, `abs(${show(j - b)} / ${show(b)} × 100) = ${show(Math.abs(p))}%`], result: Math.abs(p), unit: p >= 0 ? '% untung' : '% rugi', verification: { kind: 'numeric-substitution', input: `abs((${j}-${b})/${b}*100)` } }); },
  },
  { // lama perjalanan
    id: 'waktu-jarak', re: new RegExp(`\\bjarak\\b.*?${NUM}\\s*km\\b(?!\\s*/).*?${NUM}\\s*km\\s*/\\s*jam(?=.*\\b(?:berapa\\s+(?:jam|lama)|waktu|lama)\\b)(?!.*\\b(?:bertemu|berpapasan|menyusul)\\b)`, 'i'),
    run(m) { const s = n(m[1]), v = n(m[2]); if (!v) throw new ZError('Kecepatan tidak boleh 0'); return simple('t = s / v', `${show(s)} / ${show(v)}`, s / v, { unit: 'jam' }); },
  },
  { // kecepatan dari "menempuh X km dalam Y jam"
    id: 'kecepatan-tempuh', re: new RegExp(`\\bmenempuh\\s+(?:jarak\\s+)?${NUM}\\s*km\\s+(?:dalam|selama)\\s+(?:waktu\\s+)?${NUM}\\s*jam(?=.*\\bkecepatan)`, 'i'),
    run(m) { const s = n(m[1]), t = n(m[2]); if (!t) throw new ZError('Waktu tidak boleh 0'); return simple('v = s / t', `${show(s)} / ${show(t)}`, s / t, { unit: 'km/jam' }); },
  },
  { // bagi rata, kalimat bebas
    id: 'bagi-rata-bebas', re: new RegExp(`\\b(?:memiliki|punya|mempunyai|ada)\\s+${NUM}\\s+(?:buah\\s+)?([a-z]+)\\b[^\\d]*?\\b(?:dibagi(?:kan)?|membagi(?:kan(?:nya)?)?)\\s+(?:sama\\s+)?(?:rata|banyak)\\s+(?:kepada|ke|untuk)\\s+${NUM}`, 'i'),
    run(m) { const a = n(m[1]), k = n(m[3]); if (!k) throw new ZError('Pembagi tidak boleh 0'); const q = Math.floor(a / k), r = a - q * k; return simple('jumlah ÷ banyak penerima', `${show(a)} ÷ ${show(k)}`, r ? a / k : q, { unit: m[2], notes: r ? [`Tiap orang ${show(q)}, sisa ${show(r)} ${m[2]}`] : undefined }); },
  },
  { // rata-rata dari daftar nilai di dalam kalimat
    id: 'rata-nilai', re: /\b(?:nilai|data|berat|tinggi|skor)\b[^\d]*?(?:adalah|yaitu|:)\s*((?:\d+(?:\.\d+)?\s*(?:,\s*(?:dan\s+)?|\s+dan\s+))+\d+(?:\.\d+)?)(?=.*\brata-?\s?rata)/i,
    run(m) { const d = m[1].match(/\d+(?:\.\d+)?/g).map(Number), sum = d.reduce((a, b) => a + b, 0); return out({ formula: ['rata-rata = jumlah nilai ÷ banyak nilai'], subst: `(${d.join(' + ')}) ÷ ${d.length}`, steps: [`Jumlah = ${show(sum)}`, `${show(sum)} ÷ ${d.length} = ${show(sum / d.length)}`], result: +(sum / d.length).toPrecision(12) }); },
  },
  { // "Dari 330 siswa, 40% memakai kacamata. Berapa siswa ..."
    id: 'persen-dari-jumlah', re: new RegExp(`^dari\\s+${NUM}\\s+([a-z]+),?\\s+(?:sebanyak\\s+|ada\\s+)?${NUM}\\s*(?:%|persen)(?=.*\\bberapa\\b)`, 'i'),
    run(m) { const t = n(m[1]), p = n(m[3]); return simple('bagian = persen/100 × total', `${show(p)}/100 × ${show(t)}`, +(t * p / 100).toPrecision(12), { unit: m[2] }); },
  },
  { // "Umur Eko 16 tahun. Umur Ani 5 tahun lebih tua dari Eko."
    id: 'umur-berurutan', re: /\bumur\s+([a-z]+)\s+(\d+)\s+tahun\b.*?\bumur\s+([a-z]+)\s+(\d+)\s+tahun\s+lebih\s+(tua|muda)\s+(?:daripada|dari)\s+(?:umur\s+)?([a-z]+)\b.*?\bumur\s+([a-z]+)\s*$/i,
    run(m) {
      const [, a, va, b, d, dir, ref, ask] = m;
      if (ref.toLowerCase() !== a.toLowerCase()) throw new ZError('Nama pembanding tidak cocok dengan soal');
      const vb = Number(va) + (dir.toLowerCase() === 'tua' ? 1 : -1) * Number(d);
      const who = ask.toLowerCase() === b.toLowerCase() ? [b, vb] : ask.toLowerCase() === a.toLowerCase() ? [a, Number(va)] : null;
      if (!who) throw new ZError('Nama pada pertanyaan tidak ada di soal');
      return simple(`umur ${b} = umur ${a} ${dir.toLowerCase() === 'tua' ? '+' : '−'} selisih`, `${va} ${dir.toLowerCase() === 'tua' ? '+' : '−'} ${d}`, who[1], { unit: 'tahun' });
    },
  },
  { // "Satu kotak berisi 4 pensil. Ada 8 kotak."
    id: 'kali-kemasan', re: new RegExp(`\\b(?:satu|1|setiap|tiap)\\s+([a-z]+)\\s+berisi\\s+${COUNT}\\s+([a-z]+)\\b.*?\\b(?:ada|terdapat|membeli|punya|memiliki)\\s+${COUNT}\\s+\\1\\b(?=.*\\b(?:jumlah|seluruh\\w*|total|semua\\w*)\\b)`, 'i'),
    run(m) { const each = word(m[2]), boxes = word(m[4]); return simple('total = isi per kemasan × banyak kemasan', `${show(each)} × ${show(boxes)}`, each * boxes, { unit: m[3] }); },
  },
  { // uang dipakai membeli, harga satuan
    id: 'sisa-uang-satuan', re: new RegExp(`\\buang\\b[^\\d]*?${NUM}${MONEY}.*?\\bmembeli\\s+${NUM}\\s+[a-z]+\\b[^\\d]*?\\bharga\\s+satuan(?:nya)?\\s+${NUM}${MONEY}(?=.*\\b(?:sisa|kembali\\w*)\\b)`, 'i'),
    run(m) { const u = n(m[1]), q = n(m[2]), h = n(m[3]), s = u - q * h; if (s < 0) throw new ZError(`Uang kurang ${rp(-s)}`); return out({ formula: ['sisa = uang − jumlah × harga'], subst: `${show(u)} − ${show(q)} × ${show(h)}`, steps: [`Belanja = ${show(q * h)}`, `Sisa = ${show(s)}`], result: s, unit: 'rupiah' }); },
  },
  { // beli lalu bayar → kembalian
    id: 'kembalian', re: new RegExp(`\\b(?:membeli|beli)\\s+${NUM}\\s+[a-z]+(?:\\s+[a-z]+)?\\s+(?:seharga|dengan harga|harganya)\\s+${NUM}${MONEY}\\s*(?:${PER})(?:\\s+[a-z]+)?[^\\d]*?\\b(?:membayar|bayar|uang(?:nya)?)\\b[^\\d]*?${NUM}${MONEY}(?=.*\\bkembali)`, 'i'),
    run(m) { const q = n(m[1]), h = n(m[2]), pay = n(m[3]), back = pay - q * h; if (back < 0) throw new ZError(`Uang bayar kurang ${rp(-back)}`); return out({ formula: ['kembalian = uang bayar − jumlah × harga'], subst: `${show(pay)} − ${show(q)} × ${show(h)}`, steps: [`Belanja = ${show(q * h)}`, `Kembalian = ${show(back)}`], result: back, unit: 'rupiah' }); },
  },
  { // "Suku pertama ... adalah 1 dan bedanya 3. Berapa suku ke-10?"
    id: 'suku-ke-n', re: /\bsuku\s+pertama\b[^\d-]*?(-?\d+(?:\.\d+)?)\s+(?:dan\s+)?(beda|rasio)(?:nya)?\s+(?:adalah\s+)?(-?\d+(?:\.\d+)?).*?\bsuku\s+ke\s*-?\s*(\d+)/i,
    run(m) {
      const a = Number(m[1]), d = Number(m[3]), k = Number(m[4]), geo = m[2].toLowerCase() === 'rasio';
      if (k < 1 || k > 1e6) throw new ZError('n harus antara 1 dan 1.000.000');
      const v = geo ? a * d ** (k - 1) : a + (k - 1) * d;
      if (!Number.isFinite(v)) throw new ZError('Hasil terlalu besar');
      return simple(geo ? 'Uₙ = a × r^(n − 1)' : 'Uₙ = a + (n − 1) × b', geo ? `${a} × ${d}^(${k} − 1)` : `${a} + (${k} − 1) × ${d}`, +v.toPrecision(12), { label: `U${k}` });
    },
  },
  { // "suku ke-10 barisan 2, 5, 8"
    id: 'suku-dari-daftar', re: /\bsuku\s+ke\s*-?\s*(\d+)\b.*?\b(?:barisan|deret|dari)\s+((?:-?\d+(?:\.\d+)?\s*,\s*){2,}-?\d+(?:\.\d+)?)/i,
    run(m) {
      const k = Number(m[1]), d = m[2].split(',').map(Number);
      const beda = d.slice(1).map((x, i) => +(x - d[i]).toPrecision(12)), arit = beda.every((x) => x === beda[0]);
      const rasio = d.slice(1).map((x, i) => +(x / d[i]).toPrecision(12)), geo = d.every((x) => x !== 0) && rasio.every((x) => x === rasio[0]);
      if (!arit && !geo) throw new ZError('Barisan ini bukan aritmetika maupun geometri', 'Periksa lagi angkanya');
      if (k < 1 || k > 1e6) throw new ZError('n harus antara 1 dan 1.000.000');
      const v = arit ? d[0] + (k - 1) * beda[0] : d[0] * rasio[0] ** (k - 1);
      if (!Number.isFinite(v)) throw new ZError('Hasil terlalu besar');
      return simple(arit ? `aritmetika, beda ${beda[0]}: Uₙ = a + (n − 1)b` : `geometri, rasio ${rasio[0]}: Uₙ = a × r^(n − 1)`, arit ? `${d[0]} + (${k} − 1) × ${beda[0]}` : `${d[0]} × ${rasio[0]}^(${k} − 1)`, +v.toPrecision(12), { label: `U${k}` });
    },
  },
  { // peluang satu dadu bersisi enam
    id: 'peluang-dadu', re: /\bpeluang\b.*?\b(?:angka|mata(?:\s+dadu)?|bilangan)\s+(genap|ganjil|prima|lebih\s+(?:besar|dari)\s*(?:dari\s+)?\d|kurang\s+dari\s+\d|[1-6])(?=.*\bdadu\b)|\bdadu\b.*?\bpeluang\b.*?\b(?:angka|mata(?:\s+dadu)?|bilangan)\s+(genap|ganjil|prima|lebih\s+(?:besar|dari)\s*(?:dari\s+)?\d|kurang\s+dari\s+\d|[1-6])/i,
    run(m, text) {
      if (/\b(?:dua|2|tiga|3)\s+(?:buah\s+)?dadu\b/i.test(text)) throw new ZError('Baru mendukung peluang satu dadu');
      const q = (m[1] || m[2]).toLowerCase(), k = Number((q.match(/\d/) || [])[0]);
      const test = q === 'genap' ? (x) => x % 2 === 0 : q === 'ganjil' ? (x) => x % 2 === 1 : q === 'prima' ? (x) => [2, 3, 5].includes(x) : /^lebih/.test(q) ? (x) => x > k : /^kurang/.test(q) ? (x) => x < k : (x) => x === k;
      const fav = [1, 2, 3, 4, 5, 6].filter(test), f = Fraction.of(fav.length, 6);
      return fractionOut(f, { formula: ['P = banyak kejadian / 6 sisi'], subst: `${fav.length}/6`, steps: [`Kejadian: {${fav.join(', ')}}`, `P = ${fav.length}/6 = ${f}`] });
    },
  },
  { // gradien dua titik
    id: 'gradien', re: /\bgradien\b.*?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\).*?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/i,
    run(m) { const [x1, y1, x2, y2] = m.slice(1, 5).map(Number); if (x1 === x2) throw new ZError('Gradien tidak terdefinisi (garis tegak)'); return simple('m = (y₂ − y₁) / (x₂ − x₁)', `(${y2} − ${y1}) / (${x2} − ${x1})`, +((y2 - y1) / (x2 - x1)).toPrecision(12), { label: 'gradien' }); },
  },
  { // cerita bertambah/berkurang bertahap
    id: 'cerita-bertahap', re: story,
    run(m) {
      let v = m.start; const parts = [String(v)], steps = [];
      for (const e of m.events) {
        // "diberikan ... kepada" dan "memberikan" = keluar; "diberi/dikasih" = masuk
        const plus = new RegExp(`^(?:${GAIN})$`, 'i').test(e[1]) && !(m.money && /^(?:membeli|beli)$/i.test(e[1])); const x = Number(e[3]); const before = v;
        v = plus ? v + x : v - x; parts.push(`${plus ? '+' : '−'} ${x}`); steps.push(`${e[1]}: ${before} ${plus ? '+' : '−'} ${x} = ${v}`);
      }
      if (v < 0) throw new ZError('Jumlah menjadi negatif; periksa soalnya');
      return out({ formula: ['akhir = awal + yang masuk − yang keluar'], subst: parts.join(' '), steps, result: v, unit: m.item });
    },
  },
);

// Pythagoras: variasi "sisi alas", "sisi 8 cm dan 15 cm"
FAMILIES.unshift({
  id: 'pythagoras-bebas', re: new RegExp(`\\bsiku-?\\s?siku\\b.*?\\bsisi(?:\\s+(?:tegak|alas))?\\s+${NUM}\\s*(cm|m|km|mm|dm)?\\s+dan\\s+(?:sisi\\s+)?(?:(?:tegak|alas|tinggi)\\s+)?${NUM}(?=.*\\b(?:sisi\\s+miring|hipotenusa)\\w*)(?!.*\\bsisi\\s+miring(?:nya)?\\s+\\d)`, 'i'),
  run(m) { const a = n(m[1]), b = n(m[3]), c = Math.sqrt(a * a + b * b), u = m[2]; return out({ formula: ['c = √(a² + b²)'], subst: `√(${show(a)}² + ${show(b)}²)`, steps: [`${show(a * a)} + ${show(b * b)} = ${show(a * a + b * b)}`, `√${show(a * a + b * b)} = ${show(c)}`], result: +c.toPrecision(12), label: 'sisi miring', unit: u, verification: { kind: 'word-problem', context: { operation: 'pythagoras-hypotenuse', givens: { a, b } } } }); },
});

FAMILIES.push({ // "harga 3 baju 150000, berapa harga 7 baju"
  id: 'harga-proporsional', re: new RegExp(`\\bharga\\s+${NUM}\\s+([a-z]+)\\s+(?:adalah\\s+|yaitu\\s+)?${NUM}${MONEY}[\\s,.]+(?:maka\\s+)?(?:berapa(?:kah)?\\s+)?harga\\s+${NUM}\\s+\\2\\b`, 'i'),
  run(m) { const q = n(m[1]), total = n(m[3]), q2 = n(m[4]); if (!q) throw new ZError('Jumlah tidak boleh 0'); return simple('harga satuan × jumlah baru', `${show(total)} / ${show(q)} × ${show(q2)}`, total / q * q2, { unit: 'rupiah' }); },
});

// Quantity-first slot filling for straight-line travel. Units determine the
// roles of the numbers; sentence word order and the vehicle noun are irrelevant.
const SPEED_TO_MPS = Object.freeze({
  'm/s': 1, 'km/h': 1 / 3.6, 'km/jam': 1 / 3.6,
  'cm/s': 0.01, 'mm/s': 0.001, mph: 0.44704, 'mi/h': 0.44704, 'ft/s': 0.3048,
});
const TIME_TO_SECONDS = Object.freeze({
  s: 1, sec: 1, detik: 1, sekon: 1, ms: 1e-3, us: 1e-6, 'µs': 1e-6,
  ns: 1e-9, min: 60, menit: 60, minute: 60, second: 1, seconds: 1,
  jam: 3600, h: 3600, hour: 3600, hours: 3600,
});
function linearMotionSlots(text) {
  if (!/\b(?:jaraknya|berapa(?:kah)?\s+(?:(?:km|kilometer|meter)\s+)?jarak|berapa(?:kah)?\s+(?:km|kilometer|meter)|berapa\s+jauh|seberapa\s+jauh)\b/i.test(text)) return null;
  const found = quantities.scan(text);
  const speeds = found.filter((item) => item.dimension === 'speed');
  const times = found.filter((item) => item.dimension === 'time');
  if (!speeds.length || !times.length) return null;
  return { speeds, times };
}
const LINEAR_MOTION_SLOTS = {
  id: 'gerak-lurus-quantity-slots',
  re: { exec(text) { return linearMotionSlots(text) ? [text] : null; } },
  run(_match, text) {
    const slots = linearMotionSlots(text);
    if (!slots || slots.speeds.length !== 1 || slots.times.length !== 1) {
      throw new ZError(
        'Soal jarak memiliki lebih dari satu kandidat kecepatan atau waktu',
        'Tegaskan satu nilai kecepatan dan satu nilai durasi yang harus dipakai.',
      );
    }
    const speed = slots.speeds[0], time = slots.times[0];
    const speedFactor = SPEED_TO_MPS[speed.unit];
    const timeFactor = TIME_TO_SECONDS[time.unit];
    if (!speedFactor || !timeFactor) {
      throw new ZError(
        `Kombinasi satuan ${speed.unit} dan ${time.unit} belum didukung untuk soal jarak`,
        'Gunakan satuan kecepatan dan waktu yang dikenal, misalnya 60 km/jam selama 2,5 jam.',
      );
    }
    const distanceMeters = speed.value * speedFactor * time.value * timeFactor;
    const useKilometers = ['km/h', 'km/jam'].includes(speed.unit) && ['jam', 'h', 'hour', 'hours'].includes(time.unit);
    const result = useKilometers ? distanceMeters / 1000 : distanceMeters;
    const unit = useKilometers ? 'km' : 'm';
    const expected = Number(result.toPrecision(12));
    return out({
      formula: ['s = v × t'],
      subst: `${show(speed.value)} ${speed.unit} × ${show(time.value)} ${time.unit}`,
      steps: [
        `Kecepatan yang dikenali: ${show(speed.value)} ${speed.unit}`,
        `Waktu yang dikenali: ${show(time.value)} ${time.unit}`,
        `Jarak = kecepatan × waktu = ${show(expected)} ${unit}`,
      ],
      result: expected, unit,
      verification: { kind: 'numeric-substitution', input: `${speed.value}*${speedFactor}*${time.value}*${timeFactor}${useKilometers ? '/1000' : ''}` },
      interpretationFit: {
        status: 'CONFIRMED',
        reason: 'Intent jarak gerak lurus cocok; satu slot kecepatan dan satu slot waktu diisi dari satuan eksplisit.',
      },
    });
  },
};
FAMILIES.unshift(LINEAR_MOTION_SLOTS);

// keluarga kalimat bebas hanya menjawab bila SEMUA angka di soal terpakai; angka tambahan = jangan menebak
const STRICT = { 'persen-untung-bebas': 2, 'waktu-jarak': 2, 'kecepatan-tempuh': 2, 'bagi-rata-bebas': 2, 'persen-dari-jumlah': 2, 'kali-kemasan': 2, kembalian: 3, 'sisa-uang-satuan': 3, 'harga-proporsional': 3, 'pythagoras-bebas': 2 };
for (const f of FAMILIES) {
  const count = STRICT[f.id]; if (!count) continue;
  const pattern = f.re;
  f.re = { exec(text) { const found = text.match(/\d+(?:[.,]\d+)*/g) || []; const extra = f.id === 'kali-kemasan' ? found.filter((x) => x !== '1') : found; return (f.id === 'kali-kemasan' ? extra.length <= count : extra.length === count) ? pattern.exec(text) : null; } };
}

/**
 * Bentuk ringkas "deret aritmetika a=2 b=3 n=10" / "barisan geometri a=2 r=3 n=5" diubah ke kalimat baku
 * agar memakai solver barisan/deret yang sama (deret = jumlah n suku, barisan = suku ke-n).
 */
function canonicalizeSequence(text) {
  const kind = /\b(deret|barisan)\s+(aritmetika|geometri)\b/i.exec(text);
  if (!kind) return text;
  const geometric = kind[2].toLowerCase() === 'geometri';
  const first = new RegExp(`\\b(?:a|u\\s*1|suku\\s+pertama)\\s*=\\s*${NUM}`, 'i').exec(text);
  const step = new RegExp(`\\b(?:${geometric ? 'r|rasio' : 'b|d|beda'})\\s*=\\s*${NUM}`, 'i').exec(text);
  const count = /\bn\s*=\s*(\d+)\b/i.exec(text);
  if (!first || !step || !count) return text;
  const head = `${kind[1].toLowerCase()} ${kind[2].toLowerCase()} suku pertama ${first[1]} dan ${geometric ? 'rasio' : 'beda'} ${step[1]}`;
  return kind[1].toLowerCase() === 'deret' ? `${head} jumlah ${count[1]} suku` : `${head} suku ke ${count[1]}`;
}
const match = (raw) => { const text = canonicalizeSequence(raw); for (const f of FAMILIES) { const m = f.re.exec(text); if (m) return { f, m }; } return null; };

module.exports = {
  name: 'soal',
  description: 'Soal cerita: pecahan, diskon, untung, bunga, kecepatan, Pythagoras, barisan, peluang, nilai eksak trigonometri',
  keywords: [],
  patterns: [{ re: { test: (t) => Boolean(match(t)) }, w: 40 }],
  formulas: {},
  note: 'Soal cerita',
  families: FAMILIES,
  solve(input) {
    const hit = match(input);
    if (!hit) throw new ZError('Jenis soal belum dikenali', 'Coba tulis dengan angka dan satuan yang jelas');
    return hit.f.run(hit.m, input);
  },
};
