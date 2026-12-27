'use strict';
const assert = require('assert');
const { createPipeline } = require('../../core/pipeline');
const { translate } = require('../../language/output.en');
module.exports = async () => {
const p = createPipeline({ language: 'en' });
const run = (q) => { const f = p.execute(q).final; return f.resultLines ? f.resultLines.join(' | ') : typeof f.result === 'number' ? Number(f.result.toPrecision(12)).toString() : String(f.result); };
const CASES = [
  ['5 to the power of 3', '125'], ['factorial of 5', '120'], ['gcd of 12 and 18', '6'], ['lcm of 4 and 6', '12'],
  ['convert 10 km to miles', /^6\.21/], ['integral of 2x from 0 to 3', /9/], ['20% discount on 500', '400'],
  ['simple interest principal 1000 rate 5% time 2 years', '1100'], ['compound interest principal 1000 rate 5% time 2 years', '1102.5'],
  ['probability of drawing a red ball if 3 of 10 balls are red', '0.3'], ['how many days between 2026-01-01 and 2026-03-01', /59/],
  ['binary of 10', /1010/], ['convert 255 to hexadecimal', /FF/], ['convert 8 to octal', /10/], ['is 17 prime', /17/],
  ['prime factors of 84', /2² × 3 × 7/], ['log base 2 of 8', '3'], ['sine of 30 degrees', /^0\.(5|49999)/], ['combination of 5 and 2', '10'],
  ['negative five plus two', '-3'], ['half of 80', '40'], ['a third of 90', '30'], ['double 21', '42'], ['a half plus a quarter', /0\.75/],
  ['increase 200 by 10%', /^220/], ['decrease 80 by 25%', '60'], ['what percent of 200 is 30', '15'], ['percentage change from 50 to 75', '50'],
  ['product of 6 and 7', '42'], ['difference between 10 and 3', '7'], ['remainder of 17 divided by 5', '2'],
  ['divide 1,000 by 4', '250'], ['table of x^2 from 1 to 5', /25/], ['a car travels 100 km in 2 hours, find speed', /^13\.88/],
  ['nine billion plus 1', '9000000001'],
  ['Find the equivalent resistance of 1Ω and 1Ω connected in series', '2'],
  ['Find the equivalent resistance of 10 ohms and 20 ohms in parallel', /6\.666/],
  ['Calculate acceleration from a velocity change of 20 m/s over 4 seconds', '5'],
  ['Find the work done by a 10 N force over 5 m at an angle of 60 degrees', '25'],
  ['Find the heat needed to raise 2 kg of material by 10 K with specific heat capacity 4200 J/kgK', '84000'],
  ['Calculate kinetic energy mass=2 lb speed=10 mph', /9\.0648/],
  ['Find the percent increase from 80 to 100', '25'],
  ['Find the percentage decrease from 100 to 80', '20'],
  ['Calculate frequency period=2 milliseconds', '500'],
  ['Calculate speed distance=100 meters time=4 seconds', '25'],
  ['Find force for a 2 kg object accelerating at 3 meters per second squared', '6'],
  ['Calculate kinetic energy mass=2 micrograms speed=1 m/s', /1e-9|0\.000000001/],
  ['Calculate heat mass=2 kg specific heat=4.2 kJ/(kg*K) temperature change=10 K', '84000'],
  ['Find the weight of a 10 pound object', /44\.48/],
];
const failed = [];
for (const [q, want] of CASES) {
  try { const got = run(q); if (!(want instanceof RegExp ? want.test(got) : got === want)) failed.push(`${q} -> ${got}`); }
  catch (e) { failed.push(`${q} -> ERR ${e.message}`); }
}
assert.doesNotThrow(() => run('graph y = x^2'));
p.execute('a = 5');
assert.strictEqual(run('a + 2'), '7', 'variable "a" must survive English article removal');
assert.throws(() => run('Calculate kinetic energy mass=2 parsecs speed=10 mph'), /parsecs/i);
assert.strictEqual(translate('Hasil = 2'), 'Result = 2');
assert.strictEqual(translate('Hasilnya = 2'), 'The result = 2', 'complete phrase translation must not corrupt substrings');
assert.strictEqual(translate('hasil'), 'result', 'lowercase source text should keep lowercase output');
assert.strictEqual(translate('HASIL'), 'RESULT', 'uppercase source text should keep uppercase output');
assert.strictEqual(translate('daring'), 'online', 'complete word must translate without matching the prefix dari');
assert.strictEqual(translate('Jarak dari titik A'), 'Distance of titik A');
assert.strictEqual(translate('Perhitungan dari data'), 'Calculation of data');
assert.deepStrictEqual(failed, []);
};
