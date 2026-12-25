'use strict';

/**
 * Deterministic, local-first natural-language front end for the highest-priority
 * physics/electronics problem families. It extracts only explicit values and
 * asks for clarification when a required value is missing or contradictory.
 */
const formulaSelector = require('./formula_selector');
const intent = require('./intent');
const nlpData = require('../language/data');
const toolRegistry = require('./semantic_tool_registry');
const { ZError } = require('../utils/guard');

const NUMBER = '[+-]?(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?|[.,]\\d+)';
const UNIT = '(?:meters?\\s+per\\s+second\\s+squared|metres?\\s+per\\s+second\\s+squared|centimeters?\\s+per\\s+second\\s+squared|centimetres?\\s+per\\s+second\\s+squared|meters?\\s+per\\s+second|metres?\\s+per\\s+second|centimeters?\\s+per\\s+second|centimetres?\\s+per\\s+second|millimeters?\\s+per\\s+second|millimetres?\\s+per\\s+second|kilometers?\\s+per\\s+hour|kilometres?\\s+per\\s+hour|miles?\\s+per\\s+hour|feet\\s+per\\s+second|foot\\s+per\\s+second|m\\s*\\/\\s*s(?:\\s*\\^?\\s*2|²)?|km\\s*\\/\\s*(?:h|jam)|cm\\s*\\/\\s*s|mm\\s*\\/\\s*s|mph|mi\\s*\\/\\s*h|ft\\s*\\/\\s*s|degrees?|degree|derajat|deg|°|radians?|rad|kilograms?|kg|micrograms?|ug|µg|grams?|g|mg|pounds?|lbs?|ounces?|oz|tonnes?|tons?|microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|millivolts?|kilovolts?|volts?|mA|uA|µA|mV|kV|A|V|ohms?|Ω|kΩ|mΩ|MΩ|H|mH|uH|µH|nH|F|mF|uF|µF|nF|pF|Hz|kHz|MHz|kilometers?|kilometres?|centimeters?|centimetres?|millimeters?|millimetres?|meters?|metres?|km|cm|mm|dm|ft|in|mi|m)';
const SPEED_UNIT = '(?:meters?\\s+per\\s+second|metres?\\s+per\\s+second|centimeters?\\s+per\\s+second|centimetres?\\s+per\\s+second|millimeters?\\s+per\\s+second|millimetres?\\s+per\\s+second|kilometers?\\s+per\\s+hour|kilometres?\\s+per\\s+hour|miles?\\s+per\\s+hour|feet\\s+per\\s+second|foot\\s+per\\s+second|m\\s*\\/\\s*s|km\\s*\\/\\s*(?:h|jam)|cm\\s*\\/\\s*s|mm\\s*\\/\\s*s|mph|mi\\s*\\/\\s*h|ft\\s*\\/\\s*s)';
const UNIT_ALIASES = Object.freeze({
  meters: 'm', metres: 'm', meter: 'm', metre: 'm', kilometers: 'km', kilometres: 'km', kilometer: 'km', kilometre: 'km',
  'meter per second': 'm/s', 'meters per second': 'm/s', 'metre per second': 'm/s', 'metres per second': 'm/s',
  'centimeter per second': 'cm/s', 'centimeters per second': 'cm/s', 'centimetre per second': 'cm/s', 'centimetres per second': 'cm/s',
  'millimeter per second': 'mm/s', 'millimeters per second': 'mm/s', 'millimetre per second': 'mm/s', 'millimetres per second': 'mm/s',
  'kilometer per hour': 'km/h', 'kilometers per hour': 'km/h', 'kilometre per hour': 'km/h', 'kilometres per hour': 'km/h',
  'mile per hour': 'mi/h', 'miles per hour': 'mi/h', 'foot per second': 'ft/s', 'feet per second': 'ft/s',
  'meter per second squared': 'm/s2', 'meters per second squared': 'm/s2', 'metre per second squared': 'm/s2', 'metres per second squared': 'm/s2',
  'centimeter per second squared': 'cm/s2', 'centimeters per second squared': 'cm/s2', 'centimetre per second squared': 'cm/s2', 'centimetres per second squared': 'cm/s2',
  centimeters: 'cm', centimetres: 'cm', centimeter: 'cm', centimetre: 'cm', millimeters: 'mm', millimetres: 'mm', millimeter: 'mm', millimetre: 'mm',
  kilograms: 'kg', kilogram: 'kg', grams: 'g', gram: 'g', milligrams: 'mg', milligram: 'mg',
  micrograms: 'ug', microgram: 'ug', tonnes: 'tonne', tonne: 'tonne', tons: 'ton', ton: 'ton',
  pounds: 'lb', pound: 'lb', ounces: 'oz', ounce: 'oz', miles: 'mi', mile: 'mi', feet: 'ft', foot: 'ft', inches: 'in', inch: 'in', seconds: 's', second: 's',
  degrees: 'deg', degree: 'deg', derajat: 'deg', radians: 'rad', radian: 'rad',
  volts: 'V', volt: 'V', kilovolts: 'kV', kilovolt: 'kV', millivolts: 'mV', millivolt: 'mV',
  amperes: 'A', ampere: 'A', amps: 'A', amp: 'A', milliamperes: 'mA', milliampere: 'mA', milliamps: 'mA', milliamp: 'mA',
  microamperes: 'uA', microampere: 'uA', microamps: 'uA', microamp: 'uA',
  ohms: 'ohm', ohm: 'ohm',
});

