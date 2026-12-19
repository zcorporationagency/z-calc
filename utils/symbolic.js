'use strict';
/** Mesin simbolik kecil: simplify, turunan, integral, printer, evaluator numerik (radian). */
const { ZError } = require('./guard');
const fmt = require('./format');
const modulo = require('./modulo');

const N = (v, label) => (label ? { type: 'num', v, label } : { type: 'num', v });
const B = (op, l, r) => ({ type: 'bin', op, l, r });
const add = (a, b) => B('+', a, b), sub = (a, b) => B('-', a, b), mul = (a, b) => B('*', a, b), div = (a, b) => B('/', a, b), pow = (a, b) => B('^', a, b);
const neg = (a) => ({ type: 'un', op: '-', a });
const F = (name, ...args) => ({ type: 'fn', name, args });
const isNum = (x) => x.type === 'num', isE = (x) => isNum(x) && x.label === 'e';
const key = (x) => JSON.stringify(x);
const clean = (v) => parseFloat(v.toPrecision(12));
const unsup = (what) => new ZError(`${what} belum didukung oleh kalkulus simbolik`, 'Dukungan: polinom, pangkat, sin/cos/tan, ln/log, e^x, akar, dan hasil bagi sederhana');

function has(x, v) {
  if (x.type === 'var') return x.name === v;
  if (x.type === 'num') return false;
  if (x.type === 'fn') return x.args.some((a) => has(a, v));
  if (x.type === 'bin') return has(x.l, v) || has(x.r, v);
  return has(x.a, v);
}
const isConst = (x, v) => !has(x, v);

const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, cbrt: Math.cbrt };
/** Evaluasi numerik (sudut dalam RADIAN, seperti lazimnya kalkulus). */
function ev(x, vars = {}) {
  switch (x.type) {
    case 'num': return x.v;
    case 'var': if (x.name in vars) return vars[x.name]; throw new ZError(`Variabel "${x.name}" tidak punya nilai`);
    case 'un': return -ev(x.a, vars);
    case 'bin': {
      const a = ev(x.l, vars), b = ev(x.r, vars);
      switch (x.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return a / b;
        case '^': return Math.pow(a, b);
        case '%': return modulo(a, b);
        default: throw unsup(`Operator ${x.op}`);
      }
    }
    case 'fn': if (!FN[x.name]) throw unsup(`Fungsi ${x.name}`); return FN[x.name](...x.args.map((a) => ev(a, vars)));
    default: throw unsup('Bentuk ini');
  }
}

// ---------- simplify ----------
function factors(x, out) {
  if (x.type === 'bin' && x.op === '*') { factors(x.l, out); factors(x.r, out); }
  else if (x.type === 'un') { out.push(N(-1)); factors(x.a, out); }
  else if (x.type === 'bin' && x.op === '/' && isNum(x.r) && x.r.v !== 0) { out.push(N(1 / x.r.v)); factors(x.l, out); }
  else out.push(x);
  return out;
}
const baseExp = (f) => {
  if (f.type === 'var' || (isNum(f) && f.label)) return { base: f, e: 1 };
  if (f.type === 'bin' && f.op === '^' && isNum(f.r) && !f.r.label) return { base: f.l, e: f.r.v };
  return null;
};
function rebuild(fs) {
  let c = 1; const g = [];
  for (const f of fs) {
    if (isNum(f) && !f.label) { c *= f.v; continue; }
    const be = baseExp(f), hit = be && g.find((q) => q.k === key(be.base));
    if (hit) hit.e += be.e; else g.push(be ? { k: key(be.base), base: be.base, e: be.e } : { k: null, node: f });
  }
  c = clean(c);
  if (c === 0) return N(0);
  const parts = g.map((q) => (q.k === null ? q.node : q.e === 1 ? q.base : q.e === 0 ? null : pow(q.base, N(q.e)))).filter(Boolean);
  if (!parts.length) return N(c);
  const r = parts.reduce((a, b) => mul(a, b));
  return c === 1 ? r : c === -1 ? neg(r) : mul(N(c), r);
}

