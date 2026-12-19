'use strict';
/** Aljabar: persamaan linear, kuadrat (termasuk akar kompleks), dan sistem persamaan linear 2–3 variabel. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const P = require('../core/parser');

const n = (v) => fmt.num(Math.abs(v) < 1e-12 ? 0 : v);
const pn = (v) => (v < 0 ? `(${n(v)})` : n(v));
const near = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const OPT = { split: true, mulX: false, strip: false };

function vars(ast) {
  const s = new Set();
  P.walk(ast, (x) => { if (x.type === 'var' && x.name !== 'ans') s.add(x.name); });
  return s;
}

/** Akar numerik: pindai selang, lalu bagi-dua pada tiap perubahan tanda. Untuk derajat ≥ 3 dan bentuk non-polinomial. */
function numericRoots(F, lo, hi) {
  const steps = 40000, h = (hi - lo) / steps, roots = [];
  const safe = (x) => { try { const y = F(x); return Number.isFinite(y) ? y : NaN; } catch { return NaN; } };
  const samples = new Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const x = lo + i * h;
    samples[i] = { x, y: safe(x) };
  }
  // First isolate roots with sign changes using bisection.
  for (let i = 0; i < steps; i++) {
    const { x: x0, y: y0 } = samples[i], { x: x1, y: y1 } = samples[i + 1];
    if (y0 === 0) roots.push(x0);
    else if (Number.isFinite(y0) && Number.isFinite(y1) && y0 * y1 < 0) {
      let a = x0, b = x1, fa = y0;
      for (let k = 0; k < 100; k++) { const m = (a + b) / 2, fm = safe(m); if (!Number.isFinite(fm)) break; if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
      const r = (a + b) / 2;
      if (Math.abs(safe(r)) < 1e-6) roots.push(r);
    }
  }
  // A repeated/even-multiplicity root touches zero without changing sign.
  // Refine local minima of |f(x)| and accept only near-zero minima relative to
  // the neighboring samples; this is a candidate finder, not a completeness proof.
  const golden = (a, b) => {
    const ratio = (Math.sqrt(5) - 1) / 2;
    let c = b - ratio * (b - a), d = a + ratio * (b - a);
    let fc = Math.abs(safe(c)), fd = Math.abs(safe(d));
    for (let k = 0; k < 80; k++) {
      if (fc <= fd) { b = d; d = c; fd = fc; c = b - ratio * (b - a); fc = Math.abs(safe(c)); }
      else { a = c; c = d; fc = fd; d = a + ratio * (b - a); fd = Math.abs(safe(d)); }
    }
    const x = (a + b) / 2;
    return { x, residual: Math.abs(safe(x)) };
  };
  for (let i = 1; i < steps; i++) {
    const before = samples[i - 1], current = samples[i], after = samples[i + 1];
    if (![before.y, current.y, after.y].every(Number.isFinite)) continue;
    const a0 = Math.abs(before.y), a1 = Math.abs(current.y), a2 = Math.abs(after.y);
    if (a1 >= a0 || a1 >= a2 || before.y * after.y < 0) continue;
    const candidate = golden(before.x, after.x);
    const localScale = Math.max(a0, a2, Number.MIN_VALUE);
    if (candidate.residual <= Math.max(Number.MIN_VALUE, localScale * 1e-10)) roots.push(candidate.x);
  }
  const snapped = roots.map((r) => (Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r) : parseFloat(r.toPrecision(12)))).sort((a, b) => a - b);
  const unique = [];
  for (const candidate of snapped) {
    const previous = unique.at(-1);
    const duplicateTolerance = 1e-7 * Math.max(1, Math.abs(candidate), Math.abs(previous ?? 0));
    if (previous === undefined || Math.abs(candidate - previous) > duplicateTolerance) unique.push(candidate);
    else if (Math.abs(safe(candidate)) < Math.abs(safe(previous))) unique[unique.length - 1] = candidate;
  }
  return unique;
}

function numericSolve(F, v, text) {
  const trig = /\b(?:sin|cos|tan)\b/i.test(text);
  const [lo, hi] = trig ? [0, 360] : [-100, 100];
  const roots = numericRoots(F, lo, hi);
  if (!roots.length) throw new ZError(`Tidak ditemukan akar real pada selang [${lo}, ${hi}]`, 'Persamaan mungkin tidak punya akar real, atau akarnya di luar selang');
  const sub = (i) => '₀₁₂₃₄₅₆₇₈₉'[i + 1] || String(i + 1);
  return {
    formula: 'f(x) = 0 dicari numerik: isolasi perubahan tanda dan kandidat titik singgung, lalu perhalus akar',
    steps: [`Selang pencarian: [${lo}, ${hi}]${trig ? ' (sudut dalam derajat, satu putaran)' : ''}`, `Ditemukan ${roots.length} kandidat akar real`, 'Pencarian numerik tidak menjamin kelengkapan seluruh akar untuk fungsi umum/derajat tinggi'],
    result: roots[0], resultLines: roots.map((r, i) => `${v}${roots.length > 1 ? sub(i) : ''} = ${n(r)}`), label: v,
    notes: trig ? ['Fungsi trigonometri berulang tiap 360°; hanya akar pada 0°–360° yang ditampilkan'] : undefined,
  };
}

