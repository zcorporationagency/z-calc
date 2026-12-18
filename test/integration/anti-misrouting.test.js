'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');

function expectAnswerOrClarification(input, expected, clarificationPattern, label) {
  let outcome;
  try { outcome = { run: createPipeline({}).execute(input) }; }
  catch (error) { outcome = { error }; }

  if (outcome.error) {
    assert.ok(outcome.error.isZ, `${label}: expected a friendly ZError, got ${outcome.error.name}: ${outcome.error.message}`);
    assert.match(outcome.error.message, clarificationPattern, `${label}: error must explain the domain-specific clarification needed`);
    return;
  }

  const final = outcome.run && outcome.run.final;
  assert.ok(final, `${label}: expected a result or a friendly clarification`);
  near(final.result, expected.result, 1e-6, `${label}: wrong result`);
  assert.equal(final.unit, expected.unit, `${label}: wrong result unit`);
  if (expected.label) assert.equal(final.label, expected.label, `${label}: wrong result type`);
}

module.exports = () => {
  // Regression A: narrative projectile wording must not be read as a sphere.
  expectAnswerOrClarification(
    'bola ditendang 20 m/s sudut 30 derajat berapa jangkauannya',
    { result: 35.3240058036, unit: 'm' },
    /(?:gerak\s+proyektil|projectile).*(?:lengkapi|jelaskan|tegaskan|butuh|belum diberikan|klarifikasi)/i,
    'projectile narrative A',
  );

  // Regression B: speed and angle are quantities, not a two-item statistics list.
  expectAnswerOrClarification(
    'kecepatan 20 m/s sudut 30 derajat proyektil jangkauan',
    { result: 35.3240058036, unit: 'm' },
    /(?:gerak\s+proyektil|projectile).*(?:lengkapi|jelaskan|tegaskan|butuh|belum diberikan|klarifikasi)/i,
    'projectile quantity-first B',
  );

  // Regression C: a vehicle narrative must be solved by slots or rejected clearly,
  // never parsed as an algebraic variable named "mobil".
  expectAnswerOrClarification(
    'mobil 60 km/jam selama 2.5 jam jaraknya brp',
    { result: 150, unit: 'km' },
    /(?:belum paham|belum dipahami|kalimat.*(?:paham|dipahami)|mohon.*(?:jelaskan|lengkapi))/i,
    'linear-motion story C',
  );

  // Positive controls: preserve established geometry and statistics behavior.
  const sphere = createPipeline({}).execute('bola jari-jari 7 volume');
  near(sphere.final.result, 1436.75504025, 1e-9);
  assert.equal(sphere.final.label, 'V');
  assert.equal(sphere.final.verification.status, 'VERIFIED');

  const range = createPipeline({}).execute('jangkauan data 3 7 9 15');
  assert.equal(range.final.result, 12);
  assert.equal(range.final.label, 'Jangkauan');
  assert.equal(range.final.verification.status, 'VERIFIED');
};
