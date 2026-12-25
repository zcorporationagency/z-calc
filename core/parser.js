'use strict';
/**
 * Parser: normalisasi input (bahasa alami + simbol) → token → AST (recursive descent, PEMDAS).
 * Node AST: num{v,label} · var{name} · un{a} · bin{op,l,r} · fn{name,args} · fact{a} · rad{a}
 */
const { ZError } = require('../utils/guard');
const fmt = require('../utils/format');

const CONSTS = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };
const UNITS = new Set(['rad', 'radian', 'radians', 'deg', 'derajat', 'degree', 'degrees']);
const RADS = new Set(['rad', 'radian', 'radians']);
const SUPD = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
const NUMRE = '\\d+(?:\\.\\d+)?';
const OPERAND = `(\\([^()]*(?:\\([^()]*\\)[^()]*)*\\)|${NUMRE}|pi|e\\b|[a-z]\\w*)`;
const digs = (m) => [...m].map((c) => SUPD[c]).join('');

/** Samakan semua variasi penulisan ke bentuk kanonik (* / ^ sqrt(...) dst). */
function normalize(input, opt = {}) {
  let s = String(input).replace(/[\u00A0\t]+/g, ' ').trim();
  s = s.replace(/^(?:hitung(?:lah)?|berapa(?:kah)?|calc(?:ulate)?|hasil(?:nya)?(?:\s+dari)?)\s+/i, '');
  s = s.replace(/[\u2212\u2013\u2014]/g, '-');
  // logaritma: ²log 8 · log_2(8) · log basis 2 dari 8 · log 8 basis 2
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)log\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/gi, (_, b, x) => `logb(${digs(b)},${x})`);
  s = s.replace(/log\s*_\s*(\d+(?:\.\d+)?)\s*\(/gi, 'logb($1,');
  s = s.replace(new RegExp(`log\\s*(?:basis|base)\\s*(${NUMRE})\\s*(?:dari|of)?\\s*(${NUMRE})`, 'gi'), 'logb($1,$2)');
  s = s.replace(new RegExp(`log\\s*(${NUMRE})\\s*(?:basis|base)\\s*(${NUMRE})`, 'gi'), 'logb($2,$1)');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + digs(m));
  // akar
  s = s.replace(new RegExp(`akar\\s+pangkat\\s+(${NUMRE})\\s+(?:dari\\s+)?${OPERAND}`, 'gi'), (_, n, x) => `root(${n},${x})`);
  s = s.replace(/akar\s+kuadrat\s+(?:dari\s+)?/gi, 'sqrt ').replace(/akar\s+kubik\s+(?:dari\s+)?/gi, 'cbrt ').replace(/akar\s+dari\s+/gi, 'sqrt ');
  // persen
  s = s.replace(new RegExp(`(${NUMRE})\\s*(?:%|persen)\\s*(?:dari|of)\\s*(${NUMRE}|\\([^()]*\\))`, 'gi'), '($1/100*$2)');
  // kata operator
  const W = [
    [/\b(?:dikalikan(?:\s+dengan)?|dikali(?:\s+dengan)?|kali|times)\b/gi, ' * '],
    [/\b(?:dibagi(?:\s+dengan|\s+oleh)?|bagi)\b/gi, ' / '],
    [/\b(?:ditambah|tambah|plus)\b/gi, ' + '], [/\b(?:dikurangi|kurang|minus)\b/gi, ' - '],
    [/\b(?:modulo|mod)\b/gi, ' mod '], [/\b(?:dipangkatkan|pangkat)\b/gi, ' ^ '],
  ];
  for (const [re, to] of W) s = s.replace(re, to);
  s = s.replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^').replace(/π/g, 'pi').replace(/°/g, ' deg ');
  s = s.replace(/(?<=[\d)])\s*:\s*(?=[\d(.])/g, ' / ');
  if (opt.mulX !== false) s = s.replace(/(?<=[\d)])\s*x\s*(?=[\d(.]|pi\b|sqrt|√|∛)/gi, ' * ');
  if (opt.strip !== false) s = s.replace(/\s*[=?]+\s*$/, '');
  return s.replace(/\s+/g, ' ').trim();
}

