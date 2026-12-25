'use strict';

/**
 * Independent real-root completeness checks for rational-coefficient polynomials.
 *
 * Coefficients are parsed from the source AST as exact BigInt rationals. A Sturm
 * sequence is then used to count and isolate every distinct real root inside a
 * strict Cauchy bound. This is deliberately bounded: unsupported expressions,
 * excessive degree/size, or roots that cannot be isolated within the resource
 * budget return null so callers retain PARTIAL rather than overclaiming.
 */

const MAX_DEGREE = 8;
const MAX_LITERAL_DIGITS = 256;
const MAX_RATIONAL_DIGITS = 10000;
const MAX_ROOT_BOUND = 1000000000000n;
const MAX_ISOLATION_NODES = 20000;
const MAX_ISOLATION_DEPTH = 256;
const ROOT_WIDTH = { n: 1n, d: 1000000000000n };

function absBigInt(value) { return value < 0n ? -value : value; }
function gcd(a, b) {
  a = absBigInt(a); b = absBigInt(b);
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
function digitCount(value) { return absBigInt(value).toString().length; }
function rational(n, d = 1n) {
  if (d === 0n) throw new Error('Zero rational denominator');
  if (d < 0n) { n = -n; d = -d; }
  const divisor = gcd(n, d);
  n /= divisor; d /= divisor;
  if (digitCount(n) > MAX_RATIONAL_DIGITS || digitCount(d) > MAX_RATIONAL_DIGITS) {
    throw new Error('Rational coefficient budget exceeded');
  }
  return { n, d };
}
const ZERO = Object.freeze({ n: 0n, d: 1n });
const ONE = Object.freeze({ n: 1n, d: 1n });
const TWO = Object.freeze({ n: 2n, d: 1n });
const isZero = value => value.n === 0n;
const addR = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const subR = (a, b) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
const mulR = (a, b) => rational(a.n * b.n, a.d * b.d);
const divR = (a, b) => rational(a.n * b.d, a.d * b.n);
const negR = a => rational(-a.n, a.d);
const absR = a => rational(absBigInt(a.n), a.d);
const compareR = (a, b) => {
  const left = a.n * b.d, right = b.n * a.d;
  return left < right ? -1 : left > right ? 1 : 0;
};

function parseDecimal(raw) {
  const text = String(raw ?? '');
  if (text.length > MAX_LITERAL_DIGITS) return null;
  const match = text.match(/^(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) return null;
  const integer = match[1];
  const fraction = match[2] || '';
  const exponent = Number(match[3] || 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 256) return null;
  let numerator = BigInt(`${integer}${fraction}` || '0');
  let denominator = 10n ** BigInt(fraction.length);
  if (exponent > 0) numerator *= 10n ** BigInt(exponent);
  else if (exponent < 0) denominator *= 10n ** BigInt(-exponent);
  return rational(numerator, denominator);
}

function trim(poly) {
  const out = poly.slice();
  while (out.length && isZero(out[out.length - 1])) out.pop();
  return out;
}
function degree(poly) { return trim(poly).length - 1; }
function addPoly(a, b, sign = 1n) {
  const length = Math.max(a.length, b.length), out = new Array(length);
  for (let i = 0; i < length; i++) {
    const left = a[i] || ZERO, right = b[i] || ZERO;
    out[i] = sign === 1n ? addR(left, right) : subR(left, right);
  }
  return trim(out);
}
function scalePoly(poly, factor) { return trim(poly.map(value => mulR(value, factor))); }
function multiplyPoly(a, b) {
  if (!a.length || !b.length) return [];
  if (a.length + b.length - 2 > MAX_DEGREE) throw new Error('Polynomial degree budget exceeded');
  const out = Array.from({ length: a.length + b.length - 1 }, () => ZERO);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i + j] = addR(out[i + j], mulR(a[i], b[j]));
  }
  return trim(out);
}
function powerPoly(base, exponent) {
  if (!Number.isSafeInteger(exponent) || exponent < 0 || exponent > MAX_DEGREE) throw new Error('Polynomial exponent budget exceeded');
  let result = [ONE], factor = base, power = exponent;
  while (power > 0) {
    if (power % 2) result = multiplyPoly(result, factor);
    power = Math.floor(power / 2);
    if (power) factor = multiplyPoly(factor, factor);
  }
  return result;
}

