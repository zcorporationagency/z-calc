'use strict';
/**
 * Router = "otak" AI. Membaca keywords + patterns dari TIAP modul (auto-discovery folder modules/),
 * memberi skor semantik, dan memilih modul terbaik. Tanpa if-else panjang.
 *
 * Kontrak modul: { name, file, description, keywords:[str], patterns:[{re, w}], formulas, solve(input, ctx) }
 */
const fs = require('fs');
const path = require('path');
const { ZError, closest } = require('../utils/guard');
const quantities = require('../modules/lib/quantities');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const BUILTIN_MODULES_DIR = path.join(__dirname, '..', 'modules');

/**
 * Muat semua modul dari folder modules/ (urut alfabet).
 * Untuk folder bawaan, modul yang gagal dimuat menghentikan startup (fail-fast): modul yang hilang
 * diam-diam membuat input salah rute. Folder kustom (strict:false) tetap melewati modul rusak dengan peringatan.
 * Set ZCALC_ALLOW_PARTIAL_MODULES=1 untuk mengizinkan startup parsial pada folder bawaan.
 */
function loadModules(dir = BUILTIN_MODULES_DIR, opts = {}) {
  const strict = opts.strict !== undefined
    ? Boolean(opts.strict)
    : path.resolve(dir) === path.resolve(BUILTIN_MODULES_DIR) && process.env.ZCALC_ALLOW_PARTIAL_MODULES !== '1';
  const mods = [];
  const failures = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) {
    try {
      const m = require(path.join(dir, f));
      m.file = f;
      m._kw = (m.keywords || []).map((k) => ({ k, re: new RegExp(`(^|[^\\p{L}\\d_])${esc(k)}(?=$|[^\\p{L}\\d_])`, 'iu') }));
      mods.push(m);
    } catch (e) {
      failures.push({ file: f, message: e.message });
      process.stderr.write(`[peringatan] modul ${f} gagal dimuat: ${e.message}\n`);
    }
  }
  if (strict && failures.length) {
    throw new ZError(
      `Modul bawaan gagal dimuat: ${failures.map((x) => `${x.file} (${x.message})`).join('; ')}`,
      'Instalasi Z-CALC rusak atau tidak lengkap. Pasang ulang paket, atau set ZCALC_ALLOW_PARTIAL_MODULES=1 untuk menjalankan tanpa modul tersebut.',
    );
  }
  return mods;
}

const GENERIC_ROUTING_TERMS = new Set([
  'bola', 'jangkauan', 'range', 'kecepatan', 'speed', 'jarak', 'distance',
  'sudut', 'angle', 'tinggi', 'height', 'volume', 'luas', 'area',
]);
const MIN_ROUTE_SCORE = 5;
const MIN_ROUTE_MARGIN = 1.5;

/** Skor modul menyertakan bukti berbeda dari keyword, pola, dan kuantitas. */
function score(m, text, scanned = null) {
  const low = text.toLowerCase();
  let s = 0;
  const hits = [];
  const keywordHits = [];
  for (const { k, re } of m._kw || []) {
    re.lastIndex = 0;
    if (re.test(low)) { s += 2 + k.length / 4; hits.push(k); keywordHits.push(k); }
  }
  const patternHits = [];
  for (const p of m.patterns || []) {
    if (!p || !p.re) continue;
    p.re.lastIndex = 0;
    if (p.re.test(text)) {
      const weight = Number.isFinite(p.w) ? p.w : 3;
      s += weight;
      hits.push(String(p.re).slice(0, 18));
      patternHits.push({ pattern: String(p.re), weight });
    }
  }
  const foundQuantities = scanned || quantities.scan(text);
  const unitDimensions = [...new Set(foundQuantities.map((item) => item.dimension))];
  const genericKeywords = keywordHits.filter((keyword) => GENERIC_ROUTING_TERMS.has(keyword.toLowerCase()));
  const specificKeywords = keywordHits.filter((keyword) => !GENERIC_ROUTING_TERMS.has(keyword.toLowerCase()));
  const numericMatches = [...String(text).matchAll(/(?<![\p{L}\p{N}_])[+-]?\d+(?:[.,]\d+)?(?![\p{L}\p{N}_])/gu)];
  const bareNumbers = numericMatches.filter((match) => !foundQuantities.some((item) => match.index >= item.start && match.index < item.end));
  const explicitDataCue = /\b(?:data|dataset|deret|angka)\b/i.test(low);
  const numericList = bareNumbers.length >= 2 && (explicitDataCue || specificKeywords.length > 0);
  const strongPatterns = patternHits.filter((item) => item.weight >= 20);
  const evidenceTypes = [];
  if (specificKeywords.length) evidenceTypes.push('specific-keyword');
  if (genericKeywords.length) evidenceTypes.push('generic-keyword');
  if (unitDimensions.length) evidenceTypes.push('unit-dimension');
  if (numericList) evidenceTypes.push('numeric-list');
  if (strongPatterns.length) evidenceTypes.push('strong-pattern');
  // Count independent clues, not merely categories: two distinct terms such as
  // "volume" + "bola" are stronger than either term alone.
  const independentSignals = new Set([
    ...specificKeywords.map((item) => `specific:${item.toLowerCase()}`),
    ...genericKeywords.map((item) => `generic:${item.toLowerCase()}`),
    ...unitDimensions.map((item) => `unit:${item}`),
    ...(numericList ? ['numeric-list'] : []),
    ...(strongPatterns.length ? ['strong-pattern'] : []),
  ]).size;
  const evidence = {
    keywordHits, genericKeywords, specificKeywords,
    patternHits, strongPatterns: strongPatterns.length,
    unitDimensions, numericList, independentSignals,
    evidenceTypes,
  };
  return { s, hits, evidence };
}

