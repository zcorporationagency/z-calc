'use strict';
const config = require('../../config');
const N = require('../../core/engines/numeric');
const { ZError } = require('../../utils/guard');
const locale = require('../../utils/locale');
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function integer(value, name = 'Nilai') {
  if (typeof value === 'bigint') return N.assertBigIntSize(value);
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  if (typeof value === 'string' && /^[-+]?\d+$/.test(value)) return N.assertBigIntSize(BigInt(value));
  throw new ZError(`${name} harus berupa integer eksak`);
}
function compact(value) {
  value = BigInt(value);
  return value >= -MAX_SAFE && value <= MAX_SAFE ? Number(value) : value;
}
function parseIntegers(text) {
  let source = String(text);
  const mode = locale.get();
  const group = mode === 'id' ? '.' : ',';
  // Koma yang diikuti spasi diperlakukan sebagai pemisah argumen (mis. 12, 18).
  source = source.replace(/,\s+(?=[+-]?\d)/g, ' ');
  // Sintaks pemanggilan fungsi, mis. fpb(48,36): koma di dalam kurung pemanggilan selalu pemisah argumen (konsisten dengan gcd(48,36)).
  source = source.replace(/([A-Za-z_]\w*)\s*\(([^()]*)\)/g, (whole, name, inner) => (/^[\s\d+,;-]+$/.test(inner) ? `${name}(${inner.replace(/[,;]/g, ' ')})` : whole));

  // Lindungi pemisah ribuan yang valid sebelum memeriksa desimal.
  const escaped = group === '.' ? /(?<![\w.])([+-]?\d{1,3}(?:\.\d{3})+)(?![\w.])/g
    : /(?<![\w,])([+-]?\d{1,3}(?:,\d{3})+)(?![\w,])/g;
  const grouped = [];
  source = source.replace(escaped, (token) => {
    const marker = `¤${grouped.length}¤`;
    grouped.push(token.replaceAll(group, ''));
    return marker;
  });

  // Decimal tidak boleh dipotong menjadi dua integer secara diam-diam.
  if (/(?<!\d)[+-]?\d+[.,]\d+(?!\d)/.test(source)) {
    throw new ZError('Operasi ini membutuhkan integer. Gunakan spasi atau koma-spasi untuk memisahkan argumen; angka desimal tidak diterima.');
  }
  source = source.replace(/¤(\d+)¤/g, (_, i) => grouped[Number(i)]);
  return (source.match(/[+-]?\d+/g) || []).map((raw, i) => integer(raw, `Angka ke-${i + 1}`));
}
function parsePair(text, label = 'Operasi') {
  const values = parseIntegers(text);
  if (values.length !== 2) throw new ZError(`${label} membutuhkan tepat dua integer. Pisahkan dengan spasi atau kata \"dan\".`);
  return values;
}
function gcd(a, b) { return compact(N.gcd(integer(a, 'a'), integer(b, 'b'))); }
function lcm(a, b) { return compact(N.assertBigIntSize(N.lcm(integer(a, 'a'), integer(b, 'b')))); }
function validatePair(n, k, name) {
  n = integer(n, 'n'); k = integer(k, 'k');
  if (n < 0n || k < 0n || k > n) throw new ZError(`${name} membutuhkan integer dengan 0 ≤ k ≤ n`);
  return [n, k];
}
function combinations(n, k) {
  [n, k] = validatePair(n, k, 'Kombinasi');
  const count = k > n - k ? n - k : k;
  const limit = BigInt(config.get().limits.bigIntFactorial);
  if (count > limit) throw new ZError(`Jumlah langkah kombinasi melewati batas konfigurasi (${limit})`);
  let result = 1n;
  for (let i = 1n; i <= count; i++) result = N.assertBigIntSize((result * (n - count + i)) / i);
  return compact(result);
}
function permutations(n, k) {
  [n, k] = validatePair(n, k, 'Permutasi');
  const limit = BigInt(config.get().limits.bigIntFactorial);
  if (k > limit) throw new ZError(`Jumlah langkah permutasi melewati batas konfigurasi (${limit})`);
  let result = 1n;
  for (let i = 0n; i < k; i++) result = N.assertBigIntSize(result * (n - i));
  return compact(result);
}
module.exports = { integer, compact, parseIntegers, parsePair, gcd, lcm, combinations, permutations };
