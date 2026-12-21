'use strict';
/** Trigonometri: sin cos tan sec csc cot + invers. Default DERAJAT; tambahkan "rad" untuk radian. */
const { ZError } = require('../utils/guard');
const TrigIdentity = require('../core/engines/trigonometric_identity');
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

const SPECIAL_REFERENCE = Object.freeze({
  0: { sin: '0', cos: '1', tan: '0', cot: null },
  30: { sin: '1/2', cos: '√3/2', tan: '√3/3', cot: '√3' },
  45: { sin: '√2/2', cos: '√2/2', tan: '1', cot: '1' },
  60: { sin: '√3/2', cos: '1/2', tan: '√3', cot: '√3/3' },
  90: { sin: '1', cos: '0', tan: null, cot: '0' },
});

function reciprocalExact(value) {
  if (value === null || value === '0') return null;
  const negative = value.startsWith('-');
  const positive = negative ? value.slice(1) : value;
  const reciprocal = ({
    '1': '1',
    '1/2': '2',
    '√2/2': '√2',
    '√3/2': '2√3/3',
    '√3/3': '√3',
    '√3': '√3/3',
  })[positive];
  return reciprocal ? `${negative ? '-' : ''}${reciprocal}` : null;
}

function exactSpecialValue(fn, degrees) {
  if (!Number.isFinite(degrees)) return null;
  const angle = ((degrees % 360) + 360) % 360;
  let reference, sinSign = 1, cosSign = 1;
  if (angle <= 90) reference = angle;
  else if (angle <= 180) { reference = 180 - angle; cosSign = -1; }
  else if (angle <= 270) { reference = angle - 180; sinSign = -1; cosSign = -1; }
  else { reference = 360 - angle; sinSign = -1; }
  const canonical = Object.keys(SPECIAL_REFERENCE).map(Number).find(value => Math.abs(value - reference) < 1e-10);
  if (canonical === undefined) return null;
  const entry = SPECIAL_REFERENCE[canonical];
  const signed = (value, sign) => value === null || value === '0' || sign > 0 ? value : `-${value}`;
  const sine = signed(entry.sin, sinSign);
  const cosine = signed(entry.cos, cosSign);
  const tangent = entry.tan === null ? null : signed(entry.tan, sinSign * cosSign);
  const cotangent = entry.cot === null ? null : signed(entry.cot, sinSign * cosSign);
  const values = {
    sin: sine,
    cos: cosine,
    tan: tangent,
    sec: reciprocalExact(cosine),
    csc: reciprocalExact(sine),
    cot: cotangent,
  };
  return Object.prototype.hasOwnProperty.call(values, fn) ? values[fn] : null;
}


function normalizeIdentitySyntax(input) {
  return String(input).toLowerCase().replace(/²/g, '^2')
    .replace(/\b(sin|cos|tan|cot|sec|csc)\s*\^\s*2\s*\(?\s*([a-z_][a-z_0-9]*)\s*\)?/gi, '$1($2)^2');
}

function simplifyIdentity(input) {
  const proof = TrigIdentity.prove(normalizeIdentitySyntax(input));
  if (proof.status !== 'proved') return null;
  return {
    label: proof.statement,
    result: 1,
    method: proof.method,
    domainNote: proof.domainNote,
  };
}

