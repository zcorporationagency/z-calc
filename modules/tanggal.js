'use strict';
/** Tanggal: hari apa, selisih hari, tambah/kurang waktu, umur. Semua dihitung dalam UTC (tanpa efek zona waktu). */
const { ZError } = require('../utils/guard');

const MONTHS = { januari: 0, jan: 0, februari: 1, feb: 1, maret: 2, mar: 2, april: 3, apr: 3, mei: 4, juni: 5, jun: 5, juli: 6, jul: 6, agustus: 7, agu: 7, agt: 7, aug: 7, september: 8, sep: 8, sept: 8, oktober: 9, okt: 9, oct: 9, november: 10, nov: 10, desember: 11, des: 11, dec: 11 };
const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DATE = `(?:\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}/\\d{1,2}/\\d{4}|\\d{1,2}\\s+(?:${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')})\\.?\\s+\\d{4}|hari ini|sekarang)`;
const UNIT = '(hari|minggu|bulan|tahun)';
const RE = {
  weekday: new RegExp(`^(?:hari\\s+apa|hari)\\s+(?:tanggal\\s+)?(${DATE})$`, 'i'),
  diff: new RegExp(`^(?:selisih(?:\\s+hari)?|jarak|hari\\s+(?:dari|antara))\\s+(${DATE})\\s+(?:dan\\s+|sampai\\s+|hingga\\s+|ke\\s+|s/d\\s+|-\\s*)?(${DATE})$`, 'i'),
  add: new RegExp(`^(${DATE})\\s*([+-])\\s*(\\d+)\\s*${UNIT}$`, 'i'),
  rel: new RegExp(`^(\\d+)\\s*${UNIT}\\s+(setelah|sebelum|lagi\\s+dari|dari)\\s+(${DATE})$`, 'i'),
  age: new RegExp(`^umur\\s+(?:dari\\s+|lahir\\s+)*(${DATE})$`, 'i'),
};

const utc = (y, m, d) => { const t = new Date(Date.UTC(2000, m, d)); t.setUTCFullYear(y); return t; };
function today() { const n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); }

