'use strict';

const P = require('../expr-parser');
const E = require('../expression-evaluator');
const AST = require('../ast');
const S = require('./symbolic');
const config = require('../../config');
const policy = require('../precision/precision_policy');
const advancedNumerics = require('./advanced_numerics');
const fmt = require('../../utils/format');
const { ZError } = require('../../utils/guard');

function finite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ZError(`${label} harus menghasilkan bilangan finite`);
  return value;
}

function derivative(expr, v = 'x', at) {
  const ast = typeof expr === 'string' ? P.parse(expr) : expr;
  const d = S.simplify(S.derivative(ast, v));
  return at === undefined ? { ast: d, expression: S.print(d) } : finite(E.evaluate(d, { variables: { [v]: at } }), 'Turunan');
}

function higherDerivative(expr, order = 2, v = 'x') {
  if (!Number.isInteger(order) || order < 0 || order > 20) throw new ZError('Orde turunan harus 0..20');
  let ast = typeof expr === 'string' ? P.parse(expr) : expr;
  for (let i = 0; i < order; i++) ast = S.simplify(S.derivative(ast, v));
  return { ast, expression: S.print(ast) };
}

function partialDerivative(expr, v) {
  if (typeof v !== 'string' || !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(v)) throw new ZError('Nama variabel turunan parsial tidak valid');
  return derivative(expr, v);
}

function numericalDerivative(fn, x, h = 1e-5) {
  if (typeof fn !== 'function') throw new TypeError('numericalDerivative membutuhkan function');
  if (!Number.isFinite(x) || !Number.isFinite(h) || !(h > 0)) throw new ZError('x harus finite dan h harus positif finite');
  const leftX = x - h, rightX = x + h;
  if (leftX === x || rightX === x) throw new ZError('h terlalu kecil untuk presisi floating-point pada x ini');
  const left = finite(fn(leftX), 'Evaluasi turunan numerik');
  const right = finite(fn(rightX), 'Evaluasi turunan numerik');
  return finite((right - left) / (2 * h), 'Turunan numerik');
}

/**
 * Turunan beda pusat dengan ekstrapolasi Richardson.
 * Mengembalikan estimasi galat dan status konvergensi, bukan hanya satu angka.
 */
function numericalDerivativeAdaptive(fn, x, options = {}) {
  if (typeof fn !== 'function') throw new TypeError('numericalDerivativeAdaptive membutuhkan function');
  if (!Number.isFinite(x)) throw new ZError('x harus finite');
  const { absolute: absoluteTolerance, relative: relativeTolerance } = policy.derivativeTolerance(options);
  const maxLevels = options.maxLevels === undefined ? 10 : options.maxLevels;
  const initialStep = options.h === undefined ? Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(x)) : options.h;
  if (![absoluteTolerance, relativeTolerance, initialStep].every(Number.isFinite) || absoluteTolerance <= 0 || relativeTolerance <= 0 || initialStep <= 0 ||
      !Number.isInteger(maxLevels) || maxLevels < 3 || maxLevels > 16) {
    throw new ZError('Parameter turunan adaptif tidak valid');
  }

  let evaluations = 0;
  const central = (h) => {
    const leftX = x - h, rightX = x + h;
    if (leftX === x || rightX === x || !Number.isFinite(leftX) || !Number.isFinite(rightX)) return null;
    const left = finite(fn(leftX), 'Evaluasi turunan numerik');
    const right = finite(fn(rightX), 'Evaluasi turunan numerik');
    evaluations += 2;
    return finite((right - left) / (2 * h), 'Turunan numerik');
  };

  let previousDerivative = central(initialStep);
  if (previousDerivative === null) throw new ZError('Langkah awal terlalu kecil/besar untuk presisi floating-point pada x ini');
  let previousExtrapolated = null;
  let value = previousDerivative;
  let estimatedError = null;
  let levels = 1;

  for (let level = 1; level < maxLevels; level++) {
    const h = initialStep / (2 ** level);
    const currentDerivative = central(h);
    if (currentDerivative === null) break;
    // Beda pusat memiliki galat utama O(h²), sehingga faktor Richardson = 2² - 1 = 3.
    const extrapolated = finite(currentDerivative + (currentDerivative - previousDerivative) / 3, 'Ekstrapolasi turunan');
    levels = level + 1;
    value = extrapolated;
    if (previousExtrapolated !== null) {
      estimatedError = Math.abs(extrapolated - previousExtrapolated);
      if (estimatedError <= absoluteTolerance + relativeTolerance * Math.abs(extrapolated)) {
        return { value, estimatedError, evaluations, levels, converged: true, method: 'richardson-central-difference' };
      }
    }
    previousExtrapolated = extrapolated;
    previousDerivative = currentDerivative;
  }

  return { value, estimatedError, evaluations, levels, converged: false, method: 'richardson-central-difference' };
}

