#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', 'dist', 'coverage']);
const files = [];
function walk(directory) {
  let entries;
  try { entries = fs.readdirSync(directory, { withFileTypes: true }); }
  catch (error) { throw new Error(`Tidak dapat membaca ${directory}: ${error.message}`); }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) walk(full);
    } else if (entry.isFile() && entry.name.endsWith('.js')) files.push(full);
  }
}

try {
  walk(ROOT);
  files.sort();
  const failures = [];
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) failures.push({ file: path.relative(ROOT, file), detail: `${result.stderr || result.stdout || `exit ${result.status}`}`.trim() });
  }
  if (failures.length) {
    for (const failure of failures) console.error(`FAIL ${failure.file}\n${failure.detail}`);
    console.error(`Syntax check: ${files.length - failures.length}/${files.length} passed; ${failures.length} failed.`);
    process.exitCode = 1;
  } else {
    console.log(`Syntax check: ${files.length}/${files.length} JavaScript files passed.`);
  }
} catch (error) {
  console.error(error.stack || error.message);
  process.exitCode = 1;
}
