'use strict';
const FORBIDDEN = new Set(['__proto__', 'prototype', 'constructor']);
function validKey(key) {
  const name = String(key);
  if (!/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name) || FORBIDDEN.has(name)) {
    throw new TypeError('Kunci sesi tidak valid');
  }
  return name;
}
function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
class SessionStore {
  constructor(db) { this.db = db; }
  all() { return { ...this.db.get('session', {}) }; }
  get(key, fallback) {
    const name = validKey(key);
    const values = this.all();
    return own(values, name) && values[name] != null ? values[name] : fallback;
  }
  set(key, value) {
    const name = validKey(key);
    const values = this.all();
    values[name] = value;
    this.db.set('session', values);
    return value;
  }
  clear() { this.db.set('session', {}); }
}
module.exports = { SessionStore, validKey };
