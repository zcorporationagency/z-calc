#!/usr/bin/env node
'use strict';

/**
 * Cumulative pre-commit quality gate for the Z-CALC 7.1 development branch.
 * The package version stays on the current stable release until an explicit release decision.
 */
const { spawnSync } = require('node:child_process');
const pkg = require('../package.json');

const major = Number(process.versions.node.split('.')[0]);
if (!Number.isInteger(major) || major < 22) {
  console.error(`Development check requires Node.js >=22 (current: ${process.version}).`);
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
  console.error(`package.json must retain a stable semver while 7.1 is unreleased (found ${pkg.version}).`);
  process.exit(1);
}

const git = spawnSync('git', ['branch', '--show-current'], { encoding: 'utf8' });
const branch = git.status === 0 ? git.stdout.trim() : '(git metadata unavailable)';
console.log(`Z-CALC ${pkg.version} development quality gate · Node ${process.version} · branch ${branch}`);
console.log('This gate does not create commits, tags, or pushes.');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = [
  ['7.1 Stage 2–5 regression dataset', [process.execPath, ['tools/bench.js', '--file', 'zcalc_7_1_stage45']]],
  ['Complete automated test suite', [npm, ['test']]],
  ['JavaScript syntax check', [npm, ['run', 'check:syntax']]],
  ['Dataset schema and diversity', [npm, ['run', 'dataset:check']]],
  ['Quick benchmark', [npm, ['run', 'bench:quick']]],
  ['Runtime performance and memory observation', [npm, ['run', 'perf:audit']]],
  ['Stable package and release safety gate', [npm, ['run', 'release:check']]],
];

for (let index = 0; index < steps.length; index++) {
  const [label, [command, args]] = steps[index];
  console.log(`\n[${index + 1}/${steps.length}] ${label}`);
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env, cwd: process.cwd() });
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
console.log('\nDevelopment quality gate: ALL PASSED. No commit or push was performed.');
