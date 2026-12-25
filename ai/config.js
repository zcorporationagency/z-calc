'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULTS = Object.freeze({
  enabled: false,
  provider: 'openrouter',
  endpoint: 'https://openrouter.ai/api/v1/chat/completions',
  model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  timeoutMs: 45000,
  temperature: 0,
  maxTokens: 256,
  maxSteps: 3,
  maxToolCalls: 3,
  logEnabled: false,
});
const ALLOWED = new Set(Object.keys(DEFAULTS));
const PROVIDER_ENDPOINTS = { openrouter: 'https://openrouter.ai/api/v1/chat/completions', openai: 'https://api.openai.com/v1/chat/completions', nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions' };
const SECRET_FILE = 'ai-key.json';

function readSecretFile(file) {
  let pathStat;
  try { pathStat = fs.lstatSync(file); }
  catch (error) { if (error.code === 'ENOENT') return ''; throw error; }
  if (pathStat.isSymbolicLink() || !pathStat.isFile() || pathStat.size > 4096) throw new Error('File API key tidak aman atau terlalu besar.');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const opened = fs.fstatSync(fd);
    if (!opened.isFile() || opened.dev !== pathStat.dev || opened.ino !== pathStat.ino) throw new Error('File API key berubah ketika dibuka.');
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || bytes.length !== after.size) throw new Error('File API key berubah ketika dibaca.');
    const parsed = JSON.parse(bytes.toString('utf8'));
    if (!parsed || typeof parsed.key !== 'string' || parsed.key.length < 8 || parsed.key.length > 2048) throw new Error('Format API key tidak valid.');
    try { fs.chmodSync(file, 0o600); } catch {}
    return parsed.key;
  } finally { fs.closeSync(fd); }
}

function validateEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) throw new Error('Endpoint harus berupa URL HTTP(S) yang valid.');
  let url;
  try { url = new URL(endpoint); } catch { throw new Error('Endpoint harus berupa URL HTTP(S) yang valid.'); }
  if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
    throw new Error('Endpoint harus memakai HTTPS atau HTTP lokal tanpa user/password di URL.');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const loopback = host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host);
  if (url.protocol === 'http:' && !loopback) {
    throw new Error('Endpoint non-lokal wajib HTTPS agar API key tidak dikirim tanpa enkripsi. HTTP hanya diizinkan untuk localhost/loopback.');
  }
  return endpoint.trim();
}

