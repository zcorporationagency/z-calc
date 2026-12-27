'use strict';
/**
 * Verifikasi hasil: dipisah dari pipeline.js supaya alur eksekusi mudah dibaca.
 * Memasang run.final.verification sesuai jenis soal (angka, persamaan, sistem, turunan, integral, matriks).
 * Aritmetika memakai evaluator referensi AST terpisah (cakupannya parsial);
 * turunan/integral memakai pembandingan numerik. Bentuk yang tidak didukung atau
 * tidak aman dikonversi ke Number harus diberi status konservatif.
 */
const parser = require('./expr-parser');
const expr = require('./expression-evaluator');
const AST = require('./ast');
const numeric = require('./engines/numeric');
const exactForm = require('./exact');
const verifier = require('./engines/independent_verifier');
const config = require('../config');

/** Ada literal bilangan bulat yang tidak dapat direpresentasikan eksak sebagai Number (> 2^53 − 1)? */
function hasUnsafeIntegerLiteral(ast) {
  let found = false;
  AST.walk(ast, (node) => {
    if (node.type === 'NumberLiteral' && !node.unit && /^\d+$/.test(String(node.raw || '')) && !Number.isSafeInteger(Number(node.raw))) found = true;
  });
  return found;
}

function equationVariableCount(input) {
  try {
    const ast = parser.parse(String(input || ''));
    const names = new Set();
    AST.walk(ast, node => {
      if (node.type === 'Variable' && !['pi', 'e', 'tau', 'ans'].includes(String(node.name).toLowerCase())) names.add(String(node.name).toLowerCase());
    });
    return names.size;
  } catch { return 0; }
}

const EXACT_SPEC_KINDS = new Set(['finance-exact', 'statistics-exact']);
/**
 * Modul legacy (konversi, geometri, fisika, …) menghitung dengan Number. Bila input memuat angka yang tidak muat di Number
 * (> 15 digit / > 2^53) atau hasilnya melewati 2^53, digit terakhir tidak dijamin: beri peringatan dan jangan beri label VERIFIED.
 */
function applyPrecisionGuard(run, exactSpec) {
  const final = run.final;
  if (!final || run.path !== 'legacy' || exactSpec) return;
  // Hasil yang sudah BigInt/Decimal dan diverifikasi eksak oleh modulnya tidak perlu dikoreksi.
  const method = String(final.verification && final.verification.method || '');
  if (typeof final.result === 'bigint' || /bigint|exact|integer|rational/i.test(method)) return;
  // Hanya bilangan bulat yang dinilai: literal desimal panjang (mis. 0.15915494309189535) memang didefinisikan sebagai double.
  const lossyInput = (String(run.input).match(/\d+(?:[.,]\d+)*/g) || []).filter((token) => /^\d+$/.test(token) || /^\d{1,3}(?:[.,]\d{3})+$/.test(token)).some((token) => {
    const digits = token.replace(/[.,]/g, '').replace(/^0+/, '');
    return digits.length > 16 || (digits.length === 16 && Number(digits) > Number.MAX_SAFE_INTEGER);
  });
  const lossyResult = typeof final.result === 'number' && Number.isInteger(final.result) && Math.abs(final.result) > Number.MAX_SAFE_INTEGER && !/\d\s*e[+-]?\d/i.test(String(run.input)); // notasi ilmiah memang meminta double
  if (!lossyInput && !lossyResult) return;
  const message = 'Perhitungan modul ini memakai Number (±15–16 digit signifikan); angka input/hasil melewati 2^53 sehingga digit terakhir tidak dijamin eksak. Untuk presisi penuh pakai ekspresi aritmetika biasa (BigInt/Decimal eksak).';
  final.warnings = [...(Array.isArray(final.warnings) ? final.warnings : []), message];
  const status = final.verification && final.verification.status;
  if (status === verifier.STATUS.VERIFIED || status === verifier.STATUS.CALCULATION_OK || status === verifier.STATUS.APPROXIMATE || status === verifier.STATUS.FAILED) {
    final.verification = { status: verifier.STATUS.PRECISION_LIMITED, method: 'number-precision-guard', residual: null, tolerance: null, reason: message };
  }
}

