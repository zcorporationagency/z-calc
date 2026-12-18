'use strict';
const { assert } = require('../util');
const data = require('../../language/data');

module.exports = () => {
  const versions = data.versions();
  assert.equal(versions.typingVariantsId, '1.1.0');
  assert.equal(versions.typingVariantsEn, '1.1.0');
  assert.equal(versions.synonymsId, '1.1.0');
  assert.equal(versions.synonymsEn, '1.1.0');
  assert.equal(versions.intentPatterns, '1.1.0');
  assert.equal(versions.domainSchemas, '1.1.0');

  assert.equal(data.normalizeTypingVariants('BRP kalo dgn yg 60km/jam'), 'berapa kalau dengan yang 60km/jam');
  assert.equal(data.normalizeTypingVariants('abrp _brp brp2 2brp'), 'abrp _brp brp2 2brp');
  assert.equal(data.normalizeTypingVariants('brp 60 m/s?', 'en'), 'brp 60 m/s?');
  assert.equal(data.normalizeTypingVariants('ITUNGIN BRP dgn 4', 'id'), 'hitung berapa dengan 4');
  assert.equal(data.normalizeTypingVariants('PLZ calcluate 2 plus 2', 'en'), 'please calculate 2 plus 2');
  assert.ok(Object.isFrozen(data.getTypingVariants('id')));
  assert.ok(Object.isFrozen(data.getSynonyms('id').projectileMotion));
  assert.ok(Object.isFrozen(data.getSynonyms('en').projectileMotion));
  assert.ok(data.getSynonyms('en').kineticEnergy.includes('energy of motion'));
  assert.equal(data.getDomainSchema('physics', 'projectileMotion').requiredSlots.join(','), 'initialSpeed,angle');
  assert.equal(data.getDomainSchema('physics', 'kineticEnergy').requiredSlots.join(','), 'mass,speed');
  assert.equal(data.getDomainSchema('unknown', 'topic'), null);

  const typing = JSON.parse(JSON.stringify({
    version: '1.0.0', language: 'id', variants: { brp: 'berapa' },
  }));
  assert.throws(() => data.validateFile(data.FILES.typingVariantsId, { ...typing, extra: true }), /properti tidak dikenal/i);
  assert.throws(() => data.validateFile(data.FILES.typingVariantsId, {
    version: '1.0.0', language: 'id', variants: { brp: 'berapa', 'bad key': 'valid' },
  }), /token sumber tidak valid/i);
  assert.throws(() => data.validateFile(data.FILES.synonymsId, {
    version: '1.0.0', language: 'id', groups: { a: ['istilah sama'], b: ['istilah sama'] },
  }), /sinonim duplikat/i);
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