function polynomialFromAst(node, variable = 'x') {
  if (!node) return null;
  switch (node.type) {
    case 'NumberLiteral': {
      if (node.unit) return null;
      const value = parseDecimal(node.raw ?? node.value);
      return value ? [value] : null;
    }
    case 'Variable':
      return String(node.name).toLowerCase() === String(variable).toLowerCase() ? [ZERO, ONE] : null;
    case 'UnaryExpression': {
      const value = polynomialFromAst(node.argument, variable);
      if (!value) return null;
      if (node.operator === '+') return value;
      if (node.operator === '-') return scalePoly(value, rational(-1n));
      return null;
    }
    case 'Equation': {
      const left = polynomialFromAst(node.left, variable), right = polynomialFromAst(node.right, variable);
      return left && right ? addPoly(left, right, -1n) : null;
    }
    case 'BinaryExpression': {
      const left = polynomialFromAst(node.left, variable), right = polynomialFromAst(node.right, variable);
      if (!left || !right) return null;
      if (node.operator === '+') return addPoly(left, right);
      if (node.operator === '-') return addPoly(left, right, -1n);
      if (node.operator === '*') return multiplyPoly(left, right);
      if (node.operator === '/') {
        if (right.length !== 1 || isZero(right[0])) return null;
        return scalePoly(left, divR(ONE, right[0]));
      }
      if (node.operator === '^' && right.length === 1 && right[0].d === 1n && right[0].n >= 0n && right[0].n <= BigInt(MAX_DEGREE)) {
        // x^0 is not a polynomial identity over the full real domain: 0^0 is undefined/ambiguous.
        if (right[0].n === 0n && (degree(left) > 0 || !left.length || isZero(left[0]))) return null;
        return powerPoly(left, Number(right[0].n));
      }
      return null;
    }
    default: return null;
  }
}

