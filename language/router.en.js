'use strict';
/**
 * English-language router.
 * It converts supported English phrasing into Z-CALC's canonical Indonesian command vocabulary.
 * Arithmetic, physics, electronics and domain calculations remain in the shared local engine.
 */
const idRouter = require('./router.id');
const lexicon = require('./lexicon.en');
const { isBareSeriesExpression, parseResistorList } = require('../modules/lib/resistor-input');
const { ZError } = require('../utils/guard');

const SMALL = Object.freeze({
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
});
const TENS = Object.freeze({ twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 });
const NUMBER_WORDS = new Set([...Object.keys(SMALL), ...Object.keys(TENS), 'hundred', 'thousand', 'million', 'billion', 'point']);

function parseNumberWords(words) {
  let total = 0, group = 0, seen = false, decimal = false, decimalDigits = '';
  let lastScale = false;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (word === 'and') {
      if (!lastScale || !words[i + 1] || !(words[i + 1] in SMALL || words[i + 1] in TENS)) break;
      lastScale = false;
      continue;
    }
    if (word === 'point') {
      if (decimal || !seen) break;
      decimal = true;
      lastScale = false;
      continue;
    }
    if (decimal) {
      if (!(word in SMALL) || SMALL[word] > 9) break;
      decimalDigits += String(SMALL[word]);
      seen = true;
      continue;
    }
    if (word in SMALL) { group += SMALL[word]; seen = true; lastScale = false; continue; }
    if (word in TENS) { group += TENS[word]; seen = true; lastScale = false; continue; }
    if (word === 'hundred') { group = Math.max(1, group) * 100; seen = true; lastScale = true; continue; }
    if (word === 'thousand') { total += Math.max(1, group) * 1000; group = 0; seen = true; lastScale = true; continue; }
    if (word === 'million') { total += Math.max(1, group) * 1000000; group = 0; seen = true; lastScale = true; continue; }
    if (word === 'billion') { total = (total + Math.max(1, group)) * 1000000000; group = 0; seen = true; lastScale = true; continue; }
    break;
  }
  if (!seen) return null;
  const integer = total + group;
  return decimal ? `${integer}.${decimalDigits || '0'}` : String(integer);
}

/** Convert English number words without treating a bare "and" as an addition operator. */
function numberWords(input) {
  const tokenRe = /[a-z]+/gi;
  const tokens = [...String(input).matchAll(tokenRe)];
  let output = '', cursor = 0, i = 0;
  while (i < tokens.length) {
    const word = tokens[i][0].toLowerCase();
    if (!NUMBER_WORDS.has(word)) { i++; continue; }
    let j = i + 1;
    while (j < tokens.length) {
      const prev = tokens[j - 1][0].toLowerCase();
      const next = tokens[j][0].toLowerCase();
      const gap = String(input).slice(tokens[j - 1].index + tokens[j - 1][0].length, tokens[j].index);
      if (!/^[\s-]+$/.test(gap)) break;
      if (NUMBER_WORDS.has(next) || (next === 'and' && ['hundred', 'thousand', 'million', 'billion'].includes(prev))) j++;
      else break;
    }
    const words = tokens.slice(i, j).map((t) => t[0].toLowerCase());
    const parsed = parseNumberWords(words);
    if (parsed !== null) {
      output += String(input).slice(cursor, tokens[i].index) + parsed;
      cursor = tokens[j - 1].index + tokens[j - 1][0].length;
      i = j;
    } else i++;
  }
  return output ? output + String(input).slice(cursor) : String(input);
}

