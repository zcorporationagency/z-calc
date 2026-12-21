'use strict';
const { assert } = require('../util');
const P = require('../../core/prepare');
const U = require('../../core/units');
const { createPipeline } = require('../../core/pipeline');
module.exports = () => {
  assert.equal(P.toCommand('1e3 km berapa meter'), '1e3 km ke meter');
  assert.equal(P.prepare('Tolong bantu: Hitung 209 dibagi 11. Jelaskan langkahnya.'), '209 dibagi 11');
  assert.equal(P.prepare('Hitung determinan matriks dengan baris pertama 4, negatif 5 dan baris kedua 0, 4.'), 'det([[4,-5],[0,4]])');
  assert.equal(P.prepare('s=20cm*s=20cm*s=20cm'), 'volume kubus s=20cm');
  assert.equal(P.prepare('171!'), '171!');
  assert.equal(P.symbolize('1.000.000 * 2'), '1000000 * 2');
  assert.equal(P.symbolize('3,5 * 2'), '3.5 * 2');
  assert.equal(P.symbolize('6²'), '6^2');
  assert.equal(P.parseIndonesianNumber(['dua', 'ratus', 'lima', 'puluh']), 250);
  assert.equal(P.parseIndonesianNumber(['dua', 'belas']), 12);
  assert.equal(U.format({ cm: 3 }), 'cm³');
  assert.equal(U.format({ km: 1, jam: -1 }), 'km/jam');
  const p = createPipeline({});
  assert.equal(p.execute('sin(30)').final.result, 0.5);        // derajat (default)
  assert.equal(p.execute('sin(pi/6)').final.result, 0.5);      // pi → radian otomatis
  p.setAngleMode('rad');
  assert.ok(Math.abs(p.execute('sin(30)').final.result - (-0.9880316240928618)) < 1e-9);
  p.setAngleMode('deg');
  assert.equal(p.execute('20cm*20cm*20cm').final.result, 8000);
  assert.equal(p.execute('10m * 5m').final.unit, 'm²');
  assert.throws(() => p.execute('5cm + 3m*2m'), /Satuan tidak sama/);
};
