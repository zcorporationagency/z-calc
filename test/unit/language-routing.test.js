'use strict';
const { assert } = require('../util');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createPipeline } = require('../../core/pipeline');
const { createStorage } = require('../../storage');
const languageRouters = require('../../language/router');

module.exports = () => {
  // Language selection is explicit; unsupported locales do not silently select a guessed router.
  assert.equal(languageRouters.normalizeCode('id'), 'id');
  assert.equal(languageRouters.normalizeCode('indonesian'), 'id');
  assert.equal(languageRouters.normalizeCode('en'), 'en');
  assert.equal(languageRouters.normalizeCode('en-US'), 'en');
  assert.equal(languageRouters.normalizeCode('fr'), null);
  assert.equal(languageRouters.get('id').id, 'id');
  assert.equal(languageRouters.get('en').id, 'en');
  assert.throws(() => languageRouters.get('fr'), /tidak didukung/i);

  const pipeline = createPipeline({});
  assert.equal(pipeline.getLanguage(), 'id', 'default locale must remain Indonesian');
  assert.equal(pipeline.execute('fisika gaya massa=10 kg percepatan=2 m/s2').final.result, 20);

  // Clearly English requests are auto-routed even when the pipeline defaults to Indonesian.
  assert.equal(pipeline.execute('what is 15% of 80').final.result, 12);
  assert.equal(pipeline.execute('average of 1, 2, 3, 4').final.result, 2.5);
  assert.equal(pipeline.execute('sum of 1 to 100').final.result, 5050);
  assert.equal(pipeline.execute('sum from 1 to 100').final.result, 5050);

  pipeline.setLanguage('en', false);
  const englishCases = [
    ['What is 2 plus 3?', 5],
    ['Find the mean of 1, 2, 3, 4', 2.5],
    ['What is the area of a circle with radius=7?', 153.938040026],
    ['An object has a mass of 10 kg and accelerates at 2 m/s2. Calculate the force.', 20],
    ["Calculate Ohm's law voltage=12 V resistance=4 ohms", 3],
    ['Calculate RC time constant resistance=1000 ohms capacitance=100 uF', 0.1],
    ['Calculate hydrostatic pressure density=1000 kg/m3 depth=2 m', 19613.3],
    ['Calculate buoyant force fluid density=1000 kg/m3 volume=0.01 m3', 98.0665],
    ['Calculate wave speed frequency=50 Hz wavelength=2 m', 100],
    ['Calculate final velocity initial velocity=5 m/s acceleration=2 m/s2 time=3 s', 11],
    ['Calculate displacement initial velocity=5 m/s acceleration=2 m/s2 time=3 s', 24],
    ['Calculate impulse force=10 N time interval=2 s', 20],
    ['Calculate wavelength speed=100 m/s frequency=50 Hz', 2],
    ['Calculate inductive reactance inductance=10 mH frequency=60 Hz', 3.76991118431],
    ['Calculate inductive reactance inductance=10 millihenry frequency=60 hertz', 3.76991118431],
    ['Calculate inductive reactance inductance=10 millihenries frequency=60 hertz', 3.76991118431],
    ['Calculate inductive reactance inductance=10 microhenry frequency=60 hertz', 0.00376991118431],
    ['Calculate capacitive reactance capacitance=100 uF frequency=50 Hz', 31.8309886184],
    ['Calculate resonant frequency inductance=10 mH capacitance=100 uF', 159.154943092],
    ['Calculate RLC impedance resistance=10 ohms inductance=10 mH capacitance=100 uF frequency=50 Hz', 30.3822553611],
    ['Calculate capacitors in series C1=100 uF C2=100 uF', 0.00005],
    ['Calculate capacitors in parallel C1=100 uF C2=220 uF', 0.00032],
    ['Calculate frequency from period=0.5 s', 2],
    ['Convert 5 km to m', 5000],
  ];
  for (const [question, expected] of englishCases) {
    const run = pipeline.execute(question);
    assert.ok(Math.abs(Number(run.final.result) - expected) <= 1e-6 * Math.max(1, Math.abs(expected)), `${question}: got ${run.final.result}`);
  }
  const numberLocale = require('../../utils/locale');
  const previousNumberLocale = numberLocale.get();
  try {
    numberLocale.set('en'); // same as the CLI command `angka en`
    assert.equal(pipeline.execute('Calculate buoyant force fluid density=1000 kg/m3 volume=0.005 m3').final.result, 49.03325);
  } finally { numberLocale.set(previousNumberLocale); }
  for (const question of ['1ohm+1ohm', '1Ω+1Ω', '1 ohm + 1 ohm']) {
    assert.equal(pipeline.execute(question).final.result, 2, `English bare resistor expression: ${question}`);
  }

  // Equivalent Indonesian and English questions share one calculation engine.
  pipeline.setLanguage('id', false);
  const idResult = pipeline.execute('fisika gaya massa=10 kg percepatan=2 m/s2').final.result;
  pipeline.setLanguage('id', false);
  assert.equal(pipeline.execute('1Ω+1Ω').final.result, 2, 'Indonesian router should also accept bare resistor sums');
  pipeline.setLanguage('en', false);
  const enResult = pipeline.execute('Calculate force mass=10 kg acceleration=2 m/s2').final.result;
  assert.equal(enResult, idResult);
  assert.equal(pipeline.getLanguage(), 'en');
  assert.throws(() => pipeline.setLanguage('fr', false), /Bahasa tidak didukung/i);

  // Persisted language survives reopening, while a bad stored value safely falls back to ID.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-language-'));
  try {
    const file = path.join(dir, 'db.json');
    const storage = createStorage({ file });
    const first = createPipeline({ storage });
    assert.equal(first.getLanguage(), 'id');
    first.setLanguage('en', true);
    const reopened = createStorage({ file });
    const second = createPipeline({ storage: reopened });
    assert.equal(second.getLanguage(), 'en');
    second.setLanguage('id', true);
    assert.equal(createPipeline({ storage: createStorage({ file }) }).getLanguage(), 'id');
    reopened.settings.set('lang', 'fr');
    assert.equal(createPipeline({ storage: createStorage({ file }) }).getLanguage(), 'id');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
