'use strict';

/**
 * Strict, dependency-free loader for the declarative NLP data shipped with Z-CALC.
 * JSON files contain reviewed vocabulary and slot metadata only; JavaScript owns
 * normalization, matching, validation, routing, clarification, and execution.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const FILES = Object.freeze({
  typingVariantsId: 'typing_variants.id.json',
  spokenNumbersId: 'spoken_numbers.id.json',
  typingVariantsEn: 'typing_variants.en.json',
  synonymsId: 'synonyms.id.json',
  synonymsEn: 'synonyms.en.json',
  intentPatterns: 'intent_patterns.json',
  domainSchemas: 'domain_schemas.json',
  moduleIntents: 'module_intents.json',
  financeSchema: 'domains/finance.json',
  arithmeticSchema: 'domains/arithmetic.json',
  geometrySchema: 'domains/geometry.json',
  statisticsSchema: 'domains/statistics.json',
  dateSchema: 'domains/date.json',
  conversionSchema: 'domains/conversion.json',
});
const ALLOWED_DOMAINS = new Set([
  'physics', 'electronics', 'finance', 'arithmetic', 'geometry', 'statistics', 'date', 'conversion',
]);
const ALLOWED_DIMENSIONS = new Set([
  'acceleration', 'angle', 'area', 'count', 'currency', 'current', 'dataset', 'date',
  'dimensionless', 'energy', 'force', 'frequency', 'length', 'mass', 'percentage',
  'power', 'pressure', 'quantity', 'ratio', 'resistance', 'speed', 'temperature',
  'time', 'unit', 'voltage', 'volume',
]);
const LANGUAGE_CODES = new Set(['id', 'en']);
const MODULE_INTENT_DOMAINS = new Set(['mathematics', 'science', 'engineering', 'general', 'applied']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function fail(file, message) {
  throw new TypeError(`Data NLP ${file} tidak valid: ${message}`);
}
function isRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function assertRecord(file, value, label) {
  if (!isRecord(value)) fail(file, `${label} harus berupa object JSON.`);
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) fail(file, `key terlarang: ${key}.`);
  }
}
function assertKeys(file, value, allowed, required = allowed) {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(value)) if (!allowedSet.has(key)) fail(file, `properti tidak dikenal: ${key}.`);
  for (const key of required) if (!Object.prototype.hasOwnProperty.call(value, key)) fail(file, `properti wajib tidak ada: ${key}.`);
}
function assertVersion(file, value) {
  if (typeof value !== 'string' || !/^\d+\.\d+\.\d+$/.test(value)) fail(file, 'version harus berupa semver sederhana, misalnya 1.0.0.');
}
function assertPhrase(file, phrase, label) {
  if (typeof phrase !== 'string' || phrase !== phrase.trim() || phrase.length < 2 || phrase.length > 100) {
    fail(file, `${label} harus berupa frasa 2–100 karakter tanpa spasi tepi.`);
  }
  if (!/[\p{L}\p{N}]/u.test(phrase) || /[\u0000-\u001f]/u.test(phrase)) fail(file, `${label} tidak memiliki teks yang valid.`);
}
function assertUnique(values, file, label) {
  const seen = new Set();
  for (const value of values) {
    const key = value.toLocaleLowerCase('id-ID');
    if (seen.has(key)) fail(file, `${label} duplikat: ${value}.`);
    seen.add(key);
  }
}
function validateTypingVariants(doc, expectedLanguage = 'id', file = FILES.typingVariantsId) {
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'language', 'variants']);
  assertVersion(file, doc.version);
  if (doc.language !== expectedLanguage) fail(file, `language harus "${expectedLanguage}".`);
  assertRecord(file, doc.variants, 'variants');
  const entries = Object.entries(doc.variants);
  for (const [from, to] of entries) {
    if (!/^[\p{L}][\p{L}\d-]*$/u.test(from) || from !== from.toLowerCase()) fail(file, `token sumber tidak valid: ${from}.`);
    if (typeof to !== 'string' || !/^[\p{L}][\p{L}\d-]*$/u.test(to) || to !== to.toLowerCase()) fail(file, `token kanonis tidak valid untuk ${from}.`);
    if (from === to) fail(file, `varian ${from} tidak boleh memetakan dirinya sendiri.`);
    if (Object.prototype.hasOwnProperty.call(doc.variants, to)) fail(file, `rantai normalisasi tidak diizinkan: ${from} -> ${to}.`);
  }
  if (entries.length < 200 || entries.length > 300) fail(file, 'variants harus berisi 200–300 entri.');
  return doc;
}
function validateSpokenNumbers(doc) {
  const file = FILES.spokenNumbersId;
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'language', 'aliases']);
  assertVersion(file, doc.version);
  if (doc.language !== 'id') fail(file, 'language harus "id".');
  assertRecord(file, doc.aliases, 'aliases');
  const entries = Object.entries(doc.aliases);
  if (entries.length === 0 || entries.length > 100) fail(file, 'aliases harus berisi 1–100 entri.');
  const normalized = [];
  for (const [phrase, value] of entries) {
    if (typeof phrase !== 'string' || phrase !== phrase.trim() || phrase.length < 2 || phrase.length > 50
      || !/^[\p{L}]+(?:\s+[\p{L}]+)*$/u.test(phrase) || phrase !== phrase.toLocaleLowerCase('id-ID')) {
      fail(file, `alias angka lisan tidak valid: ${phrase}.`);
    }
    if (!Number.isSafeInteger(value) || value <= 0 || value > 1_000_000_000_000) {
      fail(file, `nilai alias ${phrase} harus berupa integer positif yang aman dan maksimal 1 triliun.`);
    }
    normalized.push(phrase);
  }
  assertUnique(normalized, file, 'alias angka lisan');
  return doc;
}

function validateSynonyms(doc, file = FILES.synonymsId, expectedLanguage = 'id') {
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'language', 'groups']);
  assertVersion(file, doc.version);
  if (doc.language !== expectedLanguage) fail(file, `language harus "${expectedLanguage}".`);
  assertRecord(file, doc.groups, 'groups');
  const aliases = [];
  for (const [intent, phrases] of Object.entries(doc.groups)) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(intent)) fail(file, `nama group tidak valid: ${intent}.`);
    if (!Array.isArray(phrases) || phrases.length < 20 || phrases.length > 30) fail(file, `${intent} harus memiliki 20–30 sinonim.`);
    for (const phrase of phrases) {
      assertPhrase(file, phrase, `sinonim ${intent}`);
      aliases.push(phrase);
    }
  }
  assertUnique(aliases, file, 'sinonim');
  return doc;
}
function validateIntentPatterns(doc) {
  const file = FILES.intentPatterns;
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'intents']);
  assertVersion(file, doc.version);
  assertRecord(file, doc.intents, 'intents');
  const intentEntries = Object.entries(doc.intents);
  if (intentEntries.length === 0 || intentEntries.length > 100) fail(file, 'intents harus berisi 1–100 entri.');
  const phrasesByLanguage = { id: [], en: [] };
  for (const [key, item] of Object.entries(doc.intents)) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key)) fail(file, `nama intent tidak valid: ${key}.`);
    assertRecord(file, item, `intents.${key}`);
    assertKeys(file, item, ['domain', 'topic', 'intent', 'tool', 'label', 'description', 'phrases']);
    if (!ALLOWED_DOMAINS.has(item.domain)) fail(file, `domain intent ${key} tidak didukung.`);
    if (item.topic !== key) fail(file, `topic ${key} harus sama dengan nama intent kanonis.`);
    if (typeof item.intent !== 'string' || !/^[a-z][a-zA-Z]*$/.test(item.intent)) fail(file, `intent ${key} tidak valid.`);
    if (typeof item.tool !== 'string' || item.tool !== `${item.domain}.${item.topic}`) fail(file, `tool ${key} harus mengikuti pola domain.topic yang kanonis.`);
    if (typeof item.label !== 'string' || !item.label.trim() || item.label.length > 80) fail(file, `label ${key} harus berupa teks 1–80 karakter.`);
    if (typeof item.description !== 'string' || !item.description.trim() || item.description.length > 180) fail(file, `description ${key} harus berupa teks 1–180 karakter.`);
    assertRecord(file, item.phrases, `phrases ${key}`);
    assertKeys(file, item.phrases, ['id', 'en'], ['id', 'en']);
    for (const language of LANGUAGE_CODES) {
      const phrases = item.phrases[language];
      if (!Array.isArray(phrases) || phrases.length < 20 || phrases.length > 30) fail(file, `${key}.phrases.${language} harus memiliki 20–30 frasa.`);
      for (const phrase of phrases) {
        assertPhrase(file, phrase, `frasa ${key}/${language}`);
        phrasesByLanguage[language].push(phrase);
      }
    }
  }
  for (const language of LANGUAGE_CODES) assertUnique(phrasesByLanguage[language], file, `frasa ${language}`);
  return doc;
}

function validateModuleIntents(doc) {
  const file = FILES.moduleIntents;
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'intents']);
  assertVersion(file, doc.version);
  assertRecord(file, doc.intents, 'intents');
  const entries = Object.entries(doc.intents);
  if (entries.length < 10 || entries.length > 100) fail(file, 'intents harus berisi 10–100 kategori.');
  const phrasesByLanguage = { id: [], en: [] };
  for (const [key, item] of entries) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key)) fail(file, `nama intent tidak valid: ${key}.`);
    assertRecord(file, item, `intents.${key}`);
    assertKeys(file, item, ['domain', 'module', 'label', 'phrases']);
    if (!MODULE_INTENT_DOMAINS.has(item.domain)) fail(file, `domain intent ${key} tidak didukung.`);
    if (typeof item.module !== 'string' || !/^[a-z][a-z0-9_]{1,40}$/.test(item.module)) fail(file, `module ${key} tidak valid.`);
    if (!fs.existsSync(path.join(__dirname, '..', 'modules', `${item.module}.js`))) fail(file, `modul target ${item.module}.js tidak tersedia.`);
    if (typeof item.label !== 'string' || !item.label.trim() || item.label.length > 80) fail(file, `label ${key} harus berupa teks 1–80 karakter.`);
    assertRecord(file, item.phrases, `phrases ${key}`);
    assertKeys(file, item.phrases, ['id', 'en']);
    for (const language of LANGUAGE_CODES) {
      const phrases = item.phrases[language];
      if (!Array.isArray(phrases) || phrases.length < 20 || phrases.length > 30) fail(file, `${key}.phrases.${language} harus memiliki 20–30 frasa.`);
      for (const phrase of phrases) {
        assertPhrase(file, phrase, `frasa ${key}/${language}`);
        phrasesByLanguage[language].push(phrase);
      }
    }
  }
  for (const language of LANGUAGE_CODES) assertUnique(phrasesByLanguage[language], file, `frasa ${language}`);
  return doc;
}

function validateDomainSchemas(doc) {
  const file = FILES.domainSchemas;
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'domains']);
  assertVersion(file, doc.version);
  assertRecord(file, doc.domains, 'domains');
  for (const [domain, topics] of Object.entries(doc.domains)) {
    if (!ALLOWED_DOMAINS.has(domain)) fail(file, `domain tidak didukung: ${domain}.`);
    assertRecord(file, topics, `domains.${domain}`);
    for (const [topic, schema] of Object.entries(topics)) {
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(topic)) fail(file, `nama topic tidak valid: ${topic}.`);
      assertRecord(file, schema, `${domain}.${topic}`);
      assertKeys(file, schema, ['requiredSlots', 'optionalSlots', 'slotDimensions', 'clarifications']);
      for (const name of ['requiredSlots', 'optionalSlots']) {
        if (!Array.isArray(schema[name]) || schema[name].length > 32) fail(file, `${domain}.${topic}.${name} harus berupa array maksimal 32 slot.`);
        for (const slot of schema[name]) if (typeof slot !== 'string' || !/^[A-Za-z][A-Za-z0-9]*$/.test(slot)) fail(file, `nama slot ${slot} tidak valid.`);
        assertUnique(schema[name], file, `slot ${name} pada ${domain}.${topic}`);
      }
      const allSlots = [...schema.requiredSlots, ...schema.optionalSlots];
      assertUnique(allSlots, file, `slot keseluruhan pada ${domain}.${topic}`);
      assertRecord(file, schema.slotDimensions, `${domain}.${topic}.slotDimensions`);
      for (const [slot, dimension] of Object.entries(schema.slotDimensions)) {
        if (!allSlots.includes(slot)) fail(file, `dimensi merujuk slot tak terdaftar: ${slot}.`);
        if (!ALLOWED_DIMENSIONS.has(dimension)) fail(file, `dimensi tidak dikenal untuk ${slot}: ${dimension}.`);
      }
      for (const slot of allSlots) {
        if (!Object.prototype.hasOwnProperty.call(schema.slotDimensions, slot)) fail(file, `dimensi slot ${slot} belum ditentukan.`);
      }
      assertRecord(file, schema.clarifications, `${domain}.${topic}.clarifications`);
      for (const [slot, message] of Object.entries(schema.clarifications)) {
        if (!allSlots.includes(slot)) fail(file, `klarifikasi merujuk slot tak terdaftar: ${slot}.`);
        if (typeof message !== 'string' || !message.trim() || message.length > 240) fail(file, `klarifikasi ${slot} harus berupa teks 1–240 karakter.`);
      }
      for (const slot of schema.requiredSlots) {
        if (!Object.prototype.hasOwnProperty.call(schema.clarifications, slot)) fail(file, `klarifikasi wajib belum tersedia untuk slot ${slot}.`);
      }
    }
  }
  return doc;
}
function validateModuleDomainSchema(doc, file, expectedDomain) {
  assertRecord(file, doc, 'root');
  assertKeys(file, doc, ['version', 'domain', 'intentKey', 'module', 'operations']);
  assertVersion(file, doc.version);
  if (doc.domain !== expectedDomain || !ALLOWED_DOMAINS.has(doc.domain)) fail(file, `domain harus "${expectedDomain}" yang didukung.`);
  if (typeof doc.intentKey !== 'string' || !/^[A-Za-z][A-Za-z0-9]*$/.test(doc.intentKey)) fail(file, 'intentKey tidak valid.');
  if (typeof doc.module !== 'string' || !/^[a-z][a-z0-9_]{1,40}$/.test(doc.module)) fail(file, 'module tidak valid.');
  assertRecord(file, doc.operations, 'operations');
  const operationEntries = Object.entries(doc.operations);
  if (operationEntries.length === 0 || operationEntries.length > 50) fail(file, 'operations harus berisi 1–50 operasi.');
  for (const [operation, schema] of operationEntries) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(operation)) fail(file, `nama operasi tidak valid: ${operation}.`);
    assertRecord(file, schema, `operations.${operation}`);
    assertKeys(file, schema, ['requiredSlots', 'optionalSlots', 'slotDimensions', 'clarifications']);
    for (const field of ['requiredSlots', 'optionalSlots']) {
      if (!Array.isArray(schema[field]) || schema[field].length > 32) fail(file, `${operation}.${field} harus berupa array maksimal 32 slot.`);
      for (const slot of schema[field]) if (typeof slot !== 'string' || !/^[A-Za-z][A-Za-z0-9]*$/.test(slot)) fail(file, `slot ${slot} tidak valid pada ${operation}.`);
      assertUnique(schema[field], file, `${operation}.${field}`);
    }
    const allSlots = [...schema.requiredSlots, ...schema.optionalSlots];
    assertUnique(allSlots, file, `${operation}.slots`);
    if (allSlots.length === 0) fail(file, `operasi ${operation} harus mendefinisikan setidaknya satu slot.`);
    assertRecord(file, schema.slotDimensions, `${operation}.slotDimensions`);
    for (const [slot, dimension] of Object.entries(schema.slotDimensions)) {
      if (!allSlots.includes(slot)) fail(file, `${operation}: dimensi merujuk slot tak terdaftar ${slot}.`);
      if (!ALLOWED_DIMENSIONS.has(dimension)) fail(file, `${operation}: dimensi tidak dikenal untuk ${slot}: ${dimension}.`);
    }
    for (const slot of allSlots) if (!Object.hasOwn(schema.slotDimensions, slot)) fail(file, `${operation}: dimensi slot ${slot} belum ditentukan.`);
    assertRecord(file, schema.clarifications, `${operation}.clarifications`);
    for (const [slot, message] of Object.entries(schema.clarifications)) {
      if (!schema.requiredSlots.includes(slot)) fail(file, `${operation}: klarifikasi hanya boleh merujuk slot wajib (${slot}).`);
      if (typeof message !== 'string' || !message.trim() || message.length > 240) fail(file, `${operation}: klarifikasi ${slot} harus berupa teks 1–240 karakter.`);
    }
    for (const slot of schema.requiredSlots) if (!Object.hasOwn(schema.clarifications, slot)) fail(file, `${operation}: klarifikasi wajib belum tersedia untuk ${slot}.`);
  }
  return doc;
}

const VALIDATORS = Object.freeze({
  [FILES.typingVariantsId]: (doc) => validateTypingVariants(doc, 'id', FILES.typingVariantsId),
  [FILES.typingVariantsEn]: (doc) => validateTypingVariants(doc, 'en', FILES.typingVariantsEn),
  [FILES.spokenNumbersId]: validateSpokenNumbers,
  [FILES.synonymsId]: (doc) => validateSynonyms(doc, FILES.synonymsId, 'id'),
  [FILES.synonymsEn]: (doc) => validateSynonyms(doc, FILES.synonymsEn, 'en'),
  [FILES.intentPatterns]: validateIntentPatterns,
  [FILES.domainSchemas]: validateDomainSchemas,
  [FILES.moduleIntents]: validateModuleIntents,
  [FILES.financeSchema]: (doc) => validateModuleDomainSchema(doc, FILES.financeSchema, 'finance'),
  [FILES.arithmeticSchema]: (doc) => validateModuleDomainSchema(doc, FILES.arithmeticSchema, 'arithmetic'),
  [FILES.geometrySchema]: (doc) => validateModuleDomainSchema(doc, FILES.geometrySchema, 'geometry'),
  [FILES.statisticsSchema]: (doc) => validateModuleDomainSchema(doc, FILES.statisticsSchema, 'statistics'),
  [FILES.dateSchema]: (doc) => validateModuleDomainSchema(doc, FILES.dateSchema, 'date'),
  [FILES.conversionSchema]: (doc) => validateModuleDomainSchema(doc, FILES.conversionSchema, 'conversion'),
});
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
function readValidated(file) {
  const filepath = path.join(DATA_DIR, file);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filepath, 'utf8'));
  } catch (error) {
    throw new Error(`Gagal membaca data NLP ${file}: ${error.message}`);
  }
  const validate = VALIDATORS[file];
  if (!validate) throw new TypeError(`Loader data NLP tidak mengenal file ${file}.`);
  return deepFreeze(validate(parsed));
}
const loadedData = Object.fromEntries(Object.entries(FILES).map(([key, file]) => [key, readValidated(file)]));
function validateCrossReferences(data) {
  const intents = data.intentPatterns.intents;
  for (const language of LANGUAGE_CODES) {
    const synonyms = data[`synonyms${language === 'id' ? 'Id' : 'En'}`].groups;
    const file = language === 'id' ? FILES.synonymsId : FILES.synonymsEn;
    const ownerByPhrase = new Map();
    for (const [topic, definition] of Object.entries(intents)) {
      for (const phrase of definition.phrases[language]) ownerByPhrase.set(phrase.toLocaleLowerCase(language === 'id' ? 'id-ID' : 'en-US'), topic);
    }
    for (const [topic, phrases] of Object.entries(synonyms)) {
      if (!Object.prototype.hasOwnProperty.call(intents, topic)) fail(file, `group ${topic} tidak memiliki intent_patterns terkait.`);
      for (const phrase of phrases) {
        const key = phrase.toLocaleLowerCase(language === 'id' ? 'id-ID' : 'en-US');
        const owner = ownerByPhrase.get(key);
        if (owner && owner !== topic) fail(file, `frasa "${phrase}" bertabrakan antara intent ${owner} dan ${topic}.`);
        ownerByPhrase.set(key, topic);
      }
    }
  }
  for (const [domain, topics] of Object.entries(data.domainSchemas.domains)) {
    for (const topic of Object.keys(topics)) {
      const definition = intents[topic];
      if (!definition || definition.domain !== domain || definition.topic !== topic) {
        fail(FILES.domainSchemas, `schema ${domain}.${topic} tidak memiliki intent_patterns yang cocok.`);
      }
    }
  }
  for (const [topic, definition] of Object.entries(intents)) {
    if (!data.domainSchemas.domains[definition.domain]?.[topic]) {
      fail(FILES.domainSchemas, `intent ${topic} belum memiliki schema domain.`);
    }
  }
  const expectedModuleSchemas = [
    data.financeSchema, data.arithmeticSchema, data.geometrySchema,
    data.statisticsSchema, data.dateSchema, data.conversionSchema,
  ];
  const coveredModules = new Set();
  for (const schema of expectedModuleSchemas) {
    const definition = data.moduleIntents.intents[schema.intentKey];
    if (!definition) fail('domains', `schema ${schema.domain} merujuk intent modul yang tidak tersedia: ${schema.intentKey}.`);
    if (definition.module !== schema.module) fail('domains', `schema ${schema.domain} mengarah ke modul ${schema.module}, tetapi intent menunjuk ${definition.module}.`);
    if (coveredModules.has(schema.intentKey)) fail('domains', `intent modul ${schema.intentKey} memiliki lebih dari satu schema domain.`);
    coveredModules.add(schema.intentKey);
  }
}
validateCrossReferences(loadedData);
const DATA = Object.freeze(loadedData);

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
const VARIANT_PATTERNS = Object.freeze({
  id: new RegExp(`(^|[^\\p{L}\\p{N}_])(${Object.keys(DATA.typingVariantsId.variants).sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')})(?=$|[^\\p{L}\\p{N}_])`, 'giu'),
  en: new RegExp(`(^|[^\\p{L}\\p{N}_])(${Object.keys(DATA.typingVariantsEn.variants).sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')})(?=$|[^\\p{L}\\p{N}_])`, 'giu'),
});
function normalizeTypingVariantsDetails(input, language = 'id') {
  const source = String(input ?? '');
  if (language !== 'id' && language !== 'en') return Object.freeze({ text: source, corrections: Object.freeze([]) });
  const variants = DATA[language === 'id' ? 'typingVariantsId' : 'typingVariantsEn'].variants;
  const corrections = [];
  const text = source.replace(VARIANT_PATTERNS[language], (_match, prefix, token) => {
    const canonical = variants[token.toLowerCase()];
    if (canonical && token.toLowerCase() !== canonical) corrections.push(Object.freeze({ from: token, to: canonical }));
    return prefix + (canonical || token);
  });
  return Object.freeze({ text, corrections: Object.freeze(corrections) });
}
function normalizeTypingVariants(input, language = 'id') {
  return normalizeTypingVariantsDetails(input, language).text;
}
function validateFile(file, document) {
  const validator = VALIDATORS[file];
  if (!validator) throw new TypeError(`Loader data NLP tidak mengenal file ${file}.`);
  return validator(document);
}
function getSpokenNumberAliases() { return DATA.spokenNumbersId.aliases; }
function getTypingVariants(language = 'id') {
  if (language === 'id') return DATA.typingVariantsId.variants;
  if (language === 'en') return DATA.typingVariantsEn.variants;
  return Object.freeze({});
}
function getSynonyms(language = 'id') {
  if (language === 'id') return DATA.synonymsId.groups;
  if (language === 'en') return DATA.synonymsEn.groups;
  return Object.freeze({});
}
function getIntentPatterns() { return DATA.intentPatterns.intents; }
function getModuleIntents() { return DATA.moduleIntents.intents; }
function getDomainSchemas() { return DATA.domainSchemas.domains; }
function getDomainSchema(domain, topic) { return DATA.domainSchemas.domains[domain]?.[topic] || null; }
const MODULE_DOMAIN_SCHEMAS = deepFreeze({
  finance: DATA.financeSchema, arithmetic: DATA.arithmeticSchema, geometry: DATA.geometrySchema,
  statistics: DATA.statisticsSchema, date: DATA.dateSchema, conversion: DATA.conversionSchema,
});
const MODULE_SCHEMA_BY_INTENT = deepFreeze(Object.fromEntries(Object.values(MODULE_DOMAIN_SCHEMAS).map((schema) => [schema.intentKey, schema])));
function getModuleDomainSchemas() { return MODULE_DOMAIN_SCHEMAS; }
function getModuleDomainSchema(domain) { return MODULE_DOMAIN_SCHEMAS[domain] || null; }
function getModuleSchemaForIntent(intentKey) { return MODULE_SCHEMA_BY_INTENT[intentKey] || null; }
function getOperationSchema(domain, operation) { return MODULE_DOMAIN_SCHEMAS[domain]?.operations?.[operation] || null; }
function versions() {
  return Object.freeze({
    typingVariantsId: DATA.typingVariantsId.version,
    typingVariantsEn: DATA.typingVariantsEn.version,
    spokenNumbersId: DATA.spokenNumbersId.version,
    synonymsId: DATA.synonymsId.version,
    synonymsEn: DATA.synonymsEn.version,
    intentPatterns: DATA.intentPatterns.version,
    domainSchemas: DATA.domainSchemas.version,
    moduleIntents: DATA.moduleIntents.version,
    financeSchema: DATA.financeSchema.version,
    arithmeticSchema: DATA.arithmeticSchema.version,
    geometrySchema: DATA.geometrySchema.version,
    statisticsSchema: DATA.statisticsSchema.version,
    dateSchema: DATA.dateSchema.version,
    conversionSchema: DATA.conversionSchema.version,
  });
}

module.exports = Object.freeze({
  normalizeTypingVariants,
  getSpokenNumberAliases,
  normalizeTypingVariantsDetails,
  normalizeSpokenNumbers(input) {
    const source = String(input ?? '');
    const aliases = DATA.spokenNumbersId.aliases;
    const phrases = Object.keys(aliases).sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])(${phrases.map((phrase) => phrase.split(/\s+/).map(escapeRegExp).join('\\s+')).join('|')})(?=$|[^\\p{L}\\p{N}_])`, 'giu');
    return source.replace(pattern, (_match, prefix, phrase) => `${prefix}${aliases[phrase.toLocaleLowerCase('id-ID')]}`);
  },
  getTypingVariants,
  getSynonyms,
  getIntentPatterns,
  getModuleIntents,
  getDomainSchemas,
  getDomainSchema,
  getModuleDomainSchemas,
  getModuleDomainSchema,
  getModuleSchemaForIntent,
  getOperationSchema,
  versions,
  validateFile,
  FILES,
});
