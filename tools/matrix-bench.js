'use strict';
/** Benchmark matriks deterministik: galat solve (Hilbert & acak), SVD, least squares. */
const M = require('../core/engines/matrix');
const { toFraction, toNumber } = require('../core/precision/unit_factors');
/** Solusi eksak sistem yang tersimpan (Gauss-Jordan pecahan) sebagai pembanding. */
function exactSolve(A, b) {
  const G = A.map((row, i) => [...row, b[i]].map(toFraction));
  G.forEach((_, k) => G.forEach((row, i) => {
    if (i === k) return;
    const f = row[k].div(G[k][k]);
    G[i] = row.map((v, j) => v.sub(f.mul(G[k][j])));
  }));
  return G.map((row, i) => toNumber(row[A.length].div(row[i])));
}
let seed = 7;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
const hilbert = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => 1 / (i + j + 1)));
const dense = (r, c) => Array.from({ length: r }, () => Array.from({ length: c }, random));
const rhs = A => A.map(row => row.reduce((s, v) => s + v, 0)); // untuk lstsq, solusinya ≈ semua 1
function time(name, fn) {
  const start = performance.now();
  let info;
  try { info = fn(); } catch (error) { info = `ditolak: ${error.message}`; }
  console.log(`${name.padEnd(18)} ${(performance.now() - start).toFixed(1).padStart(8)} ms  ${info}`);
}
const error = x => Math.max(...x.map(v => Math.abs(v - 1))).toExponential(2);
for (const [name, A] of [['hilbert-6', hilbert(6)], ['hilbert-9', hilbert(9)], ['acak-20', dense(20, 20)], ['acak-30', dense(30, 30)]]) {
  const b = rhs(A), ref = exactSolve(A, b); // pembanding dihitung di luar pengukuran waktu
  time(`solve ${name}`, () => `galat maks ${Math.max(...M.solve(A, b).map((v, i) => Math.abs(v - ref[i]))).toExponential(2)}`);
  time(`svd ${name}`, () => `cond2 ${M.svd(A).conditionNumber.toExponential(2)}`);
}
const tall = dense(30, 8);
time('lstsq 30x8', () => `galat maks ${error(M.leastSquares(tall, rhs(tall)).solution)}`);
