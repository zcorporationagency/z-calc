'use strict';

const { ZError } = require('../../utils/guard');
const config = require('../../config');

function finite(value, label) {
  if (!Number.isFinite(value)) throw new ZError(`${label} mengalami overflow atau underflow numerik`);
  return value;
}

function rawData(values) {
  if (!Array.isArray(values) || !values.length || values.length > config.get().limits.inputLength || values.some(x => typeof x !== 'number' || !Number.isFinite(x))) {
    throw new ZError(`Data statistik harus array 1..${config.get().limits.inputLength} bilangan finite`);
  }
  return values.slice();
}

function data(values) { return rawData(values).sort((a, b) => a - b); }

function mean(values) {
  const x = rawData(values);
  const scale = Math.max(...x.map(Math.abs));
  if (scale === 0) return 0;

  // Neumaier compensated summation keeps common exact integer sums exact
  // (e.g. 2 + 4 + 9 = 15) without the avoidable rounding introduced by
  // normalizing every operand before summing. Fall back to scaled values only
  // when the unscaled accumulator overflows.
  let sum = 0, correction = 0, overflowed = false;
  for (const value of x) {
    const next = sum + value;
    if (!Number.isFinite(next)) { overflowed = true; break; }
    correction += Math.abs(sum) >= Math.abs(value)
      ? (sum - next) + value
      : (value - next) + sum;
    sum = next;
  }
  if (!overflowed) {
    const total = sum + correction;
    if (Number.isFinite(total)) return finite(total / x.length, 'Rata-rata');
  }

  let normalizedSum = 0, normalizedCorrection = 0;
  for (const value of x) {
    const operand = value / scale;
    const next = normalizedSum + operand;
    normalizedCorrection += Math.abs(normalizedSum) >= Math.abs(operand)
      ? (normalizedSum - next) + operand
      : (operand - next) + normalizedSum;
    normalizedSum = next;
  }
  return finite(((normalizedSum + normalizedCorrection) / x.length) * scale, 'Rata-rata');
}

function median(values) {
  const x = data(values), mid = x.length >> 1;
  return x.length % 2 ? x[mid] : finite(x[mid - 1] / 2 + x[mid] / 2, 'Median');
}

function mode(values) {
  const x = data(values), frequencies = new Map();
  x.forEach(value => frequencies.set(value, (frequencies.get(value) || 0) + 1));
  let max = 0; for (const count of frequencies.values()) if (count > max) max = count;
  return max === 1 ? [] : [...frequencies].filter(([, count]) => count === max).map(([value]) => value);
}

function quantile(values, p) {
  const x = data(values);
  if (!Number.isFinite(p) || !(p >= 0 && p <= 1)) throw new ZError('Persentil harus berada pada 0..1');
  const position = (x.length - 1) * p, lo = Math.floor(position), hi = Math.ceil(position), weight = position - lo;
  return finite(x[lo] * (1 - weight) + x[hi] * weight, 'Kuantil');
}

function variance(values, sample = false) {
  const x = rawData(values);
  if (sample && x.length < 2) throw new ZError('Varians sampel memerlukan minimal dua data');
  const scale = Math.max(...x.map(Math.abs));
  if (scale === 0) return 0;
  const normalizedMean = x.reduce((sum, value) => sum + value / scale, 0) / x.length;
  const denominator = x.length - (sample ? 1 : 0);
  const normalizedVariance = x.reduce((sum, value) => sum + (value / scale - normalizedMean) ** 2, 0) / denominator;
  const result = normalizedVariance * scale * scale;
  if (result === 0 && normalizedVariance !== 0) throw new ZError('Varians mengalami underflow di luar rentang Number');
  return finite(result, 'Varians');
}

