'use strict';
const { assert, near } = require('../util');
const verifier = require('../../core/engines/independent_verifier');
const { createPipeline } = require('../../core/pipeline');
const path = require('path');
const os = require('os');

module.exports = () => {
  process.env.ZCALC_DATA_DIR = path.join(os.tmpdir(), `zcalc-domain-verification-${process.pid}`);
  const pipeline = createPipeline({ sourcesEnabled: false });

  const stat = pipeline.execute('mean 2 4 6 8').final;
  assert.equal(stat.verification.status, 'VERIFIED');
  assert.equal(stat.verification.method, 'independent-statistics-welford-kahan');
  const statAll = pipeline.execute('statistik 1 2 2 3').final;
  assert.equal(statAll.verification.status, 'VERIFIED');
  const sample = pipeline.execute('varians sampel 2 4 6 8').final;
  assert.equal(sample.verification.status, 'VERIFIED');
  near(sample.result, 20 / 3, 1e-12);
  const corr = pipeline.execute('korelasi 1,2,3 vs 2,4,6').final;
  assert.equal(corr.verification.status, 'VERIFIED');
  const reg = pipeline.execute('regresi 1,2,3 vs 2,4,6').final;
  assert.equal(reg.verification.status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'statistics-summary', answer: 99, context: { values: [1, 2, 3], checks: [{ key: 'mean', actual: 99 }] } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'statistics-bivariate', context: { x: [1, 2, 3], y: [2, 4, 6], actuals: { correlation: 0.2 }, keys: ['correlation'] } }).status, 'FAILED');

  // Leap-day birthdays follow the solver's documented month-end clamping rule.
  const leapDayAge = { kind: 'calendar', context: { operation: 'age-years', birth: '2000-02-29T00:00:00Z', today: '2025-02-28T00:00:00Z' } };
  assert.equal(verifier.verify({ ...leapDayAge, answer: 25 }).status, 'VERIFIED');
  assert.equal(verifier.verify({ ...leapDayAge, answer: 24 }).status, 'FAILED');

  const probabilityCases = [
    'peluang 3 10', 'bersyarat 0.2 0.4', 'independen 0.2 0.5',
    'binomial 10 3 0.5', 'binomial-cdf 10 3 0.5', 'normal 1.96',
    'normal-pdf 0', 'harapan 0,1 vs 0.5,0.5',
    'varians probabilitas 0,1 vs 0.5,0.5'
  ];
  for (const question of probabilityCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
  }
  assert.equal(verifier.verify({ kind: 'probability', answer: 0.9, context: { operation: 'simple', favorable: 3, total: 10 } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'probability', answer: 0.171875, context: { operation: 'binomial-cdf', n: 10, k: 3, p: 0.5 } }).status, 'VERIFIED');

  const geometryCases = [
    ['luas persegi sisi 4', 16],
    ['keliling lingkaran r=7', 14 * Math.PI],
    ['luas dan keliling persegi panjang p=10 l=5', 50],
    ['volume kubus sisi 5', 125],
    ['luas permukaan balok p=10 l=5 t=3', 190],
    ['volume kerucut r=3 t=4', 12 * Math.PI],
    ['volume bola r=3', 36 * Math.PI],
  ];
  for (const [question, expected] of geometryCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
    near(final.result, expected, 1e-8);
  }
  assert.equal(verifier.verify({ kind: 'geometry', context: { family: '2d', shape: 'persegi', parameters: { s: 4 }, checks: [{ goal: 'luas', actual: 17 }] } }).status, 'FAILED');

  const storyCases = [
    'Perbandingan uang Ani dan Budi adalah 3:5. Jika jumlah uang mereka 80000 rupiah, berapa uang Ani?',
    'Lampu merah menyala setiap 6 detik dan lampu biru setiap 8 detik. Kapan keduanya menyala bersamaan lagi?',
    'Ani punya 24 permen dan 36 cokelat. Semuanya dibagi sama banyak ke beberapa kantong. Paling banyak berapa kantong?',
    'Sebuah segitiga siku-siku dengan sisi tegak 3 cm dan sisi alas 4 cm. Berapa panjang sisi miringnya?',
    'Berapa lama waktu menempuh 150 km dengan kecepatan 60 km/jam?',
    'Skala 1:1000000, jarak sebenarnya 150 km. Berapa jarak pada peta dalam cm?',
    'Debit air 2 liter/menit mengisi wadah 10 liter sampai penuh. Berapa menit?',
  ];
  for (const question of storyCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
  }
  assert.equal(verifier.verify({ kind: 'word-problem', answer: 8, context: { operation: 'ratio-share', givens: { a: 3, b: 5, total: 80, pick: 'a' } } }).status, 'FAILED');
  const discreteCases = [
    ['fpb 48 60', 12], ['kpk 12 18', 36], ['kombinasi 60 30', 118264581564861424n],
    ['permutasi 30 15', 202843204931727360000n], ['sisa -35 dibagi 10', 5],
    ['prima 97', 1], ['prima 221', 0], ['faktor prima 360', 360], ['faktor dari 360', 24],
  ];
  for (const [question, expected] of discreteCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
    assert.equal(final.result, expected);
  }
  assert.equal(verifier.verify({ kind: 'integer-discrete', answer: 13, context: { operation: 'gcd', a: '48', b: '60' } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'integer-remainder', answer: 4, context: { a: '-35', b: '10' } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'integer-prime', answer: 1, context: { n: '221' } }).status, 'FAILED');
  assert.equal(verifier.verify({ kind: 'integer-factorization', answer: 360, context: { n: '360', factors: [['2', 3], ['3', 1], ['5', 1]] } }).status, 'FAILED');

  const conversionCases = [
    '1692 ton ke kg', '831 liter ke mililiter', '100 F ke C', '32 F ke C',
    '1 km ke m', '1 jam ke detik', '180 derajat ke rad', '1 hektar ke m2',
    '1 m3 ke liter', '60 km/jam ke m/s', '1 MB ke byte',
  ];
  for (const question of conversionCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
  }
  assert.equal(verifier.verify({ kind: 'unit-conversion', answer: 999, context: { category: 'massa', from: 'ton', to: 'kg', value: 1 } }).status, 'FAILED');

  const calendarCases = [
    'hari 2018-04-15', 'hari apa 1/8/1981',
    'selisih 1 januari 2020 dan 1 januari 2021',
    '2024-01-31 + 1 bulan', '15 hari setelah 2024-02-20',
  ];
  for (const question of calendarCases) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
  }
  assert.equal(verifier.verify({ kind: 'calendar', answer: 1, context: { operation: 'weekday', date: '2018-04-15' } }).status, 'FAILED');

  for (const [question, expected] of [['44 mod 12', 8], ['5 + 7 mod 4', 8]]) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification?.reason}`);
    assert.equal(final.result, expected);
  }

  const finance = pipeline.execute('cicilan 100.000.000 bunga 12% 5 tahun').final;
  assert.equal(finance.verification.status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'finance-annuity', answer: 1, context: { principal: 100000000, annualRate: 12, payments: 60 } }).status, 'FAILED');

  for (const [question, expected] of [['arcsin 0.5', 30], ['arccos 0.5', 60], ['arctan 1', 45], ['Berapa nilai eksak sin 45 derajat?', Math.SQRT1_2]]) {
    const final = pipeline.execute(question).final;
    assert.equal(final.verification.status, 'VERIFIED', `${question}: ${final.verification.reason}`);
    near(final.result, expected, 2e-11);
  }
  const radian = pipeline.execute('sin(1 rad)').final;
  assert.equal(radian.verification.status, 'VERIFIED');
  near(radian.result, Math.sin(1), 2e-11);

  assert.equal(pipeline.execute('Sebuah segitiga memiliki alas 12 cm dan tinggi 8 cm. Berapa luasnya?').final.verification.status, 'VERIFIED');
  assert.equal(pipeline.execute('Sebuah kubus memiliki panjang rusuk 5 cm. Berapa volumenya?').final.verification.status, 'VERIFIED');

  const matrix = pipeline.execute('[[1,2],[3,4]] + [[5,6],[7,8]]').final;
  assert.equal(matrix.verification.status, 'VERIFIED');
  assert.deepEqual(matrix.result, [[6,8],[10,12]]);
  assert.equal(verifier.verify({ kind: 'matrix-operation', answer: [[6,8],[10,13]], context: { operator: '+', left: [[1,2],[3,4]], right: [[5,6],[7,8]] } }).status, 'FAILED');

  const factor = pipeline.execute('faktorkan x^2-5x+6').final;
  assert.equal(factor.verification.status, 'VERIFIED');
  assert.equal(verifier.verify({ kind: 'symbolic-polynomial-equivalence', answer: '(x - 2)(x - 4)', context: { original: 'x^2-5x+6' } }).status, 'FAILED');

  const definition = pipeline.execute('f(x) = x^2 + 1').final;
  assert.equal(definition.verification.status, 'NOT_APPLICABLE');
  const table = pipeline.execute('tabel f 1 5').final;
  assert.equal(table.verification.status, 'VERIFIED');
  assert.equal(table.verification.checkedRows, 5);
  const trigTable = pipeline.execute('tabel sin(x) 0 90 30').final;
  assert.equal(trigTable.verification.status, 'VERIFIED');

};
