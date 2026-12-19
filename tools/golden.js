#!/usr/bin/env node
'use strict';
/**
 * Test emas (golden): daftar "input => hasil yang diharapkan" di test/golden/cases.txt.
 *   node tools/golden.js            jalankan & tampilkan yang gagal
 *   node tools/golden.js --update   tulis ulang bagian "=>" dari hasil engine SAAT INI
 *                                   (periksa diff-nya dengan mata sebelum dipakai!)
 * Tambah kasus: tulis satu baris "input =>" (kosong), jalankan --update, lalu cek hasilnya benar.
 */
const fs = require('fs');
const path = require('path');
process.env.ZCALC_DATA_DIR = process.env.ZCALC_DATA_DIR || path.join(require('os').tmpdir(), `zcalc-golden-${process.pid}`);
const guard = require('../utils/guard');
const { createPipeline } = require('../core/pipeline');

const FILE = path.join(__dirname, '..', 'test', 'golden', 'cases.txt');

const { display } = require('../core/batch');
function run(input, pipeline) {
  try { return display(pipeline.execute(input)); } catch (e) { return `ERROR: ${guard.humanize(e).title || e.message}`; }
}
function load() {
  return fs.readFileSync(FILE, 'utf8').split('\n').map((line) => {
    if (!line.trim() || line.trim().startsWith('#')) return { raw: line };
    const i = line.lastIndexOf(' =>');
    return i < 0 ? { raw: line, input: line.trim(), expected: '' } : { raw: line, input: line.slice(0, i).trim(), expected: line.slice(i + 3).trim() };
  });
}
function main(argv = process.argv.slice(2)) {
  const update = argv.includes('--update');
  const pipeline = createPipeline({ angle: 'deg' });
  const cases = load();
  let pass = 0, fail = 0; const failures = [];
  const out = cases.map((c) => {
    if (c.input === undefined) return c.raw;
    const got = run(c.input, pipeline);
    if (update) return `${c.input} => ${got}`;
    if (got === c.expected) pass++; else { fail++; failures.push({ input: c.input, expected: c.expected, got }); }
    return c.raw;
  });
  if (update) { fs.writeFileSync(FILE, out.join('\n')); console.log(`test/golden/cases.txt diperbarui (${cases.filter((c) => c.input !== undefined).length} kasus).`); return { pass: 0, fail: 0, failures: [] }; }
  return { pass, fail, failures };
}
if (require.main === module) {
  const r = main();
  for (const f of r.failures) console.log(`GAGAL  ${f.input}\n   harapan: ${f.expected}\n   hasil  : ${f.got}`);
  if (!process.argv.includes('--update')) console.log(`golden: ${r.pass} lulus, ${r.fail} gagal`);
  process.exit(r.fail ? 1 : 0);
}
module.exports = { main, display };
