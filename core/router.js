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

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Muat semua modul dari folder modules/ (urut alfabet). Modul rusak dilewati, bukan crash. */
function loadModules(dir = path.join(__dirname, '..', 'modules')) {
  const mods = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) {
    try {
      const m = require(path.join(dir, f));
      m.file = f;
      m._kw = (m.keywords || []).map((k) => ({ k, re: new RegExp(`(^|[^\\p{L}\\d_])${esc(k)}(?=$|[^\\p{L}\\d_])`, 'iu') }));
      mods.push(m);
    } catch (e) {
      process.stderr.write(`[peringatan] modul ${f} gagal dimuat: ${e.message}\n`);
    }
  }
  return mods;
}

/** Skor modul untuk sebuah teks: keyword (makin panjang makin spesifik) + pola regex berbobot. */
function score(m, text) {
  const low = text.toLowerCase();
  let s = 0;
  const hits = [];
  for (const { k, re } of m._kw) if (re.test(low)) { s += 2 + k.length / 4; hits.push(k); }
  for (const p of m.patterns || []) if (p.re.test(text)) { s += p.w || 3; hits.push(String(p.re).slice(0, 18)); }
  return { s, hits };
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

/** Pilih modul terbaik. Melempar ZError ramah (+ saran) bila tak ada yang cocok. */
function route(text, registry) {
  const ranked = registry
    .map((m) => ({ m, ...score(m, text) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (b.m.priority || 0) - (a.m.priority || 0));
  if (!ranked.length) {
    const words = (text.toLowerCase().match(/\p{L}{3,}/gu) || []);
    const all = registry.flatMap((m) => (m.keywords || []).filter((k) => /^\p{L}+$/u.test(k)));
    let sug = null;
    for (const w of words) { sug = closest(w, all, 2); if (sug) break; }
    throw new ZError('Saya belum paham input ini', sug ? `Maksud kamu "${sug}"? Ketik "help" untuk contoh` : 'Ketik "help" untuk melihat contoh sintaks');
  }
  return { module: ranked[0].m, input: text, ranking: ranked.slice(0, 3).map((x) => ({ file: x.m.file, score: +x.s.toFixed(2) })) };
}

module.exports = { loadModules, score, route, splitSegments, relative };
