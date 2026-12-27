'use strict';
const { assert } = require('../util');
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const cli = path.join(__dirname, '../../index.js');
module.exports = () => {
  const r = spawnSync(process.execPath, [cli, '--no-anim', '2+3*4'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /14/);
  const negative = spawnSync(process.execPath, [cli, '--no-anim', '--ascii', '--no-color', '-2^2'], { encoding: 'utf8' });
  assert.equal(negative.status, 0, negative.stderr);
  assert.match(negative.stdout, /-4/);
  const oneShot = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'turunan x^3+2x'], { encoding: 'utf8' });
  assert.equal(oneShot.status, 0, oneShot.stderr);
  assert.match(oneShot.stdout, /3x.*2/);
  const derivativeProduct = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'turunan sin(x)*x'], { encoding: 'utf8' });
  assert.equal(derivativeProduct.status, 0, derivativeProduct.stderr);
  assert.match(derivativeProduct.stdout, /x·cos\(x\) \+ sin\(x\)/);
  const pureImaginary = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'x^2+1=0'], { encoding: 'utf8' });
  assert.equal(pureImaginary.status, 0, pureImaginary.stderr);
  assert.match(pureImaginary.stdout, /x = ±i/);
  const compactFactorial = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', '100!'], { encoding: 'utf8' });
  assert.equal(compactFactorial.status, 0, compactFactorial.stderr);
  assert.match(compactFactorial.stdout, /93326215443944…000000000000 \(158 digit\)/);
  assert.doesNotMatch(compactFactorial.stdout, /9332621544394415268169/);
  const fullFactorial = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', '--full', '100!'], { encoding: 'utf8' });
  assert.equal(fullFactorial.status, 0, fullFactorial.stderr);
  assert.match(fullFactorial.stdout, /93326215443944152681699238856266700490715968264381621468592963895217599993/);
  const solveAlias = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'solve x^2+1=0'], { encoding: 'utf8' });
  assert.equal(solveAlias.status, 0, solveAlias.stderr);
  assert.match(solveAlias.stdout, /i/);
  const matrixSolve = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'solve [[2,1],[1,-1]] b=[5,1]'], { encoding: 'utf8' });
  assert.equal(matrixSolve.status, 0, matrixSolve.stderr);
  assert.match(matrixSolve.stdout, /2/);
  assert.match(matrixSolve.stdout, /1/);

  const hashDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-hash-cli-'));
  const hashEnv = { ...process.env, ZCALC_DATA_DIR: hashDir };
  try {
    const hashText = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', 'hash text hello'], { encoding: 'utf8', env: hashEnv });
    assert.equal(hashText.status, 0, hashText.stderr);
    assert.match(hashText.stdout, /sha256:2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824/);
    const file = path.join(hashDir, 'input file.txt');
    fs.writeFileSync(file, 'checksum target');
    const hashFile = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', `hash file "${file}"`], { encoding: 'utf8', env: hashEnv });
    assert.equal(hashFile.status, 0, hashFile.stderr);
    const digest = hashFile.stdout.match(/sha256:[a-f0-9]{64}/i);
    assert.ok(digest, hashFile.stdout);
    const verify = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', `hash verify "${file}" ${digest[0]}`], { encoding: 'utf8', env: hashEnv });
    assert.equal(verify.status, 0, verify.stderr);
    assert.match(verify.stdout, /CHECKSUM VALID/);
  } finally {
    fs.rmSync(hashDir, { recursive: true, force: true });
  }

  const version = spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' });
  assert.equal(version.status, 0, version.stderr);
  assert.match(version.stdout, new RegExp(require('../../package.json').version.replaceAll('.', '\\.')));
  const keyPromptDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-key-prompt-'));
  try {
    const keyPrompt = spawnSync(process.execPath, [cli, 'aisetting', 'key'], { encoding: 'utf8', env: { ...process.env, ZCALC_DATA_DIR: keyPromptDir } });
    assert.notEqual(keyPrompt.status, 0);
    assert.match(keyPrompt.stdout + keyPrompt.stderr, /terminal interaktif \(TTY\)/i,
      'non-interactive invocation must refuse to request a secret');
    assert.equal(fs.existsSync(path.join(keyPromptDir, 'ai', 'ai-key.json')), false);
  } finally { fs.rmSync(keyPromptDir, { recursive: true, force: true }); }

  const inlineKeyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-inline-key-'));
  try {
    const inlineKey = spawnSync(process.execPath, [cli, 'aisetting', 'key', 'dummy-api-key-canary-12345'], { encoding: 'utf8', env: { ...process.env, ZCALC_DATA_DIR: inlineKeyDir } });
    assert.notEqual(inlineKey.status, 0);
    assert.match(inlineKey.stdout + inlineKey.stderr, /inline.*dinonaktifkan|inline API keys are disabled/i);
    assert.equal(fs.existsSync(path.join(inlineKeyDir, 'ai', 'ai-key.json')), false, 'inline API key must never be persisted');
    assert.equal((inlineKey.stdout + inlineKey.stderr).includes('dummy-api-key-canary-12345'), false, 'CLI must not echo an inline API key');
  } finally { fs.rmSync(inlineKeyDir, { recursive: true, force: true }); }

  const inlinePasswordDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-inline-password-'));
  try {
    const inlinePassword = spawnSync(process.execPath, [cli, 'setpw:\"must-not-be-accepted-123\"'], { encoding: 'utf8', env: { ...process.env, ZCALC_DATA_DIR: inlinePasswordDir } });
    assert.notEqual(inlinePassword.status, 0);
    assert.match(inlinePassword.stdout + inlinePassword.stderr, /dinonaktifkan/i);
  } finally { fs.rmSync(inlinePasswordDir, { recursive: true, force: true }); }

  // Language selection: explicit session flag must not persist, while lang:en must.
  const languageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-language-cli-'));
  const languageEnv = { ...process.env, ZCALC_DATA_DIR: languageDir };
  try {
    const englishSession = spawnSync(process.execPath, [cli, '--no-anim', '--no-color', '--lang=en', 'An object has a mass of 10 kg and accelerates at 2 m/s2. Calculate the force.'], { encoding: 'utf8', env: languageEnv });
    assert.equal(englishSession.status, 0, englishSession.stderr);
    assert.match(englishSession.stdout, /20 N/);
    assert.match(englishSession.stdout, /Formula:/);
    const defaultAfterSession = spawnSync(process.execPath, [cli, 'lang:info'], { encoding: 'utf8', env: languageEnv });
    assert.equal(defaultAfterSession.status, 0, defaultAfterSession.stderr);
    assert.match(defaultAfterSession.stdout, /router\.id\.js/);

    const setEnglish = spawnSync(process.execPath, [cli, 'lang:en'], { encoding: 'utf8', env: languageEnv });
    assert.equal(setEnglish.status, 0, setEnglish.stderr);
    assert.match(setEnglish.stdout, /English router enabled and saved/);
    const persistentEnglish = spawnSync(process.execPath, [cli, 'lang'], { encoding: 'utf8', env: languageEnv });
    assert.equal(persistentEnglish.status, 0, persistentEnglish.stderr);
    assert.match(persistentEnglish.stdout, /router\.en\.js/);
    const englishAIStatus = spawnSync(process.execPath, [cli, 'ai', 'status'], { encoding: 'utf8', env: languageEnv });
    assert.equal(englishAIStatus.status, 0, englishAIStatus.stderr);
    assert.match(englishAIStatus.stdout, /AI Brain settings/);
    assert.match(englishAIStatus.stdout, /API key: not configured/);
    assert.match(englishAIStatus.stdout, /Configuration commands/);
    const resetLanguage = spawnSync(process.execPath, [cli, 'lang:reset'], { encoding: 'utf8', env: languageEnv });
    assert.equal(resetLanguage.status, 0, resetLanguage.stderr);
    const resetInfo = spawnSync(process.execPath, [cli, 'lang:info'], { encoding: 'utf8', env: languageEnv });
    assert.equal(resetInfo.status, 0, resetInfo.stderr);
    assert.match(resetInfo.stdout, /router\.id\.js/);
  } finally {
    fs.rmSync(languageDir, { recursive: true, force: true });
  }

  // Non-TTY modes must show a static Easter egg and never wait for Ctrl+C.
  const eggArg = spawnSync(process.execPath, [cli, 'gua - dia'], { encoding: 'utf8', timeout: 3000 });
  assert.equal(eggArg.status, 0, eggArg.stderr);
  assert.match(eggArg.stdout, /Z-CALC EASTER EGG/);
  assert.match(eggArg.stdout, /hanya dianimasikan/);
  const eggPipe = spawnSync(process.execPath, [cli], { input: 'gua - dia\n', encoding: 'utf8', timeout: 3000 });
  assert.equal(eggPipe.status, 0, eggPipe.stderr);
  assert.match(eggPipe.stdout, /jika kau memang/);
  assert.match(eggPipe.stdout, /hanya dianimasikan/);

  // Memory purge is a safe visual trigger: the command is never executed by a shell.
  const memoryEggArg = spawnSync(process.execPath, [cli, 'rm -rf ~/memory'], { encoding: 'utf8', timeout: 3000 });
  assert.equal(memoryEggArg.status, 0, memoryEggArg.stderr);
  assert.match(memoryEggArg.stdout, /loving you is losing game/);
  assert.match(memoryEggArg.stdout, /199 memories/);
  assert.match(memoryEggArg.stdout, /99% Succeed/);
  assert.match(memoryEggArg.stdout, /1% Error/);
  assert.match(memoryEggArg.stdout, /\/memory\/she\/why_i_still_love_you/);
  assert.match(memoryEggArg.stdout, /tidak ada file yang dihapus/);

  const memoryEggPipe = spawnSync(process.execPath, [cli], { input: 'rm -rf ~/memory\n', encoding: 'utf8', timeout: 3000 });
  assert.equal(memoryEggPipe.status, 0, memoryEggPipe.stderr);
  assert.match(memoryEggPipe.stdout, /cat status.log/);
  assert.match(memoryEggPipe.stdout, /cat error.log/);
  assert.match(memoryEggPipe.stdout, /why_i_still_love_you/);

  const overlong = spawnSync(process.execPath, [cli, '--no-anim', '1'.repeat(4097)], { encoding: 'utf8', timeout: 3000 });
  assert.notEqual(overlong.status, 0);
  assert.match(overlong.stderr + overlong.stdout, /melebihi batas 4096 karakter/);

  const missingInputFile = spawnSync(process.execPath, [cli, '-f'], { encoding: 'utf8', timeout: 3000 });
  assert.equal(missingInputFile.status, 2);
  assert.match(missingInputFile.stderr, /-f memerlukan path file/);
  const missingOutputFile = spawnSync(process.execPath, [cli, '-f', 'soal.txt', '-o'], { encoding: 'utf8', timeout: 3000 });
  assert.equal(missingOutputFile.status, 2);
  assert.match(missingOutputFile.stderr, /-o memerlukan path output/);
};