function simp(x) {
  switch (x.type) {
    case 'num': case 'var': return x;
    case 'un': { const a = simp(x.a); return isNum(a) && !a.label ? N(-a.v) : a.type === 'un' ? a.a : neg(a); }
    case 'fn': {
      const args = x.args.map(simp);
      if (x.name === 'ln' && isE(args[0])) return N(1);
      if (x.name === 'abs' && isNum(args[0]) && !args[0].label) return N(Math.abs(args[0].v));
      return { ...x, args };
    }
    case 'bin': {
      const l = simp(x.l), r = simp(x.r), op = x.op;
      if (isNum(l) && isNum(r) && !l.label && !r.label) {
        if (op === '+') return N(clean(l.v + r.v)); if (op === '-') return N(clean(l.v - r.v)); if (op === '*') return N(clean(l.v * r.v));
        if (op === '/' && r.v !== 0) return N(clean(l.v / r.v));
        if (op === '^' && Number.isFinite(Math.pow(l.v, r.v))) return N(clean(Math.pow(l.v, r.v)));
      }
      const z = (q) => isNum(q) && q.v === 0 && !q.label, o = (q) => isNum(q) && q.v === 1 && !q.label;
      if (op === '+') { if (z(l)) return r; if (z(r)) return l; if (key(l) === key(r)) return simp(mul(N(2), l)); }
      if (op === '-') { if (z(r)) return l; if (z(l)) return simp(neg(r)); if (key(l) === key(r)) return N(0); }
      if (op === '*') return rebuild(factors(B('*', l, r), []));
      if (op === '/') {
        if (key(l) === key(r)) return N(1);
        if (o(r)) return l; if (z(l)) return N(0);
        if (isNum(r) && !r.label && !Number.isInteger(r.v)) return simp(mul(N(1 / r.v), l));
        if (isNum(r) && !r.label && l.type === 'bin' && l.op === '*' && isNum(l.l)) return simp(mul(N(l.l.v / r.v), l.r));
      }
      if (op === '^') { if (o(r)) return l; if (z(r)) return N(1); if (o(l)) return N(1); if (l.type === 'bin' && l.op === '^' && isNum(r) && isNum(l.r)) return simp(pow(l.l, N(l.r.v * r.v))); }
      return B(op, l, r);
    }
    default: return x;
  }
}

// ---------- turunan ----------
function diff(x, v) {
  switch (x.type) {
    case 'num': return N(0);
    case 'var': return N(x.name === v ? 1 : 0);
    case 'un': return neg(diff(x.a, v));
    case 'bin': {
      const { l, r } = x, dl = diff(l, v), dr = diff(r, v);
      if (x.op === '+') return add(dl, dr);
      if (x.op === '-') return sub(dl, dr);
      if (x.op === '*') return add(mul(dl, r), mul(l, dr));
      if (x.op === '/') return div(sub(mul(dl, r), mul(l, dr)), pow(r, N(2)));
      if (x.op === '^') {
        if (isConst(r, v)) return mul(mul(r, pow(l, sub(r, N(1)))), dl);
        if (isConst(l, v)) return mul(mul(x, F('ln', l)), dr);
        return mul(x, add(mul(dr, F('ln', l)), div(mul(r, dl), l)));
      }
      throw unsup(`Operator ${x.op}`);
    }
    case 'fn': {
      const u = x.args[0], du = diff(u, v);
      const o = {
        sin: () => F('cos', u), cos: () => neg(F('sin', u)), tan: () => div(N(1), pow(F('cos', u), N(2))),
        ln: () => div(N(1), u), log: () => div(N(1), mul(u, F('ln', N(10)))), log10: () => div(N(1), mul(u, F('ln', N(10)))),
        exp: () => x, sqrt: () => div(N(1), mul(N(2), F('sqrt', u))), akar: () => div(N(1), mul(N(2), F('sqrt', u))),
      }[x.name];
      if (!o) throw unsup(`Turunan ${x.name}`);
      return mul(o(), du);
    }
    default: throw unsup('Bentuk ini');
  }
}

