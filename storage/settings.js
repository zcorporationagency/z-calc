'use strict';
const FORBIDDEN = new Set(['__proto__', 'prototype', 'constructor']);
function validKey(key) {
  const name = String(key);
  if (!/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name) || FORBIDDEN.has(name)) {
    throw new TypeError('Kunci pengaturan tidak valid');
  }
  return name;
}
function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
class SettingsStore {
  constructor(db) { this.db = db; }
  all() { return { ...this.db.get('settings', {}) }; }
  get(key, fallback) {
    const name = validKey(key);
    const values = this.all();
    return own(values, name) && values[name] != null ? values[name] : fallback;
  }
  set(key, value) {
    const name = validKey(key);
    const values = this.all();
    values[name] = value;
    this.db.set('settings', values);
    return value;
  }
  reset() { this.db.set('settings', {}); }
}
module.exports = { SettingsStore, validKey };
