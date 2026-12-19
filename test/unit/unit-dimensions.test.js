'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();
  const hypot = p.execute('hypot(3kg,4kg)').final;
  assert.equal(hypot.result, 5);
  assert.equal(hypot.unit, 'kg');
  const squareRoot = p.execute('sqrt(4m^2)').final;
  assert.equal(squareRoot.result, 2);
  assert.equal(squareRoot.unit, 'm');
  const squared = p.execute('pow(3kg,2)').final;
  assert.equal(squared.result, 9);
  assert.equal(squared.unit, 'kg²');
  assert.throws(() => p.execute('ln(3kg)'), /harus tanpa satuan/i);
  assert.throws(() => p.execute('hypot(3kg,4m)'), /dimensi satuan yang sama/i);
  assert.throws(() => p.execute('round(3kg,2m)'), /harus tanpa satuan/i);
  assert.throws(() => p.execute('3kg + 4m'), /Satuan tidak sama/i);
};
