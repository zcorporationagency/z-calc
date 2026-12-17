'use strict';
/** Konversi satuan: panjang, massa, waktu, sudut, luas, volume, kecepatan, data, suhu. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');

const CAT = {
  panjang: { km: 1000, hm: 100, dam: 10, m: 1, dm: 0.1, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  massa: { ton: 1000, kwintal: 100, kg: 1, hg: 0.1, dag: 0.01, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125 },
  waktu: { ms: 0.001, detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800, tahun: 31557600 },
  sudut: { rad: 1, deg: Math.PI / 180, grad: Math.PI / 200, putaran: 2 * Math.PI },
  luas: { m2: 1, km2: 1e6, cm2: 1e-4, ha: 1e4, are: 100 },
  volume: { l: 1, ml: 0.001, m3: 1000, cm3: 0.001, gal: 3.785411784, cup_us: 0.2365882365 },
  kecepatan: { 'm/s': 1, 'km/jam': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  data: { bit: 0.125, byte: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 },
  suhu: { c: 1, f: 1, k: 1, r: 1 },
};
const ALIAS = {
  kilometer: 'km', meter: 'm', sentimeter: 'cm', centimeter: 'cm', milimeter: 'mm', inci: 'in', inch: 'in', kaki: 'ft', foot: 'ft', feet: 'ft', yard: 'yd', mile: 'mi', mil: 'mi',
  kilogram: 'kg', gram: 'g', miligram: 'mg', pound: 'lb', pon: 'lb', ons: 'hg', derajat: 'deg', degree: 'deg', degrees: 'deg', radian: 'rad', celsius: 'c', celcius: 'c', fahrenheit: 'f', kelvin: 'k', reamur: 'r',
  'derajat celsius': 'c', 'derajat fahrenheit': 'f', second: 'detik', sekon: 'detik', s: 'detik', sec: 'detik', min: 'menit', minute: 'menit', h: 'jam', hour: 'jam', d: 'hari', day: 'hari',
  liter: 'l', mililiter: 'ml', cup: 'cup_us', cups: 'cup_us', 'us cup': 'cup_us', 'us cups': 'cup_us', 'km/h': 'km/jam', kph: 'km/jam', 'km/jam': 'km/jam', 'm/s': 'm/s', byte: 'byte', bytes: 'byte', kilobyte: 'kb', megabyte: 'mb', gigabyte: 'gb', hektar: 'ha',
  // English plurals and spellings
  miles: 'mi', yards: 'yd', inches: 'in', pounds: 'lb', lbs: 'lb', ounce: 'oz', ounces: 'oz', gallon: 'gal', gallons: 'gal', litre: 'l', litres: 'l', liters: 'l',
  metres: 'm', meters: 'm', metre: 'm', kilometers: 'km', kilometres: 'km', centimeters: 'cm', millimeters: 'mm', grams: 'g', kilograms: 'kg', tonne: 'ton', tonnes: 'ton', tons: 'ton',
  days: 'hari', week: 'minggu', weeks: 'minggu', year: 'tahun', years: 'tahun', hours: 'jam', minutes: 'menit', seconds: 'detik', knots: 'knot', hectare: 'ha', hectares: 'ha', radians: 'rad',
};
const LABEL = { c: '°C', f: '°F', k: 'K', r: '°R', deg: '°', m2: 'm²', km2: 'km²', cm2: 'cm²', m3: 'm³', cm3: 'cm³', um: 'µm', cup_us: 'US cup' };
const find = (w) => {
  let k = w.toLowerCase().replace(/[°º]/g, '').replace(/\s+/g, ' ').trim();
  if (k === 'µm') k = 'um';
  k = ALIAS[k] || k;
  const cat = Object.keys(CAT).find((c) => k in CAT[c]);
  return cat ? { k, cat } : null;
};
const lab = (k) => LABEL[k] || k;
const TO_C = { c: (v) => v, f: (v) => ((v - 32) * 5) / 9, k: (v) => v - 273.15, r: (v) => (v * 5) / 4 };
const FROM_C = { c: (v) => v, f: (v) => (v * 9) / 5 + 32, k: (v) => v + 273.15, r: (v) => (v * 4) / 5 };
const TF = { f: '°C = (°F − 32) × 5/9', k: '°C = K − 273.15', r: '°C = °R × 5/4', c: '°C' };
const FT = { f: '°F = °C × 9/5 + 32', k: 'K = °C + 273.15', r: '°R = °C × 4/5', c: '°C' };

/** Cari satuan dari 1–3 kata terakhir. */
function tailUnit(str) {
  const w = str.trim().split(/\s+/);
  for (let k = Math.min(3, w.length); k >= 1; k--) {
    const u = find(w.slice(-k).join(' '));
    if (u) return { u, head: w.slice(0, -k).join(' ') };
  }
  return null;
}

