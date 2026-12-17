'use strict';
const T = require('./tokenizer');
const A = require('./ast');
const { ZError } = require('../utils/guard');
const PRECEDENCE = { '==': 1, '=': 1, '!=': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '+': 2, '-': 2, '*': 3, '/': 3, '%': 3, '^': 4 };
function parse(input, options = {}) {
  const tokens = Array.isArray(input) ? input : T.tokenize(input, options);
  let i = 0, depth = 0; const maxDepth = (options.limits && options.limits.recursionDepth) || 128;
  const peek = () => tokens[i] || { type: 'eof', value: '' };
  const take = () => tokens[i++];
  const accept = (v) => peek().value === v ? (take(), true) : false;
  const expect = (v) => { if (!accept(v)) throw new ZError(`Diharapkan "${v}", ditemukan "${peek().value || 'akhir input'}"`); };
  function guarded(fn) { if (++depth > maxDepth) throw new ZError(`Kedalaman ekspresi melewati batas ${maxDepth}`); try { return fn(); } finally { depth--; } }
  function primary() {
    return guarded(() => {
      const t = take();
      if (t.type === 'number') return A.NumberLiteral(Number(t.value), t.value, t.unit);
      if (t.type === 'constant') return A.Variable(t.value);
      if (t.type === 'identifier') return A.Variable(t.value);
      if (t.type === 'operator' && ['+','-'].includes(t.value)) return A.UnaryExpression(t.value, expression(4));
      if (t.value === '(') { const n = expression(0); expect(')'); return n; }
      if (t.value === '[') {
        const rows = [];
        if (accept('[')) {
          // Bentuk matriks JSON-like: [[1,2],[3,4]].
          let first = true;
          do {
            if (!first) expect('[');
            const row = [];
            do { row.push(expression(0)); } while (accept(','));
            expect(']'); rows.push(row); first = false;
          } while (accept(','));
          expect(']');
        } else {
          const row = [];
          do { row.push(expression(0)); } while (accept(','));
          rows.push(row);
          while (accept(';')) { const next = []; do { next.push(expression(0)); } while (accept(',')); rows.push(next); }
          expect(']');
        }
        const width = rows[0].length;
        if (!width || rows.some((r) => r.length !== width)) throw new ZError('Dimensi matriks tidak konsisten');
        return A.MatrixExpression(rows);
      }
      if (t.type === 'function') {
        const name = t.value; const args = [];
        if (!accept('(')) return A.FunctionCall(name, [expression(4)]); // bentuk prefix: sin 30, √16, log 100
        if (!accept(')')) { do { args.push(expression(0)); } while (accept(',')); expect(')'); }
        return A.FunctionCall(name, args);
      }
      throw new ZError(`Token tidak diharapkan: "${t.value || 'akhir input'}"`);
    });
  }
  function postfix() { let n = primary(); while (accept('!')) n = A.FunctionCall('fact', [n]); return n; }
  function expression(min) {
    let left = postfix();
    while (peek().type === 'operator' && PRECEDENCE[peek().value] >= min) {
      const op = take().value, p = PRECEDENCE[op];
      const right = expression(p + (op === '^' ? 0 : 1));
      left = ['=','==','!=','<','>','<=','>='].includes(op) ? (op === '=' ? A.Equation(left, right) : A.Comparison(op, left, right)) : A.BinaryExpression(op, left, right);
    }
    return left;
  }
  const ast = expression(0);
  if (peek().type !== 'eof') throw new ZError(`Token berlebih: "${peek().value}"`);
  return ast;
}
module.exports = { parse, PRECEDENCE };
