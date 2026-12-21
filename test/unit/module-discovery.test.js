'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { assert } = require('../util');
const Router = require('../../core/router');

module.exports = () => {
  const modulesDirectory = path.join(__dirname, '..', '..', 'modules');
  const expectedFiles = [
    'aljabar.js',
    'aritmatika.js',
    'bilangan.js',
    'elektronika.js',
    'fisika.js',
    'geometri_2d.js',
    'geometri_3d.js',
    'graphing.js',
    'kalkulus.js',
    'keuangan.js',
    'konversi.js',
    'logaritma.js',
    'matematika_diskrit.js',
    'matriks.js',
    'pangkat_akar.js',
    'probabilitas.js',
    'soal.js',
    'statistik.js',
    'symbolic.js',
    'tabel.js',
    'tanggal.js',
    'trigonometri.js',
  ];

  const directFiles = fs.readdirSync(modulesDirectory, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.js'))
    .map(entry => entry.name)
    .sort();
  assert.deepEqual(directFiles, expectedFiles, 'Inventaris solver tingkat teratas berubah; perbarui kontrak discovery dan katalog');

  const discovered = Router.loadModules(modulesDirectory);
  assert.deepEqual(discovered.map(module => module.file), expectedFiles);
  assert.equal(discovered.length, 22);
  assert.equal(new Set(discovered.map(module => module.name)).size, discovered.length, 'Nama solver harus unik');

  for (const module of discovered) {
    assert.equal(typeof module.solve, 'function', `${module.file} harus mengekspor solve()`);
    assert.equal(typeof module.name, 'string', `${module.file} harus memiliki nama`);
    assert.equal(typeof module.description, 'string', `${module.file} harus memiliki deskripsi`);
    assert.ok(Array.isArray(module.keywords), `${module.file} harus memiliki keywords[]`);
    assert.ok(Array.isArray(module.patterns), `${module.file} harus memiliki patterns[]`);
  }

  // Helper files live below modules/lib and must not enter the solver registry.
  const nestedHelpers = fs.readdirSync(path.join(modulesDirectory, 'lib'))
    .filter(name => name.endsWith('.js'));
  assert.ok(nestedHelpers.length > 0, 'Folder helper modules/lib harus tetap ada');
  assert.ok(nestedHelpers.every(name => !discovered.some(module => module.file === name)));

  // Broken module handling: custom folders skip with a warning, strict/built-in loading fails fast.
  const os = require('node:os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-mods-'));
  const originalWrite = process.stderr.write;
  try {
    fs.writeFileSync(path.join(tmp, 'ok.js'), 'module.exports={name:"ok",keywords:[],patterns:[],solve(){}};');
    fs.writeFileSync(path.join(tmp, 'bad.js'), 'throw new Error("boom");');
    process.stderr.write = () => true;
    assert.equal(Router.loadModules(tmp).length, 1);
    assert.throws(() => Router.loadModules(tmp, { strict: true }), /Modul bawaan gagal dimuat: bad\.js/);
  } finally {
    process.stderr.write = originalWrite;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
};