// ---------- polinom & integral ----------
function toPoly(x, v) {
  const addP = (a, b, s = 1) => { const r = { ...a }; for (const k in b) r[k] = (r[k] || 0) + s * b[k]; return r; };
  const mulP = (a, b) => { const r = {}; for (const i in a) for (const j in b) r[+i + +j] = (r[+i + +j] || 0) + a[i] * b[j]; return r; };
  switch (x.type) {
    case 'num': return { 0: x.v };
    case 'var': return x.name === v ? { 1: 1 } : null;
    case 'un': { const p = toPoly(x.a, v); return p && addP({}, p, -1); }
    case 'bin': {
      const a = toPoly(x.l, v), b = toPoly(x.r, v);
      if (!a || !b) return null;
      if (x.op === '+') return addP(a, b);
      if (x.op === '-') return addP(a, b, -1);
      if (x.op === '*') return mulP(a, b);
      if (x.op === '/') return Object.keys(b).length === 1 && b[0] ? addP({}, a, 1 / b[0]) : null;
      if (x.op === '^' && Object.keys(b).length === 1 && b[0] >= 0 && Number.isInteger(b[0]) && b[0] <= 12) { let r = { 0: 1 }; for (let i = 0; i < b[0]; i++) r = mulP(r, a); return r; }
      return null;
    }
    default: return null;
  }
}
const polyNode = (p, v) => Object.keys(p).map(Number).filter((k) => Math.abs(p[k]) > 1e-12).sort((a, b) => b - a)
  .map((k) => (k === 0 ? N(clean(p[k])) : mul(N(clean(p[k])), pow({ type: 'var', name: v }, N(k))))).reduce((a, b) => add(a, b), N(0));

function linear(x, v) {
  try {
    const d = simp(diff(x, v));
    if (!isNum(d) || d.v === 0) return null;
    return { a: d.v, b: ev(x, { [v]: 0 }) };
  } catch (e) { return null; }
}

function integ(x, v) {
  x = simp(x);
  const V = { type: 'var', name: v };
  if (isConst(x, v)) return mul(x, V);
  switch (x.type) {
    case 'var': return div(pow(x, N(2)), N(2));
    case 'un': return neg(integ(x.a, v));
    case 'bin': {
      const { l, r } = x;
      if (x.op === '+') return add(integ(l, v), integ(r, v));
      if (x.op === '-') return sub(integ(l, v), integ(r, v));
      if (x.op === '*') {
        if (isConst(l, v)) return mul(l, integ(r, v));
        if (isConst(r, v)) return mul(r, integ(l, v));
        const p = toPoly(x, v);
        if (p) { const q = {}; for (const k in p) q[+k + 1] = p[k] / (+k + 1); return polyNode(q, v); }
        throw unsup('Integral perkalian fungsi');
      }
      if (x.op === '/') {
        if (isConst(r, v)) return div(integ(l, v), r);
        const lin = linear(r, v);
        if (isConst(l, v) && lin) return div(mul(l, F('ln', F('abs', r))), N(lin.a));
        if (isConst(l, v) && r.type === 'bin' && r.op === '^' && r.l.type === 'var' && isNum(r.r)) return mul(l, integ(pow(r.l, N(-r.r.v)), v));
        throw unsup('Integral hasil bagi');
      }
      if (x.op === '^') {
        const lin = linear(l, v);
        if (lin && isConst(r, v)) {
          if (isNum(r) && r.v === -1) return div(F('ln', F('abs', l)), N(lin.a));
          return div(pow(l, add(r, N(1))), mul(N(lin.a), add(r, N(1))));
        }
        const lr = isConst(l, v) && linear(r, v);
        if (lr) return isE(l) ? div(x, N(lr.a)) : div(x, mul(N(lr.a), F('ln', l)));
      }
      throw unsup('Integral bentuk ini');
    }
    case 'fn': {
      const u = x.args[0], lin = linear(u, v);
      if (!lin) throw unsup(`Integral ${x.name} dari fungsi non-linear`);
      const a = N(lin.a);
      const t = {
        sin: () => div(neg(F('cos', u)), a), cos: () => div(F('sin', u), a), exp: () => div(x, a),
        tan: () => div(neg(F('ln', F('abs', F('cos', u)))), a), ln: () => div(sub(mul(u, F('ln', u)), u), a),
        sqrt: () => div(pow(u, N(1.5)), mul(a, N(1.5))), akar: () => div(pow(u, N(1.5)), mul(a, N(1.5))),
      }[x.name];
      if (!t) throw unsup(`Integral ${x.name}`);
      return t();
    }
    default: throw unsup('Bentuk ini');
  }
}

