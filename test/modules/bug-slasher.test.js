'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline({ language: 'id' });
  const solve = (input) => p.execute(input);
  const verified = (input, expected, tolerance = 1e-9) => {
    const run = solve(input);
    if (typeof expected === 'number') near(Number(run.final.result), expected, tolerance);
    else assert.equal(String(run.final.result), String(expected));
    assert.equal(run.final.verification && run.final.verification.status, 'VERIFIED', `${input} must be independently verified`);
    return run;
  };

  // Language routing and natural-language word collisions.
  verified('Find the distance: a car travels 60 km/h for 2.5 hours', 150);
  verified('A car travels at 60 km/h for 2.5 hours', 150);
  verified('What is 25% off 200000?', 150000);
  verified('A shirt costs 200000 and has a 25% discount. What is the final price?', 150000);
  verified('Find voltage output Vin=12V R1=1k R2=2k', 8);
  verified('area of a circle with radius=7', Math.PI * 49, 1e-8);
  verified('Find limit of (1+1/x)^x as x approaches infinity', Math.E, 1e-8);
  verified('Find limit of 1/x as x approaches negative infinity', 0);
  verified('Add 1 month to 2024-01-31', 29);
  const system = solve('system x+y+z=6; x-y=2; z=1');
  assert.deepEqual(system.final.resultLines, ['x = 3.5', 'y = 1.5', 'z = 1']);
  assert.equal(system.final.verification.status, 'VERIFIED');
  verified('Vin=12 R1=1k R2=2k voltage divider', 8);
  verified('Harga baju 200000 diskon 25%, berapa harga akhir?', 150000);
  verified('permutation 5 2', 20);
  verified('combination 5 2', 10);
  verified('probability of rolling 6 on a 6-sided die', 1 / 6);

  // Calculus: exact forms, numerical fallback, and explicit missing-bound errors.
  verified('integral 0 5 x^2 dx', 125 / 3, 1e-10);
  verified('integral tentu sin(x)^2 dari 0 sampai pi', Math.PI / 2, 1e-10);
  verified('integral tentu 0 sampai 1 exp(-x^2) dx', 0.7468241328124275, 1e-8);
  verified('lim x->inf (1+1/x)^x', Math.E, 1e-8);
  const implicit = solve('differentiate x^2+y^2=25');
  assert.match(String(implicit.final.result), /dy\/dx/);
  assert.equal(implicit.final.verification.status, 'NOT_APPLICABLE');
  const implicitEnglish = solve('Find the derivative of x^2+y^2=25');
  assert.match(String(implicitEnglish.final.result), /dy\/dx\s*=\s*-\(\(x \/ y\)\)/);
  const implicitEnglishAdverb = solve('Differentiate implicitly x^2+y^2=25');
  assert.match(String(implicitEnglishAdverb.final.result), /dy\/dx\s*=\s*-\(\(x \/ y\)\)/);
  assert.doesNotMatch(String(implicitEnglishAdverb.final.result), /implicitly/i);
  const ode = solve("ODE y''+y=0");
  assert.match(String(ode.final.result), /C1\*cos\(x\).*C2\*sin\(x\)/);
  assert.equal(ode.final.verification.status, 'NOT_APPLICABLE');
  assert.throws(() => solve('integral tentu sin(x)^2'), /batas bawah dan batas atas/i);

  // Symbolic parser and independent verifier agree on Unicode superscripts.
  verified('factor x²+2x+1', '(x + 1)²');

  // Robust statistics: scientific notation, dynamic range, stable median, max.
  verified('mean 1,2,3,10000000000000000', 2500000000000001.5, 1e-12);
  verified('mean -1e308,1e308', 0);
  verified('median -1e308,1e308', 0);
  verified('maximum -1e308,1e308', 1e308, 1e-12);
  verified('mean 1e308,1e308', 1e308, 1e-12);
  verified('minimum 1e308,1e308', 1e308, 1e-12);
  verified('maximum 1e308,1e308', 1e308, 1e-12);
  assert.throws(() => solve('sum 1e308,1e308'), /di luar rentang numerik/i);
  assert.throws(() => solve('variance -1e308,1e308'), /overflow atau underflow numerik/i);

  // Date arithmetic and customary volume unit conversion.
  const date = verified('2024-01-31 plus 1 month', 29);
  assert.equal(date.final.verification.status, 'VERIFIED');
  verified('convert 1 cup to ml', 236.5882365, 1e-10);

};
