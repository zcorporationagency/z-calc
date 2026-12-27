'use strict';
/**
 * Evaluator: eksekusi AST + penyusun langkah reduksi (step-by-step) + konteks modul + pipeline multi-modul.
 * Hasil solve() modul: { formula, subst, substLabel, steps[], notes[], result, resultLines, label, unit, chain[] }
 */
const P = require('./parser');
const router = require('./router');
const fmt = require('../utils/format');
const modulo = require('../utils/modulo');
const { clean, snap, trigZero } = require('./precision/ops');
const finance = require('../modules/keuangan');
const { ZError, finite } = require('../utils/guard');

/** Hitung nilai sebuah AST. vars = nilai variabel (mis. {x:2, ans:15}). */
function evalNode(n, ctx, vars = {}) {
  const ev = (x) => evalNode(x, ctx, vars);
  switch (n.type) {
    case 'num': return n.v;
    case 'var':
      if (vars[n.name] !== undefined) return vars[n.name];
      if (n.name === 'ans') throw new ZError('Belum ada hasil sebelumnya (ans)', 'Hitung sesuatu dulu, lalu pakai "ans"');
      throw new ZError(`Variabel "${n.name}" belum punya nilai`, 'Contoh: "volume bola r=7", atau pakai "ans" untuk hasil terakhir');
    case 'un': return -ev(n.a);
    case 'rad': return ev(n.a);
    case 'fact': {
      const v = ev(n.a);
      if (!Number.isInteger(v) || v < 0) throw new ZError('Faktorial hanya untuk bilangan bulat ≥ 0');
      if (v > 170) throw new ZError('Faktorial terlalu besar (maks 170!)');
      let r = 1; for (let k = 2; k <= v; k++) r *= k;
      return r;
    }
    case 'fn': {
      const f = ctx.fns[n.name];
      if (!n.args.length) throw new ZError(`Fungsi ${n.name} butuh argumen`);
      const args = n.args.map(ev);
      const radians = n.args[0].type === 'rad';
      const out = finite(f(args, { rad: radians }), `Hasil ${n.name}`);
      return clean(trigZero(n.name, out, args[0], radians));
    }
    case 'bin': {
      const a = ev(n.l), b = ev(n.r);
      switch (n.op) {
        case '+': return clean(snap(a + b, a, b));
        case '-': return clean(snap(a - b, a, b));
        case '*': return clean(a * b);
        case '/': if (b === 0) throw new ZError('Pembagian dengan nol', 'Penyebut tidak boleh 0'); return clean(a / b);
        case '%': if (b === 0) throw new ZError('Modulo dengan nol', 'Pembagi tidak boleh 0'); return clean(modulo(a, b));
        case '^': {
          const r = Math.pow(a, b);
          if (Number.isNaN(r)) throw new ZError('Hasil berupa bilangan kompleks (belum didukung)', 'Basis negatif dengan pangkat pecahan tidak real');
          return clean(r);
        }
        default: throw new ZError(`Operator ${n.op} tidak dikenal`);
      }
    }
    default: throw new ZError('Node ekspresi tidak dikenal');
  }
}

// ---------- reduksi langkah-demi-langkah ----------
const lit = (x) => x.type === 'num';
const mk = (v) => ({ type: 'num', v });

function bind(n, vars) { // ganti variabel dengan angkanya
  switch (n.type) {
    case 'num': return n;
    case 'var': {
      if (vars[n.name] === undefined) return n;
      return n.name === 'ans' ? { type: 'num', v: vars.ans, label: 'ans' } : mk(vars[n.name]);
    }
    case 'fn': return { ...n, args: n.args.map((a) => bind(a, vars)) };
    case 'bin': return { ...n, l: bind(n.l, vars), r: bind(n.r, vars) };
    default: return { ...n, a: bind(n.a, vars) };
  }
}
function labels(n, acc) {
  P.walk(n, (x) => { if (x.type === 'num' && x.label) acc.set(x.label, x.v); });
  return acc;
}
function unlabel(n) {
  switch (n.type) {
    case 'num': return mk(n.v);
    case 'var': return n;
    case 'fn': return { ...n, args: n.args.map(unlabel) };
    case 'bin': return { ...n, l: unlabel(n.l), r: unlabel(n.r) };
    default: return { ...n, a: unlabel(n.a) };
  }
}

/** Satu langkah reduksi: ganti sub-ekspresi terdalam (kiri→kanan, sesuai prioritas pohon) dengan nilainya. */
function step(n, ctx) {
  const show = (x) => P.toStr(x, ctx.g);
  const done = (node, text) => ({ node, desc: text });
  const into = (child, key) => { const s = step(child, ctx); return s && { node: { ...n, [key]: s.node }, desc: s.desc }; };
  switch (n.type) {
    case 'num': case 'var': return null;
    case 'rad': return lit(n.a) ? done(mk(n.a.v), '') : into(n.a, 'a');
    case 'un': case 'fact':
      if (!lit(n.a)) return into(n.a, 'a');
      return done(mk(evalNode(n, ctx)), `${show(n)} = ${fmt.num(evalNode(n, ctx))}`);
    case 'fn': {
      const idx = n.args.findIndex((a) => !(lit(a) || (a.type === 'rad' && lit(a.a))));
      if (idx >= 0) {
        const s = step(n.args[idx], ctx);
        if (!s) return null;
        const args = n.args.slice(); args[idx] = s.node;
        return { node: { ...n, args }, desc: s.desc };
      }
      const v = evalNode(n, ctx);
      return done(mk(v), `${show(n)} = ${fmt.num(v)}`);
    }
    case 'bin': {
      if (!lit(n.l)) return into(n.l, 'l');
      if (!lit(n.r)) return into(n.r, 'r');
      const v = evalNode(n, ctx);
      return done(mk(v), `${show(n)} = ${fmt.num(v)}`);
    }
    default: return null;
  }
}

