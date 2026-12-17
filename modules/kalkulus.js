'use strict';
/** Kalkulus memakai satu engine simbolik kanonis: core/engines/calculus + core/engines/symbolic. */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');
const Parser = require('../core/expr-parser');
const AST = require('../core/ast');
const Engine = require('../core/engines/calculus');
const Symbolic = require('../core/engines/symbolic');
const Evaluator = require('../core/expression-evaluator');

const ORD = Object.freeze({ kedua: 2, ketiga: 3, keempat: 4 });

function normalizeExpression(value) {
  let source = String(value || '').trim().toLowerCase();
  // The canonical expression parser treats e as a named variable; map e^u to exp(u).
  source = source.replace(/\be\s*\^\s*(\([^()]*\)|[a-z_]\w*)/gi, 'exp($1)');
  source = source.replace(/\*\*/g, '^').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/');
  return source;
}

function parseExpression(value) {
  const source = normalizeExpression(value);
  if (!source) throw new ZError('Ekspresi kalkulus kosong.');
  return Parser.parse(source);
}

function pickVar(ast, hint) {
  if (hint) return hint;
  const names = new Set();
  AST.walk(ast, (node) => {
    if (node.type === 'Variable' && !['pi', 'e', 'tau', 'ans'].includes(node.name)) names.add(node.name);
  });
  return names.has('x') || !names.size ? 'x' : [...names][0];
}

function display(ast, variable) {
  let text = Symbolic.formatPolynomial(ast, variable) || Symbolic.print(ast);
  if (fmt.isUnicode()) text = text.replace(/\^(-?\d+)/g, (_match, exponent) => fmt.sup(exponent));
  return text;
}

function derivative(input, ctx) {
  let source = String(input || '').toLowerCase();
  let order = 1, at = null, hint = null;
  let match = source.match(/turunan\s+(?:ke[- ]?(\d+)|(kedua|ketiga|keempat)|orde\s*(\d+))/i);
  if (match) { order = Number(match[1] || match[3] || ORD[match[2]]); source = source.replace(match[0], 'turunan'); }
  if (!Number.isInteger(order) || order < 1 || order > 20) throw new ZError('Orde turunan harus 1–20.');
  match = source.match(/\b(?:di|pada|at|untuk)\s+([a-z_]\w*)\s*=\s*(-?\d+(?:\.\d+)?)/i);
  if (match) { at = { variable: match[1], value: Number(match[2]) }; source = source.replace(match[0], ' '); }
  match = source.match(/\bterhadap\s+([a-z_]\w*)\b/i);
  if (match) { hint = match[1]; source = source.replace(match[0], ' '); }
  match = source.match(/d\d*\s*\/\s*d([a-z_]\w*)\d*/i);
  if (match) { hint = hint || match[1]; source = source.replace(match[0], ' '); }
  source = source.replace(/^\s*(?:hitung\s+)?(?:turunan|derivatif|diferensial|derivative)(?:\s+(?:dari|of))?\s*/i, '').trim();
  source = source.replace(/^\s*[a-z_]\w*\s*\(\s*[a-z_]\w*\s*\)\s*=\s*/i, '').replace(/^\s*y\s*=\s*/i, '');
  if (!source) throw new ZError('Fungsi yang diturunkan kosong', 'Contoh: turunan x^2 + 3x');

  const ast = parseExpression(source);
  const variable = pickVar(ast, hint || (at && at.variable));
  const result = Engine.higherDerivative(ast, order, variable);
  const expr = display(result.ast, variable);
  const label = `f${'′'.repeat(order)}(${variable})`;
  const steps = [`f(${variable}) = ${display(ast, variable)}`, `${label} = ${expr}`];
  const common = {
    formula: ['d/dx [xⁿ] = n·xⁿ⁻¹', '(f·g)′ = f′g + fg′', '(f/g)′ = (f′g − fg′)/g²'].map(ctx.t),
    subst: `f(${variable}) = ${display(ast, variable)}`,
    substLabel: 'Fungsi',
    steps: steps.map(ctx.t),
    notes: ['Kalkulus simbolik menggunakan radian untuk fungsi trigonometri'],
  };
  if (at) {
    const value = Evaluator.evaluate(result.ast, { variables: { [variable]: at.value }, angle: 'rad' });
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new ZError('Evaluasi turunan di titik tersebut tidak menghasilkan bilangan finite.');
    return { ...common, result: value, label: `${label.replace(`(${variable})`, '')}(${fmt.num(at.value)})`, steps: [...steps, `${label} pada ${variable}=${fmt.num(at.value)} → ${fmt.num(value)}`].map(ctx.t) };
  }
  return { ...common, result: ctx.t(`${label} = ${expr}`) };
}

