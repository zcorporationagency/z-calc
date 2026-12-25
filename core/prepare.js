'use strict';
/**
 * Lapisan input Z-CALC 3.0.
 *
 * Semua teks dari pengguna lewat sini SEBELUM parser/router, supaya
 * "Tolong bantu: Hitung 209 dibagi 11. Jelaskan langkahnya." dan "209 / 11"
 * masuk ke engine dalam bentuk yang sama.
 *
 *   clean(raw)      buang pembungkus soal (awalan/akhiran/tanda baca), samakan simbol
 *   toCommand(text) ubah kalimat soal ke perintah ringkas (det [[..]], turunan .., a = b; c = d)
 *   symbolize(text) ubah ke ekspresi murni untuk parser kanonis (satuan, %, ², derajat, 1.000.000, dst.)
 *   prepare(raw)    = toCommand(clean(raw))
 */
const P = require('./parser');
const { ZError } = require('../utils/guard');

const WRAP_PREFIX = /^(?:coba kerjakan|soal latihan|tolong bantu(?: saya)?|jawab pertanyaan berikut|jawablah pertanyaan berikut|kerjakan soal berikut|selesaikan soal berikut|pertanyaan|latihan|soal)\s*[:.]\s*/i;
const INSTRUCTION = /^(?:tuliskan|jelaskan|berikan|tunjukkan|sertakan|uraikan|sebutkan)\b/i;
const INSTRUCTION_TOPIC = /(langkah|cara|penyelesaian|jawaban|alasan|proses|rumus|uraian)/i;
const LEADING_VERB = /^(?:tentukanlah|tentukan|carilah|hitunglah|hitung|berapakah|berapa|tolong hitung)\s+/i;

const neg = (t) => t.replace(/\bnegatif\s+(?=\d)/gi, '-');

/** Buang pembungkus soal & samakan simbol. Tidak mengubah makna. */
function clean(raw) {
  let s = String(raw ?? '').replace(/[\u00A0\u200B\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/[\u2212\u2013\u2014]/g, '-').replace(/＝/g, '=').replace(/[×∙⋅∗]/g, '*').replace(/π/g, 'pi');
  s = s.replace(/\bRp\.?\s*(\d[\d.,]*\d|\d)/gi, '$1 rupiah');            // Rp160.000 → 160.000 rupiah
  // dalam konteks uang titik = pemisah ribuan, jadi pasti tidak ambigu: 24.000 rupiah → 24000 rupiah
  s = s.replace(/\b(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?(?=\s*rupiah\b)/gi, (_, i, d) => i.replace(/\./g, '') + (d ? '.' + d : ''));
  while (WRAP_PREFIX.test(s)) s = s.replace(WRAP_PREFIX, '');
  const sentences = s.split(/(?<=[.?!])\s+(?=\S)/).filter((x) => !(INSTRUCTION.test(x.trim()) && INSTRUCTION_TOPIC.test(x)));
  s = sentences.join(' ').trim();
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)(?!\s*log)/g, (t) => '^' + [...t].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
  s = s.replace(/\(\s*dalam\s+[^)]*\)/gi, ' ');
  s = s.replace(/\s+(?:sesuai|dengan|menurut)\s+(?:urutan|aturan|prioritas)\s+operasi(?:\s+hitung)?\b/gi, '');
  s = s.replace(/\s*[.?]+\s*$/, '').replace(/(?<=\p{L})\s*!+\s*$/u, '').replace(/\s+/g, ' ').trim();
  s = s.replace(LEADING_VERB, '');
  s = s.replace(/^(?:hasil|nilai)\s+dari\s+/i, '');                      // "hasil dari 2+3" → "2+3"
  return neg(s).trim();
}

const rowNums = (t) => neg(t).split(/\s*,\s*|\s+dan\s+|\s+/).filter(Boolean).map(Number);
const wordsToEq = (t) => t.replace(/\bsama dengan\b/gi, '=').replace(/\bditambah\b/gi, '+').replace(/\bdikurangi\b/gi, '-')
  .replace(/\bdikali(?:kan)?\b/gi, '*').replace(/\bdibagi\b/gi, '/');

