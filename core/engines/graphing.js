'use strict';

const E = require('../expression-evaluator');
const P = require('../expr-parser');
const Numeric = require('./numeric');
const config = require('../../config');
const Calculus = require('./calculus');
const PolynomialCompleteness = require('./polynomial_completeness');
const { ZError } = require('../../utils/guard');

const DEFAULT_DOMAIN = Object.freeze({ min: -10, max: 10 });
const DEFAULT_ROOT_TOLERANCE = require('../precision/precision_policy').POLICY.root.tolerance;

function validateDomain(domain = DEFAULT_DOMAIN) {
  if (!domain || !Number.isFinite(domain.min) || !Number.isFinite(domain.max) || !(domain.max > domain.min) || !Number.isFinite(domain.max - domain.min)) {
    throw new ZError('Domain x harus berupa dua bilangan finite dengan nilai maksimum lebih besar dari minimum');
  }
  return { min: domain.min, max: domain.max };
}

function validateCount(count) {
  if (!Number.isInteger(count) || count < 2 || count > config.get().limits.graphSamples) {
    throw new ZError(`Jumlah sampel harus berupa integer antara 2 dan ${config.get().limits.graphSamples}`);
  }
  return count;
}

function compile(expr) {
  return typeof expr === 'string' ? P.parse(expr) : expr;
}

function evaluate(ast, x) {
  try {
    const value = E.evaluate(ast, { variables: { x }, angle: 'rad' });
    const numeric = value instanceof Numeric.Decimal || typeof value === 'bigint' ? Number(value.toString()) : value;
    return typeof numeric === 'number' && Number.isFinite(numeric) ? numeric : null;
  } catch {
    return null;
  }
}

function sample(expr, domain = DEFAULT_DOMAIN, count = 81) {
  domain = validateDomain(domain);
  validateCount(count);
  const ast = compile(expr);
  const points = [];
  for (let i = 0; i < count; i++) {
    const x = domain.min + (domain.max - domain.min) * i / (count - 1);
    points.push({ x, y: evaluate(ast, x) });
  }
  return points;
}

function bisect(fn, left, right, fLeft, fRight, tolerance, maxIterations) {
  if (fLeft === 0) return left;
  if (fRight === 0) return right;
  if (!Number.isFinite(fLeft) || !Number.isFinite(fRight) || Math.sign(fLeft) === Math.sign(fRight)) return null;

  let a = left, b = right, fa = fLeft;
  const initialScale = Math.max(Math.abs(fLeft), Math.abs(fRight), Number.MIN_VALUE);
  for (let i = 0; i < maxIterations; i++) {
    const middle = a + (b - a) / 2;
    const fm = fn(middle);
    if (!Number.isFinite(fm)) return null;
    if (fm === 0) return middle;
    if (Math.abs(b - a) <= tolerance * Math.max(1, Math.abs(middle))) {
      // A sign change across a pole is not a root. Reject candidates whose
      // residual grows instead of approaching zero as the bracket contracts.
      return Math.abs(fm) <= Math.max(1e-12, initialScale * 1e-4) ? middle : null;
    }
    if (Math.sign(fm) === Math.sign(fa)) {
      a = middle;
      fa = fm;
    } else {
      b = middle;
    }
  }
  return a + (b - a) / 2;
}

function collectRoots(points, fn, options = {}) {
  const tolerance = options.tolerance ?? DEFAULT_ROOT_TOLERANCE;
  const maxIterations = options.maxIterations ?? 80;
  if (!(Number.isFinite(tolerance) && tolerance > 0 && tolerance < 1)) {
    throw new ZError('Toleransi akar harus finite dan berada di antara 0 dan 1');
  }
  if (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 256) {
    throw new ZError('Jumlah iterasi pencarian akar harus berupa integer antara 1 dan 256');
  }

  const roots = [];
  const add = (x, method) => {
    if (!Number.isFinite(x)) return;
    if (roots.some(root => Math.abs(root.x - x) <= tolerance * Math.max(1, Math.abs(x)) * 8)) return;
    roots.push({ x, method });
  };

  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    if (current.y === 0) add(current.x, 'sample-exact');
    if (i === 0) continue;
    const previous = points[i - 1];
    if (previous.y === null || current.y === null) continue;
    if (previous.y !== 0 && current.y !== 0 && Math.sign(previous.y) !== Math.sign(current.y)) {
      const root = bisect(fn, previous.x, current.x, previous.y, current.y, tolerance, maxIterations);
      if (root !== null) add(root, 'bisection');
    }
  }
  return roots.sort((a, b) => a.x - b.x);
}

