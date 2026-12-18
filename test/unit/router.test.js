'use strict';
const { assert } = require('../util');
const R = require('../../core/router');
module.exports = () => {
  const mods = R.loadModules();
  assert.ok(mods.length >= 10);
  assert.equal(R.splitSegments('2 lalu kali 3').length, 2);
  assert.equal(R.relative('dibagi 2', 1), 'ans / 2');

  // A single generic word must not choose a solver confidently.
  assert.throws(() => R.route('bola', mods), /bukti intent belum cukup/i);
  assert.throws(() => R.route('jangkauan', mods), /bukti intent belum cukup/i);

  // Independent terms and explicit data support a route; proof is returned
  // for diagnostics instead of being hidden inside a raw score.
  const sphere = R.route('volume bola r=7', mods);
  assert.equal(sphere.module.name, 'geometri_3d');
  assert.ok(sphere.margin === null || Number.isFinite(sphere.margin));
  assert.ok(sphere.evidence.independentSignals >= 2);

  const stats = R.route('jangkauan data 3 7 9 15', mods);
  assert.equal(stats.module.name, 'statistik');
  assert.ok(stats.evidence.evidenceTypes.includes('numeric-list'));
};
