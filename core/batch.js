'use strict';
/** Mode batch: baca banyak soal (satu per baris) dari file atau stdin, cetak "soal => hasil". */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { performance } = require('node:perf_hooks');
const fmt = require('../utils/format');
const guard = require('../utils/guard');
const calculationExperience = require('../reasoning/calculation_experience');

function display(run) {
  const f = run.final;
  // Grafik harus tetap per baris; spasinya bagian dari gambar.
  const base = f.preformatted ? '\n' + f.resultLines.join('\n') + '\n' + f.caption
    : f.resultLines ? f.resultLines.join(' | ') : typeof f.result === 'number' ? fmt.num(f.result, { digits: 12, thousands: true }) : String(f.result);
  return (f.label && !f.resultLines ? `${f.label} = ` : '') + base + (f.unit && !f.resultLines ? ` ${f.unit}` : '');
}
/**
 * Pecah teks jadi daftar soal.
 * - Format bernomor ("1. soal" / "2) soal"): baris yang tidak diawali nomor disambung ke soal sebelumnya
 *   (kalimat panjang yang dipotong ke beberapa baris), nomor dibuang dari soal tetapi dijaga untuk label.
 * - Format biasa: satu baris = satu soal; baris kosong dan baris berawalan # diabaikan.
 */
function* iterateLines(text) {
  let start = 0;
  while (start <= text.length) {
    const end = text.indexOf('\n', start);
    const stop = end < 0 ? text.length : end;
    let line = text.slice(start, stop);
    if (line.endsWith('\r')) line = line.slice(0, -1);
    yield line;
    if (end < 0) break;
    start = end + 1;
  }
}
function parseItems(text, { maxItems = Infinity } = {}) {
  const NUMBERED = /^\s*(\d+)\s*[.)]\s+(\S.*)$/;
  let hasNumberedItems = false;
  for (const row of iterateLines(text)) {
    if (NUMBERED.test(row)) { hasNumberedItems = true; break; }
  }
  const items = [];
  if (hasNumberedItems) {
    for (const raw of iterateLines(text)) {
      const m = raw.match(NUMBERED);
      if (m) {
        if (items.length >= maxItems) throw new BatchInputError('BATCH_QUESTION_LIMIT', `Jumlah soal melebihi batas ${maxItems} soal.`);
        items.push({ no: m[1], parts: [m[2].trim()] });
      } else if (raw.trim() && !raw.trim().startsWith('#') && items.length) {
        // Join once after scanning; repeated string concatenation is quadratic
        // for long wrapped questions with many continuation lines.
        items[items.length - 1].parts.push(raw.trim());
      }
    }
    return items.map(({ no, parts }) => ({ no, text: parts.join(' ') }));
  }
  for (const raw of iterateLines(text)) {
    const line = raw.trim();
    if (line && !line.startsWith('#')) {
      if (items.length >= maxItems) throw new BatchInputError('BATCH_QUESTION_LIMIT', `Jumlah soal melebihi batas ${maxItems} soal.`);
      items.push({ no: null, text: line });
    }
  }
  return items;
}
function parseLines(text) { return parseItems(text).map((i) => i.text); }

/**
 * Resolve an output path through existing symlinks, or through its real parent
 * directory when the final file does not exist yet. This makes relative paths
 * and symlinked parent directories comparable with the input's real path.
 */
function canonicalOutputPath(file) {
  const resolved = path.resolve(String(file));
  let entry;
  try {
    entry = fs.lstatSync(resolved);
  } catch (error) {
    if (!error || error.code !== 'ENOENT') throw error;
  }

  if (entry) {
    // Do not silently replace a dangling symlink. It may be an intentional
    // destination managed by the caller and cannot be safely canonicalized.
    return fs.realpathSync.native(resolved);
  }

  const missing = [path.basename(resolved)];
  let parent = path.dirname(resolved);
  while (true) {
    try {
      return path.join(fs.realpathSync.native(parent), ...missing);
    } catch (error) {
      if (!error || error.code !== 'ENOENT') throw error;
      const next = path.dirname(parent);
      if (next === parent) throw error;
      missing.unshift(path.basename(parent));
      parent = next;
    }
  }
}

