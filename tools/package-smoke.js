#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const pkg = require('../package.json');
const root = path.resolve(__dirname, '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-package-smoke-'));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || root,
    encoding: 'utf8',
    env: { ...process.env, ...(options.env || {}) },
    maxBuffer: 8 * 1024 * 1024,
    timeout: options.timeout || 120_000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed (${result.status}).\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout;
}

try {
  const packed = JSON.parse(run(npm, ['pack', '--json', '--pack-destination', temp]))[0];
  assert.equal(packed.name, pkg.name);
  assert.equal(packed.version, pkg.version);
  const files = packed.files.map((item) => item.path);
  assert(files.some((name) => name.startsWith('layer7/adapters/')), 'Layer 07 adapters must be shipped');
  assert(files.some((name) => name.startsWith('layer7/integrations/')), 'Layer 07 integrations must be shipped');
  assert.equal(files.some((name) => name.startsWith('adapters/')), false, 'legacy root adapters must not be shipped');
  assert.equal(files.some((name) => name.startsWith('integrations/')), false, 'legacy root integrations must not be shipped');
  const forbidden = files.filter((name) =>
    /^storage\/data\/(?!\.gitkeep$|\.npmignore$)/.test(name) ||
    /(?:^|\/)(?:ai-key\.json|auth\.json|backup-hmac\.key)$|(?:^|\/)\.env(?:\.|$)|\.(?:pem|p12|pfx)$/i.test(name) ||
    name.startsWith('test/') || name.startsWith('bench/'));
  assert.deepEqual(forbidden, [], `Sensitive or test-only files found in package: ${forbidden.join(', ')}`);

  const tarball = path.join(temp, packed.filename);
  const consumer = path.join(temp, 'consumer');
  fs.mkdirSync(consumer, { recursive: true });
  run(npm, ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', consumer, tarball], { cwd: consumer });

  const cjsProbe = `
    const assert = require('node:assert/strict');
    const { createZCalc } = require('z-calc');
    const adapters = require('z-calc/layer7/adapters');
    const llm = require('z-calc/layer7/integrations');
    assert.equal(typeof createZCalc, 'function');
    assert.equal(typeof adapters.createAdapterBridge, 'function');
    assert.equal(typeof adapters.createMemoryIdempotencyStore, 'function');
    assert.equal(typeof llm.createLlmToolBridge, 'function');
    assert.equal(typeof llm.createCustomLlmAdapter, 'function');
    assert.equal(typeof llm.createUniversalLlmAdapter, 'function');
    const calc = createZCalc({ language: 'en' });
    const sharedStore = adapters.createMemoryIdempotencyStore({ maxEntries: 50 });
    const adapterBridge = adapters.createAdapterBridge({ calc, adapters: [adapters.createWebAdapter()], idempotencyStore: sharedStore });
    assert.deepEqual(adapterBridge.platforms(), ['web']);
    assert.throws(() => require('z-calc/adapters'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    assert.throws(() => require('z-calc/integrations/llm'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    const custom = llm.createCustomLlmAdapter({ calc: { execute: () => ({}) }, normalizeResponse: () => [] });
    assert.equal(custom.protocol, 'custom');
    assert.equal(typeof custom.createRequest, 'function');
    assert.equal(calc.execute('6*7', { sessionId: 'package-cjs' }).result.value, 42);
    calc.close();
  `;
  run(process.execPath, ['-e', cjsProbe], { cwd: consumer });

  const esmProbe = `
    import assert from 'node:assert/strict';
    import { createZCalc } from 'z-calc';
    import { createAdapterBridge, createWebAdapter, createMemoryIdempotencyStore } from 'z-calc/layer7/adapters';
    import { createLlmToolBridge, createCustomLlmAdapter, createUniversalLlmAdapter } from 'z-calc/layer7/integrations';
    assert.equal(typeof createAdapterBridge, 'function');
    assert.equal(typeof createWebAdapter, 'function');
    assert.equal(typeof createMemoryIdempotencyStore, 'function');
    assert.equal(typeof createLlmToolBridge, 'function');
    assert.equal(typeof createCustomLlmAdapter, 'function');
    assert.equal(typeof createUniversalLlmAdapter, 'function');
    const calc = createZCalc({ language: 'en' });
    const sharedStore = createMemoryIdempotencyStore({ maxEntries: 50 });
    const adapterBridge = createAdapterBridge({ calc, adapters: [createWebAdapter()], idempotencyStore: sharedStore });
    assert.deepEqual(adapterBridge.platforms(), ['web']);
    await assert.rejects(import('z-calc/adapters'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    await assert.rejects(import('z-calc/integrations/llm'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
    const custom = createCustomLlmAdapter({ calc: { execute: () => ({}) }, normalizeResponse: () => [] });
    assert.equal(custom.protocol, 'custom');
    assert.equal(typeof custom.createRequest, 'function');
    assert.equal(calc.execute('7*8', { sessionId: 'package-esm' }).result.value, 56);
    calc.close();
  `;
  run(process.execPath, ['--input-type=module', '-e', esmProbe], { cwd: consumer });

  const cli = path.join(consumer, 'node_modules', '.bin', process.platform === 'win32' ? 'z-calc.cmd' : 'z-calc');
  const cliOutput = run(cli, ['--version'], { cwd: consumer, env: { ZCALC_DATA_DIR: path.join(temp, 'must-not-be-created') } });
  assert.match(cliOutput, new RegExp(`Z-CALC V\\.${pkg.version.replaceAll('.', '\\.')}`));

  console.log(`Package consumer smoke: PASS · ${packed.files.length} package files · CommonJS · ESM · adapters · LLM bridge · CLI.`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
