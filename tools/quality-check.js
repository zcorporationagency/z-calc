#!/usr/bin/env node
'use strict';

/**
 * Cumulative quality gate for the declared stable Z-CALC package.
 * This gate validates the declared stable package; it never creates commits, tags, or pushes.
 */
const { spawnSync } = require('node:child_process');
const pkg = require('../package.json');

const major = Number(process.versions.node.split('.')[0]);
if (!Number.isInteger(major) || major < 22) {
  console.error(`Quality check requires Node.js >=22 (current: ${process.version}).`);
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
  console.error(`package.json must declare a stable semver (found ${pkg.version}).`);
  process.exit(1);
}

const git = spawnSync('git', ['branch', '--show-current'], { encoding: 'utf8' });
const branch = git.status === 0 ? git.stdout.trim() : '(git metadata unavailable)';
console.log(`Z-CALC ${pkg.version} release quality gate · Node ${process.version} · branch ${branch}`);
console.log('This gate does not create commits, tags, or pushes.');

const node = process.execPath;
const steps = [
  ['Carried-forward math correctness regression corpus', [node, ['tools/bench.js', '--file', 'math_correctness_7_2']]],
  ['JavaScript syntax check', [node, ['tools/check-syntax.js']]],
  ['Dataset schema validation', [node, ['tools/bench.js', '--validate']]],
  ['Quick benchmark sample', [node, ['tools/bench.js', '--per-pattern', '1']]],
  ['Local solve-rate benchmark', [node, ['tools/local-solve-benchmark.js']]],
  ['Runtime performance and memory observation', [node, ['tools/performance-audit.js', '--iterations', '5', '--warmup', '1']]],
  ['Stable package and release safety gate', [node, ['tools/release-check.js']]],
];

for (let index = 0; index < steps.length; index++) {
  const [label, [command, args]] = steps[index];
  console.log(`\n[${index + 1}/${steps.length}] ${label}`);
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env, cwd: process.cwd(), timeout: 120_000 });
  if (result.error) {
    console.error(`Could not start ${command}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`FAILED: ${label} (exit ${result.status ?? 'unknown'}).`);
    process.exit(result.status || 1);
  }
  console.log(`PASSED: ${label}`);
}
console.log('\nRelease quality gate: ALL PASSED. No commit or push was performed.');
