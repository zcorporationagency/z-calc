'use strict';
/** Selects a language-specific input router; module selection remains in core/router.js. */
const routers = Object.freeze({
  id: require('./router.id'),
  en: require('./router.en'),
});

function normalizeCode(value) {
  const code = String(value == null ? '' : value).trim().toLowerCase();
  if (code === 'id' || code === 'id-id' || code === 'indonesia' || code === 'indonesian') return 'id';
  if (code === 'en' || code === 'en-us' || code === 'en-gb' || code === 'english') return 'en';
  return null;
}
function get(value = 'id') {
  const code = normalizeCode(value);
  if (!code || !routers[code]) throw new TypeError(`Bahasa tidak didukung: ${value}. Pilih id atau en.`);
  return routers[code];
}
function list() { return Object.keys(routers); }
module.exports = { get, list, normalizeCode };
