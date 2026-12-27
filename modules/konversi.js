'use strict';
/** Konversi satuan: panjang, massa, waktu, sudut, luas, volume, kecepatan, data, suhu. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const exactUnits = require('../core/precision/unit_factors');

const CAT = {
  panjang: { Mm: 1e6, km: 1000, hm: 100, dam: 10, m: 1, dm: 0.1, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  massa: { ton: 1000, kwintal: 100, kg: 1, hg: 0.1, dag: 0.01, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125 },
  waktu: { ms: 0.001, detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800, tahun: 31557600 },
  sudut: { rad: 1, deg: Math.PI / 180, grad: Math.PI / 200, putaran: 2 * Math.PI },
  luas: { m2: 1, km2: 1e6, cm2: 1e-4, ha: 1e4, are: 100 },
  volume: { l: 1, ml: 0.001, m3: 1000, cm3: 0.001, gal: 3.785411784, cup_us: 0.2365882365 },
  kecepatan: { 'm/s': 1, 'km/jam': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  data: { bit: 0.125, byte: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776, kib: 1024, mib: 1048576, gib: 1073741824, tib: 1099511627776 },
  energi: { j: 1, kj: 1000, mj: 1e6, mJ: 1e-3, cal: 4.184, kcal: 4184, wh: 3600, kwh: 3.6e6, ev: 1.602176634e-19 },
  daya: { w: 1, kw: 1000, mw: 1e6, mW: 1e-3, hp: 745.6998715822702 },
  tekanan: { pa: 1, kpa: 1000, mpa: 1e6, mPa: 1e-3, bar: 100000, mbar: 100, atm: 101325, mmhg: 133.322387415, psi: 6894.757293168 },
  gaya: { n: 1, kn: 1000, mn: 1e6, mN: 1e-3, dyn: 1e-5, lbf: 4.4482216152605 },
  frekuensi: { hz: 1, khz: 1e3, mhz: 1e6, mHz: 1e-3, ghz: 1e9 },
  suhu: { c: 1, f: 1, k: 1, r: 1 },
};
const ALIAS = {
  kilometer: 'km', meter: 'm', sentimeter: 'cm', centimeter: 'cm', milimeter: 'mm', inci: 'in', inch: 'in', kaki: 'ft', foot: 'ft', feet: 'ft', yard: 'yd', mile: 'mi', mil: 'mi',
  kilogram: 'kg', gram: 'g', miligram: 'mg', pound: 'lb', pon: 'lb', ons: 'hg', derajat: 'deg', degree: 'deg', degrees: 'deg', radian: 'rad', celsius: 'c', celcius: 'c', fahrenheit: 'f', kelvin: 'k', reamur: 'r',
  'derajat celsius': 'c', 'derajat fahrenheit': 'f',
  joule: 'j', kilojoule: 'kj', megajoule: 'mj', millijoule: 'mJ', watt: 'w', kilowatt: 'kw', megawatt: 'mw', milliwatt: 'mW', horsepower: 'hp', 'watt-hour': 'wh', 'kilowatt-hour': 'kwh', electronvolt: 'ev',
  pascal: 'pa', kilopascal: 'kpa', megapascal: 'mpa', millipascal: 'mPa', atmosphere: 'atm', atmospheres: 'atm', bar: 'bar', psi: 'psi', mmhg: 'mmhg',
  newton: 'n', newtons: 'n', kilonewton: 'kn', millinewton: 'mN', dyn: 'dyn', hertz: 'hz', kilohertz: 'khz', megahertz: 'mhz', millihertz: 'mHz', gigahertz: 'ghz',
  kibibyte: 'kib', mebibyte: 'mib', gibibyte: 'gib', tebibyte: 'tib', second: 'detik', sekon: 'detik', s: 'detik', sec: 'detik', min: 'menit', minute: 'menit', h: 'jam', hour: 'jam', d: 'hari', day: 'hari',
  liter: 'l', mililiter: 'ml', cup: 'cup_us', cups: 'cup_us', 'us cup': 'cup_us', 'us cups': 'cup_us', 'km/h': 'km/jam', kph: 'km/jam', 'km/jam': 'km/jam', 'm/s': 'm/s', byte: 'byte', bytes: 'byte', kilobyte: 'kb', megabyte: 'mb', gigabyte: 'gb', hektar: 'ha',
  // English plurals and spellings
  miles: 'mi', yards: 'yd', inches: 'in', pounds: 'lb', lbs: 'lb', ounce: 'oz', ounces: 'oz', gallon: 'gal', gallons: 'gal', litre: 'l', litres: 'l', liters: 'l',
  metres: 'm', meters: 'm', metre: 'm', megameter: 'Mm', megameters: 'Mm', kilometers: 'km', kilometres: 'km', centimeters: 'cm', millimeters: 'mm', grams: 'g', kilograms: 'kg', tonne: 'ton', tonnes: 'ton', tons: 'ton',
  days: 'hari', week: 'minggu', weeks: 'minggu', year: 'tahun', years: 'tahun', hours: 'jam', minutes: 'menit', seconds: 'detik', knots: 'knot', hectare: 'ha', hectares: 'ha', radians: 'rad',
};
const LABEL = { Mm: 'Mm', c: '°C', f: '°F', k: 'K', r: '°R', deg: '°', m2: 'm²', km2: 'km²', cm2: 'cm²', m3: 'm³', cm3: 'cm³', um: 'µm', cup_us: 'US cup', kib: 'KiB', mib: 'MiB', gib: 'GiB', tib: 'TiB', j: 'J', kj: 'kJ', mj: 'MJ', mJ: 'mJ', wh: 'Wh', kwh: 'kWh', ev: 'eV', w: 'W', kw: 'kW', mw: 'MW', mW: 'mW', hp: 'hp', pa: 'Pa', kpa: 'kPa', mpa: 'MPa', mPa: 'mPa', mmhg: 'mmHg', n: 'N', kn: 'kN', mn: 'MN', mN: 'mN', dyn: 'dyn', lbf: 'lbf', hz: 'Hz', khz: 'kHz', mhz: 'MHz', mHz: 'mHz', ghz: 'GHz' };
const CASE_SENSITIVE_SYMBOLS = Object.freeze({
  Mm: { k: 'Mm', cat: 'panjang' },
  MN: { k: 'mn', cat: 'gaya' }, mN: { k: 'mN', cat: 'gaya' },
  MW: { k: 'mw', cat: 'daya' }, mW: { k: 'mW', cat: 'daya' },
  MPa: { k: 'mpa', cat: 'tekanan' }, mPa: { k: 'mPa', cat: 'tekanan' },
  MJ: { k: 'mj', cat: 'energi' }, mJ: { k: 'mJ', cat: 'energi' },
  MHz: { k: 'mhz', cat: 'frekuensi' }, mHz: { k: 'mHz', cat: 'frekuensi' },
});
const find = (w) => {
  const raw = String(w).replace(/[°º]/g, '').replace(/\s+/g, ' ').trim();
  if (Object.prototype.hasOwnProperty.call(CASE_SENSITIVE_SYMBOLS, raw)) return CASE_SENSITIVE_SYMBOLS[raw];
  let k = raw.toLowerCase();
  if (k === 'µm') k = 'um';
  if (Object.prototype.hasOwnProperty.call(ALIAS, k)) k = ALIAS[k];
  const cat = Object.keys(CAT).find((c) => Object.prototype.hasOwnProperty.call(CAT[c], k));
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
  description: 'Konversi satuan: panjang, massa, waktu, sudut, luas, volume, kecepatan, data biner, suhu, energi, daya, tekanan, gaya, dan frekuensi',
  keywords: ['konversi', 'konversikan', 'ubah', 'convert'],
  patterns: [{ re: /\b(?:biner|binary|oktal|octal|desimal|decimal|heksa(?:desimal)?|hex(?:adecimal)?)\s+(?:ke|to)\s+(?:biner|binary|oktal|octal|desimal|decimal|heksa|hex)/i, w: 16 }, { re: /(?:km|cm|m)\s*(?:\^\s*[23]|[²³])\s+(?:ke|to)\s+/i, w: 12 }, { re: /^\s*(?:konversi(?:kan)?\s+|ubah\s+|convert\s+)?[-\d.+*/^()πpi\s]*\d?\s*[a-zµ°][^\s]*(?:\s+[a-z]+)?\s+(?:ke|to|dalam|menjadi|->|→)\s+[a-zµ°]/i, w: 9 }],
  formulas: { panjang: '1 km = 1000 m', massa: '1 kg = 1000 g', suhu: '°C = (°F − 32) × 5/9', sudut: 'rad = derajat × π/180', data: '1 KB = 1024 byte' },
  note: 'Konversi satuan',
  solve(input, ctx) {
    const BASES = { biner: 2, binary: 2, oktal: 8, octal: 8, desimal: 10, decimal: 10, heksadesimal: 16, heksa: 16, hex: 16, hexadecimal: 16 };
    const names = Object.keys(BASES).join('|');
    const base = input.match(new RegExp(`^\\s*(?:konversi(?:kan)?\\s+|ubah\\s+|convert\\s+)?([0-9a-f]+)\\s+(${names})\\s+(?:ke|to|dalam|menjadi|->|→)\\s+(${names})\\s*[?.]*$`, 'i'));
    if (base) {
      const [, digits, from, to] = base, a = BASES[from.toLowerCase()], b = BASES[to.toLowerCase()];
      if (digits.length > 1000 || [...digits.toLowerCase()].some((d) => !(parseInt(d, 36) < a))) throw new ZError(`\"${digits}\" bukan bilangan ${from} yang valid`);
      const value = [...digits.toLowerCase()].reduce((sum, d) => sum * BigInt(a) + BigInt(parseInt(d, 36)), 0n);
      const shown = value.toString(b).toUpperCase();
      return { formula: `basis ${a} → basis ${b}`, subst: `${digits} (basis ${a})`, steps: [`Nilai desimal = ${value}`, `Basis ${b} = ${shown}`], result: shown, resultLines: [shown] };
    }
    input = input.replace(/(?<![a-z])(km|cm|m)\s*(?:\^\s*([23])|([²³]))/gi, (_, u, p, q) => `${u}${p || (q === '²' ? 2 : 3)}`);
    const m = input.match(/^\s*(?:konversi(?:kan)?|ubah|convert)?\s*(.+?)\s+(?:ke|to|dalam|menjadi|->|→)\s+(.+?)\s*$/i);
    if (!m) throw new ZError('Format konversi: <nilai> <satuan> ke <satuan>', 'Contoh: 5 km ke m');
    const left = m[1].replace(/(\d)([a-zA-Zµ°])(?![+-]?\d)/g, '$1 $2'); // jangan pisahkan eksponen ilmiah seperti 1e-320
    const from = tailUnit(left);
    if (!from || !from.head) throw new ZError('Satuan asal atau nilai tidak ditemukan', 'Contoh: 100 F ke C');
    const to = find(m[2]);
    if (!to) throw new ZError(`Satuan tujuan tidak dikenal: "${m[2]}"`, 'Coba: km, m, cm, kg, g, jam, C, F, K, rad, derajat, MB, ...');
    if (from.u.cat !== to.cat) throw new ZError(`Tidak bisa mengonversi ${from.u.cat} ke ${to.cat}`, 'Pastikan kedua satuan sejenis');
    const v = ctx.calc(from.head), a = from.u.k, b = to.k, cat = to.cat;
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new ZError('Nilai konversi harus berupa angka finite dalam rentang Number');
    if (cat === 'suhu') {
      const minimum = { c: -273.15, f: -459.67, k: 0, r: -218.52 }[a];
      if (v < minimum) throw new ZError(`Suhu ${lab(a)} berada di bawah nol mutlak (${minimum} ${lab(a)})`);
      const c = TO_C[a](v), r = FROM_C[b](c);
      if (!Number.isFinite(c) || !Number.isFinite(r)) throw new ZError('Hasil konversi suhu berada di luar rentang Number');
      const steps = a === b ? ['Satuan sama'] : [a !== 'c' ? `${lab('c')} = ${fmt.num(c)}  (${TF[a]})` : null, b !== 'c' ? `${lab(b)} = ${fmt.num(r)}  (${FT[b]})` : null].filter(Boolean);
      return { formula: [a !== 'c' ? TF[a] : null, b !== 'c' ? FT[b] : null].filter(Boolean).map(ctx.t), subst: `${fmt.num(v)} ${lab(a)} → ${lab(b)}`, steps: steps.map(ctx.t), result: r, unit: ctx.t(lab(b)).trim(), verificationSpec: { kind: 'unit-conversion', context: { category: cat, from: a, to: b, value: v } } };
    }
    const ratio = CAT[cat][a] / CAT[cat][b];
    // Faktor desimal dihitung eksak; sudut dan km/jam memakai faktor pendekatan.
    const literal = from.head.trim().replace(',', '.');
    const source = exactUnits.toFraction(literal) && Number(literal) === v ? literal : v;
    const rational = cat === 'sudut' || cat === 'kecepatan' ? null : exactUnits.convertExact(source, CAT[cat][a], CAT[cat][b]);
    const res = rational ? exactUnits.toNumber(rational) : v * ratio;
    if (!Number.isFinite(ratio) || !Number.isFinite(res) || (v !== 0 && res === 0)) {
      throw new ZError('Hasil konversi berada di luar rentang presisi Number (overflow/underflow)');
    }
    return {
      formula: ctx.t(`1 ${lab(a)} = ${fmt.num(ratio)} ${lab(b)}`), subst: ctx.t(`${fmt.num(v)} ${lab(a)} × ${fmt.num(ratio)}`),
      steps: [ctx.t(`${fmt.num(v)} × ${fmt.num(ratio)} = ${fmt.num(res)}`)], result: res, unit: ctx.t(lab(b)), verificationSpec: { kind: 'unit-conversion', context: { category: cat, from: a, to: b, value: v } },
    };
  },
};