function integral(input, ctx) {
  let source = String(input || '').toLowerCase(), bounds = null, hint = null;
  let match = source.match(/(?:dari\s+)?(-?\d+(?:\.\d+)?)\s*(?:sampai|hingga|s\/d|sd|to)\s*(-?\d+(?:\.\d+)?)/i);
  if (match) { bounds = [Number(match[1]), Number(match[2])]; source = source.replace(match[0], ' '); }
  source = source.replace(/^\s*(?:hitung\s+)?(?:integral|integrasi|antiturunan|∫)\s*(?:tak\s+tentu|tentu)?\s*(?:dari\s+)?/i, '').trim();
  match = source.match(/\s*\bd([a-z_]\w*)\s*$/i);
  if (match) { hint = match[1]; source = source.slice(0, match.index); }
  source = source.replace(/^\s*[a-z_]\w*\s*\(\s*[a-z_]\w*\s*\)\s*=\s*/i, '').replace(/^\s*y\s*=\s*/i, '').trim();
  if (!source) throw new ZError('Fungsi yang diintegralkan kosong', 'Contoh: integral 2x dx');

  const ast = parseExpression(source);
  const variable = pickVar(ast, hint);
  const antiderivative = Engine.integrate(ast, variable);
  const primitive = antiderivative.ast;
  const primitiveText = display(primitive, variable);
  const steps = [`∫ ${display(ast, variable)} d${variable} = ${primitiveText} + C`];
  const common = {
    formula: ['∫ xⁿ dx = xⁿ⁺¹/(n+1) + C  (n ≠ −1)', '∫ 1/x dx = ln|x| + C', '∫ sin x dx = −cos x + C · ∫ cos x dx = sin x + C'].map(ctx.t),
    subst: `∫ ${display(ast, variable)} d${variable}`,
    substLabel: 'Integral',
    notes: ['Kalkulus simbolik menggunakan radian untuk fungsi trigonometri'],
  };
  if (bounds) {
    const [a, b] = bounds;
    const fa = Evaluator.evaluate(primitive, { variables: { [variable]: a }, angle: 'rad' });
    const fb = Evaluator.evaluate(primitive, { variables: { [variable]: b }, angle: 'rad' });
    const value = fb - fa;
    if (!Number.isFinite(value)) throw new ZError('Evaluasi integral tentu tidak menghasilkan bilangan finite.');
    steps.push(`F(${fmt.num(b)}) − F(${fmt.num(a)}) = ${fmt.num(fb)} − (${fmt.num(fa)}) = ${fmt.num(value)}`);
    return { ...common, subst: `∫[${fmt.num(a)}→${fmt.num(b)}] ${display(ast, variable)} d${variable}`.replace('→', ctx.g.arrow), steps: steps.map(ctx.t), result: value, label: 'Luas' };
  }
  return { ...common, steps: steps.map(ctx.t), result: ctx.t(`∫ ${display(ast, variable)} d${variable} = ${primitiveText} + C`) };
}

module.exports = {
  name: 'kalkulus',
  description: 'Turunan orde-n, integral tak tentu/tentu, dan limit melalui satu engine simbolik kanonis',
  keywords: ['turunan', 'derivatif', 'diferensial', 'integral', 'integrasi', 'antiturunan', 'derivative', 'kalkulus', 'limit', 'lim'],
  patterns: [{ re: /\b(?:turunan|derivatif|diferensial|integral|integrasi|antiturunan|limit|lim)\b/i, w: 10 }, { re: /d\s*\/\s*d[a-z]/i, w: 10 }, { re: /∫/, w: 10 }, { re: /\bd[xyt]\s*$/i, w: 4 }],
  formulas: { pangkat: 'd/dx xⁿ = n·xⁿ⁻¹', sin: 'd/dx sin x = cos x', exp: 'd/dx eˣ = eˣ', ln: 'd/dx ln x = 1/x', int_pangkat: '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C', int_1x: '∫ 1/x dx = ln|x| + C' },
  note: 'Kalkulus simbolik menggunakan engine kanonis core/engines/calculus.js',
  solve(input, ctx) {
    if (/\b(?:limit|lim)\b/i.test(input)) {
      const match = input.match(/(?:limit|lim)\s+(.+?)\s+(?:as\s+)?([a-z_]\w*)\s*(?:approaches?|menuju|->|→|=|to)\s*(-?\d+(?:\.\d+)?)([+-])?/i);
      if (!match) throw new ZError('Format limit: limit sin(x)/x x->0 (atau x->0+)');
      const side = match[4] === '+' ? 'right' : match[4] === '-' ? 'left' : 'both';
      const value = Engine.limit(normalizeExpression(match[1]), match[2], Number(match[3]), { side });
      return { formula: ['lim(x→a) f(x)'], subst: `x → ${match[3]}${match[4] || ''}, f(x) = ${match[1]}`, steps: [`Estimasi limit ${side === 'both' ? 'dari kedua sisi' : side === 'right' ? 'dari sisi kanan' : 'dari sisi kiri'} ≈ ${fmt.num(value)}`], result: value };
    }
    if (/integral|integrasi|antiturunan|∫/i.test(input)) return integral(input, ctx);
    return derivative(input, ctx);
  },
};
