'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { writeFile } = require('../storage/atomic_writer');
const scrypt = promisify(crypto.scrypt);

const SCRYPT = Object.freeze({ N: 1 << 15, r: 8, p: 1, keylen: 32, maxmem: 64 * 1024 * 1024 });
const MAX_FAILURES = 5;
const LOCK_MS = 60_000;

function safeReadJson(file) {
  let stat;
  try { stat = fs.lstatSync(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 32 * 1024) throw new Error('File autentikasi tidak aman atau ukurannya tidak valid.');
  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
  const fd = fs.openSync(file, flags);
  try {
    const opened = fs.fstatSync(fd);
    if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino) throw new Error('File autentikasi berubah saat dibuka.');
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || after.ctimeMs !== opened.ctimeMs || bytes.length !== after.size) throw new Error('File autentikasi berubah saat dibaca.');
    return JSON.parse(bytes.toString('utf8'));
  } finally { fs.closeSync(fd); }
}

class DashboardAuth {
  constructor(directory) {
    this.directory = path.resolve(directory);
    this.file = path.join(this.directory, 'auth.json');
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.directory, 0o700); } catch {}
  }

  _read() {
    const value = safeReadJson(this.file);
    if (value === null) return null;
    if (!value || value.schema !== 1 || typeof value.username !== 'string') throw new Error('Konfigurasi akun Calc Dashboard rusak.');
    if (value.passwordHash !== null && (typeof value.passwordHash !== 'string' || !/^[a-f0-9]{64}$/.test(value.passwordHash))) throw new Error('Hash password Calc Dashboard tidak valid.');
    if (value.salt !== null && (typeof value.salt !== 'string' || !/^[a-f0-9]{32}$/.test(value.salt))) throw new Error('Salt password Calc Dashboard tidak valid.');
    return value;
  }

  _write(value) {
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFile(this.file, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
    try { fs.chmodSync(this.file, 0o600); } catch {}
  }

  status() {
    const value = this._read();
    return {
      configured: Boolean(value && value.username && value.passwordHash && value.salt),
      username: value ? value.username : null,
      usernameSaved: Boolean(value && value.username),
      passwordSaved: Boolean(value && value.passwordHash && value.salt),
      lockedUntil: value && Number.isFinite(value.lockUntil) ? value.lockUntil : 0,
    };
  }

  async setUsername(username, { allowReplace = false } = {}) {
    const name = String(username || '').trim();
    if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(name)) throw new Error('Username harus 3–32 karakter: huruf, angka, titik, garis bawah, atau minus.');
    const current = this._read();
    if (current && current.passwordHash && !allowReplace) throw new Error('Akun sudah aktif. Login ke Calc Dashboard terlebih dahulu untuk mengganti username.');
    this._write({
      schema: 1,
      username: name,
      salt: current && current.salt || null,
      passwordHash: current && current.passwordHash || null,
      failedAttempts: 0,
      lockUntil: 0,
      updatedAt: new Date().toISOString(),
    });
    return name;
  }

  async setPassword(password, { allowReplace = false } = {}) {
    const pass = String(password ?? '');
    if (pass.length < 10 || pass.length > 128) throw new Error('Password harus 10–128 karakter. Gunakan kombinasi yang sulit ditebak.');
    const current = this._read();
    if (!current || !current.username) throw new Error('Atur username terlebih dahulu dengan setusn:"nama".');
    if (current.passwordHash && !allowReplace) throw new Error('Password akun sudah aktif. Login terlebih dahulu untuk menggantinya.');
    const salt = crypto.randomBytes(16);
    const derived = await scrypt(pass, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem });
    this._write({
      schema: 1,
      username: current.username,
      salt: salt.toString('hex'),
      passwordHash: Buffer.from(derived).toString('hex'),
      kdf: { name: 'scrypt', N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, keylen: SCRYPT.keylen },
      failedAttempts: 0,
      lockUntil: 0,
      updatedAt: new Date().toISOString(),
    });
    return true;
  }

  async verify(username, password) {
    const current = this._read();
    if (!current || !current.username || !current.passwordHash || !current.salt) return { ok: false, reason: 'not-configured' };
    const now = Date.now();
    if (Number.isFinite(current.lockUntil) && current.lockUntil > now) return { ok: false, reason: 'locked', retryAfterMs: current.lockUntil - now };

    const suppliedName = String(username || '').trim().slice(0, 32);
    const nameA = Buffer.from(suppliedName.toLocaleLowerCase('en-US'));
    const nameB = Buffer.from(current.username.toLocaleLowerCase('en-US'));
    const nameOk = nameA.length === nameB.length && crypto.timingSafeEqual(nameA, nameB);
    const salt = Buffer.from(current.salt, 'hex');
    const suppliedPassword = String(password ?? '');
    const passwordLengthOk = suppliedPassword.length >= 10 && suppliedPassword.length <= 128;
    const boundedPassword = suppliedPassword.slice(0, 128);
    const actual = Buffer.from(await scrypt(boundedPassword, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem }));
    const expected = Buffer.from(current.passwordHash, 'hex');
    const passHashOk = actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
    const passOk = passwordLengthOk && passHashOk;
    if (nameOk && passOk) {
      this._write({ ...current, failedAttempts: 0, lockUntil: 0, lastLoginAt: new Date().toISOString() });
      return { ok: true, username: current.username };
    }
    const failedAttempts = (Number.isInteger(current.failedAttempts) ? current.failedAttempts : 0) + 1;
    const lockUntil = failedAttempts >= MAX_FAILURES ? now + LOCK_MS : 0;
    this._write({ ...current, failedAttempts, lockUntil });
    return { ok: false, reason: lockUntil ? 'locked' : 'invalid', retryAfterMs: lockUntil ? LOCK_MS : 0 };
  }
}

module.exports = { DashboardAuth, SCRYPT, MAX_FAILURES, LOCK_MS };
