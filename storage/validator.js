'use strict';
const config = require('../config');
const defaults = () => ({ version: 1, history: [], variables: {}, settings: {}, session: {}, recent: [] });
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const ROOT_KEYS = new Set(['version', 'history', 'variables', 'settings', 'session', 'recent']);

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { valid: false, errors: ['root harus object'] };
  const errors = [];
  if (data.version !== 1) errors.push('versi database tidak didukung');
  for (const key of Object.keys(data)) if (!ROOT_KEYS.has(key)) errors.push(`field root tidak dikenal: ${key}`);

  for (const key of ['history', 'recent']) {
    if (data[key] !== undefined && !Array.isArray(data[key])) errors.push(`${key} harus array`);
  }
  for (const key of ['variables', 'settings', 'session']) {
    if (data[key] !== undefined && (!data[key] || typeof data[key] !== 'object' || Array.isArray(data[key]))) {
      errors.push(`${key} harus object`);
    }
  }

  const limits = config.get().limits;
  if (Array.isArray(data.history) && data.history.length > limits.history) errors.push(`history melebihi batas ${limits.history}`);
  if (Array.isArray(data.recent) && data.recent.length > 20) errors.push('recent melebihi batas 20');
  for (const key of ['variables', 'settings', 'session']) {
    if (data[key] && Object.keys(data[key]).length > 5000) errors.push(`${key} memiliki terlalu banyak entri`);
  }

  // JSON import tetap data tak tepercaya. Tolak prototype-pollution keys dan
  // struktur terlalu dalam/besar sebelum objek dipakai oleh storage lain.
  const stack = [{ value: data, depth: 0 }];
  let visited = 0;
  while (stack.length) {
    const { value, depth } = stack.pop();
    if (!value || typeof value !== 'object') continue;
    if (++visited > 100000) { errors.push('database memiliki terlalu banyak node'); break; }
    if (depth > 64) { errors.push('database terlalu dalam'); break; }
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key)) errors.push(`nama properti berbahaya: ${key}`);
      stack.push({ value: value[key], depth: depth + 1 });
    }
  }
  return { valid: errors.length === 0, errors };
}
module.exports = { defaults, validate };
