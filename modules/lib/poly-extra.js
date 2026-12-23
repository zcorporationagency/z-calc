'use strict';
/** Akar real & kompleks polinomial (koefisien naik: c[0] + c[1]x + …), dan pertidaksamaan satu variabel. */
const { ZError } = require('../../utils/guard');
const fmt = require('../../utils/format');
const Poly = require('../../core/engines/polynomial');

const show = (v) => fmt.num(Math.abs(v) < 1e-10 ? 0 : +v.toPrecision(10));

/** Akar real: dipisahkan oleh titik kritis (akar turunan), lalu biseksi. Akar rangkap ikut tertangkap. */
function realRoots(c) {
  const degree = c.length - 1;
  if (degree < 1) return [];
  if (degree === 1) return [-c[0] / c[1]];
  const bound = 1 + Math.max(...c.slice(0, -1).map((v) => Math.abs(v / c[degree])));
  const points = [-bound, ...realRoots(Poly.derivative(c)), bound];
  const f = (x) => Poly.evaluate(c, x);
  const zero = (x) => Math.abs(f(x)) <= 1e-9 * c.reduce((s, v, i) => s + Math.abs(v * x ** i), 0);
  const roots = [];
  for (let i = 0; i < points.length; i++) {
    if (zero(points[i])) roots.push(points[i]);
    if (i === points.length - 1 || zero(points[i]) || zero(points[i + 1]) || f(points[i]) * f(points[i + 1]) > 0) continue;
    let l = points[i], r = points[i + 1];
    for (let k = 0; k < 200; k++) { const m = (l + r) / 2; if (f(l) * f(m) <= 0) r = m; else l = m; }
    roots.push((l + r) / 2);
  }
  return roots.filter((x, i) => !i || Math.abs(x - roots[i - 1]) > 1e-7);
}

/** Semua akar kompleks (Durand–Kerner). Mengembalikan null bila tidak konvergen. */
function complexRoots(c) {
  const degree = c.length - 1, a = c.map((v) => v / c[degree]);
  const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  let z = Array.from({ length: degree }, (_, i) => [Math.cos(2 * Math.PI * i / degree + 0.4) * 1.3, Math.sin(2 * Math.PI * i / degree + 0.4) * 1.3]);
  for (let iter = 0; iter < 500; iter++) {
    let worst = 0;
    z = z.map((x, i) => {
      let p = [1, 0];
      for (let k = degree - 1; k >= 0; k--) { p = mul(p, x); p[0] += a[k]; }
      let d = [1, 0];
      z.forEach((y, j) => { if (i !== j) d = mul(d, [x[0] - y[0], x[1] - y[1]]); });
      const m = d[0] * d[0] + d[1] * d[1] || 1e-30, step = mul(p, [d[0] / m, -d[1] / m]);
      worst = Math.max(worst, Math.hypot(...step));
      return [x[0] - step[0], x[1] - step[1]];
    });
    if (worst < 1e-12) return z;
  }
  return null;
}

function inequality(c, op, v) {
  const roots = c.length > 1 ? realRoots(c) : [];
  const strict = op === '<' || op === '>', greater = op[0] === '>';
  const ok = (x) => (greater ? Poly.evaluate(c, x) > 0 : Poly.evaluate(c, x) < 0);
  const edges = [-Infinity, ...roots, Infinity], parts = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const [l, r] = [edges[i], edges[i + 1]];
    const probe = l === -Infinity ? (r === Infinity ? 0 : r - 1) : r === Infinity ? l + 1 : (l + r) / 2;
    if (!ok(probe)) continue;
    const prev = parts[parts.length - 1];
    if (!strict && prev && prev[1] === l) prev[1] = r; else parts.push([l, r]);
  }
  if (!strict) for (const x of roots) if (!parts.some(([l, r]) => x >= l && x <= r)) parts.push([x, x]);
  parts.sort((p, q) => p[0] - q[0]);
  const lt = strict ? '<' : '≤', gt = strict ? '>' : '≥';
  const text = !parts.length ? 'tidak ada solusi' : parts.map(([l, r]) => (l === -Infinity && r === Infinity ? `semua ${v} real`
    : l === r ? `${v} = ${show(l)}` : l === -Infinity ? `${v} ${lt} ${show(r)}` : r === Infinity ? `${v} ${gt} ${show(l)}` : `${show(l)} ${lt} ${v} ${lt} ${show(r)}`)).join(' atau ');
  return { text, roots };
}

function toCoefficients(text, variable) {
  const P = require('../../core/expr-parser');
  const S = require('../../core/engines/symbolic');
  let ast;
  try { ast = S.parse(text.trim()); } catch (e) { throw new ZError('Saya belum paham bentuk ini', 'Contoh: x^2>4  atau  |x-2|=5'); }
  return Poly.toCoefficients(ast, variable);
}

module.exports = { realRoots, complexRoots, inequality, toCoefficients, show };