/** Reject output paths that alias the input by path, symlink, or hard link. */
function assertDistinctPaths(inputFile, outputFile) {
  if (!inputFile || !outputFile) return true;
  const inputReal = fs.realpathSync.native(path.resolve(String(inputFile)));
  const outputReal = canonicalOutputPath(outputFile);
  if (path.normalize(inputReal) === path.normalize(outputReal)) {
    throw new Error('Path output sama dengan file input. Gunakan nama file output yang berbeda agar soal asli tidak tertimpa.');
  }

  // realpath does not detect hard links: compare device/inode when the output
  // already exists and points to the same underlying file as the input.
  try {
    const inputStat = fs.statSync(inputReal);
    const outputStat = fs.statSync(outputReal);
    if (inputStat.dev === outputStat.dev && inputStat.ino === outputStat.ino) {
      throw new Error('Path output menunjuk ke file yang sama dengan input (hard link). Gunakan file output yang berbeda.');
    }
  } catch (error) {
    if (error && error.code === 'ENOENT') return true;
    throw error;
  }
  return true;
}

/**
 * Write a batch report atomically in the destination directory. The original
 * output remains intact if writing the temporary file fails.
 */
function writeReportAtomic(file, content) {
  const target = canonicalOutputPath(file);
  const directory = path.dirname(target);
  const basename = path.basename(target);
  let mode = 0o666;
  try {
    const existing = fs.statSync(target);
    if (existing.isFile()) mode = existing.mode & 0o777;
  } catch (error) {
    if (!error || error.code !== 'ENOENT') throw error;
  }

  const temporary = path.join(directory, `.${basename}.${process.pid}.${crypto.randomBytes(8).toString('hex')}.tmp`);
  let fd;
  try {
    fd = fs.openSync(temporary, 'wx', mode);
    fs.writeFileSync(fd, content, { encoding: 'utf8' });
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(temporary, target);

    // Persist the directory entry where the platform supports directory fsync.
    let dirFd;
    try {
      dirFd = fs.openSync(directory, fs.constants.O_RDONLY);
      fs.fsyncSync(dirFd);
    } catch (error) {
      // The report has already been atomically renamed. Directory fsync is a
      // best-effort durability enhancement and must not report a false failure
      // after the new file is already in place.
    } finally {
      if (dirFd !== undefined) {
        try { fs.closeSync(dirFd); } catch { /* report is already committed by rename */ }
      }
    }
  } catch (error) {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch { /* preserve the original failure */ }
    }
    try { fs.unlinkSync(temporary); } catch { /* temporary may not exist */ }
    throw error;
  }
  return target;
}

const { localize } = require('../utils/locale');

/** Baris penjelasan (rumus, substitusi, langkah, verifikasi) dari satu hasil. */
function explainLines(run) {
  const f = run.final, out = [];
  const list = (label, v) => { const arr = [].concat(v || []).filter(Boolean); arr.forEach((x, i) => out.push(`${i ? ' '.repeat(label.length + 2) : label + ': '}${x}`)); };
  // Keep the established batch text contract first; the structured experience
  // is appended so scripts written for 7.0 keep finding Rumus/Substitusi/Langkah.
  list('Rumus', f.formula); list('Substitusi', f.subst); list('Langkah', f.steps); list('Catatan', f.notes);
  if (f.verification) out.push(`Verifikasi: ${f.verification.status} — ${f.verification.reason}`);
  if (run && run.experience) out.push(...calculationExperience.renderLines(run.experience));
  return out;
}

/**
 * Jalankan banyak soal. opts.steps: sertakan rumus & langkah; opts.localize: angka gaya Indonesia (24.000 / 2,5).
 * @returns {{lines: string[], failed: number, total: number, entries: object[]}}
 */
class BatchInputError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'BatchInputError';
    this.code = code;
    this.exitCode = 2;
  }
}

/**
 * Baca input batch dengan batas byte. File diperiksa sebelum dibuka dan
 * stream tetap dihitung untuk menutup celah jika file membesar saat dibaca.
 * Tanpa file, stream stdin (atau stream yang disuntikkan saat test) digunakan.
 */