function derivative(poly) {
  if (poly.length <= 1) return [];
  return trim(poly.slice(1).map((coefficient, index) => mulR(coefficient, rational(BigInt(index + 1)))));
}
function monic(poly) {
  const value = trim(poly);
  if (!value.length) return [];
  return scalePoly(value, divR(ONE, value[value.length - 1]));
}
function dividePolynomial(dividend, divisor) {
  let remainder = trim(dividend), quotient = Array(Math.max(0, degree(dividend) - degree(divisor) + 1)).fill(ZERO);
  if (!divisor.length) throw new Error('Polynomial division by zero');
  while (remainder.length && degree(remainder) >= degree(divisor)) {
    const offset = degree(remainder) - degree(divisor);
    const factor = divR(remainder[remainder.length - 1], divisor[divisor.length - 1]);
    quotient[offset] = addR(quotient[offset], factor);
    const subtract = Array(offset).fill(ZERO).concat(divisor.map(value => mulR(value, factor)));
    remainder = addPoly(remainder, subtract, -1n);
  }
  return { quotient: trim(quotient), remainder: trim(remainder) };
}
function polynomialGcd(a, b) {
  let left = trim(a), right = trim(b), iterations = 0;
  while (right.length) {
    if (++iterations > MAX_DEGREE + 2) throw new Error('Polynomial GCD iteration limit exceeded');
    const remainder = dividePolynomial(left, right).remainder;
    left = right; right = remainder;
  }
  return monic(left);
}
function squareFreePart(poly) {
  const value = monic(poly);
  if (degree(value) <= 0) return value;
  const common = polynomialGcd(value, derivative(value));
  const divided = dividePolynomial(value, common);
  if (divided.remainder.length) throw new Error('Square-free polynomial division was not exact');
  return monic(divided.quotient);
}
function evaluatePolynomial(poly, x) {
  let value = ZERO;
  for (let i = poly.length - 1; i >= 0; i--) value = addR(mulR(value, x), poly[i]);
  return value;
}
function divideByLinear(poly, root) {
  const n = degree(poly);
  if (n < 1) throw new Error('Cannot deflate constant polynomial');
  const quotient = Array(n).fill(ZERO);
  quotient[n - 1] = poly[n];
  for (let i = n - 2; i >= 0; i--) quotient[i] = addR(poly[i + 1], mulR(root, quotient[i + 1]));
  const remainder = addR(poly[0], mulR(root, quotient[0]));
  if (!isZero(remainder)) throw new Error('Detected rational root failed exact deflation');
  return trim(quotient);
}
function normalizeSturmMember(poly) {
  const value = trim(poly);
  if (!value.length) return [];
  // Divide only by a positive scale. Multiplying a Sturm member by a negative
  // number would change sign variations and invalidate root counts.
  return scalePoly(value, divR(ONE, absR(value[value.length - 1])));
}
function sturmSequence(poly) {
  const first = normalizeSturmMember(poly);
  const second = normalizeSturmMember(derivative(first));
  const sequence = [first, second];
  while (sequence[sequence.length - 1].length) {
    if (sequence.length > MAX_DEGREE + 2) throw new Error('Sturm sequence length exceeded');
    const a = sequence[sequence.length - 2], b = sequence[sequence.length - 1];
    const remainder = dividePolynomial(a, b).remainder;
    if (!remainder.length) break;
    sequence.push(normalizeSturmMember(scalePoly(remainder, rational(-1n))));
  }
  return sequence.filter(poly => poly.length);
}
function variations(signs) {
  let previous = 0, changes = 0;
  for (const sign of signs) {
    if (!sign) continue;
    if (previous && sign !== previous) changes++;
    previous = sign;
  }
  return changes;
}
function variationAt(sequence, x) {
  return variations(sequence.map(poly => {
    const value = evaluatePolynomial(poly, x).n;
    return value > 0n ? 1 : value < 0n ? -1 : 0;
  }));
}
function ceilPositive(value) {
  if (value.n < 0n) throw new Error('Expected positive rational');
  return (value.n + value.d - 1n) / value.d;
}
function cauchyBound(poly) {
  const leading = absR(poly[poly.length - 1]);
  let maximum = 0n;
  for (let i = 0; i < poly.length - 1; i++) {
    const ratio = divR(absR(poly[i]), leading);
    const ceiling = ceilPositive(ratio);
    if (ceiling > maximum) maximum = ceiling;
  }
  const bound = maximum + 2n; // Strictly outside 1 + max(|a_i/a_n|).
  if (bound > MAX_ROOT_BOUND) throw new Error('Polynomial root bound exceeds numeric isolation range');
  return bound;
}
function toNumber(value) {
  const number = Number(value.n) / Number(value.d);
  if (!Number.isFinite(number)) throw new Error('Isolated root is outside Number range');
  return number;
}
function absRat(value) { return value.n < 0n ? rational(-value.n, value.d) : value; }
function intervalNarrowEnough(a, b) {
  const width = subR(b, a);
  let scale = ONE;
  if (compareR(absRat(a), scale) > 0) scale = absRat(a);
  if (compareR(absRat(b), scale) > 0) scale = absRat(b);
  return compareR(width, mulR(ROOT_WIDTH, scale)) <= 0;
}
function isolateSquareFree(poly) {
  const value = trim(poly);
  const n = degree(value);
  if (n <= 0) return { roots: [], intervals: [] };
  if (n === 1) {
    const root = toNumber(divR(negR(value[0]), value[1]));
    return { roots: [root], intervals: [{ lower: root, upper: root, exact: true }] };
  }

  const bound = cauchyBound(value);
  const lower = rational(-bound), upper = rational(bound);
  const sequence = sturmSequence(value);
  const count = variationAt(sequence, lower) - variationAt(sequence, upper);
  if (count <= 0) return { roots: [], intervals: [] };

  const queue = [{ a: lower, b: upper, count, depth: 0 }];
  const roots = [];
  let visited = 0;
  while (queue.length) {
    if (++visited > MAX_ISOLATION_NODES) throw new Error('Sturm isolation node budget exceeded');
    const interval = queue.pop();
    if (!interval.count) continue;
    const mid = mulR(addR(interval.a, interval.b), rational(1n, 2n));
    const atMid = evaluatePolynomial(value, mid);
    if (isZero(atMid)) {
      // A rational root hit exactly on a dyadic split. Remove it exactly, then
      // restart isolation over the entire quotient so previously visited roots
      // are not duplicated in the result.
      const remaining = isolateSquareFree(divideByLinear(value, mid));
      const root = toNumber(mid);
      return {
        roots: [...remaining.roots, root].sort((a, b) => a - b),
        intervals: [...remaining.intervals, { lower: root, upper: root, exact: true }].sort((a, b) => a.lower - b.lower),
      };
    }
    const leftCount = variationAt(sequence, interval.a) - variationAt(sequence, mid);
    const rightCount = variationAt(sequence, mid) - variationAt(sequence, interval.b);
    if (leftCount < 0 || rightCount < 0 || leftCount + rightCount !== interval.count) {
      throw new Error('Sturm root-count partition invariant failed');
    }

    for (const next of [
      { a: interval.a, b: mid, count: leftCount },
      { a: mid, b: interval.b, count: rightCount },
    ]) {
      if (!next.count) continue;
      const depth = interval.depth + 1;
      if (depth > MAX_ISOLATION_DEPTH) throw new Error('Sturm isolation depth budget exceeded');
      if (next.count === 1 && intervalNarrowEnough(next.a, next.b)) {
        const center = mulR(addR(next.a, next.b), rational(1n, 2n));
        roots.push({
          value: toNumber(center),
          lower: toNumber(next.a),
          upper: toNumber(next.b),
        });
      } else {
        queue.push({ ...next, depth });
      }
    }
  }
  roots.sort((a, b) => a.value - b.value);
  return {
    roots: roots.map(item => item.value),
    intervals: roots.map(item => ({ lower: item.lower, upper: item.upper, exact: false })),
  };
}


