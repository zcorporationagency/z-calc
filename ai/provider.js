'use strict';

/** Status HTTP yang biasanya berarti "model/provider ini tidak menerima parameter tools". */
const TOOL_REJECT_STATUS = new Set([400, 404, 422]);
const { validateEndpoint } = require('./config');

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

class ProviderError extends Error {
  constructor(message, extra = {}) { super(message); this.name = 'ProviderError'; Object.assign(this, extra); }
}

/** Ringkas metadata provider tanpa stringify rekursif pada object yang tidak tepercaya. */
function safeProviderText(value, maxLength = 360) {
  if (typeof value === 'string') return value.slice(0, maxLength);
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).slice(0, maxLength);
  return `[${Array.isArray(value) ? 'array' : 'object'}]`;
}

function summarizeRaw(raw) {
  if (typeof raw === 'string') return raw.slice(0, 360);
  if (raw === null || raw === undefined) return '';
  if (typeof raw !== 'object') return String(raw).slice(0, 360);
  const keys = Object.keys(raw).slice(0, 8);
  const fields = keys.map((key) => {
    const value = raw[key];
    if (typeof value === 'string') return `${key}: ${value.slice(0, 80)}`;
    if (value === null || typeof value !== 'object') return `${key}: ${String(value)}`;
    return `${key}: [${Array.isArray(value) ? 'array' : 'object'}]`;
  });
  return `{${fields.join(', ')}}`;
}

/** Baca body dengan batas keras agar provider yang salah/berbahaya tidak menghabiskan RAM. */
async function readBoundedResponse(response, maxBytes = MAX_RESPONSE_BYTES) {
  const lengthHeader = response.headers && typeof response.headers.get === 'function'
    ? response.headers.get('content-length') : null;
  const declaredLength = lengthHeader === null ? NaN : Number(lengthHeader);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    try { if (response.body && typeof response.body.cancel === 'function') await response.body.cancel(); } catch {}
    throw new ProviderError(`Respons provider melebihi batas ${Math.floor(maxBytes / 1024 / 1024)} MiB.` , { responseBytes: 0 });
  }

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const item = await reader.read();
        if (item.done) break;
        const chunk = Buffer.from(item.value);
        total += chunk.length;
        if (total > maxBytes) {
          try { await reader.cancel(); } catch {}
          throw new ProviderError(`Respons provider melebihi batas ${Math.floor(maxBytes / 1024 / 1024)} MiB.`, { responseBytes: total });
        }
        chunks.push(chunk);
      }
    } catch (error) {
      if (error && error.responseBytes !== undefined) throw error;
      error.responseBytes = total;
      throw error;
    } finally {
      try { reader.releaseLock(); } catch {}
    }
    const bytes = Buffer.concat(chunks, total);
    return { raw: bytes.toString('utf8'), bytes: total };
  }

  const raw = await response.text();
  const bytes = Buffer.byteLength(raw);
  if (bytes > maxBytes) throw new ProviderError(`Respons provider melebihi batas ${Math.floor(maxBytes / 1024 / 1024)} MiB.`, { responseBytes: bytes });
  return { raw, bytes };
}

/** Ambil pesan galat secukupnya; metadata.raw tidak boleh memicu rekursi tak terbatas. */
function describeError(body, status) {
  const e = body && body.error;
  const base = e && (e.message || e.code) || `HTTP ${status}`;
  const meta = e && e.metadata;
  const extra = [];
  if (meta && meta.provider_name !== undefined) extra.push(`upstream: ${safeProviderText(meta.provider_name, 120)}`);
  if (meta && meta.raw !== undefined) extra.push(summarizeRaw(meta.raw));
  return [safeProviderText(base, 360), ...extra].join(' | ').slice(0, 600);
}

class OpenAICompatibleProvider {
  constructor(config, options = {}) {
    this.config = config;
    this.onTraffic = typeof options === 'function' ? options : (typeof options.onTraffic === 'function' ? options.onTraffic : null);
  }

