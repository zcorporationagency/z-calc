#!/usr/bin/env node
'use strict';
/**
 * Z-CALC — AI Math Engine (CommonJS, Node.js >= 22, tanpa dependensi).
 * cli.js = kontrol utama CLI interaktif: banner, prompt π>, loop readline, dan perintah meta,
 * lalu menyerahkan input ke pipeline kalkulasi. Root index.js meneruskan eksekusi langsung ke file ini.
 */
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { DashboardMetrics, classifyLanguageReason } = require('./dashboard/metrics');
const { CalcDashboard } = require('./dashboard');
const { runDashboardTui } = require('./dashboard/tui');
const { tokenize: tokenizeGuardianArgs } = require('./terminal/guardian-command');
const theme = require('./config/theme');
const router = require('./core/router');
const evaluator = require('./core/evaluator');
const { Animator } = require('./core/animator');
const guard = require('./utils/guard');
const fmt = require('./utils/format');
const { createStorage } = require('./storage');
const { createPipeline } = require('./core/pipeline');
const intentNlp = require('./reasoning/intent');
const naturalLanguageNlp = require('./reasoning/nlp');
const config = require('./config');
const examples = require('./core/examples');
const batch = require('./core/batch');
const locale = require('./utils/locale');
const expressionEvaluator = require('./core/expression-evaluator');
const { AIConfig } = require('./ai/config');
const { AIBrain } = require('./ai/brain');
const { LanguageFailureLog } = require('./language/failure-log');
const { createClarification, resolveClarification } = require('./core/clarification');
const { runDoctor } = require('./ai/doctor');
const easterEgg = require('./terminal/easter-egg');
const snowEgg = require('./terminal/easter-egg-salju');
const memoryEgg = require('./terminal/easter-egg-memory');
const helpScreen = require('./terminal/help-screen');
const { buildHelpLines } = require('./terminal/help-content');
const { executeHashCommand } = require('./terminal/hash-command');
const { executeGuardianCommand } = require('./terminal/guardian-command');
const Guardian = require('./integrity/guardian');

const argv = process.argv.slice(2);
const flag = (f) => argv.includes(f);
const OPTION_FLAGS = new Set(['--fast', '--no-anim', '--debug', '--debug-nlp', '--ringkas', '-ringkas', '--no-blink', '--no-debug', '--ascii', '--no-color', '--full', '--full-output', '--angka=id', '--angka=en', '--help', '-h', '--version', '-v']);
const fileIdx = argv.indexOf('-f');
const batchFile = fileIdx >= 0 ? argv[fileIdx + 1] : null;
const outIdx = argv.indexOf('-o');
const outFile = outIdx >= 0 ? argv[outIdx + 1] : null;
const formatIdx = argv.indexOf('--format');
const formatInline = argv.find((arg) => arg.startsWith('--format='));
const formatProvided = formatIdx >= 0 || Boolean(formatInline);
const batchFormat = formatInline ? formatInline.slice('--format='.length).toLowerCase() : (formatIdx >= 0 ? String(argv[formatIdx + 1] || '').toLowerCase() : 'txt');
// Langkah tampil secara default; --ringkas untuk hasil singkat.
const wantSteps = !argv.includes('--ringkas') && !argv.includes('-ringkas');
const VERSION = `V.${config.get().app.version}`;
const runtimeMajor = Number(process.versions.node.split('.')[0]);
if (!Number.isInteger(runtimeMajor) || runtimeMajor < config.runtime.minimumNodeMajor) {
  process.stderr.write(`Z-CALC ${config.get().app.version} membutuhkan Node.js ${config.runtime.minimumNodeMajor} atau lebih baru. Runtime saat ini: ${process.versions.node}.\n`);
  process.exit(2);
}

if (flag('--version') || flag('-v')) { console.log(`Z-CALC ${VERSION}`); process.exit(0); }
if (flag('--help') || flag('-h')) {
  console.log(`Z-CALC ${VERSION} — bilingual math & science solver\n\nPemakaian:\n  node index.js                    mode interaktif (prompt π>)\n  node index.js "6²"               sekali jalan\n  node index.js -f soal.txt        batch (tambah -langkah untuk rumus & langkah, -o hasil.txt untuk simpan)\n  node index.js "hash text hello"  hash teks (SHA-256)\n  node index.js "hash file data.zip" hash file\n  guardian init                  buat kunci dan baseline integritas
  guardian verify                verifikasi seluruh file proyek
  guardian watch --interval 5    pantau integritas berkala (detik)
  guardian restore-manifest      pulihkan manifest dari trusted head
  calc-dashboard login          masuk ke dashboard sistem
  node index.js calc-dashboard tui  buka Interactive TUI Dashboard (TTY)
  setusn:"nama" / setpw         atur akun dashboard lokal
  echo "2+3" | node index.js       batch dari stdin\n  node index.js -f soal.txt --format json -o hasil.json\n\nOpsi batch: --format txt|json|csv (default: txt), -langkah, -o hasil\n\nBahasa:\n  lang:id | lang:en | lang:info | lang:reset\n  --lang=id | --lang=en (hanya sesi ini)\n\nOpsi:\n  --fast  --no-anim  --debug  --debug-nlp  --no-blink  --ascii  --no-color  --full  --theme=<nama>  -v  -h\n  Detail delapan tahap tampil secara default (--ringkas untuk mematikan); --full menampilkan seluruh digit angka panjang.\n\nKetik "help" di dalam program untuk membuka pusat bantuan lengkap.\nDi pusat bantuan, gunakan panah/Page Up/Page Down untuk navigasi dan Ctrl+C untuk kembali ke prompt.\nEaster egg: ketik "gua - dia", "salju", atau "rm -rf ~/memory" pada mode interaktif; Ctrl+C untuk keluar dari animasi.`);
  process.exit(0);
}

if (fileIdx >= 0 && (!batchFile || batchFile.startsWith('-'))) {
  process.stderr.write('Opsi -f memerlukan path file setelahnya. Contoh: node index.js -f soal.txt\n');
  process.exit(2);
}
if (outIdx >= 0 && (!outFile || outFile.startsWith('-'))) {
  process.stderr.write('Opsi -o memerlukan path output setelahnya. Contoh: node index.js -f soal.txt -o hasil.txt\n');
  process.exit(2);
}
if (formatProvided && (formatIdx >= 0 && (!argv[formatIdx + 1] || argv[formatIdx + 1].startsWith('-')) || !['txt', 'json', 'csv'].includes(batchFormat))) {
  process.stderr.write('Format batch tidak valid. Pilih: txt, json, atau csv. Contoh: --format json\n');
  process.exit(2);
}

const opts = {
  anim: !flag('--no-anim') && Boolean(process.stdout.isTTY), fast: flag('--fast'), debug: flag('--debug'), blink: !flag('--no-blink'),
  steps: wantSteps, debugNlp: flag('--debug-nlp'), fullOutput: flag('--full') || flag('--full-output'),
};
const themeArg = (argv.find((a) => a.startsWith('--theme=')) || '').split('=')[1];
const storage = createStorage();
const selectedTheme = themeArg || storage.settings.get('theme', 'neon');
const level = flag('--no-color') ? 0 : theme.detectColorLevel();
const unicode = !flag('--ascii') && theme.detectUnicode();
fmt.setUnicode(unicode);
if (process.stdout.setDefaultEncoding) process.stdout.setDefaultEncoding('utf8');

const ui = theme.createUI({ level, unicode, theme: selectedTheme });
const allModules = router.loadModules();
const savedDisabledModules = storage.settings.get('calcDashboardDisabledModules', []);
const disabledModules = new Set(Array.isArray(savedDisabledModules) ? savedDisabledModules : []);
let registry = allModules.filter((module) => !disabledModules.has(module.file));
if (!registry.length) {
  registry = [...allModules]; // konfigurasi rusak tidak boleh mematikan semua jalur modul.
  storage.settings.set('calcDashboardDisabledModules', []);
}
const ctx = evaluator.createContext({ registry, unicode });
const dashboardDirectory = path.join(os.homedir(), '.zcalc', 'dashboard');
const dashboardMetrics = new DashboardMetrics(dashboardDirectory, { enabled: storage.settings.get('calcDashboardMetricsEnabled', true) !== false });
const pipeline = createPipeline({ context: ctx, storage, metrics: dashboardMetrics });
const langArg = (argv.find((a) => a.startsWith('--lang=')) || '').split('=')[1];
if (langArg) { try { pipeline.setLanguage(langArg, false); } catch (error) { process.stderr.write(`${error.message}\n`); process.exit(2); } }
const aiConfig = new AIConfig(storage, config.get().runtime.dataDir);
const aiBrain = new AIBrain({ config: aiConfig, pipeline, storage, dataDir: config.get().runtime.dataDir, metrics: dashboardMetrics });
const languageFailureLog = new LanguageFailureLog(config.get().runtime.dataDir, storage.settings.get('languageFailureLogging', false) === true);
const savedDisabledTools = storage.settings.get('calcDashboardDisabledTools', []);
if (Array.isArray(savedDisabledTools)) for (const toolName of savedDisabledTools) {
  try { aiBrain.registry.setEnabled(aiBrain.registry.canonicalName(toolName), false); } catch { /* tool yang tidak lagi tersedia diabaikan */ }
}
const angkaArg = (argv.find((a) => a.startsWith('--angka=')) || '').split('=')[1];
locale.set(['id', 'en'].includes(angkaArg) ? angkaArg : storage.settings.get('angka', 'id'));
let lastRun = null;
const anim = new Animator(ui, opts);
const out = (s = '') => process.stdout.write(s + '\n');
let dashboardSessionUser = null;
let dashboardAuthInputMode = false;
let dashboardAuthInputHidden = false;
const dashboard = new CalcDashboard({
  root: __dirname, directory: dashboardDirectory, dataDir: config.get().runtime.dataDir,
  aiConfig, storage, aiBrain, metrics: dashboardMetrics, allModules, moduleRegistry: registry, out,
  paint: (color, text) => ui.paint(color, text),
  getTheme: () => ui.label || selectedTheme,
  setTheme: (name) => { if (!ui.setTheme(name)) return false; rl && rl.setPrompt(promptStr()); return true; },
});

const promptStr = () => ui.paint('primary', ui.g.pi) + ui.paint('secondary', '>') + ' ';

function showHelp() {
  return helpScreen.open({
    stdin: process.stdin,
    stdout: process.stdout,
    readlineInterface: rl || null,
    lines: buildHelpLines(pipeline.registry),
    ui,
    unicode,
    version: VERSION,
    onActiveChange: (stop) => { activeHelpStop = stop; },
  });
}

