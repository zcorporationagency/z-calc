'use strict';

const P = require('../expr-parser');
const E = require('../expression-evaluator');
const config = require('../../config');
const policy = require('../precision/precision_policy');
const { ZError } = require('../../utils/guard');

function finite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ZError(`${label} tidak menghasilkan bilangan finite`);
  return value;
}
function expressionFunction(expression, variables) {
  const ast = typeof expression === 'string' ? P.parse(expression) : expression;
  return (...values) => {
    const scope = {};
    variables.forEach((name, i) => { scope[name] = values[i]; });
    return finite(E.evaluate(ast, { variables: scope }), 'Evaluasi fungsi');
  };
}

// Adaptive Simpson quadrature with an explicit recursion/evaluation budget.
function adaptiveSimpson(expression, a, b, options = {}) {
  if (![a, b].every(Number.isFinite)) throw new ZError('Batas integral harus finite');
  const variable = options.variable === undefined ? 'x' : options.variable;
  if (typeof variable !== 'string' || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(variable)) throw new ZError('Nama variabel integral tidak valid');
  const maxDepth = options.maxDepth === undefined ? 20 : options.maxDepth;
  if (options.tolerance !== undefined && (!(options.tolerance > 0) || !Number.isFinite(options.tolerance))) throw new ZError('Toleransi harus positif dan finite');
  if (!Number.isInteger(maxDepth) || maxDepth < 1 || maxDepth > 30) throw new ZError('maxDepth harus 1..30');
  if (a === b) return { value: 0, estimatedError: 0, evaluations: 0, converged: true };
  const f = expressionFunction(expression, [variable]);
  let evaluations = 0;
  const evalAt = x => {
    if (++evaluations > config.get().precision.maxIterations * 8) throw new ZError('Batas evaluasi integral adaptif tercapai');
    return f(x);
  };
  const simpson = (lo, hi, flo, fmid, fhi) => (hi - lo) * (flo + 4 * fmid + fhi) / 6;
  const count = policy.POLICY.integral.panels;
  const width = (b - a) / count;
  const panels = [];
  let left = a, fleft = evalAt(a), scale = 0;
  for (let i = 1; i <= count; i++) {
    const right = i === count ? b : a + i * width;
    const fmid = evalAt((left + right) / 2), fright = evalAt(right);
    panels.push([left, right, fleft, fmid, fright]);
    scale += Math.abs(right - left) * (Math.abs(fleft) + 4 * Math.abs(fmid) + Math.abs(fright)) / 6;
    left = right; fleft = fright;
  }
  const tolerance = policy.integralTolerance(scale, options.tolerance);
  function recurse(lo, hi, flo, fmid, fhi, estimate, tol, depth) {
    const m = (lo + hi) / 2, lm = (lo + m) / 2, rm = (m + hi) / 2;
    const flm = evalAt(lm), frm = evalAt(rm);
    const left = simpson(lo, m, flo, flm, fmid);
    const right = simpson(m, hi, fmid, frm, fhi);
    const delta = left + right - estimate;
    if (Math.abs(delta) <= 15 * tol) return { value: left + right + delta / 15, error: Math.abs(delta) / 15, converged: true };
    if (depth <= 0) return { value: left + right + delta / 15, error: Math.abs(delta) / 15, converged: false };
    const l = recurse(lo, m, flo, flm, fmid, left, tol / 2, depth - 1);
    const r = recurse(m, hi, fmid, frm, fhi, right, tol / 2, depth - 1);
    return { value: l.value + r.value, error: l.error + r.error, converged: l.converged && r.converged };
  }
  const result = { value: 0, error: 0, converged: true };
  for (const [lo, hi, flo, fmid, fhi] of panels) {
    const part = recurse(lo, hi, flo, fmid, fhi, simpson(lo, hi, flo, fmid, fhi), tolerance / count, maxDepth);
    result.value += part.value;
    result.error += part.error;
    result.converged = result.converged && part.converged;
  }
  // Titik berturunan tak hingga (mis. sqrt di 0): yang dinilai adalah total galat terhadap toleransi.
  result.converged = result.converged || result.error <= tolerance;
  return { value: finite(result.value, 'Integral'), estimatedError: result.error, evaluations, converged: result.converged };
}

function bisection(expression, a, b, options = {}) {
  if (![a, b].every(Number.isFinite) || a === b) throw new ZError('Interval akar harus memiliki dua batas finite yang berbeda');
  const tolerance = options.tolerance === undefined ? config.get().precision.tolerance : options.tolerance;
  const maxIterations = options.maxIterations === undefined ? config.get().precision.maxIterations : options.maxIterations;
  if (!(tolerance > 0) || !Number.isFinite(tolerance) || !Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > config.get().precision.maxIterations) throw new ZError('Parameter toleransi/iterasi akar tidak valid');
  const f = expressionFunction(expression, ['x']);
  let lo = Math.min(a, b), hi = Math.max(a, b), flo = f(lo), fhi = f(hi);
  if (flo === 0) return { root: lo, residual: 0, iterations: 0, converged: true };
  if (fhi === 0) return { root: hi, residual: 0, iterations: 0, converged: true };
  if (Math.sign(flo) === Math.sign(fhi)) throw new ZError('Metode bisection memerlukan f(a) dan f(b) berlainan tanda');
  let mid = lo, fm = flo;
  for (let i = 1; i <= maxIterations; i++) {
    mid = lo + (hi - lo) / 2;
    fm = f(mid);
    if (fm === 0 || Math.abs(hi - lo) / 2 <= tolerance) return { root: mid, residual: Math.abs(fm), iterations: i, converged: true };
    if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else { hi = mid; fhi = fm; }
  }
  return { root: mid, residual: Math.abs(fm), iterations: maxIterations, converged: false };
}

function solveIVP(expression, options = {}) {
  const { x0, y0, x1 } = options;
  const steps = options.steps === undefined ? 100 : options.steps;
  const method = String(options.method || 'rk4').toLowerCase();
  if (![x0, y0, x1].every(Number.isFinite) || x0 === x1) throw new ZError('x0, y0, x1 harus finite dan x0 berbeda dari x1');
  if (!Number.isInteger(steps) || steps < 1 || steps > config.get().precision.maxIterations) throw new ZError(`steps harus 1..${config.get().precision.maxIterations}`);
  if (!['euler', 'rk4'].includes(method)) throw new ZError('Metode ODE yang tersedia: euler, rk4');
  const f = expressionFunction(expression, ['x', 'y']);
  const h = (x1 - x0) / steps;
  let x = x0, y = y0;
  const points = [{ x, y }];
  for (let i = 0; i < steps; i++) {
    if (method === 'euler') y += h * f(x, y);
    else {
      const k1 = f(x, y);
      const k2 = f(x + h / 2, y + h * k1 / 2);
      const k3 = f(x + h / 2, y + h * k2 / 2);
      const k4 = f(x + h, y + h * k3);
      y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    }
    x = i === steps - 1 ? x1 : x0 + (i + 1) * h;
    finite(y, 'Solusi ODE');
    points.push({ x, y });
  }
  return { method, steps, points, result: y };
}

module.exports = { adaptiveSimpson, bisection, solveIVP };