const SHAPE_NUM = '-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?';
const ASSIGN_RE = new RegExp(`^([a-z]\\w*)\\s*=\\s*(${SHAPE_NUM}\\s*[a-z]*)$`, 'i');

/** "s=20cm*s=20cm*s=20cm" → "volume kubus s=20cm" (rumus dikenali otomatis). */
function shapeFromProduct(s) {
  const parts = s.split(/\s*\*\s*/);
  if (parts.length < 2) return null;
  const asg = parts.map((p) => p.trim().match(ASSIGN_RE));
  if (asg.every(Boolean)) {
    const names = asg.map((m) => m[1].toLowerCase()), vals = asg.map((m) => m[2].replace(/\s+/g, ''));
    const same = names.every((n) => n === names[0]) && vals.every((v) => v === vals[0]);
    if (same) {
      if (parts.length === 2) return `luas persegi ${names[0]}=${vals[0]}`;
      if (parts.length === 3) return `volume kubus ${names[0]}=${vals[0]}`;
      return `(${vals[0]})^${parts.length}`;
    }
    const distinct = new Set(names).size === names.length;
    const dims = new Set(['p', 'l', 't', 'panjang', 'lebar', 'tinggi']);
    if (distinct && names.every((n) => dims.has(n))) {
      if (parts.length === 3) return `volume balok ${names.map((n, i) => `${n}=${vals[i]}`).join(' ')}`;
      if (parts.length === 2) return `luas persegi panjang ${names.map((n, i) => `${n}=${vals[i]}`).join(' ')}`;
    }
    if (distinct) return vals.map((v) => `(${v})`).join('*');
    return null;
  }
  // 20cm*20cm*20cm (angka bersatuan yang sama berulang)
  const lit = parts.map((p) => p.trim().match(new RegExp(`^(${SHAPE_NUM})\\s*([a-z]+)$`, 'i')));
  if (lit.every(Boolean) && lit.every((m) => m[0].replace(/\s+/g, '') === lit[0][0].replace(/\s+/g, ''))) {
    const v = lit[0][1] + lit[0][2];
    if (parts.length === 2) return `luas persegi s=${v}`;
    if (parts.length === 3) return `volume kubus s=${v}`;
  }
  return null;
}

