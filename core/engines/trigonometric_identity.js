'use strict';

const Parser = require('../expr-parser');
const { ZError } = require('../../utils/guard');

const MAX_TERMS = 4096;
const MAX_POWER = 16;
const ZERO = Object.freeze({ n: 0n, d: 1n });
const ONE = Object.freeze({ n: 1n, d: 1n });

function abs(n) { return n < 0n ? -n : n; }
function gcd(a, b) { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a || 1n; }
function rat(n, d = 1n) {
  if (d === 0n) throw new ZError('Penyebut rasional nol dalam pembuktian identitas');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
function addR(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
function negR(a) { return rat(-a.n, a.d); }
function subR(a, b) { return addR(a, negR(b)); }
function mulR(a, b) { return rat(a.n * b.n, a.d * b.d); }
function divR(a, b) { return rat(a.n * b.d, a.d * b.n); }
function parseDecimal(raw) {
  const match = String(raw).match(/^(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) throw new ZError('Konstanta tidak didukung dalam pembuktian simbolik');
  const fraction = match[2] || '';
  const exponent = Number(match[3] || 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 100) throw new ZError('Eksponen konstanta melewati batas pembuktian');
  let n = BigInt(`${match[1]}${fraction}`);
  let d = 10n ** BigInt(fraction.length);
  if (exponent > 0) n *= 10n ** BigInt(exponent);
  else if (exponent < 0) d *= 10n ** BigInt(-exponent);
  return rat(n, d);
}
function isZeroR(value) { return value.n === 0n; }

function canonical(node) {
  if (node.type === 'NumberLiteral') return `n:${String(node.raw ?? node.value)}`;
  if (node.type === 'Variable') return `v:${node.name}`;
  if (node.type === 'UnaryExpression') return `${node.operator}(${canonical(node.argument)})`;
  if (node.type === 'FunctionCall') return `${node.name.toLowerCase()}(${node.args.map(canonical).join(',')})`;
  if (node.type === 'BinaryExpression') {
    let left = canonical(node.left), right = canonical(node.right);
    if (['+', '*'].includes(node.operator) && right < left) [left, right] = [right, left];
    return `(${left}${node.operator}${right})`;
  }
  throw new ZError('Bentuk AST tidak didukung untuk pembuktian identitas');
}

function monomial(parts = []) {
  const sorted = [...parts].filter(([, power]) => power > 0).sort((a, b) => a[0].localeCompare(b[0]));
  return JSON.stringify(sorted);
}
function parseMonomial(key) { return JSON.parse(key); }
function polyConstant(value) { return isZeroR(value) ? new Map() : new Map([['[]', value]]); }
function polyAtom(name) { return new Map([[monomial([[name, 1]]), ONE]]); }
function reducePythagorean(poly) {
  let current = new Map(poly), iterations = 0;
  while (true) {
    let changed = false;
    const next = new Map();
    for (const [key, coefficient] of current) {
      const powers = parseMonomial(key);
      const sine = powers.find(([name, power]) => name.startsWith('sin(') && power >= 2);
      if (!sine) {
        const value = addR(next.get(key) || ZERO, coefficient);
        if (isZeroR(value)) next.delete(key); else next.set(key, value);
        continue;
      }
      changed = true;
      const base = new Map(powers);
      base.set(sine[0], sine[1] - 2);
      if (base.get(sine[0]) === 0) base.delete(sine[0]);
      const positiveKey = monomial([...base]);
      const positiveValue = addR(next.get(positiveKey) || ZERO, coefficient);
      if (isZeroR(positiveValue)) next.delete(positiveKey); else next.set(positiveKey, positiveValue);

      const cosineName = `cos(${sine[0].slice(4)}`;
      base.set(cosineName, (base.get(cosineName) || 0) + 2);
      const negativeKey = monomial([...base]);
      const negativeValue = addR(next.get(negativeKey) || ZERO, negR(coefficient));
      if (isZeroR(negativeValue)) next.delete(negativeKey); else next.set(negativeKey, negativeValue);
      if (++iterations > 20000 || next.size > MAX_TERMS) throw new ZError('Reduksi identitas melewati batas kompleksitas');
    }
    current = next;
    if (!changed) return current;
  }
}
function polyAdd(left, right, sign = 1) {
  const out = new Map(left);
  for (const [key, value] of right) {
    const next = addR(out.get(key) || ZERO, sign === 1 ? value : negR(value));
    if (isZeroR(next)) out.delete(key); else out.set(key, next);
  }
  if (out.size > MAX_TERMS) throw new ZError('Ekspansi identitas melebihi batas kompleksitas');
  return reducePythagorean(out);
}
function polyMul(left, right) {
  const out = new Map();
  for (const [ka, va] of left) for (const [kb, vb] of right) {
    const powers = new Map(parseMonomial(ka));
    for (const [name, power] of parseMonomial(kb)) powers.set(name, (powers.get(name) || 0) + power);
    const key = monomial([...powers]);
    const next = addR(out.get(key) || ZERO, mulR(va, vb));
    if (isZeroR(next)) out.delete(key); else out.set(key, next);
    if (out.size > MAX_TERMS) throw new ZError('Ekspansi identitas melebihi batas kompleksitas');
  }
  return reducePythagorean(out);
}
function polyPow(value, exponent) {
  if (!Number.isInteger(exponent) || Math.abs(exponent) > MAX_POWER) throw new ZError('Pangkat identitas harus integer dengan magnitudo maksimal 16');
  let result = polyConstant(ONE), base = value, power = Math.abs(exponent);
  while (power) {
    if (power % 2) result = polyMul(result, base);
    power = Math.floor(power / 2);
    if (power) base = polyMul(base, base);
  }
  return result;
}
function polyIsZero(poly) { return poly.size === 0; }
function polyIsConstant(poly) { return [...poly.keys()].every(key => key === '[]'); }
function polyConstantValue(poly) { return poly.get('[]') || ZERO; }

function rationalFunction(num, den = polyConstant(ONE)) {
  if (polyIsZero(den)) throw new ZError('Pembagian dengan nol dalam pembuktian identitas');
  return { num, den };
}
function rfConstant(value) { return rationalFunction(polyConstant(value)); }
function rfAdd(a, b, sign = 1) {
  return rationalFunction(polyAdd(polyMul(a.num, b.den), polyMul(b.num, a.den), sign), polyMul(a.den, b.den));
}
function rfMul(a, b) { return rationalFunction(polyMul(a.num, b.num), polyMul(a.den, b.den)); }
function rfDiv(a, b) { return rationalFunction(polyMul(a.num, b.den), polyMul(a.den, b.num)); }
function rfPow(a, exponent) {
  return exponent >= 0
    ? rationalFunction(polyPow(a.num, exponent), polyPow(a.den, exponent))
    : rationalFunction(polyPow(a.den, -exponent), polyPow(a.num, -exponent));
}

function angleDouble(node) {
  if (node.type !== 'BinaryExpression' || node.operator !== '*') return null;
  if (node.left.type === 'NumberLiteral' && Number(node.left.value) === 2) return node.right;
  if (node.right.type === 'NumberLiteral' && Number(node.right.value) === 2) return node.left;
  return null;
}
function trigAtom(name, argument) {
  const arg = argument;
  if (arg.type === 'UnaryExpression' && arg.operator === '-') {
    const base = trigAtom(name, arg.argument);
    return name === 'sin' ? rationalFunction(polyAdd(new Map(), base.num, -1), base.den) : base;
  }
  if (arg.type === 'BinaryExpression' && ['+', '-'].includes(arg.operator)) {
    const a = arg.left, b = arg.right;
    const sinA = trigAtom('sin', a), cosA = trigAtom('cos', a);
    const sinB = trigAtom('sin', b), cosB = trigAtom('cos', b);
    if (name === 'sin') {
      const first = rfMul(sinA, cosB), second = rfMul(cosA, sinB);
      return rfAdd(first, second, arg.operator === '+' ? 1 : -1);
    }
    if (name === 'cos') {
      const first = rfMul(cosA, cosB), second = rfMul(sinA, sinB);
      return rfAdd(first, second, arg.operator === '+' ? -1 : 1);
    }
  }
  const doubled = angleDouble(arg);
  if (doubled && ['sin', 'cos'].includes(name)) {
    const sine = trigAtom('sin', doubled), cosine = trigAtom('cos', doubled);
    if (name === 'sin') return rfMul(rfConstant(rat(2n)), rfMul(sine, cosine));
    return rfAdd(rfPow(cosine, 2), rfPow(sine, 2), -1);
  }
  return rationalFunction(polyAtom(`${name}(${canonical(arg)})`));
}

function convert(node, depth = 0) {
  if (depth > 96) throw new ZError('Ekspresi identitas terlalu dalam');
  switch (node.type) {
    case 'NumberLiteral':
      if (node.unit) throw new ZError('Satuan tidak didukung dalam pembuktian identitas');
      return rfConstant(parseDecimal(node.raw ?? String(node.value)));
    case 'Variable':
      return rationalFunction(polyAtom(`var:${node.name}`));
    case 'UnaryExpression': {
      const value = convert(node.argument, depth + 1);
      return node.operator === '-' ? rationalFunction(polyAdd(new Map(), value.num, -1), value.den) : value;
    }
    case 'BinaryExpression': {
      const left = convert(node.left, depth + 1);
      if (node.operator === '^') {
        const right = convert(node.right, depth + 1);
        if (!polyIsConstant(right.num) || !polyIsConstant(right.den) || !polyIsZero(polyAdd(right.den, polyConstant(ONE), -1))) {
          throw new ZError('Pangkat simbolik umum belum didukung dalam pembuktian identitas');
        }
        const exponent = Number(polyConstantValue(right.num).n) / Number(polyConstantValue(right.num).d);
        if (!Number.isInteger(exponent)) throw new ZError('Pangkat harus integer dalam pembuktian identitas');
        return rfPow(left, exponent);
      }
      const right = convert(node.right, depth + 1);
      if (node.operator === '+') return rfAdd(left, right);
      if (node.operator === '-') return rfAdd(left, right, -1);
      if (node.operator === '*') return rfMul(left, right);
      if (node.operator === '/') return rfDiv(left, right);
      throw new ZError(`Operator ${node.operator} belum didukung dalam pembuktian identitas`);
    }
    case 'FunctionCall': {
      if (node.args.length !== 1) throw new ZError('Pembuktian fungsi memerlukan satu argumen');
      const name = node.name.toLowerCase();
      const arg = node.args[0];
      if (name === 'sin' || name === 'cos') return trigAtom(name, arg);
      const sin = trigAtom('sin', arg), cos = trigAtom('cos', arg);
      if (name === 'tan') return rfDiv(sin, cos);
      if (name === 'cot') return rfDiv(cos, sin);
      if (name === 'sec') return rfDiv(rfConstant(ONE), cos);
      if (name === 'csc') return rfDiv(rfConstant(ONE), sin);
      // Identical unsupported functions can still act as opaque algebraic atoms.
      return rationalFunction(polyAtom(`fn:${name}(${canonical(arg)})`));
    }
    default:
      throw new ZError(`Node ${node.type} belum didukung dalam pembuktian identitas`);
  }
}

function stripPrefix(input) {
  return String(input).trim()
    .replace(/²/g, '^2')
    .replace(/^\s*(?:(?:tolong\s+)?(?:buktikan|prove|cek|check|verifikasi|verify|sederhanakan|simplify)\s+)?(?:(?:identitas|identity)\s+)?/i, '')
    .trim();
}

function prove(input) {
  const source = stripPrefix(input);
  if (!source) return { status: 'unsupported', reason: 'Ekspresi identitas kosong' };
  try {
    const parsed = Parser.parse(source);
    const leftNode = parsed.type === 'Equation' ? parsed.left : parsed;
    const rightNode = parsed.type === 'Equation' ? parsed.right : { type: 'NumberLiteral', value: 1, raw: '1' };
    const difference = rfAdd(convert(leftNode), convert(rightNode), -1);
    if (polyIsZero(difference.num)) {
      return {
        status: 'proved',
        method: 'exact-rational-trigonometric-normalization',
        statement: parsed.type === 'Equation' ? source : `${source} = 1`,
        domainNote: 'Identitas berlaku pada domain bersama tempat semua fungsi dan penyebut terdefinisi.',
      };
    }
    return { status: 'not-proved', reason: 'Normalisasi simbolik menghasilkan selisih yang tidak nol' };
  } catch (error) {
    return { status: 'unsupported', reason: error.message };
  }
}

module.exports = { prove };