function escapeRe(value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function normalizeUnit(unit) {
  if (!unit) return '';
  const key = unit.trim().toLowerCase().replace(/\s+/g, ' ');
  if (UNIT_ALIASES[key]) return UNIT_ALIASES[key];
  return unit.trim().replace(/\s*\/\s*/g, '/').replace(/μ/g, 'µ').replace(/Ω/g, 'Ω');
}
const UNIT_DIMENSIONS = Object.freeze({
  'm/s': 'speed', 'km/h': 'speed', 'km/jam': 'speed', 'cm/s': 'speed', 'mm/s': 'speed',
  'mi/h': 'speed', 'ft/s': 'speed', mph: 'speed',
  deg: 'angle', '°': 'angle', rad: 'angle',
  m: 'length', km: 'length', cm: 'length', mm: 'length', dm: 'length', ft: 'length', in: 'length', mi: 'length',
  kg: 'mass', g: 'mass', mg: 'mass', ug: 'mass', 'µg': 'mass', tonne: 'mass', ton: 'mass', lb: 'mass', oz: 'mass',
  'm/s2': 'acceleration', 'm/s²': 'acceleration', 'cm/s2': 'acceleration', 'cm/s²': 'acceleration',
  A: 'current', mA: 'current', uA: 'current', 'µA': 'current',
  V: 'voltage', mV: 'voltage', kV: 'voltage',
  s: 'time', sec: 'time', min: 'time', jam: 'time', h: 'time', hour: 'time', day: 'time', ms: 'time', us: 'time',
});
function dimensionForUnit(unit) {
  const normalized = normalizeUnit(unit);
  return UNIT_DIMENSIONS[normalized] || UNIT_DIMENSIONS[normalized.toLowerCase()] || null;
}

function normalizeNumber(raw, language = 'id') {
  const value = String(raw).trim();
  if (language === 'en') {
    if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(value)) return value.replace(/,/g, '');
    if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return value;
    throw new ZError(`Format angka "${value}" tidak valid untuk bahasa Inggris; gunakan koma untuk ribuan dan titik untuk desimal`);
  }
  if (/^[+-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) return value.replace(/\./g, '').replace(',', '.');
  if (/^[+-]?\d+(?:,\d+)?$/.test(value)) return value.replace(',', '.');
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return value;
  throw new ZError(`Format angka "${value}" tidak valid untuk bahasa Indonesia; gunakan titik untuk ribuan dan koma untuk desimal`);
}
function uniqueMatches(matches) {
  const seen = new Set();
  return matches.filter((item) => {
    const key = `${item.value.toLowerCase()}|${item.unit.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
const NEXT_FIELD = /^(?:and|with|of|at|for|over|in|on|to|from|by|is|are|object|body|block|benda|sebuah|a|the|moving|traveling|travelling|accelerating|acceleration|velocity|speed|kecepatan|kelajuan|percepatan|jarak|waktu|hambatan|daya|angle|sudut|gravity|gravitasi|mass|massa|current|arus|voltage|tegangan|source|sumber|total|outgoing|incoming|leaving|entering|drops?|jatuh)\b/i;
function rejectUnknownUnit(text, match) {
  if (match[2]) return;
  const tail = String(text).slice(match.index + match[0].length);
  const suffix = tail.match(/^\s*([\p{L}µμΩΩ°][\p{L}\p{N}_/^²³·°-]*)/u);
  if (!suffix || NEXT_FIELD.test(suffix[1])) return;
  throw new ZError(`Satuan "${suffix[1]}" tidak dikenali atau tidak didukung untuk variabel yang dimaksud`);
}
function extractQuantity(text, labels, options = {}) {
  const matches = [];
  const sorted = [...labels].sort((a, b) => b.length - a.length);
  for (const label of sorted) {
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}_])${escapeRe(label)}(?:\\s+(?:of|is|are|equals?|at|sebesar|adalah))?\\s*(?:=|:)?\\s*(${NUMBER})\\s*(${UNIT})?(?![\\p{L}\\p{N}_])`, 'giu');
    for (const match of text.matchAll(re)) {
      rejectUnknownUnit(text, match);
      matches.push({ value: normalizeNumber(match[1], options.language || 'id'), unit: normalizeUnit(match[2] || ''), label, index: match.index });
    }
  }
  if (options.narrative) {
    for (const pattern of options.narrative) {
      for (const match of text.matchAll(pattern)) {
        rejectUnknownUnit(text, match);
        matches.push({ value: normalizeNumber(match[1], options.language || 'id'), unit: normalizeUnit(match[2] || ''), label: 'narrative', index: match.index });
      }
    }
  }
  const unique = uniqueMatches(matches);
  return { value: unique.length === 1 ? unique[0] : null, matches: unique };
}

function describeMatch(match) {
  return `${match.value}${match.unit ? ` ${match.unit}` : ''}`;
}
function describeVariable(result) {
  return result && result.value ? describeMatch(result.value) : null;
}
function evidenceConfidence({ requiredSlots, optionalSlots, variables, ambiguous, invalidUnits }) {
  const requiredTotal = requiredSlots.length;
  const optionalTotal = optionalSlots.length;
  const satisfiedRequired = requiredSlots.filter((slot) => Boolean(variables[slot]?.value) && (variables[slot]?.matches?.length === 1)).length;
  const satisfiedOptional = optionalSlots.filter((slot) => Boolean(variables[slot]?.value) && (variables[slot]?.matches?.length === 1)).length;
  const requiredCoverage = requiredTotal ? satisfiedRequired / requiredTotal : 1;
  const optionalCoverage = optionalTotal ? satisfiedOptional / optionalTotal : 0;
  const coverageScore = requiredTotal
    ? (requiredCoverage * (optionalTotal ? 90 : 100)) + (optionalCoverage * (optionalTotal ? 10 : 0))
    : 100;
  const ambiguityPenalty = ambiguous.length * 20;
  const unitPenalty = invalidUnits.length * 30;
  const confidenceScore = Math.max(0, Math.min(100, Math.round(coverageScore - ambiguityPenalty - unitPenalty)));
  return {
    confidenceScore,
    confidence: confidenceScore / 100,
    confidenceLevel: confidenceScore >= 85 ? 'high' : confidenceScore >= 60 ? 'medium' : 'low',
    confidenceType: 'slot-evidence-score-not-probability',
    confidenceFactors: {
      requiredSlots: requiredTotal, satisfiedRequired,
      optionalSlots: optionalTotal, satisfiedOptional,
      ambiguousSlots: ambiguous.length, invalidUnits: invalidUnits.length,
      ambiguityPenalty, unitPenalty,
    },
  };
}
function buildAnalysis({ domain, topic, label, variables, required, normalizedInput, formulaIntent, assumptions = [] }) {
  const schema = nlpData.getDomainSchema(domain, topic);
  const requiredSlots = schema ? schema.requiredSlots : (required || []);
  if (schema) {
    const schemaSlots = [...schema.requiredSlots, ...schema.optionalSlots];
    const extractedSlots = Object.keys(variables);
    const missingDefinitions = schemaSlots.filter((slot) => !extractedSlots.includes(slot));
    const undocumentedDefinitions = extractedSlots.filter((slot) => !schemaSlots.includes(slot));
    if (missingDefinitions.length || undocumentedDefinitions.length) {
      throw new Error(`Schema ${domain}.${topic} tidak sinkron dengan extractor; tidak ada kalkulasi dijalankan.`);
    }
  }
  const ambiguous = Object.entries(variables)
    .filter(([, item]) => item.matches.length > 1)
    .map(([name, item]) => ({ name, values: item.matches.map(describeMatch) }));
  const ambiguousNames = new Set(ambiguous.map((item) => item.name));
  const invalidUnits = [];
  if (schema) {
    for (const [slot, item] of Object.entries(variables)) {
      const expected = schema.slotDimensions[slot];
      for (const match of item.matches) {
        if (!match.unit) continue;
        const actual = dimensionForUnit(match.unit);
        if (actual && expected && actual !== expected) {
          invalidUnits.push({ name: slot, expected, actual, value: describeMatch(match) });
        }
      }
    }
  }
  const missing = requiredSlots.filter((name) => !variables[name]?.value && !ambiguousNames.has(name));
  const selected = formulaSelector.select({ intent: formulaIntent, topic });
  const ready = missing.length === 0 && ambiguous.length === 0 && invalidUnits.length === 0;
  const variableValues = Object.fromEntries(Object.entries(variables).map(([name, item]) => [name, item.value ? describeVariable(item) : null]));
  const confidenceEvidence = evidenceConfidence({
    requiredSlots, optionalSlots: schema ? schema.optionalSlots : [],
    variables, ambiguous, invalidUnits,
  });
  return {
    status: ready ? 'ready' : 'needs_clarification', domain, topic, label,
    ...confidenceEvidence,
    variables: variableValues,
    extracted: Object.fromEntries(Object.entries(variables).map(([name, item]) => [name, item.matches])),
    missing, ambiguous, invalidUnits, formula: selected,
    formulaReason: selected ? `Dipilih untuk topik ${label} berdasarkan domain dan variabel yang dikenali.` : null,
    assumptions, normalizedInput: ready ? normalizedInput(variableValues) : null,
    schema: schema ? { requiredSlots: schema.requiredSlots, optionalSlots: schema.optionalSlots, slotDimensions: schema.slotDimensions, clarifications: schema.clarifications || {} } : null,
  };
}

function analyzeProjectile(text, language = 'id') {
  const variables = {
    initialSpeed: extractQuantity(text,
      ['kecepatan awal', 'kelajuan awal', 'kecepatan', 'kelajuan', 'initial velocity', 'initial speed', 'launch velocity', 'launch speed', 'starting speed', 'speed', 'velocity'],
      { language, narrative: [
        new RegExp(`(?:launched|projected|fired|thrown|tossed|hurled|kicked|shot|released)\\s+(?:(?:horizontally\\s+)?at\\s+|with\\s+(?:an?\\s+)?(?:initial\\s+)?speed(?:\\s+of)?\\s*)(${NUMBER})\\s*(${UNIT})?`, 'giu'),
        new RegExp(`(?:diluncurkan|meluncur|meluncurkan|dilempar(?:kan)?|melempar(?:kan)?|ditendang(?:kan)?|menendang|dilontarkan|melontarkan|ditembakkan|menembakkan|dilepaskan|dilepas)\\s+(?:(?:dengan|pada)\\s+)?(?:kecepatan(?:\\s+awal)?\\s*)?(?:sebesar\\s*)?(${NUMBER})\\s*(${SPEED_UNIT})`, 'giu'),
      ] }),
    angle: extractQuantity(text,
      ['sudut elevasi', 'sudut peluncuran', 'sudut', 'kemiringan', 'launch angle', 'elevation angle', 'angle of elevation', 'inclination', 'angle'],
      { language, narrative: [new RegExp(`(?:at(?:\\s+an?)?\\s+angle(?:\\s+of)?|with\\s+(?:an?\\s+)?angle(?:\\s+of)?|dengan\\s+sudut|membentuk\\s+sudut|kemiringan|miring)\\s*(${NUMBER})\\s*(degrees?|deg|derajat|°|radians?|rad)`, 'giu')] }),
    gravity: extractQuantity(text,
      ['percepatan gravitasi', 'gravitasi', 'gravitational acceleration', 'gravity'],
      { language, narrative: [new RegExp(`(?:gravity|gravitasi)\\s*(?:of|=|is)?\\s*(${NUMBER})\\s*(m\\s*\\/\\s*s(?:\\s*\\^?\\s*2|²)?)`, 'giu')] }),
  };
  return buildAnalysis({
    domain: 'physics', topic: 'projectileMotion', label: 'gerak proyektil', variables,
    required: ['initialSpeed', 'angle'], formulaIntent: 'physics',
    normalizedInput: (v) => `fisika gerak proyektil kecepatan awal=${v.initialSpeed}${v.angle ? ` sudut=${v.angle}` : ''}${v.gravity ? ` gravitasi=${v.gravity}` : ''}`,
    assumptions: [
      'Tanpa hambatan udara', 'Ketinggian awal dan akhir dianggap sama',
      ...(variables.gravity.value ? [] : ['Gravitasi default 9,80665 m/s² digunakan karena tidak diberikan']),
    ],
  });
}

function analyzeKineticEnergy(text, language = 'id') {
  const variables = {
    mass: extractQuantity(text, ['massa', 'mass', 'mass of', 'bermassa', 'weighs', 'weighing'], {
      language, narrative: [new RegExp(`\\b(${NUMBER})\\s*(kg|grams?|g|mg)\\s+(?:object|benda|body|block)\\b`, 'giu')],
    }),
    speed: extractQuantity(text, ['kecepatan', 'kelajuan', 'velocity', 'speed', 'moving at'], {
      language, narrative: [new RegExp(`(?:moves?|moving|travels?|traveling|runs?|running|accelerates?|accelerating)\\s+(?:at\\s+)?(${NUMBER})\\s*(${UNIT})?`, 'giu'),
        new RegExp(`(?:melaju|bergerak|berlari|meluncur)\\s+(?:(?:dengan|pada)\\s+)?(?:kecepatan\\s*)?(${NUMBER})\\s*(${SPEED_UNIT})`, 'giu')],
    }),
  };
  return buildAnalysis({
    domain: 'physics', topic: 'kineticEnergy', label: 'energi kinetik', variables,
    required: ['mass', 'speed'], formulaIntent: 'physics',
    normalizedInput: (v) => `fisika energi kinetik massa=${v.mass} kecepatan=${v.speed}`,
  });
}

function analyzeKcl(text, language = 'id') {
  const variables = {
    incomingCurrent: extractQuantity(text, ['total arus masuk', 'arus masuk total', 'arus masuk', 'arus yang masuk', 'incoming current', 'total incoming current', 'current entering node', 'current entering', 'current flowing into the node', 'arus menuju simpul', 'arus yang mengalir masuk'], {
      language, narrative: [
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:of\\s+)?(?:current|arus)\\s+(?:enters?|flows?\\s+into)(?:\\s+(?:the\\s+)?(?:node|junction))?`, 'giu'),
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:enters?|entering)\\s+(?:the\\s+)?(?:node|junction)`, 'giu'),
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:(?:arus\\s+)?(?:mengalir\\s+)?)?(?:masuk|menuju)\\s+(?:ke\\s+)?(?:simpul|node)`, 'giu'),
      ],
    }),
    outgoingCurrent: extractQuantity(text, ['total arus keluar', 'arus keluar total', 'arus keluar', 'arus yang keluar', 'outgoing current', 'total outgoing current', 'current leaving node', 'current leaving', 'current flowing out of the node', 'arus meninggalkan simpul', 'arus yang mengalir keluar'], {
      language, narrative: [
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:of\\s+)?(?:current|arus)\\s+(?:leaves?|flows?\\s+out)(?:\\s+(?:the\\s+)?(?:node|junction))?`, 'giu'),
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:leaves?|leaving)(?:\\s+(?:the\\s+)?(?:node|junction))?`, 'giu'),
        new RegExp(`(${NUMBER})\\s*(microamperes?|microamps?|milliamperes?|milliamps?|amperes?|amps?|mA|uA|µA|A)\\s+(?:(?:arus\\s+)?(?:mengalir\\s+)?)?(?:keluar|meninggalkan)\\s+(?:dari\\s+)?(?:simpul|node)`, 'giu'),
      ],
    }),
  };
  return buildAnalysis({
    domain: 'electronics', topic: 'kcl', label: 'Kirchhoff Current Law (KCL)', variables,
    required: ['incomingCurrent', 'outgoingCurrent'], formulaIntent: 'electronics',
    normalizedInput: (v) => `elektronika kcl arus masuk=${v.incomingCurrent} arus keluar=${v.outgoingCurrent}`,
  });
}

function analyzeKvl(text, language = 'id') {
  const variables = {
    sourceVoltage: extractQuantity(text, ['tegangan sumber', 'sumber tegangan', 'tegangan yang disuplai', 'source voltage', 'supply voltage', 'supplied voltage'], { language }),
    voltageDrops: extractQuantity(text, ['total jatuh tegangan', 'jumlah jatuh tegangan', 'jatuh tegangan total', 'total penurunan tegangan', 'jumlah tegangan jatuh', 'total voltage drops', 'total voltage drop', 'voltage drops total', 'sum of voltage drops'], { language }),
  };
  return buildAnalysis({
    domain: 'electronics', topic: 'kvl', label: 'Kirchhoff Voltage Law (KVL)', variables,
    required: ['sourceVoltage', 'voltageDrops'], formulaIntent: 'electronics',
    normalizedInput: (v) => `elektronika kvl tegangan sumber=${v.sourceVoltage} total jatuh tegangan=${v.voltageDrops}`,
  });
}

function analyze(input, options = {}) {
  const rawText = String(input ?? '').trim();
  if (!rawText) return null;
  const language = options.language === 'en' ? 'en' : 'id';
  const text = nlpData.normalizeTypingVariants(rawText, language).normalize('NFKC');
  const normalized = text.toLowerCase();
  const resolution = toolRegistry.resolve(normalized);
  if (resolution.status === 'ambiguous') {
    return {
      status: 'needs_clarification', reason: 'ambiguous_intent',
      domain: null, topic: null, label: 'permintaan', confidence: 0.5,
      variables: {}, missing: [], ambiguous: [], invalidUnits: [],
      ambiguousIntents: resolution.candidates,
      formula: null, formulaReason: null, assumptions: [], normalizedInput: null, schema: null,
    };
  }
  if (resolution.status === 'resolved') return toolRegistry.execute(resolution, text, { language });

  const hasExplicitSpeedValue = new RegExp(`${NUMBER}\\s*${SPEED_UNIT}(?![\\p{L}\\p{N}_])`, 'iu').test(text);
  const narrativeProjectile = /\b(?:diluncurkan|meluncur|meluncurkan|dilempar(?:kan)?|melempar(?:kan)?|ditendang(?:kan)?|menendang|dilontarkan|melontarkan|ditembakkan|menembakkan|dilepaskan|dilepas|launched|projected|fired|thrown|tossed|hurled|kicked|shot|released)\b/u.test(normalized)
    && (/\b(?:kecepatan awal|initial speed|initial velocity|launch speed|launch velocity|kecepatan)\b/u.test(normalized) || hasExplicitSpeedValue)
    && /\b(?:sudut|kemiringan|miring|angle|derajat|degrees?|deg)\b/u.test(normalized);
  if (narrativeProjectile) {
    const projectileRoute = toolRegistry.resolve('gerak proyektil');
    return toolRegistry.execute(projectileRoute, text, { language });
  }
  return null;
}

function clarificationMessage(analysis) {
  if (!analysis || analysis.status !== 'needs_clarification') return null;
  if (analysis.reason === 'ambiguous_intent' && analysis.ambiguousIntents?.length > 1) {
    const names = analysis.ambiguousIntents.map((item) => item.label || item.tool).join(' dan ');
    return `Saya menemukan lebih dari satu maksud: ${names}. Mau menjalankan perhitungan yang mana terlebih dahulu?`;
  }
  const parts = [];
  const schema = nlpData.getDomainSchema(analysis.domain, analysis.topic);
  if (analysis.missing.length) {
    parts.push(`Informasi yang belum diberikan: ${analysis.missing.join(', ')}.`);
    for (const slot of analysis.missing) {
      const prompt = schema?.clarifications?.[slot];
      if (prompt) parts.push(prompt);
    }
  }
  for (const item of analysis.ambiguous) parts.push(`${item.name} memiliki beberapa nilai yang berbeda (${item.values.join(' dan ')}).`);
  for (const item of analysis.invalidUnits || []) {
    parts.push(`Satuan untuk ${item.name} tidak sesuai: ${item.value} memiliki dimensi ${item.actual}, sedangkan slot ini membutuhkan ${item.expected}. Berikan nilai dengan satuan yang sesuai.`);
  }
  return `${analysis.label}: ${parts.join(' ')} Mohon lengkapi atau tegaskan nilai yang dimaksud.`;
}

// Tool metadata is declarative; handlers and every operation remain JavaScript.
toolRegistry.register('projectileMotion', analyzeProjectile);
toolRegistry.register('kineticEnergy', analyzeKineticEnergy);
toolRegistry.register('kcl', analyzeKcl);
toolRegistry.register('kvl', analyzeKvl);
toolRegistry.assertComplete();

module.exports = { analyze, clarificationMessage, extractQuantity, normalizeUnit, normalizeNumber, dimensionForUnit, evidenceConfidence, toolRegistry };
