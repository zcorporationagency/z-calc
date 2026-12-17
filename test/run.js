#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const os = require('node:os');
const root = __dirname;
// CLI integration tests launch index.js in child processes. Isolate the default
// database so npm test never creates or modifies user data in the source tree.
const originalDataDir = process.env.ZCALC_DATA_DIR;
const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-test-data-'));
process.env.ZCALC_DATA_DIR = testDataDir;
const group = process.argv[2] || '';
const allowed = new Set(['unit', 'engines', 'modules', 'integration', 'security', 'stress', 'verification', 'quality', 'training']);
if (group && !allowed.has(group)) {
  console.error(`Grup test tidak dikenal: ${group}`);
  process.exit(2);
}
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.test.js')) files.push(full);
  }
}
walk(root);
files.sort();
const selected = group
  ? files.filter(file => path.relative(root, file).startsWith(`${group}${path.sep}`))
  : files;
async function runAll() {
let passed = 0;
let failed = 0;
const failures = [];
if (!group) {
  const smoke = spawnSync(process.execPath, [path.join(root, 'smoke.js')], { encoding: 'utf8' });
  if (smoke.status === 0) {
    passed++;
    console.log('PASS legacy smoke (77-case suite)');
  } else {
    failed++;
    failures.push({ name: 'legacy smoke', error: `${smoke.stdout}\n${smoke.stderr}` });
    console.log('FAIL legacy smoke');
  }
}
for (const file of selected) {
  const name = path.relative(root, file);
  try {
    const test = require(file);
    if (typeof test === 'function') await test();
    else if (test && typeof test.run === 'function') await test.run();
    else throw new TypeError('test file harus export function');
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed++;
    failures.push({ name, error: error.stack || error.message });
    console.log(`FAIL ${name}: ${error.message}`);
  }
}
console.log(`\nTEST SUMMARY: ${passed} passed, ${failed} failed, ${passed + failed} total${group ? ` (${group})` : ''}`);
if (failures.length) {
  for (const failure of failures) console.error(`\n[${failure.name}]\n${failure.error}`);
}
process.exitCode = failed ? 1 : 0;

}
runAll().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  if (originalDataDir === undefined) delete process.env.ZCALC_DATA_DIR;
  else process.env.ZCALC_DATA_DIR = originalDataDir;
});
