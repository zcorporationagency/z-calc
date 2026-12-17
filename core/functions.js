'use strict';
/**
 * Fungsi buatan pengguna: f(x) = x^2 + 1, g(x,y) = x*y. Disimpan di pengaturan (tahan restart).
 * Dipanggil seperti fungsi biasa: f(3), 2*f(1)+g(2,5), juga dipakai di turunan/integral/plot/tabel.
 */
const parser = require('./expr-parser');
const expr = require('./expression-evaluator');
const { ZError } = require('../utils/guard');

const NAME = /^[a-z_]\w*$/;
const DEFINE = /^(?:fungsi\s+|def\s+)?([a-z_]\w*)\s*\(\s*([a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*\)\s*(?::=|=)\s*(.+)$/i;
const MAX_FUNCTIONS = 50, MAX_BODY = 300, MAX_DEPTH = 40;
const RESERVED_FUNCTION_NAMES = new Set([...Object.keys(expr.BUILTINS), ...Object.getOwnPropertyNames(Object.prototype).map(name => name.toLowerCase())]);

class FunctionStore {
  constructor(storage) { this.storage = storage; this.mem = Object.create(null); }
  all() {
    const raw = this.storage && this.storage.settings ? this.storage.settings.get('functions', {}) : this.mem;
    const safe = Object.create(null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe;
    for (const [rawName, value] of Object.entries(raw)) {
      const name = String(rawName).toLowerCase();
      if (!/^[a-z_]\w*$/.test(name) || RESERVED_FUNCTION_NAMES.has(name)) continue;
      if (!value || typeof value !== 'object' || !Array.isArray(value.params) || typeof value.body !== 'string' || value.body.length > MAX_BODY) continue;
      const params = value.params.map((param) => String(param).toLowerCase());
      if (!params.length || params.some((param) => !NAME.test(param) || ['pi', 'e', 'tau', 'ans'].includes(param)) || new Set(params).size !== params.length) continue;
      safe[name] = { params, body: value.body };
      if (Object.keys(safe).length >= MAX_FUNCTIONS) break;
    }
    return safe;
  }
  save(map) { if (this.storage && this.storage.settings) this.storage.settings.set('functions', map); else this.mem = map; }
  has(name) { return Object.prototype.hasOwnProperty.call(this.all(), name); }
  define(name, params, body) {
    name = String(name).toLowerCase();
    if (!/^[a-z_]\w*$/.test(name) || RESERVED_FUNCTION_NAMES.has(name)) {
      throw new ZError(`Nama fungsi \"${name}\" tidak valid atau dicadangkan`);
    }
    const map = this.all();
    if (!Object.prototype.hasOwnProperty.call(map, name) && Object.keys(map).length >= MAX_FUNCTIONS) throw new ZError(`Maksimal ${MAX_FUNCTIONS} fungsi`);
    map[name] = { params, body }; this.save(map);
  }
  delete(name) { const map = this.all(); if (!Object.prototype.hasOwnProperty.call(map, name)) return false; delete map[name]; this.save(map); return true; }
  clear() { this.save({}); }
}

/** Kenali baris definisi. Mengembalikan {name, params, body} atau null. */
function parseDefinition(line, reserved) {
  const m = line.match(DEFINE);
  if (!m) return null;
  const name = m[1].toLowerCase();
  if (reserved.has(name)) return null; // sin(x) = 0.5 adalah persamaan, bukan definisi
  const params = m[2].split(',').map((p) => p.trim().toLowerCase());
  if (new Set(params).size !== params.length) throw new ZError('Nama parameter tidak boleh kembar');
  for (const p of params) if (['pi', 'e', 'tau', 'ans'].includes(p) || !NAME.test(p)) throw new ZError(`Parameter "${p}" tidak valid`);
  const body = m[3].trim();
  if (body.length > MAX_BODY) throw new ZError('Isi fungsi terlalu panjang');
  return { name, params, body };
}

/** Bangun closure yang bisa dipanggil evaluator: name → (...args) => nilai. */
function makeCallables(defs, ctxFactory, symbolize) {
  const out = Object.create(null); let depth = 0;
  const cache = new Map();
  for (const [name, def] of Object.entries(defs)) {
    out[name] = (...args) => {
      if (args.length !== def.params.length) throw new ZError(`${name}() butuh ${def.params.length} argumen, diberi ${args.length}`);
      if (++depth > MAX_DEPTH) { depth = 0; throw new ZError(`Fungsi ${name} memanggil dirinya terlalu dalam`); }
      try {
        const ctx = ctxFactory();
        let ast = cache.get(def.body);
        if (!ast) { ast = parser.parse(symbolize(def.body), { functions: new Set([...Object.keys(expr.BUILTINS), ...Object.keys(defs)]) }); cache.set(def.body, ast); }
        const vars = { ...ctx.variables }; def.params.forEach((p, i) => { vars[p] = args[i]; });
        return expr.evaluate(ast, { ...ctx, variables: vars, functions: out });
      } finally { depth = Math.max(0, depth - 1); }
    };
  }
  return out;
}

/**
 * Perluas pemanggilan fungsi pengguna secara teks, untuk perintah yang ditangani modul
 * (turunan f(x), integral f(x), plot f, tabel f 1 5): f(a) → (isi fungsi dengan parameter diganti a).
 */
function expandText(line, defs) {
  const names = Object.keys(defs); if (!names.length) return line;
  let s = line;
  const callRe = new RegExp(`\\b(${names.join('|')})\\s*\\(([^()]*)\\)`, 'gi');
  for (let i = 0; i < 5 && callRe.test(s); i++) {
    callRe.lastIndex = 0;
    s = s.replace(callRe, (_, n, argText) => {
      const def = defs[n.toLowerCase()], args = argText.split(',').map((a) => a.trim());
      if (args.length !== def.params.length) return _;
      let body = def.body;
      def.params.forEach((p, k) => { body = body.replace(new RegExp(`\\b${p}\\b`, 'g'), (/^[\w.]+$/.test(args[k]) ? args[k] : `(${args[k]})`)); });
      return `(${body})`;
    });
    callRe.lastIndex = 0;
  }
  // "plot f" / "tabel f 1 5" tanpa tanda kurung → f(x)
  s = s.replace(new RegExp(`^(plot|grafik|tabel)\\s+(${names.join('|')})\\b(?!\\s*\\()`, 'i'), (_, cmd, n) => {
    const def = defs[n.toLowerCase()]; return `${cmd} (${def.body})`;
  });
  return s;
}

module.exports = { FunctionStore, parseDefinition, makeCallables, expandText, DEFINE };
