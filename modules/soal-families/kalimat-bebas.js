'use strict';
/** Variasi kalimat bebas dan cerita bertahap. */
const { ZError } = require('../../utils/guard');
const { Fraction } = require('../../core/engines/fraction');
const { NUM, n, PER, show, rp, out, fractionOut, COUNT, word, MONEY, simple } = require('./shared');

const FAMILIES = [];
// ---- keluarga kalimat bebas: variasi penulisan untung/rugi, waktu, bagi rata, umur, belanja, cerita bertahap ----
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

module.exports = FAMILIES;
