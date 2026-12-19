'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { assert } = require('../util');
const { defaults, validate } = require('../../storage/validator');
const { Database } = require('../../storage/database');

module.exports = () => {
  const valid = defaults();
  assert.equal(validate(valid).valid, true);

  const unknownRoot = { ...valid, unexpected: true };
  assert.equal(validate(unknownRoot).valid, false);
  assert.ok(validate(unknownRoot).errors.some((item) => /field root tidak dikenal/.test(item)));

  const dangerous = JSON.parse('{"version":1,"history":[],"variables":{"__proto__":{"polluted":true}},"settings":{},"session":{},"recent":[]}');
  assert.equal(validate(dangerous).valid, false);
  assert.ok(validate(dangerous).errors.some((item) => /nama properti berbahaya/.test(item)));
  assert.equal({}.polluted, undefined);

  let deep = {};
  const root = deep;
  for (let i = 0; i < 67; i++) { deep.next = {}; deep = deep.next; }
  assert.ok(validate({ ...valid, variables: { nested: root } }).errors.some((item) => /terlalu dalam/.test(item)));

  const oversizedMap = Object.fromEntries(Array.from({ length: 5001 }, (_, index) => [`k${index}`, index]));
  assert.ok(validate({ ...valid, variables: oversizedMap }).errors.some((item) => /terlalu banyak entri/.test(item)));

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-quality-'));
  try {
    const file = path.join(directory, 'database.json');
    const database = new Database(file);
    database.load();
    database.set('variables', { safe: 42 });
    const before = fs.readFileSync(file, 'utf8');
    assert.throws(() => database.import('{"version":1,"variables":{"__proto__":{"polluted":true}}}'), /tidak valid|berbahaya/i);
    assert.equal(fs.readFileSync(file, 'utf8'), before, 'impor yang ditolak tidak boleh mengubah file database');
    assert.equal(database.get('variables.safe'), 42);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
};
