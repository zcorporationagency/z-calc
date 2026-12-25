'use strict';
const { assert } = require('../util');
const data = require('../../language/data');
const intent = require('../../reasoning/intent');

module.exports = () => {
  const versions = data.versions();
  assert.equal(versions.typingVariantsId, '1.4.0');
  assert.equal(versions.typingVariantsEn, '1.4.0');
  assert.equal(versions.synonymsId, '1.3.0');
  assert.equal(versions.synonymsEn, '1.3.0');
  assert.equal(versions.intentPatterns, '1.2.0');
  assert.equal(versions.domainSchemas, '1.1.0');
  assert.equal(versions.moduleIntents, '1.2.0');

  assert.equal(data.normalizeTypingVariants('BRP kalo dgn yg 60km/jam'), 'berapa kalau dengan yang 60km/jam');
  assert.equal(data.normalizeTypingVariants('abrp _brp brp2 2brp'), 'abrp _brp brp2 2brp');
  assert.equal(data.normalizeTypingVariants('brp 60 m/s?', 'en'), 'brp 60 m/s?');
  assert.equal(data.normalizeTypingVariants('ITUNGIN BRP dgn 4', 'id'), 'hitung berapa dengan 4');
  assert.equal(data.normalizeTypingVariants('PLZ calcluate 2 plus 2', 'en'), 'please calculate 2 plus 2');
  assert.equal(data.normalizeTypingVariants('perhitungn kecepatn gravitassi kinetk proyekil', 'id'), 'perhitungan kecepatan gravitasi kinetik proyektil');
  assert.equal(data.normalizeTypingVariants('caluclate equasion formulla velocitty accelleration gravitiy projectle', 'en'), 'calculate equation formula velocity acceleration gravity projectile');
  assert.equal(data.normalizeTypingVariants('matrik integrl statistk kintetiknya', 'id'), 'matriks integral statistik kinetiknya');
  assert.equal(data.normalizeTypingVariants('matrx integrl trigonomtry probabilty enery', 'en'), 'matrix integral trigonometry probability energy');
  assert.equal(data.normalizeTypingVariants('tidak bukan tanpa kecuali 12 + 7 - 3 * 2', 'id'), 'tidak bukan tanpa kecuali 12 + 7 - 3 * 2');
  assert.equal(data.normalizeTypingVariants('not without except 12 + 7 - 3 * 2', 'en'), 'not without except 12 + 7 - 3 * 2');
  assert.equal(versions.spokenNumbersId, '1.0.0');
  assert.equal(Object.keys(data.getTypingVariants('id')).length, 218);
  assert.equal(Object.keys(data.getTypingVariants('en')).length, 277);
  assert.equal(data.normalizeSpokenNumbers('goceng + ceban + gopek'), '5000 + 10000 + 500');
  assert.ok(Object.isFrozen(data.getSpokenNumberAliases()));
  for (const language of ['id', 'en']) {
    for (const phrases of Object.values(data.getSynonyms(language))) assert.ok(phrases.length >= 20 && phrases.length <= 30);
  }
  for (const definition of Object.values(data.getIntentPatterns())) {
    assert.ok(definition.phrases.id.length >= 20 && definition.phrases.id.length <= 30);
    assert.ok(definition.phrases.en.length >= 20 && definition.phrases.en.length <= 30);
  }
  for (const definition of Object.values(data.getModuleIntents())) {
    assert.ok(definition.phrases.id.length >= 20 && definition.phrases.id.length <= 30);
    assert.ok(definition.phrases.en.length >= 20 && definition.phrases.en.length <= 30);
  }
  assert.ok(Object.isFrozen(data.getTypingVariants('id')));
  assert.ok(Object.isFrozen(data.getSynonyms('id').projectileMotion));
  assert.ok(Object.isFrozen(data.getSynonyms('en').projectileMotion));
  assert.ok(data.getSynonyms('en').kineticEnergy.includes('energy of motion'));
  for (const language of ['id', 'en']) {
    for (const [topic, phrases] of Object.entries(data.getSynonyms(language))) {
      for (const phrase of phrases) {
        const matches = intent.matchTopics(phrase);
        assert.equal(matches.length, 1, `${language} alias must resolve to exactly one topic: ${phrase}`);
        assert.equal(matches[0].topic, topic, `${language} alias resolved to the wrong topic: ${phrase}`);
      }
    }
  }
  assert.equal(data.getDomainSchema('physics', 'projectileMotion').requiredSlots.join(','), 'initialSpeed,angle');
  assert.equal(data.getDomainSchema('physics', 'kineticEnergy').requiredSlots.join(','), 'mass,speed');
  assert.equal(data.getDomainSchema('unknown', 'topic'), null);
  assert.equal(Object.keys(data.getModuleIntents()).length, 21);
  assert.ok(Object.isFrozen(data.getModuleIntents().matrix.phrases.id));

  const typing = JSON.parse(JSON.stringify({
    version: '1.0.0', language: 'id', variants: { brp: 'berapa' },
  }));
  assert.throws(() => data.validateFile(data.FILES.typingVariantsId, { ...typing, extra: true }), /properti tidak dikenal/i);
  assert.throws(() => data.validateFile(data.FILES.typingVariantsId, {
    version: '1.0.0', language: 'id', variants: { brp: 'berapa', 'bad key': 'valid' },
  }), /token sumber tidak valid/i);
  const duplicateSynonyms = {
    version: '1.0.0', language: 'id', groups: {
      a: ['istilah sama', ...Array.from({ length: 19 }, (_, i) => `frasa alfa ${i}`)],
      b: ['istilah sama', ...Array.from({ length: 19 }, (_, i) => `frasa beta ${i}`)],
    },
  };
  assert.throws(() => data.validateFile(data.FILES.synonymsId, duplicateSynonyms), /sinonim duplikat/i);
  assert.throws(() => data.validateFile(data.FILES.intentPatterns, {
    version: '1.0.0', intents: { sample: {
      domain: 'physics', topic: 'sample', intent: 'physics',
      phrases: { id: ['satu frasa'], en: ['same phrase'] },
      regex: '.*',
    } },
  }), /properti tidak dikenal/i);
  assert.throws(() => data.validateFile(data.FILES.domainSchemas, {
    version: '1.0.0', domains: { physics: { sample: {
      requiredSlots: ['speed'], optionalSlots: [],
      slotDimensions: { speed: 'unknown-dimension' }, clarifications: {},
    } } },
  }), /dimensi tidak dikenal/i);
};