/** Pecah input bertingkat: "volume bola r=7 lalu dibagi 2" → 2 segmen. */
function splitSegments(raw) {
  const parts = raw.split(/\s+(?:lalu|kemudian|lantas|selanjutnya|terus|then)\s+/i).map((x) => x.trim()).filter(Boolean);
  return parts.length ? parts : [raw];
}

const REL = [
  [/^(?:dibagi(?:\s+dengan|\s+oleh)?|bagi)\s+(.+)$/i, '/'],
  [/^(?:dikali(?:kan)?(?:\s+dengan)?|kali)\s+(.+)$/i, '*'],
  [/^(?:ditambah|tambah(?:kan)?|plus)\s+(.+)$/i, '+'],
  [/^(?:dikurangi|kurang(?:i)?|minus)\s+(.+)$/i, '-'],
  [/^(?:dipangkat(?:kan)?|pangkatkan)\s+(.+)$/i, '^'],
  [/^(?:mod(?:ulo)?)\s+(.+)$/i, '%'],
];
/** Segmen lanjutan memakai hasil sebelumnya (ans): "dibagi 2" → "ans / 2". */
function relative(part, idx) {
  if (idx === 0) return part;
  for (const [re, op] of REL) { const m = part.match(re); if (m) return `ans ${op} ${m[1]}`; }
  if (/^(?:dikuadrat(?:kan)?|kuadratkan)$/i.test(part)) return 'ans ^ 2';
  if (/^(?:dikubik(?:kan)?)$/i.test(part)) return 'ans ^ 3';
  if (/^(?:diakar(?:kan)?|akarkan|akar)$/i.test(part)) return 'sqrt(ans)';
  if (/^[*/+\-^×÷x]\s*\S/.test(part)) return 'ans ' + part;
  return part;
}

/**
 * Pilih modul terbaik. Bukti dan margin selalu dikembalikan untuk observability.
 * Pengaman ambang hanya diterapkan pada istilah generik yang dikenal ambigu;
 * parser ekspresi dan intent spesifik yang telah mapan tetap memakai kontrak lama.
 */
function route(text, registry) {
  const scanned = quantities.scan(text);
  const ranked = registry
    .map((m) => ({ m, ...score(m, text, scanned) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (b.m.priority || 0) - (a.m.priority || 0));
  if (!ranked.length) {
    const words = (text.toLowerCase().match(/\p{L}{3,}/gu) || []);
    const all = registry.flatMap((m) => (m.keywords || []).filter((k) => /^\p{L}+$/u.test(k)));
    let sug = null;
    for (const w of words) { sug = closest(w, all, 2); if (sug) break; }
    throw new ZError('Saya belum paham input ini', sug ? `Maksud kamu "${sug}"? Ketik "help" untuk contoh` : 'Ketik "help" untuk melihat contoh sintaks');
  }
  const first = ranked[0], second = ranked[1] || null;
  const margin = second ? +(first.s - second.s).toFixed(2) : null;
  const hasStrongPattern = first.evidence.strongPatterns > 0;
  const hasSpecificIntent = first.evidence.specificKeywords.length > 0;
  const normalized = String(text).toLowerCase();
  const ambiguousTokens = [...GENERIC_ROUTING_TERMS].filter((term) =>
    new RegExp(`(^|[^\\p{L}\\d_])${esc(term)}(?=$|[^\\p{L}\\d_])`, 'iu').test(normalized),
  );
  const hasExplicitContext =
    hasSpecificIntent || first.evidence.unitDimensions.length > 0 || first.evidence.numericList || hasStrongPattern ||
    /\b(?:data|dataset|deret|angka|jari[ -]?jari|radius|diameter|sisi|panjang|lebar|balok|kubus|tabung|kerucut|persegi|segitiga|proyektil|projectile|parabola|gerak|kinematika|peluncuran|diluncurkan|ditendang|dilempar|dilontarkan|ditembakkan)\b/i.test(normalized) ||
    /\br\s*=|\b(?:v|s|t|a|h)\s*=/i.test(normalized);
  const isAmbiguousNaturalLanguage = ambiguousTokens.length > 0 && !hasExplicitContext;

  // A bare generic word (or only generic word plus unlabelled numbers) is not
  // sufficient evidence for choosing a domain. Avoid applying this to ordinary
  // algebraic expressions and established, specific module intents.
  if (isAmbiguousNaturalLanguage && (first.s < MIN_ROUTE_SCORE || first.evidence.independentSignals < 2)) {
    throw new ZError(
      'Bukti intent belum cukup untuk memilih modul kalkulasi dengan aman',
      'Istilah ini bisa memiliki beberapa makna. Tambahkan konteks, jenis besaran, data, atau satuan agar saya tidak menebak modul.',
    );
  }
  if (isAmbiguousNaturalLanguage && second && margin < MIN_ROUTE_MARGIN) {
    const alternatives = ranked.slice(0, 2).map((item) => item.m.name || item.m.file || 'modul').join(' atau ');
    throw new ZError(
      `Input masih ambigu antara modul ${alternatives}`,
      'Tambahkan konteks, label parameter, atau satuan yang membedakan maksud soal.',
    );
  }
  return {
    module: first.m,
    input: text,
    margin,
    evidence: first.evidence,
    ambiguousTokens,
    ranking: ranked.slice(0, 3).map((x) => ({
      file: x.m.file,
      score: +x.s.toFixed(2),
      evidence: x.evidence,
    })),
  };
}

module.exports = { loadModules, score, route, splitSegments, relative, MIN_ROUTE_SCORE, MIN_ROUTE_MARGIN, GENERIC_ROUTING_TERMS };
