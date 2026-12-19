'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const experience = require('../../reasoning/calculation_experience');
const batch = require('../../core/batch');

module.exports = () => {
  const pipeline = createPipeline({});
  const projectile = pipeline.execute('Sebuah benda diluncurkan dengan kecepatan awal 20 m/s pada sudut 30 derajat. Hitung jangkauan, waktu terbang, dan tinggi maksimum.');
  near(projectile.final.result, 35.3240058036, 1e-9);
  assert.equal(projectile.nlp.topic, 'projectileMotion', 'narasi peluncuran harus dikenali sebagai gerak proyektil');
  assert.equal(projectile.experience.version, 1);
  assert.equal(projectile.experience.status, 'VERIFIED', 'status perhitungan tetap terpisah');
  assert.equal(projectile.experience.interpretation.status, 'CONFIRMED');
  assert.match(projectile.experience.interpretation.reason, /slot wajib terisi/i);
  assert.equal(projectile.final.verification.status, 'VERIFIED');
  assert.deepEqual(projectile.experience.sections.map((item) => item.id), experience.PHASES.map(([id]) => id));
  assert.equal(projectile.experience.sections[0].status, 'complete');
  assert.equal(projectile.experience.sections[1].status, 'complete');
  assert.equal(projectile.experience.sections[2].status, 'complete');
  assert.equal(projectile.experience.sections[3].status, 'reported');
  assert.equal(projectile.experience.sections[5].status, 'verified');
  assert.match(experience.render(projectile.experience), /Interpretation Match \[CONFIRMED\]/);
  assert.match(experience.render(projectile.experience), /08\. Explanation/);

  const english = pipeline.execute('A ball is launched with initial speed 20 m/s at an angle of 30 degrees. Calculate projectile motion.');
  near(english.final.result, projectile.final.result, 1e-10);
  assert.equal(english.nlp.topic, 'projectileMotion');

  const energy = pipeline.execute('Hitung energi kinetik benda bermassa 500 g yang bergerak dengan kecepatan 72 km/h.');
  assert.equal(energy.final.result, 100);
  assert.ok(energy.experience.sections[3].items.some((item) => /Calculation representation/.test(item)));
  assert.ok(energy.experience.sections[6].items.some((item) => /100/.test(item)));

  const arithmetic = pipeline.execute('2+3');
  assert.equal(arithmetic.experience.sections[3].status, 'not_applicable', 'aritmetika tanpa satuan tidak boleh diklaim menjalani normalisasi unit');
  assert.equal(arithmetic.experience.status, 'VERIFIED');
  assert.equal(arithmetic.experience.interpretation.status, 'UNCHECKED');
  assert.ok(batch.explainLines(projectile).some((line) => /Problem Recognition/.test(line)));
  assert.equal(batch.explainLines(projectile).length >= 8, true);

  const unverified = experience.build({ input: 'test', final: { result: 1, steps: ['one step'] } });
  assert.equal(unverified.status, 'UNVERIFIED');
  assert.equal(unverified.interpretation.status, 'UNCHECKED');
  assert.equal(unverified.sections[5].status, 'unavailable');
  const formulaCandidate = experience.build({ input: 'candidate only', suggestedFormula: { formula: 'E = mc²' }, final: { result: 1 } });
  assert.equal(formulaCandidate.sections[2].status, 'candidate', 'a suggested but not executed formula must not be reported as complete');
};
