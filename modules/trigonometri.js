'use strict';
/** Trigonometri: sin cos tan sec csc cot + invers. Default DERAJAT; tambahkan "rad" untuk radian. */
const { ZError } = require('../utils/guard');
const r = (x, m) => (m.rad ? x : (x * Math.PI) / 180);
const d = (x, m) => (m.rad ? x : (x * 180) / Math.PI);
const dom = (x) => { if (x < -1 || x > 1) throw new ZError('Domain invers sin/cos adalah [-1, 1]'); return x; };
const tan = ([x], m) => {
  const a = r(x, m);
  if (Math.abs(Math.cos(a)) < 1e-12) throw new ZError('tan tidak terdefinisi di sudut ini (cos = 0)');
  return Math.tan(a);
};
const inv = (f) => Object.assign(f, { angleOut: true });
const asin = inv(([x], m) => d(Math.asin(dom(x)), m));
const acos = inv(([x], m) => d(Math.acos(dom(x)), m));
const atan = inv(([x], m) => d(Math.atan(x), m));
const nz = (v, n) => { if (Math.abs(v) < 1e-12) throw new ZError(`${n} tidak terdefinisi di sudut ini`); return v; };
module.exports = {
  name: 'trigonometri',
  description: 'sin cos tan sec csc cot & invers (asin/acos/atan); default derajat, suffix "rad" untuk radian',
  keywords: ['sin', 'cos', 'tan', 'sinus', 'cosinus', 'tangen', 'asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan', 'sec', 'csc', 'cot', 'trigonometri'],
  patterns: [{ re: /\b(?:sin|cos|tan|cot|sec|csc|asin|acos|atan|arcsin|arccos|arctan)\b/i, w: 5 }],
  formulas: { sin: 'sin θ = depan / miring', cos: 'cos θ = samping / miring', tan: 'tan θ = depan / samping', identitas: 'sin²θ + cos²θ = 1', konversi: 'rad = derajat × π / 180' },
  note: 'sin = depan/miring · cos = samping/miring · tan = depan/samping (derajat; tulis "rad" untuk radian)',
  functions: {
    sin: ([x], m) => Math.sin(r(x, m)), cos: ([x], m) => Math.cos(r(x, m)), tan,
    sec: ([x], m) => 1 / nz(Math.cos(r(x, m)), 'sec'), csc: ([x], m) => 1 / nz(Math.sin(r(x, m)), 'csc'),
    cot: ([x], m) => 1 / nz(Math.sin(r(x, m)), 'cot') * Math.cos(r(x, m)),
    asin, arcsin: asin, acos, arccos: acos, atan, arctan: atan,
  },
  solve(input, ctx) {
    const solved = ctx.evalExpr(input);
    try {
      const ast = ctx.parse(input);
      if (ast.type === 'fn' && ast.args && ast.args.length === 1 && ['sin','cos','tan','sec','csc','cot','asin','arcsin','acos','arccos','atan','arctan'].includes(ast.name)) {
        const arg = ast.args[0];
        const radians = arg.type === 'rad';
        const valueNode = radians ? arg.a : arg;
        if (valueNode && valueNode.type === 'num' && Number.isFinite(valueNode.v)) {
          solved.verificationSpec = { kind: 'trigonometry', context: { fn: ast.name, x: valueNode.v, radians } };
        }
      }
    } catch { /* bentuk trig lain tetap bisa dihitung tetapi tidak diberi klaim verifier */ }
    return solved;
  },
};
