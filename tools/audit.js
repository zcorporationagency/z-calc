#!/usr/bin/env node
'use strict';
/**
 * Audit verifikasi: jalankan semua soal dataset + kasus golden, hitung status verifikasi.
 * Tujuan: tidak boleh ada FAILED/INCOMPLETE/APPROXIMATE palsu pada jawaban yang benar.
 *   node tools/audit.js            ringkasan
 *   node tools/audit.js --sample 20   tiap input ke-20 (cepat)
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('node:child_process');
process.env.ZCALC_DATA_DIR = process.env.ZCALC_DATA_DIR || path.join(require('os').tmpdir(), `zcalc-audit-${process.pid}`);
const { createPipeline } = require('../core/pipeline');

const FATAL_STATUSES = Object.freeze([
  'FAILED',
  'INCOMPLETE',
  'APPROXIMATE',
  'TANPA-VERIFIKASI',
  'UNEXPECTED-ERROR',
  'EXPECTED-ERROR-MISSED',
]);

function exitCodeForCounts(counts = {}) {
  return FATAL_STATUSES.some((status) => (counts[status] || 0) > 0) ? 1 : 0;
}

function collectInputs() {
  const inputs = [];
  const dir = path.join(__dirname, '..', 'bench', 'dataset');
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.json')).sort()) {
    const records = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).records || [];
    for (const record of records) inputs.push({
      question: record.question,
      language: record.language || 'id',
      expect: record.expect || 'answer',
      errorMatch: record.error_match || null,
      acceptError: record.accept_error || null,
      source: file,
      id: record.id || null,
    });
  }
  const golden = fs.readFileSync(path.join(__dirname, '..', 'test', 'golden', 'cases.txt'), 'utf8').split('\n');
  for (const line of golden) {
    if (!line.trim() || line.startsWith('#') || !line.includes(' =>')) continue;
    const split = line.lastIndexOf(' =>');
    const expected = line.slice(split + 4).trim();
    inputs.push({
      question: line.slice(0, split),
      language: 'id',
      expect: expected.startsWith('ERROR:') ? 'error' : 'answer',
      expectedError: expected.startsWith('ERROR:') ? expected.slice(6).trim() : null,
      source: 'golden',
      id: null,
    });
  }
  return inputs;
}
function expectedError(item, error) {
  if (item.expect !== 'error' || !error || error.isZ !== true) return false;
  const message = String(error.message || error);
  if (item.errorMatch) {
    try { if (!new RegExp(String(item.errorMatch), 'i').test(message)) return false; }
    catch { return false; }
  }
  if (item.expectedError && !message.toLowerCase().includes(item.expectedError.toLowerCase())) return false;
  return true;
}
function expectedClarification(item, error) {
  if (!item.acceptError || !error || error.isZ !== true) return false;
  const patterns = Array.isArray(item.acceptError) ? item.acceptError : [item.acceptError];
  const message = String(error.message || error);
  return patterns.some((pattern) => new RegExp(pattern, 'i').test(message));
}
function audit({ sample = 1, from = 0, to } = {}) {
  // Range mode allows the complete corpus to be audited in bounded batches.
  // Keep each range aligned to the original input indexes so --sample remains
  // deterministic when a run is resumed in multiple processes.
  const inputs = collectInputs();
  const start = Number(from);
  const end = to === undefined ? inputs.length : Number(to);
  if (!Number.isSafeInteger(start) || start < 0) throw new RangeError('--from harus berupa integer >= 0.');
  if (!Number.isSafeInteger(end) || end < start || end > inputs.length) {
    throw new RangeError(`--to harus berupa integer antara ${start} dan ${inputs.length}.`);
  }
  if (!Number.isSafeInteger(sample) || sample < 1) throw new RangeError('--sample harus berupa integer >= 1.');
  // Keep language-specific session state isolated: English records must not
  // change `ans` or user variables in the long-running Indonesian/golden audit.
  const pipelines = { id: createPipeline({}), en: createPipeline({}) };
  const counts = {}, examples = {};
  let n = 0;
  inputs.slice(start, end).forEach((item, localIndex) => {
    const i = start + localIndex;
    if (i % sample) return; n++;
    let status = 'ERROR';
    try {
      const p = pipelines[item.language === 'en' ? 'en' : 'id'];
      // Each audit input is an independent case. A malformed follow-up such as
      // `/ 4` must not inherit `ans` from the preceding benchmark record.
      if (p.ctx) p.ctx.ans = undefined;
      if (p.memoryVariables) p.memoryVariables = Object.create(null);
      p.setLanguage(item.language || 'id', false);
      const run = p.execute(item.question);
      if (item.expect === 'error') {
        status = 'EXPECTED-ERROR-MISSED';
        examples[status] = examples[status] || { q: item.question, reason: 'Dataset mengharapkan ZError, tetapi pipeline tidak melempar galat.' };
      } else {
        status = (run.final.verification && run.final.verification.status) || 'TANPA-VERIFIKASI';
        if (['FAILED', 'INCOMPLETE', 'APPROXIMATE', 'TANPA-VERIFIKASI'].includes(status)) examples[status] = examples[status] || { q: item.question, reason: run.final.verification && run.final.verification.reason || 'Run tidak menyediakan metadata verifikasi.' };
      }
    } catch (error) {
      status = expectedError(item, error)
        ? 'EXPECTED-ERROR'
        : expectedClarification(item, error) ? 'EXPECTED-CLARIFICATION' : 'UNEXPECTED-ERROR';
      if (status === 'UNEXPECTED-ERROR') examples[status] = examples[status] || {
        q: item.question,
        reason: `${error && error.name || 'Error'}${error && error.isZ ? ' (ZError)' : ''}: ${String(error && error.message || error).slice(0, 300)}`,
      };
    }
    counts[status] = (counts[status] || 0) + 1;
  });
  return { n, counts, examples, from: start, to: end, total: inputs.length };
}
function auditInChunks({ chunkSize = 1000, onChunk } = {}) {
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
    throw new RangeError('chunkSize harus berupa integer >= 1.');
  }
  const inputs = collectInputs();
  const goldenStart = inputs.findIndex((item) => item.source === 'golden');
  const dataEnd = goldenStart < 0 ? inputs.length : goldenStart;
  const ranges = [];
  for (let from = 0; from < dataEnd; from += chunkSize) {
    ranges.push([from, Math.min(from + chunkSize, dataEnd)]);
  }
  // Golden cases may deliberately build state through earlier definitions;
  // keep that sequence together instead of splitting it across fresh pipelines.
  if (goldenStart >= 0) ranges.push([goldenStart, inputs.length]);
  const combined = { n: 0, counts: {}, examples: {}, from: 0, to: inputs.length, total: inputs.length, chunks: ranges.length };
  for (const [from, to] of ranges) {
    // Use a fresh Node process for every shard. Some solver/verifier caches are
    // intentionally process-local; restarting also bounds heap growth on the
    // full 16k+ corpus and makes the local audit reproducible on modest devices.
    const child = spawnSync(process.execPath, [__filename, '--from', String(from), '--to', String(to), '--json'], {
      encoding: 'utf8', env: process.env, maxBuffer: 8 * 1024 * 1024,
    });
    if (child.error || child.status !== 0) {
      throw new Error(`Audit batch ${from}..${to - 1} gagal (exit ${child.status}): ${(child.stderr || child.error && child.error.message || '').trim()}`);
    }
    let part;
    try { part = JSON.parse(child.stdout); }
    catch (error) { throw new Error(`Output JSON batch ${from}..${to - 1} tidak valid: ${error.message}`); }
    combined.n += part.n;
    for (const [status, count] of Object.entries(part.counts)) {
      combined.counts[status] = (combined.counts[status] || 0) + count;
    }
    for (const [status, example] of Object.entries(part.examples)) {
      if (!combined.examples[status]) combined.examples[status] = example;
    }
    if (typeof onChunk === 'function') onChunk({ from, to, result: part, total: inputs.length });
  }
  return combined;
}

function integerArg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index < 0) return fallback;
  const value = Number(process.argv[index + 1]);
  if (!Number.isSafeInteger(value)) throw new Error(`${name} membutuhkan integer yang valid.`);
  return value;
}
if (require.main === module) {
  try {
    const sample = integerArg('--sample', 1);
    const jsonOutput = process.argv.includes('--json');
    const fromArg = integerArg('--from', undefined);
    const toArg = integerArg('--to', undefined);
    if ((fromArg === undefined) !== (toArg === undefined)) {
      throw new Error('--from dan --to harus digunakan bersama.');
    }
    const r = fromArg === undefined && sample === 1
      ? auditInChunks({
          onChunk: ({ from, to, result, total }) => {
            console.log(`Batch ${from}..${to - 1}/${total}: ${result.n} input selesai.`);
          },
        })
      : audit({ sample, from: fromArg === undefined ? 0 : fromArg, to: toArg });
    if (jsonOutput) {
      console.log(JSON.stringify(r));
    } else {
      console.log(`${r.n} input${r.from !== 0 || r.to !== r.total ? ` (range ${r.from}..${r.to - 1} / ${r.total})` : ''}`);
    }
    if (!jsonOutput) for (const [k, v] of Object.entries(r.counts).sort((a, b) => b[1] - a[1])) {
      console.log(String(v).padStart(7), k);
    }
    if (!jsonOutput) {
      for (const [k, v] of Object.entries(r.examples)) {
        console.log(`\ncontoh ${k}: ${v.q.slice(0, 100)}\n   ${v.reason}`);
      }
    }
    process.exitCode = jsonOutput ? 0 : exitCodeForCounts(r.counts);
  } catch (error) {
    console.error(`Audit gagal: ${error.message}`);
    process.exitCode = 2;
  }
}
module.exports = { audit, auditInChunks, collectInputs, expectedError, expectedClarification, FATAL_STATUSES, exitCodeForCounts };
