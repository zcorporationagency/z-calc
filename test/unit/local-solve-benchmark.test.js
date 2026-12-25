'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { loadDataset, matchesExpected, runBenchmark } = require('../../tools/local-solve-benchmark');

module.exports = () => {
  const datasetPath = path.join(__dirname, '../../bench/local-solve/regressions.json');
  const { dataset } = loadDataset(datasetPath);
  const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, '../../bench/local-solve/baseline-p5.json'), 'utf8'));
  const p7Baseline = JSON.parse(fs.readFileSync(path.join(__dirname, '../../bench/local-solve/baseline-p7.json'), 'utf8'));
  assert.equal(p7Baseline.total, 25);
  assert.equal(p7Baseline.correct, 24);
  assert.equal(p7Baseline.solveRate, 0.96);
  assert.equal(dataset.cases.length, 25);
  assert.equal(baseline.total, 25);
  assert.equal(baseline.correct, 21);
  assert.equal(baseline.correctRate, 0.84);
  assert.equal(baseline.solveRate, 0.84);
  assert.ok(dataset.cases.some((item) => item.id === 'word-problem-multiple-purchases-rp-prefix'));
  assert.equal(new Set(dataset.cases.map((item) => item.id)).size, 25);
  assert.equal(matchesExpected('66.6666666667', 200 / 3), true);
  assert.equal(matchesExpected('not-a-number', 42), false);

  const result = runBenchmark({ datasetPath });
  assert.equal(result.total, 25);
  assert.equal(result.solved, 25);
  assert.equal(result.responseRate, 1);
  assert.equal(result.verified, 25);
  assert.equal(result.correct, 25);
  assert.equal(result.solveRate, 1);
  assert.equal(result.passed, true);
};
