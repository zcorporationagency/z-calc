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

  const analysis = Evaluator.execute('analisis fungsi x^2 - 4 domain -5..5', context).final;
  assert.equal(analysis.result.roots.length, 2);
  assert.equal(analysis.result.extrema.length, 1);
  assert.ok(analysis.notes.some(line => line.includes('hitungan Sturm')), 'polynomial roots use complete Sturm isolation');

  const roots = Evaluator.execute('akar fungsi x^2 - 9 domain -5..5', context).final;
  assert.equal(roots.result.roots.length, 2);
  const crossings = Evaluator.execute('titik potong grafik x dan -x domain -2..2', context).final;
  assert.equal(crossings.result.length, 1);
  assert.ok(Math.abs(crossings.result[0].x) < 1e-8);
  assert.throws(() => Evaluator.execute('titik potong grafik x^2 domain -2..2', context), /tepat dua fungsi/i);
};
