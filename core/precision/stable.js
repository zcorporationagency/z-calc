'use strict';
/** Penjumlahan dan selisih yang stabil untuk data statistik. */
function sum(values) {
  let total = 0, lost = 0; // Neumaier
  for (const v of values) {
    const next = total + v;
    lost += Math.abs(total) >= Math.abs(v) ? (total - next) + v : (v - next) + total;
    total = next;
  }
  return total + lost;
}
/** Deviasi dari rata-rata: digeser ke data pertama dulu agar digit kecil tidak hilang. */
function deviations(values) {
  const shifted = values.map((v) => v - values[0]);
  if (shifted.some((v) => !Number.isFinite(v))) { // rentang sangat lebar
    const mean = sum(values.map((v) => v / values.length));
    return values.map((v) => v - mean);
  }
  const mean = sum(shifted.map((v) => v / shifted.length));
  return shifted.map((v) => v - mean);
}
module.exports = { sum, deviations };
