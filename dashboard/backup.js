'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const MAX_FILES = 100000;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 500 * 1024 * 1024;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'coverage', '.nyc_output', '.cache', 'backups']);
const SKIP_EXT = new Set(['.pem', '.key', '.p12', '.pfx', '.log', '.tmp', '.bak']);

function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
function readRegularNoFollow(file, maxBytes = MAX_TOTAL_BYTES) {
  const beforePath = fs.lstatSync(file);
  if (beforePath.isSymbolicLink() || !beforePath.isFile() || beforePath.size > maxBytes) throw new Error('File backup tidak aman atau terlalu besar.');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const before = fs.fstatSync(fd);
    if (before.dev !== beforePath.dev || before.ino !== beforePath.ino) throw new Error('File backup berubah saat dibuka.');
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.dev !== before.dev || after.ino !== before.ino || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs || bytes.length !== after.size) throw new Error('File backup berubah saat dibaca.');
    return bytes;
  } finally { fs.closeSync(fd); }
}

function isSafeRelative(value) {
  return typeof value === 'string' && value.length > 0 && !value.includes('\\') && !value.includes('\0') && !path.posix.isAbsolute(value) && !/^[A-Za-z]:/.test(value) && value.split('/').every((part) => part && part !== '.' && part !== '..');
}