/** Kalimat soal → perintah ringkas. Mengembalikan teks apa adanya bila tidak ada pola yang cocok. */
function toCommand(text) {
  let s = text, m;
  // hasil kali bentuk s=20cm*s=20cm*s=20cm
  const shape = shapeFromProduct(s);
  if (shape) return shape;
  s = s.replace(/\blogaritma\b/gi, 'log').replace(/\bvariance\b/gi, 'varians').replace(/\bstandard deviation\b|\bstdev\b/gi, 'simpangan baku');

  // "1 jam berapa menit" / "kilometer 5000 meter" (sisa dari "berapa kilometer 5000 meter") → "N satuan ke satuan"
  const UW = '(?:km|kilometer|m|meter|cm|sentimeter|mm|milimeter|kg|kilogram|g|gram|ton|jam|menit|detik|hari|liter|l|ml|mililiter)';
  m = s.match(new RegExp(`^(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\s*(${UW})\\s+berapa\\s+(${UW})$`, 'i'));
  if (m) return `${m[1]} ${m[2]} ke ${m[3]}`;
  m = s.match(new RegExp(`^(${UW})\\s+(-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\s+(${UW})$`, 'i'));
  if (m) return `${m[2]} ${m[3]} ke ${m[1]}`;

  // matriks dengan baris pertama a, b dan baris kedua c, d [dan baris ketiga ...]
  m = s.match(/^(?:(determinan|invers|inverse|transpose|rank)\s+)?matriks\s+(?:\S+\s+){0,3}?dengan\s+baris\s+pertama\s+(.+?)\s+dan\s+baris\s+kedua\s+(.+?)(?:\s+dan\s+baris\s+ketiga\s+(.+))?$/i);
  if (m) {
    const rows = [m[2], m[3], m[4]].filter(Boolean).map(rowNums);
    const lit = `[${rows.map((r) => `[${r.join(',')}]`).join(',')}]`;
    const op = { determinan: 'det', invers: 'inv', inverse: 'inv', transpose: 'transpose', rank: 'rank' }[(m[1] || '').toLowerCase()];
    return op ? `${op}(${lit})` : lit;
  }

  // turunan
  m = s.match(/^turunan(?:\s+pertama)?\s+(?:dari\s+)?(?:f\s*\(\s*[a-z]\s*\)\s*=\s*)?(.+)$/i);
  if (m) return `turunan ${neg(m[1])}`;

  // integral tentu / tak tentu
  m = s.match(/^integral\s+tentu\s+(?:dari\s+)?(.+?)\s+(?:dengan\s+)?batas\s+(?:dari\s+)?(-?\d+(?:\.\d+)?)\s+(?:sampai|hingga|s\/d|sd|to)\s+(-?\d+(?:\.\d+)?)$/i);
  if (m) return `integral ${m[2]} sampai ${m[3]} ${neg(m[1])}`;
  m = s.match(/^integral\s+(?:tak\s+tentu\s+)?dari\s+(.+)$/i);
  if (m) return `integral ${neg(m[1])}`;

  // "nilai x jika x + 17 = 42" / "Jika 2x + 5 = 19, berapakah nilai x"
  m = s.match(/^nilai\s+[a-z]\s+jika\s+(.+=.+)$/i) || s.match(/^jika\s+(.+=.+?),?\s*berapa(?:kah)?\s+nilai\s+[a-z]$/i);
  if (m) return wordsToEq(neg(m[1])).trim();

  // persamaan / sistem persamaan / akar-akar
  const body = s.replace(/\.?\s*berapa(?:kah)?\s+nilai\s+[a-z]\s*$/i, '');
  m = body.match(/^(?:(?:tentukan|selesaikan|carilah?)\s+)?(?:akar-?\s?akar\s+)?(?:sistem\s+)?persamaan(?:\s+(?:linear|kuadrat))?(?:\s+berikut)?\s*[:,]?\s*(.+)$/i);
  if (!m) m = body.match(/^(?:selesaikan|carilah?)\s+(.+=.+)$/i);
  if (m && /(?:=|sama dengan)/i.test(m[1])) {
    let eq = wordsToEq(neg(m[1])).replace(/\s+/g, ' ').trim();
    if ((eq.match(/=/g) || []).length >= 2) eq = eq.split(/\s+dan\s+|\s*;\s*/i).map((x) => x.trim()).filter(Boolean).join('; ');
    return eq;
  }
  return s;
}

const NUMBER_WORDS = {
  nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
};
const SCALE_WORDS = new Set(['sepuluh', 'sebelas', 'belas', 'puluh', 'seratus', 'ratus', 'seribu', 'ribu', 'juta']);
const isNumWord = (w) => Object.hasOwn(NUMBER_WORDS, w) || SCALE_WORDS.has(w);

function parseIndonesianNumber(words) {
  let total = 0, group = 0, pend = 0;
  for (const w of words) {
    if (Object.hasOwn(NUMBER_WORDS, w)) pend = NUMBER_WORDS[w];
    else if (w === 'sepuluh') group += 10;
    else if (w === 'sebelas') group += 11;
    else if (w === 'belas') { group += pend + 10; pend = 0; }
    else if (w === 'puluh') { group += (pend || 1) * 10; pend = 0; }
    else if (w === 'seratus') group += 100;
    else if (w === 'ratus') { group += (pend || 1) * 100; pend = 0; }
    else if (w === 'seribu') { total += 1000; }
    else if (w === 'ribu') { total += ((group + pend) || 1) * 1000; group = 0; pend = 0; }
    else if (w === 'juta') { total += ((group + pend) || 1) * 1e6; group = 0; pend = 0; }
  }
  return total + group + pend;
}

