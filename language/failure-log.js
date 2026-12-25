'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { writeFile } = require('../storage/atomic_writer');
const { sanitize } = require('../utils/guard');

const MAX_ROWS = 200;
const MAX_INPUT = 1000;
const MAX_FILE = 512 * 1024;

function redactInput(value) {
  return sanitize(value, MAX_INPUT)
    .replace(/\b(api[_ -]?key|token|password|passwd|secret)\s*[:=]\s*[^\s,;]+/ig, '$1=[redacted]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/ig, 'Bearer [redacted]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig, '[email]');
}

class LanguageFailureLog {
  constructor(dataDir, enabled = false) {
    this.directory = path.join(dataDir, 'language');
    this.file = path.join(this.directory, 'failures.jsonl');
    this.enabled = enabled === true;
  }
  setEnabled(value) { this.enabled = value === true; return this.enabled; }
  _assertDirectory() {
    let stat;
    try { stat = fs.lstatSync(this.directory); }
    catch (error) { if (error.code === 'ENOENT') return false; throw error; }
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Folder failure log tidak aman.');
    return true;
  }
  _read() {
    if (!this._assertDirectory()) return [];
    let stat;
    try { stat = fs.lstatSync(this.file); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_FILE) throw new Error('Failure log tidak aman atau terlalu besar.');
    const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const opened = fs.fstatSync(fd);
      if (opened.dev !== stat.dev || opened.ino !== stat.ino) throw new Error('Failure log berubah saat dibuka.');
      const bytes = fs.readFileSync(fd);
      const after = fs.fstatSync(fd);
      if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) throw new Error('Failure log berubah saat dibaca.');
      return bytes.toString('utf8').split(/\r?\n/).filter(Boolean).slice(-MAX_ROWS).flatMap((line) => {
        try { const item = JSON.parse(line); return item && typeof item.input === 'string' ? [item] : []; } catch { return []; }
      });
    } finally { fs.closeSync(fd); }
  }
  record({ input, reason, language = 'id' } = {}) {
    if (!this.enabled) return false;
    const text = redactInput(input);
    if (!text) return false;
    try {
      fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
      this._assertDirectory();
      try { fs.chmodSync(this.directory, 0o700); } catch {}
      const rows = this._read();
      rows.push({
        id: crypto.randomBytes(8).toString('hex'),
        timestamp: new Date().toISOString(),
        language: language === 'en' ? 'en' : 'id',
        reason: ['unknown_intent', 'unsupported_domain', 'ambiguous_input', 'parser_failure', 'missing_data', 'unit_mismatch', 'conflicting_values'].includes(reason) ? reason : 'parser_failure',
        input: text,
      });
      const serialized = rows.slice(-MAX_ROWS).map((row) => JSON.stringify(row)).join('\n') + '\n';
      if (Buffer.byteLength(serialized, 'utf8') > MAX_FILE) throw new Error('Failure log mencapai batas ukuran.');
      writeFile(this.file, serialized, { mode: 0o600 });
      try { fs.chmodSync(this.file, 0o600); } catch {}
      return true;
    } catch {
      // Logging opsional tidak boleh mengubah hasil atau membuat kalkulator gagal.
      return false;
    }
  }
  list(limit = 20) { return this._read().slice(-Math.max(1, Math.min(100, Number(limit) || 20))); }
  clear() {
    try {
      if (!this._assertDirectory()) return true;
      const stat = fs.lstatSync(this.file);
      if (stat.isSymbolicLink() || !stat.isFile()) return false;
      fs.unlinkSync(this.file);
      return true;
    } catch (error) { if (error.code === 'ENOENT') return true; return false; }
  }
}

module.exports = { LanguageFailureLog, MAX_ROWS, MAX_INPUT, redactInput };