function escapeRe(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function replacePhrases(text, pairs) {
  let out = text;
  for (const [from, to] of pairs) {
    out = out.replace(new RegExp(`(^|[^\\p{L}\\p{N}_])${escapeRe(from)}(?=$|[^\\p{L}\\p{N}_])`, 'giu'), (_, before) => before + to);
  }
  return out;
}

const UNIT = '(?:m\\s*\\/\\s*s(?:\\s*\\^?\\s*2|²)?|km\\s*\\/\\s*h|cm\\s*\\/\\s*s|mm\\s*\\/\\s*s|mi\\s*\\/\\s*h|miles?\\s+per\\s+hour|kilometers?\\s+per\\s+hour|mph|ft\\s*\\/\\s*s|meters?\\s+per\\s+second\\s+squared|metres?\\s+per\\s+second\\s+squared|centimeters?\\s+per\\s+second\\s+squared|centimetres?\\s+per\\s+second\\s+squared|meters?\\s+per\\s+second|metres?\\s+per\\s+second|centimeters?\\s+per\\s+second|centimetres?\\s+per\\s+second|kg\\s*\\/\\s*m(?:\\^?\\s*3|³)|g\\s*\\/\\s*cm(?:\\^?\\s*3|³)|kg\\s*\\/\\s*l|N\\s*\\/\\s*m|k?J\\s*\\/\\s*(?:kg\\s*K|\\(\\s*kg\\s*[·*]?\\s*K\\s*\\))|kilograms?|kg|grams?|g|milligrams?|mg|micrograms?|ug|µg|pounds?|lb|lbs|ounces?|oz|kilometers?|kilometres?|km|centimeters?|centimetres?|cm|millimeters?|millimetres?|mm|miles?|mi|feet|foot|ft|inches?|inch|in|meters?|metres?|m|milliseconds?|ms|microseconds?|us|µs|seconds?|secs?|s|minutes?|mins?|min|hours?|hrs?|hr|h|N|kN|mN|lbf|dyn|V|mV|kV|MV|A|mA|uA|µA|kA|MA|ohms?|mOhms?|kOhms?|MOhms?|Ω|Ω|ω|mΩ|kΩ|MΩ|F|mF|uF|µF|nF|pF|millihenr(?:y|ies)|microhenr(?:y|ies)|henr(?:y|ies)|H|mH|uH|µH|nH|C|mC|uC|µC|W|mW|kW|MW|J|kJ|MJ|cal|kcal|Wh|kWh|hertz|Hz|kHz|MHz|m²|m2|cm²|cm2|ft²|ft2|in²|in2|m³|m3|cm³|cm3|ft³|ft3|Pa|kPa|bar|atm|psi|K|degC|°C|degF|°F|celsius|fahrenheit|deg|degrees?|rad)'
const NUM = '(-?\\d+(?:[.,]\\d+)?(?:e[+-]?\\d+)?)';

function canonicalUnit(unit) {
  if (!unit) return '';
  const key = unit.trim().toLowerCase().replace(/\s+/g, ' ');
  const map = {
    meter: 'm', meters: 'm', metre: 'm', metres: 'm', centimeter: 'cm', centimeters: 'cm', centimetre: 'cm', centimetres: 'cm',
    millimeter: 'mm', millimeters: 'mm', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km',
    kilogram: 'kg', kilograms: 'kg', gram: 'g', grams: 'g', milligram: 'mg', milligrams: 'mg', microgram: 'ug', micrograms: 'ug',
    second: 's', seconds: 's', sec: 's', secs: 's', millisecond: 'ms', milliseconds: 'ms', microsecond: 'us', microseconds: 'us', nanosecond: 'ns', nanoseconds: 'ns', minute: 'min', minutes: 'min', mins: 'min', hour: 'h', hours: 'h', hr: 'h', hrs: 'h',
    newton: 'N', newtons: 'N', volt: 'V', volts: 'V', amp: 'A', amps: 'A', ampere: 'A', amperes: 'A',
    ohm: 'ohm', ohms: 'ohm', farad: 'F', farads: 'F', watt: 'W', watts: 'W', joule: 'J', joules: 'J', hertz: 'Hz',
    henry: 'H', henries: 'H', millihenry: 'mH', millihenries: 'mH', microhenry: 'uH', microhenries: 'uH',
    pound: 'lb', pounds: 'lb', lb: 'lb', lbs: 'lb', ounce: 'oz', ounces: 'oz',
    mile: 'mi', miles: 'mi', foot: 'ft', feet: 'ft', inch: 'in', inches: 'in', mph: 'mph',
    degree: 'deg', degrees: 'deg', fahrenheit: 'degF', celsius: 'degC',
  };
  if (map[key]) return map[key];
  // SI case is meaningful; preserve symbol spelling (mV != MV, mA != MA).
  const words = unit.trim().toLowerCase().replace(/\s+/g, ' ');
  if (/^(?:meters?|metres?) per second squared$/.test(words)) return 'm/s2';
  if (/^(?:centimeters?|centimetres?) per second squared$/.test(words)) return 'cm/s2';
  if (/^(?:meters?|metres?) per second$/.test(words)) return 'm/s';
  if (/^(?:centimeters?|centimetres?) per second$/.test(words)) return 'cm/s';
  if (/^(?:kilometers?|kilometres?) per hour$/.test(words)) return 'km/h';
  if (/^miles? per hour$/.test(words)) return 'mph';
  return unit.trim().replace(/\s*\/\s*/g, '/').replace(/\s*\^\s*/g, '^');
}

function field(text, labels, canonical, unitPattern = UNIT) {
  const label = labels.map(escapeRe).sort((a, b) => b.length - a.length).join('|');
  const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])(?:${label})(?:\\s+(?:of|is|equals?|at))?\\s*(?:=|:)??\\s*${NUM}\\s*(${unitPattern})?(?![\\p{L}\\p{N}_])`, 'iu');
  const m = text.match(re);
  if (!m) return null;
  if (!m[2]) {
    const numberAt = m.index + m[0].indexOf(m[1]);
    const tail = text.slice(numberAt + m[1].length);
    const suffix = /^\s+([\p{L}µμΩΩ°][\p{L}\p{N}_/^²³·°-]*)/u.exec(tail);
    if (suffix) {
      const token = suffix[1].toLowerCase();
      const allowedWords = new Set(['and', 'with', 'of', 'at', 'for', 'over', 'in', 'on', 'to', 'from', 'by', 'is', 'are', 'object', 'body', 'block', 'material', 'substance', 'sample', 'moving', 'travelling', 'traveling', 'accelerating', 'accelerates']);
      const nextField = /^(?:\s+and)?\s+(?:mass(?: value)?|fluid density|density|initial velocity|initial speed|final velocity|final speed|acceleration|velocity|speed|distance|displacement|time interval|duration|time|depth|wavelength|height|altitude|force|radius|area|volume|period|frequency|angle|gravity|gravitational acceleration|specific heat capacity|specific heat|spring constant|extension|temperature change|change in temperature|temperature difference|change in velocity|velocity change|delta velocity|input voltage|voltage|current|resistance|resistor|capacitance|capacitor|inductance|inductor|charge|forward voltage|led voltage|r1|r2|power|work|energy)\s*(?:=|:)/i.test(tail);
      if (!allowedWords.has(token) && !nextField) throw new ZError(`Unit \"${suffix[1]}\" is not recognized for ${canonical}`);
    }
  }
  return `${canonical}=${m[1]}${m[2] ? ` ${canonicalUnit(m[2])}` : ''}`;
}