  async _post(body, apiKey) {
    const c = this.config.all();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), c.timeoutMs);
    const started = Date.now();
    const requestBytes = Buffer.byteLength(JSON.stringify(body));
    let responseBytes = 0;
    let status = null;
    let ok = false;
    try {
      const endpoint = validateEndpoint(c.endpoint);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, 'HTTP-Referer': 'https://github.com/z-calc', 'X-Title': 'Z-CALC' },
        body: JSON.stringify(body),
        signal: controller.signal,
        redirect: 'error',
      });
      status = response.status;
      // Read raw text so RX byte telemetry measures the body actually received,
      // rather than the potentially re-serialized parsed JSON representation.
      let data = {};
      if (typeof response.text === 'function' || (response.body && typeof response.body.getReader === 'function')) {
        const body = await readBoundedResponse(response, MAX_RESPONSE_BYTES);
        responseBytes = body.bytes;
        try { data = body.raw ? JSON.parse(body.raw) : {}; }
        catch { throw new ProviderError(`Provider mengirim JSON tidak valid (HTTP ${status}).`, { status }); }
      } else if (typeof response.json === 'function') {
        // Compatibility with older Fetch mocks/adapters exposing json() only.
        data = await response.json();
        responseBytes = Buffer.byteLength(JSON.stringify(data));
        if (responseBytes > MAX_RESPONSE_BYTES) throw new ProviderError(`Respons provider melebihi batas ${Math.floor(MAX_RESPONSE_BYTES / 1024 / 1024)} MiB.`, { status, responseBytes });
      } else {
        throw new ProviderError(`Provider tidak mengembalikan body JSON (HTTP ${status}).`, { status });
      }
      if (!response.ok) return { response, data };
      ok = true;
      return { response, data };
    } catch (error) {
      if (error && Number.isFinite(error.responseBytes)) responseBytes = error.responseBytes;
      if (error && error.name === 'AbortError') throw new ProviderError(`Permintaan AI melewati timeout ${c.timeoutMs} ms.`);
      throw error;
    } finally {
      clearTimeout(timer);
      if (this.onTraffic) {
        try {
          this.onTraffic({
            at: new Date().toISOString(),
            requestBytes,
            responseBytes,
            status,
            ok,
            latencyMs: Date.now() - started,
          });
        } catch { /* Telemetry must never break an AI request. */ }
      }
    }
  }

  async chat(messages, tools, apiKey) {
    if (typeof fetch !== 'function') throw new Error('Runtime Node.js ini tidak menyediakan fetch; gunakan Node.js 22 atau lebih baru.');
    if (!apiKey) throw new Error('Belum ada API key. Atur melalui aisetting key.');
    const c = this.config.all();
    const hasTools = Array.isArray(tools) && tools.length > 0;
    const base = { model: c.model, messages, temperature: c.temperature, max_tokens: c.maxTokens };
    // Jangan kirim request duplikat hanya untuk mencoba tool_choice='auto'.
    // Tool calling yang tidak didukung dialihkan ke mode teks oleh AIBrain.
    const payload = hasTools ? { ...base, tools } : base;
    const { response, data } = await this._post(payload, apiKey);
    if (response.ok) {
      const choice = data.choices && data.choices[0];
      if (!choice || !choice.message) throw new ProviderError(`Respons provider tidak memiliki choices[0].message.${data && data.error ? ' ' + describeError(data, response.status) : ''}`);
      const message = { ...choice.message };
      const usage = data && data.usage;
      if (usage && typeof usage === 'object') {
        const asTokenCount = value => {
          const count = Number(value ?? 0);
          return Number.isSafeInteger(count) && count >= 0 ? count : 0;
        };
        const promptTokens = asTokenCount(usage.prompt_tokens ?? usage.input_tokens);
        const completionTokens = asTokenCount(usage.completion_tokens ?? usage.output_tokens);
        const reportedTotal = asTokenCount(usage.total_tokens);
        message._usage = {
          promptTokens,
          completionTokens,
          totalTokens: reportedTotal > 0 ? reportedTotal : promptTokens + completionTokens,
        };
      }
      return message;
    }
    const details = { status: response.status, message: describeError(data, response.status) };
    const toolCapabilityError = /tool(?:s|_calls)?[^.]{0,80}(?:not supported|unsupported|tidak didukung)|(?:not supported|unsupported)[^.]{0,80}tool(?:s|_calls)?|function calling[^.]{0,80}(?:not supported|unsupported)/i.test(details.message);
    throw new ProviderError(`Provider AI menolak permintaan (${details.status}): ${details.message}`, {
      status: details.status,
      toolsUnsupported: hasTools && TOOL_REJECT_STATUS.has(details.status) && toolCapabilityError,
    });
  }

  async test(apiKey) {
    const message = await this.chat([{ role: 'user', content: 'Balas hanya: koneksi berhasil.' }], [], apiKey);
    return String(message.content || '').trim();
  }
}
module.exports = { OpenAICompatibleProvider, ProviderError, describeError, summarizeRaw, safeProviderText, MAX_RESPONSE_BYTES };
