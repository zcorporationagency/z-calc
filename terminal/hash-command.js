'use strict';

const Hash = require('../utils/hash');

function takeQuotedValue(source) {
  const value = String(source).trim();
  if (!value || !['"', "'"].includes(value[0])) return { value, rest: '' };
  const quote = value[0];
  let escaped = false;
  for (let i = 1; i < value.length; i++) {
    const ch = value[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch !== quote) continue;
    const literal = value.slice(0, i + 1);
    let parsed;
    if (quote === '"') {
      try { parsed = JSON.parse(literal); }
      catch { throw new TypeError('Teks/path berpetik ganda tidak valid.'); }
    } else {
      parsed = literal.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    }
    return { value: parsed, rest: value.slice(i + 1).trim() };
  }
  throw new TypeError('Tanda kutip pembuka tidak memiliki pasangan.');
}

function unquoteWhole(source) {
  const parsed = takeQuotedValue(source);
  if (parsed.rest) throw new TypeError('Teks berpetik harus diikuti akhir perintah.');
  return parsed.value;
}

function splitFileDigest(source) {
  const parsed = takeQuotedValue(source);
  if (parsed.rest || source.trimStart().startsWith('"') || source.trimStart().startsWith("'")) {
    const digest = parsed.rest;
    if (!parsed.value || !digest || /\s/.test(digest)) throw new TypeError('Gunakan: hash verify "path file" algoritma:digest');
    return { filePath: parsed.value, expected: digest };
  }
  const index = source.trimEnd().lastIndexOf(' ');
  if (index < 1) throw new TypeError('Gunakan: hash verify "path file" algoritma:digest');
  const filePath = source.slice(0, index).trim();
  const expected = source.slice(index + 1).trim();
  if (!filePath || !expected || /\s/.test(expected)) throw new TypeError('Gunakan: hash verify "path file" algoritma:digest');
  return { filePath, expected };
}

function takeAlgorithm(source) {
  const match = source.match(/\s+--alg(?:=|\s+)([a-z0-9_-]+)\s*$/i);
  if (!match) return { source: source.trim(), algorithm: undefined };
  return {
    source: source.slice(0, match.index).trimEnd(),
    algorithm: Hash.normalizeAlgorithm(match[1]),
  };
}

async function executeHashCommand(rawArguments) {
  const args = String(rawArguments || '').trim();
  if (!args || /^(?:help|--help|-h)$/i.test(args)) return { kind: 'help' };
  if (/^algorithms$/i.test(args)) return { kind: 'algorithms', algorithms: Hash.ALGORITHMS };

  const actionMatch = args.match(/^(text|file|verify)\b(?:\s+([\s\S]*))?$/i);
  if (!actionMatch) throw new TypeError('Subperintah hash tidak dikenal. Gunakan text, file, verify, atau algorithms.');
  const action = actionMatch[1].toLowerCase();
  const option = takeAlgorithm(actionMatch[2] || '');

  if (action === 'text') {
    if (!option.source) throw new TypeError('Teks belum diberikan. Gunakan: hash text "teks yang dihitung"');
    const text = unquoteWhole(option.source);
    const result = Hash.hashText(text, { algorithm: option.algorithm });
    return { kind: 'text', ...result };
  }
  if (action === 'file') {
    const filePath = unquoteWhole(option.source);
    if (!filePath) throw new TypeError('Path file belum diberikan.');
    const result = await Hash.hashFile(filePath, { algorithm: option.algorithm });
    return { kind: 'file', filePath, ...result };
  }

  const { filePath, expected } = splitFileDigest(option.source);
  const valid = await Hash.verifyFile(filePath, expected, { algorithm: option.algorithm });
  return { kind: 'verify', filePath, valid, expected };
}

module.exports = { executeHashCommand };
