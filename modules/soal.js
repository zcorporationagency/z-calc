'use strict';
/**
 * Soal cerita & kalimat matematika berbahasa Indonesia.
 * Setiap "keluarga soal" = satu regex + satu fungsi hitung. Semua angka dihitung
 * oleh engine (bukan dicari di dataset); langkah ditulis dari rumusnya.
 */
const { ZError } = require('../utils/guard');
const { NUM } = require('./soal-families/shared');

// Urutan menentukan prioritas: keluarga yang paling spesifik dicoba lebih dulu.
const FAMILIES = [
  'umur-diskon', 'aritmatika-berurutan', 'gerak-lurus', 'pythagoras-proporsi:first', 'dasar', 'trigonometri', 'belanja', 'sekolah', 'kalimat-bebas', 'pythagoras-proporsi:rest',
].flatMap((entry) => {
  const [name, part] = entry.split(':');
  const list = require(`./soal-families/${name}`);
  if (!part) return list;
  return part === 'first' ? list.slice(0, 1) : list.slice(1);
});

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
