'use strict';

const fmt = require('../../utils/format');
const X = require('../../core/precision/exact_ops');

const NUMBER_ID = '[+-]?(?:(?:\\d{1,3}(?:\\.\\d{3}){2,}(?:,\\d+)?|\\d{1,3}\\.\\d{3},\\d+|\\d+(?:[.,]\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?)';
const NUMBER_EN = '[+-]?(?:(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?)';
function numberPattern() { return require('../../utils/locale').get() === 'id' ? NUMBER_ID : NUMBER_EN; }

function parseNumber(raw) {
  const value = String(raw).trim();
  const locale = require('../../utils/locale').get();
  if (locale === 'id') {
    if (/^[+-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?(?:[eE][+-]?\d+)?$/.test(value)) {
      return Number(value.replace(/\./g, '').replace(',', '.'));
    }
    return Number(value.replace(',', '.'));
  }
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) {
    return Number(value.replace(/,/g, ''));
  }
  return Number(value);
}

function escapeRegExp(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
function canonicalUnit(raw) {
  return String(raw || '').replace(/μ/g, 'µ').replace(/Ω|ω/g, 'Ω').trim();
}

// Unit vocabulary for quantity-first NLP checks. This is intentionally a
// lightweight scanner, not a replacement for each solver's dimension schema.
const SCAN_UNITS = [
  ['m/s^2', 'acceleration'], ['m/s²', 'acceleration'], ['m/s2', 'acceleration'],
  ['cm/s^2', 'acceleration'], ['cm/s²', 'acceleration'], ['cm/s2', 'acceleration'],
  ['km/jam', 'speed'], ['km/h', 'speed'], ['cm/s', 'speed'], ['mm/s', 'speed'],
  ['mi/h', 'speed'], ['ft/s', 'speed'], ['m/s', 'speed'], ['mph', 'speed'],
  ['derajat', 'angle'], ['degrees', 'angle'], ['degree', 'angle'],
  ['radian', 'angle'], ['rad', 'angle'], ['deg', 'angle'], ['°', 'angle'],
  ['menit', 'time'], ['detik', 'time'], ['sekon', 'time'], ['seconds', 'time'],
  ['second', 'time'], ['minute', 'time'], ['hours', 'time'], ['hour', 'time'],
  ['jam', 'time'], ['min', 'time'], ['sec', 'time'], ['ms', 'time'],
  ['µs', 'time'], ['μs', 'time'], ['us', 'time'], ['ns', 'time'], ['s', 'time'], ['h', 'time'],
  ['inches', 'length'], ['inch', 'length'], ['feet', 'length'], ['ft', 'length'],
  ['mm', 'length'], ['cm', 'length'], ['dm', 'length'], ['km', 'length'], ['m', 'length'],
  ['kg', 'mass'], ['mg', 'mass'], ['g', 'mass'],
  ['newton', 'force'], ['N', 'force'], ['joule', 'energy'], ['J', 'energy'],
].sort((a, b) => b[0].length - a[0].length);

/**
 * Scan unlabelled numeric quantities before a solver interprets bare numbers.
 * Returned offsets refer to the original input and let callers audit whether
 * every unit-bearing value has a compatible parameter slot.
 */
function scan(input) {
  const units = SCAN_UNITS.map(([unit]) => escapeRegExp(unit)).join('|');
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])(${numberPattern()})\\s*(${units})(?![\\p{L}\\p{N}_])`, 'gu');
  const found = [];
  for (const match of String(input || '').matchAll(re)) {
    const raw = match[1];
    const value = parseNumber(raw);
    if (!Number.isFinite(value)) continue;
    const unit = canonicalUnit(match[2]);
    const descriptor = SCAN_UNITS.find(([candidate]) => canonicalUnit(candidate) === unit);
    if (!descriptor) continue;
    found.push({ value, raw, unit, dimension: descriptor[1], start: match.index, end: match.index + match[0].length });
  }
  return found;
}

function looksLikeNextField(text) {
  let rest = String(text || '').trimStart();
  rest = rest.replace(/^(?:(?:dan|serta|dengan)\s+|[,;]\s*)+/iu, '');
  if (!rest) return false;
  // Kata konteks setelah nilai (mis. "Vin=12 pembagi") bukan unit.
  if (/^(?:pembagi|divider)\b/iu.test(rest)) return true;
  // Satu label boleh terdiri dari dua kata, tetapi daftar ini sengaja eksplisit
  // supaya satuan salah seperti "m" tidak disangka bagian dari "m percepatan=".
  const labels = [
    'kalor jenis', 'perubahan suhu', 'delta suhu', 'kenaikan suhu',
    'massa', 'percepatan', 'kecepatan', 'kelajuan', 'jarak', 'waktu', 'hambatan', 'tegangan', 'arus', 'daya',
    'perubahan kecepatan', 'delta kecepatan', 'percepatan gravitasi',
    'jari-jari', 'massa jenis', 'energi potensial', 'energi kinetik',
    'tegangan masuk', 'resistor atas', 'resistor bawah', 'tegangan led',
    'konstanta pegas', 'pertambahan panjang', 'daya mekanik',
    'panjang gelombang', 'kecepatan gelombang', 'massa jenis fluida',
    'tekanan hidrostatis', 'gaya apung', 'kecepatan awal', 'kecepatan akhir',
    'perubahan waktu', 'perubahan kecepatan', 'kalor jenis',
    'fluid density', 'initial velocity', 'initial speed', 'final velocity',
    'final speed', 'time interval', 'velocity change', 'change in velocity',
    'specific heat', 'spring constant', 'wavelength', 'wave speed',
    'hydrostatic pressure', 'buoyant force', 'resonant frequency',
    'arus masuk total', 'arus keluar total', 'arus masuk', 'arus keluar',
    'total jatuh tegangan', 'jumlah jatuh tegangan', 'jatuh tegangan total',
    'tegangan sumber', 'sumber tegangan', 'incoming current', 'outgoing current',
    'total incoming current', 'total outgoing current', 'current entering', 'current leaving', 'current entering node', 'current leaving node',
    'source voltage', 'supply voltage', 'total voltage drops', 'voltage drops total', 'sum of voltage drops',
  ].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const oneWord = '[\\p{L}_][\\p{L}\\p{N}_]*';
  const twoWords = `(?:${labels.join('|')})`;
  if (new RegExp(`^(?:${twoWords}|${oneWord})\\s*(?:=|:)`, 'iu').test(rest)) return true;
  return new RegExp(`^(?:${twoWords})\\s+${numberPattern()}`, 'iu').test(rest);
}

/**
 * Baca kuantitas berlabel tanpa mengabaikan suffix yang tidak dikenal.
 * Unit bersifat case-sensitive agar mV dan MV, mΩ dan MΩ tidak tertukar.
 * Pemisah desimal koma dan format ribuan Indonesia tetap didukung.
 */
function read(input, options = {}) {
  const {
    labels = [], symbols = [], units = {}, required = false,
    name = 'nilai', allowUnknownUnit = false,
  } = options;
  const candidates = [
    ...[...labels].sort((a, b) => b.length - a.length).map(label => ({ label, strict: false })),
    ...symbols.map(label => ({ label, strict: true })),
  ];
  const unitKeys = Object.keys(units).sort((a, b) => b.length - a.length);
  const unitVariants = [...new Set(unitKeys.flatMap(key => [
    key,
    key.replace(/µ/g, 'μ'),
    key.replace(/Ω/g, 'Ω'),
    key.replace(/Ω/g, 'ω'),
    key.replace(/µ/g, 'μ').replace(/Ω/g, 'Ω'),
  ]))].sort((a, b) => b.length - a.length);
  const unitPattern = unitVariants.length
    ? `(${unitVariants.map(escapeRegExp).join('|')})`
    : '([a-zA-ZµμΩΩ°²³/^]+)';

  for (const candidate of candidates) {
    const connector = candidate.strict ? '\\s*(?:=|:)\\s*' : '\\s*(?:(?:=|:)\\s*)?';
    const labelRe = new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escapeRegExp(candidate.label)}${connector}(?=\\s*${numberPattern()})`, 'iu');
    const labelMatch = labelRe.exec(String(input));
    if (!labelMatch) continue;

    const rest = String(input).slice(labelMatch.index + labelMatch[0].length);
    const numberMatch = new RegExp(`^\\s*(${numberPattern()})`, 'u').exec(rest);
    if (!numberMatch) continue;

    const raw = numberMatch[1];
    const value = parseNumber(raw);
    if (!Number.isFinite(value)) throw new Error(`${name} harus berupa angka finite`);
    if (value === 0 && /[1-9]/.test(raw)) throw new Error(`${name} terlalu kecil untuk representasi numerik yang didukung`);

    let tail = rest.slice(numberMatch[0].length);
    let rawUnit = '';
    let factor = 1;
    const unitMatch = unitPattern ? new RegExp(`^\\s*${unitPattern}(?![\\p{L}\\p{N}_])`, 'u').exec(tail) : null;

    if (unitMatch) {
      rawUnit = canonicalUnit(unitMatch[1]);
      if (unitKeys.length) {
        if (own(units, rawUnit)) factor = units[rawUnit];
        else if (allowUnknownUnit) factor = 1;
        else throw new Error(`Satuan "${rawUnit}" tidak dikenali untuk ${name}`);
      }
      tail = tail.slice(unitMatch[0].length);
    } else {
      // Kalau setelah angka ada token seperti "parsec" atau "Vxyz", jangan
      // menganggapnya sebagai teks bebas atau diam-diam memakai faktor 1.
      const trimmed = tail.trimStart();
      if (trimmed && /^[\p{L}µμΩΩ°]/u.test(trimmed) && !looksLikeNextField(trimmed)) {
        if (!allowUnknownUnit) {
          const unknown = (trimmed.match(/^[^\s,;]+/u) || [''])[0];
          throw new Error(`Satuan "${unknown}" tidak dikenali untuk ${name}`);
        }
      }
      if (unitKeys.length === 0 && trimmed) {
        const generic = new RegExp(`^\\s*${unitPattern}(?![\\p{L}\\p{N}_])`, 'u').exec(tail);
        if (generic) {
          rawUnit = canonicalUnit(generic[1]);
          tail = tail.slice(generic[0].length);
        }
      }
    }

    const normalizedValue = factor === 1 ? value : X.mul(value, factor);
    if (!Number.isFinite(normalizedValue)) throw new Error(`${name} setelah konversi satuan berada di luar rentang numerik`);
    if (value !== 0 && normalizedValue === 0) throw new Error(`${name} terlalu kecil setelah konversi satuan`);

    const remaining = tail.trim();
    if (remaining && !looksLikeNextField(remaining)) {
      // Koma/titik setelah angka yang tidak membentuk field berikutnya adalah
      // kemungkinan angka malformed (contoh 1,2,3), bukan pemisah yang valid.
      throw new Error(`Format nilai ${name} tidak valid di sekitar "${remaining.slice(0, 24)}"`);
    }

    return { value: normalizedValue, raw, unit: rawUnit, label: candidate.label };
  }
  if (required) throw new Error(`Parameter ${name} belum diberikan`);
  return null;
}

function get(input, labels, symbols, units, name) {
  return read(input, { labels, symbols, units, required: true, name }).value;
}

function result({ formula, subst, steps, value, unit, verification, notes = [] }) {
  if (!Number.isFinite(value)) throw new Error('Hasil berada di luar rentang numerik yang didukung');
  // Jangan membulatkan nilai yang masuk ke API/verifier. Ringkasan langkah adalah
  // lapisan tampilan; hasil Number asli tetap tersedia bagi konsumen berikutnya.
  return {
    formula: [formula], subst,
    steps: steps || [`Hasil = ${fmt.num(value, { digits: 12 })}`],
    result: value, unit,
    notes,
    ...(verification ? { verificationSpec: { kind: 'numeric', input: verification } } : {}),
  };
}

module.exports = { parseNumber, read, get, result, canonicalUnit, scan };
Object.defineProperty(module.exports, 'NUMBER', { enumerable: true, get: numberPattern });
