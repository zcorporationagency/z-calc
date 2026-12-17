'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { writeFile } = require('../storage/atomic_writer');

const EMPTY = Object.freeze({
  schema: 1,
  ai: { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, lastAt: null },
  traffic: { requests: 0, failedRequests: 0, requestBytes: 0, responseBytes: 0, latencyMsTotal: 0, lastAt: null },
});

class DashboardMetrics {
  constructor(directory, { enabled = true } = {}) {
    this.directory = path.resolve(directory);
    this.file = path.join(this.directory, 'metrics.json');
    this.enabled = enabled;
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.directory, 0o700); } catch {}
  }

  _read() {
    try {
      const stat = fs.lstatSync(this.file);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size > 128 * 1024) throw new Error('Metrics file tidak aman.');
      const fd = fs.openSync(this.file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
      let bytes;
      try {
        const before = fs.fstatSync(fd);
        if (before.dev !== stat.dev || before.ino !== stat.ino) throw new Error('Metrics file berubah saat dibuka.');
        bytes = fs.readFileSync(fd);
        const after = fs.fstatSync(fd);
        if (after.dev !== before.dev || after.ino !== before.ino || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs || bytes.length !== after.size) throw new Error('Metrics file berubah saat dibaca.');
      } finally { fs.closeSync(fd); }
      const value = JSON.parse(bytes.toString('utf8'));
      if (!value || value.schema !== 1 || !value.ai || !value.traffic) throw new Error('Format metrics tidak valid.');
      return value;
    } catch (error) {
      if (error.code === 'ENOENT') return structuredClone(EMPTY);
      throw error;
    }
  }

  _write(value) {
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFile(this.file, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
    try { fs.chmodSync(this.file, 0o600); } catch {}
  }

  recordTokens(usage, meta = {}) {
    if (!this.enabled || !usage) return;
    const p = Number(usage.promptTokens) || 0;
    const c = Number(usage.completionTokens) || 0;
    const t = Number(usage.totalTokens) || p + c;
    if (![p, c, t].every((n) => Number.isSafeInteger(n) && n >= 0)) return;
    const data = this._read();
    data.ai.requests += 1;
    data.ai.promptTokens += p;
    data.ai.completionTokens += c;
    data.ai.totalTokens += t;
    data.ai.lastAt = new Date().toISOString();
    data.ai.lastProvider = typeof meta.provider === 'string' ? meta.provider.slice(0, 40) : undefined;
    data.ai.lastModel = typeof meta.model === 'string' ? meta.model.slice(0, 100) : undefined;
    this._write(data);
  }

  recordTraffic(event = {}) {
    if (!this.enabled) return;
    const requestBytes = Number(event.requestBytes) || 0;
    const responseBytes = Number(event.responseBytes) || 0;
    const latencyMs = Number(event.latencyMs) || 0;
    if (![requestBytes, responseBytes, latencyMs].every((n) => Number.isFinite(n) && n >= 0)) return;
    const data = this._read();
    data.traffic.requests += 1;
    if (event.ok === false) data.traffic.failedRequests += 1;
    data.traffic.requestBytes += Math.floor(requestBytes);
    data.traffic.responseBytes += Math.floor(responseBytes);
    data.traffic.latencyMsTotal += Math.floor(latencyMs);
    data.traffic.lastAt = new Date().toISOString();
    this._write(data);
  }

  snapshot() {
    const data = this._read();
    return {
      ...data,
      traffic: {
        ...data.traffic,
        totalBytes: data.traffic.requestBytes + data.traffic.responseBytes,
        averageLatencyMs: data.traffic.requests ? Math.round(data.traffic.latencyMsTotal / data.traffic.requests) : 0,
      },
      enabled: this.enabled,
    };
  }

  setEnabled(enabled) { this.enabled = Boolean(enabled); }
}

module.exports = { DashboardMetrics, EMPTY };
