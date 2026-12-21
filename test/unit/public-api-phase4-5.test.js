'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createZCalc } = require('../..');
const config = require('../../config');
const locale = require('../../utils/locale');
const { SessionManager } = require('../../lib/session-manager');

module.exports = () => {
  const root = path.resolve(__dirname, '../..');
  const baselineConfig = config.get();

  // Stable CJS API and JSON-safe results (BigInt/Decimal never leak as instances).
  const calc = createZCalc({ language: 'auto', verification: true });
  assert.equal(calc.headless, true);
  assert.equal(calc.version, require('../../package.json').version);
  const basic = calc.execute('what is 15% of 80');
  assert.equal(basic.success, true);
  assert.equal(basic.result.value, 12);
  assert.equal(basic.result.formatted, '12');
  assert.equal(basic.verification.status, 'CALCULATION_OK');
  const big = calc.execute('2^1000');
  assert.equal(big.result.kind, 'bigint');
  assert.equal(typeof big.result.value, 'string');
  assert.equal(big.result.value.length, 302);
  const decimal = calc.execute('decadd(0.1,0.2)');
  assert.equal(decimal.result.kind, 'decimal');
  assert.equal(decimal.result.value, '0.3');
  const rational = calc.execute('1/3 + 1/6');
  assert.equal(rational.result.formatted, '0.5\n= 1/2');
  assert.equal(rational.result.exact.numerator, '1');
  assert.equal(rational.result.exact.denominator, '2');

  // Expression analysis survives the public headless API and treats the
  // reserved `ans` register as a scalar coefficient in a relative expression.
  const analyzedChain = calc.execute('x=2 lalu x^2', { sessionId: 'analysis:public-api' });
  assert.equal(analyzedChain.result.value, 8);
  assert.match(analyzedChain.explanation.summary, /polinomial kuadrat/);
  assert.match(analyzedChain.explanation.summary, /Koefisien polinomial.*0, 0, 2/);

  // Per-session ans, variables, functions, language, and angle mode are isolated.
  calc.execute('x = 10', { sessionId: 'telegram:tenant-a:chat-1' });
  calc.execute('x = 3', { sessionId: 'telegram:tenant-a:chat-2' });
  assert.equal(calc.execute('x + 1', { sessionId: 'telegram:tenant-a:chat-1' }).result.value, 11);
  assert.equal(calc.execute('x + 1', { sessionId: 'telegram:tenant-a:chat-2' }).result.value, 4);
  calc.execute('2 + 3', { sessionId: 'state:a' });
  calc.execute('10 + 1', { sessionId: 'state:b' });
  assert.equal(calc.execute('ans + 1', { sessionId: 'state:a' }).result.value, 6);
  assert.equal(calc.execute('ans + 1', { sessionId: 'state:b' }).result.value, 12);
  const originalLocale = locale.get();
  locale.set('en');
  try {
    calc.execute('what is 15% of 80', { sessionId: 'locale:en' });
    calc.setLanguage('id', { sessionId: 'locale:id' });
    calc.execute('jumlah 1 sampai 5', { sessionId: 'locale:id' });
    assert.equal(locale.get(), 'en');
  } finally { locale.set(originalLocale); }
  calc.execute('f(x) = x + 1', { sessionId: 'function:a' });
  assert.equal(calc.execute('f(2)', { sessionId: 'function:a' }).result.value, 3);
  assert.throws(() => calc.execute('f(2)', { sessionId: 'function:b' }));
  calc.setLanguage('en', { sessionId: 'language:a' });
  assert.equal(calc.getLanguage({ sessionId: 'language:a' }), 'en');
  assert.equal(calc.getLanguage({ sessionId: 'language:b' }), 'id');
  calc.setAngleMode('rad', { sessionId: 'angle:a' });
  assert.equal(calc.createSession('angle:a').setAngleMode('deg'), 'deg');
  const sessionApi = calc.createSession('session-options-validation');
  assert.throws(() => sessionApi.execute('1+1', null), /executionOptions harus berupa object/);
  assert.throws(() => sessionApi.execute('1+1', 7), /executionOptions harus berupa object/);
  let sessionGetterInvoked = false;
  const unsafeSessionOptions = Object.defineProperty({}, 'explain', { enumerable: true, get() { sessionGetterInvoked = true; return false; } });
  assert.throws(() => sessionApi.execute('1+1', unsafeSessionOptions), /getter\/setter/);
  assert.equal(sessionGetterInvoked, false, 'session.execute must validate descriptors before spreading options');
  let symbolGetterInvoked = false;
  const symbolKey = Symbol('unsafe-option');
  const symbolOptions = Object.defineProperty({}, symbolKey, { enumerable: true, get() { symbolGetterInvoked = true; return true; } });
  assert.throws(() => sessionApi.execute('1+1', symbolOptions), /Symbol key/i);
  assert.equal(symbolGetterInvoked, false, 'Symbol-key getters must be rejected before object spread');
  assert.throws(() => calc.execute('1+1', symbolOptions), /Symbol key/i);
  assert.equal(sessionApi.execute('1+1', { explain: false }).result.value, 2);

  // Per-instance config scopes do not mutate the process-global singleton.
  const limited = createZCalc({ config: { limits: { inputLength: 16 } } });
  assert.throws(() => limited.execute('1 + 2 + 3 + 4 + 5 + 6'), /batas/i);
  assert.equal(createZCalc().execute('1 + 2').result.value, 3);
  assert.equal(config.get(), baselineConfig);
  const noMatrices = createZCalc({ config: { features: { matrices: false } } });
  assert.throws(() => noMatrices.execute('det([[1,2],[3,4]])'), /dinonaktifkan/i);
  assert.equal(createZCalc().execute('det([[1,2],[3,4]])').result.value, -2);
  assert.equal(config.get(), baselineConfig);

  // Input and session validation, bounded sessions, explicit lifecycle.
  assert.throws(() => calc.execute(42), /string/i);
  let safeError;
  try { calc.execute(''); } catch (error) { safeError = error; }
  assert.ok(safeError);
  assert.equal(safeError.stack, undefined);
  assert.throws(() => calc.execute('1+1', { sessionId: '__proto__' }), /sessionId/i);
  assert.throws(() => createZCalc({ unexpected: true }), /tidak dikenal/i);
  assert.throws(() => createZCalc({ config: JSON.parse('{"__proto__":{"polluted":true}}') }), /terlarang/i);
  const bounded = createZCalc({ maxSessions: 1 });
  bounded.execute('1+1', { sessionId: 'only' });
  assert.throws(() => bounded.execute('2+2', { sessionId: 'second' }), /Batas sesi aktif/i);
  assert.equal(bounded.clearSession('only'), true);
  assert.equal(bounded.execute('2+2', { sessionId: 'second' }).result.value, 4);
  assert.equal(calc.hasSession('state:a'), true);
  assert.equal(calc.clearSession('state:a'), true);
  assert.equal(calc.hasSession('state:a'), false);
  calc.close();
  assert.throws(() => calc.execute('1+1'), /sudah ditutup/i);

  // Optional per-session request limiting and lazy session expiry use no timer.
  let now = 1000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const rateLimited = createZCalc({ rateLimit: { maxRequests: 1, windowMs: 1000 } });
    assert.equal(rateLimited.execute('1+1', { sessionId: 'rl:one' }).result.value, 2);
    assert.throws(() => rateLimited.execute('2+2', { sessionId: 'rl:one' }), /Batas permintaan/i);
    now += 1001;
    assert.equal(rateLimited.execute('2+2', { sessionId: 'rl:one' }).result.value, 4);

    let created = 0;
    const manager = new SessionManager({ createPipeline: () => ({ id: ++created }), maxSessions: 1, ttlMs: 1000 });
    manager.get('one');
    now += 1001;
    assert.equal(manager.has('one'), false);
    assert.equal(manager.get('two').id, 2);
  } finally { Date.now = originalNow; }

  // Importing the package must not start the CLI, construct storage, or write to disk.
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-headless-'));
  const dataDir = path.join(temp, 'must-not-be-created');
  try {
    const cjs = spawnSync(process.execPath, ['-e', `const { createZCalc } = require(${JSON.stringify(root)}); const c = createZCalc(); process.stdout.write(String(c.execute('1+2').result.value));`], {
      cwd: root, env: { ...process.env, ZCALC_DATA_DIR: dataDir }, encoding: 'utf8', timeout: 10000,
    });
    assert.equal(cjs.status, 0, cjs.stderr);
    assert.equal(cjs.stdout, '3');
    assert.equal(fs.existsSync(dataDir), false);

    const esm = spawnSync(process.execPath, ['--input-type=module', '-e', `import { createZCalc } from 'z-calc'; const c = createZCalc(); process.stdout.write(String(c.execute('2+3').result.value));`], {
      cwd: root, env: { ...process.env, ZCALC_DATA_DIR: dataDir }, encoding: 'utf8', timeout: 10000,
    });
    assert.equal(esm.status, 0, esm.stderr);
    assert.equal(esm.stdout, '5');
    assert.equal(fs.existsSync(dataDir), false);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }

  // Direct `node index.js --version` remains a CLI; requiring the package above is not.
  const cli = spawnSync(process.execPath, ['index.js', '--version'], { cwd: root, encoding: 'utf8', timeout: 10000 });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stdout, /^Z-CALC V\./);
};
