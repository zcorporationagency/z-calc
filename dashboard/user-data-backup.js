'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Atomic = require('../storage/atomic_writer');
const Validator = require('../storage/validator');
const config = require('../config');

const SCHEMA = 'Z-CALC-USER-DATA';
const SCHEMA_VERSION = 1;
const SECRET_KEY = /(?:api[_-]?key|password|passwd|secret|token|credential|private[_-]?key)/i;
const MAX_BACKUP_BYTES = Math.min(50 * 1024 * 1024, Math.max(1024 * 1024, config.get().limits.maxFileBytes + 1024 * 1024));

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
function digest(value) {
  return crypto.createHash('sha256').update(canonical(value)).digest('hex');
}
function redactSecrets(value) {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (!value || typeof value !== 'object') return value;
  // A null-prototype object prevents an imported `__proto__` key from invoking
  // Object.prototype's setter before the database validator can reject it.
  const out = Object.create(null);
  for (const [key, item] of Object.entries(value)) {
    if (SECRET_KEY.test(key)) continue;
    Object.defineProperty(out, key, {
      value: redactSecrets(item), enumerable: true, configurable: true, writable: true,
    });
  }
  return out;
}
function ensurePrivateDirectory(directory) {
  const target = path.resolve(directory);
  fs.mkdirSync(target, { recursive: true, mode: 0o700 });
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`Direktori backup bukan direktori reguler yang aman: ${target}`);
  }
  const flags = fs.constants.O_RDONLY | (fs.constants.O_DIRECTORY || 0) | (fs.constants.O_NOFOLLOW || 0);
  const fd = fs.openSync(target, flags);
  try {
    const opened = fs.fstatSync(fd);
    if (!opened.isDirectory() || opened.dev !== stat.dev || opened.ino !== stat.ino) {
      throw new Error(`Direktori backup berubah ketika dibuka: ${target}`);
    }
    try { fs.fchmodSync(fd, 0o700); } catch { /* Best effort on filesystems without POSIX modes. */ }
    const after = fs.fstatSync(fd);
    if (!after.isDirectory() || after.dev !== opened.dev || after.ino !== opened.ino) {
      throw new Error(`Direktori backup berubah ketika disiapkan: ${target}`);
    }
  } finally { fs.closeSync(fd); }
  return target;
}
function readRegular(file) {
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_BACKUP_BYTES) throw new Error('File backup tidak aman atau melebihi batas ukuran.');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const opened = fs.fstatSync(fd);
    if (opened.dev !== stat.dev || opened.ino !== stat.ino) throw new Error('File backup berubah ketika dibuka.');
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) {
      throw new Error('File backup berubah ketika dibaca.');
    }
    return bytes;
  } finally { fs.closeSync(fd); }
}
function counts(database) {
  return {
    history: Array.isArray(database.history) ? database.history.length : 0,
    variables: database.variables && typeof database.variables === 'object' ? Object.keys(database.variables).length : 0,
    settings: database.settings && typeof database.settings === 'object' ? Object.keys(database.settings).length : 0,
    sessionKeys: database.session && typeof database.session === 'object' ? Object.keys(database.session).length : 0,
    recent: Array.isArray(database.recent) ? database.recent.length : 0,
  };
}

class UserDataBackupManager {
  constructor({ directory, storage }) {
    if (!storage || !storage.db || typeof storage.db.export !== 'function' || typeof storage.db.import !== 'function') {
      throw new TypeError('UserDataBackupManager memerlukan storage database yang kompatibel.');
    }
    this.directory = ensurePrivateDirectory(directory);
    this.storage = storage;
    this.backups = ensurePrivateDirectory(path.join(this.directory, 'user-data-backups'));
    this.rollbackDirectory = ensurePrivateDirectory(path.join(this.backups, '.rollback'));
  }

