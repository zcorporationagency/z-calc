'use strict';
const assert = require('node:assert/strict');
const { createClarification, resolveClarification } = require('../../core/clarification');
const { createPipeline } = require('../../core/pipeline');
const { classifyLanguageReason } = require('../../dashboard/metrics');

function pipelineNumber(input) { return createPipeline().execute(input).final.result; }

module.exports = () => {
  const numberError = { message: 'Format angka "1.000" ambigu', clarification: { kind: 'number_format', token: '1.000' } };
  assert.equal(classifyLanguageReason(numberError), 'ambiguous_input');
  const numberPrompt = createClarification(numberError, 'id');
  assert.match(numberPrompt.question, /ribuan atau desimal/);
  const thousands = resolveClarification({ ...numberPrompt, original: '1.000 + 2' }, 'ribuan', 'id');
  assert.equal(thousands.input, '1000 + 2');
  assert.equal(pipelineNumber(thousands.input), 1002);
  assert.equal(resolveClarification({ ...numberPrompt, original: '1.000 + 2' }, 'desimal', 'id').input, '1,000 + 2');
  assert.equal(resolveClarification({ ...numberPrompt, original: '1.000 + 2' }, 'lainnya', 'id').status, 'retry');
  assert.equal(resolveClarification({ ...numberPrompt, original: '1.000 + 2' }, 'batal', 'id').status, 'cancelled');

  const missing = createClarification({ clarification: { kind: 'missing_data', missing: ['mass'], clarifications: { mass: 'Berapa massa benda?' } } }, 'id');
  assert.equal(missing.kind, 'missing_data');
  assert.equal(resolveClarification({ ...missing, original: 'energi kinetik kecepatan 3 m/s' }, '2 kg', 'id').input, 'energi kinetik kecepatan 3 m/s massa 2 kg');
  const englishMissing = createClarification({ clarification: { kind: 'missing_data', missing: ['mass'], clarifications: { mass: 'Berapa massa benda?' } } }, 'en');
  assert.match(englishMissing.question, /^What is the object/);
  assert.equal(englishMissing.label, 'mass');

  const conflicting = createClarification({ clarification: { kind: 'conflicting_values', slot: 'speed' } }, 'id');
  assert.equal(conflicting.mode, 'replace');
  assert.equal(resolveClarification({ ...conflicting, original: 'input lama' }, 'energi kinetik massa 2 kg kecepatan 3 m/s', 'id').input, 'energi kinetik massa 2 kg kecepatan 3 m/s');

  const pipeline = createPipeline();
  assert.throws(() => pipeline.execute('energi kinetik kecepatan 3 m/s'), (error) => {
    assert.equal(error.clarification.kind, 'missing_data');
    assert.deepEqual(error.clarification.missing, ['mass']);
    assert.ok(error.clarification.clarifications.mass);
    return true;
  });
  assert.throws(() => pipeline.execute('1.000 + 2'), (error) => {
    assert.equal(error.clarification.kind, 'number_format');
    assert.equal(error.clarification.token, '1.000');
    return true;
  });
  const completed = pipeline.execute('energi kinetik kecepatan 3 m/s massa 2 kg');
  assert.equal(completed.final.result, 9);
  assert.equal(completed.final.verification.status, 'VERIFIED');
};
