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
  typingVariantsEn: 'typing_variants.en.json',
  synonymsId: 'synonyms.id.json',
  synonymsEn: 'synonyms.en.json',
  intentPatterns: 'intent_patterns.json',
  domainSchemas: 'domain_schemas.json',
  moduleIntents: 'module_intents.json',
});
const ALLOWED_DOMAINS = new Set(['physics', 'electronics']);
const ALLOWED_DIMENSIONS = new Set([
  'acceleration', 'angle', 'current', 'energy', 'force', 'length', 'mass',
  'power', 'resistance', 'speed', 'time', 'voltage',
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
  if (entries.length === 0 || entries.length > 300) fail(file, 'variants harus berisi 1–300 entri.');
  for (const [from, to] of entries) {
    if (!/^[\p{L}][\p{L}\d-]*$/u.test(from) || from !== from.toLowerCase()) fail(file, `token sumber tidak valid: ${from}.`);
    if (typeof to !== 'string' || !/^[\p{L}][\p{L}\d-]*$/u.test(to) || to !== to.toLowerCase()) fail(file, `token kanonis tidak valid untuk ${from}.`);
    if (from === to) fail(file, `varian ${from} tidak boleh memetakan dirinya sendiri.`);
    if (Object.prototype.hasOwnProperty.call(doc.variants, to)) fail(file, `rantai normalisasi tidak diizinkan: ${from} -> ${to}.`);
  }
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
    if (!Array.isArray(phrases) || phrases.length === 0 || phrases.length > 50) fail(file, `${intent} harus memiliki 1–50 sinonim.`);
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
      if (!Array.isArray(phrases) || phrases.length === 0 || phrases.length > 30) fail(file, `${key}.phrases.${language} harus memiliki 1–30 frasa.`);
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
      if (!Array.isArray(phrases) || phrases.length < 2 || phrases.length > 30) fail(file, `${key}.phrases.${language} harus memiliki 2–30 frasa.`);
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
const VALIDATORS = Object.freeze({
  [FILES.typingVariantsId]: (doc) => validateTypingVariants(doc, 'id', FILES.typingVariantsId),
  [FILES.typingVariantsEn]: (doc) => validateTypingVariants(doc, 'en', FILES.typingVariantsEn),
  [FILES.synonymsId]: (doc) => validateSynonyms(doc, FILES.synonymsId, 'id'),
  [FILES.synonymsEn]: (doc) => validateSynonyms(doc, FILES.synonymsEn, 'en'),
  [FILES.intentPatterns]: validateIntentPatterns,
  [FILES.domainSchemas]: validateDomainSchemas,
  [FILES.moduleIntents]: validateModuleIntents,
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
function normalizeTypingVariants(input, language = 'id') {
  const text = String(input ?? '');
  if (language !== 'id' && language !== 'en') return text;
  const variants = DATA[language === 'id' ? 'typingVariantsId' : 'typingVariantsEn'].variants;
  return text.replace(VARIANT_PATTERNS[language], (_match, prefix, token) => prefix + variants[token.toLowerCase()]);
}
function validateFile(file, document) {
  const validator = VALIDATORS[file];
  if (!validator) throw new TypeError(`Loader data NLP tidak mengenal file ${file}.`);
  return validator(document);
}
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
function versions() {
  return Object.freeze({
    typingVariantsId: DATA.typingVariantsId.version,
    typingVariantsEn: DATA.typingVariantsEn.version,
    synonymsId: DATA.synonymsId.version,
    synonymsEn: DATA.synonymsEn.version,
    intentPatterns: DATA.intentPatterns.version,
    domainSchemas: DATA.domainSchemas.version,
    moduleIntents: DATA.moduleIntents.version,
  });
}

module.exports = Object.freeze({
  normalizeTypingVariants,
  getTypingVariants,
  getSynonyms,
  getIntentPatterns,
  getModuleIntents,
  getDomainSchemas,
  getDomainSchema,
  versions,
  validateFile,
  FILES,
});
