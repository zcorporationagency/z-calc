'use strict';
const { assert } = require('../util');
const Router = require('../../core/router');
const Evaluator = require('../../core/evaluator');
module.exports = () => {
  const context = Evaluator.createContext({ registry: Router.loadModules() });
  const single = Evaluator.execute('plot x^2', context).final;
  assert.ok(String(single.result).includes('*'));
  const multiple = Evaluator.execute('plot x^2 and sin(x) domain -5..5 range -1..1', context).final;
  assert.ok(String(multiple.result).includes('*'));
  assert.ok(String(multiple.result).includes('o'));
  assert.equal(multiple.resultLines.length, 17);
  assert.ok(multiple.notes.some(line => line.includes('-5')));
};
