'use strict';
const assert = require('node:assert');
const { createPipeline } = require('../../core/pipeline');
const expr = require('../../core/expression-evaluator');
const parser = require('../../core/expr-parser');
const precisionOps = require('../../core/precision/ops');

module.exports = function accuracy() {
  const run = (q) => createPipeline({ language: 'id' }).execute(q).final;
  const near = (q, expected, rel = 1e-9) => {
    const got = Number(expr.format(run(q).result));
    assert.ok(Math.abs(got - expected) <= Math.abs(expected) * rel, `${q}: ${got} != ${expected}`);
  };

  near('2^-100', Math.pow(2, -100));
  near('1/3^70', 1 / Math.pow(3, 70));
  near('(1/10^31)*10^31', 1);
  near('1e16 + 0,5 - 1e16', 0.5);
  near('(1,5)*2', 3);
  near('1e3 + 0,5', 1000.5);
  near('volume bola r=1e-5', (4 / 3) * Math.PI * 1e-15);
  near('luas lingkaran r=1e-7', Math.PI * 1e-14);
  near('stdev 1000000001 1000000002 1000000003', Math.sqrt(2 / 3));
  near('mean 1e16 1 -1e16', 1 / 3);
  near('sin(180) + 1', 1);
  assert.ok(expr.evaluate(parser.parse('sin(1e-13)'), { angle: 'rad' }) > 0,
    'sudut radian kecil tidak boleh dinormalisasi menjadi nol');
  assert.strictEqual(expr.evaluate(parser.parse('sin(pi)'), { angle: 'rad' }), 0,
    'sudut kuadran eksak tetap dinormalisasi ke nol');
  assert.strictEqual(expr.evaluate(parser.parse('sin(180)'), { angle: 'deg' }), 0,
    'mode derajat tetap menormalkan sudut kuadran eksak');
  assert.strictEqual(precisionOps.snap(2, 10000000000000002, 10000000000000000), 2,
    'selisih kecil yang masih terwakili harus dipertahankan');
  assert.strictEqual(expr.format(run('900719925474099,3 / 2').result), '450359962737049.65');
  for (const q of ['stdev 1000000001 1000000002 1000000003', 'mean 1e16 1 -1e16']) {
    assert.notStrictEqual(run(q).verification?.status, 'FAILED', q);
  }
  assert.strictEqual(run('x^2 - 100000000x + 1 = 0').verification.status, 'VERIFIED');
};