function contiguousValidIntervals(points) {
  const intervals = [];
  let start = null, end = null, count = 0;
  const flush = () => {
    if (start !== null) intervals.push({ min: start, max: end, samples: count });
    start = null;
    end = null;
    count = 0;
  };
  for (const point of points) {
    if (point.y === null) {
      flush();
      continue;
    }
    if (start === null) start = point.x;
    end = point.x;
    count++;
  }
  flush();
  return intervals;
}

function findExtrema(points) {
  const extrema = [];
  for (let i = 1; i < points.length - 1; i++) {
    const left = points[i - 1], middle = points[i], right = points[i + 1];
    if ([left.y, middle.y, right.y].some(value => value === null)) continue;
    const isMaximum = middle.y > left.y && middle.y > right.y;
    const isMinimum = middle.y < left.y && middle.y < right.y;
    if (!isMaximum && !isMinimum) continue;

    // Parabolic interpolation improves the location estimate without claiming
    // an analytic extremum. The reported method remains explicitly numerical.
    const denominator = left.y - 2 * middle.y + right.y;
    const step = right.x - middle.x;
    let x = middle.x, y = middle.y;
    if (denominator !== 0 && Number.isFinite(denominator)) {
      const offset = 0.5 * (left.y - right.y) / denominator;
      if (Number.isFinite(offset) && Math.abs(offset) <= 1) {
        x = middle.x + offset * step;
        y = middle.y - ((left.y - right.y) ** 2) / (8 * denominator);
      }
    }
    extrema.push({ type: isMaximum ? 'maximum' : 'minimum', x, y, method: 'sampled-parabolic' });
  }
  return extrema;
}

function classifyCriticalPoints(roots, derivativeFn, secondDerivativeFn, functionFn, tolerance = 1e-7) {
  return roots.map(root => {
    const delta = Math.max(1e-6, Math.abs(root.x) * 1e-6);
    const leftSlope = derivativeFn(root.x - delta);
    const rightSlope = derivativeFn(root.x + delta);
    const second = secondDerivativeFn(root.x);
    let type = 'stationary';
    if (Number.isFinite(leftSlope) && Number.isFinite(rightSlope)) {
      if (leftSlope < -tolerance && rightSlope > tolerance) type = 'minimum';
      else if (leftSlope > tolerance && rightSlope < -tolerance) type = 'maximum';
      else if (leftSlope * rightSlope > 0) type = 'stationary-non-extremum';
    }
    return {
      x: root.x,
      y: functionFn(root.x),
      type,
      secondDerivative: Number.isFinite(second) ? second : null,
      method: root.method || 'numerical-derivative-root',
      ...(root.interval ? { interval: root.interval } : {}),
    };
  }).filter(item => Number.isFinite(item.y));
}

function splitIntervals(boundaries, derivativeFn, domain = null) {
  const sorted = [...new Set(boundaries.filter(Number.isFinite))].sort((a, b) => a - b);
  const edges = domain ? [domain.min, ...sorted.filter(x => x > domain.min && x < domain.max), domain.max]
    : [-Infinity, ...sorted, Infinity];
  const intervals = [];
  for (let index = 0; index < edges.length - 1; index++) {
    const left = edges[index], right = edges[index + 1];
    let probe;
    if (Number.isFinite(left) && Number.isFinite(right)) probe = left + (right - left) / 2;
    else if (!Number.isFinite(left)) probe = Number.isFinite(right) ? right - Math.max(1, Math.abs(right) + 1) : 0;
    else probe = left + Math.max(1, Math.abs(left) + 1);
    const slope = derivativeFn(probe);
    intervals.push({
      min: left, max: right,
      direction: Number.isFinite(slope) ? (slope > 0 ? 'increasing' : slope < 0 ? 'decreasing' : 'constant') : 'undetermined',
    });
  }
  return intervals;
}

