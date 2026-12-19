'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Hash = require('../../utils/hash');
const { executeHashCommand } = require('../../terminal/hash-command');

module.exports = async function run() {
  const sha256 = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
  const text = Hash.hashText('hello');
  assert.equal(text.algorithm, 'sha256');
  assert.equal(text.hex, sha256);
  assert.equal(text.digest, `sha256:${sha256}`);
  assert.equal(text.bytes, 5);
  assert.equal(Hash.verifyText('hello', sha256), true);
  assert.equal(Hash.verifyText('hello', `sha256:${sha256}`), true);
  assert.equal(Hash.verifyText('hello!', sha256), false);
  assert.equal(Hash.hashText('hello', { algorithm: 'SHA-512' }).algorithm, 'sha512');
  assert.ok(Hash.ALGORITHMS.includes('sha256'));
  assert.throws(() => Hash.normalizeAlgorithm('md5'), /tidak didukung\/diizinkan/i);
  assert.throws(() => Hash.normalizeAlgorithm('sha1'), /tidak didukung\/diizinkan/i);
  assert.throws(() => Hash.verifyText('hello', 'not-a-digest'), /format digest/i);
  assert.throws(() => Hash.verifyText('hello', `sha512:${sha256}`, { algorithm: 'sha256' }), /berbeda/i);

  const mac = Hash.hmac('payload', 'unit-test-key');
  assert.equal(mac.algorithm, 'sha256');
  assert.equal(Hash.verifyHmac('payload', 'unit-test-key', mac.digest), true);
  assert.equal(Hash.verifyHmac('tampered', 'unit-test-key', mac.digest), false);
  assert.equal(Hash.verifyHmac('payload', 'unit-test-key', Hash.hmac('payload', 'unit-test-key', { algorithm: 'sha3-256' }).digest), true);
  assert.throws(() => Hash.hmac('payload', ''), /tidak boleh kosong/i);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-hash-'));
  try {
    const file = path.join(dir, 'data with spaces.txt');
    fs.writeFileSync(file, 'hello\nworld', 'utf8');
    const fileHash = await Hash.hashFile(file);
    assert.equal(fileHash.bytes, Buffer.byteLength('hello\nworld'));
    assert.equal(await Hash.verifyFile(file, fileHash.digest), true);
    assert.equal(await Hash.verifyFile(file, text.digest), false);

    const commandText = await executeHashCommand('text "hello"');
    assert.equal(commandText.hex, sha256);
    const commandFile = await executeHashCommand(`file "${file}" --alg=sha512`);
    assert.equal(commandFile.algorithm, 'sha512');
    const commandVerify = await executeHashCommand(`verify "${file}" ${fileHash.digest}`);
    assert.equal(commandVerify.kind, 'verify');
    assert.equal(commandVerify.valid, true);
    assert.equal((await executeHashCommand('algorithms')).kind, 'algorithms');
    await assert.rejects(() => executeHashCommand('text'), /teks belum diberikan/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};