function handleBatchCommand(input, context = {}) {
  const text = String(input || '').trim();
  if (context.no !== null && context.no !== undefined) return null;
  const mode = text.match(/^mode\s+(deg|rad|derajat|radian)$/i);
  if (mode) {
    const next = /^d/i.test(mode[1]) ? 'deg' : 'rad';
    context.pipeline.setAngleMode(next);
    return { result: `Mode sudut: ${next === 'deg' ? 'derajat (deg)' : 'radian (rad)'}.` };
  }
  const lang = text.match(/^lang(?::|\s+)(id|en)$/i);
  if (lang) {
    const code = lang[1].toLowerCase();
    context.pipeline.setLanguage(code, false);
    return { result: code === 'en' ? 'Language: English.' : 'Bahasa: Indonesia.' };
  }
  if (/^(?:help|bantuan|\?)$/i.test(text)) {
    const lines = buildHelpLines(context.pipeline.registry)
      .map((line) => line && typeof line.text === 'string' ? line.text : '')
      .filter((line) => line.length > 0);
    return { result: lines.join('\n') };
  }
  if (/^(?:exit|quit|keluar)$/i.test(text)) return { result: 'Selesai.', stop: true };
  return null;
}

function showModules() {
  for (const m of pipeline.registry) {
    out(ui.paint('primary', fmt.padEnd(m.file, 18)) + ui.paint('text', m.description));
    for (const f of Object.values(m.formulas || {}).slice(0, 4)) out('    ' + ui.paint('dim', ui.g.dot + ' ' + ctx.t(f)));
  }
}

function showHistory() {
  const rows = storage.history.last(10);
  if (!rows.length) return out(ui.dim('Belum ada riwayat perhitungan.'));
  rows.forEach((h, i) => out(`${ui.paint('secondary', String(i + 1).padStart(2))}  ${h.input}  ${ui.paint('accent', ui.g.arrow + ' ' + h.result)}`));
}

let rl, closing = false, closed = false, busy = false, blinkTimer = null;
let activeEasterEggStop = null, activeHelpStop = null, requestedExitCode = 0;

function banner() {
  return anim.banner().then(() => { out(ui.dim('  Ketik "help" untuk membuka pusat bantuan · "exit" untuk keluar\n')); });
}

async function runEasterEgg(egg = easterEgg) {
  return egg.play({
    stdin: process.stdin,
    stdout: process.stdout,
    readlineInterface: rl || null,
    color: !flag('--no-color') && ui.level > 0,
    unicode,
    onActiveChange: (stop) => { activeEasterEggStop = stop; },
  });
}

function aiText(id, en) { return pipeline.getLanguage() === 'en' ? en : id; }

function printAIError(e) {
  const english = pipeline.getLanguage() === 'en';
  if (e && e.noTool) out(ui.paint('yellow', english
    ? '  AI Brain could not convert this into a calculation. Make sure the problem includes the required values and a clear question, or enter the calculation directly.'
    : '  AI Brain tidak bisa mengubah ini jadi perhitungan. Pastikan soalnya lengkap (ada angka dan pertanyaannya), atau tulis hitungannya langsung.'));
  else out(ui.paint('yellow', `  ${english ? 'AI Brain is unavailable' : 'AI Brain tidak tersedia'}: ${e && e.message}`));
}

let pendingClarification = null; // { original, qa: [{q,a}], question, at } — menyambungkan jawaban pengguna ke pertanyaan AI
let pendingLocalClarification = null; // Klarifikasi deterministik lokal; tidak memanggil AI

/** AI hanya menerjemahkan; hasil & langkah selalu dari engine lokal. Melempar galat bila AI/provider gagal. */
async function translateWithAI(prompt, original, qa = [], fallbackReason = 'unknown_intent') {
  const english = pipeline.getLanguage() === 'en';
  const response = await aiBrain.ask(prompt, { language: pipeline.getLanguage(), fallbackReason });
  if (response.usage && response.usage.totalTokens > 0) {
    out(ui.dim(`  ${english ? 'AI usage' : 'Penggunaan AI'}: ${response.usage.totalTokens} ${english ? 'tokens' : 'token'} · ${response.usage.requests} ${english ? 'requests' : 'request'}`));
  }
  if (response.unsupported !== undefined && response.unsupported !== null) {
    out(ui.paint('yellow', `  ${english ? 'This request is outside Z-CALC\'s calculation capabilities' : 'Soal ini di luar kemampuan Z-CALC'}`) + (response.unsupported ? ui.dim(` — ${response.unsupported}`) : ''));
    out(ui.dim(english
      ? '  Z-CALC evaluates calculations with known values and formulas; it does not prove statements, derive formulas, or answer general explanations. Enter the calculation directly, e.g. "3*cos(pi)".'
      : '  Z-CALC hanya menghitung (angka/rumus yang sudah jelas); tidak membuktikan, menurunkan rumus, atau menjawab uraian. Tulis bagian hitungnya langsung, mis. "3*cos(pi)".'));
    return false;
  }
  if (response.engineError) { // AI translation rejected by the engine: show the original engine error.
    out(ui.dim(`  ${aiText('AI Brain menerjemahkan →', 'AI Brain translated →')} ${response.engineError.input}`));
    await calculate(response.engineError.input, { forceSolve: true, viaAI: true });
    return false;
  }
  if (response.clarification) {
    pendingClarification = { original, qa, question: response.clarification, at: Date.now(), fallbackReason };
    out(ui.paint('primary', english ? '  AI Brain asks: ' : '  AI Brain bertanya: ') + response.clarification);
    out(ui.dim(english ? '  (reply on the next line; AI will not guess missing values)' : '  (jawab langsung di baris berikutnya; AI tidak akan menebak nilainya)'));
    return true;
  }
  let allOk = true;
  for (const item of response.solved) {
    out(ui.dim(`  ${aiText('AI Brain menerjemahkan →', 'AI Brain translated →')} ${item.input}`));
    allOk = (await calculate(item.input, { forceSolve: true, viaAI: true, run: item.run })) && allOk;
  }
  return allOk;
}

/** Satu blok paste dianggap SATU soal bila terlihat seperti soal cerita/uraian berbaris-baris (bukan daftar ekspresi terpisah). */
function looksLikeOneProblem(lines) {
  if (lines.length < 2) return false;
  const words = (t) => (t.match(/\p{L}{3,}/gu) || []).length;
  if (!lines.some(t => words(t) >= 3)) return false;                       // tanpa kalimat: daftar ekspresi biasa
  const continues = lines.slice(0, -1).some(t => !/[.?!]\s*$/.test(t));    // ada baris yang belum selesai (soal terpotong baris)
  const structured = lines.some(t => /^\s*(\(?[a-z0-9]{1,2}[).]|[-•*]|pertanyaan|diketahui|petunjuk)/i.test(t));
  return continues || structured;
}

async function solveBlock(lines) {
  const text = lines.join('\n');
  if (text.length > config.get().limits.inputLength) {
    await anim.error({ title: `Soal melebihi batas ${config.get().limits.inputLength} karakter`, hint: 'Pecah soal menjadi beberapa bagian yang lebih pendek; input tidak dipotong diam-diam.' });
    return false;
  }
  pendingClarification = null;
  pendingLocalClarification = null;
  out(ui.dim(`  ${aiText(`${lines.length} baris terdeteksi sebagai satu soal. Mencoba engine lokal terlebih dahulu…`, `${lines.length} lines detected as one problem. Trying the local engine first…`)}`));
  // Multi-line input mengikuti jalur yang sama: local-first, lalu AI hanya jika
  // pengguna sudah opt-in, menyediakan API key, dan parser lokal benar-benar gagal.
  return calculate(text);
}

async function handleBlock(rawLines) {
  const lines = rawLines.map(l => String(l).trim()).filter(Boolean);
  if (looksLikeOneProblem(lines)) return solveBlock(lines);
  for (const l of rawLines) await handle(l);
}

