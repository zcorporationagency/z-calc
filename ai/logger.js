'use strict';
const fs = require('fs');
const path = require('path');
const FALLBACK_REASONS = new Set(['unknown_intent', 'unsupported_domain', 'ambiguous_input', 'parser_failure', 'missing_data', 'unit_mismatch', 'conflicting_values']);
class ExperienceLogger {
  constructor(config, dataDir, limit = 500) {
    this.config = config;
    this.file = path.join(dataDir, 'ai', 'logs.jsonl');
    this.limit = limit;
    this._sanitizeLegacyLogs();
  }
  _sanitizeRecord(entry) {
    const safe = entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...entry } : {};
    const input = typeof safe.input === 'string' ? safe.input : '';
    if (!Number.isFinite(safe.inputLength)) safe.inputLength = input.length;
    // Hanya metadata boleh disimpan. Hapus bidang yang bisa memuat isi soal,
    // prompt, payload provider, atau teks galat yang mungkin mengutip input.
    for (const key of ['input', 'prompt', 'messages', 'content', 'question', 'userInput', 'rawInput', 'request', 'requestBody', 'responseBody', 'raw', 'body', 'error', 'message']) delete safe[key];
    if (!FALLBACK_REASONS.has(safe.fallbackReason)) delete safe.fallbackReason;
    return safe;
  }
  _writeRows(rows) {
    fs.mkdirSync(path.dirname(this.file), { recursive: true, mode: 0o700 });
    const temp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(temp, rows.map(x => JSON.stringify(x)).join('\n') + (rows.length ? '\n' : ''), { mode: 0o600 });
    try { fs.chmodSync(temp, 0o600); } catch {}
    fs.renameSync(temp, this.file);
  }
  _sanitizeLegacyLogs() {
    try {
      if (!fs.existsSync(this.file)) return;
      // Hindari membaca log rusak/tak wajar berukuran besar ke memori. Hapus
      // seluruh file lama bila ukurannya di luar batas yang wajar.
      if (fs.statSync(this.file).size > 2 * 1024 * 1024) { fs.unlinkSync(this.file); return; }
      const rows = fs.readFileSync(this.file, 'utf8').split(/\r?\n/).filter(Boolean).slice(-this.limit);
      const safeRows = [];
      for (const row of rows) {
        try { safeRows.push(this._sanitizeRecord(JSON.parse(row))); } catch { /* buang baris rusak */ }
      }
      this._writeRows(safeRows);
    } catch {
      // Jika migrasi log gagal, hapus log lama agar teks soal tidak tertinggal.
      try { fs.unlinkSync(this.file); } catch {}
    }
  }
  add(entry) {
    if (!this.config.get('logEnabled')) return;
    let rows = this.list();
    rows.push({ timestamp: new Date().toISOString(), ...this._sanitizeRecord(entry) });
    rows = rows.slice(-this.limit);
    this._writeRows(rows);
  }
  list() {
    try { return fs.readFileSync(this.file, 'utf8').split(/\r?\n/).filter(Boolean).slice(-this.limit).map(x => JSON.parse(x)); }
    catch { return []; }
  }
  clear() { try { fs.unlinkSync(this.file); } catch {} }
}
module.exports = { ExperienceLogger };