module.exports = {
  name: 'konversi',
  description: 'Konversi satuan: panjang, massa, waktu, sudut, luas, volume, kecepatan, data, suhu',
  keywords: ['konversi', 'konversikan', 'ubah', 'convert'],
  patterns: [{ re: /^\s*(?:konversi(?:kan)?\s+|ubah\s+|convert\s+)?[-\d.+*/^()πpi\s]*\d?\s*[a-zµ°][^\s]*(?:\s+[a-z]+)?\s+(?:ke|to|dalam|menjadi|->|→)\s+[a-zµ°]/i, w: 9 }],
  formulas: { panjang: '1 km = 1000 m', massa: '1 kg = 1000 g', suhu: '°C = (°F − 32) × 5/9', sudut: 'rad = derajat × π/180', data: '1 KB = 1024 byte' },
  note: 'Konversi satuan',
  solve(input, ctx) {
    const m = input.match(/^\s*(?:konversi(?:kan)?|ubah|convert)?\s*(.+?)\s+(?:ke|to|dalam|menjadi|->|→)\s+(.+?)\s*$/i);
    if (!m) throw new ZError('Format konversi: <nilai> <satuan> ke <satuan>', 'Contoh: 5 km ke m');
    const left = m[1].replace(/(\d)([a-zA-Zµ°])/g, '$1 $2');
    const from = tailUnit(left);
    if (!from || !from.head) throw new ZError('Satuan asal atau nilai tidak ditemukan', 'Contoh: 100 F ke C');
    const to = find(m[2]);
    if (!to) throw new ZError(`Satuan tujuan tidak dikenal: "${m[2]}"`, 'Coba: km, m, cm, kg, g, jam, C, F, K, rad, derajat, MB, ...');
    if (from.u.cat !== to.cat) throw new ZError(`Tidak bisa mengonversi ${from.u.cat} ke ${to.cat}`, 'Pastikan kedua satuan sejenis');
    const v = ctx.calc(from.head), a = from.u.k, b = to.k, cat = to.cat;
    if (cat === 'suhu') {
      const c = TO_C[a](v), r = FROM_C[b](c);
      const steps = a === b ? ['Satuan sama'] : [a !== 'c' ? `${lab('c')} = ${fmt.num(c)}  (${TF[a]})` : null, b !== 'c' ? `${lab(b)} = ${fmt.num(r)}  (${FT[b]})` : null].filter(Boolean);
      return { formula: [a !== 'c' ? TF[a] : null, b !== 'c' ? FT[b] : null].filter(Boolean).map(ctx.t), subst: `${fmt.num(v)} ${lab(a)} → ${lab(b)}`, steps: steps.map(ctx.t), result: r, unit: ctx.t(lab(b)).trim(), verificationSpec: { kind: 'unit-conversion', context: { category: cat, from: a, to: b, value: v } } };
    }
    const ratio = CAT[cat][a] / CAT[cat][b], res = v * ratio;
    return {
      formula: ctx.t(`1 ${lab(a)} = ${fmt.num(ratio)} ${lab(b)}`), subst: ctx.t(`${fmt.num(v)} ${lab(a)} × ${fmt.num(ratio)}`),
      steps: [ctx.t(`${fmt.num(v)} × ${fmt.num(ratio)} = ${fmt.num(res)}`)], result: res, unit: ctx.t(lab(b)), verificationSpec: { kind: 'unit-conversion', context: { category: cat, from: a, to: b, value: v } },
    };
  },
};