function writeNlpDebugTrace(line, language = pipeline.getLanguage(), run = null, failure = null) {
  if (!opts.debugNlp) return;
  try {
    const { result, trace } = intentNlp.detectWithTrace(line, { language });
    const extraction = naturalLanguageNlp.analyze(line, { language });
    const stages = [...trace.stages];
    if (extraction) {
      stages.push({
        stage: 'slot_extraction', status: extraction.status,
        extracted: extraction.extracted, missing: extraction.missing,
        ambiguous: extraction.ambiguous, invalidUnits: extraction.invalidUnits,
        confidenceScore: extraction.confidenceScore, confidenceType: extraction.confidenceType,
      });
      stages.push({ stage: 'schema_validation', status: extraction.schema ? 'validated' : 'not_applicable', topic: extraction.topic });
    } else if (result.schema) {
      stages.push({ stage: 'slot_extraction', status: 'delegated_to_domain_module', module: result.schema.module, note: 'Ekstraksi slot khusus modul dijadwalkan pada implementasi domain P5.' });
      stages.push({ stage: 'schema_validation', status: 'validated_at_load', module: result.schema.module });
    } else {
      stages.push({ stage: 'slot_extraction', status: 'not_applicable' });
      stages.push({ stage: 'schema_validation', status: 'not_applicable' });
    }
    stages.push({
      stage: 'solver_execution',
      status: run ? 'completed' : failure ? 'failed' : 'not_run_in_preflight',
      ...(run ? { path: run.path || null, modules: (run.segments || []).map((item) => item.module), verification: run.final?.verification?.status || null } : {}),
      ...(failure ? { errorName: failure.name || 'Error' } : {}),
    });
    const completeTrace = { version: trace.version, stages };
    process.stderr.write(`[Z-CALC NLP TRACE]\n${JSON.stringify(completeTrace, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`[Z-CALC NLP TRACE] gagal membuat trace: ${error.message}\n`);
  }
}

async function calculate(line, opts2 = {}) {
  if (pendingLocalClarification && !opts2.fromLocalClarification) {
    const pending = pendingLocalClarification;
    pendingLocalClarification = null;
    if (Date.now() - pending.at > 120000) {
      out(ui.dim(aiText('  Klarifikasi lokal kedaluwarsa; input diproses sebagai soal baru.', '  Local clarification expired; processing this as a new problem.')));
    } else {
      const resolved = resolveClarification(pending, line, pipeline.getLanguage());
      if (resolved.status === 'cancelled') {
        out(ui.dim(aiText('  Klarifikasi dibatalkan.', '  Clarification cancelled.')));
        return false;
      }
      if (resolved.status === 'retry') {
        pendingLocalClarification = pending;
        out(ui.paint('yellow', resolved.question));
        return false;
      }
      if (resolved.status !== 'resolved') {
        pendingLocalClarification = pending;
        out(ui.paint('yellow', aiText('  Jawaban tidak valid. Coba lagi atau ketik "batal".', '  Invalid reply. Try again or type "cancel".')));
        return false;
      }
      out(ui.dim(aiText('  Melengkapi input berdasarkan jawaban…', '  Completing the input using your answer…')));
      return calculate(resolved.input, { ...opts2, fromLocalClarification: true });
    }
  }
  if (pendingClarification && !opts2.viaAI) {
    const pend = pendingClarification; pendingClarification = null;
    if (Date.now() - pend.at < 120000 && aiConfig.get('enabled') && aiConfig.getKey()) {
      try {
        out(ui.dim(aiText('  Menyambungkan jawabanmu ke pertanyaan AI Brain…', '  Connecting your answer to the AI Brain clarification…')));
        const qa = [...(pend.qa || []), { q: pend.question, a: line }];
        const english = pipeline.getLanguage() === 'en';
        const chain = qa.map((x, i) => english
          ? `Clarification question #${i + 1}: "${x.q}" → User answer: "${x.a}".`
          : `Pertanyaan klarifikasimu #${i + 1}: "${x.q}" → Jawaban pengguna: "${x.a}".`).join(' ');
        const prompt = english
          ? `Original question: "${pend.original}". ${chain} Combine ALL answers above. If the last answer is actually a new complete problem, solve that new problem instead.`
          : `Soal awal: "${pend.original}". ${chain} Gabungkan SEMUA jawaban di atas. Jika jawaban terakhir sebenarnya soal baru yang lengkap, selesaikan soal baru itu.`;
        return await translateWithAI(prompt, pend.original, qa, pend.fallbackReason || 'unknown_intent');
      } catch (aiError) { printAIError(aiError); return false; }
    }
  }
  try {
    const previousForceSolve = pipeline._forceSolve;
    let run;
    try {
      // AI Brain sudah menjalankan dan memverifikasi soal secara lokal.
      // Pakai objek run itu langsung agar engine, history, dan storage tidak
      // dieksekusi dua kali hanya untuk menampilkan animasi.
      if (opts2.run && typeof opts2.run === 'object') run = opts2.run;
      else {
        pipeline._forceSolve = Boolean(opts2.forceSolve);
        run = pipeline.execute(line);
      }
    } finally { pipeline._forceSolve = previousForceSolve; }
    lastRun = run;
    if (opts.debugNlp) writeNlpDebugTrace(line, run.language || pipeline.getLanguage(), run);
    anim.language = run.language || pipeline.getLanguage();
    await anim.play(run, { debug: opts.debug, steps: wantSteps });
    return true;
  } catch (e) {
    if (opts.debugNlp) writeNlpDebugTrace(line, pipeline.getLanguage(), null, e);
    anim.language = pipeline.getLanguage();
    const localClarification = createClarification(e, pipeline.getLanguage());
    if (localClarification && !opts2.viaAI) {
      pendingLocalClarification = { ...localClarification, original: line, at: Date.now() };
      out(ui.paint('primary', `  ${localClarification.question}`));
      out(ui.dim(aiText('  Jawab pertanyaan di atas atau ketik "batal". Tidak ada nilai yang ditebak.', '  Answer the question above or type "cancel". No value will be guessed.')));
      return true;
    }
    const h = guard.humanize(e);
    const wordy = (line.match(/\p{L}{3,}/gu) || []).length >= 2;
    const errorText = String(e && e.message || '');
    const unrecognized = /Saya belum paham input ini|Saya belum paham soal cerita ini/i.test(errorText);
    const naturalLanguage = /\b(tolong|jelaskan|terangkan|uraikan|ceritakan|apa itu|kenapa|mengapa|bagaimana|caranya|bisakah|apakah|berapa|hitung|definisi|maksudnya)\b/i.test(line);
    const unresolvedNaturalLanguage = /Variabel .* belum didefinisikan/i.test(errorText) && naturalLanguage;
    // Kalimat panjang (>=3 kata) yang gagal diparse/dievaluasi sebagai ekspresi juga diserahkan ke AI untuk diterjemahkan.
    const sentence = (line.match(/\p{L}{3,}/gu) || []).length >= 3;
    const sentenceParseFail = sentence && /Karakter tidak dikenal|tidak dapat disederhanakan|belum didefinisikan|Token berlebih|Ekspresi belum lengkap|Kurung|Tanda "=" tidak valid/i.test(errorText);
    const reason = classifyLanguageReason(e, line);
    try { languageFailureLog.record({ input: line, reason, language: pipeline.getLanguage() }); } catch { /* logging opsional tidak boleh mengganggu kalkulasi */ }
    const eligibleForAI = wordy && (unrecognized || unresolvedNaturalLanguage || sentenceParseFail) && !opts2.viaAI;
    if (eligibleForAI && aiConfig.get('enabled')) {
      if (!aiConfig.getKey()) {
        h.hint = aiText('Input belum dipahami engine lokal. Untuk mengaktifkan AI Brain, atur API key dengan: aisetting key (lihat aisetting).', 'The local engine did not understand this input. To enable AI Brain, configure an API key with: aisetting key (see aisetting).');
        await anim.error(h);
        return false;
      }
      out(ui.dim(aiText('  Input belum dikenali secara lokal. Meminta bantuan AI Brain…', '  Input was not recognized locally. Asking AI Brain to translate it…')));
      try {
        return await translateWithAI(line, line, [], reason);
      } catch (aiError) {
        printAIError(aiError);
        out(ui.dim(`  ${h.title}${h.hint ? ` — ${h.hint}` : ''}`));
        return false;
      }
    }
    if (/belum paham|belum didefinisikan/i.test(h.title) && wordy) { const near = examples.suggest(line); h.hint = near ? `Mungkin maksudmu: ${near}   (ketik "contoh" untuk daftar lengkap)` : 'Ketik "contoh" untuk melihat bentuk soal yang dipahami'; }
    await anim.error(h);
    return false;
  }
}

function showAISettings() {
  const c = aiConfig.status();
  const en = pipeline.getLanguage() === 'en';
  out(ui.bold(ui.paint('primary', en ? 'AI Brain settings (aisetting)' : 'Pengaturan AI Brain (aisetting)')));
  out(`  ${en ? 'Status' : 'Status'}: ${c.enabled ? (en ? 'enabled' : 'aktif') : (en ? 'disabled' : 'nonaktif')} · API key: ${c.apiKeyConfigured ? (en ? 'configured' : 'tersimpan') : (en ? 'not configured' : 'belum diatur')}`);
  out(`  Provider: ${c.provider}`);
  out(`  Endpoint: ${c.endpoint}`);
  out(`  Model: ${c.model}`);
  out(`  Timeout: ${c.timeoutMs} ms · Temperature: ${c.temperature} · Max tokens: ${c.maxTokens}`);
  out(`  ${en ? 'Orchestration' : 'Orkestrasi'}: max steps ${c.maxSteps} · max tool calls ${c.maxToolCalls} · metadata logs ${c.logEnabled ? 'on' : 'off'}`);
  out(ui.dim(en ? '\nConfiguration commands:' : '\nPerintah pengaturan:'));
  out('  aisetting provider <openrouter|openai|nvidia|openai-compatible|custom>');
  out('  aisetting endpoint <URL_CHAT_COMPLETIONS>');
  out('  aisetting model <MODEL_ID>');
  out('  aisetting key            input API key secara tersembunyi');
  out('  aisetting key clear      hapus API key lokal');
  out('  aisetting timeout <1000-300000>');
  out('  aisetting temperature <0-2>  |  aisetting max_tokens <64-16000>');
  out('  aisetting max_steps <1-20>  |  aisetting max_tool_calls <1-50>');
  out(`  aisetting logs on|off (${en ? 'metadata only' : 'metadata saja'})  |  aisetting on|off`);
  out(ui.dim(en
    ? '\nQuick commands: doctor · ai status · ai test · ai logs · ai models · ai on · ai off · failures status|on|off|list|clear'
    : '\nPerintah cepat: doctor · ai status · ai test · ai logs · ai models · ai on · ai off · failures status|on|off|list|clear'));
}

async function handleAISetting(line) {
  const en = pipeline.getLanguage() === 'en';
  const m = line.match(/^aisetting(?:\s+(\S+)(?:\s+([\s\S]+))?)?$/i);
  if (!m || !m[1]) return showAISettings();
  const key = m[1].toLowerCase(), value = (m[2] || '').trim();
  if (key === 'key') {
    if (value.toLowerCase() === 'clear') { aiConfig.clearKey(); return out(ui.paint('accent', en ? 'Local API key cleared.' : 'API key lokal dihapus.')); }
    if (value) {
      out(ui.paint('yellow', en
        ? 'Inline API keys are disabled because command arguments may be visible in process listings and terminal history. Run `aisetting key` and enter the key at the hidden prompt.'
        : 'API key inline dinonaktifkan karena argumen perintah dapat terlihat di daftar proses dan riwayat terminal. Jalankan `aisetting key`, lalu masukkan key pada prompt tersembunyi.'));
      return false;
    }
    try {
      const secret = await askDashboardInput(en ? 'π> API key (hidden): ' : 'π> API key (tersembunyi): ', true);
      if (!secret || !secret.trim()) throw new Error(en ? 'API key cannot be empty.' : 'API key tidak boleh kosong.');
      aiConfig.setKey(secret.trim());
      return out(ui.paint('accent', en ? 'API key saved in local storage with restricted file permissions.' : 'API key tersimpan di penyimpanan lokal dengan izin file terbatas.'));
    } catch (e) { out(ui.paint('yellow', e.message)); return false; }
  }
  if (key === 'on' || key === 'off') {
    aiConfig.set('enabled', key === 'on');
    return out(ui.paint('accent', en ? `AI Brain ${key === 'on' ? 'enabled' : 'disabled'}.` : `AI Brain ${key === 'on' ? 'diaktifkan' : 'dinonaktifkan'}.`));
  }
  if (key === 'logs') {
    if (!['on', 'off'].includes(value.toLowerCase())) return out(en
      ? `AI logs are currently ${aiConfig.get('logEnabled') ? 'on' : 'off'}. Use aisetting logs on|off.`
      : `Log AI saat ini: ${aiConfig.get('logEnabled') ? 'on' : 'off'}. Gunakan aisetting logs on|off.`);
    aiConfig.set('logEnabled', value.toLowerCase() === 'on');
    return out(ui.paint('accent', en ? `AI metadata logs ${value.toLowerCase()}.` : `Log AI ${value.toLowerCase()}.`));
  }
  const map = { provider: 'provider', endpoint: 'endpoint', model: 'model', timeout: 'timeoutMs', temperature: 'temperature', max_tokens: 'maxTokens', max_steps: 'maxSteps', max_tool_calls: 'maxToolCalls' };
  if (!map[key] || !value) return out(en ? 'Unknown setting or empty value. Type aisetting for help.' : 'Pengaturan tidak dikenal atau nilainya kosong. Ketik aisetting untuk bantuan.');
  const numeric = ['timeoutMs', 'temperature', 'maxTokens', 'maxSteps', 'maxToolCalls'].includes(map[key]);
  const parsed = numeric ? Number(value) : value;
  try { aiConfig.set(map[key], parsed); return out(ui.paint('accent', en ? `${key} updated.` : `${key} diperbarui.`)); }
  catch (e) { return out(ui.paint('yellow', e.message)); }
}

