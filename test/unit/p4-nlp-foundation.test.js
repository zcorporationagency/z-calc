'use strict';

const { assert } = require('../util');
const data = require('../../language/data');
const intent = require('../../reasoning/intent');
const naturalLanguage = require('../../reasoning/nlp');

module.exports = () => {
  const domains = data.getModuleDomainSchemas();
  assert.deepEqual(Object.keys(domains).sort(), ['arithmetic', 'conversion', 'date', 'finance', 'geometry', 'statistics']);
  assert.ok(Object.isFrozen(domains));
  assert.ok(Object.isFrozen(domains.finance.operations.discount));
  assert.equal(domains.finance.module, 'keuangan');
  assert.equal(domains.arithmetic.module, 'aritmatika');
  assert.equal(domains.geometry.module, 'geometri_2d');
  assert.equal(domains.statistics.module, 'statistik');
  assert.equal(domains.date.module, 'tanggal');
  assert.equal(domains.conversion.module, 'konversi');
  assert.equal(data.getOperationSchema('finance', 'discount').requiredSlots.join(','), 'basePrice,discountRate');
  assert.equal(data.getModuleSchemaForIntent('dateTime').domain, 'date');
  assert.equal(data.getModuleSchemaForIntent('unknown'), null);

  // Data loader validates operation slots, references, dimensions and clarifications.
  assert.throws(() => data.validateFile(data.FILES.financeSchema, {
    version: '1.0.0', domain: 'finance', intentKey: 'finance', module: 'keuangan',
    operations: { bad: {
      requiredSlots: ['amount'], optionalSlots: [], slotDimensions: { amount: 'not-a-dimension' },
      clarifications: { amount: 'Nilainya berapa?' },
    } },
  }), /dimensi tidak dikenal/i);
  assert.throws(() => data.validateFile(data.FILES.arithmeticSchema, {
    version: '1.0.0', domain: 'arithmetic', intentKey: 'arithmetic', module: 'aritmatika',
    operations: { bad: {
      requiredSlots: ['left', 'right'], optionalSlots: [], slotDimensions: { left: 'count', right: 'count' },
      clarifications: { left: 'Nilai kiri?' },
    } },
  }), /klarifikasi wajib belum tersedia/i);
  assert.throws(() => data.validateFile(data.FILES.geometrySchema, {
    version: '1.0.0', domain: 'geometry', intentKey: 'geometry', module: 'wrong-module',
    operations: { area: {
      requiredSlots: ['radius'], optionalSlots: [], slotDimensions: { radius: 'length' },
      clarifications: { radius: 'Radius?' },
    } },
  }), /module tidak valid/i);

  // The data-layer normalizer is the single source consumed by intent detection.
  const normalized = data.normalizeTypingVariantsDetails('BRP dgn 5', 'id');
  assert.equal(normalized.text, 'berapa dengan 5');
  assert.deepEqual(normalized.corrections, [
    { from: 'BRP', to: 'berapa' }, { from: 'dgn', to: 'dengan' },
  ]);
  assert.equal(intent.normalizeForDetection('BRP dgn 5', 'id'), 'berapa dengan 5');

  // Module schema is attached to the detected route and available to downstream parser stages.
  const cases = [
    ['harga setelah diskon 20%', 'finance', 'keuangan'],
    ['jumlahkan 5 dan 7', 'arithmetic', 'aritmatika'],
    ['cari luas lingkaran', 'geometry', 'geometri_2d'],
    ['rata-rata data 2 4 9', 'statistics', 'statistik'],
    ['selisih antara dua tanggal', 'dateTime', 'tanggal'],
    ['konversi satuan panjang', 'conversion', 'konversi'],
  ];
  for (const [input, expectedIntent, expectedModule] of cases) {
    const detected = intent.detect(input, { language: 'id' });
    assert.equal(detected.topic, expectedIntent, `${input} intent`);
    assert.equal(detected.schema.module, expectedModule, `${input} schema module`);
    assert.ok(detected.schema.operations.length > 0, `${input} operations`);
  }

  const traced = intent.detectWithTrace('BRP cari luas lingkaran', { language: 'id' });
  assert.equal(traced.result.topic, 'geometry');
  assert.deepEqual(traced.trace.stages.map((stage) => stage.stage), [
    'input', 'normalization', 'catalogue_matching', 'routing', 'domain_schema',
  ]);
  assert.equal(traced.trace.stages[1].corrections[0].to, 'berapa');
  assert.equal(traced.trace.stages[4].module, 'geometri_2d');
  assert.ok(Object.isFrozen(traced.trace.stages));

  const specialistTrace = intent.detect('energi kinetik', { language: 'id', trace: true });
  assert.equal(specialistTrace.debugTrace.stages[4].schemaType, 'semantic-tool');

  // Confidence is derived from extracted slot evidence, not a fixed ready/partial constant.
  const complete = naturalLanguage.analyze('energi kinetik massa 2 kg kecepatan 3 m/s', { language: 'id' });
  const partial = naturalLanguage.analyze('energi kinetik massa 2 kg', { language: 'id' });
  assert.equal(complete.confidenceType, 'slot-evidence-score-not-probability');
  assert.equal(complete.confidenceFactors.satisfiedRequired, 2);
  assert.equal(partial.confidenceFactors.satisfiedRequired, 1);
  assert.ok(complete.confidenceScore > partial.confidenceScore);
  assert.notEqual(complete.confidenceScore, partial.confidenceScore);
};