const isKnown = (n) => n in CONSTS || UNITS.has(n) || n === 'ans' || n === 'mod';

function tokenize(s, opt = {}) {
  const toks = [], known = opt.isKnown || (() => false);
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const rest = s.slice(i);
    let m = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+(?![a-z]))?/i.exec(rest);
    if (m) { toks.push({ t: 'num', v: parseFloat(m[0]), pos: i }); i += m[0].length; continue; }
    m = /^[A-Za-z_\u00C0-\u024F][A-Za-z_0-9]*/.exec(rest);
    if (m) {
      const w = m[0], lw = w.toLowerCase();
      if (opt.split && w.length > 1 && /^[A-Za-z]+$/.test(w) && !known(lw) && !isKnown(lw)) for (const ch of w) toks.push({ t: 'id', v: ch, pos: i });
      else toks.push({ t: 'id', v: w, pos: i });
      i += w.length; continue;
    }
    if (c === '√') { toks.push({ t: 'id', v: 'sqrt', pos: i++ }); continue; }
    if (c === '∛') { toks.push({ t: 'id', v: 'cbrt', pos: i++ }); continue; }
    if ('+-*/^%!(),'.includes(c)) { toks.push({ t: 'op', v: c, pos: i++ }); continue; }
    if (c === '=') throw new ZError('Tanda "=" tidak valid di ekspresi hitung', 'Untuk persamaan tulis mis. "2x+3=7" atau "x^2-5x+6=0"');
    if (c === '[' || c === ']') throw new ZError('Kurung siku hanya untuk matriks', 'Contoh: det [[1,2],[3,4]]');
    throw new ZError(`Karakter tidak dikenal: "${c}"`, 'Gunakan angka, operator + - × ÷ ^ √ ! dan kurung');
  }
  return toks;
}

const num = (v, label) => (label ? { type: 'num', v, label } : { type: 'num', v });
const bin = (op, l, r) => ({ type: 'bin', op, l, r });

/** Recursive-descent: expr → term → unary → power → postfix → primary. */
function parse(tokens, opt = {}) {
  const isFn = opt.isFn || (() => false);
  let i = 0;
  const peek = (k = 0) => tokens[i + k];
  const isOp = (v, k = 0) => { const t = tokens[i + k]; return !!t && t.t === 'op' && t.v === v; };
  const startsPrimary = (t) => !!t && (t.t === 'num' || (t.t === 'id' && !UNITS.has(t.v.toLowerCase())) || (t.t === 'op' && t.v === '('));
  const unit = (n) => {
    const t = peek();
    if (t && t.t === 'id' && UNITS.has(t.v.toLowerCase())) { i++; return RADS.has(t.v.toLowerCase()) ? { type: 'rad', a: n } : n; }
    return n;
  };
  const expect = (v) => {
    if (!isOp(v)) throw new ZError(`Kurung "${v}" tidak ditemukan`, 'Periksa jumlah kurung buka dan tutup');
    i++;
  };

  function expr() {
    let n = term();
    while (isOp('+') || isOp('-')) { const op = tokens[i++].v; n = bin(op, n, term()); }
    return n;
  }
  function term() {
    let n = unary();
    for (;;) {
      const t = peek();
      if (!t) break;
      if (t.t === 'op' && (t.v === '*' || t.v === '/')) { i++; n = bin(t.v, n, unary()); }
      else if ((t.t === 'op' && t.v === '%') && startsPrimary(peek(1))) { i++; n = bin('%', n, unary()); }
      else if (t.t === 'id' && t.v.toLowerCase() === 'mod') { i++; n = bin('%', n, unary()); }
      // "2 3" / "1.2.3" bukan perkalian implisit: tolak, jangan diam-diam dikalikan.
      else if (t.t === 'num' && tokens[i - 1].t === 'num') throw new ZError('Dua angka berurutan tanpa operator', 'Tulis operatornya (misalnya 2*3). Ribuan: 1.000.000 atau 1000000; desimal: 1,5 atau 1.5');
      else if (startsPrimary(t)) n = bin('*', n, unary()); // perkalian implisit: 5(3), 2pi, (a)(b)
      else break;
    }
    return n;
  }
  function unary() {
    if (isOp('-')) { i++; const a = unary(); return a.type === 'num' && !a.label ? num(-a.v) : { type: 'un', op: '-', a }; }
    if (isOp('+')) { i++; return unary(); }
    return power();
  }
  function power() {
    const b = postfix();
    if (isOp('^')) { i++; return bin('^', b, unary()); } // right-assoc: 2^3^2
    return b;
  }
  function postfix() {
    let n = primary();
    for (;;) {
      if (isOp('!')) { i++; n = { type: 'fact', a: n }; }
      else if (isOp('%') && !startsPrimary(peek(1))) { i++; n = bin('/', n, num(100)); }
      else break;
    }
    return unit(n);
  }
  function primary() {
    const t = tokens[i++];
    if (!t) throw new ZError('Ekspresi belum lengkap', 'Ada operator atau kurung yang menggantung');
    if (t.t === 'num') return num(t.v);
    if (t.t === 'op' && t.v === '(') { const e = unit(expr()); expect(')'); return e; }
    if (t.t === 'op') throw new ZError(`Operator "${t.v}" di tempat yang salah`, 'Periksa urutan angka dan operator');
    const name = t.v.toLowerCase();
    if (name in CONSTS) return num(CONSTS[name], name === 'pi' ? 'π' : name);
    if (isFn(name)) {
      if (isOp('(')) {
        i++;
        const args = [];
        if (!isOp(')')) { do { args.push(unit(expr())); } while (isOp(',') && ++i); }
        expect(')');
        return { type: 'fn', name, args };
      }
      return { type: 'fn', name, args: [unit(unary())] }; // bentuk prefix: sin 30, √16, log 100
    }
    return { type: 'var', name: t.v };
  }

  const ast = expr();
  if (i < tokens.length) throw new ZError(`Token tak terduga: "${tokens[i].v}"`, 'Periksa penulisan; ketik "help" untuk contoh sintaks');
  return ast;
}

