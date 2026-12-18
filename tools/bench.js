#!/usr/bin/env node
'use strict';
/**
 * Benchmark akurasi: tiap soal di bench/dataset dijalankan lewat engine lalu dibandingkan dengan kunci jawaban.
 * Dataset BUKAN untuk "melatih" engine; fungsinya mengukur seberapa sering engine benar dan menunjukkan celahnya.
 *
 *   node tools/bench.js                     semua soal, ringkasan per kategori & per kelompok (file)
 *   node tools/bench.js --per-pattern 2     cepat: tiap POLA kalimat diuji 2 soal (semua pola tercakup)
 *   node tools/bench.js --sample 10         tiap soal ke-10 saja
 *   node tools/bench.js --file trigon       hanya file yang namanya memuat teks itu (juga --category, --group)
 *   node tools/bench.js --show 15           tampilkan 15 kegagalan pertama     (--show-xfail: daftar celah yang sudah diketahui)
 *   node tools/bench.js --json out.json     simpan kegagalan + celah
 *   node tools/bench.js --cross             bandingkan jalur kanonis vs jalur modul untuk soal ber-flag "cross"
 *   node tools/bench.js --diversity         laporan keragaman: jumlah soal vs jumlah pola kalimat per kategori
 *   node tools/bench.js --validate          periksa skema semua file dataset
 *   node tools/bench.js --strict            jawaban "celah diketahui" yang tiba-tiba benar juga dianggap gagal
 *
 * Format file dataset: { "records": [ {...} ] }  (atau array langsung). Field record:
 *   question (wajib), category (wajib), answer (wajib kecuali expect:"error"), id, topic, difficulty, group, tags[]
 *   answer      string (atau angka); array = beberapa nilai yang SEMUA harus muncul (mis. akar-akar [-3, -3])
 *   answer_any  array string: salah satu cukup (mis. format tanggal berbeda)
 *   accept_error string/array regex: galat ramah yang diterima sebagai alternatif jawaban
 *   expect      "error" = soal HARUS menghasilkan galat ramah (ZError); crash mentah dihitung gagal
 *   error_match regex (opsional) yang harus cocok dengan pesan galat
 *   known_fail  true = celah yang sudah diketahui (wajib beri "note"); dilaporkan sebagai XFAIL, tidak menggagalkan tes.
 *               Bila ternyata sudah benar → XPASS: hapus penanda known_fail-nya.
 *   cross       true = ikut uji silang dua jalur (--cross)
 *
 * Catatan jujur: sebagian besar dataset lama dibuat dari templat kalimat; skor tinggi di sana berarti engine paham
 * pola-pola itu. Pakai --diversity untuk melihat seberapa beragam soalnya, dan tambah soal bergaya bebas.
 */
const fs = require('fs');
const path = require('path');
process.env.ZCALC_DATA_DIR = process.env.ZCALC_DATA_DIR || path.join(require('os').tmpdir(), `zcalc-bench-${process.pid}`);
const { createPipeline } = require('../core/pipeline');
const E = require('../core/expression-evaluator');
const PR = require('../core/expr-parser');
const PP = require('../core/prepare');
const intent = require('../core/intent');

const DIR = path.join(__dirname, '..', 'bench', 'dataset');
const NUMBER = /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
const nums = (s) => (String(s).replace(/[−–]/g, '-').match(NUMBER) || []).map(Number);

/* ------------------------------------------------------------------ memuat */
function readDoc(file) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(doc) ? doc : (doc.records || []);
}
/** Muat semua soal. Duplikat (pertanyaan sama) dibuang & dihitung; tiap record diberi _file dan _group. */
function loadRecords({ dir = DIR, file, category, group } = {}) {
  const seen = new Set(), records = []; let duplicates = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    if (file && !f.toLowerCase().includes(String(file).toLowerCase())) continue;
    for (const r of readDoc(path.join(dir, f))) {
      if (seen.has(r.question)) { duplicates++; continue; }
      seen.add(r.question);
      r._file = f; r._group = r.group || f.replace(/\.json$/, '');
      if (category && r.category !== category) continue;
      if (group && r._group !== group) continue;
      records.push(r);
    }
  }
  return { records, duplicates };
}

