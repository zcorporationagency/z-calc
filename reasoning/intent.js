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
    phrases: Object.freeze([...phrases]),
    re: buildPhrasePattern(phrases),
  });
}));

// Broader intent families remain explicit JS rules for now. Topic-level patterns
// that are shared by NLP and the local solver are data-driven above.
const rules = [
  ['matrix', /\[\s*\[|\b(?:matriks|determinan|inverse|transpose|rank|eigen)\b/i],
  ['calculus', /\b(?:turunan|derivatif|integral|limit|lim|d\/[a-z]|diferensial|ode|persamaan\s+diferensial)\b|\by\s*''\s*.*=/i],
  ['statistics', /\b(?:mean|median|modus|varians|statistik|regresi|korelasi|standar deviasi|persentil)\b/i],
  ['probability', /\b(?:peluang|probabilitas|permutasi|kombinasi|binomial|normal|harapan)\b/i],
  ['graphing', /\b(?:plot|grafik|gambar fungsi|graph)\b/i],
  ['symbolic', /\b(?:sederhanakan|simplifikasi|ekspansi|faktorkan|faktorisasi|substitusi)\b/i],
  ['geometry', /\b(?:luas|keliling|volume|luas permukaan)\b/i],
  ['conversion', /\b(?:ke|konversi|ubah)\b/i],
  ['physics', /\b(?:fisika|physics|gaya|massa|percepatan|kecepatan|momentum|energi|kalor|gelombang|gravitasi)\b/i],
  ['electronics', /\b(?:elektronika|electronics?|circuit|rangkaian|resistor|kapasitor|tegangan|arus listrik|impedansi)\b/i],
];

function matchTopics(input) {
  const text = String(input || '');
  const matches = [];
  for (const item of topics) {
    const match = item.re.exec(text);
    if (match) matches.push(Object.freeze({
      intent: item.intent, domain: item.domain, topic: item.topic,
      phrase: match[1],
    }));
  }
  return matches;
}
function matchTopic(input, topic) {
  return matchTopics(input).find((candidate) => candidate.topic === topic)?.phrase || null;
}
function detect(input) {
  const text = String(input || '').trim();
  if (!text) return { intent: 'empty', domain: null, topic: null, confidence: 1, signals: [] };

  const matchedTopics = matchTopics(text);
  if (matchedTopics.length > 1) return {
    intent: 'ambiguous', domain: null, topic: null, confidence: 0.5,
    signals: matchedTopics.map((item) => item.phrase),
    candidates: matchedTopics.map(({ topic, domain, intent: name }) => ({ topic, domain, intent: name })),
  };
  if (matchedTopics.length === 1) {
    const item = matchedTopics[0];
    return {
      intent: item.intent, domain: item.domain, topic: item.topic,
      confidence: 0.99, signals: [item.phrase],
    };
  }

  for (const [name, re] of rules) if (re.test(text)) return {
    intent: name, domain: ['physics', 'electronics'].includes(name) ? name : null,
    topic: null, confidence: 0.9, signals: [String(re)],
  };
  if (/^[a-z_]\w*\s*(?::=|=)\s*.+$/i.test(text)) return { intent: 'assignment', domain: null, topic: null, confidence: 1, signals: ['assignment operator'] };
  if (/[=<>]/.test(text)) return { intent: 'equation', domain: null, topic: null, confidence: 0.8, signals: ['comparison/equality operator'] };
  return { intent: 'arithmetic', domain: null, topic: null, confidence: 0.7, signals: ['numeric expression'] };
}

module.exports = { detect, rules, topics, matchTopic, matchTopics };
