'use strict';
const { assert } = require('../util');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Storage = require('../../storage');
const { FunctionStore } = require('../../core/functions');
module.exports = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-db-'));
  try {
    const file = path.join(dir, 'db.json');
    const storage = Storage.createStorage({ file });
    assert.equal(fs.statSync(file).mode & 0o777, 0o600, 'database harus memakai izin privat');
    storage.variables.set('x', 42);
    storage.history.add({ input: 'x', result: 42 });
    storage.settings.set('theme', 'matrix');
    storage.session.set('ans', 42);
    assert.ok(fs.existsSync(`${file}.bak`), 'backup atomik harus tersedia setelah pembaruan');
    assert.throws(() => storage.variables.set('__proto__', { polluted: true }));
    assert.throws(() => storage.variables.set('gcd', 9), /dicadangkan/i);
    assert.equal(storage.variables.get('toString'), undefined, 'lookup variabel tidak boleh mewarisi Object.prototype');
    assert.equal(storage.settings.get('toString', 'missing'), 'missing');
    assert.throws(() => storage.session.get('constructor', 'missing'), /tidak valid/i);
    assert.throws(() => storage.settings.set('__proto__', { polluted: true }));
    assert.throws(() => storage.session.set('constructor', true));
    const functions = new FunctionStore(storage);
    storage.settings.set('functions', { toString: { params: ['x'], body: 'x' }, square: { params: ['x'], body: 'x^2' } });
    assert.deepEqual(Object.keys(functions.all()), ['square'], 'fungsi tersimpan harus difilter dari nama prototype/builtin');
    assert.throws(() => functions.define('constructor', ['x'], 'x'), /dicadangkan/i);
    assert.equal(storage.db.get('__proto__.polluted'), undefined, 'path database tidak boleh membaca properti prototype');
    const restored = Storage.createStorage({ file });
    assert.equal(restored.variables.get('x'), 42);
    assert.equal(restored.variables.get('toString'), undefined);
    assert.equal(restored.history.list().length, 1);
    assert.equal(restored.settings.get('theme'), 'matrix');
    assert.equal(restored.session.get('ans'), 42);
    const exported = restored.export();
    const other = Storage.createStorage({ file: path.join(dir, 'import.json') });
    assert.throws(() => other.db.set('__proto__', { polluted: true }), /tidak boleh ditulis/i);
    assert.throws(() => other.import('{"version":1,"history":[],"recent":[],"variables":{"__proto__":{"polluted":true}},"settings":{},"session":{}}'), /properti berbahaya/i);
    assert.throws(() => other.import('{"version":1,"settings":{"__proto__":{"polluted":true}}}', { merge: true }), /properti berbahaya/i, 'merge mode must reject nested prototype-pollution keys');
    assert.equal({}.polluted, undefined, 'imports must never pollute Object.prototype');
    let deepValue = '"leaf"';
    for (let i = 0; i < 1400; i++) deepValue = `{'deep':${deepValue}}`.replaceAll("'", '"');
    const deepImport = ` {"version":1,"settings":${deepValue}} `;
    const importStateBefore = other.db.export();
    assert.throws(() => other.import(deepImport, { merge: true }), /terlalu dalam/i,
      'deeply nested untrusted imports must be rejected before recursive merge');
    assert.equal(other.db.export(), importStateBefore, 'rejected deep imports must not change stored data');
    other.import(exported);
    assert.equal(other.variables.get('x'), 42);
    const partialFile = path.join(dir, 'partial-import.json');
    const partial = Storage.createStorage({ file: partialFile });
    partial.import('{"version":1}');
    assert.throws(() => partial.import('null'), /object JSON/i, 'null must not be normalized into an empty database');
    assert.throws(() => partial.import('[]'), /object JSON/i, 'array roots must be rejected');
    assert.deepEqual(Object.keys(partial.db.data).sort(), ['history', 'recent', 'session', 'settings', 'variables', 'version']);
    assert.deepEqual(partial.history.list(), [], 'partial imports must be normalized with empty store defaults');

    const mergeFile = path.join(dir, 'merge-existing.json');
    const seeded = Storage.createStorage({ file: mergeFile });
    seeded.variables.set('keepMe', 77);
    seeded.settings.set('profile', { nickname: 'local', theme: 'matrix' });
    seeded.history.add({ input: 'keep history', result: '77' });
    const lazyMerge = Storage.createStorage({ file: mergeFile });
    lazyMerge.import('{"version":1,"settings":{"lang":"en","profile":{"theme":"sunset"}},"history":[{"input":"imported history","result":"88"}]}', { merge: true });
    assert.equal(lazyMerge.variables.get('keepMe'), 77, 'merge import must load existing disk data before merging');
    assert.equal(lazyMerge.settings.get('lang'), 'en', 'merge import must apply incoming fields');
    assert.deepEqual(lazyMerge.settings.get('profile'), { nickname: 'local', theme: 'sunset' }, 'merge must preserve nested local settings');
    assert.deepEqual(lazyMerge.history.list().map((row) => row.input), ['keep history', 'imported history'], 'merge must retain and append history');

    // A second process/session may hold a stale in-memory snapshot. Refuse its
    // write instead of silently replacing the newer database on disk.
    const concurrentFile = path.join(dir, 'concurrent.json');
    const processA = Storage.createStorage({ file: concurrentFile });
    const processB = Storage.createStorage({ file: concurrentFile });
    processA.variables.set('fromA', 1);
    assert.throws(() => processB.variables.set('fromB', 2), (error) => error.code === 'ZCALC_DATABASE_CONFLICT',
      'a stale database instance must not overwrite newer data');
    const freshProcess = Storage.createStorage({ file: concurrentFile });
    assert.equal(freshProcess.variables.get('fromA'), 1);
    assert.equal(freshProcess.variables.get('fromB'), undefined);
    processB.db.reload();
    processB.variables.set('fromB', 2);
    const mergedFresh = Storage.createStorage({ file: concurrentFile });
    assert.equal(mergedFresh.variables.get('fromA'), 1);
    assert.equal(mergedFresh.variables.get('fromB'), 2);

    const previousBytes = fs.readFileSync(file);
    assert.throws(() => restored.db.set('settings', { huge: 'x'.repeat(2 * 1024 * 1024) }), /melebihi batas/i, 'ordinary writes must enforce the database file-size limit');
    assert.deepEqual(fs.readFileSync(file), previousBytes, 'failed oversized writes must not damage the last valid database');
    assert.equal(restored.settings.get('theme'), 'matrix', 'failed writes must roll back in-memory state');
    restored.variables.delete('x');
    assert.equal(restored.variables.get('x'), undefined);
    restored.variables.set('y', 7);
    restored.variables.clear();
    assert.deepEqual(restored.variables.all(), {});
    other.history.clear();
    assert.equal(other.history.list().length, 0);
    const corruptFile = path.join(dir, 'corrupt.json');
    fs.writeFileSync(corruptFile, '{broken-json');
    const recovered = Storage.createStorage({ file: corruptFile });
    assert.equal(recovered.history.list().length, 0);
    assert.ok(fs.readdirSync(dir).some(name => name.startsWith('corrupt.json.corrupt-')));
    const legacyFile = path.join(dir, 'legacy.json');
    fs.writeFileSync(legacyFile, JSON.stringify({ version: 1, history: [], variables: {}, settings: {}, session: {}, recent: [] }), { mode: 0o644 });
    fs.chmodSync(legacyFile, 0o644);
    Storage.createStorage({ file: legacyFile });
    assert.equal(fs.statSync(legacyFile).mode & 0o777, 0o600, 'database lama harus dikunci saat dibuka');
    const futureSchemaFile = path.join(dir, 'future-schema.json');
    const futureSchemaContents = JSON.stringify({ version: 2, history: [], variables: {}, settings: {}, session: {}, recent: [] });
    fs.writeFileSync(futureSchemaFile, futureSchemaContents, { mode: 0o600 });
    assert.throws(() => Storage.createStorage({ file: futureSchemaFile }), (error) => error.code === 'ZCALC_DATABASE_VERSION',
      'a newer database schema must fail safely instead of being quarantined/reset');
    assert.equal(fs.readFileSync(futureSchemaFile, 'utf8'), futureSchemaContents, 'unsupported future database must remain byte-for-byte intact');
    assert.equal(fs.readdirSync(dir).some(name => name.startsWith('future-schema.json.corrupt-')), false,
      'unsupported database versions must not be treated as corruption');

    const unreadableFile = path.join(dir, 'unreadable.json');
    const unreadableContents = JSON.stringify({ version: 1, history: [], variables: { keep: 9 }, settings: {}, session: {}, recent: [] });
    fs.writeFileSync(unreadableFile, unreadableContents, { mode: 0o600 });
    const originalOpenSync = fs.openSync;
    try {
      fs.openSync = function guardedOpen(target, ...args) {
        if (path.resolve(String(target)) === path.resolve(unreadableFile)) {
          const error = new Error('simulated permission denied');
          error.code = 'EACCES';
          throw error;
        }
        return originalOpenSync.call(fs, target, ...args);
      };
      assert.throws(() => Storage.createStorage({ file: unreadableFile }), /dipertahankan tanpa perubahan/i,
        'read permission errors must not be mistaken for corrupt data');
    } finally { fs.openSync = originalOpenSync; }
    assert.equal(fs.readFileSync(unreadableFile, 'utf8'), unreadableContents, 'unreadable database must remain untouched');
    assert.equal(fs.readdirSync(dir).some(name => name.startsWith('unreadable.json.corrupt-')), false);

    const oversizedFile = path.join(dir, 'oversized.json');
    const oversizedContents = '{"version":1,"padding":"' + 'x'.repeat(2 * 1024 * 1024) + '"}';
    fs.writeFileSync(oversizedFile, oversizedContents, { mode: 0o600 });
    assert.throws(() => Storage.createStorage({ file: oversizedFile }), (error) => error.code === 'ZCALC_DATABASE_TOO_LARGE');
    assert.equal(fs.readFileSync(oversizedFile, 'utf8'), oversizedContents, 'oversized database must be preserved for manual recovery');

    const directoryTarget = path.join(dir, 'directory-target');
    const directoryLink = path.join(dir, 'directory-link');
    fs.mkdirSync(directoryTarget, { recursive: true });
    try {
      fs.symlinkSync(directoryTarget, directoryLink, 'dir');
      assert.throws(() => Storage.createStorage({ file: path.join(directoryLink, 'database.json') }), /direktori database tidak aman/i,
        'database must reject a symlinked data directory');
      assert.deepEqual(fs.readdirSync(directoryTarget), [], 'database must not write through a symlinked data directory');
    } catch (error) {
      if (error.code !== 'EPERM' && error.code !== 'EACCES' && error.code !== 'ENOTSUP' && !/direktori database tidak aman/i.test(error.message)) throw error;
    }
    const targetFile = path.join(dir, 'external-target.json');
    const linkedFile = path.join(dir, 'linked-db.json');
    const targetContents = '{"doNotTouch":true}';
    fs.writeFileSync(targetFile, targetContents, { mode: 0o600 });
    try {
      fs.symlinkSync(targetFile, linkedFile);
      const safeRecovery = Storage.createStorage({ file: linkedFile });
      assert.deepEqual(safeRecovery.history.list(), [], 'symlink database must be replaced with a clean local database');
      assert.equal(fs.readFileSync(targetFile, 'utf8'), targetContents, 'external symlink target must remain untouched');
      assert.equal(fs.lstatSync(linkedFile).isSymbolicLink(), false, 'database path must no longer be a symlink');
    } catch (error) {
      if (error.code !== 'EPERM' && error.code !== 'EACCES' && error.code !== 'ENOTSUP') throw error;
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