function covariance(a, b, sample = false) {
  const x = rawData(a), y = rawData(b);
  if (x.length !== y.length || x.length < (sample ? 2 : 1)) throw new ZError('Data kovarians harus sama panjang');
  const sx = Math.max(...x.map(Math.abs)), sy = Math.max(...y.map(Math.abs));
  if (sx === 0 || sy === 0) return 0;
  const mx = x.reduce((sum, value) => sum + value / sx, 0) / x.length;
  const my = y.reduce((sum, value) => sum + value / sy, 0) / y.length;
  const denominator = x.length - (sample ? 1 : 0);
  const normalized = x.reduce((sum, value, i) => sum + (value / sx - mx) * (y[i] / sy - my), 0) / denominator;
  return finite((normalized * sx) * sy, 'Kovarians');
}

function correlation(a, b) {
  const cov = covariance(a, b), sx = Math.sqrt(variance(a)), sy = Math.sqrt(variance(b));
  if (!sx || !sy) throw new ZError('Korelasi tidak terdefinisi untuk varians nol');
  return finite(cov / sx / sy, 'Korelasi');
}

function regression(a, b) {
  const varianceX = variance(a);
  if (varianceX === 0) throw new ZError('Regresi tidak terdefinisi jika variabel x konstan');
  const slope = finite(covariance(a, b) / varianceX, 'Kemiringan regresi');
  const intercept = finite(mean(b) - slope * mean(a), 'Intersep regresi');
  const r = correlation(a, b);
  return { slope, intercept, r, rSquared: r * r };
}

function oneSampleTTest(values, mu0 = 0, alternative = 'two-sided') {
  const x = data(values);
  if (x.length < 2) throw new ZError('Uji t membutuhkan minimal dua sampel');
  if (!Number.isFinite(mu0)) throw new ZError('Mu0 harus finite');
  if (!['two-sided', 'less', 'greater'].includes(alternative)) throw new ZError('Alternative harus two-sided, less, atau greater');
  const standardError = Math.sqrt(variance(x, true) / x.length);
  if (standardError === 0) throw new ZError('Standard error nol; statistik t tidak terdefinisi');
  const t = finite((mean(x) - mu0) / standardError, 'Statistik t'), df = x.length - 1;
  const cdf = require('./probability').studentTCdf(t, df);
  const p = alternative === 'two-sided' ? 2 * Math.min(cdf, 1 - cdf) : alternative === 'less' ? cdf : 1 - cdf;
  return { t, df, pValue: Math.min(1, finite(p, 'p-value')), mean: mean(x), mu0, alternative };
}

function oneSampleZTest(values, mu0 = 0, sigma, alternative = 'two-sided') {
  const x = data(values);
  if (!Number.isFinite(mu0) || !Number.isFinite(sigma) || !(sigma > 0)) throw new ZError('Mu0 harus finite dan sigma populasi harus positif finite');
  if (!['two-sided', 'less', 'greater'].includes(alternative)) throw new ZError('Alternative harus two-sided, less, atau greater');
  const z = finite((mean(x) - mu0) / (sigma / Math.sqrt(x.length)), 'Statistik z');
  const cdf = require('./probability').normalCdf(z);
  const p = alternative === 'two-sided' ? 2 * Math.min(cdf, 1 - cdf) : alternative === 'less' ? cdf : 1 - cdf;
  return { z, pValue: Math.min(1, finite(p, 'p-value')), mean: mean(x), mu0, sigma, alternative };
}

function summary(values) {
  const x = data(values), min = x[0], max = x[x.length - 1];
  return {
    count: x.length,
    mean: mean(x),
    median: median(x),
    mode: mode(x),
    min,
    max,
    range: finite(max - min, 'Range'),
    variance: variance(x),
    sampleVariance: x.length > 1 ? variance(x, true) : null,
    standardDeviation: Math.sqrt(variance(x)),
    q1: quantile(x, 0.25),
    q3: quantile(x, 0.75)
  };
}

module.exports = { data, rawData, mean, median, mode, quantile, variance, standardDeviation: (a, sample) => Math.sqrt(variance(a, sample)), covariance, correlation, regression, oneSampleTTest, oneSampleZTest, summary };