const PHYSICS_TARGETS = [
  ['hydrostatic pressure', 'tekanan hidrostatis'], ['buoyant force', 'gaya apung'], ['buoyancy', 'gaya apung'],
  ['wave speed', 'kecepatan gelombang'], ['speed of a wave', 'kecepatan gelombang'], ['final velocity', 'kecepatan akhir'],
  ['wavelength', 'panjang gelombang'], ['impulse', 'impuls'],
  ['kinetic energy', 'energi kinetik'], ['potential energy', 'energi potensial'], ['centripetal force', 'gaya sentripetal'],
  ["hooke's law", 'hukum hooke'], ['hooke law', 'hukum hooke'], ['mechanical power', 'daya mekanik'],
  ['density', 'massa jenis'], ['acceleration', 'percepatan'], ['force', 'gaya'], ['weight', 'berat'],
  ['momentum', 'momentum'], ['displacement', 'perpindahan'], ['distance', 'jarak'], ['velocity', 'kecepatan'], ['speed', 'kecepatan'],
  ['time', 'waktu'], ['work', 'usaha'], ['power', 'daya'], ['pressure', 'tekanan'], ['heat', 'kalor'],
  ['frequency', 'frekuensi'], ['spring force', 'pegas'],
];
const PHYSICS_FIELDS = [
  [['specific heat capacity', 'specific heat'], 'kalor jenis'],
  [['fluid density'], 'massa jenis fluida'], [['density'], 'massa jenis'],
  [['change in velocity', 'velocity change', 'delta velocity'], 'perubahan kecepatan'],
  [['initial velocity', 'initial speed'], 'kecepatan awal'], [['final velocity', 'final speed'], 'kecepatan akhir'],
  [['time interval', 'duration of force'], 'perubahan waktu'], [['depth'], 'kedalaman'], [['wavelength'], 'panjang gelombang'],
  [['temperature change', 'change in temperature', 'temperature difference'], 'perubahan suhu'],
  [['work', 'mechanical work', 'energy'], 'usaha'],
  [['mass', 'mass value'], 'massa'],
  [['acceleration', 'accelerating', 'accelerates'], 'percepatan'],
  [['velocity', 'speed', 'moving speed'], 'kecepatan'],
  [['distance', 'displacement'], 'jarak'],
  [['time', 'duration'], 'waktu'],
  [['height', 'altitude'], 'tinggi'],
  [['force'], 'gaya'],
  [['radius'], 'radius'],
  [['area'], 'luas'],
  [['volume'], 'volume'],
  [['period', 'period time'], 'periode'],
  [['frequency'], 'frekuensi'],
  [['angle'], 'sudut'],
  [['gravity', 'gravitational acceleration'], 'gravitasi'],
  [['spring constant'], 'konstanta pegas'],
  [['displacement', 'extension'], 'pertambahan panjang'],
];

