'use strict';

/**
 * Hashing helpers for checksums and integrity checks.
 *
 * Weak legacy digests (MD5/SHA-1) are deliberately excluded. SHA-256 is the
 * default; file operations stream data so large files are not loaded at once.
 */
const crypto = require('crypto');
const fs = require('fs');

const DEFAULT_ALGORITHM = 'sha256';
const PREFERRED_ALGORITHMS = Object.freeze([
  'sha256', 'sha384', 'sha512', 'sha3-256', 'sha3-512', 'blake2b512',
]);
const AVAILABLE = new Set(crypto.getHashes().map((name) => name.toLowerCase()));
const ALGORITHMS = Object.freeze(PREFERRED_ALGORITHMS.filter((name) => AVAILABLE.has(name)));
const ALLOWED = new Set(ALGORITHMS);
const ALIASES = Object.freeze({
  'sha-256': 'sha256',
  'sha-384': 'sha384',
  'sha-512': 'sha512',
  sha3_256: 'sha3-256',
  sha3_512: 'sha3-512',
  'blake2b-512': 'blake2b512',
});

function normalizeAlgorithm(algorithm = DEFAULT_ALGORITHM) {
  if (typeof algorithm !== 'string' || !algorithm.trim()) {
    throw new TypeError('Algoritma hash harus berupa teks yang tidak kosong.');
  }
  const input = algorithm.trim().toLowerCase();
  const canonical = ALIASES[input] || input;
  if (!ALLOWED.has(canonical)) {
    throw new TypeError(`Algoritma tidak didukung/diizinkan: ${algorithm}. Pilihan: ${ALGORITHMS.join(', ')}.`);
  }
  return canonical;
}

function asBuffer(value) {
  if (Buffer.isBuffer(value)) return value;
  if (typeof value === 'string') return Buffer.from(value, 'utf8');
  if (ArrayBuffer.isView(value)) return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  throw new TypeError('Data hash harus berupa string, Buffer, atau TypedArray.');
}

function resultFor(algorithm, hex, bytes) {
  return Object.freeze({ algorithm, hex, digest: `${algorithm}:${hex}`, bytes });
}

function hashBuffer(data, options = {}) {
  const algorithm = normalizeAlgorithm(options.algorithm);
  const buffer = asBuffer(data);
  const hex = crypto.createHash(algorithm).update(buffer).digest('hex');
  return resultFor(algorithm, hex, buffer.byteLength);
}

function hashText(text, options = {}) {
  if (typeof text !== 'string') throw new TypeError('Teks yang akan di-hash harus berupa string.');
  return hashBuffer(Buffer.from(text, 'utf8'), options);
}

async function hashStream(stream, options = {}) {
  if (!stream || typeof stream[Symbol.asyncIterator] !== 'function') {
    throw new TypeError('Sumber hash harus berupa readable stream.');
  }
  const algorithm = normalizeAlgorithm(options.algorithm);
  const hash = crypto.createHash(algorithm);
  let bytes = 0;
  for await (const chunk of stream) {
    const buffer = asBuffer(chunk);
    bytes += buffer.byteLength;
    hash.update(buffer);
  }
  return resultFor(algorithm, hash.digest('hex'), bytes);
}

async function hashFile(filePath, options = {}) {
  if (typeof filePath !== 'string' || !filePath.trim()) throw new TypeError('Path file harus berupa string yang tidak kosong.');
  const stream = fs.createReadStream(filePath);
  return hashStream(stream, options);
}

function parseExpected(expected, defaultAlgorithm = DEFAULT_ALGORITHM) {
  if (typeof expected !== 'string' || !expected.trim()) throw new TypeError('Digest pembanding harus berupa teks hex atau algoritma:hex.');
  const value = expected.trim();
  const colon = value.indexOf(':');
  let algorithm = normalizeAlgorithm(defaultAlgorithm);
  let hex = value;
  if (colon > 0) {
    algorithm = normalizeAlgorithm(value.slice(0, colon));
    hex = value.slice(colon + 1);
  }
  if (!/^[a-f\d]+$/i.test(hex) || hex.length % 2 !== 0) {
    throw new TypeError('Format digest tidak valid; gunakan hex atau algoritma:hex.');
  }
  return { algorithm, hex: hex.toLowerCase() };
}

function safeHexEqual(actualHex, expectedHex) {
  if (typeof actualHex !== 'string' || typeof expectedHex !== 'string') return false;
  if (!/^[a-f\d]+$/i.test(actualHex) || !/^[a-f\d]+$/i.test(expectedHex)) return false;
  const actual = Buffer.from(actualHex, 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function verifyBuffer(data, expected, options = {}) {
  const parsed = parseExpected(expected, options.algorithm || DEFAULT_ALGORITHM);
  if (options.algorithm && normalizeAlgorithm(options.algorithm) !== parsed.algorithm) {
    throw new TypeError('Algoritma yang diminta berbeda dari algoritma pada digest pembanding.');
  }
  const actual = hashBuffer(data, { algorithm: parsed.algorithm });
  return safeHexEqual(actual.hex, parsed.hex);
}

function verifyText(text, expected, options = {}) {
  if (typeof text !== 'string') throw new TypeError('Teks yang diverifikasi harus berupa string.');
  return verifyBuffer(Buffer.from(text, 'utf8'), expected, options);
}

async function verifyFile(filePath, expected, options = {}) {
  const parsed = parseExpected(expected, options.algorithm || DEFAULT_ALGORITHM);
  if (options.algorithm && normalizeAlgorithm(options.algorithm) !== parsed.algorithm) {
    throw new TypeError('Algoritma yang diminta berbeda dari algoritma pada digest pembanding.');
  }
  const actual = await hashFile(filePath, { algorithm: parsed.algorithm });
  return safeHexEqual(actual.hex, parsed.hex);
}

function hmac(data, key, options = {}) {
  if (typeof key !== 'string' && !Buffer.isBuffer(key) && !ArrayBuffer.isView(key)) {
    throw new TypeError('Kunci HMAC harus berupa string, Buffer, atau TypedArray.');
  }
  const algorithm = normalizeAlgorithm(options.algorithm);
  const keyBytes = typeof key === 'string' ? Buffer.from(key, 'utf8') : asBuffer(key);
  if (keyBytes.byteLength === 0) throw new TypeError('Kunci HMAC tidak boleh kosong.');
  const buffer = asBuffer(data);
  const hex = crypto.createHmac(algorithm, keyBytes).update(buffer).digest('hex');
  return resultFor(algorithm, hex, buffer.byteLength);
}

function verifyHmac(data, key, expected, options = {}) {
  const parsed = parseExpected(expected, options.algorithm || DEFAULT_ALGORITHM);
  if (options.algorithm && normalizeAlgorithm(options.algorithm) !== parsed.algorithm) {
    throw new TypeError('Algoritma yang diminta berbeda dari algoritma pada digest pembanding.');
  }
  const actual = hmac(data, key, { algorithm: parsed.algorithm });
  return safeHexEqual(actual.hex, parsed.hex);
}

module.exports = {
  DEFAULT_ALGORITHM,
  ALGORITHMS,
  normalizeAlgorithm,
  hashBuffer,
  hashText,
  hashStream,
  hashFile,
  verifyBuffer,
  verifyText,
  verifyFile,
  hmac,
  verifyHmac,
};
