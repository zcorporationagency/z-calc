'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_BYTES = 512 * 1024;
const MAX_ROWS = 1000;

class SecurityAuditLog {
  constructor(directory) {
    this.directory = path.resolve(directory);
    this.file = path.join(this.directory, 'security-events.jsonl');
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.directory, 0o700); } catch {}
  }

  add(event, details = {}) {
    if (!/^[a-z][a-z0-9._-]{1,60}$/i.test(String(event))) throw new TypeError('Nama event audit tidak valid.');
    const safe = {};
    for (const key of ['status', 'username', 'component', 'reason', 'count', 'id', 'generation']) {
      const value = details[key];
      if (typeof value === 'string') safe[key] = value.slice(0, 120);
      else if (Number.isSafeInteger(value) && value >= 0) safe[key] = value;
    }
    const row = JSON.stringify({ timestamp: new Date().toISOString(), event: String(event), ...safe }) + '\n';
    let previous = '';
    try {
      const stat = fs.lstatSync(this.file);
      if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('Audit log harus file biasa.');
      if (stat.size > MAX_BYTES) {
        const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
        let bytes;
        try { bytes = fs.readFileSync(fd); } finally { fs.closeSync(fd); }
        previous = bytes.toString('utf8').split(/\r?\n/).filter(Boolean).slice(-Math.floor(MAX_ROWS / 2)).join('\n') + '\n';
        fs.writeFileSync(this.file, previous, { mode: 0o600 });
      }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const flags = fs.constants.O_WRONLY | fs.constants.O_APPEND | fs.constants.O_CREAT | (fs.constants.O_NOFOLLOW || 0);
    const fd = fs.openSync(this.file, flags, 0o600);
    try { fs.writeFileSync(fd, row, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    try { fs.chmodSync(this.file, 0o600); } catch {}
  }

  list(limit = 30) {
    const max = Math.max(1, Math.min(200, Number(limit) || 30));
    try {
      const stat = fs.lstatSync(this.file);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_BYTES * 2) return [];
      const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
      let bytes;
      try { bytes = fs.readFileSync(fd); } finally { fs.closeSync(fd); }
      return bytes.toString('utf8').split(/\r?\n/).filter(Boolean).slice(-max).map((line) => JSON.parse(line));
    } catch { return []; }
  }
}

module.exports = { SecurityAuditLog };