function parseDate(text) {
  const s = String(text).trim().toLowerCase().replace(/\.$/, '');
  if (s === 'hari ini' || s === 'sekarang') return today();
  let y, m, d, mt;
  if ((mt = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +mt[1]; m = +mt[2] - 1; d = +mt[3]; }
  else if ((mt = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +mt[1]; m = +mt[2] - 1; y = +mt[3]; }
  else if ((mt = s.match(/^(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})$/))) { d = +mt[1]; m = MONTHS[mt[2]]; y = +mt[3]; }
  else throw new ZError(`Format tanggal tidak dikenali: ${text}`, 'Pakai 2026-12-07, 07/12/2026, atau 7 Desember 2026');
  const date = utc(y, m, d);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m || date.getUTCDate() !== d) throw new ZError(`Tanggal tidak ada di kalender: ${text}`);
  return date;
}
const fmtDate = (t) => `${DAY_NAMES[t.getUTCDay()]}, ${t.getUTCDate()} ${MONTH_NAMES[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
const days = (a, b) => Math.round((b - a) / 86400000);

function addMonths(date, k) {
  const y = date.getUTCFullYear(), m = date.getUTCMonth() + k, d = date.getUTCDate();
  const first = utc(y + Math.floor(m / 12), ((m % 12) + 12) % 12, 1);
  const last = new Date(first); last.setUTCMonth(first.getUTCMonth() + 1, 0);
  return utc(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last.getUTCDate()));
}
function shift(date, sign, n, unit) {
  if (!Number.isSafeInteger(n) || n < 0 || ![-1, 1].includes(sign)) {
    throw new ZError('Jumlah pergeseran tanggal harus berupa integer aman dan tidak negatif');
  }
  let shifted;
  switch (unit) {
    case 'hari': shifted = new Date(date.getTime() + sign * n * 86400000); break;
    case 'minggu': shifted = new Date(date.getTime() + sign * n * 7 * 86400000); break;
    case 'bulan': shifted = addMonths(date, sign * n); break;
    case 'tahun': shifted = addMonths(date, sign * n * 12); break;
    default: throw new ZError(`Satuan waktu tidak dikenal: ${unit}`);
  }
  if (!Number.isFinite(shifted.getTime())) throw new ZError('Tanggal hasil berada di luar rentang kalender yang didukung');
  return shifted;
}
/** Selisih kalender: tahun, bulan, hari (a ≤ b). */
function ymd(a, b) {
  if (b < a) throw new ZError('Perincian kalender memerlukan tanggal awal tidak setelah tanggal akhir');
  // Decompose by completed calendar anniversaries. addMonths clamps month-end
  // dates (e.g. 31 Jan → 28/29 Feb, 29 Feb → 28 Feb in a non-leap year).
  let totalMonths = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  let anchor = addMonths(a, totalMonths);
  if (anchor > b) { totalMonths--; anchor = addMonths(a, totalMonths); }
  const y = Math.floor(totalMonths / 12);
  const m = totalMonths % 12;
  const d = days(anchor, b);
  return { y, m, d };
}

module.exports = {
  name: 'tanggal',
  description: 'Tanggal: hari apa, selisih hari, tambah/kurang hari-bulan-tahun, umur',
  keywords: [],
  patterns: [{ re: { test: (t) => Object.values(RE).some((r) => r.test(t.trim())) }, w: 45 }],
  formulas: { selisih: 'selisih hari = (tanggal₂ − tanggal₁) dalam hari kalender' },
  note: 'Tanggal',
  parseDate, fmtDate,
  solve(input) {
    const t = input.trim(); let m;
    if ((m = RE.weekday.exec(t))) { const d = parseDate(m[1]); return { formula: ['Hari dalam pekan dari kalender Gregorian'], subst: fmtDate(d), steps: [`${m[1]} → ${fmtDate(d)}`], result: d.getUTCDay(), resultLines: [DAY_NAMES[d.getUTCDay()]], notes: [fmtDate(d)], verificationSpec: { kind: 'calendar', context: { operation: 'weekday', date: d.toISOString().slice(0, 10) } } }; }
    if ((m = RE.diff.exec(t))) {
      let a = parseDate(m[1]), b = parseDate(m[2]); const swapped = b < a; if (swapped) [a, b] = [b, a];
      const n = days(a, b), { y, m: mo, d } = ymd(a, b);
      return { formula: ['selisih = tanggal₂ − tanggal₁'], subst: `${fmtDate(a)} → ${fmtDate(b)}`, steps: [`${n} hari = ${Math.floor(n / 7)} minggu ${n % 7} hari`, `≈ ${y} tahun ${mo} bulan ${d} hari`], result: n, unit: 'hari', notes: swapped ? ['Tanggal diurutkan dari yang lebih awal'] : undefined, verificationSpec: { kind: 'calendar', context: { operation: 'date-diff', start: a.toISOString(), end: b.toISOString() } } };
    }
    if ((m = RE.add.exec(t))) { const d = parseDate(m[1]), r = shift(d, m[2] === '+' ? 1 : -1, +m[3], m[4].toLowerCase()); return { formula: ['tanggal ± jumlah satuan waktu'], subst: `${fmtDate(d)} ${m[2]} ${m[3]} ${m[4]}`, steps: [`${fmtDate(d)} ${m[2]} ${m[3]} ${m[4]} = ${fmtDate(r)}`], result: days(d, r), resultLines: [fmtDate(r)], verificationSpec: { kind: 'calendar', context: { operation: 'date-shift', base: d.toISOString(), amount: Number(m[3]), unit: m[4].toLowerCase(), sign: m[2] === '+' ? 1 : -1 } } }; }
    if ((m = RE.rel.exec(t))) { const d = parseDate(m[4]), before = /sebelum/i.test(m[3]), r = shift(d, before ? -1 : 1, +m[1], m[2].toLowerCase()); return { formula: ['tanggal ± jumlah satuan waktu'], subst: `${m[1]} ${m[2]} ${m[3]} ${fmtDate(d)}`, steps: [`${fmtDate(d)} ${before ? '−' : '+'} ${m[1]} ${m[2]} = ${fmtDate(r)}`], result: days(d, r), resultLines: [fmtDate(r)], verificationSpec: { kind: 'calendar', context: { operation: 'date-shift', base: d.toISOString(), amount: Number(m[1]), unit: m[2].toLowerCase(), sign: before ? -1 : 1 } } }; }
    if ((m = RE.age.exec(t))) {
      const b = parseDate(m[1]), now = today();
      if (b > now) throw new ZError('Tanggal lahir ada di masa depan');
      const { y, m: mo, d } = ymd(b, now);
      return { formula: ['umur = hari ini − tanggal lahir'], subst: `${fmtDate(b)} → ${fmtDate(now)}`, steps: [`${y} tahun ${mo} bulan ${d} hari`, `= ${days(b, now)} hari`], result: y, unit: 'tahun', resultLines: [`${y} tahun ${mo} bulan ${d} hari`], notes: ['Dihitung terhadap tanggal di perangkat ini'], verificationSpec: { kind: 'calendar', context: { operation: 'age-years', birth: b.toISOString(), today: now.toISOString() } } };
    }
    throw new ZError('Perintah tanggal belum dikenali');
  },
};