  _payload() {
    const parsed = JSON.parse(this.storage.db.export());
    const database = redactSecrets(parsed);
    const validation = Validator.validate(database);
    if (!validation.valid) throw new Error(`Database aktif tidak valid: ${validation.errors.join('; ')}`);
    return { database };
  }

  _envelope() {
    const payload = this._payload();
    return {
      schema: SCHEMA,
      schemaVersion: SCHEMA_VERSION,
      appVersion: require('../package.json').version,
      createdAt: new Date().toISOString(),
      payload,
      checksum: `sha256:${digest(payload)}`,
    };
  }

  _safeName() {
    const time = new Date().toISOString().replace(/[:.]/g, '-');
    return `zcalc-user-data-${time}-${crypto.randomBytes(3).toString('hex')}.zcbak.json`;
  }

  create() {
    const envelope = this._envelope();
    const file = path.join(this.backups, this._safeName());
    Atomic.writeFile(file, `${JSON.stringify(envelope, null, 2)}\n`, { mode: 0o600, overwrite: false });
    return { file, createdAt: envelope.createdAt, counts: counts(envelope.payload.database), bytes: fs.statSync(file).size };
  }

  createRollback() {
    // Rollback snapshots are local-only and intentionally retain fields that
    // portable backups redact. They inherit the database's private-file mode.
    const raw = this.storage.db.export();
    const database = JSON.parse(raw);
    const validation = Validator.validate(database);
    if (!validation.valid) throw new Error(`Database aktif tidak valid; rollback dibatalkan: ${validation.errors.join('; ')}`);
    const payload = { database };
    const envelope = {
      schema: SCHEMA,
      schemaVersion: SCHEMA_VERSION,
      appVersion: require('../package.json').version,
      createdAt: new Date().toISOString(),
      purpose: 'local-rollback',
      includesSecrets: true,
      payload,
      checksum: `sha256:${digest(payload)}`,
    };
    const file = path.join(this.rollbackDirectory, `zcalc-rollback-${this._safeName().replace(/^zcalc-user-data-/, '')}`);
    Atomic.writeFile(file, `${JSON.stringify(envelope, null, 2)}\n`, { mode: 0o600, overwrite: false });
    const rollbackFiles = fs.readdirSync(this.rollbackDirectory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /^zcalc-rollback-.*\.zcbak\.json$/.test(entry.name))
      .map((entry) => path.join(this.rollbackDirectory, entry.name))
      .sort();
    for (const stale of rollbackFiles.slice(0, Math.max(0, rollbackFiles.length - 10))) {
      try { fs.unlinkSync(stale); } catch { /* Retain inaccessible snapshots rather than fail the restore. */ }
    }
    return { file, raw, createdAt: envelope.createdAt, counts: counts(database) };
  }

  exportTo(destination) {
    const target = path.resolve(String(destination || ''));
    if (!destination || !String(destination).trim()) throw new Error('Path export harus diisi.');
    const envelope = this._envelope();
    Atomic.writeFile(target, `${JSON.stringify(envelope, null, 2)}\n`, { mode: 0o600, overwrite: false });
    return { file: target, createdAt: envelope.createdAt, counts: counts(envelope.payload.database), bytes: fs.statSync(target).size };
  }

