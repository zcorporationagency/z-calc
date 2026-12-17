'use strict';

/** Hanya tool yang didaftarkan di sini yang boleh dipanggil AI. */
/** Nama tool untuk provider: OpenAI/NVIDIA/OpenRouter hanya menerima [a-zA-Z0-9_-]{1,64} (titik ditolak -> HTTP 400). */
function wireName(name) { return String(name).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64); }

class ToolRegistry {
  constructor() { this.tools = new Map(); this.aliases = new Map(); this.disabled = new Set(); }
  register(definition) {
    if (!definition || !/^[a-z][a-z0-9_.-]{1,63}$/i.test(definition.name) || typeof definition.execute !== 'function') throw new TypeError('Definisi tool tidak valid.');
    if (this.tools.has(definition.name)) throw new Error(`Tool sudah terdaftar: ${definition.name}`);
    const alias = wireName(definition.name);
    const collision = this.aliases.get(alias);
    if (collision && collision !== definition.name) {
      throw new Error(`Nama tool bentrok setelah normalisasi provider: ${collision} dan ${definition.name} menjadi ${alias}.`);
    }
    this.tools.set(definition.name, Object.freeze({ ...definition }));
    this.aliases.set(alias, definition.name);
    return this;
  }
  /** Terima nama asli (calculator.solve) maupun nama kawat (calculator_solve). */
  canonicalName(name) { return this.tools.has(name) ? name : (this.aliases.get(name) || name); }
  get(name) {
    const canonical = this.canonicalName(name);
    return this.disabled.has(canonical) ? undefined : this.tools.get(canonical);
  }
  setEnabled(name, enabled) {
    const canonical = this.canonicalName(name);
    if (!this.tools.has(canonical)) throw new Error(`Tool tidak ditemukan: ${name}`);
    if (enabled) this.disabled.delete(canonical); else this.disabled.add(canonical);
    return !this.disabled.has(canonical);
  }
  isEnabled(name) { const canonical = this.canonicalName(name); return this.tools.has(canonical) && !this.disabled.has(canonical); }
  listAll() { return [...this.tools.values()]; }
  list() { return this.listAll().filter((tool) => !this.disabled.has(tool.name)); }
  schemas() { return this.list().map(({ name, description, parameters }) => ({ type: 'function', function: { name: wireName(name), description, parameters } })); }
}

class ToolController {
  constructor(registry, limits = {}) { this.registry = registry; this.maxCalls = limits.maxCalls || 10; this.calls = 0; }
  async execute(name, rawArgs) {
    if (++this.calls > this.maxCalls) throw new Error('Batas pemanggilan tool AI tercapai.');
    const tool = this.registry.get(name);
    if (!tool) throw new Error(`AI mencoba memanggil tool yang tidak diizinkan: ${name}`);
    let args;
    try { args = typeof rawArgs === 'string' ? JSON.parse(rawArgs || '{}') : rawArgs || {}; }
    catch { throw new Error(`Argumen tool ${name} bukan JSON valid.`); }
    if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error(`Argumen tool ${name} harus object.`);
    const schema = tool.parameters || {};
    for (const key of schema.required || []) if (!Object.prototype.hasOwnProperty.call(args, key)) throw new Error(`Argumen wajib '${key}' tidak ada untuk tool ${name}.`);
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(args)) if (!schema.properties || !Object.prototype.hasOwnProperty.call(schema.properties, key)) throw new Error(`Argumen '${key}' tidak diizinkan untuk tool ${name}.`);
    }
    for (const [key, value] of Object.entries(args)) {
      const rule = schema.properties && schema.properties[key];
      if (!rule) continue;
      const validType = rule.type === 'string' ? typeof value === 'string'
        : rule.type === 'integer' ? Number.isInteger(value)
        : rule.type === 'number' ? typeof value === 'number' && Number.isFinite(value)
        : rule.type === 'boolean' ? typeof value === 'boolean'
        : rule.type === 'object' ? Boolean(value && typeof value === 'object' && !Array.isArray(value))
        : rule.type === 'array' ? Array.isArray(value) : true;
      if (!validType) throw new Error(`Tipe argumen '${key}' tidak valid untuk tool ${name}.`);
      if (typeof value === 'string' && rule.maxLength !== undefined && value.length > rule.maxLength) throw new Error(`Argumen '${key}' terlalu panjang untuk tool ${name}.`);
      if (typeof value === 'number' && rule.minimum !== undefined && value < rule.minimum) throw new Error(`Argumen '${key}' di bawah batas minimum untuk tool ${name}.`);
      if (typeof value === 'number' && rule.maximum !== undefined && value > rule.maximum) throw new Error(`Argumen '${key}' melewati batas maksimum untuk tool ${name}.`);
    }
    return tool.execute(args);
  }
}
module.exports = { ToolRegistry, ToolController, wireName };