function estimatedDegree(node, variable = 'x') {
  if (!node) return null;
  if (node.type === 'NumberLiteral') return node.unit ? null : 0;
  if (node.type === 'Variable') return String(node.name).toLowerCase() === String(variable).toLowerCase() ? 1 : null;
  if (node.type === 'UnaryExpression') return estimatedDegree(node.argument, variable);
  if (node.type === 'Equation') {
    const left = estimatedDegree(node.left, variable), right = estimatedDegree(node.right, variable);
    return left === null || right === null ? null : Math.max(left, right);
  }
  if (node.type === 'BinaryExpression') {
    const left = estimatedDegree(node.left, variable), right = estimatedDegree(node.right, variable);
    if (left === null || right === null) return null;
    if (node.operator === '+' || node.operator === '-') return Math.max(left, right);
    if (node.operator === '*') return left + right;
    if (node.operator === '/' && right === 0) return left;
    if (node.operator === '^' && node.right.type === 'NumberLiteral' && /^\d+$/.test(String(node.right.raw || ''))) {
      const exponent = Number(node.right.raw);
      return Number.isSafeInteger(exponent) && exponent <= MAX_DEGREE ? left * exponent : null;
    }
  }
  return null;
}

function analyzePolynomialEquation(ast, variable = 'x') {
  try {
    if (!ast || ast.type !== 'Equation') return null;
    // Linear and quadratic equations already have a bounded closed-form
    // reference path in independent_verifier.js. Avoid paying for Sturm on
    // these common cases; this module is the high-degree completeness path.
    const estimated = estimatedDegree(ast, variable);
    if (estimated === null || estimated < 3 || estimated > MAX_DEGREE) return null;
    const polynomial = polynomialFromAst(ast, variable);
    if (!polynomial) return null;
    const normalized = trim(polynomial);
    const polynomialDegree = degree(normalized);
    // 0 = 0 has infinitely many solutions, not a finite root set.
    if (polynomialDegree < 3 || polynomialDegree > MAX_DEGREE) return null;
    const squareFree = squareFreePart(normalized);
    const isolated = isolateSquareFree(squareFree);
    // Midpoint isolation is deliberately approximate. Recover an exact
    // integer root only when evaluating that integer against the rational
    // polynomial proves it is exactly zero; never snap based on proximity alone.
    const exactIntegerRoots = isolated.roots.map((root, index) => {
      const candidate = Math.round(root);
      if (!Number.isSafeInteger(candidate)) return root;
      if (!isZero(evaluatePolynomial(squareFree, rational(BigInt(candidate))))) return root;
      isolated.intervals[index] = { lower: candidate, upper: candidate, exact: true };
      return candidate;
    });
    return {
      degree: polynomialDegree,
      roots: exactIntegerRoots,
      isolatingIntervals: isolated.intervals,
      method: 'exact-rational-sturm',
      scope: 'all-distinct-real-roots',
    };
  } catch {
    // Conservative fallback: caller will keep the result PARTIAL.
    return null;
  }
}