/* ------------------------------------------------------------------ pola kalimat */
/** Bentuk kalimat tanpa angka: dua soal berpola sama hanya beda angka. Dipakai untuk sampling & laporan keragaman. */
const patternOf = (q) => String(q).toLowerCase().replace(/\d+(?:[.,]\d+)?/g, '#').replace(/\s+/g, ' ').trim();

/** Ambil `n` soal per pola (selang-seling supaya bukan selalu yang pertama). */
function pickPerPattern(records, n) {
  const groups = new Map();
  for (const r of records) { const p = patternOf(r.question); if (!groups.has(p)) groups.set(p, []); groups.get(p).push(r); }
  const out = [];
  for (const list of groups.values()) {
    const step = Math.max(1, Math.floor(list.length / n));
    for (let i = 0; i < n && i * step < list.length; i++) out.push(list[i * step]);
  }
  return out;
}

/* ------------------------------------------------------------------ penilaian */
function asNumber(a) {
  const s = String(a).trim().replace(/[−–]/g, '-');
  let m = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/); if (m) return m[1] / m[2];
  m = s.match(/^(-?)(\d*)√(\d+)(?:\/(\d+))?$/); if (m) return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.sqrt(Number(m[3])) / (m[4] ? Number(m[4]) : 1);
  m = s.match(/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i); return m ? Number(m[0]) : NaN;
}
const close = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
function fx(text, x) {
  try { return E.evaluate(PR.parse(PP.symbolize(String(text).replace(/f[′']?\(x\)\s*=\s*/, '').replace(/·/g, '*')), {}), { variables: { x } }); } catch { return NaN; }
}
const squash = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
/** Apakah `output` engine sesuai `answer`? (array = semua nilai harus muncul; lihat answer_any untuk "salah satu"). */
function judge(answer, output) {
  output = String(output).replace(/(?<=\d),(?=\d{3}(?!\d))/g, ''); // 30,000 → 30000 (pemisah ribuan pada tampilan)
  if (output.replace(/\s/g, '') === String(answer).replace(/\s/g, '')) return true;
  if (/[\p{L}′₀-₉³²^]/u.test(String(answer)) && squash(output).includes(squash(answer))) return true; // bentuk simbolik/rumus yang muncul eksplisit pada output
  if (/\p{L}{4,}/u.test(String(answer))) return squash(output).includes(squash(answer)); // jawaban teks: "Rabu", "tidak ada modus"
  const exp = asNumber(answer), got = nums(output);
  if (Number.isFinite(exp)) return got.some((g) => close(g, exp));
  const expAll = nums(answer);
  if (expAll.length > 1 && !/x/.test(answer)) return expAll.every((e) => got.some((g) => close(g, e)));
  if (/x/.test(answer) && !/^\s*x\s*=/.test(answer)) { const rhs = String(output).split('=').pop(); return [2, 3, -1.5].every((x) => { const a = fx(answer, x), b = fx(rhs, x); return Number.isFinite(a) && close(b, a); }); }
  if (/x\s*=/.test(answer)) return expAll.every((e) => got.some((g) => close(g, e)));
  return false;
}
function outputOf(run) {
  const f = run.final;
  return f.resultLines ? f.resultLines.join(' | ') : typeof f.result === 'object' ? JSON.stringify(f.result) : String(f.result);
}

/** Jalankan satu record → { ok, got }. Mengerti expect:"error". */
function evaluate(pipeline, r) {
  let output, error;
  const previousLanguage = typeof pipeline.getLanguage === 'function' ? pipeline.getLanguage() : 'id';
  // Setiap record dataset adalah kasus independen; jangan biarkan `ans` atau
  // variabel dari soal sebelumnya mengubah makna input (mis. input rusak `*5`).
  if (pipeline.ctx) pipeline.ctx.ans = undefined;
  if (pipeline.memoryVariables) pipeline.memoryVariables = Object.create(null);
  try {
    if (r.language && typeof pipeline.setLanguage === 'function') pipeline.setLanguage(r.language, false);
    output = outputOf(pipeline.execute(r.question));
  } catch (e) { error = e; }
  finally { if (typeof pipeline.setLanguage === 'function') pipeline.setLanguage(previousLanguage, false); }
  if (r.expect === 'error') {
    if (!error) return { ok: false, got: `(seharusnya galat) hasil: ${String(output).slice(0, 100)}` };
    if (!error.isZ) return { ok: false, got: `CRASH mentah, bukan galat ramah: ${error.message}` };
    if (r.error_match && !new RegExp(r.error_match, 'i').test(error.message)) return { ok: false, got: `galat tidak cocok /${r.error_match}/: ${error.message}` };
    return { ok: true };
  }
  if (error) {
    const acceptable = error.isZ && r.accept_error
      && [].concat(r.accept_error).some((pattern) => new RegExp(pattern, 'i').test(error.message));
    return acceptable
      ? { ok: true, got: `klarifikasi: ${error.message}` }
      : { ok: false, got: `ERROR: ${error.message}` };
  }
  const ok = Array.isArray(r.answer_any) ? r.answer_any.some((a) => judge(a, output)) : judge(r.answer, output);
  return { ok, got: String(output).slice(0, 140) };
}

/* ------------------------------------------------------------------ validasi skema */
function validate({ dir = DIR } = {}) {
  const problems = [], ids = new Map(), questions = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let list;
    try { list = readDoc(path.join(dir, f)); } catch (e) { problems.push(`${f}: JSON rusak (${e.message})`); continue; }
    list.forEach((r, i) => {
      const at = `${f}#${i + 1}`;
      if (typeof r.question !== 'string' || !r.question.trim()) problems.push(`${at}: question kosong`);
      if (typeof r.category !== 'string' || !r.category) problems.push(`${at}: category kosong`);
      if (r.language !== undefined && !['id', 'en'].includes(r.language)) problems.push(`${at}: language hanya boleh id atau en`);
      if (r.expect !== undefined && r.expect !== 'error') problems.push(`${at}: expect hanya boleh "error"`);
      const scalar = (a) => typeof a === 'string' || typeof a === 'number';
      const okAnswer = scalar(r.answer) || (Array.isArray(r.answer) && r.answer.length > 0 && r.answer.every(scalar));
      const okAny = Array.isArray(r.answer_any) && r.answer_any.length > 0 && r.answer_any.every(scalar);
      if (r.expect !== 'error' && !okAnswer && !okAny) problems.push(`${at}: answer (string/angka/array) atau answer_any wajib ada`);
      if (r.error_match) { try { new RegExp(r.error_match); } catch { problems.push(`${at}: error_match bukan regex valid`); } }
      if (r.accept_error !== undefined) {
        const patterns = Array.isArray(r.accept_error) ? r.accept_error : [r.accept_error];
        if (!patterns.length || patterns.some((pattern) => typeof pattern !== 'string' || !pattern)) {
          problems.push(`${at}: accept_error harus berupa regex string atau array regex string`);
        } else {
          for (const pattern of patterns) {
            try { new RegExp(pattern); } catch { problems.push(`${at}: accept_error berisi regex tidak valid (${pattern})`); }
          }
        }
      }
      if (r.known_fail && !r.note) problems.push(`${at}: known_fail wajib punya note`);
      if (r.id !== undefined) { if (ids.has(r.id)) problems.push(`${at}: id ganda dengan ${ids.get(r.id)}`); else ids.set(r.id, at); }
      if (questions.has(r.question)) problems.push(`${at}: pertanyaan ganda dengan ${questions.get(r.question)}`); else questions.set(r.question, at);
    });
  }
  return problems;
}

/* ------------------------------------------------------------------ benchmark utama */
const blank = () => ({ n: 0, ok: 0, fail: 0, xfail: 0, xpass: 0 });
function tally(map, key, status) {
  const s = (map[key] = map[key] || blank()); s.n++;
  if (status === 'pass') s.ok++; else if (status === 'fail') s.fail++; else if (status === 'xfail') s.xfail++; else s.xpass++;
}
function bench({ sample = 1, perPattern = 0, limit = Infinity, file, category, group } = {}) {
  const pipeline = createPipeline({ sourcesEnabled: false });
  const loaded = loadRecords({ file, category, group });
  let records = perPattern ? pickPerPattern(loaded.records, perPattern) : loaded.records.filter((_, i) => i % sample === 0);
  records = records.slice(0, limit);
  const stats = {}, groups = {}, fails = [], xfails = [], xpasses = [];
  for (const r of records) {
    const res = evaluate(pipeline, r);
    const status = r.known_fail ? (res.ok ? 'xpass' : 'xfail') : (res.ok ? 'pass' : 'fail');
    tally(stats, r.category, status); tally(groups, r._group, status);
    const item = { group: r._group, category: r.category, question: r.question, expected: r.expect === 'error' ? '(galat ramah)' : r.answer, got: res.got, note: r.note };
    if (status === 'fail') fails.push(item); else if (status === 'xfail') xfails.push(item); else if (status === 'xpass') xpasses.push(item);
  }
  const total = Object.values(stats).reduce((a, s) => ({ n: a.n + s.n, ok: a.ok + s.ok, fail: a.fail + s.fail, xfail: a.xfail + s.xfail, xpass: a.xpass + s.xpass }), blank());
  return { stats, groups, total, fails, xfails, xpasses, duplicates: loaded.duplicates, patterns: new Set(records.map((r) => patternOf(r.question))).size };
}

/* ------------------------------------------------------------------ uji silang dua jalur */
/** Soal ber-flag cross dihitung lewat jalur kanonis (pipeline biasa) DAN jalur modul (router) — hasil dibandingkan. */
function crossCheck({ file, group } = {}) {
  const pipeline = createPipeline({ sourcesEnabled: false });
  const { records } = loadRecords({ file, group });
  const res = { total: 0, bothOk: 0, onlyCanonical: [], onlyModule: [], neither: [], moduleUnavailable: 0, samePath: 0 };
  for (const r of records.filter((x) => x.cross)) {
    res.total++;
    let a, pa, b;
    try { const run = pipeline.execute(r.question); a = outputOf(run); pa = run.path; } catch (e) { a = null; }
    try { const line = PP.prepare(r.question); b = outputOf(pipeline._module(line, intent.detect(line))); } catch (e) { b = null; }
    const j = (o) => (Array.isArray(r.answer_any) ? r.answer_any.some((x) => judge(x, o)) : judge(r.answer, o));
    const okA = a !== null && j(a), okB = b !== null && j(b);
    if (b === null) { res.moduleUnavailable++; if (!okA) res.neither.push({ question: r.question, expected: r.answer, canonical: a, module: null }); continue; }
    if (pa === 'legacy') res.samePath++;
    const row = { question: r.question, expected: r.answer, canonical: a, module: b };
    if (okA && okB) res.bothOk++; else if (okA) res.onlyCanonical.push(row); else if (okB) res.onlyModule.push(row); else res.neither.push(row);
  }
  return res;
}

/* ------------------------------------------------------------------ laporan keragaman */
function diversity({ file } = {}) {
  const { records } = loadRecords({ file }), by = {};
  for (const r of records) { const c = (by[r.category] = by[r.category] || { n: 0, pats: new Set() }); c.n++; c.pats.add(patternOf(r.question)); }
  return Object.entries(by).sort().map(([category, c]) => ({ category, soal: c.n, pola: c.pats.size, soalPerPola: +(c.n / c.pats.size).toFixed(1) }));
}

/* ------------------------------------------------------------------ CLI */
function main(argv = process.argv.slice(2)) {
  const has = (k) => argv.includes(k);
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const filt = { file: arg('--file'), category: arg('--category'), group: arg('--group') };
  const pad = (s, n) => String(s).padEnd(n);
  const t0 = Date.now();

  if (has('--validate')) {
    const p = validate();
    if (!p.length) { console.log('Dataset valid: skema, id, dan pertanyaan semuanya konsisten.'); return 0; }
    p.slice(0, 40).forEach((x) => console.log(' - ' + x)); console.log(`${p.length} masalah.`); return 1;
  }
  if (has('--diversity')) {
    console.log(pad('Kategori', 18), pad('soal', 8), pad('pola', 8), 'soal/pola');
    let n = 0, p = 0;
    for (const d of diversity(filt)) { console.log(pad(d.category, 18), pad(d.soal, 8), pad(d.pola, 8), d.soalPerPola); n += d.soal; p += d.pola; }
    console.log('-'.repeat(44)); console.log(pad('TOTAL', 18), pad(n, 8), pad(p, 8), (n / p).toFixed(1));
    console.log('\nsoal/pola tinggi = banyak soal hanya beda angka; tambah soal dengan KALIMAT berbeda, bukan angka berbeda.');
    return 0;
  }
  if (has('--cross')) {
    const r = crossCheck(filt);
    console.log(`Uji silang kanonis vs modul: ${r.total} soal`);
    console.log(`  sama-sama benar        : ${r.bothOk}`);
    console.log(`  hanya jalur kanonis OK : ${r.onlyCanonical.length}`);
    console.log(`  hanya jalur modul OK   : ${r.onlyModule.length}`);
    console.log(`  keduanya salah         : ${r.neither.length}`);
    console.log(`  modul tak bisa menjawab: ${r.moduleUnavailable}  (wajar untuk ekspresi murni)`);
    for (const x of [...r.onlyCanonical, ...r.onlyModule, ...r.neither].slice(0, Number(arg('--show') || 10))) console.log(`\n  ${x.question}\n     kunci: ${x.expected}  kanonis: ${x.canonical}  modul: ${x.module}`);
    if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(r, null, 1));
    return r.onlyCanonical.length + r.onlyModule.length + r.neither.length ? 1 : 0;
  }

  const r = bench({ sample: Number(arg('--sample') || 1), perPattern: Number(arg('--per-pattern') || 0), ...filt });
  const table = (title, rows) => {
    console.log(pad(title, 22), pad('lulus/diuji*', 14), pad('akurasi*', 9), pad('celah', 7), 'akurasi nyata');
    for (const [k, s] of Object.entries(rows).sort()) {
      const denom = s.n - s.xfail, good = s.ok + s.xpass;
      console.log(pad(k, 22), pad(`${good}/${denom}`, 14), pad(denom ? `${(100 * good / denom).toFixed(1)}%` : '-', 9), pad(s.xfail || '', 7), `${(100 * good / s.n).toFixed(1)}%`);
    }
  };
  table('Kategori', r.stats); console.log(); table('Kelompok (file)', r.groups);
  const denom = r.total.n - r.total.xfail, good = r.total.ok + r.total.xpass;
  console.log('-'.repeat(66));
  console.log(pad('TOTAL', 22), pad(`${good}/${denom}`, 14), pad(`${(100 * good / denom).toFixed(1)}%`, 9), pad(r.total.xfail || '', 7), `${(100 * good / r.total.n).toFixed(1)}%   (${((Date.now() - t0) / 1000).toFixed(1)} dtk, ${r.patterns} pola)`);
  console.log('* tanpa soal "celah diketahui" (known_fail). "akurasi nyata" menghitung celah itu sebagai salah.');
  if (r.total.xfail) console.log(`Celah yang sudah diketahui (known_fail): ${r.total.xfail}  — lihat dengan --show-xfail`);
  if (r.xpasses.length) console.log(`XPASS: ${r.xpasses.length} soal known_fail ternyata sudah benar → hapus penanda known_fail-nya.`);
  if (r.duplicates) console.log(`(${r.duplicates} soal duplikat dilewati)`);
  const show = Number(arg('--show') || 0);
  for (const f of r.fails.slice(0, show)) console.log(`\n[${f.group}/${f.category}] ${f.question}\n   kunci : ${f.expected}\n   engine: ${f.got}`);
  if (has('--show-xfail')) for (const f of r.xfails) console.log(`\n[XFAIL ${f.group}] ${f.question}\n   kunci : ${f.expected}\n   engine: ${f.got}\n   catatan: ${f.note}`);
  if (has('--show') === false && r.fails.length) console.log(`\n${r.fails.length} gagal — jalankan dengan --show 20 untuk rinciannya.`);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ fails: r.fails, xfails: r.xfails, xpasses: r.xpasses }, null, 1));
  return r.fails.length || (has('--strict') && r.xpasses.length) ? 1 : 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { bench, judge, loadRecords, patternOf, pickPerPattern, validate, crossCheck, diversity, evaluate };