function single(f, v, ctx, text = '') {
  const F = (x) => f({ [v]: x });
  const c = F(0), a = (F(1) + F(-1)) / 2 - c, b = (F(1) - F(-1)) / 2;
  if (!near(F(2), 4 * a + 2 * b + c) || !near(F(3), 9 * a + 3 * b + c)) return numericSolve(F, v, text);
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return { formula: 'bx + c = 0', steps: [Math.abs(c) < 1e-12 ? 'Identitas 0 = 0' : `${n(c)} = 0 (mustahil)`], result: Math.abs(c) < 1e-12 ? 'tak hingga solusi' : 'tidak ada solusi' };
    const x = -c / b;
    return {
      formula: `${v} = −c / b`, subst: `${n(b)}${v} ${c < 0 ? '−' : '+'} ${n(Math.abs(c))} = 0`,
      steps: [`${n(b)}${v} = ${n(-c)}`, `${v} = ${n(-c)} ÷ ${n(b)} = ${n(x)}`], result: x, label: v,
    };
  }
  const D = b * b - 4 * a * c, fm = ctx.t(`${v} = (−b ± √D) / 2a,  D = b² − 4ac`);
  const base = [`a = ${n(a)},  b = ${n(b)},  c = ${n(c)}`, `D = b² − 4ac = ${pn(b)}² − 4×${pn(a)}×${pn(c)} = ${n(D)}`];
  const subst = `${n(a)}${v}² ${b < 0 ? '−' : '+'} ${n(Math.abs(b))}${v} ${c < 0 ? '−' : '+'} ${n(Math.abs(c))} = 0`;
  if (Math.abs(D) < 1e-12) {
    const x = -b / (2 * a);
    return { formula: fm, subst, steps: [...base, 'D = 0 → satu akar kembar', `${v} = −b / 2a = ${n(-b)} ÷ ${n(2 * a)} = ${n(x)}`], result: x, label: v };
  }
  if (D > 0) {
    const s = Math.sqrt(D), x1 = (-b + s) / (2 * a), x2 = (-b - s) / (2 * a);
    return {
      formula: fm, subst, steps: [...base, `D > 0 → dua akar real berbeda, √D = ${n(s)}`, `${v}₁ = (${n(-b)} + ${n(s)}) ÷ ${n(2 * a)} = ${n(x1)}`, `${v}₂ = (${n(-b)} − ${n(s)}) ÷ ${n(2 * a)} = ${n(x2)}`],
      result: x1, resultLines: [`${v}₁ = ${n(x1)}`, `${v}₂ = ${n(x2)}`],
    };
  }
  const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * Math.abs(a));
  return { formula: fm, subst, steps: [...base, 'D < 0 → dua akar kompleks sekawan', `${v} = ${n(re)} ± ${n(im)}i`], result: `${v} = ${n(re)} ± ${n(im)}i` };
}

function system(fs, names, ctx) {
  const N = names.length, at = (f, p) => f(Object.fromEntries(names.map((k, i) => [k, p[i]])));
  const Z = names.map(() => 0);
  const M = fs.map((f) => {
    const c0 = at(f, Z), co = names.map((_, j) => at(f, Z.map((__, i) => (i === j ? 1 : 0))) - c0);
    const probe = names.map((_, i) => i + 2);
    if (!near(at(f, probe), c0 + co.reduce((s, x, i) => s + x * probe[i], 0))) throw new ZError('Sistem harus linear', 'Contoh: 2x+y=5; x-y=1');
    return [...co, -c0];
  });
  const show = (r) => r.slice(0, N).map((c, i) => `${n(c)}${names[i]}`).join(' + ').replace(/\+ -/g, '− ') + ` = ${n(r[N])}`;
  const st = M.map((r) => 'Persamaan: ' + show(r));
  let sol;
  if (N === 2) {
    const [[a1, b1, c1], [a2, b2, c2]] = M, D = a1 * b2 - a2 * b1;
    if (Math.abs(D) < 1e-12) throw new ZError('Sistem tidak punya solusi tunggal', 'Determinan = 0 (garis sejajar atau berimpit)');
    const Dx = c1 * b2 - c2 * b1, Dy = a1 * c2 - a2 * c1;
    st.push(`Cramer: D = a₁b₂ − a₂b₁ = ${n(D)}`, `D${names[0]} = ${n(Dx)},  D${names[1]} = ${n(Dy)}`);
    sol = [Dx / D, Dy / D];
    st.push(`${names[0]} = ${n(Dx)} ÷ ${n(D)} = ${n(sol[0])}`, `${names[1]} = ${n(Dy)} ÷ ${n(D)} = ${n(sol[1])}`);
  } else {
    const a = M.map((r) => r.slice());
    for (let i = 0; i < N; i++) {
      let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
      if (Math.abs(a[p][i]) < 1e-12) throw new ZError('Sistem tidak punya solusi tunggal');
      [a[p], a[i]] = [a[i], a[p]]; const pv = a[i][i]; a[i] = a[i].map((x) => x / pv);
      for (let r = 0; r < N; r++) if (r !== i) { const f = a[r][i]; a[r] = a[r].map((x, c) => x - f * a[i][c]); }
    }
    st.push('Eliminasi Gauss-Jordan pada matriks augmented → bentuk eselon tereduksi');
    sol = a.map((r) => r[N]);
  }
  return { formula: ctx.t(N === 2 ? 'x = Dx / D,  y = Dy / D (aturan Cramer)' : 'Eliminasi Gauss-Jordan'), subst: `${N} persamaan, ${N} variabel (${names.join(', ')})`, substLabel: 'Sistem', steps: st.map(ctx.t), result: sol[0], resultLines: names.map((k, i) => `${k} = ${n(sol[i])}`) };
}

