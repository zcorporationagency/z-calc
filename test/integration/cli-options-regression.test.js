'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { assert } = require('../util');

const cli = path.join(__dirname, '../../index.js');

function run(args, dataDir, input) {
  return spawnSync(process.execPath, [cli, '--no-anim', '--no-color', ...args], {
    input,
    encoding: 'utf8',
    timeout: 20000,
    env: { ...process.env, ZCALC_DATA_DIR: dataDir },
  });
}

module.exports = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-cli-options-'));
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(dataDir);
  try {
    // Unknown long options must be rejected, not silently concatenated into the expression.
    const unknown = run(['--bogus', '2+2'], dataDir);
    assert.equal(unknown.status, 2);
    assert.match(unknown.stderr, /Opsi tidak dikenal: --bogus/);
    const badAngka = run(['--angka=fr', '2+2'], dataDir);
    assert.equal(badAngka.status, 2);

    // A leading double minus is still an expression, not an option.
    const doubleMinus = run(['--5+3'], dataDir);
    assert.equal(doubleMinus.status, 0, doubleMinus.stderr);
    assert.match(doubleMinus.stdout, /║ 8 /);

    // JSON/CSV batch output is machine-readable: never Indonesian-localised (50.000 / 2,5).
    const input = '10 / 4 * 1.5\npajak 10% dari 500000\n';
    for (const angka of ['id', 'en']) {
      const json = run(['--format=json', `--angka=${angka}`], dataDir, input);
      assert.equal(json.status, 0, json.stderr);
      const parsed = JSON.parse(json.stdout);
      assert.ok(parsed.results[1].result.startsWith('50,000'), parsed.results[1].result);
      assert.ok(!/50\.000/.test(json.stdout));
      const csv = run(['--format=csv', `--angka=${angka}`], dataDir, input);
      assert.ok(!/50\.000/.test(csv.stdout));
    }

    // Plain TXT batch output keeps the display locale.
    const txt = run(['--angka=id'], dataDir, 'pajak 10% dari 500000\n');
    assert.match(txt.stdout, /50\.000/);

    // NLP debug output is opt-in, structured, and kept on stderr so stdout remains usable.
    const traced = run(['--debug-nlp'], dataDir, 'luas lingkaran r=7');
    assert.equal(traced.status, 0, traced.stderr);
    assert.match(traced.stderr, /Z-CALC NLP TRACE/);
    assert.match(traced.stderr, /catalogue_matching/);
    assert.match(traced.stderr, /slot_extraction/);
    assert.match(traced.stderr, /solver_execution/);
    assert.match(traced.stderr, /geometri_2d/);
    assert.doesNotMatch(traced.stdout, /Z-CALC NLP TRACE/);

    // "bunga sederhana" is a synonym of "bunga tunggal".
    const { createZCalc } = require('../../lib');
    const z = createZCalc();
    const simple = z.execute('bunga sederhana 1000000 5% 3 tahun');
    assert.equal(simple.result.value, z.execute('bunga tunggal 1000000 5% 3 tahun').result.value);
    assert.equal(simple.result.value, 1150000);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
};
