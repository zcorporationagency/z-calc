'use strict';

const nlpData = require('../language/data');

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function phraseSource(phrase) {
  return phrase.split(/\s+/).map(escapeRegExp).join('\\s+');
}
function buildPhrasePattern(phrases) {
  const unique = [...new Set(phrases.map((phrase) => phrase.toLocaleLowerCase('id-ID')))];
  unique.sort((a, b) => b.length - a.length);
  const alternatives = unique.map(phraseSource).join('|');
  return new RegExp(`(?:^|[^\\p{L}\\p{N}_])(${alternatives})(?=$|[^\\p{L}\\p{N}_])`, 'iu');
}

const intentDefinitions = nlpData.getIntentPatterns();
const moduleDefinitions = nlpData.getModuleIntents();
const idSynonyms = nlpData.getSynonyms('id');
const enSynonyms = nlpData.getSynonyms('en');
const topics = Object.freeze(Object.entries(intentDefinitions).map(([key, definition]) => {
  const phrases = [
    ...definition.phrases.id,
    ...definition.phrases.en,
    ...(idSynonyms[key] || []),
    ...(enSynonyms[key] || []),
  ];
  return Object.freeze({
    topic: definition.topic,
    domain: definition.domain,
    intent: definition.intent,
    label: definition.label,
    description: definition.description,
    tool: definition.tool,
    phrases: Object.freeze([...phrases]),
    re: buildPhrasePattern(phrases),
  });
}));

const moduleTopics = Object.freeze(Object.entries(moduleDefinitions).map(([key, definition]) => Object.freeze({
  topic: key,
  intent: key,
  domain: definition.domain,
  module: definition.module,
  label: definition.label,
  schema: nlpData.getModuleSchemaForIntent(key),
  phrases: Object.freeze([...definition.phrases.id, ...definition.phrases.en]),
  phraseLanguages: Object.freeze({ id: definition.phrases.id, en: definition.phrases.en }),
  re: buildPhrasePattern([...definition.phrases.id, ...definition.phrases.en]),
})));

