'use strict';
/**
 * Ekspresi yang murni rasional (angka, + - * /, pangkat bulat, abs) dihitung eksak
 * dengan pecahan BigInt; pembulatan hanya terjadi sekali di akhir.
 */
const { exact } = require('../exact');
const { walk } = require('../ast');
const N = require('../engines/numeric');

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function toValue(f, keepDecimal = false) {
  if (f.d === 1n) {
    N.assertBigIntSize(f.n);
    return f.n <= MAX_SAFE && f.n >= -MAX_SAFE ? Number(f.n) : f.n;
  }
  const decimal = N.Decimal.from(f.n).div(N.Decimal.from(f.d));
  const approx = decimal.toNumber();
  const whole = (f.n < 0n ? -f.n : f.n) / f.d;
  // Number dipakai hanya bila masih setia; selain itu tetap Decimal agar digit tidak hilang.
  return !keepDecimal && Number.isFinite(approx) && approx !== 0 && whole < 1000000000000000n ? approx : decimal;
}

/** Hasil eksak, atau undefined bila ekspresinya tidak murni rasional. */
function tryRational(ast) {
  if (ast.type !== 'BinaryExpression' && ast.type !== 'UnaryExpression') return undefined;
  const f = exact(ast);
  if (!f) return undefined;
  let hasDecimal = false; // input desimal tetap dijawab desimal, seperti sebelumnya
  walk(ast, (n) => { if (n.type === 'NumberLiteral' && (n.raw.includes('.') || !Number.isSafeInteger(n.value))) hasDecimal = true; });
  return toValue(f, hasDecimal);
}

module.exports = { tryRational, toValue };
