#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createZCalc } = require('../lib');
const pkg = require('../package.json');

const DEFAULT_DATASET = path.join(__dirname, '../bench/local-solve/regressions.json');
const ACCEPTED_VERIFICATION = new Set(['VERIFIED', 'CALCULATION_OK']);

function numericValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return NaN;
  const normalized = value.trim().replace(/,/g, '');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return NaN;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : NaN;
}

function matchesExpected(actual, expected, tolerance = 1e-8) {
  if (typeof expected === 'number') {
    const actualNumber = numericValue(actual);
    return Number.isFinite(actualNumber)
      && Math.abs(actualNumber - expected) <= tolerance * Math.max(1, Math.abs(expected));
  }
  return String(actual) === String(expected);
}

function loadDataset(file = DEFAULT_DATASET) {
  const absolute = path.resolve(file);
  const dataset = JSON.parse(fs.readFileSync(absolute, 'utf8'));
  if (dataset.schemaVersion !== 1 || !Array.isArray(dataset.cases) || !dataset.cases.length) {
    throw new TypeError('Dataset local solve tidak valid (schemaVersion=1 dan cases wajib diisi).');
  }
  const ids = new Set();
  for (const item of dataset.cases) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id)) throw new TypeError('Setiap kasus harus memiliki id unik.');
    ids.add(item.id);
    if (typeof item.input !== 'string' || !item.input.trim()) throw new TypeError(`${item.id}: input kosong.`);
    if (!(typeof item.expectedValue === 'number' && Number.isFinite(item.expectedValue)) && typeof item.expectedValue !== 'string') {
      throw new TypeError(`${item.id}: expectedValue harus string atau angka finite.`);
    }
    if (item.unit !== undefined && typeof item.unit !== 'string') throw new TypeError(`${item.id}: unit harus berupa string.`);
  }
  return { absolute, dataset };
}

function runBenchmark({ root, datasetPath = DEFAULT_DATASET, language = 'id' } = {}) {
  const { dataset } = loadDataset(datasetPath);
  const calc = createZCalc({ language });
  const failures = [];
  const categoryStats = Object.create(null);
  let solved = 0;
  let verified = 0;
  let correct = 0;

  try {
    for (const [index, item] of dataset.cases.entries()) {
      const category = categoryStats[item.category] ||= { total: 0, solved: 0, verified: 0, correct: 0 };
      category.total++;
      let run;
      try {
        run = calc.execute(item.input, { explain: false, sessionId: `local-solve-bench-${index}` });
      } catch (error) {
        failures.push({ id: item.id, input: item.input, reason: `exception: ${error.message}` });
        continue;
      }

      const isSolved = run?.success === true && Boolean(run.result);
      const isVerified = isSolved && ACCEPTED_VERIFICATION.has(run.verification?.status);
      const valueOk = isVerified && matchesExpected(run.result.value, item.expectedValue);
      const unitOk = item.unit === undefined || String(run.result.unit || '') === item.unit;
      const isCorrect = valueOk && unitOk;

      if (isSolved) { solved++; category.solved++; }
      if (isVerified) { verified++; category.verified++; }
      if (isCorrect) { correct++; category.correct++; }
      else failures.push({
        id: item.id,
        input: item.input,
        reason: run?.error || 'hasil tidak lolos pemeriksaan nilai, unit, atau status verifikasi',
        success: run?.success === true,
        verification: run?.verification?.status || 'NONE',
        value: run?.result?.value,
        unit: run?.result?.unit,
      });
    }
  } finally {
    calc.close();
  }

  const total = dataset.cases.length;
  return {
    packageVersion: pkg.version,
    dataset: path.relative(path.resolve(root || path.join(__dirname, '..')), path.resolve(datasetPath)),
    total,
    solved,
    responseRate: solved / total,
    solveRate: correct / total,
    verified,
    verifiedRate: verified / total,
    correct,
    correctRate: correct / total,
    categories: categoryStats,
    failures,
    passed: correct === total,
  };
}

function main() {
  const result = runBenchmark();
  console.log(`Z-CALC ${result.packageVersion} LOCAL SOLVE BENCHMARK`);
  console.log(`Cases: ${result.total}`);
  console.log(`Engine responses: ${result.solved}/${result.total} (${(result.responseRate * 100).toFixed(1)}%)`);
  console.log(`Verified responses: ${result.verified}/${result.total} (${(result.verifiedRate * 100).toFixed(1)}%)`);
  console.log(`Local solve rate (correct + verified): ${result.correct}/${result.total} (${(result.solveRate * 100).toFixed(1)}%)`);
  for (const [category, stats] of Object.entries(result.categories)) {
    console.log(`  ${category}: ${stats.correct}/${stats.total} correct+verified`);
  }
  if (result.failures.length) {
    console.error(`\nFailures (${result.failures.length}):`);
    for (const failure of result.failures) console.error(`- ${failure.id}: ${failure.reason}`);
  }
  console.log(`\nRESULT: ${result.passed ? 'PASS' : 'FAIL'}`);
  process.exitCode = result.passed ? 0 : 1;
}

if (require.main === module) {
  try { main(); }
  catch (error) { console.error(`Local solve benchmark failed: ${error.message}`); process.exitCode = 1; }
}

module.exports = { loadDataset, matchesExpected, runBenchmark };