// Legacy keyword rules remain as a compatibility layer for expressions and
// domain wording that has not yet been promoted into the reviewed data catalog.
const rules = [
  ['matrix', /\[\s*\[|\b(?:matriks|matrices|matrix|determinan|determinant|inverse|transpose|rank|eigen)\b/i, 'mathematics'],
  ['calculus', /\b(?:turunan|derivatif|integral|limit|lim|d\/[a-z]|diferensial|ode|persamaan\s+diferensial|derivative|differentiate|integration)\b|\by\s*''\s*.*=/i, 'mathematics'],
  ['statistics', /\b(?:mean|median|modus|varians|statistik|regresi|korelasi|standar deviasi|persentil|quartile|percentile|standard deviation|variance|regression|correlation)\b/i, 'mathematics'],
  ['probability', /\b(?:peluang|probabilitas|permutasi|kombinasi|binomial|normal distribution|harapan|probability|permutation|combination|expected value)\b/i, 'mathematics'],
  ['graphing', /\b(?:plot|grafik|gambar fungsi|graph|plotting|function graph)\b/i, 'mathematics'],
  ['symbolic', /\b(?:sederhanakan|simplifikasi|ekspansi|faktorkan|faktorisasi|substitusi|simplify|expand|factor polynomial)\b/i, 'mathematics'],
  ['geometry', /\b(?:luas|keliling|volume|luas permukaan|area|perimeter|circumference|surface area)\b/i, 'mathematics'],
  ['conversion', /\b(?:konversi|ubah satuan|convert|conversion)\b/i, 'general'],
  ['trigonometry', /\b(?:trigonometri|trigonometry|sinus|kosinus|tangen|sine|cosine|tangent|trigonometric)\b/i, 'mathematics'],
  ['discreteMath', /\b(?:himpunan|logika proposisi|tabel kebenaran|graf berarah|set theory|truth table|directed graph|graph theory)\b/i, 'mathematics'],
  ['dateTime', /\b(?:tanggal|kalender|selisih hari|date difference|days between|calendar)\b/i, 'general'],
  ['tables', /\b(?:tabel|table of values|generate table|data table)\b/i, 'general'],
  ['physics', /\b(?:fisika|physics|gaya|massa|percepatan|kecepatan|momentum|energi|kalor|gelombang|gravitasi|force|acceleration|velocity|momentum|energy|heat|wave|gravity)\b/i, 'science'],
  ['electronics', /\b(?:elektronika|electronics?|circuit|rangkaian|resistor|kapasitor|tegangan|arus listrik|impedansi|resistance|capacitance|voltage|current|impedance)\b/i, 'engineering'],
  ['finance', /\b(?:keuangan|bunga majemuk|bunga tunggal|bunga sederhana|simple interest|cicilan|angsuran|diskon|pajak|compound interest|installment|loan payment|discount|effective annual rate)\b/i, 'applied'],
  ['numberTheory', /\b(?:fpb|kpk|bilangan prima|faktorisasi prima|greatest common divisor|least common multiple|prime number|prime factorization)\b/i, 'mathematics'],
  ['powersRoots', /\b(?:akar kuadrat|akar pangkat|perpangkatan|eksponen|square root|cube root|exponentiation|exponent)\b/i, 'mathematics'],
  ['logarithm', /\b(?:logaritma|logaritmik|logarithm|logarithmic|natural log)\b/i, 'mathematics'],
  ['algebra', /\b(?:aljabar|persamaan linear|persamaan kuadrat|sistem persamaan|algebra|linear equation|quadratic equation|system of equations)\b/i, 'mathematics'],
];

const RULE_SPECIFIC_CUES = {
  matrix: /\b(?:matriks|matrices|matrix|determinan|determinant|transpose|eigen)\b/i,
  calculus: /\b(?:turunan|derivatif|integral|limit|diferensial|ode|derivative|differentiate|integration)\b/i,
  statistics: /\b(?:mean|median|modus|varians|statistik|regresi|korelasi|persentil|quartile|percentile|standard deviation|variance|regression|correlation)\b/i,
  probability: /\b(?:peluang|probabilitas|permutasi|kombinasi|binomial|probability|permutation|combination|expected value)\b/i,
  graphing: /\b(?:plot|grafik|gambar fungsi|graph|plotting|function graph)\b/i,
  symbolic: /\b(?:sederhanakan|simplifikasi|ekspansi|faktorkan|faktorisasi|substitusi|simplify|expand|factor polynomial)\b/i,
  geometry: /\b(?:luas\s+(?:lingkaran|segitiga|persegi|persegi panjang|permukaan)|keliling\s+(?:lingkaran|persegi|segitiga)|area\s+of\s+(?:a\s+)?(?:circle|triangle|square)|surface area|perimeter\s+of)\b/i,
  conversion: /\b(?:konversi|ubah satuan|convert|conversion)\b/i,
  trigonometry: /\b(?:trigonometri|trigonometry|sinus|kosinus|tangen|sine|cosine|tangent|trigonometric)\b/i,
  discreteMath: /\b(?:himpunan|logika proposisi|tabel kebenaran|graf berarah|set theory|truth table|directed graph|graph theory)\b/i,
  dateTime: /\b(?:tanggal|kalender|selisih hari|date difference|days between|calendar)\b/i,
  tables: /\b(?:tabel|table of values|generate table|data table)\b/i,
  physics: /\b(?:fisika|physics|gaya|massa|percepatan|kecepatan|momentum|energi|kalor|gelombang|gravitasi|force|acceleration|velocity|momentum|energy|heat|wave|gravity)\b/i,
  electronics: /\b(?:elektronika|electronics?|circuit|rangkaian|resistor|kapasitor|impedansi|impedance|kirchhoff|kcl|kvl)\b/i,
  finance: /\b(?:keuangan|bunga majemuk|bunga tunggal|bunga sederhana|simple interest|cicilan|angsuran|diskon|pajak|compound interest|installment|loan payment|discount|effective annual rate)\b/i,
  numberTheory: /\b(?:fpb|kpk|bilangan prima|faktorisasi prima|greatest common divisor|least common multiple|prime number|prime factorization)\b/i,
  powersRoots: /\b(?:akar kuadrat|akar pangkat|perpangkatan|eksponen|square root|cube root|exponentiation|exponent)\b/i,
  logarithm: /\b(?:logaritma|logaritmik|logarithm|logarithmic|natural log)\b/i,
  algebra: /\b(?:aljabar|persamaan linear|persamaan kuadrat|sistem persamaan|algebra|linear equation|quadratic equation|system of equations)\b/i,
};

function normalizeForDetectionDetails(input, language) {
  const source = String(input ?? '').normalize('NFKC');
  const languages = language === 'id' || language === 'en' ? [language] : ['id', 'en'];
  let text = source;
  const corrections = [];
  for (const code of languages) {
    const normalized = nlpData.normalizeTypingVariantsDetails(text, code);
    text = normalized.text;
    corrections.push(...normalized.corrections);
  }
  const localeCode = language === 'en' ? 'en-US' : 'id-ID';
  return { text: text.toLocaleLowerCase(localeCode), corrections };
}
function normalizeForDetection(input, language) {
  return normalizeForDetectionDetails(input, language).text;
}
function mergeCorrections(...groups) {
  const unique = new Map();
  for (const group of groups) for (const correction of group || []) {
    if (correction && typeof correction.from === 'string' && typeof correction.to === 'string') {
      unique.set(`${correction.from.toLocaleLowerCase('id-ID')}\0${correction.to.toLocaleLowerCase('id-ID')}`, correction);
    }
  }
  return [...unique.values()];
}

function tokenize(text) {
  return [...String(text).matchAll(/[\p{L}]+/gu)].map((match) => ({ token: match[0], index: match.index }));
}
function editDistanceAtMostOne(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;
  let i = 0; let j = 0; let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    edits++;
    if (edits > 1) return 2;
    // One adjacent transposition is treated as a single common typing slip.
    if (i + 1 < a.length && j + 1 < b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) {
      i += 2; j += 2;
    } else if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1 ? edits : 2;
}
function fuzzyPhraseMatch(text, phrases) {
  const words = tokenize(text);
  let best = null;
  for (const phrase of phrases) {
    const parts = phrase.toLocaleLowerCase('id-ID').split(/\s+/);
    if (!parts.length || parts.length > words.length) continue;
    for (let start = 0; start <= words.length - parts.length; start++) {
      let correction = null;
      let valid = true;
      for (let offset = 0; offset < parts.length; offset++) {
        const actual = words[start + offset].token;
        const expected = parts[offset];
        if (actual === expected) continue;
        if (correction || actual.length < 6 || expected.length < 6 || editDistanceAtMostOne(actual, expected) !== 1) {
          valid = false; break;
        }
        correction = { from: actual, to: expected };
      }
      if (valid && correction) {
        const candidate = { phrase, correction };
        if (!best || phrase.length > best.phrase.length) best = candidate;
      }
    }
  }
  return best;
}
function languageForPhrase(phrase, definition) {
  const lower = phrase.toLocaleLowerCase('id-ID');
  if (definition.phraseLanguages.id.some((item) => item.toLocaleLowerCase('id-ID') === lower)) return 'id';
  if (definition.phraseLanguages.en.some((item) => item.toLocaleLowerCase('en-US') === lower)) return 'en';
  return null;
}
function candidateScore(phrase, matchType) {
  const specificity = Math.min(phrase.length, 48) / 48;
  const tokenCount = phrase.trim().split(/\s+/).length;
  return Math.round((matchType === 'exact' ? 86 : 76) + specificity * 7 + Math.min(tokenCount - 1, 3) * 1.5);
}
function collectModuleMatches(text, allowFuzzy = true) {
  const found = [];
  for (const item of moduleTopics) {
    const match = item.re.exec(text);
    if (match) {
      const phrase = match[1];
      found.push({
        intent: item.intent, domain: item.domain, topic: item.topic, module: item.module, schema: item.schema,
        label: item.label, phrase, matchType: 'exact', language: languageForPhrase(phrase, item),
        score: candidateScore(phrase, 'exact'), corrections: [],
      });
      continue;
    }
    if (allowFuzzy) {
      const fuzzy = fuzzyPhraseMatch(text, item.phrases);
      if (fuzzy) found.push({
        intent: item.intent, domain: item.domain, topic: item.topic, module: item.module, schema: item.schema,
        label: item.label, phrase: fuzzy.phrase, matchType: 'fuzzy', language: languageForPhrase(fuzzy.phrase, item),
        score: candidateScore(fuzzy.phrase, 'fuzzy'), corrections: [fuzzy.correction],
      });
    }
  }
  // A category can match multiple aliases in one sentence; retain only its
  // strongest evidence so repeated wording does not manufacture ambiguity.
  const byIntent = new Map();
  for (const candidate of found) {
    const previous = byIntent.get(candidate.intent);
    if (!previous || candidate.score > previous.score) byIntent.set(candidate.intent, candidate);
  }
  return [...byIntent.values()].sort((a, b) => b.score - a.score || a.intent.localeCompare(b.intent));
}
function makeCandidate(item) {
  return Object.freeze({
    intent: item.intent, domain: item.domain, topic: item.topic,
    ...(item.module ? { module: item.module } : {}),
    ...(item.label ? { label: item.label } : {}),
    ...(item.phrase ? { matchedPhrase: item.phrase } : {}),
    ...(item.matchType ? { matchType: item.matchType } : {}),
    ...(item.language ? { language: item.language } : {}),
    score: item.score,
    confidence: item.score / 100,
    ...(item.schema ? { schema: Object.freeze({
      domain: item.schema.domain, intentKey: item.schema.intentKey,
      module: item.schema.module, operations: Object.freeze(Object.keys(item.schema.operations)),
    }) } : {}),
    corrections: Object.freeze(item.corrections || []),
  });
}
function confidenceLevel(score) {
  if (score >= 88) return 'high';
  if (score >= 74) return 'medium';
  return 'low';
}
function resultFromCandidate(item, extra = {}) {
  return {
    intent: item.intent, domain: item.domain, topic: item.topic,
    confidence: item.score / 100,
    confidenceScore: item.score,
    confidenceLevel: confidenceLevel(item.score),
    confidenceType: 'heuristic-score-not-probability',
    matchType: item.matchType || 'exact',
    signals: item.phrase ? [item.phrase] : [],
    ...(item.schema ? { schema: { domain: item.schema.domain, intentKey: item.schema.intentKey, module: item.schema.module, operations: Object.keys(item.schema.operations) } } : {}),
    candidates: [makeCandidate(item)],
    ...(item.language ? { language: item.language } : {}),
    ...(item.corrections?.length ? { corrections: item.corrections } : {}),
    ...extra,
  };
}

function matchTopics(input, options = {}) {
  const text = String(input || '');
  const matches = [];
  const matched = new Set();
  for (const item of topics) {
    const match = item.re.exec(text);
    if (match) {
      matched.add(item.topic);
      matches.push(Object.freeze({
        intent: item.intent, domain: item.domain, topic: item.topic,
        phrase: match[1], matchType: 'exact', corrections: Object.freeze([]),
      }));
    }
  }
  if (options.fuzzy) {
    for (const item of topics) {
      if (matched.has(item.topic)) continue;
      const fuzzy = fuzzyPhraseMatch(text, item.phrases);
      if (fuzzy) matches.push(Object.freeze({
        intent: item.intent, domain: item.domain, topic: item.topic,
        phrase: fuzzy.phrase, matchType: 'fuzzy',
        corrections: Object.freeze([fuzzy.correction]),
      }));
    }
  }
  return matches;
}
function matchTopic(input, topic) {
  return matchTopics(input).find((candidate) => candidate.topic === topic)?.phrase || null;
}
function detectCore(input, options = {}, detectionDetails = null) {
  const raw = String(input || '').trim();
  if (!raw) return {
    intent: 'empty', domain: null, topic: null, confidence: 1, confidenceScore: 100,
    confidenceLevel: 'high', confidenceType: 'heuristic-score-not-probability', signals: [], candidates: [],
  };
  const text = detectionDetails ? detectionDetails.text : normalizeForDetection(raw, options.language);

  const matchedTopics = matchTopics(text, { fuzzy: options.fuzzy !== false });
  if (matchedTopics.length > 1) {
    const candidates = matchedTopics.map((item) => ({ ...item, score: item.matchType === 'fuzzy' ? 84 : 99, corrections: item.corrections || [] }));
    const contextIntent = typeof options.contextIntent === 'string' ? options.contextIntent : null;
    const contextual = contextIntent && candidates.find((item) => item.topic === contextIntent || item.intent === contextIntent);
    if (contextual) return {
      intent: contextual.intent, domain: contextual.domain, topic: contextual.topic,
      confidence: contextual.score / 100, confidenceScore: contextual.score,
      confidenceLevel: confidenceLevel(contextual.score), confidenceType: 'heuristic-score-not-probability',
      signals: [contextual.phrase], candidates: candidates.map(makeCandidate),
      contextApplied: true, needsClarification: false,
      ...(contextual.corrections.length ? { corrections: contextual.corrections } : {}),
    };
    return {
      intent: 'ambiguous', domain: null, topic: null, confidence: 0.5, confidenceScore: 50,
      confidenceLevel: 'low', confidenceType: 'heuristic-score-not-probability',
      signals: matchedTopics.map((item) => item.phrase),
      candidates: candidates.map(makeCandidate),
      needsClarification: true, reason: 'multiple-explicit-topics',
    };
  }
  if (matchedTopics.length === 1) {
    const item = matchedTopics[0];
    const score = item.matchType === 'fuzzy' ? 84 : 99;
    const candidate = makeCandidate({ ...item, score, corrections: item.corrections || [] });
    return {
      intent: item.intent, domain: item.domain, topic: item.topic,
      confidence: score / 100, confidenceScore: score, confidenceLevel: confidenceLevel(score),
      confidenceType: 'heuristic-score-not-probability', signals: [item.phrase], matchType: item.matchType || 'exact',
      candidates: [candidate],
      ...(item.corrections?.length ? { corrections: item.corrections } : {}),
    };
  }

  const moduleMatches = collectModuleMatches(text, options.fuzzy !== false);
  if (moduleMatches.length) {
    const contextIntent = typeof options.contextIntent === 'string' ? options.contextIntent : null;
    const contextual = contextIntent && moduleMatches.find((item) => item.intent === contextIntent);
    if (contextual && moduleMatches.length > 1) {
      return resultFromCandidate(contextual, {
        candidates: moduleMatches.map(makeCandidate), contextApplied: true,
        needsClarification: false, margin: contextual.score - moduleMatches.find((x) => x !== contextual).score,
      });
    }
    const top = moduleMatches[0];
    const second = moduleMatches[1];
    // Ambiguity is raised only when two independently reviewed catalogue
    // phrases match. Broad legacy keywords such as "area", "mean", or
    // "current" can be parameter/context words inside another problem.
    if (second && (top.score - second.score) <= 9) {
      return {
        intent: 'ambiguous', domain: null, topic: null, confidence: 0.5,
        confidenceScore: 50, confidenceLevel: 'low', confidenceType: 'heuristic-score-not-probability',
        signals: [top.phrase, second.phrase], candidates: moduleMatches.map(makeCandidate),
        needsClarification: true, reason: 'competing-module-intents',
        margin: top.score - second.score,
      };
    }
    return resultFromCandidate(top, {
      candidates: moduleMatches.map(makeCandidate),
      margin: second ? top.score - second.score : top.score,
      needsClarification: top.score < 74,
    });
  }

  const ruleMatches = rules.map(([name, re, domain], order) => {
    const match = text.match(re);
    if (!match) return null;
    const phrase = match[0];
    const explicit = RULE_SPECIFIC_CUES[name]?.test(text) || false;
    // A weak catch-all token such as "luas/area" must not outrank an explicit
    // domain marker such as "fisika/physics" in a word problem.
    const score = Math.min(96, 62 + Math.min(phrase.length, 28) / 7 + (explicit ? 22 : 0));
    return { name, re, domain, phrase, score, order };
  }).filter(Boolean).sort((a, b) => b.score - a.score || b.phrase.length - a.phrase.length || a.order - b.order);
  if (ruleMatches.length) {
    const winner = ruleMatches[0];
    const candidates = ruleMatches.map((item) => makeCandidate({
      intent: item.name, domain: item.domain, topic: null,
      phrase: item.phrase, score: Math.round(item.score),
      matchType: 'rule', corrections: [],
    }));
    const score = Math.round(winner.score);
    return {
      intent: winner.name, domain: winner.domain, topic: null, confidence: score / 100,
      confidenceScore: score, confidenceLevel: confidenceLevel(score),
      confidenceType: 'heuristic-score-not-probability', signals: [winner.phrase], candidates,
      margin: ruleMatches.length > 1 ? score - Math.round(ruleMatches[1].score) : score,
      ...(ruleMatches.length > 1 ? { competingSignals: ruleMatches.slice(1).map((candidate) => candidate.name) } : {}),
    };
  }
  if (/^[a-z_]\w*\s*(?::=|=)\s*.+$/i.test(raw)) return {
    intent: 'assignment', domain: null, topic: null, confidence: 1, confidenceScore: 100,
    confidenceLevel: 'high', confidenceType: 'heuristic-score-not-probability', signals: ['assignment operator'], candidates: [],
  };
  if (/[=<>]/.test(raw)) return {
    intent: 'equation', domain: null, topic: null, confidence: 0.8, confidenceScore: 80,
    confidenceLevel: 'medium', confidenceType: 'heuristic-score-not-probability', signals: ['comparison/equality operator'], candidates: [],
  };
  const arithmeticCue = /\d|[+*\/%^()]|\b(?:tambah(?:kan)?|kurang(?:i)?|kali(?:kan)?|bagi|pangkat|akar|jumlahkan|hitung|calculate|compute|plus|minus|times|divided? by|square root|evaluate)\b/i.test(raw);
  if (arithmeticCue) return {
    intent: 'arithmetic', domain: null, topic: null, confidence: 0.7, confidenceScore: 70,
    confidenceLevel: 'low', confidenceType: 'heuristic-score-not-probability',
    signals: ['numeric expression or arithmetic action cue'], candidates: [],
  };
  return {
    intent: 'unknown', domain: null, topic: null, confidence: 0.2, confidenceScore: 20,
    confidenceLevel: 'low', confidenceType: 'heuristic-score-not-probability',
    signals: [], candidates: [], needsClarification: true, reason: 'no-supported-intent',
  };
}

function buildDebugTrace(input, language, details, result) {
  const candidates = (result.candidates || []).map((candidate) => ({
    intent: candidate.intent, topic: candidate.topic || null, domain: candidate.domain || null,
    score: candidate.score ?? null, matchType: candidate.matchType || null,
    matchedPhrase: candidate.matchedPhrase || null,
  }));
  const moduleSchema = result.topic ? nlpData.getModuleSchemaForIntent(result.topic) : null;
  const specialistSchema = result.domain && result.topic ? nlpData.getDomainSchema(result.domain, result.topic) : null;
  return Object.freeze({
    version: '1.0.0',
    stages: Object.freeze([
      Object.freeze({ stage: 'input', status: input ? 'received' : 'empty', characterCount: String(input ?? '').length }),
      Object.freeze({ stage: 'normalization', status: 'completed', language: language === 'en' ? 'en' : 'id', normalizedText: details.text, corrections: Object.freeze(details.corrections.map((item) => Object.freeze({ ...item }))) }),
      Object.freeze({ stage: 'catalogue_matching', status: candidates.length ? 'matched' : 'no_match', candidates: Object.freeze(candidates) }),
      Object.freeze({ stage: 'routing', status: result.intent === 'ambiguous' ? 'ambiguous' : result.intent === 'unknown' ? 'unresolved' : 'resolved', intent: result.intent, topic: result.topic || null, confidenceScore: result.confidenceScore ?? null, confidenceType: result.confidenceType || null, reason: result.reason || null }),
      Object.freeze({ stage: 'domain_schema', status: moduleSchema || specialistSchema ? 'loaded' : 'not_applicable', ...(moduleSchema ? { schemaType: 'module-domain', domain: moduleSchema.domain, module: moduleSchema.module, operations: Object.freeze(Object.keys(moduleSchema.operations)) } : specialistSchema ? { schemaType: 'semantic-tool', domain: result.domain, requiredSlots: specialistSchema.requiredSlots, optionalSlots: specialistSchema.optionalSlots } : {}) }),
    ]),
  });
}

function detect(input, options = {}) {
  const details = normalizeForDetectionDetails(input, options.language);
  let result = detectCore(input, options, details);
  const typingCorrections = details.corrections;
  if (typingCorrections.length) {
    const corrections = mergeCorrections(typingCorrections, result.corrections);
    const candidates = Array.isArray(result.candidates)
      ? result.candidates.map((candidate) => ({
        ...candidate,
        corrections: mergeCorrections(typingCorrections, candidate.corrections),
      }))
      : result.candidates;
    result = { ...result, corrections, ...(candidates ? { candidates } : {}) };
  }
  if (options.trace === true || options.debug === true) {
    result = { ...result, debugTrace: buildDebugTrace(input, options.language, details, result) };
  }
  return result;
}

function detectWithTrace(input, options = {}) {
  const result = detect(input, { ...options, trace: true });
  return Object.freeze({ result, trace: result.debugTrace });
}

module.exports = Object.freeze({
  detect, detectWithTrace, rules, topics, moduleTopics, matchTopic, matchTopics,
  normalizeForDetection, normalizeForDetectionDetails, editDistanceAtMostOne,
});
