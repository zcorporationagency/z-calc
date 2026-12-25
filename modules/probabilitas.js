'use strict';

const Probability = require('../core/engines/probability');
const { ZError } = require('../utils/guard');
const Big = require('./lib/bigint-combinatorics');

function numbers(text) {
  return (String(text).match(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
}

function output(formula, substitution, steps, result, verificationSpec) {
  return { formula: [formula], subst: substitution, steps, result, ...(verificationSpec ? { verificationSpec } : {}) };
}

function countProbabilityParts(input) {
  const source = String(input);
  // Bentuk: "9 dari 40 tiket adalah hadiah".
  let match = source.match(/\b(\d+)\s+dari\s+(\d+)\s+[\p{L}-]+(?:\s+[\p{L}-]+){0,4}\b/iu);
  if (match) return { favorable: Number(match[1]), total: Number(match[2]) };

  // Bentuk: "Dari 40 tiket, 9 merupakan tiket hadiah".
  match = source.match(/\bdari\s+(\d+)\s+[\p{L}-]+(?:\s+[\p{L}-]+){0,4}?\s*,?\s+(\d+)\s+(?:di\s+antaranya\s+)?(?:merupakan|adalah|ialah|termasuk)\b/iu);
  if (match) return { favorable: Number(match[2]), total: Number(match[1]) };
  return null;
}

function distributionParts(input) {
  const body = input.replace(/^\s*(?:nilai\s+harapan|expected\s+value|expected|harapan|ekspektasi|varians|variance)\s*/i, '').trim();
  const pieces = body.split(/\s+(?:vs\.?|versus|dengan\s+probabilitas)\s+/i);
  if (pieces.length >= 2) return [numbers(pieces[0]), numbers(pieces.slice(1).join(' '))];
  const valueMatch = body.match(/nilai(?:\s+nilai)?\s*[:=]?\s*([\d.,\s+-]+).*?(?:probabilitas|peluang)\s*[:=]?\s*([\d.,\s+-]+)/i);
  if (valueMatch) return [numbers(valueMatch[1]), numbers(valueMatch[2])];
  throw new ZError('Format distribusi: harapan 0,1 vs 0.5,0.5');
}

module.exports = {
  name: 'probabilitas',
  description: 'Peluang diskret, binomial, Poisson, distribusi normal (PDF/CDF/kuantil), peluang bersyarat, dan nilai harapan',
  keywords: [
    'peluang', 'probabilitas', 'probability', 'dice', 'die', 'binomial', 'binomial-cdf', 'distribusi normal',
    'permutasi', 'kombinasi', 'normal-pdf', 'normal-quantile', 'poisson', 'poisson-cdf', 'normal', 'expected value',
    'nilai harapan', 'harapan', 'varians probabilitas', 'bersyarat', 'independen'
  ],
  patterns: [{ re: /\b(?:peluang|probabilitas|probability|dice|die|binomial|distribusi normal|kombinasi|permutasi|bersyarat|independen|harapan|ekspektasi)\b/i, w: 8 }, { re: /^\s*peluang\s+\d+\s+koin\b/i, w: 46 }],
  formulas: {
    peluang: 'P(A) = n(A) / n(S)',
    kombinasi: 'C(n,k) = n! / (k!(n-k)!)',
    permutasi: 'P(n,k) = n! / (n-k)!',
    binomial: 'P(X=k)=C(n,k)p^k(1-p)^(n-k)',
    normal: 'Φ(z)=P(Z≤z)',
    bersyarat: 'P(A|B)=P(A∩B)/P(B)',
    harapan: 'E(X)=Σ xᵢpᵢ',
    varians: 'Var(X)=Σ pᵢ(xᵢ−E(X))²'
  },
  solve(input) {
    const low = String(input).toLowerCase();
    const a = numbers(input);

    const coinAll = low.match(/^\s*peluang\s+(\d+)\s+koin\s+(?:muncul|menunjukkan|hasil)\s+angka\s+semua\s*[?.!]*$/i);
    if (coinAll) {
      const coins = Number(coinAll[1]);
      if (!Number.isSafeInteger(coins) || coins < 1 || coins > 1024) throw new ZError('Jumlah koin harus integer antara 1 dan 1024');
      const value = Math.pow(0.5, coins);
      return output('P(semua angka) = (1/2)^n', `n=${coins} koin`, [`Setiap koin memiliki peluang angka 1/2`, `P(semua angka) = (1/2)^${coins} = ${value}`], value, { kind: 'probability', context: { operation: 'coin-all-heads', coins } });
    }

    const dice = low.match(/\b(?:probability\s+of\s+)?(?:rolling|roll)\s+(\d+)\s+(?:on|with)\s+(?:a\s+)?(\d+)[- ]sided\s+(?:die|dice)\b/);
    if (dice) {
      const face = Number(dice[1]), faces = Number(dice[2]);
      if (!Number.isSafeInteger(face) || !Number.isSafeInteger(faces) || faces < 2 || face < 1) throw new ZError('Dadu harus mempunyai minimal 2 sisi dan nomor sisi harus bilangan bulat positif.');
      const value = face <= faces ? 1 / faces : 0;
      return output('P(muncul satu sisi tertentu)=1/jumlah sisi', `P(${face} pada dadu ${faces} sisi)`, [`P = ${face <= faces ? `1/${faces}` : '0 (sisi tidak ada pada dadu)'}`, `P = ${value}`], value, { kind: 'probability', context: { operation: 'dice-single-face', face, faces } });
    }

    if (/\b(?:binomial-cdf|cdf\s+binomial)\b/.test(low)) {
      if (a.length !== 3) throw new ZError('Format: binomial-cdf n k p — tepat tiga parameter diperlukan');
      const value = Probability.binomialCdf(a[0], a[1], a[2]);
      return output('P(X≤k)=Σ C(n,i)p^i(1-p)^(n-i)', `n=${a[0]}, k=${a[1]}, p=${a[2]}`, [`CDF = ${value}`], value, { kind: 'probability', context: { operation: 'binomial-cdf', n: a[0], k: a[1], p: a[2] } });
    }

    if (/\b(?:poisson-cdf|cdf\s+poisson)\b/.test(low)) {
      if (a.length !== 2) throw new ZError('Format: poisson-cdf k lambda — tepat dua parameter diperlukan');
      const value = Probability.poissonCdf(a[0], a[1]);
      return output('P(X≤k)=Σ exp(−λ)λ^i/i!', `k=${a[0]}, λ=${a[1]}`, [`CDF = ${value}`], value, { kind: 'probability', context: { operation: 'poisson-cdf', k: a[0], lambda: a[1] } });
    }

    if (/\bpoisson\b/.test(low)) {
      if (a.length !== 2) throw new ZError('Format: poisson k lambda — tepat dua parameter diperlukan');
      const value = Probability.poissonPmf(a[0], a[1]);
      return output('P(X=k)=exp(−λ)λ^k/k!', `k=${a[0]}, λ=${a[1]}`, [`P(X=k) = ${value}`], value, { kind: 'probability', context: { operation: 'poisson-pmf', k: a[0], lambda: a[1] } });
    }

    if (/\b(?:normal-quantile|quantile\s+normal)\b/.test(low)) {
      if (a.length < 1 || a.length > 3) throw new ZError('Format: normal-quantile p [mean] [sigma] — gunakan 1 sampai 3 parameter');
      const value = Probability.normalQuantile(a[0], a[1] ?? 0, a[2] ?? 1);
      return output('x = μ + σΦ⁻¹(p)', `p=${a[0]}, μ=${a[1] ?? 0}, σ=${a[2] ?? 1}`, [`Kuantil = ${value}`], value, { kind: 'probability', context: { operation: 'normal-quantile', p: a[0], mu: a[1] ?? 0, sigma: a[2] ?? 1 } });
    }

    if (/\b(?:normal-pdf|pdf\s+normal)\b/.test(low)) {
      if (a.length < 1 || a.length > 3) throw new ZError('Format: normal-pdf x [mean] [sigma] — gunakan 1 sampai 3 parameter');
      const value = Probability.normalPdf(a[0], a[1] ?? 0, a[2] ?? 1);
      return output('f(x)=exp(−(x−μ)²/(2σ²))/(σ√(2π))', `x=${a[0]}, μ=${a[1] ?? 0}, σ=${a[2] ?? 1}`, [`PDF = ${value}`], value, { kind: 'probability', context: { operation: 'normal-pdf', x: a[0], mu: a[1] ?? 0, sigma: a[2] ?? 1 } });
    }

    if (/\b(?:bersyarat|conditional|dengan\s+syarat|jika\s+.*\bdiketahui)\b/.test(low)) {
      if (a.length !== 2) throw new ZError('Format: bersyarat P(A∩B) P(B) — tepat dua probabilitas diperlukan');
      const value = Probability.conditional(a[0], a[1]);
      return output('P(A|B)=P(A∩B)/P(B)', `P(A∩B)=${a[0]}, P(B)=${a[1]}`, [`P(A|B) = ${value}`], value, { kind: 'probability', context: { operation: 'conditional', joint: a[0], given: a[1] } });
    }

    if (/\b(?:independen|independent)\b/.test(low)) {
      if (a.length !== 2) throw new ZError('Format: independen P(A) P(B) — tepat dua probabilitas diperlukan');
      const value = Probability.independent(a[0], a[1]);
      return output('P(A∩B)=P(A)P(B)', `P(A)=${a[0]}, P(B)=${a[1]}`, [`P(A∩B) = ${value}`], value, { kind: 'probability', context: { operation: 'independent', a: a[0], b: a[1] } });
    }

    if (/\b(?:varians\s+probabilitas|variance\s+of\s+distribution)\b/.test(low)) {
      const [values, probs] = distributionParts(input.replace(/varians\s+probabilitas|variance\s+of\s+distribution/i, 'varians'));
      const value = Probability.variance(values, probs);
      return output('Var(X)=Σ pᵢ(xᵢ−E(X))²', `x=[${values}], p=[${probs}]`, [`Var(X) = ${value}`], value, { kind: 'probability', context: { operation: 'distribution-variance', values, probabilities: probs } });
    }

    if (/\b(?:nilai\s+harapan|expected\s+value|expected|harapan|ekspektasi)\b/.test(low)) {
      const [values, probs] = distributionParts(input);
      const value = Probability.expected(values, probs);
      return output('E(X)=Σ xᵢpᵢ', `x=[${values}], p=[${probs}]`, [`E(X) = ${value}`], value, { kind: 'probability', context: { operation: 'expected-value', values, probabilities: probs } });
    }

    if (/\bkombinasi\b|\bpermutasi\b/.test(low)) {
      const integers = Big.parsePair(input, 'Kombinasi/permutasi');
      const isCombination = /\bkombinasi\b/.test(low);
      const value = isCombination ? Big.combinations(integers[0], integers[1]) : Big.permutations(integers[0], integers[1]);
      return output(
        isCombination ? 'C(n,k)=n!/(k!(n-k)!)' : 'P(n,k)=n!/(n-k)!',
        `n=${integers[0]}, k=${integers[1]}`,
        [`Hasil = ${value}`],
        value,
        { kind: 'integer-combinatorics', context: { operation: isCombination ? 'combination' : 'permutation', n: String(integers[0]), k: String(integers[1]) } }
      );
    }

    if (/\bbinomial\b/.test(low)) {
      if (a.length !== 3) throw new ZError('Format: binomial n k p — tepat tiga parameter diperlukan');
      const value = Probability.binomialPmf(a[0], a[1], a[2]);
      return output('P(X=k)=C(n,k)p^k(1-p)^(n-k)', `n=${a[0]}, k=${a[1]}, p=${a[2]}`, [`P(X=k) = ${value}`], value, { kind: 'probability', context: { operation: 'binomial-pmf', n: a[0], k: a[1], p: a[2] } });
    }

    if (/\bnormal\b/.test(low)) {
      if (a.length < 1 || a.length > 3) throw new ZError('Format: normal x [mean] [sigma] — gunakan 1 sampai 3 parameter');
      const value = Probability.normalCdf(a[0], a[1] ?? 0, a[2] ?? 1);
      return output('Φ(x)=P(X≤x)', `x=${a[0]}, μ=${a[1] ?? 0}, σ=${a[2] ?? 1}`, [`CDF = ${value}`], value, { kind: 'probability', context: { operation: 'normal-cdf', x: a[0], mu: a[1] ?? 0, sigma: a[2] ?? 1 } });
    }

    const counts = countProbabilityParts(input);
    if (counts && a.length === 2) {
      const value = Probability.probability(counts.favorable, counts.total);
      return output('P(A)=jumlah kejadian yang diinginkan/jumlah seluruh kejadian', `${counts.favorable}/${counts.total}`, [`P(A) = ${value}`], value, { kind: 'probability', context: { operation: 'simple', favorable: counts.favorable, total: counts.total } });
    }

    // "3 kepala dari 5 lemparan koin" adalah percobaan berulang, bukan 3/5.
    if (a.length === 2 && /\b(?:lemparan|pelemparan|lempar|dilempar|toss(?:es|ed)?|flips?|flipped)\b/.test(low)) {
      throw new ZError('Soal lemparan berulang belum dipahami, jadi tidak saya tebak', 'Untuk tepat k sukses dari n percobaan tulis: binomial n k p (contoh: binomial 5 3 0.5)');
    }
    if (a.length === 2) {
      const value = Probability.probability(a[0], a[1]);
      return output('P(A)=kejadian menguntungkan/seluruh kejadian', `${a[0]}/${a[1]}`, [`P(A) = ${value}`], value, { kind: 'probability', context: { operation: 'simple', favorable: a[0], total: a[1] } });
    }
    if (a.length > 2) throw new ZError('Input peluang ambigu. Gunakan format peluang kejadian total, misalnya: peluang 9 40');

    throw new ZError('Contoh: peluang 3 10, binomial 10 3 0.5, poisson 2 3, poisson-cdf 2 3, normal-quantile 0.975, kombinasi 5 2, normal 1.96, bersyarat 0.2 0.4');
  }
};