module.exports = {
  name: 'aljabar',
  description: 'Persamaan linear, kuadrat (akar real/kompleks), sistem persamaan linear 2–3 variabel',
  keywords: ['selesaikan', 'persamaan', 'persamaan linear', 'persamaan kuadrat', 'sistem persamaan', 'system of equations', 'simultaneous equations', 'system', 'diskriminan', 'aljabar', 'tentukan nilai'],
  patterns: [{ re: /\b(?:system\s+of\s+equations|simultaneous\s+equations|system)\b/i, w: 14 }, { re: /^(?=[^=]*=[^=]*$)(?=.*\b[xyz]\b)(?:\s|[\d.+\-*/^()=xyz]|\b(?:sin|cos|tan|ln|log|exp|sqrt|abs)\b)+$/i, w: 12 },
    { re: /^(?=.*=)(?=.*[xyz])[\dxyz+\-*/^().\s=×÷]+$/i, w: 8 },
    { re: /=.*[;,&].*=|=.*\bdan\b.*=/i, w: 3 },
    { re: /\b(?:selesaikan|carilah?|tentukan)\b.*=/i, w: 6 },
  ],
  formulas: { linear: 'ax + b = 0 → x = −b/a', kuadrat: 'x = (−b ± √(b²−4ac)) / 2a', diskriminan: 'D = b² − 4ac', cramer: 'x = Dx/D, y = Dy/D' },
  note: 'Persamaan linear, kuadrat, dan sistem',
  solve(input, ctx) {
    const withoutCommand = input.replace(/^\s*(?:selesaikan|tentukan|carilah?|hitung|solve|cari)\s+(?:nilai\s+)?(?:persamaan\s+(?:linear|kuadrat)?\s*)?/i, '').replace(/^persamaan\s+(?:linear|kuadrat)?\s*/i, '');
    const s = withoutCommand.replace(/^\s*(?:(?:sistem(?:\s+persamaan)?)|(?:system(?:\s+of\s+equations)?)|(?:simultaneous\s+equations))\s+(?=[\s\S]*=)/i, '');
    const eqs = s.split(/\s*(?:;|&|\bdan\b|,(?=[^()]*(?:=|$)))\s*/i).filter((x) => x.trim());
    const fs = [], all = new Set();
    for (const e of eqs) {
      const [L, R = '0', ...extra] = e.split('=');
      if (extra.length) throw new ZError('Satu persamaan hanya boleh punya satu tanda "="');
      const l = ctx.parse(L, OPT), r = ctx.parse(R, OPT);
      vars(l).forEach((v) => all.add(v)); vars(r).forEach((v) => all.add(v));
      fs.push((vals) => ctx.evalAst(l, vals) - ctx.evalAst(r, vals));
    }
    const names = [...all].sort();
    if (!names.length) throw new ZError('Tidak ada variabel pada persamaan', 'Contoh: 2x+3=7');
    if (fs.length !== names.length) throw new ZError(`Jumlah persamaan (${fs.length}) ≠ jumlah variabel (${names.length})`, 'Butuh persamaan sebanyak variabelnya');
    if (names.length > 3) throw new ZError('Maksimal 3 variabel');
    if (names.length === 1) {
      const r = single(fs[0], names[0], ctx, eqs[0]);
      return { ...r, formula: ctx.t(r.formula), steps: r.steps.map(ctx.t), subst: r.subst && ctx.t(r.subst), substLabel: 'Bentuk baku', notes: [...(r.notes || []), `Persamaan: ${eqs[0].trim()}`] };
    }
    return system(fs, names, ctx);
  },
};
