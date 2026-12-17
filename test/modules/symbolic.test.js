'use strict';
const { assert } = require('../util');
const Router = require('../../core/router');
const Evaluator = require('../../core/evaluator');
module.exports = () => {
  const context = Evaluator.createContext({ registry: Router.loadModules() });
  assert.equal(Evaluator.execute('sederhanakan x+0', context).final.result, 'x');
  assert.equal(Evaluator.execute('sederhanakan 2x+3x', context).final.result, '5x');
  assert.equal(Evaluator.execute('sederhanakan x^2+x^2', context).final.result, '2x^2');
  assert.equal(Evaluator.execute('sederhanakan 24/36', context).final.result, '2 / 3');
  assert.equal(Evaluator.execute('sederhanakan 1/3+1/6', context).final.result, '1 / 2');
  assert.equal(Evaluator.execute('sederhanakan 2*3+x', context).final.result, 'x + 6');
  assert.equal(Evaluator.execute('faktorkan x^2-2', context).final.result, '(x - sqrt(2))(x + sqrt(2))');
  assert.equal(Evaluator.execute('substitusi x=2 pada x^2+3*x', context).final.result, 10);
  assert.equal(Evaluator.execute('kembangkan (x+1)*(x+2)', context).final.result, 'x^2 + 3x + 2');
};
