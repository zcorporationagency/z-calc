'use strict';
const { ZError } = require('../utils/guard');
const nlpData = require('../language/data');
/**
 * Pemahaman bahasa Indonesia sehari-hari (berbasis aturan, offline).
 *
 * Dijalankan SEBELUM prepare: kalimat santai/typo/angka-kata diubah ke bentuk baku
 * yang sudah dipahami mesin hitung. Tidak menghitung apa pun.
 *
 *   understand(text)  → kalimat baku (satu soal)
 *   splitTasks(text)  → daftar soal bila satu pesan berisi beberapa soal
 */

/* ------------------------------------------------------------------ angka kata */
const DIGIT = { nol: 0, kosong: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
const BIG = { ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9, milyar: 1e9, triliun: 1e12 };
const LEAD = { sepuluh: [10, 0], sebelas: [11, 0], seratus: [100, 0], seribu: [0, 1e3], sejuta: [0, 1e6], semiliar: [0, 1e9] };
const WORDS = [...Object.keys(DIGIT), ...Object.keys(LEAD), 'belas', 'puluh', 'ratus', ...Object.keys(BIG)];
const NUMTOK = '\\d+(?:[.,]\\d+)?';
const WORD = `(?:${WORDS.join('|')})`;
// rangkaian: dimulai angka-kata (bukan "ribu" telanjang) ATAU angka yang diikuti kata skala
const STARTER = `(?:${[...Object.keys(DIGIT), ...Object.keys(LEAD)].join('|')})`;
const SCALE = `(?:belas|puluh|ratus|${Object.keys(BIG).join('|')})`;
const RUN = new RegExp(`(?<![\\p{L}\\d_.,])(?:${NUMTOK}(?=\\s*${SCALE}(?![\\p{L}\\d_]))|${STARTER}(?![\\p{L}\\d_]))(?:\\s*(?:${WORD}|koma(?=\\s+${STARTER}))(?![\\p{L}\\d_]))*`, 'giu');

const tidy = (v) => String(+v.toPrecision(15));

function runValue(tokens) {
  let total = 0, group = 0, pend = null, frac = null;
  const flush = () => { if (frac !== null) { pend = Number(`${pend || 0}.${frac}`); frac = null; } };
  for (const w of tokens) {
    if (w === 'koma') { frac = ''; continue; }
    if (frac !== null && w in DIGIT) { frac += DIGIT[w]; continue; }
    flush();
    if (/^\d/.test(w)) pend = Number(w.replace(',', '.'));
    else if (w in DIGIT) pend = DIGIT[w];
    else if (w in LEAD) { group += LEAD[w][0]; total += LEAD[w][1]; }
    else if (w === 'belas') { group += (pend || 0) + 10; pend = null; }
    else if (w === 'puluh') { group += (pend ?? 1) * 10; pend = null; }
    else if (w === 'ratus') { group += (pend ?? 1) * 100; pend = null; }
    else if (w in BIG) { const base = group + (pend || 0); total += (base || 1) * BIG[w]; group = 0; pend = null; }
  }
  flush();
  return total + group + (pend || 0);
}

const ORD = { dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };

function numberWords(s) {
  s = nlpData.normalizeSpokenNumbers(s);
  // pecahan kata: seperempat, dua pertiga, tiga per empat, setengah
  const ordRe = Object.keys(ORD).join('|');
  s = s.replace(new RegExp(`\\b(?:(${STARTER}|\\d+)\\s+)?per\\s?(${ordRe})\\b`, 'gi'), (m, a, b) => {
    if (a === undefined) return /^per\s/i.test(m) ? m : `(1/${ORD[b.toLowerCase()]})`; // "per dua" (tiap dua) dibiarkan
    const top = /^\d+$/.test(a) ? Number(a) : runValue([a.toLowerCase()]);
    return `(${top}/${ORD[b.toLowerCase()]})`;
  });
  s = s.replace(new RegExp(`\\bseper\\s?(${ordRe})\\b`, 'gi'), (_, b) => `(1/${ORD[b.toLowerCase()]})`).replace(/\bseper\s?seratus\b/gi, '(1/100)');
  s = s.replace(new RegExp(`(?<![\\p{L}\\d_.,])(\\d+|${STARTER})\\s+setengah(?![\\p{L}])`, 'giu'), (_, a) => `${/^\d/.test(a) ? a : runValue([a.toLowerCase()])}.5`);
  s = s.replace(new RegExp(`\\bsetengah(?=\\s+(?:${Object.keys(BIG).join('|')}|jam)\\b)`, 'gi'), '0.5');
  s = s.replace(RUN, (m) => tidy(runValue(m.toLowerCase().match(/\d+(?:[.,]\d+)?|\p{L}+/gu))));
  s = s.replace(/\bsetengah\b(?!\s+(?:lingkaran|bola))/gi, '(1/2)');
  return s;
}

/* ------------------------------------------------------------------ ejaan & basa-basi */
function spelling(s) {
  return nlpData.normalizeTypingVariants(s, 'id')
    // Multi-token and context-sensitive transformations remain in JavaScript.
    .replace(/\brata(?:2|-2)(?![\d.,])|\brata\s?rata\b/gi, 'rata-rata')
    .replace(/\bdi[\s-]+(kali|kalikan|bagi|tambah|tambahkan|kurang|kurangi|pangkatkan|akar|akarkan|kuadratkan|jumlahkan)\b/gi, 'di$1')
    .replace(/\bd(kali|bagi|tambah|kurang)\b/gi, 'di$1')
    .replace(/\bdikurang\b/gi, 'dikurangi')
    .replace(/\bdipangkatkan\b|\bdipangkat\b/gi, 'pangkat')
    .replace(/\bbg\b(?=\s+\d)/gi, 'bagi');
}

const LEAD_FILLER = /^(?:(?:tolong|coba|mohon|bantu(?:in)?|bantuin|hitung(?:kan|in|lah)?|dong|donk|kak|bang|gan|bro|halo|hai|hei|permisi|assalamualaikum|(?:saya|aku)\s+(?:mau|ingin)\s+(?:tanya|nanya|bertanya|tau|tahu)|mau\s+(?:tanya|nanya)|tanya|kalau|kira-?kira|berapa(?:kah)?(?:\s+(?:sih|ya|dong|hasil(?:nya)?(?:\s+dari)?))?|hasil(?:nya)?(?:\s+dari)?|nilai\s+dari|cari(?:kan|lah|in)?|tentukan(?:lah)?|sih|apa\s+(?:itu|hasil(?:nya)?)|jumlah(?=\s+dari\s+\d+\s*[%*/+]))\b[\s,:]*)+/i;
const TAIL_FILLER = /(?:[\s,]*\b(?:jadi(?:nya)?\s+berapa|itu\s+(?:berapa|hasilnya)|berapa(?:kah)?\s+(?:hasil(?:nya)?|nilai\s+[a-z])|hasil(?:nya)?\s+berapa|sama\s+dengan\s+berapa|berapa(?:kah)?(?:\s+(?:sih|ya|dong))?|dong|donk|apa\s+ya|ya|yah|sih|kak|bang|gan|bro|nih|deh|tolong|makasih|terima\s+kasih|pls|please))+\s*[?.!]*$/i;

function stripFiller(s) {
  let prev;
  if (/^(?:jika|bila|nilai\s+[a-z]\s+jika)\b/i.test(s)) return s.replace(/\s*[?.!]+$/, '');
  if (/=/.test(s)) s = s.replace(/[\s,.]+(?:maka\s+)?(?:berapa(?:kah)?\s+)?(?:nilai\s+)?(?<=\s)[a-z]\s*[?.]*$/i, (m) => (/berapa|nilai/i.test(m) ? '' : m));
  do {
    prev = s;
    s = s.replace(LEAD_FILLER, '').trim();
    // "... 2 jam berapa" hanya dibuang bila sisanya tetap bermakna
    const cut = s.replace(TAIL_FILLER, '').trim();
    if (cut && /[\d)]|\b(?:pi|ans|[a-z])\b/i.test(cut)) s = cut;
    s = s.replace(/\s*=\s*\?*$/, '').replace(/\s*\?+$/, '').trim();
  } while (s !== prev && s);
  return s || prev;
}

