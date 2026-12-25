'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { assert, near } = require('../util');
const data = require('../../language/data');
const intent = require('../../reasoning/intent');
const { createPipeline } = require('../../core/pipeline');

const dataset = JSON.parse(fs.readFileSync(
  path.join(__dirname, '../../bench/nlp/dev/nlp_intent_dev.json'), 'utf8',
));

function labelOf(result) { return result.topic || result.intent; }

module.exports = () => {
  // The bilingual catalogue is strict, immutable, and points to real local modules.
  assert.equal(Object.keys(data.getModuleIntents()).length, 21);
  assert.equal(data.versions().moduleIntents, '1.2.0');
  assert.ok(Object.isFrozen(data.getModuleIntents()));
  assert.throws(() => data.validateFile(data.FILES.moduleIntents, {
    version: '1.0.0', intents: {}, unexpected: true,
  }), /properti tidak dikenal/i);
  const invalidModuleCatalog = JSON.parse(JSON.stringify({
    version: '1.0.0',
    intents: Object.fromEntries(Object.entries(data.getModuleIntents()).map(([key, item]) => [key, {
      domain: item.domain, module: item.module, label: item.label,
      phrases: { id: [...item.phrases.id], en: [...item.phrases.en] },
    }])),
  }));
  invalidModuleCatalog.intents.matrix.module = 'missing_module';
  assert.throws(() => data.validateFile(data.FILES.moduleIntents, invalidModuleCatalog), /modul target .* tidak tersedia/i);

  // Curated benchmark: all reviewed categories in both languages.
  assert.equal(dataset.cases.length, 42);
  for (const item of dataset.cases) {
    const detected = intent.detect(item.input, { language: item.language });
    assert.equal(labelOf(detected), item.expected, `${item.id}: wrong intent`);
    assert.equal(detected.confidenceType, 'heuristic-score-not-probability');
    assert.ok(detected.confidence >= 0 && detected.confidence <= 1);
  }
  assert.equal(dataset.ambiguous.length, 4);
  for (const item of dataset.ambiguous) {
    const detected = intent.detect(item.input, { language: item.language });
    assert.equal(detected.intent, 'ambiguous', `${item.id}: explicit competing intents must request clarification`);
    assert.deepEqual(
      detected.candidates.map((candidate) => candidate.intent).sort(),
      [...item.expectedCandidates].sort(),
    );
    assert.equal(detected.needsClarification, true);
  }
  for (const item of dataset.unknown) {
    assert.equal(intent.detect(item.input, { language: item.language }).intent, 'unknown', `${item.id}: unsupported request must not be guessed`);
  }
  for (const item of dataset.typos) {
    const detected = intent.detect(item.input, { language: item.language });
    assert.equal(labelOf(detected), item.expected, `${item.id}: typo recovery chose the wrong category`);
    assert.ok(detected.corrections?.some((fix) => fix.from === item.correction.from && fix.to === item.correction.to), `${item.id}: correction metadata missing`);
  }

  // One-edit fuzzy matching is deliberately bounded and reported, not silently applied.
  const rawTypo = 'An object has a mass of 5 kg and moves at 20 m/s. Calculate energy of motoin.';
  const before = rawTypo;
  const fuzzy = intent.detect(rawTypo, { language: 'en' });
  assert.equal(fuzzy.topic, 'kineticEnergy');
  assert.equal(fuzzy.matchType, 'fuzzy');
  assert.deepEqual(fuzzy.corrections, [{ from: 'motoin', to: 'motion' }]);
  assert.equal(fuzzy.confidenceType, 'heuristic-score-not-probability');
  assert.ok(fuzzy.confidence <= 0.84);
  assert.equal(rawTypo, before, 'detection must not mutate the caller input');
  assert.equal(intent.normalizeForDetection('matrx integrl', 'en'), 'matrix integral');
  assert.deepEqual(intent.normalizeForDetectionDetails('matrx integrl', 'en').corrections, [
    { from: 'matrx', to: 'matrix' }, { from: 'integrl', to: 'integral' },
  ]);
  const dictionaryAndFuzzy = intent.detect('matrx determinnt', { language: 'en' });
  assert.equal(dictionaryAndFuzzy.intent, 'matrix');
  assert.deepEqual(dictionaryAndFuzzy.corrections, [
    { from: 'matrx', to: 'matrix' }, { from: 'determinnt', to: 'determinant' },
  ]);
  assert.equal(intent.normalizeForDetection('not without except 12 + 7 - 3 * 2', 'en'), 'not without except 12 + 7 - 3 * 2');

  // Context resolves only an explicitly identified competing module intent.
  const competing = 'Hitung integral dan peluang suatu kejadian';
  const contextual = intent.detect(competing, { language: 'id', contextIntent: 'calculus' });
  assert.equal(contextual.intent, 'calculus');
  assert.equal(contextual.contextApplied, true);
  assert.equal(contextual.needsClarification, false);
  assert.equal(intent.detect(competing, { language: 'id', contextIntent: 'unknown-topic' }).intent, 'ambiguous');

  // Broad legacy cues are ranked by specificity: parameter words must not
  // override an explicit subject-domain phrase.
  const physics = intent.detect('fisika tekanan gaya=100 N luas=2 m2', { language: 'id' });
  assert.equal(physics.intent, 'physics');
  assert.equal(physics.candidates[0].intent, 'physics');
  assert.ok(physics.confidenceType === 'heuristic-score-not-probability');
  assert.notEqual(physics.intent, 'ambiguous');
  assert.equal(intent.detect('cari luas', { language: 'id' }).intent, 'geometry');

  // The full pipeline stops only on two explicit catalogue intents, while
  // retaining existing safe calculations and exposing fuzzy semantic metadata.
  const idPipeline = createPipeline({ language: 'id' });
  const enPipeline = createPipeline({ language: 'en' });
  assert.throws(() => idPipeline.execute(competing), /lebih dari satu jenis perhitungan/i);
  assert.throws(() => enPipeline.execute('Calculate integral and probability of an event'), /more than one calculation area/i);
  const pressure = idPipeline.execute('fisika tekanan gaya=100 N luas=2 m2');
  near(pressure.final.result, 50);
  assert.equal(pressure.intent.intent, 'physics');

  const kinetic = enPipeline.execute(rawTypo);
  assert.equal(kinetic.final.result, 1000);
  assert.equal(kinetic.nlp.topic, 'kineticEnergy');
  assert.equal(kinetic.nlp.matchType, 'fuzzy');
  assert.deepEqual(kinetic.nlp.corrections, [{ from: 'motoin', to: 'motion' }]);
  assert.ok(kinetic.nlp.confidence <= 0.84);

  const dictionaryTypo = intent.detect('matrix determinnt', { language: 'en' });
  assert.equal(dictionaryTypo.intent, 'matrix');
  assert.deepEqual(dictionaryTypo.corrections, [{ from: 'determinnt', to: 'determinant' }]);
  assert.equal(intent.detect('What is the weather like this weekend?', { language: 'en' }).intent, 'unknown');
};