class AIConfig {
  constructor(storage, dataDir) {
    this.storage = storage;
    this.dir = path.join(dataDir, 'ai');
    this.secretPath = path.join(this.dir, SECRET_FILE);
    fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.dir, 0o700); } catch { /* Some filesystems do not support POSIX modes. */ }
    this._migrateLegacyDefaults();
  }
  _migrateLegacyDefaults() {
    // Instalasi lama dapat menyimpan seluruh default 4.4.1 ketika satu setting
    // diubah. Migrasikan hanya nilai yang sama persis dengan default lama agar
    // pemakaian token/logging lama tidak terus aktif tanpa disadari.
    if (this.storage.settings.get('aiConfigVersion', 0) >= 2) return;
    const saved = this.storage.settings.get('ai', {}) || {};
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      const next = { ...saved };
      const legacyDefaults = {
        temperature: [0.2, DEFAULTS.temperature],
        maxTokens: [1200, DEFAULTS.maxTokens],
        maxSteps: [6, DEFAULTS.maxSteps],
        maxToolCalls: [10, DEFAULTS.maxToolCalls],
        logEnabled: [true, DEFAULTS.logEnabled],
      };
      let changed = false;
      for (const [key, [oldValue, newValue]] of Object.entries(legacyDefaults)) {
        if (next[key] === oldValue) { next[key] = newValue; changed = true; }
      }
      // AI fallback sekarang opt-in eksplisit. Migrasi instalasi lama yang pernah
      // menyimpan enabled=true agar tidak mengirim prompt ke provider tanpa pilihan ulang.
      if (next.enabled === true) { next.enabled = false; changed = true; }
      if (changed) this.storage.settings.set('ai', next);
    }
    this.storage.settings.set('aiConfigVersion', 2);
  }
  all() { return { ...DEFAULTS, ...(this.storage.settings.get('ai', {}) || {}) }; }
  get(key) { return this.all()[key]; }
  set(key, value) {
    if (!ALLOWED.has(key)) throw new Error(`Pengaturan AI tidak dikenal: ${key}`);
    const next = { ...this.all(), [key]: value };
    if (key === 'provider') {
      if (!['openrouter', 'openai', 'nvidia', 'openai-compatible', 'custom'].includes(value)) throw new Error('Provider: openrouter, openai, nvidia, openai-compatible, atau custom.');
      if (PROVIDER_ENDPOINTS[value]) next.endpoint = PROVIDER_ENDPOINTS[value];
    }
    if (key === 'timeoutMs' && (!Number.isInteger(value) || value < 1000 || value > 300000)) throw new Error('Timeout harus 1000–300000 ms.');
    if (key === 'maxSteps' && (!Number.isInteger(value) || value < 1 || value > 20)) throw new Error('maxSteps harus 1–20.');
    if (key === 'maxToolCalls' && (!Number.isInteger(value) || value < 1 || value > 50)) throw new Error('maxToolCalls harus 1–50.');
    if (key === 'maxTokens' && (!Number.isInteger(value) || value < 64 || value > 16000)) throw new Error('maxTokens harus 64–16000.');
    if (key === 'temperature' && (!Number.isFinite(value) || value < 0 || value > 2)) throw new Error('Temperature harus 0–2.');
    if (['enabled', 'logEnabled'].includes(key) && typeof value !== 'boolean') throw new Error(`${key} harus true/false.`);
    if (key === 'endpoint') next.endpoint = validateEndpoint(value);
    if (['provider', 'model'].includes(key) && (typeof value !== 'string' || !value.trim())) throw new Error(`${key} tidak boleh kosong.`);
    this.storage.settings.set('ai', next);
    return value;
  }
  setKey(key) {
    if (typeof key !== 'string') throw new Error('API key harus berupa teks.');
    const normalized = key.trim();
    const keyBytes = Buffer.byteLength(normalized, 'utf8');
    if (keyBytes < 8 || keyBytes > 2048 || /[\r\n\0]/.test(normalized)) {
      throw new Error('API key tidak valid; panjang harus 8–2048 byte dan tidak boleh mengandung baris baru.');
    }
    fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.dir, 0o700); } catch { /* Best effort on non-POSIX filesystems. */ }
    // Use an unpredictable, exclusive temporary file. A predictable PID-only
    // path opened with the default `w` flag could follow a pre-created symlink.
    const temp = `${this.secretPath}.${process.pid}.${crypto.randomBytes(8).toString('hex')}.tmp`;
    let fd;
    try {
      fd = fs.openSync(temp, 'wx', 0o600);
      fs.writeFileSync(fd, JSON.stringify({ key: normalized }), 'utf8');
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = undefined;
      fs.renameSync(temp, this.secretPath);
      try { fs.chmodSync(this.secretPath, 0o600); } catch { /* Best effort on non-POSIX filesystems. */ }
    } catch (error) {
      if (fd !== undefined) { try { fs.closeSync(fd); } catch {} }
      try { fs.unlinkSync(temp); } catch {}
      throw error;
    }
    return true;
  }
  getKey() { return readSecretFile(this.secretPath); }
  clearKey() { try { fs.unlinkSync(this.secretPath); } catch {} }
  status() {
    const c = this.all();
    let apiKeyConfigured = false;
    let apiKeyStatus = 'not-configured';
    let apiKeyError;
    try {
      apiKeyConfigured = Boolean(this.getKey());
      apiKeyStatus = apiKeyConfigured ? 'configured' : 'not-configured';
    } catch (error) {
      apiKeyStatus = 'invalid';
      apiKeyError = error.message;
    }
    return { ...c, apiKeyConfigured, apiKeyStatus, apiKeyError, apiKey: undefined };
  }
}
module.exports = { AIConfig, DEFAULTS, PROVIDER_ENDPOINTS, validateEndpoint, readSecretFile };
