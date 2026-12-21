'use strict';

const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();

  // 3C.1 — Geometry 2D/3D: routing, geometric domain, triangular prism formulas.
  const triangle = p.execute('luas segitiga a=3 b=4 c=5').final;
  near(triangle.result, 6);
  assert.equal(triangle.verification.status, 'VERIFIED');
  assert.throws(() => p.execute('luas segitiga a=1 b=2 c=4'), /tidak membentuk segitiga/i);
  assert.throws(() => p.execute('luas persegi panjang panjang=1 m lebar=50 cm'), /satuan panjang campuran/i);

  const prismVolume = p.execute('volume prisma segitiga a=3 b=4 c=5 ta=4 t=10').final;
  near(prismVolume.result, 60);
  assert.equal(prismVolume.verification.status, 'VERIFIED');
  const prismArea = p.execute('luas prisma segitiga a=3 b=4 c=5 ta=4 t=10').final;
  near(prismArea.result, 132);
  assert.equal(prismArea.verification.status, 'VERIFIED');
  const prismMantle = p.execute('selimut prisma segitiga a=3 b=4 c=5 t=10').final;
  near(prismMantle.result, 120);
  assert.equal(prismMantle.verification.status, 'VERIFIED');

  // 3C.2 — Conversion: energy, pressure, binary data units, and absolute zero.
  const energy = p.execute('konversi 5 kWh ke J').final;
  assert.equal(energy.result, 18_000_000);
  assert.equal(energy.verification.status, 'VERIFIED');
  near(p.execute('konversi 1 psi ke kPa').final.result, 6.894757293168, 1e-10);
  assert.equal(p.execute('konversi 1 GiB ke MiB').final.result, 1024);
  near(p.execute('konversi 2 ounces ke g').final.result, 56.69904625, 1e-10);
  near(p.execute('konversi 1 horsepower ke W').final.result, 745.6998715822702, 1e-10);
  near(p.execute('konversi 60 Hz ke kHz').final.result, 0.06, 1e-12);
  near(p.execute('konversi 1 lbf ke N').final.result, 4.4482216152605, 1e-10);
  near(p.execute('konversi 0 K ke C').final.result, -273.15, 1e-12);
  assert.throws(() => p.execute('konversi -274 C ke K'), /di bawah nol mutlak/i);

  // 3C.3 — Calendar: leap-day anniversaries and Gregorian difference.
  const leapAnniversary = p.execute('selisih 2024-02-29 dan 2025-02-28').final;
  assert.equal(leapAnniversary.result, 365);
  assert.match(leapAnniversary.steps.join(' '), /1 tahun 0 bulan 0 hari/);
  assert.equal(leapAnniversary.verification.status, 'VERIFIED');
  const monthEnd = p.execute('31 Januari 2025 + 1 bulan').final;
  assert.match(monthEnd.resultLines.join(' '), /28 Februari 2025/);

  // 3C.4 — Table: scientific notation and fractional step boundaries.
  const table = p.execute('tabel 2*x dari 1e0 sampai 3e0 langkah 5e-1').final;
  assert.equal(table.result, 6);
  assert.equal(table.resultLines.length, 5);
  assert.equal(table.verification.status, 'VERIFIED');

  // 3C.5 — Statistics: quantiles and independent interpolation verifier.
  const q1 = p.execute('kuartil 1 data 1,2,3,4,5').final;
  near(q1.result, 2);
  assert.equal(q1.verification.status, 'VERIFIED');
  near(p.execute('persentil 90 data 1,2,3,4,5').final.result, 4.6);
  near(p.execute('iqr data 1,2,3,4,5').final.result, 2);
  assert.throws(() => p.execute('kuartil 4 data 1,2,3'), /kuartil hanya menerima/i);
  assert.throws(() => p.execute('persentil 101 data 1,2,3'), /persentil harus berada/i);

  // 3C.6 — Probability: Poisson PMF/CDF and normal quantile.
  const poisson = p.execute('poisson 2 3').final;
  near(poisson.result, 0.22404180765538748, 1e-11);
  assert.equal(poisson.verification.status, 'VERIFIED');
  const poissonCdf = p.execute('poisson-cdf 2 3').final;
  near(poissonCdf.result, 0.42319008112684303, 1e-11);
  assert.equal(poissonCdf.verification.status, 'VERIFIED');
  const largePoissonCdf = p.execute('poisson-cdf 1000 1000').final;
  near(largePoissonCdf.result, 0.5084093671685781, 1e-9);
  assert.equal(largePoissonCdf.verification.status, 'VERIFIED');
  const normalQ = p.execute('normal-quantile 0.975').final;
  near(normalQ.result, 1.959963984540054, 2e-8);
  assert.equal(normalQ.verification.status, 'VERIFIED');

  // 3C.7 — Physics: ideal free-fall from rest, including explicit gravity.
  const freeFall = p.execute('fisika jatuh bebas tinggi=20 m gravitasi=10 m/s2').final;
  near(freeFall.result, 20);
  assert.equal(freeFall.verification.status, 'VERIFIED');
  assert.match(freeFall.resultLines.join(' '), /Waktu jatuh: 2 s/);

  // 3C.8 — Electronics: three capacitors in series and parallel.
  const parallel = p.execute('elektronika kapasitor paralel c1=100 uF c2=220 uF c3=330 uF').final;
  near(parallel.result, 650e-6, 1e-10);
  assert.equal(parallel.verification.status, 'VERIFIED');
  const series = p.execute('elektronika kapasitor seri c1=100 uF c2=220 uF c3=330 uF').final;
  near(series.result, 56.8965517241e-6, 1e-10);
  assert.equal(series.verification.status, 'VERIFIED');
  assert.throws(() => p.execute('elektronika kapasitor paralel c1=100 uF c3=330 uF'), /berurutan/i);

  // 3C.9 — Finance: effective annual rate across nominal compounding periods.
  const effective = p.execute('bunga efektif 12% majemuk per bulan').final;
  near(effective.result, 12.6825030132, 1e-10);
  assert.equal(effective.verification.status, 'VERIFIED');
  const annual = p.execute('bunga efektif 12% majemuk per tahun').final;
  near(annual.result, 12);
  assert.equal(annual.verification.status, 'VERIFIED');
  const englishEffective = p.execute('effective annual rate 12% compounded per month').final;
  near(englishEffective.result, 12.6825030132, 1e-10);
  assert.equal(englishEffective.verification.status, 'VERIFIED');

  // 3C.10 — Structured question solving remains available through the same public pipeline.
  const structured = p.execute('soal: sebuah mobil menempuh 120 km selama 2 jam. Hitung kecepatan rata-rata.').final;
  assert.ok(Number.isFinite(Number(structured.result)));
};
