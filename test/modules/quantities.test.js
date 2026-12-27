'use strict';
const { assert, near } = require('../util');
const Q = require('../../modules/lib/quantities');
const locale = require('../../utils/locale');
const Physics = require('../../modules/fisika');
const Electronics = require('../../modules/elektronika');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  // Quantity-first scanning retains values, units, dimensions, and source offsets.
  const scanned = Q.scan('bola ditendang 20 m/s sudut 30 derajat; mobil 60 km/jam selama 2.5 jam; jari 7 cm');
  assert.deepEqual(scanned.map(({ value, unit, dimension }) => [value, unit, dimension]), [
    [20, 'm/s', 'speed'], [30, 'derajat', 'angle'], [60, 'km/jam', 'speed'],
    [2.5, 'jam', 'time'], [7, 'cm', 'length'],
  ]);
  assert.ok(scanned.every((item) => Number.isInteger(item.start) && item.end > item.start));
  const scientific = Q.scan('massa 1e3 kg, waktu 2.5e-2 jam, panjang 3e-3 m');
  assert.deepEqual(scientific.map(({ value, unit }) => [value, unit]), [[1000, 'kg'], [0.025, 'jam'], [0.003, 'm']]);
  near(Q.read('massa=1.25e2 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 125);

  // SI prefixes are case-sensitive: milli and mega must never collapse.
  near(Q.read('tegangan=12 mV', { labels: ['tegangan'], units: { V: 1, mV: 1e-3, MV: 1e6 }, required: true }).value, 0.012);
  near(Q.read('tegangan=12 MV', { labels: ['tegangan'], units: { V: 1, mV: 1e-3, MV: 1e6 }, required: true }).value, 12e6);
  near(Q.read('hambatan=1 mΩ', { labels: ['hambatan'], units: { 'Ω': 1, 'mΩ': 1e-3, 'MΩ': 1e6 }, required: true }).value, 1e-3);
  near(Q.read('hambatan=1 MΩ', { labels: ['hambatan'], units: { 'Ω': 1, 'mΩ': 1e-3, 'MΩ': 1e6 }, required: true }).value, 1e6);
  near(Q.read('kapasitansi=1 μF', { labels: ['kapasitansi'], units: { 'µF': 1e-6 }, required: true }).value, 1e-6);
  near(Q.read('hambatan=1 Ω', { labels: ['hambatan'], units: { 'Ω': 1 }, required: true }).value, 1);

  // Unknown units and malformed numeric suffixes must not be silently ignored.
  assert.throws(() => Q.read('tegangan=12 Vxyz', { labels: ['tegangan'], units: { V: 1 }, required: true }), /Satuan.*tidak dikenali/i);
  assert.throws(() => Q.read('massa=2 parsec', { labels: ['massa'], units: { kg: 1, g: 1e-3 }, required: true }), /Satuan.*tidak dikenali/i);
  assert.throws(() => Q.read('massa=1,2,3 kg', { labels: ['massa'], units: { kg: 1 }, required: true }), /Format nilai/i);
  assert.throws(() => Q.read(`massa=0,${'0'.repeat(400)}1 kg`, { labels: ['massa'], units: { kg: 1 }, required: true }), /terlalu kecil/i);
  assert.throws(() => Q.read(`tegangan=${'9'.repeat(304)} MV`, { labels: ['tegangan'], units: { MV: 1e6 }, required: true }), /di luar rentang/i);

  // Indonesian decimal and grouped-number forms remain supported.
  near(Q.read('massa=1,5 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 1.5);
  near(Q.read('massa=1.234,56 g', { labels: ['massa'], units: { g: 1e-3 }, required: true }).value, 1.23456);
  near(Q.read('massa=1.234 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 1234);
  assert.deepEqual(Q.scan('data 3 7 9 15'), []);

  // Numeric API results retain their internal Number value; only step text is formatted.
  const highPrecisionValue = 1.234567890123456;
  const quantityResult = Q.result({ formula: 'u = v × t', subst: '1 × 1', value: highPrecisionValue });
  assert.equal(quantityResult.result, highPrecisionValue, 'quantity result must not be rounded before verification/API use');
  assert.match(quantityResult.steps[0], /^Hasil = /, 'default step remains a presentation string');

  const previousLocale = locale.get();
  locale.set('en');
  near(Q.read('massa=1.234 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 1.234);
  near(Q.read('massa=1,234 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 1234);
  near(Q.read('massa=1.25e2 kg', { labels: ['massa'], units: { kg: 1 }, required: true }).value, 125);
  locale.set(previousLocale);
  near(Q.read('massa=1.234.567 g', { labels: ['massa'], units: { g: 1e-3 }, required: true }).value, 1234.567);

  // Physics fields now enforce dimensions rather than sharing one mixed map.
  assert.throws(() => Physics.solve('fisika gaya massa=5 m percepatan=2 m/s²'), /Satuan.*tidak dikenali/i);
  assert.throws(() => Physics.solve('fisika usaha gaya=10 kg jarak=2 m'), /Satuan.*tidak dikenali/i);
  assert.throws(() => Physics.solve('fisika gaya massa=5 kg percepatan=2 kg'), /Satuan.*tidak dikenali/i);
  assert.equal(Physics.solve('fisika gaya massa=5 kg percepatan=2 m/s²').result, 10);
  assert.equal(Physics.solve('fisika usaha gaya=10 N perpindahan=5 m sudut=90°').result, 0);
  near(Physics.solve('fisika frekuensi periode=1 ms').result, 1000);
  assert.throws(() => Physics.solve('fisika frekuensi periode=1 MHz'), /Satuan.*tidak dikenali/i);
  near(Q.read('frekuensi=1 MHz', { labels: ['frekuensi'], units: { Hz: 1, kHz: 1e3, MHz: 1e6, mHz: 1e-3 }, required: true }).value, 1e6);

  // Electronics unit prefixes and dimensions.
  const megaOhm = Electronics.solve('elektronika hukum ohm tegangan=12 V hambatan=1 MΩ');
  near(megaOhm.result, 12e-6);
  const milliOhm = Electronics.solve('elektronika hukum ohm tegangan=12 V hambatan=1 mΩ');
  near(milliOhm.result, 12000);
  assert.throws(() => Electronics.solve('elektronika hukum ohm tegangan=12 Vxyz hambatan=2 ohm'), /Satuan.*tidak dikenali/i);
  near(Electronics.solve('elektronika resistor seri 1 MΩ 2 MΩ').result, 3e6);
  near(Electronics.solve('elektronika resistor seri 1 mΩ 2 mΩ').result, 3e-3);
  near(Electronics.solve('elektronika resistor paralel 1 mΩ 1 MΩ').result, 0.000999999999);
  assert.throws(() => Electronics.solve('elektronika resistor seri -1 ohm 2 ohm'), /lebih besar|positif/i);
  assert.throws(() => Electronics.solve('elektronika resistor seri 1 parsec 2 ohm'), /satuan yang dikenal/i);

  // If all Ohm-law values are given, the verifier checks the residual itself.
  const p = createPipeline();
  const consistent = p.execute('elektronika hukum ohm tegangan=12 V arus=3 A hambatan=4 ohm').final;
  assert.equal(consistent.result, 0);
  assert.equal(consistent.verification.status, 'VERIFIED');
  assert.ok(!consistent.notes.some(note => /tidak memenuhi hukum Ohm/i.test(note)));
  const inconsistent = p.execute('elektronika hukum ohm tegangan=12 V arus=2 A hambatan=4 ohm').final;
  assert.equal(inconsistent.result, 4);
  assert.equal(inconsistent.verification.status, 'VERIFIED');
  assert.ok(inconsistent.notes.some(note => /tidak memenuhi hukum Ohm/i.test(note)));
  const tinyMismatch = Electronics.solve('elektronika hukum ohm tegangan=0.000000000001 V arus=0 A hambatan=1 ohm');
  assert.equal(tinyMismatch.result, 1e-12, 'toleransi residual harus relatif, bukan toleransi absolut');
};
