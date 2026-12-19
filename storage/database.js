'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');
const V = require('./validator');
const S = require('./serializer');
const Atomic = require('./atomic_writer');
const config = require('../config');
const runtime = config.runtime;

const WRITABLE_KEYS = new Set(['history', 'recent', 'variables', 'settings', 'session']);

class Database {
  constructor(file) {
    if (!file && runtime.packageInstalledUnderNodeModules && !process.env.ZCALC_DATA_DIR &&
        path.resolve(config.get().runtime.dataDir) === path.resolve(runtime.dataDir)) {
      this.migration = runtime.migrateLegacyData({ dataDir: config.get().runtime.dataDir });
    }
    this.file = file || path.join(config.get().runtime.dataDir, 'database.json');
    this.data = V.defaults();
    this.loaded = false;
    this.queue = Promise.resolve();
    this.diskFingerprint = undefined;
  }

  ensure() {
    const directory = path.dirname(this.file);
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    // Reject a symlink at the actual data-directory boundary. Parent paths may
    // legitimately be symlinked by the OS (for example macOS /var), but the
    // selected data directory itself must be a real directory.
    const stat = fs.lstatSync(directory);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`Direktori database tidak aman (symlink/bukan direktori): ${directory}`);
    }
    if (process.platform !== 'win32') {
      const flags = fs.constants.O_RDONLY | (fs.constants.O_DIRECTORY || 0) | (fs.constants.O_NOFOLLOW || 0);
      const fd = fs.openSync(directory, flags);
      try {
        const opened = fs.fstatSync(fd);
        if (!opened.isDirectory() || opened.dev !== stat.dev || opened.ino !== stat.ino) {
          throw new Error(`Direktori database berubah ketika dibuka: ${directory}`);
        }
        try { fs.fchmodSync(fd, 0o700); } catch { /* Best effort for filesystems without POSIX modes. */ }
        const after = fs.fstatSync(fd);
        if (!after.isDirectory() || after.dev !== opened.dev || after.ino !== opened.ino) {
          throw new Error(`Direktori database berubah ketika disiapkan: ${directory}`);
        }
      } finally { fs.closeSync(fd); }
    }
  }

  _quarantine(reason) {
    const backup = `${this.file}.corrupt-${Date.now()}-${process.pid}`;
    try {
      fs.renameSync(this.file, backup);
    } catch (error) {
      throw new Error(`Database tidak valid (${reason}) dan tidak dapat dikarantina tanpa risiko kehilangan data: ${error.message}`, { cause: error });
    }
    this.data = V.defaults();
    this.diskFingerprint = null;
    this.lastRecovery = { message: reason, backup };
    this.loaded = true;
    this.saveSync();
    return this.data;
  }

  load() {
    this.ensure();
    let stat;
    try { stat = fs.lstatSync(this.file); }
    catch (error) {
      if (error.code !== 'ENOENT') throw new Error(`Database tidak dapat diperiksa; file tidak diubah: ${error.message}`, { cause: error });
      this.loaded = true;
      this.diskFingerprint = null;
      try { this.saveSync(); }
      catch (saveError) {
        // Another process may have initialized the database after the ENOENT
        // check. Reload it instead of replacing its newly-created contents.
        if (saveError.code === 'ZCALC_DATABASE_CONFLICT') return this.load();
        throw saveError;
      }
      return this.data;
    }

    if (stat.isSymbolicLink() || !stat.isFile()) {
      return this._quarantine('Path database bukan file reguler yang aman.');
    }
    const maxBytes = config.get().limits.maxFileBytes;
    // Oversized files may be valid data created under a different limit. Never
    // quarantine or replace them automatically; let the operator decide.
    if (stat.size > maxBytes) {
      const error = new Error(`Ukuran database ${stat.size} byte melebihi batas ${maxBytes} byte. File dipertahankan tanpa perubahan.`);
      error.code = 'ZCALC_DATABASE_TOO_LARGE';
      throw error;
    }

    let raw;
    try {
      const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
      try {
        const opened = fs.fstatSync(fd);
        if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino) {
          throw new Error('File database berubah ketika dibuka.');
        }
        const bytes = fs.readFileSync(fd);
        const after = fs.fstatSync(fd);
        if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) {
          throw new Error('File database berubah ketika dibaca.');
        }
        raw = bytes.toString('utf8');
      } finally { fs.closeSync(fd); }
    } catch (error) {
      // Permission, descriptor, and transient I/O errors must not be mistaken
      // for corruption. Keep the original file in place and surface the cause.
      throw new Error(`Database tidak dapat dibaca; file dipertahankan tanpa perubahan: ${error.message}`, { cause: error });
    }

    let parsed;
    try { parsed = S.parse(raw); }
    catch (error) { return this._quarantine(`JSON database rusak: ${error.message}`); }

    const check = V.validate(parsed);
    if (!check.valid) {
      const unsupportedVersion = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.version !== 1;
      const error = new Error(`${unsupportedVersion ? 'Versi/schema database tidak didukung' : 'Schema database tidak valid'}: ${check.errors.join('; ')}. File dipertahankan tanpa perubahan.`);
      error.code = unsupportedVersion ? 'ZCALC_DATABASE_VERSION' : 'ZCALC_DATABASE_SCHEMA';
      throw error;
    }

    this.data = { ...V.defaults(), ...parsed };
    this.diskFingerprint = this._fingerprint(raw);
    // Lock down old database files without replacing their contents.
    try { fs.chmodSync(this.file, 0o600); } catch { /* If chmod is denied, do not rewrite the database. */ }
    this.loaded = true;
    return this.data;
  }
  _fingerprint(value) {
    return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
  }

  _currentFingerprint() {
    let stat;
    try { stat = fs.lstatSync(this.file); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('Path database berubah menjadi symlink/bukan file reguler.');
    if (stat.size > config.get().limits.maxFileBytes) throw new Error('Database di disk melebihi batas ukuran; perubahan ditolak.');
    const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const opened = fs.fstatSync(fd);
      if (opened.dev !== stat.dev || opened.ino !== stat.ino || !opened.isFile()) throw new Error('Database di disk berubah ketika diperiksa.');
      const bytes = fs.readFileSync(fd);
      const after = fs.fstatSync(fd);
      if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) {
        throw new Error('Database di disk berubah ketika diperiksa.');
      }
      return this._fingerprint(bytes.toString('utf8'));
    } finally { fs.closeSync(fd); }
  }

  saveSync() {
    this.ensure();
    const expected = this.diskFingerprint;
    const current = this._currentFingerprint();
    if (current !== expected) {
      const error = new Error('Database berubah sejak proses ini membacanya. Tidak ada data yang ditimpa; jalankan ulang Z-CALC untuk memuat perubahan terbaru.');
      error.code = 'ZCALC_DATABASE_CONFLICT';
      throw error;
    }
    const serialized = S.stringify(this.data);
    const maxBytes = config.get().limits.maxFileBytes;
    const size = Buffer.byteLength(serialized, 'utf8');
    if (size > maxBytes) {
      throw new Error(`Ukuran database ${size} byte melebihi batas ${maxBytes} byte`);
    }
    Atomic.writeFile(this.file, serialized, {
      mode: 0o600,
      backup: true,
      backupPath: `${this.file}.bak`,
    });
    this.diskFingerprint = this._fingerprint(serialized);
    return true;
  }

  reload() {
    this.loaded = false;
    this.data = V.defaults();
    this.diskFingerprint = undefined;
    return this.load();
  }
  save() {
    this.queue = this.queue.catch(() => undefined).then(() => this.saveSync());
    return this.queue;
  }

  get(pathKey, fallback) {
    if (!this.loaded) this.load();
    const value = String(pathKey).split('.').reduce((current, key) => {
      if (current == null || !Object.prototype.hasOwnProperty.call(Object(current), key)) return undefined;
      return current[key];
    }, this.data);
    return value ?? fallback;
  }

  set(pathKey, value) {
    if (!this.loaded) this.load();
    const key = String(pathKey);
    if (!WRITABLE_KEYS.has(key)) throw new TypeError(`Field database tidak boleh ditulis langsung: ${key}`);
    const next = { ...this.data, [key]: value };
    const check = V.validate(next);
    if (!check.valid) throw new TypeError(check.errors.join('; '));
    const previous = this.data;
    this.data = next;
    try { this.saveSync(); }
    catch (error) { this.data = previous; throw error; }
    return value;
  }

  export() {
    if (!this.loaded) this.load();
    return S.stringify(this.data);
  }

  import(text, { merge = false } = {}) {
    // Import must merge against the actual on-disk state, not constructor defaults.
    if (!this.loaded) this.load();
    const raw = String(text);
    const maxBytes = config.get().limits.maxFileBytes;
    if (Buffer.byteLength(raw, 'utf8') > maxBytes) throw new TypeError(`File impor melebihi batas ${maxBytes} byte`);
    const parsed = S.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new TypeError('Root file impor database harus berupa object JSON');
    }
    // Validate untrusted input before any recursive merge. Otherwise a deeply
    // nested JSON object could overflow the call stack before the depth guard.
    const parsedValidation = V.validate({ ...V.defaults(), ...parsed });
    if (!parsedValidation.valid) throw new TypeError(`Database impor tidak valid: ${parsedValidation.errors.join('; ')}`);
    // Normalize older/partial exports to the complete current database shape.
    // Merge mode combines map-like stores recursively and appends unique history
    // entries; it must not silently erase local keys when importing a backup.
    const mergeObjects = (base, incoming) => {
      const out = {};
      for (const [key, value] of Object.entries(base || {})) {
        Object.defineProperty(out, key, { value, enumerable: true, configurable: true, writable: true });
      }
      for (const [key, value] of Object.entries(incoming || {})) {
        const previous = Object.prototype.hasOwnProperty.call(out, key) ? out[key] : undefined;
        const bothRecords = previous && value && typeof previous === 'object' && typeof value === 'object' &&
          !Array.isArray(previous) && !Array.isArray(value);
        Object.defineProperty(out, key, {
          value: bothRecords ? mergeObjects(previous, value) : value,
          enumerable: true, configurable: true, writable: true,
        });
      }
      return out;
    };
    const uniqueAppend = (base, incoming, limit) => {
      const rows = [...(Array.isArray(base) ? base : []), ...(Array.isArray(incoming) ? incoming : [])];
      const seen = new Set();
      const unique = [];
      for (const row of rows) {
        const key = JSON.stringify(row, (_k, value) => {
          if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
          return Object.fromEntries(Object.keys(value).sort().map((name) => [name, value[name]]));
        });
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push(row);
      }
      return unique.slice(-limit);
    };
    let next;
    if (merge) {
      next = { ...V.defaults(), ...this.data, ...parsed };
      next.variables = mergeObjects(this.data.variables, parsed.variables);
      next.settings = mergeObjects(this.data.settings, parsed.settings);
      next.session = mergeObjects(this.data.session, parsed.session);
      next.history = uniqueAppend(this.data.history, parsed.history, config.get().limits.history);
      next.recent = uniqueAppend(this.data.recent, parsed.recent, 20);
    } else {
      next = { ...V.defaults(), ...parsed };
    }
    const check = V.validate(next);
    if (!check.valid) throw new TypeError(check.errors.join('; '));
    const previous = this.data;
    this.data = next;
    try { this.saveSync(); }
    catch (error) { this.data = previous; throw error; }
    this.loaded = true;
    return this.data;
  }
}
module.exports = { Database };