function exactPolynomialAnalysis(ast, expr, domain, points, observedRange) {
  const polynomial = PolynomialCompleteness.analyzePolynomialExpression(ast);
  if (!polynomial || polynomial.degree < 0) return null;
  const derivativeAst = Calculus.derivative(ast, 'x').ast;
  const secondDerivativeAst = Calculus.derivative(derivativeAst, 'x').ast;
  const firstPolynomial = PolynomialCompleteness.analyzePolynomialExpression(derivativeAst);
  const secondPolynomial = PolynomialCompleteness.analyzePolynomialExpression(secondDerivativeAst);
  if (!firstPolynomial || !secondPolynomial) return null;
  const fn = x => evaluate(ast, x);
  const d1 = x => evaluate(derivativeAst, x);
  const d2 = x => evaluate(secondDerivativeAst, x);
  const inDomain = x => x >= domain.min - DEFAULT_ROOT_TOLERANCE && x <= domain.max + DEFAULT_ROOT_TOLERANCE;
  const roots = polynomial.roots.map((x, index) => ({ x, index }))
    .filter(item => inDomain(item.x)).map(({ x, index }) => ({
      x,
      method: polynomial.isolatingIntervals[index]?.exact ? 'exact-rational-sturm-root' : 'exact-rational-sturm-isolation',
      interval: polynomial.isolatingIntervals[index],
    }));
  const criticalRoots = firstPolynomial.roots.map((x, index) => ({ x, index }))
    .filter(item => inDomain(item.x)).map(({ x, index }) => ({
      x,
      method: firstPolynomial.isolatingIntervals[index]?.exact ? 'exact-rational-sturm-root' : 'exact-rational-sturm-isolation',
      interval: firstPolynomial.isolatingIntervals[index],
    }));
  const criticalPoints = classifyCriticalPoints(criticalRoots, d1, d2, fn);
  const extrema = criticalPoints.filter(item => item.type === 'minimum' || item.type === 'maximum').map(item => ({
    type: item.type, x: item.x, y: item.y, method: 'sturm-critical-point-classification', interval: item.interval,
  }));
  const inflectionPoints = secondPolynomial.roots.map((x, index) => ({ x, index })).filter(item => inDomain(item.x)).map(({ x, index }) => {
    const delta = Math.max(1e-5, Math.abs(x) * 1e-5);
    const left = d2(x - delta), right = d2(x + delta);
    if (!Number.isFinite(left) || !Number.isFinite(right) || left * right >= 0) return null;
    return { x, y: fn(x), method: 'sturm-second-derivative-root', interval: secondPolynomial.isolatingIntervals[index] };
  }).filter(Boolean);
  const monotonicIntervals = splitIntervals(criticalRoots.map(root => root.x), d1, domain);
  const concavityIntervals = splitIntervals(inflectionPoints.map(point => point.x), d2, domain).map(interval => ({
    ...interval,
    concavity: interval.direction === 'increasing' ? 'concave-up' : interval.direction === 'decreasing' ? 'concave-down' : 'undetermined',
  }));
  const degree = polynomial.degree;
  let globalRange;
  if (degree === 0) globalRange = { min: polynomial.coefficients[0], max: polynomial.coefficients[0], boundedBelow: true, boundedAbove: true };
  else if (degree % 2 === 1) globalRange = { min: null, max: null, boundedBelow: false, boundedAbove: false };
  else {
    const values = criticalPoints.map(point => point.y);
    if (!values.length) globalRange = { min: null, max: null, boundedBelow: false, boundedAbove: false };
    else if (polynomial.coefficients[degree] > 0) {
      globalRange = { min: Math.min(...values), max: null, boundedBelow: true, boundedAbove: false };
    } else {
      globalRange = { min: null, max: Math.max(...values), boundedBelow: false, boundedAbove: true };
    }
  }
  return {
    expression: typeof expr === 'string' ? expr : null,
    domain,
    observedRange,
    validIntervals: [{ min: domain.min, max: domain.max, samples: points.length }],
    roots,
    extrema,
    criticalPoints,
    inflectionPoints,
    monotonicIntervals,
    concavityIntervals,
    globalRange,
    points,
    method: 'exact-rational-sturm-polynomial-analysis',
    exactness: {
      polynomialCoefficients: 'exact-rational-source-parsing',
      rootCompleteness: 'exact-sturm-count-and-isolation',
      rootCoordinates: 'isolating-interval-midpoints-as-numbers',
      criticalPointClassification: 'derivative-roots-isolated-by-sturm',
    },
    analytic: { kind: 'polynomial', degree, coefficients: polynomial.coefficients, rootScope: 'all-distinct-real-roots' },
  };
}