function simpson(fn, a, b, n = 1000) {
  if (typeof fn !== 'function') throw new TypeError('simpson membutuhkan function');
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new ZError('Batas integral harus finite');
  const max = config.get().precision.maxIterations;
  if (!Number.isInteger(n) || n < 2 || n > max) throw new ZError(`Jumlah interval harus 2..${max}`);
  if (n % 2) n++;
  if (n > max) throw new ZError(`Jumlah interval genap melebihi batas ${max}`);
  const h = (b - a) / n;
  if (!Number.isFinite(h)) throw new ZError('Lebar interval integral tidak finite');
  let sum = finite(fn(a), 'Integran') + finite(fn(b), 'Integran');
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const y = finite(fn(x), 'Integran');
    sum += (i % 2 ? 4 : 2) * y;
    if (!Number.isFinite(sum)) throw new ZError('Akumulasi integral mengalami overflow');
  }
  return finite((sum * h) / 3, 'Integral numerik');
}

function integrateAdaptive(expr, v = 'x', a, b, options = {}) {
  const ast = typeof expr === 'string' ? P.parse(expr) : expr;
  if (a === undefined || b === undefined) throw new ZError('Integral adaptif memerlukan batas bawah dan batas atas');
  const result = advancedNumerics.adaptiveSimpson(ast, a, b, { ...options, variable: v });
  return { ...result, method: 'adaptive-simpson' };
}

function integrate(expr, v = 'x', a, b, options = {}) {
  const ast = typeof expr === 'string' ? P.parse(expr) : expr;
  if (a === undefined || b === undefined) {
    const antiderivative = S.integrate(ast, v);
    return { ast: antiderivative, expression: `${S.print(antiderivative)} + C` };
  }
  if (options.method === 'adaptive') return integrateAdaptive(ast, v, a, b, options);
  if (options.method !== undefined && options.method !== 'simpson') throw new ZError('Metode integral tersedia: simpson, adaptive');
  const f = x => E.evaluate(ast, { variables: { [v]: x } });
  return simpson(f, a, b, options.intervals === undefined ? 1000 : options.intervals);
}


function integrateSystem(derivativeFunction, initialState, options = {}) {
  if (typeof derivativeFunction !== 'function') throw new TypeError('ODE derivative harus berupa function');
  const x0 = options.x0, x1 = options.x1;
  const stepSize = options.stepSize ?? options.h ?? 0.1;
  const method = options.method ?? 'rk4';
  const maxSteps = options.maxSteps ?? 10000;
  if (![x0, x1, stepSize].every(Number.isFinite) || stepSize <= 0 || x0 === x1) {
    throw new ZError('ODE memerlukan x0, x1 finite yang berbeda dan stepSize positif');
  }
  if (!['rk4', 'euler'].includes(method)) throw new ZError('Metode ODE yang didukung: rk4 atau euler');
  if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > 100000) throw new ZError('Batas langkah ODE harus integer 1..100000');
  if (!Array.isArray(initialState) || !initialState.length || initialState.some(value => !Number.isFinite(value))) {
    throw new ZError('State awal ODE harus berupa array bilangan finite tidak kosong');
  }
  const direction = Math.sign(x1 - x0);
  const totalSteps = Math.ceil(Math.abs(x1 - x0) / stepSize);
  if (totalSteps > maxSteps) throw new ZError(`ODE membutuhkan ${totalSteps} langkah, melebihi batas ${maxSteps}`);
  const evaluateDerivative = (x, state) => {
    const result = derivativeFunction(x, ...state);
    if (!Array.isArray(result) || result.length !== state.length || result.some(value => !Number.isFinite(value))) {
      throw new ZError('Sisi kanan ODE menghasilkan turunan non-finite atau dimensi state tidak sesuai');
    }
    return result;
  };
  const addScaled = (state, slope, scale) => state.map((value, index) => value + slope[index] * scale);
  let x = x0, state = initialState.slice();
  const points = [{ x, state: state.slice() }];
  for (let step = 0; step < totalSteps; step++) {
    const h = direction * Math.min(stepSize, Math.abs(x1 - x));
    if (method === 'euler') {
      state = addScaled(state, evaluateDerivative(x, state), h);
    } else {
      const k1 = evaluateDerivative(x, state);
      const k2 = evaluateDerivative(x + h / 2, addScaled(state, k1, h / 2));
      const k3 = evaluateDerivative(x + h / 2, addScaled(state, k2, h / 2));
      const k4 = evaluateDerivative(x + h, addScaled(state, k3, h));
      state = state.map((value, index) => value + h * (k1[index] + 2 * k2[index] + 2 * k3[index] + k4[index]) / 6);
    }
    if (state.some(value => !Number.isFinite(value))) throw new ZError('Solusi ODE mengalami overflow numerik');
    x = step === totalSteps - 1 ? x1 : x + h;
    points.push({ x, state: state.slice() });
  }
  return { points, final: { x, state }, method, exactness: 'numerical-approximation', steps: totalSteps };
}