  list() {
    return fs.readdirSync(this.backups, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.isSymbolicLink() && /^zcalc-user-data-.*\.zcbak\.json$/.test(entry.name))
      .map((entry) => {
        const file = path.join(this.backups, entry.name);
        try {
          // Listing is also a health check: parseable JSON with a bad checksum
          // or unsupported schema must not appear as a valid backup in doctor.
          const loaded = this.load(file);
          return { file, createdAt: loaded.envelope.createdAt || null, counts: loaded.counts };
        } catch { return { file, createdAt: null, invalid: true }; }
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  load(filePath) {
    if (typeof filePath !== 'string' || !filePath.trim()) throw new Error('Path backup harus diisi.');
    const file = path.resolve(filePath);
    const envelope = JSON.parse(readRegular(file).toString('utf8'));
    const onlyKeys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) &&
      Object.keys(value).every((key) => allowed.has(key));
    const envelopeKeys = new Set(['schema', 'schemaVersion', 'appVersion', 'createdAt', 'purpose', 'includesSecrets', 'payload', 'checksum']);
    const rollbackEnvelope = envelope && envelope.purpose === 'local-rollback';
    if (!onlyKeys(envelope, envelopeKeys) || envelope.schema !== SCHEMA || envelope.schemaVersion !== SCHEMA_VERSION ||
        typeof envelope.appVersion !== 'string' || envelope.appVersion.length > 64 ||
        typeof envelope.createdAt !== 'string' || !Number.isFinite(Date.parse(envelope.createdAt)) ||
        (rollbackEnvelope && envelope.includesSecrets !== true) ||
        (!rollbackEnvelope && (envelope.purpose !== undefined || envelope.includesSecrets !== undefined)) ||
        (envelope.purpose !== undefined && !rollbackEnvelope) ||
        !onlyKeys(envelope.payload, new Set(['database'])) ||
        !envelope.payload.database || typeof envelope.payload.database !== 'object' || Array.isArray(envelope.payload.database)) {
      throw new Error('Format atau versi backup data tidak didukung.');
    }
    // Validate every recursive structure before canonical checksum traversal.
    // The payload is intentionally limited to one database property; otherwise
    // a deeply nested unknown property could overflow canonical() before reject.
    const validation = Validator.validate(envelope.payload.database);
    if (!validation.valid) throw new Error(`Isi database backup tidak valid: ${validation.errors.join('; ')}`);
    const expected = `sha256:${digest(envelope.payload)}`;
    if (typeof envelope.checksum !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(envelope.checksum) || envelope.checksum !== expected) {
      throw new Error('Checksum backup tidak cocok; file mungkin rusak atau diubah.');
    }
    return { file, envelope, counts: counts(envelope.payload.database) };
  }

  verify(filePath) {
    const result = this.load(filePath);
    return { valid: true, status: 'VALID', file: result.file, createdAt: result.envelope.createdAt, appVersion: result.envelope.appVersion, counts: result.counts };
  }

  preview(filePath) {
    const result = this.load(filePath);
    const db = result.envelope.payload.database;
    return {
      file: result.file,
      createdAt: result.envelope.createdAt,
      appVersion: result.envelope.appVersion,
      counts: result.counts,
      settingKeys: Object.keys(db.settings || {}).sort(),
      language: db.settings && db.settings.lang || 'id',
      numberFormat: db.settings && db.settings.angka || 'id',
      hasAns: Boolean(db.session && Object.prototype.hasOwnProperty.call(db.session, 'ans')),
    };
  }

  restore(filePath, { confirm = false, merge = false } = {}) {
    if (confirm !== true) throw new Error('Restore ditolak. Tambahkan --confirm setelah meninjau preview backup.');
    const incoming = this.load(filePath);
    const rollback = this.createRollback();
    try {
      this.storage.db.import(JSON.stringify(incoming.envelope.payload.database), { merge: Boolean(merge) });
    } catch (error) {
      // Database.import is atomic for ordinary I/O failures; this second import
      // also protects callers if a future storage backend partially commits.
      try { this.storage.db.import(rollback.raw); }
      catch (rollbackError) {
        throw new AggregateError([error, rollbackError], `Restore gagal dan pemulihan otomatis juga gagal. Snapshot aman: ${rollback.file}`);
      }
      throw new Error(`Restore gagal; database dipulihkan dari snapshot. ${error.message}`, { cause: error });
    }
    return {
      restored: true,
      file: incoming.file,
      rollbackFile: rollback.file,
      merge: Boolean(merge),
      counts: incoming.counts,
    };
  }
}

module.exports = { UserDataBackupManager, SCHEMA, SCHEMA_VERSION, canonical, digest, redactSecrets };
