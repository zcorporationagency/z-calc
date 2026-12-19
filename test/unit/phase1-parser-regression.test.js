'use strict';
const { assert, near } = require('../util');
const { createPipeline } = require('../../core/pipeline');
const locale = require('../../utils/locale');

function numericValue(run) {
  const value = run.final.result;
  if (typeof value === 'number' || typeof value === 'bigint') return Number(value);
  if (value && (value.$type === 'Decimal' || typeof value.value === 'string')) return Number(value.value);
  if (value && typeof value.toString === 'function') return Number(value.toString());
  throw new TypeError(`Unexpected numeric result type: ${JSON.stringify(value)}`);
}

module.exports = () => {
  const id = createPipeline({ language: 'id' });
  const en = createPipeline({ language: 'en' });

  // In Indonesian plain math, a single three-digit dot group is ambiguous.
  assert.throws(() => id.execute('1.003 + 1'), /ambigu/i);
  assert.throws(() => id.execute('x - 1.003 = 0'), /ambigu/i);
  assert.throws(() => id.execute('1.5 + 1.003'), /ambigu/i);

  // Leading-zero decimals and explicit Indonesian decimal commas remain valid.
  near(numericValue(id.execute('0.001 * 1000')), 1);
  near(numericValue(id.execute('1,003 + 1')), 2.003);
  near(numericValue(id.execute('1.003,5 + 1')), 1004.5);

  // Explicit currency/unit context can safely use Indonesian grouped values.
  near(numericValue(id.execute('Rp 1.003 + 1')), 1004);
  near(numericValue(id.execute('fisika gaya massa=1.003 kg percepatan=1 m/s2')), 1003);

  // English input always uses dot decimals, regardless of the display locale.
  const previousLocale = locale.get();
  try {
    locale.set('id');
    near(numericValue(en.execute('1.003 + 1')), 2.003);
    near(numericValue(en.execute('1.5 + 1.003')), 2.503);
    near(numericValue(en.execute('1,003.5 + 1')), 1004.5);
    locale.set('en');
    near(numericValue(id.execute('1,003 + 1')), 2.003);
  } finally {
    locale.set(previousLocale);
  }
};