/* ------------------------------------------------------------------ perintah berbahasa Indonesia */
const N = '(-?\\d+(?:\\.\\d+)?%?|\\([^()]*\\))';
const LIST = '(-?\\d+(?:\\.\\d+)?(?:\\s*(?:,\\s*(?:dan\\s+)?|\\s+dan\\s+|\\s+)-?\\d+(?:\\.\\d+)?)+)';
const items = (t) => t.split(/\s*,\s*(?:dan\s+)?|\s+dan\s+|\s+/).filter(Boolean);
const wrap = (x) => (/^-/.test(x) ? `(${x})` : x);
const re = (body) => new RegExp(`^${body}$`, 'i');

/** [pola, pembentuk] — dicoba berurutan, hanya cocok bila seluruh kalimat berbentuk itu. */
const COMMANDS = [
  // deret 1..n
  [re(`(?:jumlah(?:kan)?|total(?:kan)?)(?:\\s+(?:bilangan|angka|semua|dari))*\\s+(\\d+)\\s+(?:sampai|hingga|s/d|sd)(?:\\s+dengan)?\\s+(\\d+)`), (m) => `(${m[1]}+${m[2]})*(${m[2]}-${m[1]}+1)/2`],
  [re(`(?:rata-rata|median|nilai tengah)\\s+(?:dari\\s+)?${LIST}`), (m, s) => `${/^rata/i.test(s) ? 'mean' : 'median'} ${items(m[1]).join(' ')}`],
  [re(`(?:jumlah(?:kan)?|total(?:kan)?)(?:\\s+(?:dari|semua|angka|bilangan))*\\s+${LIST}`), (m) => `sum(${items(m[1]).join(',')})`],
  [re(`(?:(?:nilai|bilangan|angka)\\s+)?(?:ter)?(?:kecil|rendah|minimum)\\s+(?:dari\\s+|di\\s+antara\\s+|antara\\s+)?${LIST}`), (m) => `min(${items(m[1]).join(',')})`],
  [re(`(?:(?:nilai|bilangan|angka)\\s+)?(?:ter)?(?:besar|tinggi|maksimum)\\s+(?:dari\\s+|di\\s+antara\\s+|antara\\s+)?${LIST}`), (m) => `max(${items(m[1]).join(',')})`],
  [re(`kalikan\\s+(?:semua\\s+)?${LIST.replace('\\s+dan\\s+', '\\s+(?:dan|dengan)\\s+')}`), (m) => items(m[1].replace(/\bdengan\b/gi, 'dan')).map(wrap).join(' * ')],
  [re(`(?:kalikan)\\s+${N}\\s+dengan\\s+${N}`), (m) => `${m[1]} * ${m[2]}`],
  [re(`(?:bagi(?:lah|kan)?)\\s+${N}\\s+(?:dengan|oleh)\\s+${N}`), (m) => `${m[1]} / ${m[2]}`],
  [re(`(?:kurang(?:i|kan)(?:lah)?)\\s+${N}\\s+dari\\s+${N}`), (m) => `${m[2]} - ${wrap(m[1])}`],
  [re(`(?:kurang(?:i|kan)?(?:lah)?)\\s+${N}\\s+(?:dengan|sebanyak|sama)\\s+${N}`), (m) => `${m[1]} - ${wrap(m[2])}`],
  [re(`(?:tambah(?:kan|i)?(?:lah)?)\\s+${N}\\s+(?:ke|kepada|pada)\\s+${N}`), (m) => `${m[2]} + ${wrap(m[1])}`],
  [re(`(?:tambah(?:kan|i)?(?:lah)?)\\s+${N}\\s+(?:dengan|dan|sama)\\s+${N}`), (m) => `${m[1]} + ${wrap(m[2])}`],
  [re(`selisih(?:\\s+(?:dari|antara))?\\s+${N}\\s+(?:dan|dengan)\\s+${N}`), (m) => `abs(${m[1]} - ${wrap(m[2])})`],
  [re(`(?:hasil\\s+)?(?:jumlah|penjumlahan)\\s+(?:dari\\s+)?${N}\\s+(?:dan|dengan)\\s+${N}`), (m) => `${m[1]} + ${wrap(m[2])}`],
  [re(`sisa(?:\\s+hasil)?\\s+bagi\\s+${N}\\s+(?:dengan|oleh)\\s+${N}`), (m) => `${m[1]} mod ${m[2]}`],
  [re(`${N}\\s+(?:ditambah|tambah|plus|\\+)\\s+(\\d+(?:\\.\\d+)?)\\s*(?:persen|%)`), (m) => `${m[1]} + ${m[2]}%`],
  [re(`${N}\\s+(?:dikurangi|kurang|minus|-)\\s+(\\d+(?:\\.\\d+)?)\\s*(?:persen|%)`), (m) => `${m[1]} - ${m[2]}%`],
  [re(`diskon\\s+(\\d+(?:\\.\\d+)?)\\s*(?:persen|%)\\s+dari\\s+(\\d+(?:\\.\\d+)?)`), (m) => `diskon ${m[1]}% ${m[2]}`],
  // "pajak 10% dari 500000" = BESAR pajaknya (50000). Dulu dipetakan ke "ppn 10% 500000" yang berarti TOTAL (550000).
  [re(`(ppn|pajak)\\s+(\\d+(?:[.,]\\d+)*)\\s*(?:persen|%)\\s+(?:dari|atas)\\s+(?:rp\\.?\\s*)?(\\d+(?:[.,]\\d+)*)`), (m) => `${m[1].toLowerCase()} ${m[2]}% dari ${m[3]}`],
  [re(`(\\d+(?:\\.\\d+)?)\\s+kali\\s+lipat\\s+(?:dari\\s+)?${N}`), (m) => `${m[1]} * ${m[2]}`],
  [re(`(?:akar\\s+)?pangkat\\s+dua\\s+dari\\s+${N}`), (m) => (/^akar/i.test(m.input) ? `sqrt(${m[1]})` : `${wrap(m[1])}^2`)],
  [re(`kuadrat\\s+(?:dari\\s+)?${N}`), (m) => `${wrap(m[1])}^2`],
  [re(`(?:kubik|kubus)\\s+dari\\s+${N}`), (m) => `${wrap(m[1])}^3`],
  [re(`pangkat\\s+(\\d+)\\s+dari\\s+${N}`), (m) => `${wrap(m[2])}^${m[1]}`],
  [re(`${N}\\s+(?:di)?kuadrat(?:kan)?`), (m) => `${wrap(m[1])}^2`],
  [re(`(\\d+)\\s*C\\s*(\\d+)`), (m) => `comb(${m[1]},${m[2]})`],
  [re(`(\\d+)\\s*P\\s*(\\d+)`), (m) => `perm(${m[1]},${m[2]})`],
  [re(`(?:faktor|pembagi)(?:\\s+(?:dari|bilangan))?\\s+(\\d+)`), (m) => `faktor ${m[1]}`],
  // substitusi: jika x = 4, berapa 3x + 2
  [re(`(?:jika|bila|kalau|diketahui)\\s+([a-z])\\s*=\\s*(-?\\d+(?:\\.\\d+)?)\\s*(?:,|maka)\\s*(?:maka\\s+)?(?:berapa(?:kah)?\\s+)?(?:(?:hasil|nilai)\\s+(?:dari\\s+)?)?([\\d\\s+\\-*/^().a-z]+)`), (m) => m[3].replace(new RegExp(`(\\d|\\))\\s*${m[1]}(?![a-z])`, 'gi'), `$1*(${m[2]})`).replace(new RegExp(`(?<![a-z])${m[1]}(?![a-z])`, 'gi'), `(${m[2]})`)],
];

