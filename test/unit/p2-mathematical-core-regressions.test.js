'use strict';

const assert = require('node:assert/strict');
const { createZCalc } = require('../..');
const StatisticsEngine = require('../../core/engines/statistics');

module.exports = () => {
  const calc = createZCalc({ language: 'id', verification: true });
  try {
    // Public API must expose every distinct real root, not only the first displayed root.
    const quadratic = calc.execute('x^2-5x+6=0');
    assert.equal(quadratic.result.kind, 'roots');
    assert.deepEqual(quadratic.result.value, [3, 2]);
    assert.equal(quadratic.result.formatted, 'x₁ = 3\nx₂ = 2');

    // Exact integer roots found by the rational Sturm engine should not leak
    // binary-search midpoint noise into the public result.
    const cubic = calc.execute('x^3-6x^2+11x-6=0');
    assert.equal(cubic.result.kind, 'roots');
    assert.deepEqual(cubic.result.value, [1, 2, 3]);
    const complex = calc.execute('x^2+1=0');
    assert.equal(complex.result.kind, 'roots');
    assert.deepEqual(complex.result.value, [{ re: 0, im: 1 }, { re: 0, im: -1 }]);
    assert.equal(complex.result.formatted, 'x = ±i');

    // Discount output remains consistent with tax-style breakdowns.
    const discount = calc.execute('diskon 20% dari 50000');
    assert.equal(discount.result.value, 40000);
    assert.match(discount.steps.join(' '), /Potongan = Rp 10,000/);
    assert.match(discount.steps.join(' '), /Harga akhir = Rp 40,000/);

    // Compensated accumulation must retain the exact result for small integers.
    assert.equal(StatisticsEngine.mean([2, 4, 9]), 5);
    const average = calc.execute('rata-rata 2 4 9');
    assert.equal(average.result.value, 5);
    assert.equal(average.result.approximation, 5);

    // Composite age text already carries its own units; do not advertise a
    // second `unit` field that clients may append to the formatted value.
    const age = calc.execute('umur lahir 17 agustus 1945');
    assert.match(age.result.formatted, /^\d+ tahun \d+ bulan \d+ hari$/); // Tanggal relatif terhadap hari perangkat; jangan hardcode hari kalender.
    assert.equal(age.result.unit, null);
  } finally {
    calc.close();
  }
};