async function handleDoctor(offline) {
  const en = pipeline.getLanguage() === 'en';
  out(ui.bold(ui.paint('primary', `Z-CALC Doctor${offline ? ' (offline)' : ''}`)));
  if (!offline) out(ui.dim(en ? '  Testing provider connectivity and tool calling…' : '  Menguji koneksi & tool calling ke provider…'));
  const rows = await runDoctor({ config: aiConfig, brain: aiBrain, storage, dataDir: config.get().runtime.dataDir, offline, version: VERSION });
  const mark = { ok: ui.paint('accent', '✔'), warn: ui.paint('yellow', '⚠'), fail: ui.paint('yellow', '✖'), info: ui.dim('•') };
  rows.forEach(r => out(`  ${mark[r.status]} ${r.label}${r.detail ? ui.dim(' — ' + r.detail) : ''}`));
  const fails = rows.filter(r => r.status === 'fail').length, warns = rows.filter(r => r.status === 'warn').length;
  out(fails
    ? ui.paint('yellow', en ? `\n${fails} issue(s) need attention, ${warns} warning(s).` : `\n${fails} masalah perlu diperbaiki, ${warns} peringatan.`)
    : ui.paint('accent', en ? `\nHealthy${warns ? ` (${warns} warning(s))` : ''}.` : `\nSehat${warns ? ` (${warns} peringatan)` : ''}.`));
}

async function handleHashCommand(line) {
  const match = String(line).trim().match(/^hash(?:\s+([\s\S]*))?$/i);
  try {
    const result = await executeHashCommand(match ? match[1] : '');
    if (result.kind === 'help') {
      out('Perintah hash (offline, tanpa dependensi):');
      out('  hash text "teks"                         hash teks dengan SHA-256');
      out('  hash text "teks" --alg sha512           pilih algoritma lain');
      out('  hash file "path file"                    hash file secara streaming');
      out('  hash verify "path file" sha256:<digest>  verifikasi checksum file');
      out('  hash algorithms                          daftar algoritma aman yang tersedia');
      return true;
    }
    if (result.kind === 'algorithms') {
      out(`Algoritma tersedia: ${result.algorithms.join(', ')}`);
      out('SHA-1 dan MD5 sengaja tidak disediakan untuk checksum keamanan.');
      return true;
    }
    if (result.kind === 'verify') {
      out(result.valid
        ? ui.paint('accent', 'CHECKSUM VALID')
        : ui.paint('yellow', 'CHECKSUM TIDAK COCOK'));
      out(`  File: ${result.filePath}`);
      out(`  Expected: ${result.expected}`);
      return result.valid;
    }
    out(`${result.algorithm.toUpperCase()} · ${result.bytes} byte`);
    if (result.filePath) out(`File: ${result.filePath}`);
    out(result.digest);
    return true;
  } catch (error) {
    out(ui.paint('yellow', `Hash error: ${error && error.message ? error.message : error}`));
    return false;
  }
}

async function handleGuardianCommand(line) {
  const match = String(line).trim().match(/^guardian(?:\s+([\s\S]*))?$/i);
  try {
    const result = await executeGuardianCommand(match ? match[1] : '');
    if (result.kind === 'help') {
      out('Integrity Guardian (SHA-256 + tanda tangan Ed25519):');
      out('  guardian init       buat pasangan kunci dan baseline pertama');
      out('  guardian keygen     buat kunci baru tanpa menimpa kunci lama');
      out('  guardian baseline   perbarui baseline setelah update tepercaya');
      out('  guardian verify     periksa perubahan, file hilang, dan file baru');
      out('  guardian status     lihat status + validitas baseline');
      out('  guardian restore-manifest pulihkan manifest dari trusted head eksternal');
      out('  guardian watch      pantau perubahan berkala; Ctrl+C untuk berhenti');
      out('  guardian verify --json  keluarkan hasil verifikasi JSON');
      out('  Opsi: --root "folder proyek" --key-dir "folder kunci di luar proyek" --interval 5 --json');
      out('  Kunci privat disimpan di luar proyek; jangan membagikannya.');
      return true;
    }
    if (result.kind === 'init') {
      out(ui.paint('accent', 'INTEGRITY GUARDIAN SIAP'));
      out(`  Baseline: ${result.entryCount} file · Z-CALC ${result.productVersion}`);
      out(`  Manifest: ${result.manifestPath}`);
      out(`  Trusted head: ${result.trustedHeadPath}`);
      out(`  Generasi: ${result.generation}`);
      out(`  Kunci publik: ${result.publicKeyPath}`);
      out(`  Kunci privat: ${result.privateKeyPath}`);
      out(`  Fingerprint: ${result.fingerprint}`);
      out('  Simpan backup kunci privat secara aman. Jangan letakkan di folder proyek.');
      return true;
    }
    if (result.kind === 'keygen') {
      out(ui.paint('accent', 'KUNCI ED25519 BERHASIL DIBUAT'));
      out(`  Private: ${result.privateKeyPath}`);
      out(`  Public: ${result.publicKeyPath}`);
      out(`  Fingerprint SHA-256: ${result.fingerprint}`);
      return true;
    }
    if (result.kind === 'baseline') {
      out(ui.paint('accent', 'BASELINE DIPERBARUI'));
      out(`  File: ${result.entryCount} · Versi: ${result.productVersion} · Generasi: ${result.generation}`);
      out(`  Manifest: ${result.manifestPath}`);
      out(`  Trusted head: ${result.trustedHeadPath}`);
      out(`  Fingerprint: ${result.fingerprint}`);
      return true;
    }
    if (result.kind === 'status') {
      if (!result.initialized) {
        out(ui.paint('yellow', 'Integrity Guardian belum diinisialisasi. Jalankan: guardian init'));
        return false;
      }
      out(ui.bold('Integrity Guardian Status'));
      out(`  Trust status: ${result.trustStatus}`);
      out(`  Baseline valid: ${result.valid ? 'YES' : 'NO'}`);
      out(`  Rollback protection: ${result.rollbackProtection ? 'ON' : 'LEGACY / OFF'}`);
      if (result.reason) out(`  Detail: ${result.reason}`);
      out(`  File baseline: ${result.entryCount}`);
      out(`  Versi: ${result.productVersion}`);
      out(`  Dibuat: ${result.createdAt}`);
      out(`  Manifest: ${result.manifestPath}`);
      out(`  Fingerprint: ${result.fingerprint}`);
      return result.valid;
    }
    if (result.kind === 'restore-manifest') {
      out(ui.paint('accent', 'TRUSTED MANIFEST DIPULIHKAN'));
      out(`  Manifest: ${result.manifestPath}`);
      out(`  Generasi: ${result.generation}`);
      out('  Catatan: source code tidak diubah. Jalankan guardian verify untuk memeriksa file proyek.');
      return true;
    }
    if (result.kind === 'watch') {
      const intervalMs = (result.options.interval || 5) * 1000;
      let stopped = false;
      let sleepTimer = null;
      let wakeSleep = null;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
        if (wakeSleep) { const wake = wakeSleep; wakeSleep = null; wake(); }
      };
      // Pasang handler sebelum mengumumkan status aktif. Parent/test runner dapat
      // mengirim SIGINT segera setelah menerima baris startup dari stdout.
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      out(`Guardian watch aktif · interval ${intervalMs / 1000} detik · Ctrl+C untuk berhenti.`);
      try {
        while (!stopped) {
          const check = await Guardian.verifyBaseline(result.options);
          const stamp = new Date().toISOString();
          out(`${stamp} · ${check.status}${check.reason ? ` · ${check.reason}` : ''}`);
          if (check.status === 'MODIFIED') {
            for (const item of check.changed.slice(0, 10)) out(`  MODIFIED ${item.path}`);
            for (const item of check.missing.slice(0, 10)) out(`  MISSING ${item}`);
            for (const item of check.added.slice(0, 10)) out(`  ADDED ${item}`);
          }
          if (stopped) break;
          await new Promise((resolve) => {
            wakeSleep = resolve;
            sleepTimer = setTimeout(() => { sleepTimer = null; wakeSleep = null; resolve(); }, intervalMs);
          });
        }
      } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); }
      out('Guardian watch dihentikan.');
      return true;
    }
    if (result.kind === 'verify') {
      if (result.json) { out(JSON.stringify(result, null, 2)); return result.valid; }
      if (result.status === 'ROLLBACK_DETECTED') {
        out(ui.paint('yellow', 'ROLLBACK / MANIFEST TAMPERING TERDETEKSI'));
        out(`  Alasan: ${result.reason}`);
        out('  Jalankan guardian restore-manifest untuk memulihkan salinan manifest tepercaya, lalu guardian verify.');
        return false;
      }
      if (result.status === 'INVALID_SIGNATURE') {
        out(ui.paint('yellow', 'TANDA TANGAN / TRUST KEY TIDAK VALID'));
        out(`  Alasan: ${result.reason}`);
        return false;
      }
      if (result.valid) {
        out(ui.paint('accent', 'INTEGRITY VALID'));
        out(`  ${result.verifiedCount}/${result.expectedCount} file cocok dengan baseline.`);
        out(`  Dibuat: ${result.createdAt} · Versi: ${result.productVersion} · Generasi: ${result.generation}`);
        out(`  Rollback protection: ${result.rollbackProtection ? 'ON' : 'OFF (legacy)'}`);
        return true;
      }
      out(ui.paint('yellow', 'PERUBAHAN TERDETEKSI'));
      out(`  Cocok: ${result.verifiedCount}/${result.expectedCount} · File saat ini: ${result.currentCount}`);
      for (const item of result.changed.slice(0, 20)) out(`  MODIFIED  ${item.path}`);
      for (const item of result.missing.slice(0, 20)) out(`  MISSING   ${item}`);
      for (const item of result.added.slice(0, 20)) out(`  ADDED     ${item}`);
      const extra = Math.max(0, result.changed.length - 20) + Math.max(0, result.missing.length - 20) + Math.max(0, result.added.length - 20);
      if (extra) out(`  … ${extra} temuan lain tidak ditampilkan.`);
      out('  Jangan perbarui baseline sebelum perubahan ditinjau.');
      return false;
    }
    return false;
  } catch (error) {
    out(ui.paint('yellow', `Guardian error: ${error && error.message ? error.message : error}`));
    return false;
  }
}

