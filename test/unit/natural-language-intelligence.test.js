'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const intent = require('../../reasoning/intent');
const formulas = require('../../reasoning/formula_selector');
const nlp = require('../../reasoning/nlp');
const locale = require('../../utils/locale');

module.exports = () => {
  const pipeline = createPipeline({});

  assert.equal(intent.detect('Gerak parabola').topic, 'projectileMotion');
  assert.equal(intent.detect('Energi kinetiknya').topic, 'kineticEnergy');
  assert.equal(intent.detect('Hukum Kirchhoff tentang arus').topic, 'kcl');
  assert.equal(intent.detect('Hukum Kirchhoff tentang tegangan').topic, 'kvl');
  assert.equal(intent.matchTopic('Proyektil', 'projectileMotion'), 'Proyektil');

  const competingIntents = 'gerak proyektil dan energi kinetik';
  assert.equal(intent.matchTopics(competingIntents).length, 2);
  assert.equal(intent.detect(competingIntents).intent, 'ambiguous');
  assert.throws(() => pipeline.execute(competingIntents), /lebih dari satu maksud/i);

  const projectileSynonym = pipeline.execute('Gerak parabola kecepatan awal 20 m/s sudut 30 derajat');
  near(projectileSynonym.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileSynonym.nlp.topic, 'projectileMotion');

  const projectileConversationalId = pipeline.execute('Bola meluncur 20 m/s membentuk sudut 30 derajat.');
  near(projectileConversationalId.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileConversationalId.nlp.topic, 'projectileMotion');
  const projectileAliasEn = pipeline.execute('A ball is tossed at 20 m/s at an angle of 30 degrees. Calculate projectile range.');
  near(projectileAliasEn.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileAliasEn.nlp.topic, 'projectileMotion');
  const projectileEnglishTypos = pipeline.execute('Plz calcluate projectile range: initial speed 20 m/s, angle 30 degrees.');
  near(projectileEnglishTypos.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileEnglishTypos.nlp.topic, 'projectileMotion');

  const projectileId = pipeline.execute('Sebuah benda diluncurkan dengan kecepatan 20 m/s pada sudut 30 derajat. Hitung gerak proyektil.');
  near(projectileId.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileId.nlp.domain, 'physics');
  assert.equal(projectileId.nlp.topic, 'projectileMotion');
  assert.equal(projectileId.nlp.variables.initialSpeed, '20 m/s');
  assert.equal(projectileId.nlp.variables.angle, '30 deg');
  assert.equal(projectileId.suggestedFormula.id, 'projectileMotion');
  assert.match(projectileId.final.formulaReason, /topik gerak proyektil/i);
  assert.ok(projectileId.reasoning.steps.some((item) => item.kind === 'variable-detection'));

  const projectileKicked = pipeline.execute('bola ditendang 20 m/s sudut 30 derajat berapa jangkauannya');
  near(projectileKicked.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileKicked.nlp.topic, 'projectileMotion');
  assert.equal(projectileKicked.nlp.variables.initialSpeed, '20 m/s');
  assert.equal(projectileKicked.nlp.variables.angle, '30 deg');

  const projectileKeyword = pipeline.execute('kecepatan 20 m/s sudut 30 derajat proyektil jangkauan');
  near(projectileKeyword.final.result, 35.3240058036, 1e-9);
  assert.equal(projectileKeyword.nlp.topic, 'projectileMotion');

  const projectileEn = pipeline.execute('A ball is projected at 20 m/s at an angle of 30 degrees. Calculate projectile motion.');
  near(projectileEn.final.result, projectileId.final.result, 1e-10);
  assert.equal(projectileEn.nlp.topic, 'projectileMotion');

  const kineticTypingVariant = pipeline.execute('Sebuah benda bermassa 2 kg bergerak dengan kecepatan 3 m/s, brp energi kinetiknya?');
  assert.equal(kineticTypingVariant.final.result, 9);
  assert.equal(kineticTypingVariant.nlp.topic, 'kineticEnergy');

  const kineticId = pipeline.execute('Sebuah benda memiliki massa 5 kg dan bergerak dengan kecepatan 20 m/s. Berapa energi kinetiknya?');
  assert.equal(kineticId.final.result, 1000);
  assert.equal(kineticId.nlp.topic, 'kineticEnergy');
  const kineticConversationalId = pipeline.execute('Benda bermassa 5 kg melaju dengan kecepatan 20 m/s, hitung energi gerak.');
  assert.equal(kineticConversationalId.final.result, 1000);
  assert.equal(kineticConversationalId.nlp.topic, 'kineticEnergy');
  const kineticAliasEn = pipeline.execute('An object has a mass of 5 kg and is moving at 20 m/s. Calculate energy of motion.');
  assert.equal(kineticAliasEn.final.result, 1000);
  assert.equal(kineticAliasEn.nlp.topic, 'kineticEnergy');
  assert.equal(kineticId.suggestedFormula.id, 'kineticEnergy');
  const kineticEn = pipeline.execute('An object has a mass of 5 kg and moves at 20 m/s. Calculate kinetic energy.');
  assert.equal(kineticEn.final.result, 1000);
  const kineticSpelledSpeed = pipeline.execute('An object has a mass of 5 kilograms and moves at 20 meters per second. Calculate kinetic energy.');
  assert.equal(kineticSpelledSpeed.final.result, 1000, 'English spelled-out SI speed units must normalize to m/s');
  const kineticSpelledKmHour = pipeline.execute('An object has a mass of 500 grams and travels at 72 kilometers per hour. Calculate kinetic energy.');
  assert.equal(kineticSpelledKmHour.final.result, 100, 'English spelled-out km/h must normalize to the supported SI speed unit');
  const projectileSpelledSpeed = pipeline.execute('A ball is launched at 45 feet per second at an angle of 30 degrees. Calculate projectile motion.');
  assert.equal(projectileSpelledSpeed.nlp.topic, 'projectileMotion');
  assert.ok(projectileSpelledSpeed.final.result > 0);
  const projectileNarrativeEnglish = pipeline.execute('A ball is launched at 1,000 feet per second at an angle of 30 degrees.');
  assert.equal(projectileNarrativeEnglish.nlp.topic, 'projectileMotion');
  assert.ok(projectileNarrativeEnglish.final.result > 0, 'English narrative detection must also select English number conventions without an explicit topic name');
  const projectileSpelledGravity = pipeline.execute('A ball is launched at 20 meters per second at an angle of 30 degrees with gravity of 9.81 meters per second squared. Calculate projectile motion.');
  near(projectileSpelledGravity.final.result, 35.3119430697, 1e-9);
  const kineticEnglishThousands = pipeline.execute('An object has a mass of 1,000 kg and moves at 10 m/s. Calculate kinetic energy.');
  assert.equal(kineticEnglishThousands.final.result, 50000, 'English comma thousands must not be read as a decimal comma in the Indonesian numeric locale');
  const kineticEnglishDecimal = pipeline.execute('An object has a mass of 1.234 kg and moves at 10 m/s. Calculate kinetic energy.');
  assert.equal(kineticEnglishDecimal.final.result, 61.7, 'English decimal point must not be read as an Indonesian thousands separator');
  const kineticEnglishMixed = pipeline.execute('An object has a mass of 1,234.5 kg and moves at 10 m/s. Calculate kinetic energy.');
  assert.equal(kineticEnglishMixed.final.result, 61725, 'English grouped decimals must normalize before invoking the solver');
  const kineticIndonesianMixed = pipeline.execute('Sebuah benda memiliki massa 1.234,5 kg dan bergerak dengan kecepatan 10 m/s. Hitung energi kinetiknya.');
  assert.equal(kineticIndonesianMixed.final.result, 61725, 'Indonesian grouped decimals must normalize before invoking the solver');
  const previousNumberFormat = locale.get();
  try {
    locale.set('en');
    const englishInputWithIndonesianDisplay = pipeline.execute('An object has a mass of 1,000 kg and moves at 10 m/s. Calculate kinetic energy.');
    assert.equal(englishInputWithIndonesianDisplay.final.result, 50000);
    const indonesianInputWithEnglishDisplay = pipeline.execute('Sebuah benda memiliki massa 1.234,5 kg dan bergerak dengan kecepatan 10 m/s. Hitung energi kinetiknya.');
    assert.equal(indonesianInputWithEnglishDisplay.final.result, 61725);
  } finally { locale.set(previousNumberFormat); }
  const kineticGram = pipeline.execute('Benda bermassa 500 gram bergerak dengan kecepatan 72 km/h. Hitung energi kinetiknya.');
  assert.equal(kineticGram.final.result, 100);
  assert.equal(kineticGram.nlp.variables.mass, '500 g');
  const kineticKmJam = pipeline.execute('Benda bermassa 500 gram bergerak dengan kecepatan 72 km/jam. Hitung energi kinetiknya.');
  assert.equal(kineticKmJam.final.result, 100);

  const kcl = pipeline.execute('At a node, 2 A of current enters and 1.5 A leaves. Check KCL.');
  assert.equal(kcl.final.result, 0.5);
  assert.equal(kcl.nlp.topic, 'kcl');
  assert.match(kcl.final.resultLines.join(' '), /NOT BALANCED/);
  const kvl = pipeline.execute('For one loop, source voltage is 12 V and total voltage drops is 12 V. Check KVL.');
  assert.equal(kvl.final.result, 0);
  assert.equal(kvl.nlp.topic, 'kvl');
  const kvlPlural = pipeline.execute('Check KVL: source voltage is 12 V and total voltage drops are 12 V.');
  assert.equal(kvlPlural.final.result, 0, 'plural English copula must be accepted for voltage drops');
  const kclAmps = pipeline.execute('At a node, incoming current is 2 amps and outgoing current is 2 amperes. Check KCL.');
  assert.equal(kclAmps.final.result, 0, 'English current unit words must normalize to amperes');
  const kclNarrativeAmps = pipeline.execute('At a node, 2 amps of current enters and 2 amperes of current leaves. Check KCL.');
  assert.equal(kclNarrativeAmps.final.result, 0, 'narrative KCL extraction must accept spelled-out current units');
  const kvlVolts = pipeline.execute('Check KVL: source voltage is 12 volts and total voltage drops are 12 volts.');
  assert.equal(kvlVolts.final.result, 0, 'English voltage unit words must normalize to volts');
  const kvlMillivolts = pipeline.execute('Check KVL: source voltage is 1200 millivolts and total voltage drops are 1.2 volts.');
  assert.equal(kvlMillivolts.final.result, 0, 'spelled-out SI voltage prefixes must normalize consistently');

  const kclId = pipeline.execute('Pada simpul, arus masuk total=2 A dan arus keluar total=1,5 A. Cek KCL.');
  assert.equal(kclId.final.result, 0.5);
  assert.equal(kclId.nlp.topic, 'kcl');
  const kvlId = pipeline.execute('Dalam satu loop, tegangan sumber=12 V dan total jatuh tegangan=10 V. Cek KVL.');
  assert.equal(kvlId.final.result, 2);
  assert.equal(kvlId.nlp.topic, 'kvl');

  assert.throws(() => pipeline.execute('Gerak proyektil dengan kecepatan awal 20 m/s.'), /Informasi yang belum diberikan: angle/i);
  assert.throws(() => pipeline.execute('Gerak proyektil dengan kecepatan awal 20 m/s.'), /Berapa sudut peluncurannya/i);
  assert.throws(() => pipeline.execute('Projectile motion initial speed=20 m/s speed=30 m/s angle=30 degrees'), /beberapa nilai yang berbeda/i);
  assert.throws(() => pipeline.execute('KCL arus masuk=2 A'), /Informasi yang belum diberikan: outgoingCurrent/i);
  assert.throws(() => pipeline.execute('Projectile motion launched at 20 parsecs at an angle of 30 degrees'), /Satuan "parsecs" tidak dikenali/i);
  assert.throws(() => pipeline.execute('Energi kinetik massa=5 m kecepatan=20 m/s'), /dimensi length.*membutuhkan mass/i);
  assert.throws(() => pipeline.execute('Energi kinetik massa=5 kg kecepatan=20 derajat'), /dimensi angle.*membutuhkan speed/i);
  assert.throws(() => pipeline.execute('Gerak proyektil kecepatan awal=20 kg sudut=30 derajat'), /dimensi mass.*membutuhkan speed/i);

  const detected = intent.detect('elektronika KCL arus masuk=2 A arus keluar=2 A');
  assert.equal(detected.domain, 'electronics');
  assert.equal(detected.topic, 'kcl');
  assert.equal(formulas.select(detected).id, 'kcl');
  const ohmFormula = formulas.select({ topic: 'ohmsLaw' }, { voltage: 12, resistance: 4, includeReadiness: true });
  assert.equal(ohmFormula.ready, true, 'Ohm law requires any two of voltage, current and resistance');
  const englishRlc = pipeline.execute('Calculate series RLC impedance R=10 ohm L=100 mH C=100 uF f=50 Hz');
  near(englishRlc.final.result, 10.0086101199, 1e-9, 'English RLC symbolic fields R/L/C/f must survive routing');
  assert.ok(englishRlc.final.resultLines.some((line) => /Sudut fase/.test(line)));

  const parsed = nlp.analyze('Calculate kinetic energy: mass=5 kg speed=20 m/s');
  assert.equal(parsed.status, 'ready');
  assert.equal(parsed.variables.mass, '5 kg');
  assert.deepEqual(parsed.missing, []);
};