async function readBatchInput(file, { maxBytes = 2 * 1024 * 1024, stdin = process.stdin } = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new TypeError('maxBytes harus integer positif');
  let stream = stdin;
  if (file) {
    let stat;
    try { stat = await fs.promises.stat(file); }
    catch (error) { throw error; }
    if (!stat.isFile()) throw new BatchInputError('BATCH_INPUT_NOT_FILE', 'Input batch harus berupa file reguler.');
    if (stat.size > maxBytes) {
      throw new BatchInputError('BATCH_INPUT_TOO_LARGE', `Ukuran input ${stat.size} byte melebihi batas ${maxBytes} byte.`);
    }
    stream = fs.createReadStream(file, { highWaterMark: 64 * 1024 });
  }
  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of stream) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buffer.length;
      if (total > maxBytes) {
        if (file && stream && typeof stream.destroy === 'function') stream.destroy();
        throw new BatchInputError('BATCH_INPUT_TOO_LARGE', `Input melebihi batas ${maxBytes} byte.`);
      }
      chunks.push(buffer);
    }
  } catch (error) {
    if (error instanceof BatchInputError) throw error;
    throw error;
  }
  return Buffer.concat(chunks, total).toString('utf8');
}

function summarizeBatch(result) {
  const total = Number.isInteger(result.total) ? result.total : (result.entries || []).length;
  const failed = Number.isInteger(result.failed) ? result.failed : (result.entries || []).filter((entry) => entry.error).length;
  return { total, succeeded: total - failed, failed };
}

/**
 * Jalankan banyak soal secara berurutan. Soal yang gagal tidak menghentikan
 * item berikutnya. Batas jumlah divalidasi sebelum eksekusi pertama.
 */
function runBatch(text, pipeline, opts = {}) {
  if (typeof text !== 'string') throw new TypeError('Input batch harus berupa string');
  if (!pipeline || typeof pipeline.execute !== 'function') throw new TypeError('Pipeline batch harus memiliki execute()');
  const maxQuestions = opts.maxQuestions === undefined ? 10000 : opts.maxQuestions;
  const maxQuestionLength = opts.maxQuestionLength === undefined ? 4096 : opts.maxQuestionLength;
  if (!Number.isSafeInteger(maxQuestions) || maxQuestions < 1) throw new TypeError('maxQuestions harus integer positif');
  if (!Number.isSafeInteger(maxQuestionLength) || maxQuestionLength < 1) throw new TypeError('maxQuestionLength harus integer positif');
  const items = parseItems(text, { maxItems: maxQuestions });
  const loc = (s) => (opts.localize ? localize(s) : s);
  let failed = 0;
  const lines = [], entries = [];
  const started = performance.now();
  for (const { no, text: input } of items) {
    const label = no ? `${no}. ${input.length > 60 ? input.slice(0, 57) + '…' : input}` : input;
    if (input.length > maxQuestionLength) {
      failed++;
      const msg = `Panjang soal ${input.length} karakter melebihi batas ${maxQuestionLength}.`;
      lines.push(`${label} => GALAT: ${msg}`);
      entries.push({ no, input, error: msg, errorCode: 'BATCH_QUESTION_TOO_LONG' });
      continue;
    }
    try {
      const command = typeof opts.handleCommand === 'function'
        ? opts.handleCommand(input, { pipeline, no })
        : null;
      if (command) {
        const commandResult = typeof command === 'string' ? command : String(command.result ?? '');
        const result = loc(commandResult);
        const shownResult = fmt.compactLongIntegers(result, { full: opts.fullOutput === true, language: 'id' });
        lines.push(`${label} => ${shownResult}`);
        entries.push({ no, input, result, steps: [], command: true });
        if (typeof command === 'object' && command.stop === true) break;
        continue;
      }
      const run = pipeline.execute(input);
      const result = loc(display(run));
      const shownResult = fmt.compactLongIntegers(result, { full: opts.fullOutput === true, language: 'id' });
      const steps = opts.steps ? explainLines(run).map(loc) : [];
      // Peringatan selalu ikut, juga tanpa -langkah (mode pipe/file, TXT/JSON/CSV).
      for (const warning of [].concat(run.final.warnings || []).map(loc)) {
        if (!steps.some((step) => step.includes(warning))) steps.push(warning);
      }
      lines.push(`${label} => ${shownResult}`, ...steps.map((step) => `      ${step}`));
      entries.push({ no, input, result, steps });
    } catch (error) {
      failed++;
      let msg = 'Terjadi kesalahan saat menghitung soal.';
      try { msg = guard.humanize(error).title || msg; } catch { /* gunakan fallback aman */ }
      const errorCode = typeof error?.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code)
        ? error.code : 'CALCULATION_ERROR';
      lines.push(`${label} => GALAT: ${msg}`);
      entries.push({ no, input, error: msg, errorCode });
    }
  }
  const durationMs = Math.max(0, performance.now() - started);
  const total = entries.length;
  return {
    lines, failed, total, entries,
    metrics: { durationMs, questionsPerSecond: durationMs > 0 ? total / (durationMs / 1000) : 0 },
  };
}

