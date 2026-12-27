'use strict';
/**
 * Analisis satuan untuk ekspresi seperti 20cm*20cm*20cm → 8000 cm³.
 * Nilai dihitung oleh evaluator biasa; modul ini hanya (1) menyamakan satuan sejenis
 * (5km + 200m → 5.2 km) dan (2) menurunkan satuan hasil (dimensi) dari struktur AST.
 */
const A = require('./ast');
const exactUnits = require('./precision/unit_factors');
const { ZError } = require('../utils/guard');

// kelas → { satuan: faktor ke satuan dasar kelas }
const CLASSES = {
  panjang: { mm: 0.001, cm: 0.01, dm: 0.1, m: 1, km: 1000 },
  massa: { mg: 1e-6, g: 1e-3, kg: 1, ton: 1000 },
  waktu: { detik: 1, menit: 60, jam: 3600, hari: 86400 },
  volume: { ml: 0.001, liter: 1 },
};
const CLASS_OF = {};
for (const [cls, units] of Object.entries(CLASSES)) for (const u of Object.keys(units)) CLASS_OF[u] = cls;

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const sup = (n) => String(n).split('').map((c) => SUP[c] || c).join('');

/** Apakah AST memuat angka bersatuan? */
function hasUnits(ast) {
  let found = false;
  A.walk(ast, (n) => { if (n.type === 'NumberLiteral' && n.unit) found = true; });
  return found;
}

/** Samakan satuan sejenis ke satuan yang pertama muncul (5km + 200m → 5 + 0.2 km). */
function normalizeUnits(ast) {
  const target = {};
  A.walk(ast, (n) => { if (n.type === 'NumberLiteral' && n.unit && !(CLASS_OF[n.unit.u] in target)) target[CLASS_OF[n.unit.u]] = n.unit.u; });
  // walk memanggil visitor pre-order (kiri→kanan), jadi "pertama muncul" = paling kiri.
  const rewrite = (n) => {
    if (!n || typeof n !== 'object') return n;
    if (n.type === 'NumberLiteral' && n.unit) {
      const cls = CLASS_OF[n.unit.u], to = target[cls];
      if (n.unit.u === to) return n;
      // Kali dulu baru bagi; pembulatan hanya dilakukan saat ditampilkan.
      const rational = exactUnits.convertExact(n.value, CLASSES[cls][n.unit.u], CLASSES[cls][to]);
      return A.NumberLiteral(rational ? exactUnits.toNumber(rational) : n.value * CLASSES[cls][n.unit.u] / CLASSES[cls][to], n.raw, { u: to, e: n.unit.e });
    }
    switch (n.type) {
      case 'UnaryExpression': return A.UnaryExpression(n.operator, rewrite(n.argument));
      case 'BinaryExpression': return A.BinaryExpression(n.operator, rewrite(n.left), rewrite(n.right));
      case 'FunctionCall': return A.FunctionCall(n.name, n.args.map(rewrite));
      case 'Comparison': return A.Comparison(n.operator, rewrite(n.left), rewrite(n.right));
      case 'Equation': return A.Equation(rewrite(n.left), rewrite(n.right));
      default: return n;
    }
  };
  return rewrite(ast);
}

const add = (a, b, k = 1) => { const r = { ...a }; for (const [u, e] of Object.entries(b)) { r[u] = (r[u] || 0) + k * e; if (!r[u]) delete r[u]; } return r; };
const same = (a, b) => { const ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every((k) => a[k] === b[k]); };
const empty = (d) => Object.keys(d).length === 0;

function literalInteger(node) {
  if (!node) return null;
  if (node.type === 'NumberLiteral' && !node.unit && Number.isSafeInteger(node.value)) return node.value;
  if (node.type === 'UnaryExpression' && node.operator === '-') {
    const value = literalInteger(node.argument);
    return value === null ? null : -value;
  }
  return null;
}

