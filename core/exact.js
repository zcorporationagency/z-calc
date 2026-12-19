'use strict';
/**
 * Bentuk eksak untuk hasil rasional: 1/3 + 1/6 → 1/2, dan penyederhanaan akar: √8 → 2√2.
 * Hanya dipakai sebagai TAMBAHAN di bawah hasil desimal; nilai utama tetap dari evaluator.
 */
const A = require('./ast');
const { Fraction } = require('./engines/fraction');

const MAX_POW = 64;

/** AST → Fraction, atau null bila tidak murni rasional (variabel, fungsi, desimal 'e', satuan, dsb). */
function exact(n) {
  switch (n.type) {
    case 'NumberLiteral':
      if (n.unit || /[eE]/.test(n.raw)) return null;
      try { return Fraction.parse(n.raw); } catch { return null; }
    case 'UnaryExpression': {
      const v = exact(n.argument); if (!v) return null;
      return n.operator === '-' ? v.neg() : n.operator === '+' ? v : null;
    }
    case 'BinaryExpression': {
      const a = exact(n.left), b = exact(n.right); if (!a || !b) return null;
      try {
        switch (n.operator) {
          case '+': return a.add(b);
          case '-': return a.sub(b);
          case '*': return a.mul(b);
          case '/': return a.div(b);
          case '^': {
            if (!b.isInteger() || b.n > BigInt(MAX_POW) || b.n < -BigInt(MAX_POW)) return null;
            let e = Number(b.n), r = Fraction.of(1);
            const base = e < 0 ? Fraction.of(1).div(a) : a;
            for (let i = 0; i < Math.abs(e); i++) r = r.mul(base);
            return r;
          }
          default: return null;
        }
      } catch { return null; }
    }
    case 'FunctionCall':
      if (n.name === 'abs' && n.args.length === 1) { const v = exact(n.args[0]); return v ? (v.n < 0n ? v.neg() : v) : null; }
      return null;
    default: return null;
  }
}

function has(ast, test) { let found = false; A.walk(ast, (n) => { if (test(n)) found = true; }); return found; }

/** Pecahan eksak untuk ditampilkan, atau null bila tidak perlu (bilangan bulat / ada desimal / tanpa pembagian). */
function fractionForDisplay(ast) {
  const rationalOperation = has(ast, (n) => n.type === 'BinaryExpression' && (
    n.operator === '/' || (n.operator === '^' && exact(n.right) && exact(n.right).isInteger() && exact(n.right).n < 0n)
  ));
  if (!rationalOperation) return null;
  if (has(ast, (n) => n.type === 'NumberLiteral' && /[.eE]/.test(n.raw))) return null;
  const f = exact(ast);
  return f && !f.isInteger() ? f : null;
}

/** √n = a√b dengan b bebas kuadrat; null bila n bukan bilangan bulat positif atau sudah kuadrat sempurna. */
function radical(n) {
  if (!Number.isSafeInteger(n) || n < 2) return null;
  let a = 1, b = n;
  for (let p = 2; p * p <= b; p++) while (b % (p * p) === 0) { b /= p * p; a *= p; }
  if (b === 1) return null; // kuadrat sempurna → bilangan bulat
  return { a, b, text: `${a === 1 ? '' : a}√${b}` };
}
/** Untuk ekspresi tepat "√N" / sqrt(N) dengan N bilangan bulat. */
function radicalForDisplay(ast) {
  if (ast.type !== 'FunctionCall' || ast.name !== 'sqrt' || ast.args.length !== 1) return null;
  const arg = ast.args[0];
  if (arg.type !== 'NumberLiteral' || arg.unit || !/^\d+$/.test(arg.raw)) return null;
  const r = radical(Number(arg.raw));
  return r && r.a > 1 ? r.text : null;
}

module.exports = { exact, fractionForDisplay, radical, radicalForDisplay };
