'use strict';

const N = require('./numeric');
const config = require('../../config');
const { ZError } = require('../../utils/guard');

function finite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ZError(`${name} harus bilangan finite`);
  return value;
}

function integer(n, k) {
  if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(k) || k < 0 || k > n) {
    throw new ZError('n dan k harus integer dengan 0 ≤ k ≤ n');
  }
}

function permutations(n, k) {
  integer(n, k);
  if (k > config.get().limits.bigIntFactorial) throw new ZError('Jumlah langkah permutasi melewati batas konfigurasi');
  let result = 1n;
  for (let i = n - k + 1; i <= n; i++) result = N.assertBigIntSize(result * BigInt(i));
  return result;
}

function combinations(n, k) {
  integer(n, k);
  k = Math.min(k, n - k);
  if (k > config.get().limits.bigIntFactorial) throw new ZError('Jumlah langkah kombinasi melewati batas konfigurasi');
  let result = 1n;
  for (let i = 1; i <= k; i++) result = N.assertBigIntSize((result * BigInt(n - k + i)) / BigInt(i));
  return result;
}

function probability(favorable, total) {
  finite(favorable, 'Kejadian menguntungkan');
  finite(total, 'Total kejadian');
  if (!(total > 0) || favorable < 0 || favorable > total) throw new ZError('Peluang memerlukan 0 ≤ favorable ≤ total dan total > 0');
  return favorable / total;
}

function conditional(joint, given) {
  finite(joint, 'Peluang irisan');
  finite(given, 'Peluang kondisi');
  if (!(given > 0 && given <= 1) || joint < 0 || joint > given) throw new ZError('P(A|B) membutuhkan 0 ≤ P(A∩B) ≤ P(B), P(B)>0');
  return joint / given;
}

function binomialPmf(n, k, p) {
  integer(n, k);
  finite(p, 'Parameter p');
  if (!(p >= 0 && p <= 1)) throw new ZError('p harus berada pada 0..1');
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  const logC = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  const result = Math.exp(logC + k * Math.log(p) + (n - k) * Math.log1p(-p));
  return finite(result, 'Distribusi binomial');
}

function binomialCdf(n, k, p) {
  if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(k)) throw new ZError('n dan k harus integer aman');
  finite(p, 'Parameter p');
  if (!(p >= 0 && p <= 1)) throw new ZError('p harus berada pada 0..1');
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (k + 1 > config.get().precision.maxIterations) throw new ZError('CDF binomial membutuhkan terlalu banyak iterasi');
  let sum = 0;
  for (let i = 0; i <= k; i++) sum += binomialPmf(n, i, p);
  return Math.min(1, finite(sum, 'CDF binomial'));
}

function poissonPmf(k, lambda) {
  if (!Number.isSafeInteger(k) || k < 0) throw new ZError('k Poisson harus integer aman non-negatif');
  finite(lambda, 'Parameter lambda');
  if (!(lambda >= 0)) throw new ZError('lambda Poisson tidak boleh negatif');
  if (lambda === 0) return k === 0 ? 1 : 0;
  const logP = k * Math.log(lambda) - lambda - logGamma(k + 1);
  const result = Math.exp(logP);
  return finite(result, 'PMF Poisson');
}

function poissonCdf(k, lambda) {
  if (!Number.isSafeInteger(k)) throw new ZError('k Poisson harus integer aman');
  finite(lambda, 'Parameter lambda');
  if (!(lambda >= 0)) throw new ZError('lambda Poisson tidak boleh negatif');
  if (k < 0) return 0;
  if (lambda === 0) return 1;
  if (k + 1 > config.get().precision.maxIterations) throw new ZError('CDF Poisson membutuhkan terlalu banyak iterasi');
  // Summation from the mode avoids starting at an underflowed P(X=0) when
  // lambda is large. The lower tail is summed directly for k below lambda;
  // otherwise use 1 - upper tail to reduce cancellation.
  if (k < lambda) {
    let term = poissonPmf(k, lambda), sum = term;
    for (let i = k; i > 0; i--) { term *= i / lambda; sum += term; }
    return Math.min(1, finite(sum, 'CDF Poisson'));
  }
  let term = poissonPmf(k, lambda), upper = 0;
  const max = Math.min(config.get().precision.maxIterations, Math.ceil(lambda + 16 * Math.sqrt(lambda + 1) + 100));
  let i = k;
  while (i < max + k) {
    i++;
    term *= lambda / i;
    upper += term;
    if (term <= Number.EPSILON * Math.max(upper, Number.MIN_VALUE) && i > lambda) break;
  }
  const result = 1 - upper;
  return Math.max(0, Math.min(1, finite(result, 'CDF Poisson')));
}

