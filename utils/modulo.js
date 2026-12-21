'use strict';
const { ZError } = require('./guard');

/** Euclidean modulo: result is always in [0, |divisor|). */
function modulo(dividend, divisor) {
  if (typeof dividend === 'bigint' || typeof divisor === 'bigint') {
    // Operand integer biasa (mis. hasil sebelumnya berupa BigInt lalu "mod 7") dinaikkan ke BigInt secara eksak.
    const lift = (value) => {
      if (typeof value === 'bigint') return value;
      if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
      throw new ZError('Modulo dengan bilangan sangat besar hanya mendukung operand bilangan bulat', 'Gunakan bilangan bulat untuk dividen dan pembagi.');
    };
    dividend = lift(dividend);
    divisor = lift(divisor);
    if (divisor === 0n) throw new ZError('Modulo dengan nol', 'Pembagi tidak boleh 0');
    const modulus = divisor < 0n ? -divisor : divisor;
    const remainder = dividend % modulus;
    return remainder < 0n ? remainder + modulus : remainder;
  }

  const a = Number(dividend), b = Number(divisor);
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new TypeError('Modulo membutuhkan operand finite');
  if (b === 0) throw new RangeError('Modulo dengan nol');
  const modulus = Math.abs(b);
  let remainder = a % modulus;
  if (remainder < 0) remainder += modulus;
  // Avoid returning |b| because of floating-point rounding at the boundary.
  if (remainder >= modulus) remainder = 0;
  return Object.is(remainder, -0) ? 0 : remainder;
}

module.exports = modulo;