function solveIVP(rhs, options = {}) {
  if (typeof rhs !== 'function') throw new TypeError('solveIVP membutuhkan function rhs(x,y)');
  const result = integrateSystem((x, y) => [rhs(x, y)], [options.y0], options);
  return {
    ...result,
    points: result.points.map(point => ({ x: point.x, y: point.state[0] })),
    final: { x: result.final.x, y: result.final.state[0] },
  };
}

function solveSecondOrderIVP(rhs, options = {}) {
  if (typeof rhs !== 'function') throw new TypeError('solveSecondOrderIVP membutuhkan function rhs(x,y,dy)');
  const result = integrateSystem((x, y, dy) => [dy, rhs(x, y, dy)], [options.y0, options.dy0], options);
  return {
    ...result,
    points: result.points.map(point => ({ x: point.x, y: point.state[0], dy: point.state[1] })),
    final: { x: result.final.x, y: result.final.state[0], dy: result.final.state[1] },
  };
}

function stabilizeLimitAst(ast) {
  // Stable identity: (1 - cos(u)) / u^2 = 1/2 * (sin(u/2)/(u/2))^2.
  // It avoids catastrophic cancellation in 1-cos(u) near u=0 without
  // changing the mathematical expression at sampled nonzero points.
  if (ast && ast.type === 'BinaryExpression' && ast.operator === '/' &&
      ast.left && ast.left.type === 'BinaryExpression' && ast.left.operator === '-' &&
      ast.left.left && ast.left.left.type === 'NumberLiteral' && ast.left.left.value === 1 &&
      ast.left.right && ast.left.right.type === 'FunctionCall' && ast.left.right.name === 'cos' && ast.left.right.args.length === 1 &&
      ast.right && ast.right.type === 'BinaryExpression' && ast.right.operator === '^' &&
      ast.right.right && ast.right.right.type === 'NumberLiteral' && ast.right.right.value === 2 &&
      JSON.stringify(ast.left.right.args[0]) === JSON.stringify(ast.right.left)) {
    const half = AST.BinaryExpression('/', ast.left.right.args[0], AST.NumberLiteral(2));
    const ratio = AST.BinaryExpression('/', AST.FunctionCall('sin', [half]), half);
    const halfFactor = AST.BinaryExpression('/', AST.NumberLiteral(1), AST.NumberLiteral(2));
    return AST.BinaryExpression('*', halfFactor, AST.BinaryExpression('^', ratio, AST.NumberLiteral(2)));
  }
  return ast;
}