function solveEquation(input) {
  const match = String(input).trim().match(/^\s*(sin|cos|tan)\s*(?:\(\s*x\s*\)|x)\s*=\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*$/i);
  if (!match) return null;
  const fn = match[1].toLowerCase(), target = Number(match[2]);
  if (!Number.isFinite(target)) throw new ZError('Nilai ruas kanan harus finite');
  if (fn !== 'tan' && (target < -1 || target > 1)) throw new ZError(`${fn}(x)=c tidak memiliki solusi real jika c di luar [-1, 1]`);
  const toDegrees = value => value * 180 / Math.PI;
  const normalize = value => ((value % 360) + 360) % 360;
  let solutions;
  if (fn === 'sin') {
    const alpha = toDegrees(Math.asin(target));
    solutions = [normalize(alpha), normalize(180 - alpha)];
  } else if (fn === 'cos') {
    const alpha = toDegrees(Math.acos(target));
    solutions = [normalize(alpha), normalize(-alpha)];
  } else {
    const alpha = toDegrees(Math.atan(target));
    solutions = [normalize(alpha), normalize(alpha + 180)];
  }
  solutions = solutions.sort((a, b) => a - b).filter((value, index, list) => index === 0 || Math.abs(value - list[index - 1]) > 1e-9);
  return { fn, target, solutions };
}
module.exports = {
  name: 'trigonometri',
  description: 'sin cos tan sec csc cot & invers (asin/acos/atan); default derajat, suffix "rad" untuk radian',
  keywords: ['sin', 'cos', 'tan', 'sinus', 'cosinus', 'tangen', 'asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan', 'sec', 'csc', 'cot', 'trigonometri'],
  patterns: [
    { re: /^\s*(?:eksak\s+trig|exact\s+trig)\s+(?:sin|cos|tan|cot|sec|csc)\b/i, w: 45 },
    { re: /\b(?:identitas|identity)\b.*\b(?:sin|cos|tan|cot|sec|csc)\b/i, w: 40 },
    { re: /\b(?:sin|cos|tan)\s*(?:\(\s*x\s*\)|x)\s*=/i, w: 40 },
    { re: /\b(?:sin|cos|tan|cot|sec|csc|asin|acos|atan|arcsin|arccos|arctan)\b/i, w: 5 },
  ],
  formulas: { sin: 'sin θ = depan / miring', cos: 'cos θ = samping / miring', tan: 'tan θ = depan / samping', identitas: 'sin²θ + cos²θ = 1', konversi: 'rad = derajat × π / 180' },
  note: 'sin = depan/miring · cos = samping/miring · tan = depan/samping (derajat; tulis "rad" untuk radian)',
  functions: {
    sin: ([x], m) => Math.sin(r(x, m)), cos: ([x], m) => Math.cos(r(x, m)), tan,
    sec: ([x], m) => 1 / nz(Math.cos(r(x, m)), 'sec'), csc: ([x], m) => 1 / nz(Math.sin(r(x, m)), 'csc'),
    cot: ([x], m) => 1 / nz(Math.sin(r(x, m)), 'cot') * Math.cos(r(x, m)),
    asin, arcsin: asin, acos, arccos: acos, atan, arctan: atan,
  },
  solve(input, ctx) {
    const exactRequest = String(input).match(/^\s*(?:eksak\s+trig|exact\s+trig)\s+(sin|cos|tan|sec|csc|cot)\s*\(?\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*\)?\s*(?:derajat|degrees?|deg|°)?\s*$/i);
    if (exactRequest) {
      const fn = exactRequest[1].toLowerCase(), angle = Number(exactRequest[2]);
      const exact = exactSpecialValue(fn, angle);
      if (exact === null) throw new ZError(`Tidak ada representasi eksak yang didukung untuk ${fn}(${angle}°), atau nilainya tidak terdefinisi`);
      return {
        formula: ['Nilai eksak fungsi trigonometri pada sudut istimewa'],
        subst: `${fn}(${angle}°)`,
        steps: ['Gunakan tabel nilai eksak sudut istimewa dan tanda kuadran'],
        result: exact,
        resultLines: [`${fn}(${angle}°) = ${exact}`],
        notes: ['Hasil merupakan representasi eksak, bukan pembulatan floating-point.'],
      };
    }
    const identity = simplifyIdentity(input);
    if (identity) {
      return {
        formula: ['Pembuktian identitas melalui normalisasi trigonometri dan aljabar rasional eksak'],
        subst: identity.label,
        steps: ['Ubah tan, cot, sec, dan csc menjadi rasio sin/cos', 'Terapkan identitas Pythagoras dan rumus penjumlahan sudut yang didukung', 'Selisih ruas kiri dan kanan ternormalisasi menjadi nol'],
        result: identity.result,
        resultLines: ['TERBUKTI: selisih kedua ruas = 0'],
        notes: [identity.domainNote, 'Pembuktian bersifat simbolik untuk kelas transformasi yang didukung; bukan pembuktian semua identitas trigonometri yang mungkin.'],
      };
    }
    if (/\b(?:identitas|identity|buktikan|prove|verifikasi|verify)\b/i.test(String(input))) {
      throw new ZError('Identitas belum dapat dibuktikan oleh aturan simbolik yang tersedia. Sistem tidak akan menganggap identitas benar hanya dari pengujian numerik.');
    }
    const equation = solveEquation(input);
    if (equation) {
      const lines = equation.solutions.map((value, index) => `x${index + 1 === 1 ? '₁' : '₂'} = ${Number(value.toPrecision(12))}`);
      return {
        formula: [`Penyelesaian ${equation.fn}(x) = ${equation.target}`],
        subst: `x ∈ [0°, 360°)`,
        steps: ['Gunakan fungsi invers trigonometri dan simetri kuadran', 'Solusi ditampilkan dalam satu periode derajat'],
        result: equation.solutions,
        resultLines: lines.length ? lines : ['Tidak ada solusi dalam satu periode'],
        notes: ['Solusi real umum diperoleh dengan menambahkan periode 360° untuk sin/cos atau 180° untuk tan.'],
      };
    }
    const solved = ctx.evalExpr(input);
    try {
      const ast = ctx.parse(input);
      if (ast.type === 'fn' && ast.args && ast.args.length === 1 && ['sin','cos','tan','sec','csc','cot','asin','arcsin','acos','arccos','atan','arctan'].includes(ast.name)) {
        const arg = ast.args[0];
        const radians = arg.type === 'rad';
        const valueNode = radians ? arg.a : arg;
        if (valueNode && valueNode.type === 'num' && Number.isFinite(valueNode.v)) {
          solved.verificationSpec = { kind: 'trigonometry', context: { fn: ast.name, x: valueNode.v, radians } };
          if (!radians) {
            const exact = exactSpecialValue(ast.name, valueNode.v);
            if (exact !== null) solved.notes = [...(solved.notes || []), `Nilai eksak sudut istimewa: ${ast.name}(${valueNode.v}°) = ${exact}`];
          }
        }
      }
    } catch { /* bentuk trig lain tetap bisa dihitung tetapi tidak diberi klaim verifier */ }
    return solved;
  },
  exactSpecialValue,
  solveEquation,
  simplifyIdentity,
};