// ---------- printer ----------
function numStr(val, pp) {
  if (Number.isInteger(val)) return val < 0 && pp >= 2 ? `(${val})` : String(val);
  const fr = fmt.frac(val, 12);
  const s = fr || fmt.num(val);
  return fr || val < 0 ? (pp >= 2 || fr ? `(${s})` : s) : s;
}
const negPart = (r) => {
  if (isNum(r) && !r.label && r.v < 0) return N(-r.v);
  if (r.type === 'un') return r.a;
  if (r.type === 'bin' && r.op === '*' && isNum(r.l) && !r.l.label && r.l.v < 0) return r.l.v === -1 ? r.r : mul(N(-r.l.v), r.r);
  return null;
};
function print(x, g, pp = 0) {
  const wrap = (s, c) => (c ? `(${s})` : s);
  switch (x.type) {
    case 'num': return x.label || numStr(x.v, pp);
    case 'var': return x.name;
    case 'un': return wrap('-' + print(x.a, g, 3), pp >= 2);
    case 'fn': {
      const a = x.args[0];
      if (x.name === 'abs') return `|${print(a, g)}|`;
      if (x.name === 'ln' && a.type === 'fn' && a.name === 'abs') return `ln|${print(a.args[0], g)}|`;
      const nm = x.name === 'sqrt' ? g.sqrt : x.name;
      return `${nm}(${x.args.map((q) => print(q, g)).join(', ')})`;
    }
    case 'bin': {
      const { l, r, op } = x;
      if (op === '+') { const p = negPart(r); return wrap(p ? `${print(l, g, 1)} - ${print(p, g, 2)}` : `${print(l, g, 1)} + ${print(r, g, 1)}`, pp > 1); }
      if (op === '-') return wrap(`${print(l, g, 1)} - ${print(r, g, 2)}`, pp > 1);
      if (op === '*') {
        if (isNum(l) && !l.label) { const rs = print(r, g, 3); return wrap(numStr(l.v, 0) + (/^\d/.test(rs) ? g.dot : '') + rs, pp > 2); }
        const rs = print(r, g, 3), ls = print(l, g, 2);
        const imp = (l.type === 'var' && (r.type === 'var' || rs[0] === '(')) || rs[0] === '(';
        return wrap(ls + (imp ? '' : g.dot) + rs, pp > 2);
      }
      if (op === '/') return wrap(`${print(l, g, 2)}/${print(r, g, 3)}`, pp > 2);
      if (op === '^') {
        const e = r, s = g.sup && isNum(e) && !e.label && Number.isInteger(e.v) && Math.abs(e.v) <= 9 ? fmt.sup(e.v) : '^' + (isNum(e) && Number.isInteger(e.v) || e.type === 'var' ? print(e, g) : `(${print(e, g)})`);
        return print(l, g, 5) + s;
      }
      return '?';
    }
    default: return '?';
  }
}

/** Pecah jumlah/selisih tingkat-atas menjadi suku-suku. */
function terms(x, s = 1, out = []) {
  if (x.type === 'bin' && x.op === '+') { terms(x.l, s, out); terms(x.r, s, out); }
  else if (x.type === 'bin' && x.op === '-') { terms(x.l, s, out); terms(x.r, -s, out); }
  else out.push(s === 1 ? x : neg(x));
  return out;
}

module.exports = { N, simp, diff, integ, print, ev, terms, has, isConst, isNum, linear, toPoly };