/** Isi file hasil TXT: soal lengkap (tidak dipotong), jawaban, dan langkah. */
function formatReport(entries, { source = '', fullOutput = false } = {}) {
  const out = [`# Hasil Z-CALC${source ? ` — ${source}` : ''}`, ''];
  for (const e of entries) {
    out.push(`${e.no ? `${e.no}. ` : ''}${e.input}`);
    out.push(e.error ? `   GALAT: ${e.error}` : `   Jawaban: ${fmt.compactLongIntegers(e.result, { full: fullOutput, language: 'id' })}`);
    for (const s of e.steps || []) out.push(`   ${s}`);
    out.push('');
  }
  const bad = entries.filter((e) => e.error).length;
  out.push(`${entries.length - bad}/${entries.length} soal terjawab${bad ? `, ${bad} gagal` : ''}.`);
  return out.join('\n') + '\n';
}

function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Prevent spreadsheet formula injection when CSV is opened by office software.
  if (/^[\u0000-\u0020]*[=+@-]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatJsonReport(result, { source = '' } = {}) {
  return JSON.stringify({
    schemaVersion: 1,
    source,
    summary: summarizeBatch(result),
    metrics: result.metrics || null,
    results: (result.entries || []).map((entry) => entry.error
      ? { number: entry.no ?? null, input: entry.input, status: 'error', error: { code: entry.errorCode || 'CALCULATION_ERROR', message: entry.error }, steps: entry.steps || [] }
      : { number: entry.no ?? null, input: entry.input, status: 'success', result: entry.result, steps: entry.steps || [] }),
  }, null, 2) + '\n';
}

function formatCsvReport(result) {
  const rows = [['number', 'input', 'status', 'result', 'error_code', 'error_message', 'steps']];
  for (const entry of result.entries || []) {
    rows.push([
      entry.no ?? '', entry.input, entry.error ? 'error' : 'success', entry.result || '',
      entry.error ? (entry.errorCode || 'CALCULATION_ERROR') : '', entry.error || '',
      entry.steps && entry.steps.length ? JSON.stringify(entry.steps) : '',
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** Format machine-readable TXT/JSON/CSV while keeping legacy TXT stdout intact. */
function formatBatchOutput(result, format = 'txt', { source = '', report = false, fullOutput = false } = {}) {
  const kind = String(format).toLowerCase();
  if (kind === 'json') return formatJsonReport(result, { source });
  if (kind === 'csv') return formatCsvReport(result);
  if (kind === 'txt') return report ? formatReport(result.entries, { source, fullOutput }) : (result.lines || []).join('\n') + ((result.lines || []).length ? '\n' : '');
  throw new TypeError(`Format batch tidak didukung: ${format}`);
}

const readFile = (file) => fs.readFileSync(file, 'utf8');
module.exports = {
  runBatch, formatReport, formatJsonReport, formatCsvReport, formatBatchOutput, summarizeBatch,
  explainLines, parseLines, parseItems, display, readFile, readBatchInput, BatchInputError,
  canonicalOutputPath, assertDistinctPaths, writeReportAtomic,
};
