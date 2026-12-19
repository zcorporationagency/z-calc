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
process.env.ZCALC_DATA_DIR = process.env.ZCALC_DATA_DIR || path.join(require('os').tmpdir(), `zcalc-audit-${process.pid}`);
const { createPipeline } = require('../core/pipeline');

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
function audit({ sample = 1 } = {}) {
  // Keep language-specific session state isolated: English records must not
  // change `ans` or user variables in the long-running Indonesian/golden audit.
  const pipelines = { id: createPipeline({}), en: createPipeline({}) };
  const counts = {}, examples = {};
  let n = 0;
  collectInputs().forEach((item, i) => {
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
  return { n, counts, examples };
}
if (require.main === module) {
  const i = process.argv.indexOf('--sample');
  const r = audit({ sample: i >= 0 ? Number(process.argv[i + 1]) : 1 });
  console.log(`${r.n} input`);
  for (const [k, v] of Object.entries(r.counts).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(7), k);
  for (const [k, v] of Object.entries(r.examples)) console.log(`\ncontoh ${k}: ${v.q.slice(0, 100)}\n   ${v.reason}`);
  process.exitCode = ['FAILED', 'INCOMPLETE', 'APPROXIMATE', 'UNEXPECTED-ERROR', 'EXPECTED-ERROR-MISSED'].some(key => (r.counts[key] || 0) > 0) ? 1 : 0;
}
module.exports = { audit, collectInputs, expectedError, expectedClarification };
