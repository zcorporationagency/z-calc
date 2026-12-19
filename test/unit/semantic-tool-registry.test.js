'use strict';
const { assert } = require('../util');
const registry = require('../../reasoning/semantic_tool_registry');

module.exports = () => {
  assert.equal(registry.assertComplete(), true);
  const tools = registry.list();
  assert.equal(tools.length, 4);
  assert.deepEqual(tools.map((tool) => tool.tool).sort(), [
    'electronics.kcl', 'electronics.kvl', 'physics.kineticEnergy', 'physics.projectileMotion',
  ]);
  const kinetic = tools.find((tool) => tool.topic === 'kineticEnergy');
  assert.equal(kinetic.domain, 'physics');
  assert.deepEqual(kinetic.requiredSlots, ['mass', 'speed']);
  assert.equal(kinetic.slotDimensions.speed, 'speed');

  const single = registry.resolve('tolong hitung energi kinetik');
  assert.equal(single.status, 'resolved');
  assert.equal(single.tool, 'physics.kineticEnergy');
  assert.equal(single.candidates[0].matchedPhrase, 'energi kinetik');

  const ambiguous = registry.resolve('gerak proyektil dan energi kinetik');
  assert.equal(ambiguous.status, 'ambiguous');
  assert.equal(ambiguous.candidates.length, 2);

  assert.equal(registry.resolve('2 + 2').status, 'unresolved');
  assert.throws(() => registry.execute(registry.resolve('2 + 2'), '2 + 2'), /hanya boleh dijalankan/i);
  assert.throws(() => registry.register('projectileMotion', () => null), /sudah terdaftar/i);
};
