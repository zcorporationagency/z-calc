'use strict';

const { assert } = require('../util');
const { audit, FATAL_STATUSES, exitCodeForCounts } = require('../../tools/audit');

module.exports = () => {
  const requiredFatal = [
    'FAILED',
    'INCOMPLETE',
    'APPROXIMATE',
    'TANPA-VERIFIKASI',
    'UNEXPECTED-ERROR',
    'EXPECTED-ERROR-MISSED',
  ];
  for (const status of requiredFatal) {
    assert.ok(FATAL_STATUSES.includes(status), `${status} must be part of the fatal list`);
    assert.equal(exitCodeForCounts({ [status]: 1 }), 1, `${status} must return a failing exit code`);
  }
  assert.equal(exitCodeForCounts({ VERIFIED: 10, PARTIAL: 3 }), 0,
    'PARTIAL remains visible and is not globally fatal');
  assert.equal(exitCodeForCounts({ 'EXPECTED-ERROR': 2, 'EXPECTED-CLARIFICATION': 1 }), 0);
  assert.equal(exitCodeForCounts({}), 0);
  const ranged = audit({ from: 0, to: 1 });
  assert.equal(ranged.n, 1, 'audit range must execute exactly one input');
  assert.equal(ranged.total, 16269);
};
