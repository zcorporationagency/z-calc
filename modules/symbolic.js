'use strict';

const P = require('../core/expr-parser');
const S = require('../core/engines/symbolic');
const E = require('../core/expression-evaluator');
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

module.exports = {
  name: 'symbolic',
  description: 'Simplifikasi, ekspansi, faktorisasi polinomial kuadrat, dan substitusi simbolik',
  keywords: ['sederhanakan', 'simplify', 'simplifikasi', 'kembangkan', 'expand', 'ekspansi', 'faktorkan', 'faktorisasi', 'factor', 'substitusi', 'substitute'],
  patterns: [{ re: /\b(?:sederhanakan|simplify|kembangkan|expand|faktorkan|factor|substitusi)\b/i, w: 9 }],
  formulas: {
    simplify: 'Aturan identitas aljabar dan constant folding',
    expand: 'a(b+c)=ab+ac',
    factor: 'ax²+bx+c = a(x−r₁)(x−r₂)',
  },
  solve(input) {
    const match = input.match(/^\s*(sederhanakan|simplify|simplifikasi|kembangkan|expand|ekspansi|faktorkan|faktorisasi|factor|substitusi|substitute)\s+(.+)$/i);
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

    if (['kembangkan', 'expand', 'ekspansi'].includes(operation)) {
      const value = S.expand(ast);
      const formatted = S.formatExpanded(value);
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