function analyze(expr, options = {}) {
  const domain = validateDomain(options.domain || DEFAULT_DOMAIN);
  const count = validateCount(options.count ?? 201);
  const ast = compile(expr);
  const points = sample(ast, domain, count);
  const values = points.map(point => point.y).filter(Number.isFinite);
  if (!values.length) throw new ZError('Tidak ada titik finite pada domain analisis fungsi');
  const observedRange = { min: Math.min(...values), max: Math.max(...values) };
  const polynomial = exactPolynomialAnalysis(ast, expr, domain, points, observedRange);
  if (polynomial) return polynomial;

  const roots = collectRoots(points, x => evaluate(ast, x), options.rootOptions);
  let firstDerivative = null, secondDerivative = null;
  try { firstDerivative = Calculus.derivative(ast, 'x').ast; } catch { /* derivative rule unsupported */ }
  if (firstDerivative) {
    try { secondDerivative = Calculus.derivative(firstDerivative, 'x').ast; } catch { /* second derivative optional */ }
  }
  const derivativeFn = firstDerivative ? x => evaluate(firstDerivative, x) : () => null;
  const secondDerivativeFn = secondDerivative ? x => evaluate(secondDerivative, x) : () => null;
  let criticalRoots = [], inflectionPoints = [];
  if (firstDerivative) {
    const derivativePoints = sample(firstDerivative, domain, count);
    criticalRoots = collectRoots(derivativePoints, derivativeFn, options.rootOptions);
  }
  if (secondDerivative) {
    const secondPoints = sample(secondDerivative, domain, count);
    const roots2 = collectRoots(secondPoints, secondDerivativeFn, options.rootOptions);
    inflectionPoints = roots2.map(root => {
      const delta = Math.max(1e-5, Math.abs(root.x) * 1e-5);
      const left = secondDerivativeFn(root.x - delta), right = secondDerivativeFn(root.x + delta);
      if (!Number.isFinite(left) || !Number.isFinite(right) || left * right >= 0) return null;
      return { x: root.x, y: evaluate(ast, root.x), method: 'numerical-second-derivative-root' };
    }).filter(Boolean);
  }
  const criticalPoints = classifyCriticalPoints(criticalRoots, derivativeFn, secondDerivativeFn, x => evaluate(ast, x));
  const extrema = criticalPoints.filter(item => item.type === 'minimum' || item.type === 'maximum');
  return {
    expression: typeof expr === 'string' ? expr : null,
    domain,
    observedRange,
    validIntervals: contiguousValidIntervals(points),
    roots,
    extrema,
    criticalPoints,
    inflectionPoints,
    monotonicIntervals: firstDerivative ? splitIntervals(criticalRoots.map(root => root.x), derivativeFn, domain) : [],
    concavityIntervals: secondDerivative ? splitIntervals(
      collectRoots(sample(secondDerivative, domain, count), secondDerivativeFn, options.rootOptions).map(root => root.x),
      secondDerivativeFn, domain,
    ).map(interval => ({ ...interval, concavity: interval.direction === 'increasing' ? 'concave-up' : interval.direction === 'decreasing' ? 'concave-down' : 'undetermined' })) : [],
    points,
    method: 'derivative-assisted-numerical-analysis',
    exactness: {
      roots: 'approximate-sampling-and-bisection',
      criticalPoints: firstDerivative ? 'approximate-derivative-root-search' : 'unsupported-symbolic-derivative',
      inflectionPoints: secondDerivative ? 'approximate-second-derivative-root-search' : 'unsupported-second-derivative',
    },
    analytic: { kind: 'general-expression', symbolicDerivativeAvailable: Boolean(firstDerivative), symbolicSecondDerivativeAvailable: Boolean(secondDerivative) },
  };
}