// ---------- printer ----------
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 4 };
const G_DEFAULT = { mul: '×', div: '÷', sqrt: '√', cbrt: '∛', sup: true };

/** AST → teks berurutan dengan kurung minimal. */
function toStr(n, g = G_DEFAULT, pp = 0) {
  switch (n.type) {
    case 'num': return n.label || (n.v < 0 && pp > 1 ? `(${fmt.num(n.v)})` : fmt.num(n.v));
    case 'var': return n.name;
    case 'un': { const s = '-' + toStr(n.a, g, 3); return pp > 2 ? `(${s})` : s; }
    case 'rad': return toStr(n.a, g, 5) + ' rad';
    case 'fact': return toStr(n.a, g, 5) + '!';
    case 'fn': {
      const pre = n.name === 'sqrt' || n.name === 'akar' ? g.sqrt : n.name === 'cbrt' ? g.cbrt : n.name;
      return `${pre}(${n.args.map((a) => toStr(a, g, 0)).join(', ')})`;
    }
    case 'bin': {
      const p = PREC[n.op];
      if (n.op === '^') {
        const e = n.r;
        const sup = g.sup && e.type === 'num' && !e.label && Number.isInteger(e.v) && Math.abs(e.v) <= 9 ? fmt.sup(e.v) : null;
        const es = sup || '^' + (e.type === 'num' || e.type === 'var' ? toStr(e, g, 0) : `(${toStr(e, g, 0)})`);
        return toStr(n.l, g, 5) + es;
      }
      const sym = n.op === '*' ? g.mul : n.op === '/' ? g.div : n.op === '%' ? 'mod' : n.op;
      const s = `${toStr(n.l, g, p)} ${sym} ${toStr(n.r, g, p + 1)}`;
      return p < pp ? `(${s})` : s;
    }
    default: return '?';
  }
}

/** Kumpulkan seluruh node (post-order). */
function walk(n, cb) {
  if (n.a) walk(n.a, cb);
  if (n.l) walk(n.l, cb);
  if (n.r) walk(n.r, cb);
  if (n.args) n.args.forEach((x) => walk(x, cb));
  cb(n);
}

module.exports = { CONSTS, UNITS, normalize, tokenize, parse, toStr, walk, isKnown, num, bin };
