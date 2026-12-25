'use strict';

const { assert } = require('../util');
const fs = require('node:fs');
const path = require('node:path');
const data = require('../../language/data');
const intent = require('../../reasoning/intent');
const { createZCalc } = require('../../lib');
const { understand } = require('../../core/bahasa');

const devPath = path.join(__dirname, '../../bench/nlp/dev/nlp_intent_dev.json');
const testPath = path.join(__dirname, '../../bench/nlp/test/nlp_intent_test.json');
const dev = JSON.parse(fs.readFileSync(devPath, 'utf8'));
const holdout = JSON.parse(fs.readFileSync(testPath, 'utf8'));

module.exports = () => {
  // The normalizer is deliberately bounded and rejects chains/collisions.
  for (const language of ['id', 'en']) {
    const variants = data.getTypingVariants(language);
    assert.ok(Object.keys(variants).length >= 200 && Object.keys(variants).length <= 300);
    for (const [source, target] of Object.entries(variants)) {
      assert.notEqual(source, target);
      assert.equal(Object.hasOwn(variants, target), false, `${language}: chained correction ${source} -> ${target}`);
    }
  }
  assert.equal(data.normalizeTypingVariants('dikaliin jg dgn 5', 'id'), 'kalikan juga dengan 5');
  assert.equal(data.normalizeTypingVariants('deteminant calclation', 'en'), 'determinant calculation');

  // Every catalogue phrase is wired into the actual intent matcher, not just stored in JSON.
  const moduleDefinitions = data.getModuleIntents();
  assert.equal(Object.keys(moduleDefinitions).length, 21);
  for (const [key, definition] of Object.entries(moduleDefinitions)) {
    for (const language of ['id', 'en']) {
      assert.ok(definition.phrases[language].length >= 20 && definition.phrases[language].length <= 30);
      for (const phrase of definition.phrases[language]) {
        const detected = intent.detect(`Mohon proses ${phrase} untuk latihan ini.`, { language });
        const specializedTopics = { physics: ['physics', 'kineticEnergy', 'projectileMotion'], electronics: ['electronics', 'kcl', 'kvl'] };
        const acceptedTopics = specializedTopics[key] || [key];
        assert.ok(acceptedTopics.includes(detected.topic), `${language}/${key}: ${phrase} routed to ${detected.topic || 'null'}, expected ${acceptedTopics.join(' or ')}`);
      }
    }
  }

  // The development set and held-out test set are separate complete prompt collections.
  const devInputs = new Set([
    ...dev.cases.map((item) => item.input),
    ...dev.ambiguous.map((item) => item.input),
    ...dev.unknown.map((item) => item.input),
    ...(dev.typos || []).map((item) => item.input),
  ]);
  const holdoutInputs = [
    ...holdout.cases.map((item) => item.input),
    ...holdout.ambiguous.map((item) => item.input),
    ...holdout.unknown.map((item) => item.input),
    ...(holdout.typos || []).map((item) => item.input),
  ];
  for (const input of holdoutInputs) assert.equal(devInputs.has(input), false, `holdout prompt leaked into dev set: ${input}`);
  assert.equal(holdout.cases.length, 84);

  // Spoken price terms are normalized by data and solved by the local calculator.
  assert.equal(understand('goceng + ceban + gopek'), '5000 + 10000 + 500');
  assert.equal(understand('setengah juta + 500rb'), '500000 + 500000');
  assert.equal(understand('1,5jt + 500rb'), '1500000 + 500000');
  assert.equal(understand('dua goceng + satu ceban'), '10000 + 10000');

  const calc = createZCalc({ language: 'id' });
  for (const [input, expected] of [
    ['goceng + ceban', 15000],
    ['gopek + goceng', 5500],
    ['setengah juta + 500rb', 1000000],
    ['1,5jt + 500rb', 2000000],
    ['dua goceng + satu ceban', 20000],
  ]) {
    const result = calc.execute(input, { explain: false });
    assert.equal(result.success, true, `${input}: ${result.error || 'local solve failed'}`);
    assert.equal(result.result.value, expected, `${input}: incorrect spoken-number result`);
    assert.equal(result.verification?.status, 'VERIFIED', `${input}: should be independently verified`);
  }
};