async function handleAICommand(line) {
  const en = pipeline.getLanguage() === 'en';
  const parts = line.trim().split(/\s+/);
  const action = (parts[1] || 'status').toLowerCase();
  if (action === 'on' || action === 'off') { aiConfig.set('enabled', action === 'on'); return out(ui.paint('accent', en ? `AI Brain ${action === 'on' ? 'enabled' : 'disabled'}.` : `AI Brain ${action === 'on' ? 'diaktifkan' : 'dinonaktifkan'}.`)); }
  if (action === 'status') return showAISettings();
  if (action === 'doctor' || action === 'dokter') return handleDoctor((parts[2] || '').toLowerCase() === 'offline');
  if (action === 'models') {
    out(`${en ? 'Active provider' : 'Provider aktif'}: ${aiConfig.get('provider')} · ${en ? 'active model' : 'model aktif'}: ${aiConfig.get('model')}`);
    out(en
      ? 'Model IDs must match the provider catalog. Check current availability and tool-calling support in the provider catalog.'
      : 'Model ID mengikuti katalog provider. Periksa ketersediaan dan dukungan tool calling di katalog provider.');
    return;
  }
  if (action === 'logs') {
    if ((parts[2] || '').toLowerCase() === 'clear') { aiBrain.logger.clear(); return out(ui.paint('accent', en ? 'AI logs cleared.' : 'Log AI dihapus.')); }
    const rows = aiBrain.logger.list().slice(-10);
    if (!rows.length) return out(ui.dim(en ? 'No AI logs yet.' : 'Belum ada log AI.'));
    rows.forEach((r, i) => out(`${i + 1}. ${r.timestamp} · ${r.ok ? 'OK' : (en ? 'FAILED' : 'GAGAL')} · ${r.provider}/${r.model} · tools: ${(r.tools || []).join(', ') || '-'}${r.usage && r.usage.totalTokens ? ` · ${r.usage.totalTokens} ${en ? 'tokens' : 'token'}` : ''}${r.error ? ` · ${r.error}` : ''}`));
    return;
  }
  if (action === 'test') {
    if (!aiConfig.getKey()) return out(ui.paint('yellow', en ? 'API key is not configured. Run aisetting key.' : 'API key belum diatur. Jalankan aisetting key.'));
    out(ui.dim(en ? 'Testing provider connection…' : 'Menguji koneksi provider…'));
    try { const result = await aiBrain.test(); return out(ui.paint('accent', en ? `Connection successful: ${result || 'provider responded.'}` : `Koneksi berhasil: ${result || 'provider merespons.'}`)); }
    catch (e) { return out(ui.paint('yellow', en ? `AI test failed: ${e.message}` : `Tes AI gagal: ${e.message}`)); }
  }
  return out(en ? 'Commands: ai status|test|doctor|models|logs [clear]|on|off' : 'Perintah: ai status|test|doctor|models|logs [clear]|on|off');
}

function handleFailureLogCommand(line) {
  const en = pipeline.getLanguage() === 'en';
  const action = (String(line).trim().split(/\s+/)[1] || 'status').toLowerCase();
  if (action === 'on') {
    languageFailureLog.setEnabled(true);
    storage.settings.set('languageFailureLogging', true);
    out(ui.paint('accent', en ? 'Local failed-input logging enabled. Up to 200 examples are stored on this device.' : 'Pencatatan input gagal lokal diaktifkan. Maksimal 200 contoh disimpan di perangkat ini.'));
    out(ui.dim(en ? 'Examples may contain personal details. Use failures off to stop or failures clear to delete them.' : 'Contoh dapat berisi informasi pribadi. Gunakan failures off untuk berhenti atau failures clear untuk menghapusnya.'));
    return true;
  }
  if (action === 'off') {
    languageFailureLog.setEnabled(false);
    storage.settings.set('languageFailureLogging', false);
    return out(ui.paint('accent', en ? 'Local failed-input logging disabled. Existing entries were kept.' : 'Pencatatan input gagal lokal dinonaktifkan. Catatan lama tetap disimpan.'));
  }
  if (action === 'clear') {
    languageFailureLog.clear();
    return out(ui.paint('accent', en ? 'Local failed-input log cleared.' : 'Log input gagal lokal dihapus.'));
  }
  if (action === 'list') {
    const rows = languageFailureLog.list(10);
    if (!rows.length) return out(ui.dim(en ? 'No saved failed inputs.' : 'Belum ada input gagal yang tersimpan.'));
    rows.forEach((row, index) => out(`${index + 1}. ${row.timestamp} · ${row.reason} · ${row.input}`));
    return true;
  }
  if (action !== 'status') return out(en ? 'Usage: failures status|on|off|list|clear' : 'Pemakaian: failures status|on|off|list|clear');
  out(`${en ? 'Local failure log' : 'Log kegagalan lokal'}: ${languageFailureLog.enabled ? (en ? 'ON' : 'AKTIF') : (en ? 'OFF' : 'NONAKTIF')}`);
  out(ui.dim(en ? 'OFF by default. ON stores up to 200 input examples locally; no examples are uploaded.' : 'Nonaktif secara default. ON menyimpan maksimal 200 contoh input secara lokal; tidak ada contoh yang diunggah.'));
  return true;
}

function handleLanguageCommand(line) {
  const match = String(line).trim().match(/^lang(?:(?::|\s+)([a-z-]+))?$/i);
  const value = match && match[1] ? match[1].toLowerCase() : '';
  if (!value) {
    const active = pipeline.getLanguage();
    return out(ui.paint('accent', active === 'en' ? 'Active language router: English (router.en.js).' : 'Router bahasa aktif: Indonesia (router.id.js).') + ui.dim(' Use lang:id or lang:en to switch.'));
  }
  if (value === 'info') {
    const active = pipeline.getLanguage();
    out(ui.bold(ui.paint('primary', 'Language Routing')));
    out(`  Active router: ${active === 'en' ? 'router.en.js (English)' : 'router.id.js (Bahasa Indonesia)'}`);
    out(`  Calculation engine: shared local engine`);
    out(`  Number format: ${locale.get()} (controlled separately by angka id|en)`);
    out(`  AI Brain: ${aiConfig.get('enabled') ? 'enabled' : 'disabled'} (optional)`);
    return;
  }
  if (value === 'reset') {
    pipeline.setLanguage('id', true);
    return out(ui.paint('accent', 'Language router reset to Indonesian (id).'));
  }
  try {
    const active = pipeline.setLanguage(value, true);
    out(ui.paint('accent', active === 'en' ? 'English router enabled and saved (router.en.js).' : 'Router bahasa Indonesia diaktifkan dan disimpan (router.id.js).'));
    out(ui.dim(active === 'en' ? 'Use English phrasing for natural-language input. Number formatting remains controlled by angka id|en.' : 'Gunakan bahasa Indonesia untuk input kalimat. Format angka tetap diatur terpisah melalui angka id|en.'));
  } catch (error) {
    out(ui.paint('yellow', `${error.message} · Use lang:id or lang:en.`));
  }
}

function askDashboardInput(prompt, hidden = false) {
  if (!rl || !process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.reject(new Error('Prompt ini memerlukan terminal interaktif (TTY).'));
  }
  return new Promise((resolve, reject) => {
    dashboardAuthInputMode = true;
    dashboardAuthInputHidden = hidden;
    rl.resume();
    let originalWriter = null;
    if (hidden) {
      // Keep the prompt visible while suppressing readline's terminal echo.
      originalWriter = rl._writeToOutput;
      rl._writeToOutput = () => {};
      process.stdout.write(prompt);
    }
    const finish = (answer) => {
      if (hidden && originalWriter) {
        rl._writeToOutput = originalWriter;
        process.stdout.write('\n');
      }
      dashboardAuthInputMode = false;
      dashboardAuthInputHidden = false;
      resolve(answer);
    };
    try { rl.question(hidden ? '' : prompt, finish); }
    catch (error) {
      if (hidden && originalWriter) rl._writeToOutput = originalWriter;
      dashboardAuthInputMode = false;
      dashboardAuthInputHidden = false;
      reject(error);
    }
  });
}

function requireDashboardSession() {
  if (dashboardSessionUser) return true;
  out(ui.paint('yellow', 'Akses ditolak. Jalankan: calc-dashboard login'));
  return false;
}