function normalQuantile(p, mu = 0, sigma = 1) {
  finite(p, 'Probabilitas'); finite(mu, 'mu'); finite(sigma, 'sigma');
  if (!(p > 0 && p < 1)) throw new ZError('Probabilitas kuantil normal harus berada di antara 0 dan 1 (eksklusif)');
  if (!(sigma > 0)) throw new ZError('Simpangan baku harus positif');
  // Peter J. Acklam rational approximation; absolute error is generally below 1e-9.
  const a = [-3.969683028665376e+1, 2.209460984245205e+2, -2.759285104469687e+2, 1.383577518672690e+2, -3.066479806614716e+1, 2.506628277459239];
  const b = [-5.447609879822406e+1, 1.615858368580409e+2, -1.556989798598866e+2, 6.680131188771972e+1, -1.328068155288572e+1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const plow = 0.02425, phigh = 1 - plow;
  let x;
  if (p < plow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  } else if (p > phigh) {
    const q = Math.sqrt(-2 * Math.log1p(-p));
    x = -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  } else {
    const q = p - 0.5, r = q*q;
    x = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  }
  return finite(mu + sigma * x, 'Kuantil normal');
}

function normalPdf(x, mu = 0, sigma = 1) {
  finite(x, 'x'); finite(mu, 'mu'); finite(sigma, 'sigma');
  if (!(sigma > 0)) throw new ZError('Simpangan baku harus positif');
  const z = (x - mu) / sigma;
  const result = Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  return finite(result, 'PDF normal');
}

// exp(-x²) dengan x dipecah agar pembulatan x*x tidak diperbesar di ekor jauh.
function expNegSquare(x) {
  const high = Math.fround(x);
  return Math.exp(-high * high) * Math.exp(-(x - high) * (x + high));
}

/** erfc stabil: deret bersuku positif untuk |x| kecil, pecahan berlanjut untuk ekor. */
function erfc(value) {
  finite(value, 'Argumen erfc');
  const x = Math.abs(value);
  let tail;
  if (x < 1.5) {
    let term = x, sum = x;
    for (let n = 1; n < 100 && term > sum * 1e-17; n++) { term *= 2 * x * x / (2 * n + 1); sum += term; }
    tail = 1 - 2 / Math.sqrt(Math.PI) * expNegSquare(x) * sum;
  } else {
    let fraction = x;
    for (let n = 120; n >= 1; n--) fraction = x + (n / 2) / fraction;
    tail = expNegSquare(x) / (Math.sqrt(Math.PI) * fraction);
  }
  return value < 0 ? 2 - tail : tail;
}

function normalCdf(x, mu = 0, sigma = 1) {
  finite(x, 'x'); finite(mu, 'mu'); finite(sigma, 'sigma');
  if (!(sigma > 0)) throw new ZError('Simpangan baku harus positif');
  const z = (x - mu) / sigma;
  return finite(0.5 * erfc(-z / Math.SQRT2), 'CDF normal');
}

/** P(X > x), dihitung langsung (bukan 1 - CDF). */
function normalSurvival(x, mu = 0, sigma = 1) {
  return normalCdf(-x, -mu, sigma);
}

function logGamma(z) {
  const c = [676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < c.length; i++) x += c[i] / (z + i + 1);
  const t = z + c.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function betaFraction(a, b, x) {
  const max = 200, eps = 3e-14, fpmin = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < fpmin) d = fpmin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= max; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c; if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c; if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < eps) return h;
  }
  throw new ZError('Konvergensi beta tidak tercapai');
}

function regularizedBeta(x, a, b) {
  finite(x, 'x'); finite(a, 'a'); finite(b, 'b');
  if (!(a > 0 && b > 0 && x >= 0 && x <= 1)) throw new ZError('Parameter beta tidak valid');
  if (x === 0 || x === 1) return x;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  const result = x < (a + 1) / (a + b + 2) ? bt * betaFraction(a, b, x) / a : 1 - bt * betaFraction(b, a, 1 - x) / b;
  return finite(result, 'Beta regularized');
}

function studentTCdf(t, df) {
  finite(t, 't'); finite(df, 'df');
  if (!(df > 0)) throw new ZError('Degrees of freedom harus positif');
  const x = df / (df + t * t);
  const ib = regularizedBeta(x, df / 2, 0.5);
  return finite(t >= 0 ? 1 - 0.5 * ib : 0.5 * ib, 'CDF distribusi t');
}

function validateDiscrete(values, probs) {
  if (!Array.isArray(values) || !Array.isArray(probs) || !values.length || values.length !== probs.length) throw new ZError('Nilai dan probabilitas harus berupa array sama panjang dan tidak kosong');
  values.forEach((v, i) => finite(v, `Nilai ${i + 1}`));
  probs.forEach((p, i) => { finite(p, `Probabilitas ${i + 1}`); if (p < 0 || p > 1) throw new ZError('Probabilitas harus berada pada 0..1'); });
  const total = probs.reduce((sum, p) => sum + p, 0);
  if (!Number.isFinite(total) || Math.abs(total - 1) > 1e-9) throw new ZError('Probabilitas harus berjumlah 1');
}

function expected(values, probs) {
  validateDiscrete(values, probs);
  return finite(values.reduce((sum, value, i) => sum + value * probs[i], 0), 'Nilai harapan');
}

function variance(values, probs) {
  const mean = expected(values, probs);
  return finite(values.reduce((sum, value, i) => sum + probs[i] * (value - mean) ** 2, 0), 'Varians probabilitas');
}

function independent(a, b) {
  finite(a, 'P(A)'); finite(b, 'P(B)');
  if (!(a >= 0 && a <= 1 && b >= 0 && b <= 1)) throw new ZError('Probabilitas independen harus berada pada 0..1');
  return a * b;
}

module.exports = { permutations, combinations, probability, conditional, independent, binomialPmf, binomialCdf, poissonPmf, poissonCdf, normalPdf, normalCdf, normalSurvival, normalQuantile, regularizedBeta, studentTCdf, expected, variance };