function attachVerification(pl, run) {
    if (config.get().features.verify && run.final) {
      if ((run.segments || []).length > 1 && run.final.verification) return run; // rantai "… lalu …": pakai verifikasi tahap terakhir
      const value = run.final.result;
      if (run.final.verificationSpec) {
        const spec = run.final.verificationSpec;
        run.__exactSpec = EXACT_SPEC_KINDS.has(spec.kind);
        run.final.verification = verifier.verify({ ...spec, answer: value, context: spec.context || {} });
        delete run.final.verificationSpec;
      } else if (run.path === 'legacy' && (run.chain || []).includes('aritmatika.js') && (typeof value === 'number' || typeof value === 'bigint' || value instanceof numeric.Decimal)) {
        // Modul aritmatika legacy memakai evaluator kompatibilitas; parse ulang dengan AST
        // kanonis agar operasi seperti kata `mod` diverifikasi oleh interpreter referensi.
        try {
          const source = String(run.input).replace(/\bmod(?:ulo)?\b/gi, '%');
          const ast = parser.parse(source, { functions: pl.functionNames(), units: true });
          const numericAnswer = value instanceof numeric.Decimal ? value.toNumber() : Number(value);
          if (typeof value === 'bigint' && !Number.isSafeInteger(numericAnswer)) {
            run.final.verification = { status: verifier.STATUS.PRECISION_LIMITED, method: 'integer-range-check', residual: null, tolerance: null, reason: 'Hasil integer besar tidak aman dikonversi ke Number untuk pemeriksaan AST; nilai eksak tetap dipertahankan.' };
          } else {
            run.final.verification = verifier.verify({ kind: 'numeric', ast, answer: numericAnswer, context: { variables: pl.variables(), ans: ('_ansBefore' in pl) ? pl._ansBefore : pl.ctx.ans, angle: pl.angleMode, userFunctions: pl.userFunctions() } });
          }
        } catch { /* input aritmatika yang tidak dapat direpresentasikan AST tetap belum terverifikasi */ }
      } else if (run.chain.includes('expression-evaluator') && (typeof value === 'number' || typeof value === 'bigint' || value instanceof numeric.Decimal)) {
        const numericAnswer = value instanceof numeric.Decimal ? value.toNumber() : Number(value);
        if (typeof value === 'bigint') {
          const exactInteger = verifier.verify({ kind: 'integer-expression', ast: run.verifyAst, answer: value.toString() });
          run.final.verification = exactInteger.status === verifier.STATUS.UNVERIFIED
            ? { status: verifier.STATUS.PRECISION_LIMITED, method: 'integer-range-check', residual: null, tolerance: null, reason: 'Hasil BigInt dipertahankan eksak, tetapi bentuk AST belum didukung evaluator BigInt independen.' }
            : exactInteger;
        } else if (typeof value === 'number' && run.verifyAst && hasUnsafeIntegerLiteral(run.verifyAst)) {
          // Ekspresi memuat bilangan bulat > 2^53 tetapi hasilnya Number (mis. gcd(…, 3) atau selisih dua bilangan besar):
          // evaluator referensi berbasis Number akan membaca literalnya sudah dibulatkan, jadi tidak boleh dipakai.
          const exactInteger = Number.isSafeInteger(value)
            ? verifier.verify({ kind: 'integer-expression', ast: run.verifyAst, answer: String(value) })
            : { status: verifier.STATUS.UNVERIFIED };
          run.final.verification = exactInteger.status === verifier.STATUS.UNVERIFIED
            ? { status: verifier.STATUS.PRECISION_LIMITED, method: 'integer-range-check', residual: null, tolerance: null, reason: 'Ekspresi memuat bilangan bulat di luar rentang aman Number; pembanding referensi berbasis Number tidak dapat dipakai dan bentuk ini belum didukung evaluator BigInt independen.' }
            : exactInteger;
        } else {
          // Exact rational cross-check runs independently of the decimal evaluator.
          const fraction = run.verifyAst && exactForm.fractionForDisplay(run.verifyAst);
          if (fraction) {
            run.final.exact = { kind: 'rational', numerator: fraction.n.toString(), denominator: fraction.d.toString(), formatted: fraction.toString() };
            run.final.verification = verifier.verify({
              kind: 'rational-expression', ast: run.verifyAst,
              context: { answerNumerator: fraction.n.toString(), answerDenominator: fraction.d.toString() },
            });
          } else {
            const decimalOutOfRange = value instanceof numeric.Decimal &&
              (!Number.isFinite(numericAnswer) || (numericAnswer === 0 && value.compare(0) !== 0));
            run.final.verification = decimalOutOfRange
              ? { status: verifier.STATUS.PRECISION_LIMITED, method: 'decimal-range-check', residual: null, tolerance: null, reason: 'Nilai Decimal berada di luar rentang Number; representasi eksak dipertahankan tetapi pembandingan numerik independen belum dapat dilakukan.' }
              : verifier.verify({ kind: 'numeric', ast: run.verifyAst, input: run.symbolic || run.input, answer: numericAnswer, context: { variables: pl.variables(), ans: ('_ansBefore' in pl) ? pl._ansBefore : pl.ctx.ans, angle: pl.angleMode, functions: pl.expressionFunctions(), userFunctions: pl.userFunctions() } });
          }
        }
      } else if (run.path === 'canonical' && (run.chain || []).includes('functions') && /definisi fungsi/i.test((run.final.formula || []).join(' '))) {
        run.final.verification = { status: verifier.STATUS.NOT_APPLICABLE, method: 'function-definition-command', residual: null, tolerance: null, reason: 'Perintah ini menyimpan definisi fungsi; tidak ada hasil numerik untuk diuji.' };
      } else if (run.path === 'canonical' && Array.isArray(value) && (run.chain || []).includes('expression-evaluator') && /^\s*\[\s*\[/.test(run.input)) {
        try {
          const ast = parser.parse(run.input, { functions: pl.functionNames(), units: true });
          const readMatrix = node => node && node.type === 'MatrixExpression'
            ? node.rows.map(row => row.map(cell => verifier.evaluateReferenceAst ? verifier.evaluateReferenceAst(cell) : Number(cell.value)))
            : null;
          if (ast.type === 'BinaryExpression' && ast.left.type === 'MatrixExpression' && ast.right.type === 'MatrixExpression' && ['+','-','*'].includes(ast.operator)) {
            const left = readMatrix(ast.left), right = readMatrix(ast.right);
            run.final.verification = verifier.verify({ kind: 'matrix-operation', answer: value, context: { operator: ast.operator, left, right } });
          }
        } catch { /* operasi matriks di luar bentuk referensi tidak diklaim terverifikasi */ }
      } else if (run.path === 'canonical' && Array.isArray(value) && /^\s*solve\s*\(/i.test(run.input)) {
        try {
          const ast = parser.parse(run.input, { functions: pl.functionNames() });
          run.final.verification = verifier.verify({ kind: 'matrix-solve-expression', input: run.input, ast, answer: value, context: { variables: pl.variables(), ans: pl.ctx.ans, angle: pl.angleMode } });
        } catch { /* konteks matriks tidak dapat diekstrak: jangan klaim terverifikasi */ }
      } else if (run.path === 'legacy' && run.intent && run.intent.intent === 'equation' && (/(?:;|,\s*[a-z_]\w*\s*[^,]*=)/i.test(run.input) || ((run.final.result === 'tak hingga solusi' || run.final.result === 'tidak ada solusi') && equationVariableCount(run.input) > 1))) {
        const values = {};
        for (const line of (Array.isArray(run.final.resultLines) ? run.final.resultLines : [])) {
          const match = String(line).match(/^\s*([a-z_]\w*)\s*=\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?)\s*$/i);
          if (match) values[match[1].toLowerCase()] = Number(match[2]);
        }
        const normalizedSystem = String(run.input)
          .replace(/^\s*(?:(?:tolong\s+)?selesaikan\s+)?sistem(?:\s+persamaan)?\s+/i, '')
          .trim();
        const equations = normalizedSystem.includes(';')
          ? normalizedSystem.split(';')
          : normalizedSystem.split(/,\s*(?=[a-z_]\w*\s*[^,]*=)/i);
        if (run.final.result === 'tak hingga solusi' || run.final.result === 'tidak ada solusi') {
          run.final.verification = {
            status: verifier.STATUS.NOT_APPLICABLE,
            method: 'linear-system-rank-classification',
            residual: null,
            tolerance: null,
            reason: 'Tidak ada vektor solusi tunggal untuk diuji dengan substitusi; hasil menyatakan klasifikasi rank sistem, bukan nilai solusi tunggal.',
          };
        } else {
          run.final.verification = verifier.verify({
            kind: 'equation-system',
            input: run.input,
            answer: values,
            context: { equations: equations.map(part => part.trim()).filter(Boolean), variables: pl.variables() },
          });
        }
      } else if (run.path === 'legacy' && run.intent && run.intent.intent === 'equation') {
        const lines = Array.isArray(run.final.resultLines) ? run.final.resultLines : [];
        const parsedRoots = lines.map(line => {
          const match = String(line).match(/=\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?)(?:\s|$)/i);
          return match ? Number(match[1]) : NaN;
        });
        // nilai asli dari solver didahulukan: teks seperti "1×10⁻⁸" tidak terbaca ulang oleh regex di atas
        const exactValues = run.final.solutionValues;
        const roots = Array.isArray(exactValues) && exactValues.length && exactValues.every(Number.isFinite)
          ? exactValues
          : lines.length && parsedRoots.every(Number.isFinite)
          ? parsedRoots
          : (typeof value === 'number' && Number.isFinite(value) ? [value] : []);
        const complexMatch = String(value || '').match(/=\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s*±\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s*i\b/i);
        const complexRoots = run.final.allRoots || (complexMatch ? [
          { re: Number(complexMatch[1]), im: Number(complexMatch[2]) },
          { re: Number(complexMatch[1]), im: -Number(complexMatch[2]) },
        ] : []);
        let variable = 'x', isEquation = false;
        try {
          const equationAst = parser.parse(run.input, { functions: pl.functionNames() });
          isEquation = equationAst.type === 'Equation';
          const names = new Set();
          AST.walk(equationAst, node => {
            if (node.type === 'Variable' && !['pi', 'e', 'tau', 'ans'].includes(node.name.toLowerCase())) names.add(node.name.toLowerCase());
          });
          if (names.size) variable = [...names][0];
        } catch { /* gunakan variabel default x bila persamaan tidak dapat diparse */ }
        if (isEquation) run.final.verification = verifier.verify({ kind: 'equation', input: run.input, answer: roots, context: { equation: run.input, variable, complexRoots, variables: pl.variables(), angle: pl.angleMode } });
      } else if (run.intent && run.intent.intent === 'calculus' && run.path === 'legacy') {
        const unicodeMath = text => String(text || '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => `^${'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)}`).replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/\b(sin|cos|tan|asin|acos|atan|ln|log|exp)\s+([a-z])\b/gi, '$1($2)').replace(/\|([^|]+)\|/g, '(abs($1))');
        const derivative = run.input.match(/^(?:turunan|derivatif)\s+(.+)$/i) || run.input.match(/^d\/d[a-z]\s*\(?(.+?)\)?$/i);
        const integral = run.input.match(/^integral\s+(.+?)(?:\s+dx)?$/i);
        const boundToken = '-?(?:\\d+(?:\\.\\d+)?|pi|tau|e)';
        const definite = run.input.match(new RegExp(`^\\s*(?:integral|integrasi)\\s+(?:tentu\\s+)?(?:dari\\s+)?(${boundToken})\\s+(?:sampai|hingga|s/d|sd|to)\\s+(${boundToken})\\s+(.+?)\\s*(?:d[a-z])?\\s*$`, 'i'));
        const compactDefinite = run.input.match(/^\s*(?:integral|integrasi|∫)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(.+?)\s*(?:d[a-z])?\s*$/i);
        const definiteMatch = definite || compactDefinite;
        const infiniteLimit = run.input.match(/^\s*(?:limit|lim)\s+([a-z_]\w*)\s*(?:approaches?|menuju|->|→|=|to)\s*([+-]?(?:inf(?:inity)?|∞))\s+(.+)$/i);
        if (/^\s*turunan\s+implisit\b/i.test(run.input)) {
          run.final.verification = { status: verifier.STATUS.NOT_APPLICABLE, method: 'implicit-derivative-symbolic', residual: null, tolerance: null, reason: 'Hasil turunan implisit disajikan secara simbolik; pemeriksa numerik independen belum menguji kurva level secara parametrik.' };
        } else if (/\by\s*''\s*.*=/i.test(run.input)) {
          run.final.verification = { status: verifier.STATUS.NOT_APPLICABLE, method: 'constant-coefficient-ode-symbolic', residual: null, tolerance: null, reason: 'Solusi ODE disajikan dalam bentuk umum C1/C2; verifikasi numerik memerlukan kondisi awal atau batas.' };
        } else if (infiniteLimit) {
          try {
            const target = infiniteLimit[2].toLowerCase();
            run.final.verification = verifier.verify({ kind: 'limit-infinity', input: run.input, answer: Number(run.final.result), context: { expression: unicodeMath(infiniteLimit[3]), variable: infiniteLimit[1], sign: target.startsWith('-') ? -1 : 1, angle: 'rad' } });
          } catch { /* verifikasi sampling referensi tidak tersedia untuk bentuk ini */ }
        } else if (definiteMatch) {
          try {
            const toBound = value => ({ pi: Math.PI, tau: 2 * Math.PI, e: Math.E }[String(value).replace(/^-/, '').toLowerCase()] * (String(value).startsWith('-') ? -1 : 1) || Number(value));
            const integrand = unicodeMath(definiteMatch[3].trim());
            run.final.verification = verifier.verify({ kind: 'definite-integral', input: run.input, answer: Number(run.final.result), context: { expression: integrand, variable: 'x', a: toBound(definiteMatch[1]), b: toBound(definiteMatch[2]), angle: 'rad' } });
          } catch { /* verifikasi silang numerik tidak tersedia untuk bentuk ini */ }
        } else if (derivative) {
          const candidate = unicodeMath((run.final.result && String(run.final.result).split('=').pop()) || '');
          run.final.verification = verifier.verify({ kind: 'derivative', input: run.input, answer: candidate, context: { expression: unicodeMath(derivative[1]), candidate } });
        } else if (integral) {
          const lastStep = (run.final.steps || []).slice(-1)[0] || String(run.final.result || '');
          const candidate = unicodeMath(lastStep.split('=').pop().replace(/\s*\+\s*C\s*$/i, '').trim());
          run.final.verification = verifier.verify({ kind: 'integral', input: run.input, answer: candidate, context: { expression: unicodeMath(integral[1].replace(/\s*dx\s*$/i, '')), candidate } });
        }
      }
    }
  applyPrecisionGuard(run, run.__exactSpec);
  delete run.__exactSpec;
  return run;
}

module.exports = { attachVerification };