function analyzePolynomialExpression(ast, variable = 'x') {
  try {
    const polynomial = polynomialFromAst(ast, variable);
    if (!polynomial) return null;
    const normalized = trim(polynomial);
    if (!normalized.length) return { degree: -1, coefficients: [], roots: [], isolatingIntervals: [], method: 'exact-rational-sturm', scope: 'zero-polynomial' };
    const polynomialDegree = degree(normalized);
    if (polynomialDegree > MAX_DEGREE) return null;
    const coefficients = normalized.map(toNumber);
    if (coefficients.some(value => !Number.isFinite(value))) return null;
    if (polynomialDegree <= 0) {
      return { degree: polynomialDegree, coefficients, roots: [], isolatingIntervals: [], method: 'exact-rational-sturm', scope: 'all-distinct-real-roots' };
    }
    const squareFree = squareFreePart(normalized);
    const isolated = isolateSquareFree(squareFree);
    return {
      degree: polynomialDegree, coefficients, roots: isolated.roots, isolatingIntervals: isolated.intervals,
      method: 'exact-rational-sturm', scope: 'all-distinct-real-roots',
    };
  } catch {
    return null;
  }
}

function analyzeTrigonometricEquation(ast, variable = 'x', angleMode) {
  try {
    if (!ast || ast.type !== 'Equation' || angleMode !== 'deg') return null;
    const sides = [[ast.left, ast.right], [ast.right, ast.left]];
    let functionNode, constantNode;
    for (const [candidate, constant] of sides) {
      if (candidate && candidate.type === 'FunctionCall' &&
          ['sin', 'cos', 'tan'].includes(String(candidate.name).toLowerCase()) &&
          Array.isArray(candidate.args) && candidate.args.length === 1 &&
          candidate.args[0].type === 'Variable' &&
          String(candidate.args[0].name).toLowerCase() === String(variable).toLowerCase()) {
        functionNode = candidate;
        constantNode = constant;
        break;
      }
    }
    if (!functionNode) return null;

    // The current numerical equation solver defines trigonometric root search
    // over one degree cycle. Restrict the proof to that documented scope.
    const { evaluateConstantAst } = require('./reference_constants');
    const target = evaluateConstantAst(constantNode);
    if (!Number.isFinite(target)) return null;

    const fn = String(functionNode.name).toLowerCase();
    const epsilon = 1e-12;
    let roots;
    const normalize = value => {
      let result = ((value % 360) + 360) % 360;
      if (Math.abs(result) < epsilon || Math.abs(result - 360) < epsilon) result = 0;
      return result;
    };
    if (fn === 'sin' || fn === 'cos') {
      if (target < -1 - epsilon || target > 1 + epsilon) {
        roots = [];
      } else {
        const bounded = Math.max(-1, Math.min(1, target));
        if (fn === 'sin') {
          const angle = Math.asin(bounded) * 180 / Math.PI;
          roots = [normalize(angle), normalize(180 - angle)];
        } else {
          const angle = Math.acos(bounded) * 180 / Math.PI;
          roots = [normalize(angle), normalize(360 - angle)];
        }
      }
    } else {
      const base = normalize(Math.atan(target) * 180 / Math.PI);
      roots = [base, normalize(base + 180)];
    }
    roots = roots.sort((a, b) => a - b).filter((value, index, all) => index === 0 || Math.abs(value - all[index - 1]) > epsilon);
    return {
      degree: null,
      roots,
      method: 'analytic-trigonometric-one-period',
      scope: 'degrees-[0,360)',
      function: fn,
      target,
    };
  } catch {
    return null;
  }
}

module.exports = {
  MAX_DEGREE,
  analyzePolynomialEquation,
  analyzeTrigonometricEquation,
  polynomialFromAst,
  analyzePolynomialExpression,
};
