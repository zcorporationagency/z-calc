#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const intent = require('../reasoning/intent');
const datasetArg = process.argv.find((arg) => arg.startsWith('--dataset='));
const datasetIndex = process.argv.indexOf('--dataset');
const datasetName = datasetArg ? datasetArg.slice('--dataset='.length) : datasetIndex >= 0 ? process.argv[datasetIndex + 1] : 'test';
if (!['dev', 'test'].includes(datasetName)) throw new Error('Gunakan --dataset dev atau --dataset test.');
const datasetPath = path.join(__dirname, '..', 'bench', 'nlp', datasetName, `nlp_intent_${datasetName}.json`);
const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

function expectedCandidateSet(values) { return [...values].sort().join('|'); }

const errors = [];
const confusion = Object.create(null);
let correct = 0;
for (const item of dataset.cases) {
  const actual = intent.detect(item.input, { language: item.language });
  confusion[item.expected] ||= Object.create(null);
  const actualLabel = actual.topic || actual.intent;
  confusion[item.expected][actualLabel] = (confusion[item.expected][actualLabel] || 0) + 1;
  if (actualLabel === item.expected) correct++;
  else errors.push(`${item.id}: expected ${item.expected}; got ${actualLabel}`);
}
let ambiguousCorrect = 0;
for (const item of dataset.ambiguous) {
  const actual = intent.detect(item.input, { language: item.language });
  const candidates = expectedCandidateSet((actual.candidates || []).map((candidate) => candidate.intent));
  const expected = expectedCandidateSet(item.expectedCandidates);
  if (actual.intent === 'ambiguous' && candidates === expected) ambiguousCorrect++;
  else errors.push(`${item.id}: expected ambiguous [${expected}]; got ${actual.intent} [${candidates}]`);
}
let unknownCorrect = 0;
for (const item of dataset.unknown) {
  const actual = intent.detect(item.input, { language: item.language });
  if (actual.intent === 'unknown') unknownCorrect++;
  else errors.push(`${item.id}: expected unknown; got ${actual.intent}`);
}
let typoCorrect = 0;
for (const item of dataset.typos || []) {
  const actual = intent.detect(item.input, { language: item.language });
  const correction = (actual.corrections || []).find((entry) => entry.from === item.correction.from && entry.to === item.correction.to);
  const actualLabel = actual.topic || actual.intent;
  if (actualLabel === item.expected && correction) typoCorrect++;
  else errors.push(`${item.id}: expected ${item.expected} with correction ${item.correction.from}->${item.correction.to}; got ${actualLabel}`);
}

const total = dataset.cases.length;
const accuracy = total ? correct / total : 0;
console.log(`NLP ${datasetName.toUpperCase()} BENCHMARK v${dataset.version}`);
console.log(`Intent classification: ${correct}/${total} (${(accuracy * 100).toFixed(1)}%)`);
console.log(`Dataset: ${path.relative(path.join(__dirname, '..'), datasetPath)}`);
console.log(`Ambiguity detection: ${ambiguousCorrect}/${dataset.ambiguous.length}`);
console.log(`Unknown rejection: ${unknownCorrect}/${dataset.unknown.length}`);
console.log(`Typo recovery: ${typoCorrect}/${(dataset.typos || []).length}`);
console.log('Confidence: heuristic score only; not a calibrated probability.');
console.log('Confusion matrix:');
for (const [expected, row] of Object.entries(confusion)) {
  console.log(`  ${expected}: ${Object.entries(row).map(([actual, count]) => `${actual}=${count}`).join(', ')}`);
}
if (errors.length) {
  console.error(`\nFAILURES (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
}
const pass = accuracy >= 0.95
  && ambiguousCorrect === dataset.ambiguous.length
  && unknownCorrect === dataset.unknown.length
  && typoCorrect === (dataset.typos || []).length;
console.log(`\nRESULT: ${pass ? 'PASS' : 'FAIL'}`);
process.exitCode = pass ? 0 : 1;