/** Evaluasi dengan jejak langkah. Mengembalikan { steps:[str], value }. */
function evalWithSteps(ast, ctx, vars = {}) {
  let cur = bind(ast, vars);
  const steps = [], notes = labels(cur, new Map());
  if (notes.size) { steps.push([...notes].map(([k, v]) => `${k} = ${fmt.num(v)}`).join(',  ')); cur = unlabel(cur); }
  if (cur.type === 'rad') cur = cur.a;
  for (let guard = 0; cur.type !== 'num' && guard < 300; guard++) {
    const s = step(cur, ctx);
    if (!s) throw new ZError('Ekspresi tidak dapat disederhanakan', 'Pastikan semua variabel punya nilai');
    cur = s.node;
    if (s.desc) steps.push(cur.type === 'num' ? s.desc : `${s.desc}   ${ctx.g.arrow} ${P.toStr(cur, ctx.g)}`);
  }
  return { steps, value: finite(cur.v) };
}

// ---------- konteks & solver ekspresi ----------
const G_U = { mul: '×', div: '÷', sqrt: '√', cbrt: '∛', sup: true, arrow: '→', dot: '·' };
const G_A = { mul: '*', div: '/', sqrt: 'sqrt', cbrt: 'cbrt', sup: false, arrow: '->', dot: '*' };

function createContext({ registry, unicode = true }) {
  const fns = {}, owner = {};
  for (const m of registry) for (const [k, f] of Object.entries(m.functions || {})) { fns[k.toLowerCase()] = f; owner[k.toLowerCase()] = m.file; }
  const g = unicode ? G_U : G_A;
  const ctx = { registry, fns, owner, unicode, g, ans: undefined, router, fmt };
  ctx.t = (s) => (unicode ? s : fmt.toAscii(s));
  ctx.isFn = (n) => Object.prototype.hasOwnProperty.call(fns, n);
  /** Teks → AST. opt: {split, mulX:false, strip:false} untuk mode simbolik/aljabar. */
  ctx.parse = (text, opt = {}) => {
    const toks = P.tokenize(P.normalize(text, opt), { split: opt.split, isKnown: ctx.isFn });
    return P.parse(toks, { isFn: ctx.isFn });
  };
  ctx.show = (x) => P.toStr(typeof x === 'string' ? ctx.parse(x) : x, g);
  ctx.evalAst = (ast, vars = {}) => evalNode(ast, ctx, { ans: ctx.ans, ...vars });
  ctx.calc = (text, vars) => ctx.evalAst(ctx.parse(text), vars);
  ctx.evalSteps = (text, vars) => evalWithSteps(typeof text === 'string' ? ctx.parse(text) : text, ctx, { ans: ctx.ans, ...vars });
  ctx.evalExpr = (text) => solveExpression(text, ctx);
  return ctx;
}

/** Modul-modul yang terlibat dalam sebuah ekspresi (urut evaluasi). */
function usedModules(ast, ctx) {
  const out = [];
  P.walk(ast, (n) => {
    let f = null;
    if (n.type === 'fn') f = ctx.owner[n.name];
    else if (n.type === 'bin') f = n.op === '^' ? 'pangkat_akar.js' : 'aritmatika.js';
    else if (n.type === 'fact') f = 'aritmatika.js';
    if (f && !out.includes(f)) out.push(f);
  });
  return out.length ? out : ['aritmatika.js'];
}

function solveExpression(text, ctx) {
  const ast = ctx.parse(text);
  const chain = usedModules(ast, ctx);
  const { steps, value } = evalWithSteps(ast, ctx, { ans: ctx.ans });
  const notes = chain.map((f) => (ctx.registry.find((m) => m.file === f) || {}).note).filter(Boolean).map(ctx.t);
  let unit = '';
  if (ast.type === 'fn' && ctx.fns[ast.name].angleOut) unit = ast.args[0].type === 'rad' ? 'rad' : ctx.t('°');
  return {
    formula: notes, substLabel: 'Ekspresi', subst: ctx.show(ast),
    steps: steps.length ? steps : ['Ekspresi sudah berupa satu nilai'], result: value, unit, chain,
  };
}

/** Pipeline utama: pecah segmen → route → solve → rantai hasil (ans). */
function execute(raw, ctx) {
  const saved = ctx.ans;
  const segments = [];
  try {
    // soal cerita yang dikenali utuh tidak dipotong pada kata "lalu"/"terus"
    const story = (ctx.registry.find((m) => m.file === 'soal.js') || {}).families?.some((f) => f.re.exec(raw)) || finance.isSequentialInput(raw);
    (story ? [raw] : router.splitSegments(raw)).forEach((part, i) => {
      const text = router.relative(part, i);
      const r = router.route(text, ctx.registry);
      const solved = r.module.solve(r.input, ctx);
      solved.chain = solved.chain && solved.chain.length ? solved.chain : [r.module.file];
      segments.push({ input: text, module: r.module.file, ranking: r.ranking, solved });
      if (typeof solved.result === 'number') ctx.ans = solved.result;
    });
  } catch (e) { ctx.ans = saved; throw e; }
  const chain = [...new Set(segments.flatMap((s) => s.solved.chain))];
  return { input: raw, segments, chain, final: segments[segments.length - 1].solved, ans: ctx.ans };
}

module.exports = { createContext, execute, evalNode, evalWithSteps, solveExpression, clean };