function findTarget(text, entries) {
  const found = [];
  for (const [en, id] of entries) {
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escapeRe(en)}(?=$|[^\\p{L}\\p{N}_])`, 'iu');
    const match = re.exec(text);
    if (match) found.push({ id, index: match.index, length: en.length });
  }
  found.sort((a, b) => a.index - b.index || b.length - a.length);
  return found.length ? found[0].id : null;
}
function extractPhysics(text) {
  const target = findTarget(text, PHYSICS_TARGETS);
  if (!target) return null;
  const aliases = {
    massa: ['mass', 'mass value'], percepatan: ['acceleration'], kecepatan: ['velocity', 'speed'],
    'kecepatan awal': ['initial velocity', 'initial speed'], 'kecepatan akhir': ['final velocity', 'final speed'],
    'massa jenis': ['density'], 'massa jenis fluida': ['fluid density'], kedalaman: ['depth'], 'panjang gelombang': ['wavelength'],
    'perubahan waktu': ['time interval', 'duration of force'],
    'perubahan kecepatan': ['change in velocity', 'velocity change', 'delta velocity'],
    'perubahan suhu': ['temperature change', 'change in temperature', 'temperature difference'], usaha: ['work', 'mechanical work', 'energy'],
    jarak: ['distance', 'displacement'], waktu: ['time', 'duration'], tinggi: ['height', 'altitude'],
    gaya: ['force'], radius: ['radius'], luas: ['area'], volume: ['volume'], periode: ['period'],
    frekuensi: ['frequency'], sudut: ['angle'], gravitasi: ['gravity'],
    'kalor jenis': ['specific heat capacity', 'specific heat'],
    'konstanta pegas': ['spring constant'], 'pertambahan panjang': ['extension'],
  };
  const params = [];
  for (const [key, names] of Object.entries(aliases)) {
    if (key === 'massa jenis' && /\bfluid density\b/i.test(text)) continue;
    const result = field(text, names, key);
    if (result && !params.includes(result)) params.push(result);
  }
  // Natural-language variants with explicit unit families to avoid treating distance as time (or vice versa).
  const hasParam = key => params.some(param => param.startsWith(`${key}=`));
  const addNarrative = (pattern, key) => {
    if (hasParam(key)) return;
    const match = text.match(pattern);
    if (match) params.push(`${key}=${match[1]}${match[2] ? ` ${canonicalUnit(match[2])}` : ''}`);
  };
  addNarrative(new RegExp(`(?:weighs|has a mass of)\\s*${NUM}\\s*(${UNIT})`, 'i'), 'massa');
  addNarrative(new RegExp(`(?:accelerates?|accelerating)\\s+at\\s*${NUM}\\s*(${UNIT})`, 'i'), 'percepatan');
  addNarrative(new RegExp(`(?:moves?|moving|travels?|traveling)\\s+at\\s*${NUM}\\s*(${UNIT})`, 'i'), 'kecepatan');
  const TIME_UNIT = '(?:milliseconds?|ms|microseconds?|us|µs|seconds?|secs?|s|minutes?|mins?|min|hours?|hrs?|h)';
  const DISTANCE_UNIT = '(?:kilometers?|kilometres?|km|meters?|metres?|m|centimeters?|centimetres?|cm|millimeters?|millimetres?|mm|miles?|mi|feet|foot|ft|inches?|inch|in)';
  addNarrative(new RegExp(`(?:takes?|lasts?|for|over)\\s*${NUM}\\s*(${TIME_UNIT})\\b`, 'i'), 'waktu');
  addNarrative(new RegExp(`(?:over|across|through)\\s*${NUM}\\s*(${DISTANCE_UNIT})\\b`, 'i'), 'jarak');
  addNarrative(new RegExp(`\\b${NUM}\\s*(N|kN|mN|lbf|dyn)\\s+(?:of )?force\\b`, 'i'), 'gaya');
  addNarrative(new RegExp(`(?:temperature (?:changes?|increases?|decreases?|rises?|drops?) by|raised? by|increased? by|decreased? by)\\s*${NUM}\\s*(K|°C|degC|C|°F|degF|F)\\b`, 'i'), 'perubahan suhu');
  if (target === 'kalor') addNarrative(new RegExp(`\\bby\\s*${NUM}\\s*(K|°C|degC|C|°F|degF|F)\\b`, 'i'), 'perubahan suhu');

  // A mass may appear before a noun: "a 2 kg object" or "2 kg of material".
  if (!hasParam('massa')) {
    const mass = text.match(new RegExp(`\\b${NUM}\\s*(kg|g|mg|ug|µg|pounds?|lb|lbs|ounces?|oz|tonnes?)\\s+(?:of\\s+)?(?:object|body|block|mass|material|substance|sample)\\b`, 'i'));
    if (mass) params.push(`massa=${mass[1]} ${canonicalUnit(mass[2])}`);
  }
  return `fisika ${target}${params.length ? ` ${params.join(' ')}` : ''}`;
}

const ELECTRONICS_TARGETS = [
  ['series rlc impedance', 'impedansi rlc'], ['rlc impedance', 'impedansi rlc'], ['capacitive reactance', 'reaktansi kapasitif'],
  ['inductive reactance', 'reaktansi induktif'], ['resonant frequency', 'frekuensi resonansi'],
  ['capacitors in series', 'kapasitor seri'], ['capacitor in series', 'kapasitor seri'], ['capacitors in parallel', 'kapasitor paralel'], ['capacitor in parallel', 'kapasitor paralel'],
  ["ohm's law", 'hukum ohm'], ['ohms law', 'hukum ohm'], ['voltage divider', 'pembagi tegangan'],
  ['resistors in series', 'resistor seri'], ['resistor in series', 'resistor seri'], ['series resistors', 'resistor seri'],
  ['resistors in parallel', 'resistor paralel'], ['resistor in parallel', 'resistor paralel'], ['parallel resistors', 'resistor paralel'],
  ['electrical power', 'daya listrik'], ['capacitor energy', 'energi kapasitor'], ['energy of a capacitor', 'energi kapasitor'],
  ['rc time constant', 'konstanta waktu rc'], ['led resistor', 'resistor led'], ['charge', 'muatan'], ['frequency', 'frekuensi'],
  ['power', 'daya listrik'], ['voltage', 'hukum ohm'], ['current', 'hukum ohm'], ['resistance', 'hukum ohm'],
];
function extractElectronics(text) {
  if (!/(?:electronics?|electrical|electric|circuit|ohm|resistor|capacitor|capacitive|inductor|inductance|inductive|reactance|impedance|voltage|current|resistance|farad|henry|led|\bcharge\b)/i.test(text)) return null;
  let target = findTarget(text, ELECTRONICS_TARGETS);
  if (/\b(?:resistors?\s+in\s+series|series\s+resistors?|connected\s+in\s+series|in\s+series|series\s+circuit)\b/i.test(text) && /(?:resistor|resistance|ohms?|Ω|Ω|ω)/i.test(text)) target = 'resistor seri';
  if (/\b(?:resistors?\s+in\s+parallel|parallel\s+resistors?|connected\s+in\s+parallel|in\s+parallel|parallel\s+circuit)\b/i.test(text) && /(?:resistor|resistance|ohms?|Ω|Ω|ω)/i.test(text)) target = 'resistor paralel';
  if (/\b(?:energy stored in|stored energy in)\s+(?:a\s+)?capacitor\b/i.test(text)) target = 'energi kapasitor';
  if (!target) return null;
  if (target === 'resistor seri' || target === 'resistor paralel') {
    const values = parseResistorList(text);
    if (values.length >= 2) return `elektronika ${target} ${text}`;
  }
  const aliases = {
    tegangan: ['input voltage', 'voltage', 'volt'],
    arus: ['current', 'amperage'],
    hambatan: ['resistance', 'resistor', 'ohmic resistance', 'r'],
    daya: ['power'],
    kapasitansi: ['capacitance', 'c'],
    induktansi: ['inductance', 'inductor', 'l'],
    frekuensi: ['frequency', 'f'],
    periode: ['period', 'period time'],
    waktu: ['time', 'duration'],
    muatan: ['charge'],
    'tegangan led': ['forward voltage', 'led voltage'],
    'tegangan masuk': ['input voltage', 'vin', 'source voltage'],
    r1: ['r1', 'resistor one', 'first resistor'],
    r2: ['r2', 'resistor two', 'second resistor'],
    c1: ['c1', 'capacitor one', 'first capacitor', 'capacitance 1', 'capacitor 1'],
    c2: ['c2', 'capacitor two', 'second capacitor', 'capacitance 2', 'capacitor 2'],
  };
  const params = [];
  for (const [key, names] of Object.entries(aliases)) {
    const result = field(text, names, key);
    if (result && !params.includes(result)) params.push(result);
  }
  const prefix = 'elektronika';
  return `${prefix} ${target}${params.length ? ` ${params.join(' ')}` : ''}`;
}

const PHRASES = [
  // Scientific concepts / module names.
  ["ohm's law", 'hukum ohm'], ['ohms law', 'hukum ohm'], ['kinetic energy', 'energi kinetik'], ['potential energy', 'energi potensial'],
  ['centripetal force', 'gaya sentripetal'], ['mechanical power', 'daya mekanik'], ['specific heat capacity', 'kalor jenis'],
  ['specific heat', 'kalor jenis'], ['voltage divider', 'pembagi tegangan'], ['resistors in series', 'resistor seri'],
  ['resistor in series', 'resistor seri'], ['resistor series', 'resistor seri'], ['series resistors', 'resistor seri'], ['resistors in parallel', 'resistor paralel'],
  ['resistor in parallel', 'resistor paralel'], ['resistor parallel', 'resistor paralel'], ['parallel resistors', 'resistor paralel'], ['electrical power', 'daya listrik'],
  ['capacitor energy', 'energi kapasitor'], ['energy of a capacitor', 'energi kapasitor'], ['energy stored in a capacitor', 'energi kapasitor'], ['stored energy in a capacitor', 'energi kapasitor'], ['rc time constant', 'konstanta waktu rc'],
  ['led resistor', 'resistor led'], ['hooke\'s law', 'hukum hooke'], ['hooke law', 'hukum hooke'],
  ['standard deviation', 'simpangan baku'], ['greatest common divisor', 'fpb'], ['greatest common factor', 'fpb'], ['least common multiple', 'kpk'], ['lowest common multiple', 'kpk'], ['square root of', 'akar dari'], ['cube root of', 'akar kubik dari'],
  ['implicit derivative of', 'turunan implisit'], ['implicit derivative', 'turunan implisit'],
  ['probability of', 'probabilitas'], ['probability', 'probabilitas'],
  ['system of equations', 'sistem persamaan'], ['simultaneous equations', 'sistem persamaan'], ['system', 'sistem persamaan'],
  ['derivative of', 'turunan'], ['differentiate', 'turunan'], ['integral of', 'integral'], ['integrate', 'integral'],
  ['determinant of', 'matriks det'], ['inverse of matrix', 'matriks inv'], ['transpose of matrix', 'matriks transpose'],
  ['area of', 'luas'], ['perimeter of', 'keliling'], ['circumference of', 'keliling'], ['circumference', 'keliling'], ['surface area of', 'luas permukaan'], ['volume of', 'volume'],
  ['rectangle', 'persegi panjang'], ['right triangle', 'segitiga siku-siku'], ['triangle', 'segitiga'], ['circle', 'lingkaran'],
  ['square', 'persegi'], ['sphere', 'bola'], ['cube', 'kubus'], ['cylinder', 'tabung'], ['cone', 'kerucut'], ['cuboid', 'balok'],
  ['radius', 'jari-jari'], ['diameter', 'diameter'], ['length', 'panjang'], ['width', 'lebar'], ['height', 'tinggi'], ['base', 'alas'], ['side', 'sisi'],
  ['compound interest', 'bunga majemuk'], ['simple interest', 'bunga tunggal'], ['discount', 'diskon'], ['tax', 'pajak'],
  ['average', 'mean'], ['mean of', 'mean'], ['median of', 'median'], ['mode of', 'modus'], ['variance', 'varians'],
  ['permutations', 'permutasi'], ['permutation', 'permutasi'], ['combinations', 'kombinasi'], ['combination', 'kombinasi'],
  ['minimum', 'minimum'], ['maximum', 'maksimum'], ['sum of', 'jumlah dari'], ['convert', 'konversi'],
  ['sine', 'sin'], ['cosine', 'cos'], ['tangent', 'tan'], ['degrees', 'derajat'], ['degree', 'derajat'],
  // Parameter labels used by physics/electronics/geometry modules.
  ['gravitational acceleration', 'percepatan gravitasi'], ['acceleration', 'percepatan'], ['mass', 'massa'],
  ['velocity', 'kecepatan'], ['speed', 'kecepatan'], ['distance', 'jarak'], ['displacement', 'perpindahan'],
  ['duration', 'waktu'], ['time', 'waktu'], ['force', 'gaya'], ['weight', 'berat'], ['momentum', 'momentum'],
  ['work', 'usaha'], ['power', 'daya'], ['density', 'massa jenis'], ['pressure', 'tekanan'], ['heat', 'kalor'],
  ['frequency', 'frekuensi'], ['period', 'periode'], ['spring constant', 'konstanta pegas'], ['extension', 'pertambahan panjang'],
  ['voltage', 'tegangan'], ['current', 'arus'], ['resistance', 'hambatan'], ['resistor', 'resistor'],
  ['capacitance', 'kapasitansi'], ['capacitor', 'kapasitor'], ['charge', 'muatan'], ['input voltage', 'tegangan masuk'],
  ['forward voltage', 'tegangan led'], ['angle', 'sudut'], ['area', 'luas'], ['volume', 'volume'],
  // Mathematical operators and request verbs.
  ['multiplied by', 'dikali'], ['divided by', 'dibagi'], ['times', 'kali'], ['plus', 'tambah'], ['minus', 'kurang'],
  ['percent', '%'], ['equal to', 'sama dengan'], ['equals', 'sama dengan'], ['squared', 'kuadrat'], ['cubed', 'kubik'],
  ['equation', 'persamaan'], ['solve', 'selesaikan'], ['calculate', 'hitung'], ['compute', 'hitung'], ['evaluate', 'hitung'], ['find', 'cari'],
  ['determine', 'tentukan'], ['what is', ''], ["what's", ''], ['how much is', ''], ['how many', 'berapa'],
  ['please', ''], ['could you', ''], ['can you', ''], ['would you', ''], ['the value of', ''],
  ['is', ''], ['are', ''], ['was', ''], ['were', ''], ['with', ''],
  ['and', 'dan'], ['of', 'dari'], ['at', ''],
];

function normalizeGeneral(text) {
  let s = String(text ?? '').normalize('NFKC').replace(/[\u00A0\u200B\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/[’‘]/g, "'").replace(/[−–—]/g, '-').replace(/[×∙⋅∗]/g, '*').replace(/π/g, 'pi');
  s = s.replace(/\bdivide\s+(-?\d+(?:[.,]\d+)?)\s+by\s+(-?\d+(?:[.,]\d+)?)/gi, '$1 dibagi $2');
  s = s.replace(/\bsubtract\s+(-?\d+(?:[.,]\d+)?)\s+from\s+(-?\d+(?:[.,]\d+)?)/gi, '$2 dikurangi $1');
  s = s.replace(/\bmultiply\s+(-?\d+(?:[.,]\d+)?)\s+by\s+(-?\d+(?:[.,]\d+)?)/gi, '$1 dikali $2');
  s = s.replace(/\badd\s+(-?\d+(?:[.,]\d+)?)\s+and\s+(-?\d+(?:[.,]\d+)?)/gi, '$1 tambah $2');
  s = s.replace(/\b(?:physics)\b/gi, 'fisika').replace(/\b(?:electronics|electronic)\b/gi, 'elektronika');
  s = s.replace(/\b(?:meters?|metres?)\s+per\s+second(?:\s+squared)?\b/gi, (m) => /squared/i.test(m) ? 'm/s2' : 'm/s');
  s = s.replace(/\b(?:kilometers?|kilometres?)\s+per\s+hour\b/gi, 'km/h');
  s = s.replace(/\b(?:seconds?|secs?)\b/gi, 's').replace(/\bminutes?\b/gi, 'min').replace(/\bhours?\b/gi, 'h');
  s = s.replace(/\b(?:kilograms?)\b/gi, 'kg').replace(/\b(?:grams?)\b/gi, 'g').replace(/\b(?:meters?|metres?)\b/gi, 'm');
  s = s.replace(/\b(?:kilometers?|kilometres?)\b/gi, 'km').replace(/\b(?:centimeters?|centimetres?)\b/gi, 'cm').replace(/\b(?:millimeters?|millimetres?)\b/gi, 'mm');
  s = s.replace(/\b(?:liters?|litres?)\b/gi, 'l').replace(/\b(?:milliliters?|millilitres?)\b/gi, 'ml');
  s = s.replace(/\b(?:newtons?)\b/gi, 'N').replace(/\b(?:volts?)\b/gi, 'V').replace(/\b(?:amperes?|amps?)\b/gi, 'A');
  s = s.replace(/\b(?:ohms?)\b/gi, 'ohm').replace(/\b(?:farads?)\b/gi, 'F').replace(/\b(?:watts?)\b/gi, 'W').replace(/\b(?:joules?)\b/gi, 'J');
  s = s.replace(/\b(?:hertz)\b/gi, 'Hz').replace(/\b(?:microfarads?)\b/gi, 'uF').replace(/\b(?:nanofarads?)\b/gi, 'nF');
  s = s.replace(/\b(?:milliamps?|milliamperes?)\b/gi, 'mA').replace(/\b(?:millivolts?)\b/gi, 'mV');
  s = s.replace(/\b(?:a|an|the)\s+(?!(?:plus|minus|times|divided|multiplied|and|mod)\b)(?=[a-z]{2,})/gi, '');
  s = replacePhrases(s, PHRASES);
  s = s.replace(/\b(?:ke|to)\b/gi, 'ke').replace(/\b(?:by|with)\b/gi, 'dengan');
  s = s.replace(/\b(?:then|after that|next)\b/gi, 'lalu');
  s = numberWords(s);
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  return s;
}

function normalize(input, options = {}) {
  const raw = String(input ?? '').trim();
  if (!raw) return raw;
  const numbered = lexicon.prepare(numberWords(raw));
  // Inclusive arithmetic-series intent must be resolved before the generic
  // `sum of` phrase mapping; otherwise the two endpoints are misread as data.
  const rangeSum = numbered.match(/^\s*(?:(?:what\s+is|calculate|compute|find|evaluate|determine)\s+)?(?:the\s+)?sum\s+(?:of|from)\s+(-?\d+)\s+(?:to|through|thru)\s+(-?\d+)\s*[?.!]*$/i);
  if (rangeSum) return idRouter.normalize(`jumlah ${rangeSum[1]} sampai ${rangeSum[2]}`, options);
  const systemPrefix = numbered.match(/^\s*(?:solve\s+)?system\s+(?=[\s\S]*=)([\s\S]+)$/i);
  if (systemPrefix) return idRouter.normalize(`sistem persamaan ${systemPrefix[1]}`, options);
  const voltageDivider = /\bvin\s*=/i.test(numbered) && /\br1\s*=/i.test(numbered) && /\br2\s*=/i.test(numbered);
  if (voltageDivider) {
    const values = numbered
      .replace(/^\s*(?:(?:find|calculate|compute|determine|what\s+is)\s+)?(?:the\s+)?(?:output\s+)?voltage(?:\s+output)?\s*/i, '')
      .replace(/\b(?:voltage\s+divider|pembagi\s+tegangan)\b/ig, '').trim();
    return idRouter.normalize(`elektronika pembagi tegangan ${values}`, options);
  }
  const implicitEnglish = numbered.match(/^\s*(?:differentiate(?:\s+implicitly)?|find\s+(?:the\s+)?derivative\s+of|derivative\s+of)\s+(.+=.+)$/i);
  if (implicitEnglish && /\by\b/i.test(implicitEnglish[1])) return idRouter.normalize(`turunan implisit ${implicitEnglish[1]}`, options);
  const dateShift = numbered.match(/^\s*(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\s+[a-z]+\s+\d{4})\s+(plus|add|minus|subtract)\s+(\d+)\s+(days?|weeks?|months?|years?)\s*[?.!]*$/i)
    || numbered.match(/^\s*(add|plus|subtract|minus)\s+(\d+)\s+(days?|weeks?|months?|years?)\s+to\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\s+[a-z]+\s+\d{4})\s*[?.!]*$/i);
  if (dateShift) {
    const reverse = /^(?:add|plus|subtract|minus)$/i.test(dateShift[1]) && /^\s*(?:add|plus|subtract|minus)/i.test(numbered);
    const operation = reverse ? dateShift[1] : dateShift[2];
    const amount = reverse ? dateShift[2] : dateShift[3];
    const unitWord = reverse ? dateShift[3] : dateShift[4];
    const dateText = reverse ? dateShift[4] : dateShift[1];
    const unit = /^days?$/i.test(unitWord) ? 'hari' : /^weeks?$/i.test(unitWord) ? 'minggu' : /^months?$/i.test(unitWord) ? 'bulan' : 'tahun';
    const sign = /^(?:minus|subtract)$/i.test(operation) ? '-' : '+';
    return idRouter.normalize(`${dateText} ${sign} ${amount} ${unit}`, options);
  }
  const naturalLimit = numbered.match(/^\s*(?:(?:find|calculate|compute|what\s+is)\s+)?(?:the\s+)?limit\s+(?:of\s+)?(.+?)\s+as\s+([a-z_]\w*)\s+(?:approaches|tends\s+to)\s+(?:(positive|negative)\s+)?([+-]\s*)?(?:infinity|infinite|∞)\s*[?.!]*$/i);
  if (naturalLimit) {
    const expression = naturalLimit[1], variable = naturalLimit[2];
    const direction = /^negative$/i.test(naturalLimit[3] || '') || /^-/.test(naturalLimit[4] || '') ? '-inf' : 'inf';
    return idRouter.normalize(`lim ${variable}->${direction} ${expression}`, options);
  }
  // Keep discount and tax as one transaction intent; the single-discount
  // normalizer below must not discard the second percentage.
  const discountTax = numbered.match(/^\s*(?:(?:what\s+is|calculate|compute|find|determine)\s+)?(?:the\s+)?(?:price|cost)\s+[$€£]?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s+(?:discount|discounted|off)\s+(\d+(?:\.\d+)?)\s*(?:%|percent|per\s+cent)\s+(?:then|followed\s+by|and)\s+(?:vat|tax)\s+(\d+(?:\.\d+)?)\s*(?:%|percent|per\s+cent)\s*[?.!]*$/i);
  if (discountTax) {
    const price = discountTax[1].replace(/,/g, '');
    return idRouter.normalize(`harga ${price} diskon ${discountTax[2]}% lalu PPN ${discountTax[3]}%`, options);
  }
  // Tax: "tax 10% of 500000" = the tax amount only; "VAT 11% 100000" = price + tax (same convention as the Indonesian module).
  const EN_MONEY = '[$€£]?((?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?)';
  const EN_RATE = '(\\d+(?:\\.\\d+)?)\\s*(?:%|percent|per\\s+cent)';
  const taxOnly = numbered.match(new RegExp(`^\\s*(?:(?:what\\s+is|calculate|compute|find|determine)\\s+)?(?:the\\s+)?(?:(?:vat|tax)\\s+(?:of\\s+)?${EN_RATE}|${EN_RATE}\\s+(?:vat|tax))\\s+(?:of|on)\\s+${EN_MONEY}\\s*[?.!]*$`, 'i'));
  if (taxOnly) return idRouter.normalize(`pajak ${taxOnly[1] || taxOnly[2]}% dari ${taxOnly[3].replace(/,/g, '')}`, options);
  const taxTotal = numbered.match(new RegExp(`^\\s*(?:(?:what\\s+is|calculate|compute|find|determine)\\s+)?(?:the\\s+)?(?:total\\s+(?:with|including)\\s+)?(?:vat|tax)\\s+${EN_RATE}\\s+${EN_MONEY}\\s*[?.!]*$`, 'i'));
  if (taxTotal) return idRouter.normalize(`ppn ${taxTotal[1]}% ${taxTotal[2].replace(/,/g, '')}`, options);
  const discountRate = numbered.match(/(\d+(?:[.,]\d+)?)\s*(?:%|percent(?:age)?|per\s+cent)/i);
  if (discountRate && /\b(?:off|discount|discounted|final\s+price|price|costs?)\b/i.test(numbered)) {
    const moneyTokens = [...numbered.matchAll(/(?:[$€£]\s*)?\d{1,3}(?:,\d{3})+(?:\.\d+)?|(?:[$€£]\s*)?\d+(?:\.\d+)?/g)];
    const rateIndex = discountRate.index;
    const priceToken = moneyTokens.filter((m) => m.index !== rateIndex && m[0].replace(/[$€£\s,]/g, '') !== discountRate[1].replace(',', '.'));
    const before = priceToken.filter((m) => m.index < rateIndex);
    const after = priceToken.filter((m) => m.index > rateIndex);
    const chosen = rateIndex < (priceToken[0]?.index ?? Infinity) ? after[0] : before[before.length - 1];
    if (chosen) {
      const price = chosen[0].replace(/[$€£\s,]/g, '');
      return idRouter.normalize(`diskon ${discountRate[1].replace(',', '.')}% ${price}`, options);
    }
  }
  const travel = numbered.match(/\b(?:a\s+)?(?:car|vehicle|train|bus|truck|motorcycle|bike)\s+(?:travels?|drives?|moves?|rides?)\s+(?:at\s+)?(-?\d+(?:[.,]\d+)?)\s*(?:km\s*\/\s*h|kilometers?\s+per\s+hour|kilometres?\s+per\s+hour)\s+for\s+(-?\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|h)\b/i);
  if (travel) return idRouter.normalize(`melaju ${travel[1]} km/jam selama ${travel[2]} jam`, options);
  const known = lexicon.match(numbered);
  if (known) return known;
  if (isBareSeriesExpression(numbered)) return `elektronika resistor seri ${numbered}`;
  const electricalContext = /(?:electronics?|electrical|circuit|ohm|resistor|capacitor|capacitive|inductor|inductance|inductive|reactance|impedance|resonant|voltage|current|resistance|farad|henry|led)/i.test(numbered);
  if (electricalContext) {
    const electronics = extractElectronics(numbered);
    if (electronics) return electronics;
  }
  const physics = extractPhysics(numbered);
  if (physics) return physics;
  const translated = normalizeGeneral(numbered);
  return idRouter.normalize(translated, options);
}

module.exports = Object.freeze({
  id: 'en',
  name: 'English',
  normalize,
  splitTasks: idRouter.splitTasks,
  splitChain: idRouter.splitChain,
  followUp: idRouter.followUp,
  _helpers: Object.freeze({ numberWords, parseNumberWords, normalizeGeneral, extractPhysics, extractElectronics }),
});