const TIME = { detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800 };
const U = '(km|kilometer|meter|m|cm|sentimeter|mm|kg|kilogram|gram|g|ton|kwintal|ons|jam|menit|detik|hari|minggu|tahun|liter|ml|mililiter|celsius|fahrenheit|kelvin|reamur)';
COMMANDS.push(
  [re(`(?:hari\\s+ini|sekarang)\\s+(?:itu\\s+)?(?:hari|tanggal)\\s+(?:apa|berapa)(?:\\s+ya)?`), () => '0 hari dari sekarang'],
  [re(`(?:ada\\s+)?berapa\\s+${U}\\s+(?:dalam|di|untuk|dari)\\s+(\\d+(?:\\.\\d+)?)\\s+${U}`), (m) => `${m[2]} ${m[3]} ke ${m[1]}`],
  [re(`(?:${U}\\s+(?:dalam|dari)\\s+)(\\d+(?:\\.\\d+)?)\\s+${U}`), (m) => `${m[2]} ${m[3]} ke ${m[1]}`],
  [re(`(\\d+(?:\\.\\d+)?)\\s*${U}\\s+(?:sama\\s+dengan|setara(?:\\s+dengan)?|=)?\\s*berapa\\s+${U}`), (m) => `${m[1]} ${m[2]} ke ${m[3]}`],
  [re(`(\\d+)\\s*(jam|menit|hari|minggu)\\s+(\\d+)\\s*(menit|detik|jam)\\s+(?:(?:itu|sama\\s+dengan)\\s+)?(?:berapa|ke|dalam)\\s+(jam|menit|detik)`), (m) => `(${m[1]}*${TIME[m[2].toLowerCase()]} + ${m[3]}*${TIME[m[4].toLowerCase()]})/${TIME[m[5].toLowerCase()]}`],
  [re(`(\\d+(?:\\.\\d+)?)\\s*(?:meter|m)\\s*(?:per|/)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:detik|s)`), (m) => `${m[1]}/${m[2]}`],
  [re(`(?:simpan|set|ingat)\\s+(-?\\d+(?:\\.\\d+)?)\\s+(?:sebagai|ke|di)\\s+([a-z_]\\w*)`), (m) => `${m[2]} = ${m[1]}`],
  [re(`diskon\\s+(\\d+(?:\\.\\d+)?)\\s*(?:persen|%)\\s+dari\\s+(?:harga\\s+)?(\\d+(?:\\.\\d+)?)(?:\\s*rupiah)?`), (m) => `diskon ${m[1]}% ${m[2]}`],
  [re(`(?:(?:tanggal\\s+)?(\\d{1,2}\\s+[a-z]+\\s+\\d{4}))\\s+(?:itu\\s+)?(?:jatuh\\s+)?(?:pada\\s+)?hari\\s+apa`), (m) => `hari apa ${m[1]}`],
  [re(`(?:limit|lim)\\s+([a-z])\\s*(?:->|→|menuju|mendekati)\\s*(-?\\d+(?:\\.\\d+)?)\\s+(?:dari\\s+)?(.+)`), (m) => `limit ${m[3]} ${m[1]}->${m[2]}`],
);