async function handleDashboardAccountCommand(line) {
  const username = line.match(/^setusn\s*:\s*(["'])([^"']{1,64})\1$/i);
  if (username) {
    try {
      const state = dashboard.auth.status();
      if (state.configured && !dashboardSessionUser) {
        out(ui.paint('yellow', 'Akun sudah aktif. Login ke Calc Dashboard sebelum mengganti username.'));
        return false;
      }
      const saved = await dashboard.auth.setUsername(username[2], { allowReplace: Boolean(dashboardSessionUser) });
      dashboard.audit.add('account.username-set', { username: saved });
      out(ui.paint('accent', `${saved} disimpan / Name saved`));
      return true;
    } catch (error) { out(ui.paint('yellow', error.message)); return false; }
  }

  if (/^setpw(?:\s*:|$)/i.test(line)) {
    try {
      if (/^setpw\s*:/i.test(line)) throw new Error('Password inline sudah dinonaktifkan. Gunakan `setpw` agar input tidak tampil di terminal.');
      const state = dashboard.auth.status();
      if (state.configured && !dashboardSessionUser) {
        out(ui.paint('yellow', 'Akun sudah aktif. Login ke Calc Dashboard sebelum mengganti password.'));
        return false;
      }
      const password = await askDashboardInput('π> New dashboard password: ', true);
      const confirm = await askDashboardInput('π> Confirm password: ', true);
      if (password !== confirm) {
        out(ui.paint('yellow', 'Password tidak cocok. Tidak ada perubahan yang disimpan.'));
        return false;
      }
      await dashboard.auth.setPassword(password, { allowReplace: Boolean(dashboardSessionUser) });
      dashboard.audit.add('account.password-set', { status: 'saved' });
      out(ui.paint('accent', 'password saved'));
      return true;
    } catch (error) { out(ui.paint('yellow', error.message)); return false; }
  }
  return null;
}


async function runFirstRunSetup() {
  if (!rl || !process.stdin.isTTY || !process.stdout.isTTY) {
    out('First-run setup tersedia pada terminal interaktif. Jalankan `setup` saat mode π>.');
    return false;
  }
  const ask = async (label, fallback, allowed) => {
    for (;;) {
      const answer = (await askDashboardInput(`${label} [${fallback}]: `, false)).trim().toLowerCase();
      if (/^(?:exit|quit|keluar)$/.test(answer)) { out('Setup dibatalkan. Sampai jumpa!'); process.exit(0); }
      if (!answer) return fallback;
      if (!allowed || allowed.includes(answer)) return answer;
      out(`Pilihan tidak valid. Gunakan: ${allowed.join(', ')}.`);
    }
  };
  out('');
  out(ui.paint('primary', 'Z-CALC // FIRST-RUN SETUP'));
  out('Atur preferensi awal. Tekan Enter untuk memakai nilai dalam tanda kurung.');
  try {
    const language = await ask('Bahasa aplikasi (id/en)', pipeline.getLanguage(), ['id', 'en']);
    const numberFormat = await ask('Format angka (id/en)', locale.get(), ['id', 'en']);
    const angle = await ask('Mode sudut (deg/rad)', pipeline.angleMode, ['deg', 'rad']);
    const currentTheme = ui.label || 'neon';
    const selected = await ask('Tema (neon/matrix/sunset/mono/halloween/christmas)', currentTheme, ['neon', 'matrix', 'sunset', 'mono', 'halloween', 'christmas']);

    pipeline.setLanguage(language, true);
    locale.set(numberFormat);
    storage.settings.set('angka', numberFormat);
    pipeline.setAngleMode(angle);
    if (!ui.setTheme(selected)) throw new Error(`Tema tidak bisa diterapkan: ${selected}`);
    storage.settings.set('theme', selected);
    storage.settings.set('firstRunComplete', true);
    storage.settings.set('firstRunCompletedAt', new Date().toISOString());
    if (rl) rl.setPrompt(promptStr());
    out(ui.paint('accent', 'Setup selesai. AI Brain tetap opsional dan dapat diatur melalui `ai` / `aisetting`.'));
    out('');
    return true;
  } catch (error) {
    out(ui.paint('yellow', `Setup belum selesai: ${error.message}`));
    return false;
  }
}

async function handleCalcDashboard(line) {
  let tokens;
  try { tokens = tokenizeGuardianArgs(String(line).trim().replace(/^calc-dashboard\s*/i, '')); }
  catch (error) { out(ui.paint('yellow', error.message)); return false; }
  const action = (tokens.shift() || 'status').toLowerCase();
  if (['help', '-h', '--help'].includes(action)) {
    out(ui.paint('primary', 'CALC DASHBOARD // CLI CONTROL CENTER'));
    out('  setusn:"nama"                 simpan username');
    out('  setpw                         input password tersembunyi; inline dinonaktifkan');
    out('  calc-dashboard login          autentikasi dan buka dashboard');
    out('  node index.js calc-dashboard tui  buka Interactive TUI Dashboard (TTY)');
    out('  calc-dashboard status         ringkasan Core/Modules/AI/Storage/Plugin');
    out('  calc-dashboard settings       lihat konfigurasi dan opsi pengaturan');
    out('  calc-dashboard set <key> <v>  ubah pengaturan');
    out('  calc-dashboard security       lihat security event log');
    out('  calc-dashboard backup create|list|verify <id>');
    out('  calc-dashboard doctor [--full] diagnostik runtime dan subsistem');
    out('  calc-dashboard data backup|list|export <file>');
    out('  calc-dashboard data verify|preview <file>');
    out('  calc-dashboard data restore <file> --confirm [--merge]');
    out('  calc-dashboard watch [2-3600] pemantauan berkala');
    out('  calc-dashboard logout');
    return true;
  }
  if (action === 'tui') {
    out(ui.paint('yellow', 'TUI berjalan sebagai mode terminal terpisah. Jalankan dari shell: node index.js calc-dashboard tui'));
    return false;
  }
  if (action === 'login') {
    try {
      const account = dashboard.auth.status();
      if (!account.configured) {
        out(ui.paint('yellow', 'Akun belum siap. Atur dahulu: setusn:"nama" lalu setpw.'));
        return false;
      }
      const username = await askDashboardInput('π> Username: ', false);
      const password = await askDashboardInput('π> Password: ', true);
      const result = await dashboard.auth.verify(username, password);
      if (!result.ok) {
        dashboard.audit.add('auth.login-failed', { status: result.reason || 'invalid' });
        out(ui.paint('yellow', result.reason === 'locked'
          ? `Login dikunci sementara. Coba lagi dalam ${Math.ceil((result.retryAfterMs || 0) / 1000)} detik.`
          : 'Username atau password salah.'));
        return false;
      }
      dashboardSessionUser = result.username;
      dashboard.audit.add('auth.login-success', { username: result.username, status: 'ok' });
      await dashboard.overview(dashboardSessionUser);
      return true;
    } catch (error) { out(ui.paint('yellow', error.message)); return false; }
  }
  if (action === 'logout') {
    if (!requireDashboardSession()) return false;
    dashboard.audit.add('auth.logout', { username: dashboardSessionUser, status: 'ok' });
    dashboardSessionUser = null;
    out(ui.paint('accent', 'Calc Dashboard logged out.'));
    return true;
  }
  if (!requireDashboardSession()) return false;

  try {
    if (action === 'status' || action === 'open' || action === 'dashboard') {
      await dashboard.overview(dashboardSessionUser);
      return true;
    }
    if (action === 'settings') { dashboard.showSettings(); return true; }
    if (action === 'security') { dashboard.showSecurity(Number(tokens[0] || 20)); return true; }
    if (action === 'set') {
      const key = tokens.shift();
      const value = tokens.join(' ');
      out(ui.paint('accent', dashboard.setSetting(key, value)));
      return true;
    }
    if (action === 'backup') {
      const result = dashboard.backup((tokens.shift() || '').toLowerCase(), tokens.shift());
      if (Array.isArray(result)) {
        if (!result.length) out('Belum ada trusted backup.');
        for (const item of result) out(`  ${item.id} · ${item.fileCount} file · ${item.createdAt || 'manifest invalid'}`);
      } else if (result.status) {
        out(ui.paint(result.valid ? 'accent' : 'yellow', `Backup ${result.id}: ${result.status}`));
        out(`  Files: ${result.fileCount || 0} · Changed: ${result.changed.length} · Missing: ${result.missing.length} · Added: ${result.added.length}`);
      } else {
        out(ui.paint('accent', `Trusted backup dibuat: ${result.id}`));
        out(`  ${result.fileCount} file · ${result.totalBytes} byte · ${result.directory}`);
      }
      return true;
    }
    if (action === 'doctor') {
      await dashboard.doctor({ full: tokens.includes('--full') });
      return true;
    }
    if (action === 'data') {
      const operation = (tokens.shift() || '').toLowerCase();
      const flags = new Set(tokens.filter((token) => token.startsWith('--')));
      const file = tokens.find((token) => !token.startsWith('--'));
      const result = dashboard.dataBackup(operation, file, {
        confirm: flags.has('--confirm'),
        merge: flags.has('--merge'),
      });
      if (Array.isArray(result)) {
        if (!result.length) out('Belum ada user-data backup.');
        for (const item of result) out(`  ${item.file} · ${item.createdAt || 'invalid'}${item.counts ? ` · history ${item.counts.history}, variables ${item.counts.variables}` : ''}`);
      } else if (operation === 'preview') {
        out(ui.paint('primary', 'USER-DATA BACKUP PREVIEW'));
        out(`  File: ${result.file}`);
        out(`  Created: ${result.createdAt} · Source version: ${result.appVersion || 'unknown'}`);
        out(`  Records: history ${result.counts.history}, variables ${result.counts.variables}, settings ${result.counts.settings}, session ${result.counts.sessionKeys}`);
        out(`  Language: ${result.language} · Number format: ${result.numberFormat}`);
        out(`  Setting keys: ${result.settingKeys.join(', ') || '-'}`);
        out('  API keys and password-like fields are excluded from portable backups.');
      } else if (operation === 'verify') {
        out(ui.paint(result.valid ? 'accent' : 'yellow', `User-data backup: ${result.status}`));
        out(`  ${result.file} · ${result.createdAt} · history ${result.counts.history} · variables ${result.counts.variables}`);
      } else if (operation === 'restore' || operation === 'import') {
        out(ui.paint('accent', 'User data restored.'));
        out(`  Source: ${result.file}`);
        out(`  Rollback snapshot: ${result.rollbackFile}`);
        out(`  Mode: ${result.merge ? 'merge' : 'replace'} · history ${result.counts.history} · variables ${result.counts.variables}`);
      } else {
        out(ui.paint('accent', `User-data backup saved: ${result.file}`));
        out(`  ${result.bytes} bytes · history ${result.counts.history} · variables ${result.counts.variables} · settings ${result.counts.settings}`);
      }
      return true;
    }
    if (action === 'watch') {
      const interval = tokens[0] || storage.settings.get('calcDashboardGuardianInterval', 5);
      await dashboard.watch(interval, (message) => out(message));
      return true;
    }
    out(ui.paint('yellow', 'Subcommand tidak dikenal. Ketik calc-dashboard help.'));
    return false;
  } catch (error) {
    out(ui.paint('yellow', `Calc Dashboard: ${error.message}`));
    return false;
  }
}

async function handle(raw, argvTokens) {
  const inputLimit = config.get().limits.inputLength;
  const line = guard.sanitize(raw, inputLimit + 1), low = line.toLowerCase();
  if (!line) return;
  if (/^(?:setup|first-run|first-run-setup)$/i.test(line)) return runFirstRunSetup();
  if (line.length > inputLimit) {
    await anim.error({ title: `Input melebihi batas ${inputLimit} karakter`, hint: 'Pecah perhitungan menjadi beberapa langkah yang lebih pendek.' });
    return false;
  }
  if (easterEgg.isTrigger(line)) return runEasterEgg();
  if (snowEgg.isTrigger(line)) return runEasterEgg(snowEgg);
  if (memoryEgg.isTrigger(line)) return runEasterEgg(memoryEgg);
  if (/^setusn\s*:/i.test(line) || /^setpw(?:\s*:|$)/i.test(line)) return handleDashboardAccountCommand(line);
  if (/^calc-dashboard(?:\s|$)/i.test(line)) return handleCalcDashboard(line);
  if (['exit', 'quit', 'keluar'].includes(low)) { rl.close(); return; }
  if (/^hash(?:\s|$)/i.test(line)) return handleHashCommand(line);
  if (/^guardian(?:\s|$)/i.test(line)) return handleGuardianCommand(line);
  const dr = low.match(/^(?:doctor|dokter)(?:\s+(offline))?$/);
  if (dr) return handleDoctor(Boolean(dr[1]));
  if (/^lang(?::|\s|$)/i.test(line)) return handleLanguageCommand(line);
  if (/^aisetting(?:\s|$)/i.test(line)) return handleAISetting(line);
  if (/^failures(?:\s|$)/i.test(line)) return handleFailureLogCommand(line);
  if (/^ai(?:\s|$)/i.test(line)) return handleAICommand(line);
  if (low === 'help' || low === '?' || low === 'bantuan') return showHelp();
  if (low === 'modules' || low === 'modul') return showModules();
  if (low === 'contoh' || low === 'examples') return showHelp();
  const angka = low.match(/^angka(?:\s+(id|en))?$/);
  if (angka) {
    if (!angka[1]) return out(ui.paint('accent', `Format angka: ${locale.get() === 'id' ? 'Indonesia (24.000 dan 2,5)' : 'internasional (24,000 dan 2.5)'}.`));
    locale.set(angka[1]); storage.settings.set('angka', angka[1]);
    return out(ui.paint('accent', `Format angka: ${angka[1] === 'id' ? 'Indonesia (24.000 dan 2,5)' : 'internasional (24,000 dan 2.5)'}.`));
  }
  if (low === 'fungsi' || low === 'functions') {
    const defs = Object.entries(pipeline.userFunctions());
    return defs.length ? defs.forEach(([n, d]) => out(`${ui.paint('secondary', `${n}(${d.params.join(', ')})`)} = ${d.body}`)) : out(ui.dim('Belum ada fungsi. Buat dengan: f(x) = x^2 + 1'));
  }
  const delFn = line.match(/^hapus\s+fungsi\s+([a-z_]\w*)$/i);
  if (delFn) return out(pipeline.fnStore.delete(delFn[1].toLowerCase()) ? ui.paint('accent', `Fungsi "${delFn[1]}" dihapus.`) : ui.paint('yellow', `Fungsi "${delFn[1]}" tidak ditemukan.`));
  const solveFile = line.match(/^solve\s+(?:-loc|-f|--file)\s+(.+)$/i);
  if (solveFile) {
    const ringkas = /\s+--?ringkas\s*$/i.test(solveFile[1]);
    const steps = !ringkas && (wantSteps || /\s+--?langkah\s*$/i.test(solveFile[1]));
    const file = solveFile[1].replace(/\s+--?(?:langkah|ringkas)\s*$/i, '').trim().replace(/^["']|["']$/g, '');
    let text, r;
    try {
      text = await batch.readBatchInput(file, { maxBytes: config.get().limits.maxFileBytes });
      r = batch.runBatch(text, pipeline, {
        steps, localize: true,
        maxQuestions: config.get().limits.maxBatchQuestions,
        maxQuestionLength: config.get().limits.inputLength,
        fullOutput: opts.fullOutput,
        handleCommand: handleBatchCommand,
      });
    } catch (error) {
      await anim.error({ title: `Batch file ditolak: ${error.message}`, hint: 'Periksa file, batas ukuran input, dan jumlah soal sebelum mencoba kembali.' });
      return 2;
    }
    r.lines.forEach((l) => out(l));
    out(ui.dim(`\n${r.total - r.failed}/${r.total} soal terjawab${r.failed ? `, ${r.failed} gagal` : ''}.`));
    const reportPath = file.replace(/\.[^./\\]*$/, '') + '.hasil.txt';
    try {
      batch.writeReportAtomic(reportPath, batch.formatReport(r.entries, { source: path.basename(file) }));
      out(ui.dim(`Hasil lengkap disimpan: ${reportPath}`));
    } catch (e) {
      out(ui.dim(`(Hasil tidak disimpan ke file: ${e.code || e.message})`));
      return 2;
    }
    return r.failed === 0;
  }
  const solveAlias = line.match(/^solve\s+(.+)$/i);
  if (solveAlias && !/^\[\s*\[/.test(solveAlias[1].trim())) return calculate(solveAlias[1].trim(), { forceSolve: true });
  if (/^mode(?:\s+(deg|rad|derajat|radian))?$/i.test(line)) {
    const m = line.match(/^mode(?:\s+(deg|rad|derajat|radian))?$/i)[1];
    if (!m) return out(ui.paint('accent', `Mode sudut saat ini: ${pipeline.angleMode === 'deg' ? 'derajat (deg)' : 'radian (rad)'}.`));
    pipeline.setAngleMode(/^d/i.test(m) ? 'deg' : 'rad');
    return out(ui.paint('accent', `Mode sudut: ${pipeline.angleMode === 'deg' ? 'derajat (deg)' : 'radian (rad)'}.`));
  }
  if (low === 'history' || low === 'riwayat') return showHistory();
  if (low === 'clear history' || low === 'hapus riwayat') { storage.history.clear(); return out(ui.paint('accent', 'Riwayat perhitungan dihapus.')); }
  if (low === 'clear vars' || low === 'hapus variabel') { storage.variables.clear(); return out(ui.paint('accent', 'Semua variabel tersimpan dihapus.')); }
  const deleteVariable = line.match(/^hapus(?:\s+variabel)?\s+([a-z_]\w*)$/i);
  if (deleteVariable) {
    const name = deleteVariable[1].toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(storage.variables.all(), name)) return out(ui.paint('yellow', `Variabel "${name}" tidak ditemukan.`));
    storage.variables.delete(name);
    return out(ui.paint('accent', `Variabel "${name}" dihapus.`));
  }
  if (low === 'variables' || low === 'vars' || low === 'variabel') { const vars = storage.variables.all(); const entries = Object.entries(vars); return entries.length ? entries.forEach(([k,v]) => out(`${ui.paint('secondary', k)} = ${typeof v === 'number' ? fmt.num(v) : expressionEvaluator.format(v)}`)) : out(ui.dim('Belum ada variabel tersimpan.')); }
  if (/^module\s+/i.test(line) || /^modul\s+/i.test(line)) { const name = low.replace(/^(module|modul)\s+/, ''); const m = pipeline.modules().find(x => x.name.toLowerCase() === name || x.file.toLowerCase() === name); return m ? out(`${m.name} (${m.file})\n${m.description}`) : out(ui.paint('yellow', 'Modul tidak ditemukan. Ketik modules.')); }
  if (low === 'clear' || low === 'cls') { process.stdout.write('\x1b[2J\x1b[3J\x1b[H'); return banner(); }
  if (/^theme(\s|$)/.test(low)) {
    const name = low.split(/\s+/)[1];
    if (!name || !ui.setTheme(name)) return out(ui.paint('yellow', `Tema tersedia: ${ui.names.join(', ')}`));
    storage.settings.set('theme', name);
    rl.setPrompt(promptStr());
    out(ui.paint('accent', `Tema diganti ke ${ui.label}`) + '  ' + ['primary', 'secondary', 'accent', 'purple', 'yellow'].map((k) => ui.paint(k, '██')).join(' '));
    for (const line of ui.sub()) out(line);
    return undefined;
  }
  return calculate(line);
}

async function shutdown() {
  if (closing) return;
  closing = true;
  if (blinkTimer) clearInterval(blinkTimer);
  await anim.fade(`${ui.g.pi}> sampai jumpa!`);
  process.exit(requestedExitCode);
}

function startBlink() { // prompt berkedip halus (cyan ↔ magenta) hanya saat baris input kosong
  if (!opts.blink || !ui.level || !process.stdout.isTTY || !rl.terminal) return;
  let t = 0;
  blinkTimer = setInterval(() => {
    if (busy || closed || closing || rl.line.length) return;
    t += 0.35;
    const col = theme.mix(ui.pal.primary, ui.pal.secondary, (1 + Math.sin(t)) / 2);
    process.stdout.write('\x1b7\r' + ui.paint(col, ui.g.pi) + '\x1b8');
  }, 120);
  blinkTimer.unref();
}

async function runDashboardTuiCommand() {
  if (!process.stdin.isTTY || !process.stdout.isTTY || typeof process.stdin.setRawMode !== 'function') {
    process.stderr.write('Calc Dashboard TUI membutuhkan terminal interaktif (TTY).\n');
    return false;
  }
  const account = dashboard.auth.status();
  if (!account.configured) {
    process.stderr.write('Akun dashboard belum siap. Jalankan mode CLI lalu atur setusn:"nama" dan setpw, kemudian ulangi perintah ini.\n');
    return false;
  }

  const authRl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let username = '';
  let password = '';
  const askLine = (prompt) => new Promise((resolve) => authRl.question(prompt, resolve));
  try {
    username = (await askLine('Z-CALC Dashboard username: ')).trim();
    const originalWriter = authRl._writeToOutput;
    authRl._writeToOutput = () => {};
    process.stdout.write('Z-CALC Dashboard password: ');
    try { password = await askLine(''); }
    finally {
      authRl._writeToOutput = originalWriter;
      process.stdout.write('\n');
    }
  } finally { authRl.close(); }

  const result = await dashboard.auth.verify(username, password);
  password = '';
  if (!result.ok) {
    dashboard.audit.add('auth.login-failed', { status: result.reason || 'invalid' });
    process.stderr.write(result.reason === 'locked'
      ? `Login dikunci sementara. Coba lagi dalam ${Math.ceil((result.retryAfterMs || 0) / 1000)} detik.\n`
      : 'Username atau password salah.\n');
    return false;
  }

  dashboard.audit.add('auth.login-success', { username: result.username, status: 'ok' });
  try {
    await runDashboardTui({ dashboard, username: result.username });
  } finally {
    dashboard.audit.add('auth.logout', { username: result.username, status: 'ok' });
  }
  return true;
}

async function main() {
  const oneShotArgs = argv.filter((a, i) => !OPTION_FLAGS.has(a) && !a.startsWith('--theme=') && !a.startsWith('--lang=') && !a.startsWith('--format=') && a !== '-f' && a !== '-o' && a !== '--format' && !/^--?langkah$/.test(a) && !(fileIdx >= 0 && i === fileIdx + 1) && !(outIdx >= 0 && i === outIdx + 1) && !(formatIdx >= 0 && i === formatIdx + 1));
  const unknownOption = oneShotArgs.find((a) => /^--[A-Za-z][\w-]*(?:=.*)?$/.test(a));
  if (unknownOption && !/^(?:solve|doctor|dokter|ai|aisetting|lang|hash|guardian|calc-dashboard|setusn|setpw|setup|first-run)(?::|$)/i.test(oneShotArgs[0] || '') && !oneShotArgs.some((a) => /^(?:guardian|calc-dashboard|hash|ai|solve)$/i.test(a))) {
    process.stderr.write(`Opsi tidak dikenal: ${unknownOption}. Jalankan dengan -h untuk daftar opsi.\n`);
    process.exit(2);
  }
  const oneShot = oneShotArgs.join(' ').trim();
  if (oneShot) {
    if (formatProvided || outIdx >= 0 || fileIdx >= 0) {
      process.stderr.write('Opsi -f, -o, dan --format hanya berlaku untuk mode batch; jangan gabungkan dengan input sekali jalan.\n');
      process.exit(2);
    }
    if (/^calc-dashboard\s+tui$/i.test(oneShot)) {
      const ok = await runDashboardTuiCommand();
      process.exit(ok ? 0 : 1);
    }
    if (easterEgg.isTrigger(oneShot)) { await runEasterEgg(); process.exit(0); }
    if (snowEgg.isTrigger(oneShot)) { await runEasterEgg(snowEgg); process.exit(0); }
    if (memoryEgg.isTrigger(oneShot)) { await runEasterEgg(memoryEgg); process.exit(0); }
    if (/^solve\s+/i.test(oneShot) || /^(?:doctor|dokter|ai|aisetting|failures|lang|hash|guardian|calc-dashboard|setusn|setpw|setup|first-run)(?::|\s|$)/i.test(oneShot)) { const ok = await handle(oneShot, oneShotArgs); process.exit(ok === 2 ? 2 : ok === false ? 1 : 0); }
    const input = guard.sanitize(oneShot, config.get().limits.inputLength + 1);
    if (input.length > config.get().limits.inputLength) {
      process.stderr.write(`Input melebihi batas ${config.get().limits.inputLength} karakter.\n`);
      process.exit(1);
    }
    const ok = await calculate(input); process.exit(ok ? 0 : 1);
  }

  if (!oneShot && !batchFile && process.stdin.isTTY && (formatProvided || outIdx >= 0)) {
    process.stderr.write('Opsi -o dan --format hanya berlaku untuk batch file atau stdin.\n');
    process.exit(2);
  }

  if (batchFile || (!process.stdin.isTTY && !oneShot)) {
    if (batchFile && outFile) {
      try {
        batch.assertDistinctPaths(batchFile, outFile);
      } catch (error) {
        process.stderr.write(`[Z-CALC] File input dan output tidak aman: ${error.message}\n`);
        process.exit(2);
      }
    }
    let text;
    const source = batchFile ? path.basename(batchFile) : 'stdin';
    try {
      text = await batch.readBatchInput(batchFile, {
        maxBytes: config.get().limits.maxFileBytes,
        stdin: process.stdin,
      });
    } catch (error) {
      process.stderr.write(`[Z-CALC] Gagal membaca ${batchFile ? `file input "${batchFile}"` : 'stdin'}: ${error.message}\n`);
      process.exit(error.exitCode || 2);
    }
    if (easterEgg.isTrigger(text.trim())) { await runEasterEgg(); process.exit(0); }
    if (snowEgg.isTrigger(text.trim())) { await runEasterEgg(snowEgg); process.exit(0); }
    if (memoryEgg.isTrigger(text.trim())) { await runEasterEgg(memoryEgg); process.exit(0); }
    if (opts.debugNlp) {
      for (const line of text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
        writeNlpDebugTrace(line, pipeline.getLanguage());
      }
    }
    let r;
    try {
      r = batch.runBatch(text, pipeline, {
        steps: wantSteps, localize: batchFormat === 'txt',
        maxQuestions: config.get().limits.maxBatchQuestions,
        maxQuestionLength: config.get().limits.inputLength,
        fullOutput: opts.fullOutput,
        handleCommand: handleBatchCommand,
      });
    } catch (error) {
      process.stderr.write(`[Z-CALC] Batch ditolak: ${error.message}\n`);
      process.exit(error.exitCode || 2);
    }
    let stdout;
    try {
      stdout = batch.formatBatchOutput(r, batchFormat, { source, fullOutput: opts.fullOutput });
      if (outFile) {
        const fileContent = batch.formatBatchOutput(r, batchFormat, { source, report: batchFormat === 'txt', fullOutput: opts.fullOutput });
        batch.writeReportAtomic(outFile, fileContent);
      }
    } catch (error) {
      const action = outFile ? `Gagal menyimpan laporan ke "${outFile}"` : 'Gagal menyiapkan output batch';
      process.stderr.write(`[Z-CALC] ${action}: ${error.message}\n`);
      process.exit(2);
    }
    if (stdout) process.stdout.write(stdout);
    process.exitCode = r.failed ? 1 : 0;
    return;
  }

  await banner();
  const tty = Boolean(process.stdin.isTTY && process.stdout.isTTY && typeof process.stdin.setRawMode === 'function');
  const suggestions = ['help', 'bantuan', 'contoh', 'setup', 'lang', 'lang:id', 'lang:en', 'lang:info', 'lang:reset', 'mode deg', 'mode rad', 'variables', 'ukur ', 'lstsq ', 'svd ', 'sertifikat ', 'angka id', 'angka en', 'hapus ', 'fungsi', 'riwayat', 'modules', 'hash', 'hash text ', 'hash file ', 'hash verify ', 'hash algorithms', 'guardian', 'guardian init', 'guardian verify', 'guardian status', 'guardian baseline', 'guardian restore-manifest', 'guardian watch', 'setusn:', 'setpw', 'calc-dashboard', 'calc-dashboard login', 'calc-dashboard tui', 'calc-dashboard status', 'calc-dashboard settings', 'calc-dashboard security', 'calc-dashboard backup create', 'calc-dashboard data backup', 'calc-dashboard doctor --full', 'calc-dashboard watch', 'aisetting', 'doctor', 'ai doctor', 'ai status', 'ai test', 'ai models', 'ai logs', 'ai on', 'ai off', 'failures', 'failures on', 'failures off', 'failures list', 'theme ', 'clear', 'exit', ...examples.flat()];
  const completer = (line) => { const hits = suggestions.filter(x => x.startsWith(line.toLowerCase())); return [hits.length ? hits : suggestions, line]; };
  rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: tty, historySize: 200, prompt: promptStr(), completer });
  if (tty && !storage.settings.get('firstRunComplete', false)) await runFirstRunSetup();
  let queue = Promise.resolve();
  const next = () => { busy = false; if (!closed && !closing) { rl.setPrompt(promptStr()); rl.resume(); rl.prompt(); } };
  // Paste multi-baris tiba sebagai banyak event 'line' beruntun; kumpulkan dulu (jeda 80 ms) agar jadi satu blok.
  let pasteBuf = [], pasteTimer = null;
  const flushPaste = () => {
    pasteTimer = null;
    // Paste tanpa newline di akhir: baris terakhir masih tertahan di buffer readline. Ikutkan bila jelas ini paste multi-baris.
    if (pasteBuf.length >= 2 && rl.line && rl.line.trim()) { pasteBuf.push(rl.line); rl.line = ''; rl.cursor = 0; }
    const lines = pasteBuf; pasteBuf = [];
    rl.pause();
    rl.setPrompt('');
    queue = queue.then(() => handleBlock(lines)).catch((e) => process.stderr.write(`\n[Z-CALC] galat perintah: ${e && e.message}\n`)).then(next);
  };
  rl.on('line', (l) => {
    if (/^setpw\s*:/i.test(l) || /^aisetting\s+key\s+(?!clear(?:\s|$))\S+/i.test(l)) { const index = rl.history.indexOf(l); if (index >= 0) rl.history.splice(index, 1); }
    if (dashboardAuthInputMode) {
      if (dashboardAuthInputHidden) { const index = rl.history.indexOf(l); if (index >= 0) rl.history.splice(index, 1); }
      return;
    }
    if (activeEasterEggStop || activeHelpStop) { rl.line = ''; rl.cursor = 0; return; }
    busy = true;
    pasteBuf.push(l);
    if (pasteTimer) clearTimeout(pasteTimer);
    pasteTimer = setTimeout(flushPaste, 80);
  });
  rl.on('SIGINT', () => {
    if (activeEasterEggStop) { activeEasterEggStop(); return; }
    if (activeHelpStop) { activeHelpStop(); return; }
    if (dashboard.stopWatch()) return;
    rl.close();
  });
  rl.on('close', () => {
    if (activeEasterEggStop) activeEasterEggStop();
    if (activeHelpStop) activeHelpStop();
    closed = true;
    if (pasteTimer) { clearTimeout(pasteTimer); flushPaste(); }
    queue.then(shutdown);
  });
  rl.prompt();
  startBlink();
}

process.on('uncaughtException', (e) => {
  if (activeEasterEggStop) activeEasterEggStop();
  if (activeHelpStop) activeHelpStop();
  process.stderr.write(`\n[Z-CALC] galat tak terduga: ${e.message}\n`);
  process.exit(1);
});
main().catch((error) => {
  requestedExitCode = 1;
  if (activeEasterEggStop) activeEasterEggStop();
  if (activeHelpStop) activeHelpStop();
  process.stderr.write(`\n[Z-CALC] startup/runtime error: ${error && error.message ? error.message : error}\n`);
  process.exitCode = 1;
  if (rl && !closed) rl.close();
  else process.exit(1);
});