class TrustedBackupManager {
  constructor({ root, directory }) {
    this.root = path.resolve(root);
    this.directory = path.resolve(directory);
    this.backups = path.join(this.directory, 'backups');
    this.keyFile = path.join(this.directory, 'backup-hmac.key');
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.backups, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.directory, 0o700); fs.chmodSync(this.backups, 0o700); } catch {}
  }

  _key(create = true) {
    try {
      const stat = fs.lstatSync(this.keyFile);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size !== 32) throw new Error('Kunci backup tidak aman atau rusak.');
      const key = readRegularNoFollow(this.keyFile, 32);
      if (key.length !== 32) throw new Error('Panjang kunci backup tidak valid.');
      return key;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (!create) throw new Error('Kunci trusted backup hilang; verifikasi tidak dapat dipercaya. Pulihkan backup key dari backup offline tepercaya.');
      const key = crypto.randomBytes(32);
      const fd = fs.openSync(this.keyFile, 'wx', 0o600);
      try { fs.writeFileSync(fd, key); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      try { fs.chmodSync(this.keyFile, 0o600); } catch {}
      return key;
    }
  }

  _walk() {
    const rootStat = fs.lstatSync(this.root);
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('Root backup harus direktori biasa.');
    const files = [];
    let total = 0;
    const walk = (dir, relDir) => {
      const children = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      for (const child of children) {
        const rel = relDir ? `${relDir}/${child.name}` : child.name;
        const abs = path.join(dir, child.name);
        const stat = fs.lstatSync(abs);
        if (stat.isSymbolicLink()) continue;
        if (stat.isDirectory()) {
          if (!SKIP_DIRS.has(child.name) && !(rel === 'storage/data' || rel.startsWith('storage/data/'))) walk(abs, rel);
          continue;
        }
        if (!stat.isFile()) continue;
        const base = child.name;
        if (/^\.env(?:\..*)?$/i.test(base) || SKIP_EXT.has(path.extname(base).toLowerCase()) || /\.sha256$/i.test(base) || /\.tmp(?:-|$)|\.bak(?:-|$)/i.test(base)) continue;
        if (stat.size > MAX_FILE_BYTES) throw new Error(`File melebihi batas backup (${MAX_FILE_BYTES} byte): ${rel}`);
        total += stat.size;
        if (total > MAX_TOTAL_BYTES) throw new Error(`Ukuran total backup melewati ${MAX_TOTAL_BYTES} byte.`);
        if (files.length >= MAX_FILES) throw new Error(`Jumlah file backup melewati ${MAX_FILES}.`);
        files.push({ path: rel, absolute: abs, size: stat.size, dev: stat.dev, ino: stat.ino, mtimeMs: stat.mtimeMs });
      }
    };
    walk(this.root, '');
    files.sort((a, b) => a.path.localeCompare(b.path));
    return files;
  }

  create() {
    const id = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(4).toString('hex')}`;
    const destination = path.join(this.backups, id);
    fs.mkdirSync(destination, { recursive: false, mode: 0o700 });
    const entries = [];
    try {
      for (const file of this._walk()) {
        const before = fs.lstatSync(file.absolute);
        if (before.isSymbolicLink() || !before.isFile() || before.dev !== file.dev || before.ino !== file.ino || before.size !== file.size || before.mtimeMs !== file.mtimeMs) throw new Error(`File berubah sebelum backup: ${file.path}`);
        const fd = fs.openSync(file.absolute, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
        let bytes;
        try {
          const opened = fs.fstatSync(fd);
          if (opened.dev !== before.dev || opened.ino !== before.ino) throw new Error(`Identitas file berubah: ${file.path}`);
          bytes = fs.readFileSync(fd);
          const after = fs.fstatSync(fd);
          if (after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) throw new Error(`File berubah saat disalin: ${file.path}`);
        } finally { fs.closeSync(fd); }
        const target = path.join(destination, ...file.path.split('/'));
        fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
        const outFd = fs.openSync(target, 'wx', 0o600);
        try { fs.writeFileSync(outFd, bytes); fs.fsyncSync(outFd); } finally { fs.closeSync(outFd); }
        entries.push({ path: file.path, size: bytes.length, sha256: sha256(bytes) });
      }
      const payload = { schema: 'Z-CALC-TRUSTED-BACKUP', version: 1, id, createdAt: new Date().toISOString(), fileCount: entries.length, entries };
      const signature = crypto.createHmac('sha256', this._key(true)).update(canonical(payload)).digest('hex');
      const manifestPath = path.join(destination, 'backup-manifest.json');
      const fd = fs.openSync(manifestPath, 'wx', 0o600);
      try { fs.writeFileSync(fd, JSON.stringify({ payload, hmacSha256: signature }, null, 2) + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      return { id, directory: destination, fileCount: entries.length, totalBytes: entries.reduce((sum, e) => sum + e.size, 0), createdAt: payload.createdAt };
    } catch (error) {
      fs.rmSync(destination, { recursive: true, force: true });
      throw error;
    }
  }

  list() {
    return fs.readdirSync(this.backups, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
      .map((entry) => {
        try {
          const result = this.verify(entry.name);
          return {
            id: entry.name,
            createdAt: result.createdAt || null,
            fileCount: result.fileCount || 0,
            valid: Boolean(result.valid),
            status: result.status,
          };
        } catch {
          return { id: entry.name, createdAt: null, fileCount: 0, valid: false, status: 'INVALID', invalid: true };
        }
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  verify(id) {
    if (typeof id !== 'string' || !/^[0-9TZa-z-]{10,80}$/.test(id)) throw new Error('ID backup tidak valid.');
    const dir = path.join(this.backups, id);
    const dirStat = fs.lstatSync(dir);
    if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) throw new Error('Folder backup tidak aman.');
    const manifestPath = path.join(dir, 'backup-manifest.json');
    const manifestBytes = readRegularNoFollow(manifestPath, 32 * 1024 * 1024);
    const envelope = JSON.parse(manifestBytes.toString('utf8'));
    const payload = envelope && envelope.payload;
    const onlyKeys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every((key) => allowed.has(key));
    if (!onlyKeys(envelope, new Set(['payload', 'hmacSha256'])) ||
        !onlyKeys(payload, new Set(['schema', 'version', 'id', 'createdAt', 'fileCount', 'entries'])) ||
        payload.schema !== 'Z-CALC-TRUSTED-BACKUP' || payload.version !== 1 || payload.id !== id ||
        typeof payload.createdAt !== 'string' || !Number.isFinite(Date.parse(payload.createdAt)) ||
        !Array.isArray(payload.entries) || payload.entries.length > MAX_FILES ||
        !Number.isSafeInteger(payload.fileCount) || payload.fileCount !== payload.entries.length ||
        typeof envelope.hmacSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(envelope.hmacSha256)) {
      throw new Error('Format manifest backup tidak valid.');
    }
    // Check each entry's flat schema before canonicalization. This prevents a
    // tampered manifest from hiding deeply nested objects inside an extra field.
    const entries = new Map();
    let totalBytes = 0;
    for (const entry of payload.entries) {
      if (!onlyKeys(entry, new Set(['path', 'size', 'sha256'])) ||
          !isSafeRelative(entry.path) || !Number.isSafeInteger(entry.size) || entry.size < 0 || entry.size > MAX_FILE_BYTES ||
          !/^[a-f0-9]{64}$/.test(entry.sha256 || '') || entries.has(entry.path)) {
        throw new Error('Entri manifest backup tidak valid.');
      }
      totalBytes += entry.size;
      if (totalBytes > MAX_TOTAL_BYTES) throw new Error('Total ukuran manifest backup melebihi batas.');
      entries.set(entry.path, entry);
    }
    const expected = Buffer.from(envelope.hmacSha256, 'hex');
    const actual = crypto.createHmac('sha256', this._key(false)).update(canonical(payload)).digest();
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return { valid: false, status: 'INVALID_SIGNATURE', id, changed: [], missing: [], added: [] };
    const changed = [], missing = [], added = [];
    for (const [relative, entry] of entries) {
      const file = path.join(dir, ...relative.split('/'));
      try {
        const stat = fs.lstatSync(file);
        if (stat.isSymbolicLink() || !stat.isFile()) { changed.push(relative); continue; }
        const bytes = readRegularNoFollow(file, MAX_FILE_BYTES);
        if (bytes.length !== entry.size || sha256(bytes) !== entry.sha256) changed.push(relative);
      } catch (error) { if (error.code === 'ENOENT') missing.push(relative); else throw error; }
    }
    const walk = (folder, rel = '') => {
      for (const child of fs.readdirSync(folder, { withFileTypes: true })) {
        const relative = rel ? `${rel}/${child.name}` : child.name;
        const absolute = path.join(folder, child.name);
        const stat = fs.lstatSync(absolute);
        if (stat.isSymbolicLink()) { added.push(relative); continue; }
        if (stat.isDirectory()) walk(absolute, relative);
        else if (stat.isFile() && relative !== 'backup-manifest.json' && !entries.has(relative)) added.push(relative);
      }
    };
    walk(dir);
    return { valid: !changed.length && !missing.length && !added.length, status: !changed.length && !missing.length && !added.length ? 'VALID' : 'MODIFIED', id, fileCount: entries.size, changed, missing, added, createdAt: payload.createdAt };
  }
}

module.exports = { TrustedBackupManager };