/** Pertanyaan "A berapa persen dari B" (dicek sebelum kata "berapa" dibuang). */
function percentOf(raw) {
  const s = numberWords(spelling(String(raw))).replace(/\s*[?.!]+\s*$/, '').trim();
  const num = '(\\d+(?:[.,]\\d+)?)';
  const m = s.match(new RegExp(`^(?:berapa(?:kah)?\\s+persen(?:kah|nya)?\\s+${num}\\s+(?:dari|terhadap)\\s+${num}|${num}\\s+(?:itu\\s+)?(?:adalah\\s+)?berapa\\s+persen(?:nya)?\\s+(?:dari|terhadap)\\s+${num})$`, 'i'));
  if (!m) return null;
  const a = (m[1] || m[3]).replace(',', '.'), b = (m[2] || m[4]).replace(',', '.');
  return `${a} / ${b} * 100`;
}

const IS_DEFINITION = /^(?:fungsi\s+|def\s+)?[a-z_]\w*\s*\(\s*[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*\s*\)\s*(?::=|=)/i;
const OPERATOR_WORDS = /\b(?:dikali(?:kan)?|kali|dibagi|bagi|ditambah|tambah|dikurangi|kurang|pangkat|mod|dari|dengan|oleh|akar|persen|sin|cos|tan|log|ln|sqrt|x|rb|jt|ribu|juta)\b/gi;
const pureMath = (s) => !/\p{L}/u.test(s.replace(OPERATOR_WORDS, ' '));
const SYMBOLIC = /=|\b(?:turunan|integral|limit|sederhanakan|faktorkan|ekspansi|plot|grafik|tabel)\b/i;

/** Kalimat bebas → kalimat baku. `opts.thousands` = titik tiga digit dibaca ribuan (format Indonesia). */
function understand(raw, opts = {}) {
  let s = String(raw ?? '').replace(/[ ​\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || /\[/.test(s) || IS_DEFINITION.test(s)) return s;
  // "median 1,5 2,5 3,5" = desimal koma; harus dikunci sebelum tanda baca dibersihkan.
  // Hanya untuk perintah statistik tanpa operator. "1,2,3" dan "1, 2, 3" tetap daftar.
  const list = s.match(/^((?:median|mean|modus|rata-?\s?rata|jumlah|min|max|sum|varians|simpangan\s+baku|standar\s+deviasi)\s+)((?:-?\d+(?:,\d+)?[\s;]+)+-?\d+(?:,\d+)?)$/i);
  if (list && /\d,\d/.test(list[2])) {
    s = list[1] + list[2].replace(/,/g, '.');
    opts = { ...opts, thousands: false };
  }
  // Satu koma di perintah statistik bisa berarti desimal atau dua data: tanya, jangan tebak.
  if (/^(?:median|mean|modus|rata-?\s?rata|jumlah|min|max|sum|varians|simpangan\s+baku|standar\s+deviasi)\s+-?\d+,\d+$/i.test(s)) {
    throw new ZError('Koma di sini ambigu: desimal atau pemisah dua data?', 'Untuk dua data tulis "rata-rata 2, 5" (pakai spasi). Untuk desimal pakai titik: 2.5');
  }
  // "1,000,000" (dua kelompok koma atau lebih) pasti pemisah ribuan, hanya di hitungan murni.
  if (pureMath(s) && !/[a-z]\s*\(/i.test(s)) s = s.replace(/(?<![\d.,])[1-9]\d{0,2}(?:,\d{3}){2,}(?![\d,])/g, (t) => t.replace(/,/g, ''));
  // Desimal koma pada "r=1,5" atau angka bersatuan "1,5 km".
  if (!/\d,\d+,\d/.test(s)) s = s.replace(/(=\s*-?\d+),(\d{1,2})(?![\d,])/g, '$1.$2')
    .replace(/(?<![\d.,])(\d+),(\d{1,2})(?=\s*(?:km|cm|mm|m|kg|mg|g|ton|liter|ml|jam|menit|detik|celsius|fahrenheit|kelvin|c|f|k)\b)/gi, '$1.$2');
  s = spelling(s);
  s = stripFiller(s);

  // mata uang pada hitungan murni: "Rp 25.000 + Rp 15.500" (soal cerita dibiarkan)
  const noRp = s.replace(/\bRp\.?\s*(?=\d)/gi, '');
  if (noRp !== s && pureMath(noRp)) s = noRp;
  const noUnit = s.replace(/(?<=\d)\s*rupiah\b/gi, '');
  if (noUnit !== s && pureMath(noUnit)) s = noUnit;
  // titik ribuan: 24.000 → 24000 (0.625 tetap desimal)
  // titik ribuan gaya Indonesia: 24.000 → 24000. Desimal tetap: 2.5, 0.625, konstanta 3.141/2.718, dan di dalam fungsi round(2.567, 2)
  if (opts.thousands !== false && !/[a-z]\s*\([^)]*\d\.\d{3}/i.test(s)) s = s.replace(/(?<![\w.,])(?!3\.141(?!\d)|2\.718(?!\d))[1-9]\d{0,2}(?:\.\d{3})+(?![\d.])/g, (t) => t.replace(/\./g, ''));
  s = numberWords(s);
  // akhiran k: 25k = 25000 (bukan di persamaan/aljabar)
  if (!SYMBOLIC.test(s)) s = s.replace(/(?<![\w.,])(\d+(?:[.,]\d+)?)k\b/gi, (_, v) => tidy(Number(v.replace(',', '.')) * 1000));

  s = s.replace(/\b(sinus|cosinus|kosinus|tangen)\b(?:\s+dari)?/gi, (_, w) => ({ sinus: 'sin', cosinus: 'cos', kosinus: 'cos', tangen: 'tan' }[w.toLowerCase()]));
  s = s.replace(/\bbuka\s+kurung\b\s*/gi, '(').replace(/\s*\btutup\s+kurung\b/gi, ')');
  s = s.replace(/(?<![\w.])(\d+(?:\.\d+)?)\s+(?:di)?kuadrat(?:kan)?\b/gi, '$1^2');
  s = s.replace(/^(\d+(?:\.\d+)?)\s+per\s+(\d+(?:\.\d+)?)$/i, '$1 / $2');
  s = s.replace(/^pangkat\s+(\d+)\s+dari\s+(-?\d+(?:\.\d+)?)$/i, '$2^$1');
  s = s.replace(/(\d+)\s+faktorial\b/gi, '$1!');
  s = s.replace(/(\(\d+\/\d+\)|(?<![\d.])\d+\/\d+)\s+(?:bagian\s+)?dari\s+(\d+(?:\.\d+)?)$/i, (m, f, v) => `(${f.replace(/[()]/g, '')})*${v}`);

  // koma desimal pada hitungan murni: "3,5 x 2" (daftar "1,2,3" tidak disentuh)
  const guarded = /\b(?:mean|median|modus|rata-rata|min|max|sum|gcd|lcm|fpb|kpk|comb|perm|round|log|logb|root|pow|data|jumlah\w*|total\w*|varians|simpangan|statistik|peluang|kombinasi|permutasi|titik|garis|gradien)\b/i;
  if (!guarded.test(s) && !/\d,\d+,\d/.test(s) && !/[a-z]\s*\([^()]*,|\(\s*-?\d+\s*,/i.test(s) && pureMath(s)) s = s.replace(/(?<=\d),(?=\d)/g, '.');

  for (const [pattern, build] of COMMANDS) {
    const m = pattern.exec(s);
    if (m) { s = build(m, s); break; }
  }
  return s.replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------ banyak soal & lanjutan */
const CHAIN_WORDS = /\s*,?\s*\b(?:terus|habis\s+itu|abis\s+itu|setelah\s+itu|sesudah\s+itu|selanjutnya|lantas|kemudian|lalu)\b\s*/i;
const CONTINUE = /^(?:(?:hasil(?:nya)?(?:\s+tadi)?|yang\s+tadi|itu|tadi)\s+)?(?:di\s?)?(?:(?:kali(?:kan)?|bagi|tambah(?:kan)?|kurang(?:i)?|pangkat(?:kan)?|plus|minus|mod|modulo)\b|(?:kuadrat|akar|kubik)(?:kan)?\b|[*/+×÷^]|-\s)/i;
const HAS_OP = /\d\s*(?:[+\-*/^×÷:x]|\b(?:dikali\w*|kali|dibagi|bagi|ditambah|tambah|dikurangi|kurang|pangkat)\b|di\s*(?:kali|bagi|tambah|kurang)\w*)\s*[\w(√-]/i;

/** "dikali 2" / "hasilnya dibagi 3" / "terus tambah 5" → "ans * 2" (memakai hasil sebelumnya). */
function followUp(text) {
  const s = spelling(String(text).trim()).replace(/^(?:(?:terus|lalu|kemudian|sekarang|kalau|coba|nah|habis itu|setelah itu)\s+)+/i, '').replace(/\s*[?.!]+$/, '');
  if (!CONTINUE.test(s) || /^-\d/.test(s)) return null;
  // "minus 5 tambah 2" = hitungan baru dengan bilangan negatif; "minus 5" saja tetap lanjutan.
  if (/^minus\s+\d+(?:[.,]\d+)?\s*(?:[+*/^-]|(?:di)?(?:tambah|kurang|kurangi|kali|bagi|pangkat)\b|plus\b)/i.test(s)) return null;
  const body = stripFiller(numberWords(s).replace(/^(?:hasil(?:nya)?(?:\s+tadi)?|yang\s+tadi|itu|tadi)\s+/i, ''));
  if (/^(?:akar|kuadrat|kubik|kali|bagi|tambah|kurang|pangkat)$/i.test(s)) return null; // kata tunggal tanpa konteks, bukan lanjutan
  if (/=/.test(body)) return null;
  // "kalikan 4 dan 5", "bagi 100 dengan 8" punya dua operan → perintah utuh, bukan lanjutan
  if (/^\p{L}+\s+\(?-?\d[\d.,]*%?\)?(?:\s*,|\s+(?:dan|dengan|oleh|ke|kepada|pada|dari|sama|sebanyak)\s+\(?-?\d)/iu.test(body)) return null;
  if (/^(?:di)?kuadrat(?:kan)?$/i.test(body)) return 'ans ^ 2';
  if (/^(?:di)?kubik(?:kan)?$/i.test(body)) return 'ans ^ 3';
  if (/^(?:di)?akar(?:kan)?$/i.test(body)) return 'sqrt(ans)';
  const ops = [[/^(?:di)?kali(?:kan)?(?:\s+(?:dengan|sama))?\s+/i, '*'], [/^(?:di)?bagi(?:\s+(?:dengan|oleh|sama))?\s+/i, '/'], [/^(?:di)?tambah(?:kan)?(?:\s+(?:dengan|sama))?\s+|^plus\s+/i, '+'],
    [/^(?:di)?kurang(?:i)?(?:\s+(?:dengan|sama))?\s+|^minus\s+/i, '-'], [/^(?:di)?pangkat(?:kan)?\s+/i, '^'], [/^(?:di)?mod(?:ulo)?\s+/i, 'mod'], [/^([*/+×÷^-])\s*/, null]];
  for (const [r, op] of ops) {
    const m = body.match(r);
    if (!m) continue;
    const rest = understand(body.slice(m[0].length));
    const sym = op || m[1];
    return /^\d+(?:\.\d+)?$/.test(rest) ? `ans ${sym} ${rest}` : `ans ${sym} (${rest})`;
  }
  return null;
}

/** Pisahkan "terus / lalu" menjadi langkah HANYA bila bagian lanjutannya memang operasi (cerita tidak dipotong). */
function splitChain(line) {
  const parts = line.split(new RegExp(CHAIN_WORDS, 'gi')).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return [line];
  const ok = parts.slice(1).every((p) => CONTINUE.test(spelling(p)) || HAS_OP.test(p) || /^[a-z_]\w*\s*(?:[+\-*/^=]|\()/i.test(p) || /^\(?-?\d/.test(p) && !/\p{L}{4,}/u.test(p) || /^(?:turunan|integral|sin|cos|tan|akar|sqrt)\b/i.test(p));
  return ok ? parts : [line];
}

/**
 * Beberapa soal dalam satu pesan → daftar. Pemisah: ";" , baris "dan juga", atau koma berjarak
 * ("1 dikali 6 ,7 dikurang 6") bila KEDUA sisi merupakan operasi lengkap. "6,7" (tanpa spasi) = desimal.
 */
function splitTasks(raw) {
  const s = String(raw ?? '').trim();
  if (!s || /\[|=|\b[a-z]\s*=|\b(?:data|garis|titik)\b/i.test(s) || IS_DEFINITION.test(s)) return [s];
  const parts = s.split(/\s*;\s*|\s+,\s*|,\s+|\s+(?:dan|serta)\s+juga\s+|\s+sekalian\s+/i).map((x) => x.trim().replace(/^(?:dan|serta|terus|juga)\s+(?=\d)/i, '')).filter(Boolean);
  if (parts.length < 2) return [s];
  const complete = (p) => HAS_OP.test(numberWords(spelling(p))) && !CONTINUE.test(spelling(p));
  return parts.every(complete) ? parts : [s];
}

module.exports = { percentOf, understand, splitTasks, splitChain, followUp, numberWords, spelling, stripFiller };
