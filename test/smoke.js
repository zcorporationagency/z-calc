'use strict';
/** Smoke test: node test/smoke.js — memverifikasi sintaks yang diwajibkan spesifikasi. */
const router = require('../core/router');
const evaluator = require('../core/evaluator');

const ctx = evaluator.createContext({ registry: router.loadModules(), unicode: true });
const num = (v) => (typeof v === 'number' ? v : NaN);
const CASES = [
  ['5 * 3', 15], ['5 × 3', 15], ['5 x 3', 15], ['5(3)', 15], ['(5)(3)', 15], ['5·3', 15],
  ['10 / 2', 5], ['10 ÷ 2', 5], ['10 : 2', 5], ['2^10', 1024], ['2**10', 1024], ['2 pangkat 10', 1024],
  ['√16', 4], ['sqrt(16)', 4], ['akar(16)', 4], ['akar pangkat 2 dari 16', 4], ['∛27', 3], ['cbrt(27)', 3],
  ['akar pangkat 3 dari 27', 3], ['√(9+16)', 5], ['√√16', 2], ['(2+3)×4', 20], ['((2+3)×(4-1))/2', 7.5],
  ['2+3*4', 14], ['π', Math.PI], ['2 pi', 2 * Math.PI], ['e', Math.E],
  ['sin 30', 0.5], ['cos 60', 0.5], ['tan 45', 1], ['asin 0.5', 30], ['sin(1 rad)', Math.sin(1)],
  ['log 100', 2], ['ln e', 1], ['log2 8', 3], ['log10 1000', 3], ['log basis 2 dari 8', 3], ['abs(-5)', 5], ['round(2.567)', 3], ['floor(2.9)', 2], ['ceil(2.1)', 3],
  ['5!', 120], ['20% dari 150', 30], ['10 mod 3', 1],
  ['volume balok p=10 l=5 t=3', 150], ['V balok(10,5,3)', 150], ['hitung volume balok panjang 10 lebar 5 tinggi 3', 150],
  ['luas lingkaran r=7', Math.PI * 49], ['keliling persegi s=5', 20], ['luas persegi panjang 10 5', 50], ['luas segitiga alas 10 tinggi 5', 25],
  ['volume bola r=7', (4 / 3) * Math.PI * 343], ['luas permukaan kubus s=2', 24], ['volume tabung r=7 t=10', Math.PI * 490],
  ['mean 1,2,3,4', 2.5], ['rata-rata dari 5 10 15', 10], ['median 3 1 2', 2],
  ['5 km ke m', 5000], ['100 F ke C', ((100 - 32) * 5) / 9], ['90 derajat ke rad', Math.PI / 2],
  ['2x+3=7', 2], ['x^2-5x+6=0', 3], ['2x+y=5; x-y=1', 2],
  ['det [[1,2],[3,4]]', -2], ['volume bola r=7 lalu dibagi 2', ((4 / 3) * Math.PI * 343) / 2],
];
const TEXT = [
  ['turunan x^2 + 3x', '2x + 3'], ['d/dx (x^3)', '3x²'], ['integral 2x dx', 'x² + C'],
  ['[[1,2],[3,4]] + [[5,6],[7,8]]', '6'], ['integral 0 sampai 2 x^2 dx', null],
];
const ERR = ['1/0', 'sqrt(-4)', 'xyz foo', '((2+3', 'log(-1)', 'tan 90', 'hitung sesuatu'];
let fail = 0;
const bad = (m) => { fail++; console.log('✗ ' + m); };
for (const [inp, exp] of CASES) {
  try {
    const r = evaluator.execute(inp, ctx).final;
    if (!(Math.abs(num(r.result) - exp) <= 1e-6 * Math.max(1, Math.abs(exp)))) bad(`${inp} → ${r.result} (harap ${exp})`);
  } catch (e) { bad(`${inp} → ERROR ${e.message}`); }
}
for (const [inp, exp] of TEXT) {
  try {
    const r = evaluator.execute(inp, ctx).final, t = (r.resultLines || [String(r.result)]).join('\n');
    if (exp && !t.includes(exp)) bad(`${inp} → ${t} (harap memuat ${exp})`);
  } catch (e) { bad(`${inp} → ERROR ${e.message}`); }
}
for (const inp of ERR) {
  try { evaluator.execute(inp, ctx); bad(`${inp} harusnya error`); } catch (e) { if (!e.isZ) bad(`${inp} → error mentah: ${e.message}`); }
}
console.log(fail ? `\n${fail} gagal` : `\nSemua ${CASES.length + TEXT.length + ERR.length} tes lulus ✓`);
process.exit(fail ? 1 : 0);
