'use strict';
/** Router bahasa Indonesia: input diteruskan ke normalizer Indonesia yang sudah dipakai V4.x. */
const bahasa = require('../core/bahasa');
const prep = require('../core/prepare');
const soal = require('../modules/soal');
const { isBareSeriesExpression } = require('../modules/lib/resistor-input');

function normalize(input, options = {}) {
  const raw = String(input ?? '');
  if (isBareSeriesExpression(raw)) return `elektronika resistor seri ${raw}`;
  const percent = bahasa.percentOf(raw);
  if (percent) return percent;
  const cleaned = prep.clean(raw);
  // Soal cerita yang sudah dikenal harus tetap utuh agar tidak diubah menjadi ekspresi parsial.
  if (soal.families.some((family) => family.re.exec(cleaned))) return prep.prepare(raw);
  return prep.prepare(bahasa.understand(cleaned, options));
}

module.exports = Object.freeze({
  id: 'id',
  name: 'Bahasa Indonesia',
  normalize,
  splitTasks: bahasa.splitTasks,
  splitChain: bahasa.splitChain,
  followUp: bahasa.followUp,
});
