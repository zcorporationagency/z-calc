'use strict';
const config = require('../config');
const { ZError } = require('../utils/guard');
const DEFAULTS = new Set(['pi', 'π', 'e', 'tau', 'ans']);
const FUNCTIONS = new Set(['sin','cos','tan','asin','acos','atan','sec','csc','cot','sinh','cosh','tanh','sqrt','cbrt','abs','log','log10','log2','ln','exp','floor','ceil','round','trunc','sign','min','max','pow','fact','root','logb','hypot','gcd','lcm','comb','perm','sum','mean','avg','fib','__rad']);
// Satuan yang boleh menempel pada angka (20cm, 5 km, 3kg). Satuan 1 huruf wajib menempel.
const UNIT_RE = /^(\s?)(mm|cm|dm|km|mg|kg|ml|ton|liter|detik|menit|jam|hari|m|g)(?![\p{L}\p{N}_])(?:\^(-?\d+))?/u;
function tokenize(input, options = {}) {
  const text = String(input);
  const lim = options.limits || config.get().limits;
  if (text.length > lim.inputLength) throw new ZError(`Input melebihi ${lim.inputLength} karakter`);
  const tokens = []; let i = 0;
  const push = (type, value, start, end = i) => { tokens.push({ type, value, start, end }); if (tokens.length > lim.tokens) throw new ZError('Ekspresi terlalu kompleks: jumlah token melewati batas'); };
  while (i < text.length) {
    const c = text[i];
    if (/\s/.test(c)) { i++; continue; }
    const start = i;
    const nm = text.slice(i).match(/^(?:(?:\d+\.?(?:\d*)|\.\d+)(?:[eE][+-]?\d+)?)/);
    if (nm) {
      i += nm[0].length; const n = Number(nm[0]); if (!Number.isFinite(n)) throw new ZError(`Angka tidak valid: ${nm[0]}`);
      let unit = null;
      if (options.units) {
        const um = text.slice(i).match(UNIT_RE);
        if (um && !(um[1] && um[2].length === 1)) { unit = { u: um[2], e: um[3] ? Number(um[3]) : 1 }; i += um[0].length; }
      }
      push('number', nm[0], start); if (unit) tokens[tokens.length - 1].unit = unit; continue;
    }
    const id = text.slice(i).match(/^[\p{L}_][\p{L}\p{N}_]*/u);
    if (id) { i += id[0].length; const name = id[0].toLowerCase() === 'π' ? 'pi' : id[0].toLowerCase(); push(FUNCTIONS.has(name) || (options.functions && options.functions.has(name)) ? 'function' : DEFAULTS.has(name) ? 'constant' : 'identifier', name, start); continue; }
    const two = text.slice(i, i + 2);
    if (['<=','>=','==','!=','**'].includes(two)) { i += 2; push('operator', two === '**' ? '^' : two, start); continue; }
    if ('+-*/%^=<>!'.includes(c)) { i++; push(c === '(' || c === ')' ? 'paren' : c === ',' || c === ';' ? 'separator' : 'operator', c, start); continue; }
    if ('()[],'.includes(c)) { i++; push(c === ',' ? 'separator' : 'punctuation', c, start); continue; }
    if (c === ';') { i++; push('separator', c, start); continue; }
    if (c === '×' || c === '·') { i++; push('operator', '*', start); continue; }
    if (c === '√') { i++; push('function', 'sqrt', start); continue; }
    if (c === '∛') { i++; push('function', 'cbrt', start); continue; }
    if (c === '÷') { i++; push('operator', '/', start); continue; }
    if (c === 'π') { i++; push('constant', 'pi', start); continue; }
    throw new ZError(`Karakter tidak dikenal "${c}" pada posisi ${i + 1}`);
  }
  push('eof', '', i, i);
  // Tandai perkalian implisit tanpa mengubah perkalian fungsi.
  const out = [];
  const ends = (t) => ['number','constant','identifier'].includes(t.type) || (t.type === 'punctuation' && t.value === ')') || (t.type === 'operator' && t.value === '!');
  const starts = (t) => ['number','constant','identifier','function'].includes(t.type) || (t.type === 'punctuation' && t.value === '(') || (t.type === 'punctuation' && t.value === '[');
  for (let j = 0; j < tokens.length; j++) {
    const a = tokens[j], b = tokens[j + 1]; out.push(a);
    // "2 3", "1.2.3", "1 000 000" bukan perkalian implisit: tolak, jangan diam-diam dikalikan.
    if (b && a.type === 'number' && b.type === 'number') throw new ZError(`Dua angka berurutan tanpa operator: "${text.slice(a.start, b.end)}"`, 'Tulis operatornya (misalnya 2*3). Ribuan: 1.000.000 atau 1000000; desimal: 1,5 atau 1.5');
    if (b && a.type !== 'eof' && ends(a) && starts(b)) {
      const fnCall = a.type === 'function' || (a.type === 'identifier' && options.functions && options.functions.has(a.value));
      if (!fnCall || b.value !== '(') out.push({ type: 'operator', value: '*', start: a.end, end: b.start, implicit: true });
    }
  }
  return out;
}
module.exports = { tokenize };
