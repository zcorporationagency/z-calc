'use strict';

const P = require('../core/expr-parser');
const S = require('../core/engines/symbolic');
const E = require('../core/expression-evaluator');
const Poly = require('../core/engines/polynomial');
const { realRoots, show } = require('./lib/poly-extra');
const { ZError } = require('../utils/guard');

function stripOuter(text) {
  if (!(text.startsWith('(') && text.endsWith(')'))) return text;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') {
      depth--;
      if (depth === 0 && i < text.length - 1) return text;
    }
  }
  return text.slice(1, -1);
}

const variablesOf = (text) => [...new Set((text.match(/\b[a-z]\b|(?<![a-z])[xyz](?![a-z])/gi) || []))];
function polynomialText(coefficients, v) {
  let out = '';
  for (let p = coefficients.length - 1; p >= 0; p--) {
    const c = +coefficients[p].toPrecision(12);
    if (!c) continue;
    const size = Math.abs(c), term = p === 0 ? String(size) : `${size === 1 ? '' : size}${v}${p === 1 ? '' : `^${p}`}`;
    out += out ? ` ${c < 0 ? '−' : '+'} ${term}` : `${c < 0 ? '−' : ''}${term}`;
  }
  return out || '0';
}
/** Polinomial satu variabel dijabarkan lewat koefisiennya. null bila bukan polinomial satu variabel. */
function expandPolynomial(ast) {
  const vars = variablesOf(S.print(ast));
  if (vars.length !== 1) return null;
  try { return polynomialText(Poly.toCoefficients(ast, vars[0]), vars[0]); } catch { return null; }
}
/** (x^2−1)/(x−1): coret faktor hanya bila pembagiannya habis, dan sebutkan nilai x yang dikecualikan. */
function cancelRational(ast, body) {
  if (ast.type !== 'BinaryExpression' || ast.operator !== '/') return null;
  const vars = variablesOf(S.print(ast));
  if (vars.length !== 1) return null;
  const v = vars[0];
  let top, bottom;
  try { top = Poly.toCoefficients(ast.left, v); bottom = Poly.toCoefficients(ast.right, v); } catch { return null; }
  if (bottom.length < 2 || top.length < bottom.length) return null;
  const rest = top.slice(), quotient = Array(top.length - bottom.length + 1).fill(0);
  for (let i = quotient.length - 1; i >= 0; i--) {
    quotient[i] = rest[i + bottom.length - 1] / bottom[bottom.length - 1];
    bottom.forEach((b, j) => { rest[i + j] -= quotient[i] * b; });
  }
  if (rest.some((r) => Math.abs(r) > 1e-9)) return null;
  const excluded = realRoots(bottom).map((x) => `${v} ≠ ${show(x)}`);
  const shown = polynomialText(quotient, v) + (excluded.length ? `, dengan ${excluded.join(' dan ')}` : '');
  return { formula: ['Pembagian polinomial; faktor bersama dicoret'], subst: body, steps: [`${body} = ${shown}`], result: shown };
}

module.exports = {
  name: 'symbolic',
  description: 'Simplifikasi, ekspansi, faktorisasi polinomial kuadrat, dan substitusi simbolik',
  keywords: ['sederhanakan', 'simplify', 'simplifikasi', 'jabarkan', 'kembangkan', 'expand', 'ekspansi', 'faktorkan', 'faktorisasi', 'factor', 'substitusi', 'substitute'],
  patterns: [{ re: /\b(?:sederhanakan|simplify|jabarkan|kembangkan|expand|faktorkan|factor|substitusi)\b/i, w: 9 }],
  formulas: {
    simplify: 'Aturan identitas aljabar dan constant folding',
    expand: 'a(b+c)=ab+ac',
    factor: 'ax²+bx+c = a(x−r₁)(x−r₂)',
  },
  solve(input) {
    const match = input.match(/^\s*(sederhanakan|simplify|simplifikasi|jabarkan|kembangkan|expand|ekspansi|faktorkan|faktorisasi|factor|substitusi|substitute)\s+(.+)$/i);
    if (!match) throw new ZError('Perintah simbolik tidak dikenali');

    const operation = match[1].toLowerCase();
    const body = match[2];
    if (operation === 'substitusi' || operation === 'substitute') {
      const substitution = body.match(/([a-z_]\w*)\s*=\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s+(?:pada|dalam|in|ke)\s+(.+)/i);
      if (!substitution) throw new ZError('Format substitusi: substitusi x=2 pada x^2+3x');
      const [, variable, value, expression] = substitution;
      const replacement = P.parse(value);
      const ast = S.substitute(P.parse(expression), { [variable]: replacement });
      const result = E.evaluate(ast);
      return {
        formula: ['Substitusi variabel ke ekspresi'],
        subst: `${variable} = ${value} pada ${expression}`,
        steps: [`${S.print(ast)} = ${result}`],
        result,
      };
    }

    const ast = P.parse(body);
    if (['sederhanakan', 'simplify', 'simplifikasi'].includes(operation)) {
      const cancelled = cancelRational(ast, body);
      if (cancelled) return cancelled;
      const value = S.simplify(ast);
      let shown;
      try { shown = S.formatPolynomial(value) || stripOuter(S.print(value)); }
      catch { shown = stripOuter(S.print(value)); }
      return {
        formula: ['Penyederhanaan struktur AST dan constant folding'],
        subst: body,
        steps: [`${S.print(ast)} → ${shown}`],
        result: shown,
      };
    }

    if (['jabarkan', 'kembangkan', 'expand', 'ekspansi'].includes(operation)) {
      const formatted = expandPolynomial(ast) || S.formatExpanded(S.expand(ast));
      return {
        formula: ['Distributif: a(b+c)=ab+ac'],
        subst: body,
        steps: [`${S.print(ast)} → ${formatted}`],
        result: formatted,
      };
    }

    const factor = S.factorPolynomial(ast);
    if (!factor.supported) throw new ZError(`Faktorisasi tidak dapat disajikan: ${factor.reason}`);
    return {
      formula: ['Faktorisasi polinomial kuadrat'],
      subst: body,
      steps: [`Akar: ${factor.roots.join(', ')}`, `${S.print(ast)} = ${factor.factored}`],
      result: factor.factored,
      verificationSpec: { kind: 'symbolic-polynomial-equivalence', context: { original: body } },
    };
  },
};
