'use strict';

/**
 * Semantic adapter registry for the local NLP tools.
 * Data files describe a reviewed route and slot schema; handlers remain JavaScript.
 */
const data = require('../language/data');
const intent = require('./intent');

const handlers = new Map();
const definitions = data.getIntentPatterns();

function register(topic, handler) {
  if (typeof topic !== 'string' || !Object.prototype.hasOwnProperty.call(definitions, topic)) {
    throw new TypeError(`Intent tool tidak dikenal: ${topic}`);
  }
  if (typeof handler !== 'function') throw new TypeError(`Handler tool ${topic} harus berupa fungsi JavaScript.`);
  if (handlers.has(topic)) throw new TypeError(`Handler tool ${topic} sudah terdaftar.`);
  const definition = definitions[topic];
  const schema = data.getDomainSchema(definition.domain, topic);
  if (!schema) throw new TypeError(`Schema domain untuk tool ${definition.tool} belum tersedia.`);
  handlers.set(topic, Object.freeze({
    topic,
    domain: definition.domain,
    intent: definition.intent,
    tool: definition.tool,
    label: definition.label,
    description: definition.description,
    requiredSlots: schema.requiredSlots,
    optionalSlots: schema.optionalSlots,
    slotDimensions: schema.slotDimensions,
    clarifications: schema.clarifications,
    handler,
  }));
  return topic;
}

function resolve(input) {
  const matches = intent.matchTopics(input, { fuzzy: true });
  const candidates = matches
    .map((match) => ({ tool: handlers.get(match.topic), phrase: match.phrase, matchType: match.matchType, corrections: match.corrections }))
    .filter((match) => match.tool)
    .map(({ tool, phrase, matchType, corrections }) => Object.freeze({
      topic: tool.topic,
      domain: tool.domain,
      intent: tool.intent,
      tool: tool.tool,
      label: tool.label,
      description: tool.description,
      matchedPhrase: phrase,
      matchType: matchType || 'exact',
      corrections: Object.freeze(corrections || []),
    }));
  if (candidates.length === 0) return Object.freeze({ status: 'unresolved', candidates: Object.freeze([]) });
  return Object.freeze({
    status: candidates.length === 1 ? 'resolved' : 'ambiguous',
    candidates: Object.freeze(candidates),
    ...(candidates.length === 1 ? { topic: candidates[0].topic, tool: candidates[0].tool } : {}),
  });
}

function execute(resolution, input, options = {}) {
  if (!resolution || resolution.status !== 'resolved') {
    throw new TypeError('Tool hanya boleh dijalankan setelah satu intent berhasil dipetakan.');
  }
  const registered = handlers.get(resolution.topic);
  if (!registered || registered.tool !== resolution.tool) {
    throw new TypeError('Resolusi tool tidak cocok dengan registry aktif.');
  }
  const result = registered.handler(String(input ?? ''), options.language === 'en' ? 'en' : 'id');
  const candidate = resolution.candidates?.[0];
  if (!candidate) return result;
  const matchType = candidate.matchType || 'exact';
  return {
    ...result,
    matchType,
    corrections: candidate.corrections || [],
    ...(matchType === 'fuzzy' ? (() => {
      const baseScore = Number.isFinite(result.confidenceScore) ? result.confidenceScore : 0;
      const confidenceScore = Math.min(baseScore, 84);
      return { confidenceScore, confidence: confidenceScore / 100, confidenceLevel: confidenceScore >= 85 ? 'high' : confidenceScore >= 60 ? 'medium' : 'low' };
    })() : {}),
  };
}

function assertComplete() {
  const missing = Object.keys(definitions).filter((topic) => !handlers.has(topic));
  if (missing.length) throw new TypeError(`Intent belum memiliki JavaScript tool handler: ${missing.join(', ')}.`);
  return true;
}

function list() {
  return Object.freeze([...handlers.values()].map((tool) => Object.freeze({
    topic: tool.topic,
    domain: tool.domain,
    intent: tool.intent,
    tool: tool.tool,
    label: tool.label,
    description: tool.description,
    requiredSlots: tool.requiredSlots,
    optionalSlots: tool.optionalSlots,
    slotDimensions: tool.slotDimensions,
  })));
}

module.exports = Object.freeze({ register, resolve, execute, list, assertComplete });