/** "tiga tambah empat" → "3 tambah 4" (hanya bila tidak ada angka lain). */
function wordsToNumbers(s) {
  if (/\d/.test(s)) return s;
  const toks = s.split(/\s+/);
  if (!toks.some((t) => isNumWord(t.toLowerCase()))) return s;
  const out = [];
  for (let i = 0; i < toks.length;) {
    if (isNumWord(toks[i].toLowerCase())) {
      const run = [];
      while (i < toks.length && isNumWord(toks[i].toLowerCase())) run.push(toks[i++].toLowerCase());
      out.push(String(parseIndonesianNumber(run)));
    } else out.push(toks[i++]);
  }
  return out.join(' ');
}

const PREFIX_FN = /\b(sin|cos|tan|asin|acos|atan|sec|csc|cot|sinh|cosh|tanh|ln|sqrt|cbrt|exp|abs)(?=\d|\.\d)/gi;
const PREFIX_LOG = /\blog(?=\d|\.\d)(?!(?:2|10)(?![\d.]))/gi; // log2 / log10 tetap nama fungsi sendiri

/** Teks → ekspresi murni untuk parser kanonis. */
function symbolize(text) {
  let s = neg(String(text));
  s = wordsToNumbers(s);
  // n!! = faktorial ganda (5!! = 5×3×1), bukan (n!)!. Untuk yang itu tulis (5!)!.
  s = s.replace(/(?<![\w.!])(\d+)\s*!!(?![!=])/g, (_, v) => {
    const n = Number(v);
    if (n > 300) throw new ZError('Faktorial ganda dibatasi sampai 300!!');
    const factors = [];
    for (let k = n; k > 1; k -= 2) factors.push(k);
    return `(${factors.join('*') || '1'})`;
  });
  if (/\)\s*!!(?!=)/.test(s)) throw new ZError('Faktorial ganda hanya untuk angka bulat langsung, mis. 5!!', 'Untuk faktorial dua kali tulis ((3+2)!)!');
  if (/÷/.test(s)) s = s.replace(/(?<![\d.)^])(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?![\d.])/g, '($1/$2)').replace(/÷/g, '/');
  // 1.000.000 → 1000000 ; 1.234,56 → 1234.56.
  // Di dalam pemanggilan fungsi, koma adalah pemisah argumen dan titik
  // mempertahankan makna desimal: round(2.567,2) berarti round(2.567, 2).
  const insideFunctionArgs = (source, index) => {
    let depth = 0, open = -1;
    for (let i = index - 1; i >= 0; i--) {
      if (source[i] === ')') depth++;
      else if (source[i] === '(') {
        if (depth === 0) { open = i; break; }
        depth--;
      }
    }
    if (open < 0) return false;
    return /[A-Za-z_]\w*\s*$/.test(source.slice(0, open));
  };
  s = s.replace(/\b\d{1,3}(?:\.\d{3})+,\d+\b/g, (t, offset, source) =>
    insideFunctionArgs(source, offset) ? t : t.replace(/\./g, '').replace(',', '.')
  );
  s = s.replace(/\b\d{1,3}(?:\.\d{3}){2,}\b/g, (t) => t.replace(/\./g, ''));
  // "a mod b" → "a % b": tanpa ini ekspresi jatuh ke evaluator legacy berbasis Number (9007199254740993 mod 10 → 2, seharusnya 3).
  s = s.replace(/(?<=[\w).])\s+mod(?:ulo)?\s+([+-]?)([\w.]+|\([^()]*\))/gi, (match, sign, operand) => {
    if (!sign) return ` % ${operand}`;
    return /^\d/.test(operand) ? ` % (${sign}${operand})` : match; // "% -3" akan terbaca sebagai literal persen
  });
  // koma desimal hanya pada ekspresi hitung murni (tanpa fungsi/daftar)
  if (/^[\d\s+\-*/^().,%×÷:]+$/.test(s) && /\d,\d/.test(s) && !/[(]\s*[^()]*\d\s*,\s*\d[^()]*[)]/.test(s)) s = s.replace(/(?<=\d),(?=\d)/g, '.');
  s = s.replace(/(?<=\d)\s+x\s+(?=\d)/gi, ' * ');
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*(?:derajat|degrees?|deg)\b/gi, '$1°');
  s = s.replace(/(\d+(?:\.\d+)?)\s*°/g, '__rad($1*pi/180)');
  s = s.replace(/(\d+(?:\.\d+)?)\s*(?:rad|radians?)\b/gi, '__rad($1)');
  s = s.replace(/\blog\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s+?(-?\d+(?:\.\d+)?)\s*\)|\blog\s*\(\s*(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\s*\)/gi, (_, a, b, c, d) => `logb(${b ?? d}, ${a ?? c})`);
  s = s.replace(/\b(sin|cos|tan)\s*\^\s*([2-9])\s*(\((?:[^()]|\([^()]*\))*\))/gi, '($1$3)^$2');
  s = s.replace(/\bakar\s+pangkat\s+(\d+)\s+(?:dari\s+)?\(?\s*(-\d+(?:\.\d+)?)\s*\)?/gi, 'root($1,$2)');
  s = s.replace(PREFIX_FN, '$1 ').replace(PREFIX_LOG, 'log ');
  s = s.replace(/^persen\s+(\d+(?:\.\d+)?)\s+dari\s+(\d+(?:\.\d+)?)$/i, '($1/100*$2)');
  s = s.replace(/\|([^|]+)\|/g, 'abs($1)');
  s = s.replace(/\b(\d+)\s*n?c(?:r)\s*(\d+)\b/gi, 'comb($1,$2)').replace(/\bC\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, 'comb($1,$2)').replace(/\b(?:nPr|P)\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, 'perm($1,$2)');
  s = s.replace(/\b(\d+)\s*npr\s*(\d+)\b/gi, 'perm($1,$2)').replace(/\b(\d+)\s*permutasi\s*(\d+)\b/gi, 'perm($1,$2)');
  // daftar: min 3 5 2 / max 1,2,3 / sum 1 2 3 → fungsi(...)
  const list = s.match(/^(min|max|sum|gcd|lcm)\s+(-?\d+(?:\.\d+)?(?:\s*[,\s]\s*-?\d+(?:\.\d+)?)+)$/i);
  if (list) s = `${list[1].toLowerCase()}(${list[2].trim().split(/\s*,\s*|\s+/).join(',')})`;
  s = P.normalize(s, { mulX: false, strip: true });
  // persen: 100 + 10% → 100 + 10% dari 100 ; 50% → 0.5
  const chain = s.match(/^(.+?)((?:\s*[+-]\s*\d+(?:\.\d+)?\s*%){2,})$/);
  const pct = chain ? null : s.match(/^(.+?)\s*([+-])\s*(\d+(?:\.\d+)?)\s*%$/);
  if (chain) s = [...chain[2].matchAll(/([+-])\s*(\d+(?:\.\d+)?)/g)].reduce((acc, [, op, p]) => `(${acc})*(100${op}${p})/100`, chain[1]);
  else if (pct) s = `(${pct[1]}) ${pct[2]} (${pct[1]})*${pct[3]}/100`;
  else s = s.replace(/(\d+(?:\.\d+)?)\s*%(?!\s*[\d(a-z])/gi, '($1/100)');
  return s.replace(/\s+/g, ' ').trim();
}

/** clean + toCommand. */
function prepare(raw) { return toCommand(clean(raw)); }

module.exports = { clean, toCommand, symbolize, prepare, shapeFromProduct, parseIndonesianNumber };
