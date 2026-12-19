'use strict';
const BUILTINS = require('../core/expression-evaluator').BUILTINS;
const RESERVED = new Set([
  '__proto__', 'prototype', 'constructor', 'pi', 'e', 'tau', 'ans',
  ...Object.keys(BUILTINS),
]);
function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
class VariableStore {
  constructor(db) { this.db = db; }
  all() { return { ...this.db.get('variables', {}) }; }
  get(name) {
    const key = String(name).toLowerCase();
    const variables = this.all();
    return own(variables, key) ? variables[key] : undefined;
  }
  set(name, value) {
    const key = String(name).toLowerCase();
    if (!/^[a-zA-Z_][\w]*$/.test(key) || RESERVED.has(key)) throw new TypeError('Nama variabel tidak valid atau dicadangkan');
    const variables = this.all();
    variables[key] = value;
    this.db.set('variables', variables);
    return value;
  }
  delete(name) {
    const variables = this.all();
    delete variables[String(name).toLowerCase()];
    this.db.set('variables', variables);
  }
  clear() { this.db.set('variables', {}); }
}
module.exports = { VariableStore, RESERVED };