function limit(expr, v, point, options = {}) {
  if (!Number.isFinite(point)) throw new ZError('Titik limit harus finite');
  const initialStep = options.h === undefined ? Math.max(1, Math.abs(point)) * 1e-2 : options.h;
  const levels = options.steps === undefined ? 9 : options.steps;
  const absoluteTolerance = options.absoluteTolerance === undefined ? 1e-10 : options.absoluteTolerance;
  const relativeTolerance = options.relativeTolerance === undefined ? 1e-6 : options.relativeTolerance;
  const side = options.side === undefined ? 'both' : options.side;
  if (!['both', 'left', 'right'].includes(side) || !Number.isFinite(initialStep) || initialStep <= 0 || !Number.isInteger(levels) || levels < 4 || levels > 16 ||
      !Number.isFinite(absoluteTolerance) || absoluteTolerance <= 0 || !Number.isFinite(relativeTolerance) || relativeTolerance <= 0) {
    throw new ZError('Parameter sampling limit tidak valid');
  }

  const parsed = typeof expr === 'string' ? P.parse(expr) : expr;
  const ast = stabilizeLimitAst(parsed);
  const f = x => finite(E.evaluate(ast, { variables: { [v]: x } }), 'Nilai limit');
  // Tiga fase pada skala yang sama mengurangi aliasing: fungsi berosilasi
  // log-periodik bisa tampak konstan bila hanya diuji pada h=10^-k.
  const phases = [1, 0.37, 0.73];
  const samples = { left: phases.map(() => []), right: phases.map(() => []) };
  for (let phase = 0; phase < phases.length; phase++) {
    for (let i = 0; i < levels; i++) {
      const h = initialStep * phases[phase] * (10 ** -i);
      const leftX = point - h, rightX = point + h;
      if (leftX === point && rightX === point) break;
      const sidePoints = side === 'both' ? [['left', leftX], ['right', rightX]] : [[side, side === 'left' ? leftX : rightX]];
      for (const [sampleSide, x] of sidePoints) {
        if (x === point) continue;
        try { samples[sampleSide][phase].push({ h, value: f(x) }); }
        catch { samples[sampleSide][phase].push({ h, value: null }); }
      }
    }
  }

  const convergedValue = values => {
    if (values.length < 4) return null;
    const tail = values.slice(-5).map(sample => sample.value);
    const closeEnough = (a, b) => Math.abs(a - b) <= absoluteTolerance + relativeTolerance * Math.max(1, Math.abs(a), Math.abs(b));
    if (tail.slice(1).every((value, index) => closeEnough(value, tail[index]))) {
      return tail.reduce((sum, value) => sum + value, 0) / tail.length;
    }

    // Extrapolasi deret geometrik untuk limit yang konvergen lambat, misalnya
    // sqrt(x) -> 0. Hanya diterima jika rasio selisih konsisten di beberapa skala.
    const deltas = tail.slice(1).map((value, index) => value - tail[index]);
    if (deltas.length < 3 || deltas.some(value => !Number.isFinite(value) || value === 0)) return null;
    const ratios = [];
    for (let i = 1; i < deltas.length; i++) {
      if (Math.sign(deltas[i]) !== Math.sign(deltas[i - 1])) return null;
      ratios.push(Math.abs(deltas[i] / deltas[i - 1]));
    }
    if (ratios.some(value => !Number.isFinite(value) || value <= 0.01 || value >= 0.95)) return null;
    const ratio = ratios.reduce((sum, value) => sum + value, 0) / ratios.length;
    if (Math.max(...ratios) - Math.min(...ratios) > Math.max(0.08, ratio * 0.2)) return null;
    const extrapolated = tail[tail.length - 1] + deltas[deltas.length - 1] * ratio / (1 - ratio);
    if (!Number.isFinite(extrapolated) || Math.abs(extrapolated) > 1e100) return null;
    // Pastikan dua prediksi dari dua suffix berbeda saling konsisten.
    const previous = tail[tail.length - 2] + deltas[deltas.length - 2] * ratio / (1 - ratio);
    return closeEnough(extrapolated, previous) ? extrapolated : null;
  };

  const requiredSides = side === 'both' ? ['left', 'right'] : [side];
  const limitsBySide = {};
  for (const requiredSide of requiredSides) {
    const phaseSamples = samples[requiredSide];
    if (phaseSamples.every(values => !values.some(sample => sample.value !== null && Number.isFinite(sample.value)))) {
      throw new ZError(`Limit sisi ${requiredSide === 'left' ? 'kiri' : 'kanan'} tidak dapat dievaluasi di sekitar titik`);
    }
    const estimates = phaseSamples.map(values => convergedValue(values.filter(sample => sample.value !== null && Number.isFinite(sample.value))));
    if (estimates.some(value => value === null)) {
      throw new ZError('Limit tidak konvergen pada beberapa fase/skala langkah; sampling tunggal tidak cukup untuk menyimpulkan limit');
    }
    const estimate = estimates.reduce((sum, value) => sum + value, 0) / estimates.length;
    const scale = Math.max(1, ...estimates.map(Math.abs));
    if (estimates.some(value => Math.abs(value - estimate) > absoluteTolerance + relativeTolerance * scale)) {
      throw new ZError('Limit tidak stabil antar fase sampling; fungsi mungkin berosilasi atau sampling mengalami aliasing');
    }
    limitsBySide[requiredSide] = estimate;
  }
  if (side === 'both') {
    const leftLimit = limitsBySide.left, rightLimit = limitsBySide.right;
    const scale = Math.max(1, Math.abs(leftLimit), Math.abs(rightLimit));
    if (Math.abs(leftLimit - rightLimit) > absoluteTolerance + relativeTolerance * scale) {
      throw new ZError('Limit sisi kiri dan kanan berbeda atau tidak stabil secara numerik');
    }
  }

  const value = side === 'left' ? limitsBySide.left : side === 'right' ? limitsBySide.right : (limitsBySide.left + limitsBySide.right) / 2;
  if (!Number.isFinite(value)) throw new ZError('Hasil limit mengalami overflow');
  const nearest = Math.round(value);
  if (Number.isSafeInteger(nearest) && Math.abs(value - nearest) <= absoluteTolerance + relativeTolerance * Math.max(1, Math.abs(value))) return nearest === 0 ? 0 : nearest;
  const fraction = fmt.frac(value, 1000);
  if (fraction) {
    const [numerator, denominator] = fraction.split('/').map(Number);
    if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator > 0) return numerator / denominator;
  }
  return value;
}

module.exports = { derivative, higherDerivative, partialDerivative, numericalDerivative, numericalDerivativeAdaptive, integrate, integrateAdaptive, simpson, limit, solveIVP, solveSecondOrderIVP };