/** Turunkan dimensi hasil. Melempar ZError ramah bila satuan tidak masuk akal. */
function dimensions(n) {
  switch (n.type) {
    case 'NumberLiteral': return n.unit ? { [n.unit.u]: n.unit.e } : {};
    case 'UnaryExpression': return dimensions(n.argument);
    case 'BinaryExpression': {
      const a = dimensions(n.left), b = dimensions(n.right);
      if (n.operator === '+' || n.operator === '-') {
        if (same(a, b)) return a;
        throw new ZError(`Satuan tidak sama untuk "${n.operator}": ${format(a) || 'tanpa satuan'} dan ${format(b) || 'tanpa satuan'}`, 'Samakan satuannya dulu, mis. 5 km ke m');
      }
      if (n.operator === '*') return add(a, b);
      if (n.operator === '/') return add(a, b, -1);
      if (n.operator === '^') {
        const exponentDimensions = dimensions(n.right);
        if (!empty(exponentDimensions)) throw new ZError('Pangkat pada besaran bersatuan harus tanpa satuan');
        const exponent = literalInteger(n.right);
        if (empty(a)) return {};
        if (exponent === null) throw new ZError('Pangkat pada besaran bersatuan harus berupa integer konstan');
        const result = {};
        for (const [unit, power] of Object.entries(a)) {
          const next = power * exponent;
          if (!Number.isSafeInteger(next)) throw new ZError('Pangkat satuan melewati batas yang didukung');
          if (next) result[unit] = next;
        }
        return result;
      }
      return empty(a) && empty(b) ? {} : add(a, b);
    }
    case 'FunctionCall': {
      const name = String(n.name || '').toLowerCase();
      const args = n.args.map(dimensions);
      const first = args[0] || {};
      const requireDimensionless = (dimension, label) => {
        if (!empty(dimension)) throw new ZError(`${label} harus tanpa satuan, bukan ${format(dimension)}`);
      };
      const requireSame = (list, label) => {
        if (list.some(dimension => !same(dimension, list[0]))) {
          throw new ZError(`Semua argumen ${label} harus memiliki dimensi satuan yang sama`);
        }
        return list[0] || {};
      };
      const powered = (dimension, exponent, label) => {
        if (!Number.isSafeInteger(exponent)) throw new ZError(`${label} pada besaran bersatuan harus berupa integer aman`);
        const out = {};
        for (const [unit, power] of Object.entries(dimension)) {
          const next = power * exponent;
          if (!Number.isSafeInteger(next)) throw new ZError('Pangkat satuan melewati batas yang didukung');
          if (next) out[unit] = next;
        }
        return out;
      };
      if (['abs', 'floor', 'ceil', 'trunc'].includes(name)) return first;
      if (name === 'round') {
        requireDimensionless(args[1] || {}, 'Jumlah digit round');
        return first;
      }
      if (['min', 'max', 'sum', 'mean', 'avg', 'hypot'].includes(name)) return requireSame(args, name);
      if (name === 'sign') { requireDimensionless(first, 'Argumen sign'); return {}; }
      if (name === 'sqrt' || name === 'cbrt') {
        const k = name === 'sqrt' ? 2 : 3, out = {};
        for (const [unit, exponent] of Object.entries(first)) {
          if (exponent % k) throw new ZError(`Akar ${k === 2 ? 'kuadrat' : 'kubik'} dari ${format(first)} tidak menghasilkan satuan bulat`);
          out[unit] = exponent / k;
        }
        return out;
      }
      if (name === 'pow') {
        requireDimensionless(args[1] || {}, 'Eksponen pow');
        const exponent = literalInteger(n.args[1]);
        if (exponent === null) {
          if (!empty(first)) throw new ZError('Eksponen pada besaran bersatuan harus berupa integer konstan');
          return {};
        }
        return powered(first, exponent, 'Eksponen');
      }
      if (name === 'root') {
        requireDimensionless(args[0] || {}, 'Indeks akar');
        const index = literalInteger(n.args[0]);
        if (index === null || index <= 0) throw new ZError('Indeks akar bersatuan harus berupa integer positif konstan');
        const out = {};
        for (const [unit, exponent] of Object.entries(args[1] || {})) {
          if (exponent % index) throw new ZError(`Akar pangkat ${index} dari ${format(args[1])} tidak menghasilkan satuan bulat`);
          out[unit] = exponent / index;
        }
        return out;
      }
      // Fungsi transendental dan logaritma hanya menerima besaran tanpa dimensi.
      const dimensionlessFunctions = new Set([
        'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sec', 'csc', 'cot',
        'log', 'log10', 'log2', 'ln', 'logb', 'exp', 'sinh', 'cosh', 'tanh',
      ]);
      if (dimensionlessFunctions.has(name)) {
        args.forEach((dimension, index) => requireDimensionless(dimension, `Argumen ${index + 1} fungsi ${name}`));
        return {};
      }
      if (args.some(dimension => !empty(dimension))) {
        throw new ZError(`Fungsi ${name} belum memiliki aturan satuan; lepaskan satuan atau gunakan fungsi yang mendukung dimensi`);
      }
      return {};
    }
    default: return {};
  }
}

/** { cm: 3 } → "cm³" ; { km: 1, jam: -1 } → "km/jam" */
function format(d) {
  const pos = Object.entries(d).filter(([, e]) => e > 0), negs = Object.entries(d).filter(([, e]) => e < 0);
  const part = ([u, e]) => (Math.abs(e) === 1 ? u : `${u}${sup(Math.abs(e))}`);
  const top = pos.map(part).join('·');
  if (!negs.length) return top;
  return `${top || '1'}/${negs.map(part).join('·')}`;
}

module.exports = { hasUnits, normalizeUnits, dimensions, format, CLASSES, CLASS_OF };