function intersections(first, second, options = {}) {
  const domain = validateDomain(options.domain || DEFAULT_DOMAIN);
  const count = validateCount(options.count ?? 201);
  const a = compile(first), b = compile(second);
  const points = [];
  const difference = x => {
    const left = evaluate(a, x), right = evaluate(b, x);
    return left === null || right === null ? null : left - right;
  };
  for (let i = 0; i < count; i++) {
    const x = domain.min + (domain.max - domain.min) * i / (count - 1);
    points.push({ x, y: difference(x) });
  }
  const roots = collectRoots(points, difference, options.rootOptions);
  const result = roots.map(root => {
    const y1 = evaluate(a, root.x), y2 = evaluate(b, root.x);
    return { x: root.x, y: y1 === null || y2 === null ? null : (y1 + y2) / 2, method: root.method };
  }).filter(point => point.y !== null);
  return {
    intersections: result,
    domain,
    method: 'uniform-sampling-with-bisection',
    exactness: 'approximate',
  };
}

function plot(expressions, options = {}) {
  const list = Array.isArray(expressions) ? expressions : [expressions];
  if (!list.length || list.some(value => typeof value !== 'string' || !value.trim())) {
    throw new ZError('Plot membutuhkan sedikitnya satu ekspresi fungsi');
  }
  const requestedWidth = options.width ?? 61;
  const requestedHeight = options.height ?? 17;
  if (!Number.isFinite(requestedWidth) || !Number.isFinite(requestedHeight)) {
    throw new ZError('Dimensi plot harus berupa bilangan finite');
  }
  const width = Math.max(20, Math.min(120, Math.floor(requestedWidth)));
  const height = Math.max(8, Math.min(40, Math.floor(requestedHeight)));
  const domain = validateDomain(options.domain || DEFAULT_DOMAIN);
  const all = list.map(expression => sample(expression, domain, width));
  const ys = all.flat().map(point => point.y).filter(Number.isFinite);
  if (!ys.length) throw new ZError('Tidak ada titik finite pada domain plot');
  let ymin = options.range?.min ?? Math.min(...ys);
  let ymax = options.range?.max ?? Math.max(...ys);
  if (!Number.isFinite(ymin) || !Number.isFinite(ymax) || ymax < ymin) {
    throw new ZError('Range y harus berupa dua bilangan finite dengan maksimum tidak lebih kecil dari minimum');
  }
  if (ymin === ymax) { ymin -= 1; ymax += 1; }
  const grid = Array.from({ length: height }, () => Array(width).fill(' '));
  const y0 = Math.round((0 - ymin) / (ymax - ymin) * (height - 1));
  const x0 = Math.round((0 - domain.min) / (domain.max - domain.min) * (width - 1));
  if (y0 >= 0 && y0 < height) for (let x = 0; x < width; x++) grid[y0][x] = '─';
  if (x0 >= 0 && x0 < width) for (let y = 0; y < height; y++) grid[y][x0] = '│';
  if (y0 >= 0 && y0 < height && x0 >= 0 && x0 < width) grid[y0][x0] = '┼';
  const marks = ['*', 'o', 'x', '+'];
  // Gambar dengan 8 titik bantu per kolom supaya kurva curam tidak putus-putus.
  // Di sekitar asimtot nilainya keluar range, jadi tidak tersambung melintasinya.
  const SUB = 8;
  const step = (domain.max - domain.min) / (width - 1);
  list.forEach((expression, index) => {
    const ast = compile(expression);
    for (let k = 0; k <= (width - 1) * SUB; k++) {
      const column = Math.round(k / SUB);
      const y = evaluate(ast, domain.min + step * k / SUB);
      if (y === null || y < ymin || y > ymax) continue;
      const row = height - 1 - Math.round((y - ymin) / (ymax - ymin) * (height - 1));
      grid[row][column] = marks[index % marks.length];
    }
  });
  return {
    ascii: grid.map(row => row.join('')).join('\n'),
    domain,
    range: { min: ymin, max: ymax },
    samples: all,
  };
}

module.exports = { sample, plot, analyze, intersections };
