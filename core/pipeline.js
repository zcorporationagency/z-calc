'use strict';
/**
 * Pipeline Z-CALC — satu alur untuk semua input:
 *
 *   teks → prepare (bersihkan/normalkan)
 *        → definisi fungsi? assignment? tanggal?
 *        → ekspresi (parser kanonis: satuan, derajat, pecahan eksak)  atau  modul domain
 *        → verifikasi → hasil
 *
 * run.path: 'canonical' = dihitung parser kanonis; 'legacy' = diselesaikan modul domain
 * (nama dipertahankan agar kompatibel; pengguna tidak perlu melihatnya).
 */
const precisionTools = require('./precision/tools');
const legacy = require('./evaluator');
const parser = require('./expr-parser');
const expr = require('./expression-evaluator');
const AST = require('./ast');
const intent = require('./intent');
const router = require('./router');
const prep = require('./prepare');
const bahasa = require('./bahasa');
const languageRouters = require('../language/router');
const locale = require('../utils/locale');
const soal = require('../modules/soal');
const finance = require('../modules/keuangan');
const units = require('./units');
const exactForm = require('./exact');
const fnTools = require('./functions');
const explainer = require('../reasoning/explainer');
const problemSolver = require('../reasoning/problem_solver');
const formulaSelector = require('../reasoning/formula_selector');
const naturalLanguage = require('../reasoning/nlp');
const calculationExperience = require('../reasoning/calculation_experience');
const expressionAnalyzer = require('../utils/expression_analyzer');
const config = require('../config');
const numeric = require('./engines/numeric');
const legacyAdapter = require('./legacy_adapter');
const { attachVerification } = require('./verification_attach');
const { ZError, sanitize } = require('../utils/guard');
const quantities = require('../modules/lib/quantities');
const { classifyLanguageReason } = require('../dashboard/metrics');

const CONSTS = ['pi', 'e', 'tau', 'ans'];
const UNIT_HINT = /\d\s?(?:mm|cm|dm|km|mg|kg|ml|ton|liter|detik|menit|jam|hari|m|g)(?![\p{L}\p{N}_])/u;

/**
 * `ans` is a reserved calculator register, not an independent algebraic
 * variable. When it currently holds a finite Number, substitute it into a
 * cloned AST used only by the advisory analyzer. The calculation AST itself
 * remains untouched and continues through the canonical evaluator/solver.
 */
function substituteAnalysisAns(node, value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || !node || typeof node !== 'object') return node;
  switch (node.type) {
    case 'Variable':
      return node.name.toLowerCase() === 'ans' ? AST.NumberLiteral(value, String(value)) : node;
    case 'UnaryExpression':
      return AST.UnaryExpression(node.operator, substituteAnalysisAns(node.argument, value));
    case 'BinaryExpression':
      return AST.BinaryExpression(node.operator, substituteAnalysisAns(node.left, value), substituteAnalysisAns(node.right, value));
    case 'FunctionCall':
      return AST.FunctionCall(node.name, node.args.map(arg => substituteAnalysisAns(arg, value)));
    case 'MatrixExpression':
      return AST.MatrixExpression(node.rows.map(row => row.map(item => substituteAnalysisAns(item, value))));
    case 'Equation':
      return AST.Equation(substituteAnalysisAns(node.left, value), substituteAnalysisAns(node.right, value));
    case 'Comparison':
      return AST.Comparison(node.operator, substituteAnalysisAns(node.left, value), substituteAnalysisAns(node.right, value));
    case 'Assignment':
      return AST.Assignment(node.name, substituteAnalysisAns(node.expression, value));
    default:
      return node;
  }
}
const MONTHS = 'januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|jun|jul|agu|agt|aug|sep|sept|okt|oct|nov|des|dec';
const DATE_HINT = new RegExp(`\\b\\d{4}-\\d{1,2}-\\d{1,2}\\b|\\b\\d{1,2}/\\d{1,2}/\\d{4}\\b|\\b\\d{1,2}\\s+(?:${MONTHS})\\.?\\s+\\d{4}\\b|\\bhari ini\\b`, 'i');

function intentClarificationError(detected, language = 'id') {
  const labelsId = { matrix: 'Matriks', calculus: 'Kalkulus', statistics: 'Statistika', probability: 'Probabilitas', graphing: 'Grafik fungsi', symbolic: 'Matematika simbolik', geometry: 'Geometri', conversion: 'Konversi satuan', trigonometry: 'Trigonometri', discreteMath: 'Matematika diskrit', dateTime: 'Tanggal dan waktu', tables: 'Tabel', physics: 'Fisika', electronics: 'Elektronika', finance: 'Matematika keuangan', numberTheory: 'Teori bilangan', powersRoots: 'Pangkat dan akar', logarithm: 'Logaritma', algebra: 'Aljabar', wordProblem: 'Soal cerita', arithmetic: 'Aritmatika' };
  const labelsEn = { matrix: 'Matrices', calculus: 'Calculus', statistics: 'Statistics', probability: 'Probability', graphing: 'Function graphing', symbolic: 'Symbolic mathematics', geometry: 'Geometry', conversion: 'Unit conversion', trigonometry: 'Trigonometry', discreteMath: 'Discrete mathematics', dateTime: 'Date and time', tables: 'Tables', physics: 'Physics', electronics: 'Electronics', finance: 'Financial mathematics', numberTheory: 'Number theory', powersRoots: 'Powers and roots', logarithm: 'Logarithms', algebra: 'Algebra', wordProblem: 'Word problems', arithmetic: 'Arithmetic' };
  const labels = (detected.candidates || []).map((candidate) => (language === 'en' ? labelsEn : labelsId)[candidate.intent] || candidate.label || candidate.topic || candidate.intent).filter(Boolean);
  const choices = [...new Set(labels)].join(language === 'en' ? ' or ' : ' atau ');
  const error = language === 'en'
    ? new ZError(`Your request appears to combine more than one calculation area: ${choices}. Which one should I handle first?`, 'Resend only the calculation you want to solve first, with its values.')
    : new ZError(`Permintaan ini memuat lebih dari satu jenis perhitungan: ${choices}. Mana yang ingin dikerjakan terlebih dahulu?`, 'Kirim ulang hanya perhitungan yang ingin dikerjakan terlebih dahulu, beserta nilainya.');
  error.clarification = { kind: 'ambiguous_intent', candidates: (detected.candidates || []).map((candidate) => candidate.intent) };
  return error;
}

const MEAN_LIST = /^(?:mean|avg|average)\s+-?\d+(?:\.\d+)?(?:\s+-?\d+(?:\.\d+)?)+$/i; // "mean 2 4 6 8" = rata-rata, bukan perkalian implisit
const isScalar = (v) => typeof v === 'number' || typeof v === 'bigint' || v instanceof numeric.Decimal;
// Do not let the default Indonesian profile swallow unmistakable English requests.
// Short ambiguous expressions remain governed by the user's explicit language setting.
function isClearlyEnglishRequest(input) {
  return /\bwhat\s+is\s+-?\d+(?:\.\d+)?\s+(?:times|plus|minus|multiplied\s+by|divided\s+by)\s+-?\d/i.test(input)
    || /^\s*(?:what\s+is\s+)?(?:half\s+of|double|(?:the\s+)?square\s+root\s+of|cube\s+root\s+of)\s+-?\d+(?:\.\d+)?\s*\??$/i.test(input)
    || /\b(?:find|calculate|compute|convert|differentiate|integrate|solve|what\s+is)\b[\s\S]{0,48}\b(?:distance|speed|force|probability|discount|voltage|derivative|integral|limit|system|permutation|combination|mean|median|area|volume)\b/i.test(input)
    || /\bwhat\s+is\s+\d+(?:[.,]\d+)?\s*(?:%|percent(?:age)?)\s+of\b/i.test(input)
    || /\b(?:average|mean|median|sum)\s+(?:of|from)\b/i.test(input)
    || /\b(?:a\s+)?(?:car|vehicle|train|bus|truck|motorcycle|bike)\s+(?:travels?|drives?|moves?|rides?)\b/i.test(input)
    || /\b(?:voltage\s+divider|implicit\s+derivative|system\s+of\s+equations|simultaneous\s+equations|probability|dice|die|permutation|combination|rlc\s+impedance|inductive\s+reactance|capacitive\s+reactance|resonant\s+frequency)\b/i.test(input)
    || /\b(?:kinetic\s+energy|projectile\s+motion|check\s+kcl|check\s+kvl|kirchhoff(?:'s)?\s+(?:current|voltage)\s+law)\b/i.test(input)
    || /\b(?:projectile\s+trajectory|projectile\s+range|range\s+of\s+a\s+projectile|motion\s+of\s+a\s+projectile|trajectory\s+of\s+a\s+launched\s+object|motion\s+of\s+a\s+thrown\s+object|ballistic\s+trajectory|energy\s+of\s+motion|motion\s+energy|current\s+law\s+at\s+a\s+node|current\s+balance\s+at\s+a\s+junction|sum\s+of\s+currents\s+at\s+a\s+node|kirchhoff\s+loop\s+law|voltage\s+law\s+around\s+a\s+loop|voltage\s+balance\s+in\s+a\s+loop)\b/i.test(input)
    || /\b(?:incoming\s+current|outgoing\s+current|total\s+incoming\s+current|total\s+outgoing\s+current|current\s+entering|current\s+leaving|source\s+voltage|total\s+voltage\s+drops|voltage\s+drops\s+total)\b/i.test(input)
    || /\b(?:launched|projected|fired|thrown)\b[\s\S]{0,100}\b(?:initial\s+speed|initial\s+velocity|launch\s+speed|speed|velocity)\b[\s\S]{0,100}\b(?:angle|degrees?|derajat)\b/i.test(input)
    || /\b(?:ball|object|projectile)\s+(?:is\s+)?(?:launched|projected|fired|thrown)\b/i.test(input)
    || (/\bdifferentiate\b/i.test(input) && /=/.test(input))
    || /\b(?:plus|minus|add|subtract)\s+\d+\s+(?:days?|weeks?|months?|years?)\b/i.test(input)
    || /^\s*(?:solve\s+)?system\s+(?=[\s\S]*=)/i.test(input)
    || (/\bvin\s*=/i.test(input) && /\br1\s*=/i.test(input) && /\br2\s*=/i.test(input))
    || /\b(?:discount|percent(?:age)?\s+off|final\s+price|effective\s+annual\s+rate|compounded\s+per)\b/i.test(input)
    || /\b(?:area|perimeter|circumference|volume)\s+of\b/i.test(input)
    || /\b(?:add|plus|subtract|minus)\s+\d+\s+(?:days?|weeks?|months?|years?)\s+to\s+\d{4}-\d{1,2}-\d{1,2}/i.test(input)
    || /\b(?:what\s+is|how\s+much)\s+\d+(?:[.,]\d+)?\s*%\s+off\b/i.test(input);
}

/**
 * Indonesian dot-grouping is ambiguous in an otherwise numeric expression:
 * `1.003` may mean 1003 or 1.003. Do not silently choose either meaning.
 * Currency and explicit unit contexts are handled by their domain parsers.
 */
function findAmbiguousIndonesianNumber(input) {
  const source = prep.clean(String(input ?? ''));
  const identifiers = source.match(/[A-Za-z_]\w*/g) || [];
  const knownFunctions = new Set([
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
    'sqrt', 'cbrt', 'root', 'log', 'logb', 'ln', 'exp', 'abs', 'round',
    'floor', 'ceil', 'min', 'max', 'sum', 'mean', 'avg', 'gcd', 'lcm',
    'pi', 'e', 'tau', 'ans',
  ]);
  const naturalMathIntent = /\b(?:selisih|jumlah|jumlahkan|rata-rata|mean|average|sum|tambah(?:kan)?|ditambah|kurang|dikurangi|kali|dikali|bagi|dibagi|pangkat|akar|persen|persentase|faktorkan|faktorisasi|sederhanakan)\b/i.test(source);
  // Natural-language questions such as "selisih 1.250 dengan 875" carry
  // mathematical intent, but not a number-format guarantee. Treat those like
  // bare expressions unless money or a physical unit makes grouping explicit.
  if (!naturalMathIntent && !identifiers.every((word) => word.length === 1 || knownFunctions.has(word.toLowerCase()))) return null;
  // A multi-group token (e.g. 1.500.000) unambiguously establishes the
  // Indonesian thousands convention for the other grouped operands too.
  if (/(?<![\p{L}\p{N}.,])[1-9]\d{0,2}(?:\.\d{3}){2,}(?![\d.,])/u.test(source)) return null;
  const grouped = /(?<![\p{L}\p{N}.,])([1-9]\d{0,2}\.\d{3})(?![\d.,])/gu;
  const isInsideFunction = (index) => {
    let depth = 0;
    for (let i = index - 1; i >= 0; i--) {
      if (source[i] === ')') depth++;
      else if (source[i] === '(') {
        if (depth === 0) return /[A-Za-z_]\w*\s*$/.test(source.slice(0, i));
        depth--;
      }
    }
    return false;
  };
  const currencyPrefix = /(?:\bRp\.?|\bIDR|[$€£])\s*$/i;
  const currencySuffix = /^\s*(?:rupiah|IDR)\b/i;
  const unitSuffix = /^\s*(?:kg|g|mg|ug|µg|ton|km|cm|mm|m|mi|ft|in|s|sec|min|h|hr|jam|menit|detik|l|ml|N|kN|V|mV|A|mA|ohm|Ω|Ω|F|uF|µF|nF|W|J|Hz|Pa|kPa)\b/i;
  for (const match of source.matchAll(grouped)) {
    const index = match.index;
    const before = source.slice(0, index);
    const after = source.slice(index + match[1].length);
    if (currencyPrefix.test(before) || currencySuffix.test(after) || unitSuffix.test(after) || isInsideFunction(index)) continue;
    return match[1];
  }
  return null;
}

class Pipeline {
  constructor(options = {}) {
    this.ctx = options.context || legacy.createContext({ registry: router.loadModules(), unicode: true });
    this.storage = options.storage || null;
    this.metrics = options.metrics || null;
    this.registry = this.ctx.registry || [];
    const requestedLanguage = options.language || (this.storage && this.storage.settings ? this.storage.settings.get('lang', 'id') : 'id');
    this.language = languageRouters.normalizeCode(requestedLanguage) || 'id';
    this.languageRouter = languageRouters.get(this.language);
    this.memoryVariables = Object.create(null);
    if (this.storage && config.get().features.persistence) this.ctx.ans = this.storage.session.get('ans', this.ctx.ans);
    this._suspendPersistence = false;
    this.fnStore = new fnTools.FunctionStore(this.storage && config.get().features.persistence ? this.storage : null);
    const savedAngle = this.storage && this.storage.settings ? this.storage.settings.get('angle', null) : null;
    this.angleMode = options.angle || savedAngle || 'deg';
  }
  getLanguage() { return this.language; }
  setLanguage(language, persist = true) {
    const code = languageRouters.normalizeCode(language);
    if (!code) throw new ZError('Bahasa tidak didukung', 'Gunakan lang:id atau lang:en');
    this.language = code;
    this.languageRouter = languageRouters.get(code);
    if (persist && this.storage && this.storage.settings) this.storage.settings.set('lang', code);
    return code;
  }
  setAngleMode(mode) {
    if (!['deg', 'rad'].includes(mode)) throw new ZError('Mode sudut: deg atau rad');
    this.angleMode = mode;
    if (this.storage && this.storage.settings) this.storage.settings.set('angle', mode);
    return mode;
  }
  userFunctions() { return this.fnStore.all(); }
  expressionFunctions() { return fnTools.makeCallables(this.userFunctions(), () => this.baseContext(), (t) => prep.symbolize(t)); }
  functionNames() { return new Set([...Object.keys(expr.BUILTINS), ...Object.keys(this.userFunctions())]); }
  variables() { return this.storage && config.get().features.persistence ? this.storage.variables.all() : { ...this.memoryVariables }; }
  setVariable(name, value) { if (this.storage && config.get().features.persistence) this.storage.variables.set(name, value); else this.memoryVariables[name] = value; return value; }
  baseContext() { return { variables: this.variables(), ans: this.ctx.ans, angle: this.angleMode }; }
  evalContext() { return { ...this.baseContext(), functions: this.expressionFunctions() }; }
  reservedNames() { return new Set([...CONSTS, '__proto__', 'prototype', 'constructor', ...Object.keys(expr.BUILTINS)]); }

  verify(value, label = 'hasil', stack = new WeakSet()) {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new ZError(`${label} menghasilkan nilai non-finite`);
    if (!value || typeof value !== 'object' || value instanceof numeric.Decimal || (Array.isArray(value) && value.length === 0)) return true;
    if (stack.has(value)) throw new ZError(`${label} memiliki referensi melingkar`);
    stack.add(value);
    try {
      if (Array.isArray(value)) value.forEach((item, i) => this.verify(item, `${label}[${i}]`, stack));
      else for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) if (Object.prototype.hasOwnProperty.call(descriptor, 'value')) this.verify(descriptor.value, `${label}.${key}`, stack);
    } finally { stack.delete(value); }
    return true;
  }

  finish(run) {
    if (!run) return run;
    if (config.get().features.verify && run.final) attachVerification(this, run);
    if (run.final) {
      run.final.origin = run.final.verification && run.final.verification.method.startsWith('finite-difference') ? 'hitungan engine; perkiraan numerik untuk verifikasi' : 'hitungan engine';
      if (run.final.givens === undefined) run.final.givens = run.input;
      if (run.final.asked === undefined) run.final.asked = run.intent && run.intent.intent === 'calculus' ? 'hasil operasi kalkulus' : 'nilai hasil yang diminta';
      if (run.final.formulaReason === undefined && run.final.formula) run.final.formulaReason = 'Formula/langkah dipilih oleh modul atau evaluator yang menangani bentuk input.';
      if (run.final.rounding === undefined && typeof run.final.result === 'number') run.final.rounding = 'format tampilan terminal; nilai internal tidak dibulatkan oleh verifier';
    }
    return run;
  }
  remember(run) {
    if (run && run.final && Object.prototype.hasOwnProperty.call(run.final, 'result')) this.verify(run.final.result);
    if (!this._suspendPersistence && this.storage && config.get().features.persistence && run && run.final) {
      const result = run.final.resultLines ? run.final.resultLines.join(' | ') : expr.format(run.final.result);
      this.storage.history.add({ input: run.input, result, module: (run.segments || []).map(s => s.module).join(',') || 'expression' });
      this.storage.session.set('ans', this.ctx.ans);
    }
    if (run) {
      run.intent = run.intent || intent.detect(run.input, { language: this.language });
      run = this.finish(run);
      run.suggestedFormula = formulaSelector.select(run.intent, { variables: run.final && run.final.variableDetection || {} });
      run.reasoning = this.explain(run);
      run.experience = calculationExperience.build(run);
    }
    return run;
  }

  execute(raw) {
    // Locale is an execution-scoped setting: embedded clients must not inherit
    // another host/session's display preference through the process singleton.
    const source = String(raw ?? '');
    const activeLanguage = this.language === 'id' && isClearlyEnglishRequest(source) ? 'en' : this.language;
    return locale.runWith(activeLanguage, () => {
      const internalToolExecution = Boolean(this._forceSolve);
      try {
        const run = this._execute(raw);
        if (run && typeof run === 'object') run.language = activeLanguage;
        if (!internalToolExecution && this.metrics) { try { this.metrics.recordLanguageEvent({ outcome: 'local_resolved' }); } catch { /* Telemetry must never break a calculation. */ } }
        return run;
      } catch (error) {
        if (!internalToolExecution && this.metrics) {
          const reason = classifyLanguageReason(error, raw);
          const clarification = ['ambiguous_input', 'missing_data', 'unit_mismatch', 'conflicting_values'].includes(reason);
          try { this.metrics.recordLanguageEvent({ outcome: clarification ? 'local_clarification' : 'local_unresolved', reason }); }
          catch { /* Telemetry must never hide the original calculation error. */ }
        }
        throw error;
      }
    });
  }

  _execute(raw) {
    const original = sanitize(String(raw ?? ''), Number.MAX_SAFE_INTEGER).trim();
    if (!original) throw new ZError('Input kosong');
    if (original.length > config.get().limits.inputLength) throw new ZError('Input terlalu panjang');
    const precise = precisionTools.run(original, (input) => this._execute(input));
    if (precise) return this._record(original, { intent: 'calculation' }, precise);
    const activeRouter = this.language === 'id' && isClearlyEnglishRequest(original) ? languageRouters.get('en') : this.languageRouter;
    if (activeRouter.id === 'id') {
      const ambiguousNumber = findAmbiguousIndonesianNumber(original);
      if (ambiguousNumber) {
        const error = new ZError(
          `Format angka "${ambiguousNumber}" ambigu: titik dapat berarti desimal atau pemisah ribuan.`,
          `Pilih ribuan atau desimal. Untuk desimal gunakan koma (mis. 1,003); untuk ribuan gunakan nilai seperti 1003.`,
        );
        error.clarification = { kind: 'number_format', token: ambiguousNumber };
        throw error;
      }
    }
    // Parsing follows the input language. `utils/locale` is only a display preference.
    const opts = { thousands: activeRouter.id === 'id' };
    const nlpAnalysis = naturalLanguage.analyze(original, { language: activeRouter.id });
    if (nlpAnalysis && nlpAnalysis.status === 'needs_clarification') {
      const message = naturalLanguage.clarificationMessage(nlpAnalysis);
      const hint = 'Jangan menebak nilai. Berikan nilai yang hilang atau kirim ulang soal lengkap dengan nilai yang sudah diperbaiki.';
      const error = new ZError(message, hint);
      if (nlpAnalysis.missing && nlpAnalysis.missing.length) {
        error.clarification = { kind: 'missing_data', domain: nlpAnalysis.domain, topic: nlpAnalysis.topic, missing: nlpAnalysis.missing, clarifications: nlpAnalysis.schema && nlpAnalysis.schema.clarifications || {} };
      } else if (nlpAnalysis.ambiguous && nlpAnalysis.ambiguous.length) {
        error.clarification = { kind: 'conflicting_values', slot: nlpAnalysis.ambiguous[0].name, values: nlpAnalysis.ambiguous[0].values };
      } else if (nlpAnalysis.invalidUnits && nlpAnalysis.invalidUnits.length) {
        error.clarification = { kind: 'invalid_unit', slot: nlpAnalysis.invalidUnits[0].name, expected: nlpAnalysis.invalidUnits[0].expected };
      }
      throw error;
    }
    if (!nlpAnalysis) {
      const broadIntent = intent.detect(original, { language: activeRouter.id });
      if (broadIntent.intent === 'ambiguous' && broadIntent.needsClarification) {
        throw intentClarificationError(broadIntent, activeRouter.id);
      }
    }
    const rawDivider = /\b(?:vin|tegangan(?:\s+masuk)?)\s*=/i.test(original) && /\br1\s*=/i.test(original) && /\br2\s*=/i.test(original) && /\b(?:pembagi|divider)\b/i.test(original);
    const dividerValues = original.replace(/\b(?:voltage\s+divider|pembagi\s+tegangan)\b/ig, '').trim();
    // NLP parses numbers canonically using the detected language, then adapts the
    // normalized expression to the active numeric parser/display locale. This keeps
    // English 1.234 (decimal) distinct from Indonesian 1.234 (thousands).
    const normalized = nlpAnalysis?.normalizedInput
      ? locale.localize(nlpAnalysis.normalizedInput, locale.get())
      : (rawDivider ? `elektronika pembagi tegangan ${dividerValues}` : activeRouter.normalize(original, opts));
    const many = bahasa.splitTasks(normalized);
    if (many.length > 1) return this.executeMany(original, many, true);
    const run = this._executeOne(original, normalized);
    if (nlpAnalysis && run && run.final) {
      run.nlp = {
        domain: nlpAnalysis.domain, topic: nlpAnalysis.topic,
        confidence: nlpAnalysis.confidence, confidenceScore: nlpAnalysis.confidenceScore,
        confidenceLevel: nlpAnalysis.confidenceLevel, confidenceType: nlpAnalysis.confidenceType,
        confidenceFactors: nlpAnalysis.confidenceFactors,
        variables: nlpAnalysis.variables, schema: nlpAnalysis.schema,
        missing: nlpAnalysis.missing, ambiguous: nlpAnalysis.ambiguous,
        matchType: nlpAnalysis.matchType || 'exact', corrections: nlpAnalysis.corrections || [],
      };
      run.final.variableDetection = nlpAnalysis.variables;
      run.final.formulaReason = nlpAnalysis.formulaReason;
      if (nlpAnalysis.assumptions.length) run.final.assumptions = nlpAnalysis.assumptions;
      const detected = Object.entries(nlpAnalysis.variables)
        .filter(([, value]) => value !== null)
        .map(([name, value]) => `${name}: ${value}`);
      if (detected.length) run.final.notes = [`Natural Language Intelligence: ${detected.join('; ')}`, ...[].concat(run.final.notes || [])];
      run.suggestedFormula = nlpAnalysis.formula || run.suggestedFormula;
      run.reasoning = this.explain(run);
    }
    if (run && run.final) {
      const suppliedInterpretation = run.final.interpretationFit;
      run.interpretation = nlpAnalysis && nlpAnalysis.status === 'ready'
        ? {
            status: 'CONFIRMED',
            reason: `Intent ${nlpAnalysis.topic || nlpAnalysis.label} cocok dengan keluarga NLP lokal yang didukung; slot wajib terisi dari input.`,
          }
        : suppliedInterpretation || {
            status: 'UNCHECKED',
            reason: 'Jalur solver berhasil menghitung, tetapi kecocokan makna input belum diperiksa secara independen.',
          };
      const naturalLanguageMath = /\b(?:what\s+is|sum\s+of|sum\s+from|average\s+of|mean\s+of|rata-rata)\b/i.test(original)
        || /\bjumlah\s+-?\d+(?:[.,]\d+)?\s+(?:sampai|hingga|ke)\s+-?\d/i.test(original)
        || /\b\d+(?:[.,]\d+)?\s*%\s*(?:of|dari)\b/i.test(original);
      if (run.path === 'canonical' && naturalLanguageMath && run.interpretation.status !== 'CONFIRMED' && run.final.verification?.status === 'VERIFIED') {
        run.final.verification.status = 'CALCULATION_OK';
        run.final.verification.reason = `${run.final.verification.reason}; aritmetika cocok, tetapi interpretasi natural-language belum dikonfirmasi secara independen`;
      }
      run.experience = calculationExperience.build(run);
    }
    return run;
  }
  /** Satu soal: router bahasa menormalkan input; solver bersama memecah langkah dan menghitung. */
  _executeOne(original, preNormalized = null) {
    const activeRouter = this.language === 'id' && isClearlyEnglishRequest(original) ? languageRouters.get('en') : this.languageRouter;
    const opts = { thousands: activeRouter.id === 'id' };
    const normalized = preNormalized == null ? activeRouter.normalize(original, opts) : String(preNormalized);
    const follow = activeRouter.followUp(normalized);
    if (follow && this.ctx.ans === undefined) throw new ZError(this.language === 'en' ? 'There is no previous result to continue from' : 'Belum ada hasil sebelumnya untuk dilanjutkan', this.language === 'en' ? 'Calculate something first, e.g. "6 times 7", then type "divided by 2"' : 'Hitung sesuatu dulu, mis. "6 kali 7", lalu ketik "dikali 2"');
    const read = (text) => String(text);
    const line = follow || read(normalized);
    if (!line) throw new ZError('Input kosong');
    // soal cerita yang dikenali tidak boleh dipotong pada kata "lalu"/"terus"
    const story = !follow && (soal.families.some((f) => f.re.exec(line)) || finance.isSequentialInput(line));
    const parts = story ? [line] : bahasa.splitChain(line);
    let run;
    if (parts.length > 1) {
      const tasks = parts.map((text, index) => ({ index, text: index ? bahasa.followUp(text) || read(text) : read(text) }));
      run = this.executeSequence(line, tasks);
    } else run = this._executeSingle(line);
    if (run && run.input !== original) run.original = original;
    // transparansi: tunjukkan bagaimana kalimat dibaca bila berbeda dari yang diketik
    const squash = (t) => String(t).toLowerCase().replace(/[\s?.!]+/g, '');
    if (run && run.final && squash(line) !== squash(original)) {
      run.understood = line;
      run.final.notes = [`Dipahami sebagai: ${line}`, ...[].concat(run.final.notes || [])];
    }
    return run;
  }
  /** Beberapa soal dalam satu pesan: kerjakan berurutan, laporkan satu per satu. */
  executeMany(original, parts, preNormalized = false) {
    const done = parts.map((part, i) => {
      try { return { part, run: this._executeOne(part, preNormalized ? part : null) }; }
      catch (e) { throw new ZError(`Soal ${i + 1} ("${part}") gagal: ${e.message}`, e.hint); }
    });
    const text = (f) => (f.resultLines ? f.resultLines.join(' | ') : `${expr.format(f.result)}${f.unit ? ` ${f.unit}` : ''}`);
    const lines = done.map(({ run }, i) => `${i + 1}) ${run.input} = ${text(run.final)}`);
    const last = done[done.length - 1].run;
    const lastAnalysis = last.expressionAnalysis || (last.final && last.final.expressionAnalysis) || null;
    const final = {
      formula: [`Terbaca sebagai ${parts.length} soal terpisah`],
      subst: parts.map((p, i) => `${i + 1}) ${p}`).join('  '),
      steps: lines, result: last.final.result, resultLines: lines,
      notes: ['Untuk menyambung hasil, pakai "lalu"/"terus". Untuk angka desimal, tulis tanpa spasi: 6,7'],
      origin: 'hitungan engine', givens: original, asked: 'hasil tiap soal',
      ...(lastAnalysis ? { expressionAnalysis: lastAnalysis } : {}),
    };
    const run = {
      input: original, segments: done.flatMap((d) => d.run.segments || []),
      chain: [...new Set(done.flatMap((d) => d.run.chain || []))], final,
      ans: this.ctx.ans, path: last.path, intent: last.intent, tasks: done.map((d) => d.run),
      ...(lastAnalysis ? { expressionAnalysis: lastAnalysis } : {}),
    };
    run.reasoning = this.explain(run);
    run.experience = calculationExperience.build(run);
    return run;
  }
  executeSequence(line, tasks) {
    const previous = this.ctx.ans; this._suspendPersistence = true;
    try {
      let scalarBefore = false;
      const runs = tasks.map((task) => {
        try {
          const text = router.relative(task.text, task.index);
          if (task.index && /\bans\b/.test(text) && !scalarBefore) throw new ZError('Langkah sebelumnya tidak menghasilkan satu angka, jadi tidak bisa disambung');
          const r = this._executeSingle(text);
          scalarBefore = Boolean(r.final && isScalar(r.final.result) && !(r.final.resultLines || []).some((l) => /[a-z][′']?\(x\)|∫/i.test(l)));
          if (r.final && isScalar(r.final.result)) this.ctx.ans = r.final.result;
          return r;
        } catch (e) { throw new ZError(`Submasalah ${task.index + 1} gagal: ${e.message}`, e.hint); }
      });
      const segments = runs.flatMap(r => r.segments || []);
      const chain = [...new Set(segments.flatMap(s => s.solved.chain || []))];
      const paths = new Set(runs.map(r => r.path));
      const lastRun = runs[runs.length - 1];
      const run = {
        input: line, segments, chain, final: lastRun.final, ans: this.ctx.ans,
        intent: intent.detect(line), path: paths.size === 1 && paths.has('canonical') ? 'canonical' : 'legacy',
        ...(lastRun.expressionAnalysis ? { expressionAnalysis: lastRun.expressionAnalysis } : {}),
      };
      this._suspendPersistence = false; return this.remember(run);
    } catch (error) { this._suspendPersistence = false; this.ctx.ans = previous; throw error; }
  }

  /** Diselesaikan modul domain. parseError = galat parser kanonis (dipakai bila tidak ada modul yang cocok). */
  _module(line, detected, parseError, expressionAnalysis = null) {
    const previous = this.ctx.ans;
    const text = fnTools.expandText(line, this.userFunctions());
    try {
      const run = legacyAdapter.execute(text, this.ctx);
      run.intent = detected; run.path = 'legacy';
      this._attachExpressionAnalysis(run, expressionAnalysis);
      return this.remember(run);
    } catch (error) {
      this.ctx.ans = previous;
      if (parseError && error && error.isZ && error.message === 'Saya belum paham input ini') {
        // kalimat panjang: jelaskan dalam bahasa manusia, bukan galat karakter
        if ((line.match(/\p{L}{3,}/gu) || []).length >= 5) throw new ZError('Saya belum paham soal cerita ini, jadi tidak saya tebak', 'Tulis hitungannya langsung, mis. "100 / 50 + 1", atau ketik "contoh"');
        throw parseError;
      }
      throw error;
    }
  }

  /**
   * Analyze only an AST already accepted by the canonical parser. Analysis is
   * advisory: any analyzer limitation must never interrupt a calculation.
   */
  _analyzeExpression(ast) {
    try {
      const analysisAst = substituteAnalysisAns(ast, this.ctx.ans);
      const analysis = expressionAnalyzer.analyze(analysisAst);
      // Keep the user's/normalized pipeline expression in metadata even though
      // the analyzer's private AST snapshot resolves the reserved `ans` value.
      if (analysisAst !== ast) analysis.expression = expressionAnalyzer.formatExpression(ast);
      const relevant = analysis.variables.length > 0
        || analysis.functions.length > 0
        || analysis.features.hasUnits
        || ['equation', 'comparison', 'matrix', 'assignment'].includes(analysis.kind);
      if (!relevant) return null;
      return {
        ...analysis,
        summary: expressionAnalyzer.summarize(analysis),
        source: 'canonical-ast',
      };
    } catch {
      // Analyzer metadata is optional; preserve the established calculation path.
      return null;
    }
  }

  _attachExpressionAnalysis(run, analysis) {
    if (!run || !analysis) return run;
    run.expressionAnalysis = analysis;
    if (run.final && typeof run.final === 'object') run.final.expressionAnalysis = analysis;
    if (Array.isArray(run.segments)) {
      for (const segment of run.segments) {
        if (!segment || typeof segment !== 'object') continue;
        segment.expressionAnalysis = analysis;
        if (segment.solved && typeof segment.solved === 'object') {
          segment.solved.expressionAnalysis = analysis;
        }
      }
    }
    return run;
  }

  _freeVariables(ast) {
    let found = false;
    AST.walk(ast, node => { if (node.type === 'Variable' && !CONSTS.includes(node.name.toLowerCase())) found = true; });
    return found;
  }
  _unknownIdentifier(ast) {
    const vars = this.variables();
    let found = false;
    AST.walk(ast, node => { if (node.type === 'Variable' && !CONSTS.includes(node.name.toLowerCase()) && !Object.prototype.hasOwnProperty.call(vars, node.name.toLowerCase())) found = true; });
    return found;
  }
  _record(line, detected, solved, extra = {}) {
    const { expressionAnalysis, ...recordExtra } = extra;
    const run = { input: line, segments: [{ input: line, module: solved.chain[0], ranking: [], solved, path: 'canonical' }], chain: solved.chain, final: solved, ans: this.ctx.ans, intent: detected, path: 'canonical', ...recordExtra };
    this._attachExpressionAnalysis(run, expressionAnalysis);
    return this.remember(run);
  }

  _executeSingle(raw) {
    this._ansBefore = this.ctx.ans;
    const line = sanitize(String(raw ?? ''), Number.MAX_SAFE_INTEGER).trim();
    if (!line) throw new ZError('Input kosong');
    if (line.length > config.get().limits.inputLength) throw new ZError('Input terlalu panjang');
    const activeRouter = this.language === 'id' && isClearlyEnglishRequest(line) ? languageRouters.get('en') : this.languageRouter;
    const detected = intent.detect(line, { language: activeRouter.id });
    if (detected.intent === 'ambiguous' && detected.needsClarification) throw intentClarificationError(detected, activeRouter.id);
    const featureMap = { matrix: 'matrices', calculus: 'calculus', statistics: 'statistics', probability: 'probability', graphing: 'graphing', symbolic: 'symbolic' };
    const requiredFeature = featureMap[detected.intent];
    if (requiredFeature && config.get().features[requiredFeature] === false) throw new ZError(`Fitur ${requiredFeature} sedang dinonaktifkan oleh konfigurasi`);

    // 0) definisi fungsi: f(x) = x^2 + 1
    const def = fnTools.parseDefinition(line, this.reservedNames());
    if (def) {
      parser.parse(prep.symbolize(def.body), { functions: new Set([...this.functionNames(), def.name]) }); // validasi sintaks
      this.fnStore.define(def.name, def.params, def.body);
      const solved = { formula: ['Definisi fungsi'], subst: `${def.name}(${def.params.join(', ')}) = ${def.body}`, steps: [`Sekarang bisa dipanggil: ${def.name}(${def.params.map((_, i) => i + 2).join(', ')})`], result: 0, resultLines: [`${def.name}(${def.params.join(', ')}) = ${def.body}`], label: def.name, chain: ['functions'] };
      return this._record(line, { intent: 'assignment' }, solved);
    }

    // 1) assignment: x = 12
    const assign = line.match(/^(?:let\s+)?([a-zA-Z_][\w]*)\s*(?::=|=)\s*(.+)$/i);
    // `x = x` atau `x = x + 1` saat x belum ada adalah persamaan, bukan assignment.
    const selfEquation = assign
      && !Object.prototype.hasOwnProperty.call(this.evalContext().variables || {}, assign[1].toLowerCase())
      && new RegExp(`(?<![A-Za-z_])${assign[1]}(?![A-Za-z_0-9])`, 'i').test(assign[2]);
    if (assign && !selfEquation && !this._forceSolve && !/^(?:[<>]=?|==)/.test(assign[2])) {
      const name = assign[1].toLowerCase();
      if (this.reservedNames().has(name) || this.fnStore.has(name)) throw new ZError(`Nama variabel "${name}" dicadangkan oleh konstanta atau fungsi`);
      const ast = parser.parse(prep.symbolize(assign[2]), { functions: this.functionNames() });
      const value = expr.evaluate(ast, this.evalContext());
      this.setVariable(name, value);
      const solved = { formula: ['Assignment variabel'], subst: `${name} = ${assign[2]}`, steps: [`${name} ← ${expr.format(value)}`], result: value, label: name, chain: ['variables'], path: 'canonical' };
      if (isScalar(value)) this.ctx.ans = value;
      return this._record(line, detected, solved);
    }

    // 2) tanggal selalu lewat modul tanggal (2026-12-07 bukan pengurangan!)
    if (DATE_HINT.test(line)) return this._module(line, detected);

    if (MEAN_LIST.test(line)) return this._module(line.replace(/^(?:avg|average)\b/i, 'mean'), detected);

    // 3) ekspresi kanonis (angka, satuan, derajat, matriks, fungsi pengguna)
    const sym = prep.symbolize(line);
    const unitsOn = !/=/.test(sym) && UNIT_HINT.test(sym);
    let ast;
    try { ast = parser.parse(sym, { functions: this.functionNames(), units: unitsOn }); }
    catch (parseError) { return this._module(line, detected, parseError); }
    // Kata perintah grafik ("plot x^7") bukan variabel; jangan dianalisis sebagai ekspresi.
    const isGraphCommand = /^(?:plot(?:kan)?|grafik|graph)\s/i.test(line);
    const expressionAnalysis = isGraphCommand ? null : this._analyzeExpression(ast);

    if (ast.type === 'Equation' && (this._freeVariables(ast) || this._forceSolve)) {
      return this._module(line, detected, null, expressionAnalysis);
    }
    if (this._unknownIdentifier(ast)) {
      const hasModuleCandidate = this.registry.some(module => router.score(module, line).s > 0);
      if (hasModuleCandidate) return this._module(line, detected, null, expressionAnalysis);
      const naturalWords = line.match(/\p{L}{3,}/gu) || [];
      const explicitOperator = /[+*/^=<>]/.test(line) || /\b(?:ditambah|dikurangi|dikali|dibagi)\b/i.test(line);
      // Sapaan atau kalimat pendek tanpa angka/operator bukan ekspresi variabel.
      if (naturalWords.length >= 2 && naturalWords.length < 5 && !explicitOperator && /^[\p{L}\s?!.,']+$/u.test(line)) {
        throw new ZError('Saya belum paham input ini', 'Tulis hitungan dengan angka atau operator, atau ketik "contoh"');
      }
      if (naturalWords.length >= 5 && !explicitOperator) {
        const quantitiesFound = quantities.scan(line);
        const hint = quantitiesFound.length
          ? 'Jelaskan besaran yang diketahui, satuannya, dan nilai yang ditanyakan; jangan menulis kalimat cerita sebagai ekspresi variabel.'
          : 'Tulis ulang dengan besaran atau operasi yang jelas, atau gunakan sintaks ekspresi matematika.';
        throw new ZError('Kalimat belum dipahami oleh modul lokal; perhitungan tidak dijalankan agar tidak menebak.', hint);
      }
    }

    let unitText = '';
    if (unitsOn && units.hasUnits(ast)) { ast = units.normalizeUnits(ast); unitText = units.format(units.dimensions(ast)); }
    let value;
    try { value = expr.evaluate(ast, this.evalContext()); }
    catch (error) {
      if (error && error.isZ && /Evaluasi melewati kedalaman/.test(error.message)) {
        return this._module(line, detected, null, expressionAnalysis);
      }
      throw error;
    }
    let answer = value;
    if (ast.type === 'Equation') answer = Math.abs(Number(value.residual)) <= config.get().precision.tolerance;
    if (!unitText && ast.type === 'FunctionCall' && ['asin', 'acos', 'atan'].includes(ast.name) && this.angleMode === 'deg') unitText = '°';
    const solved = { formula: ['Evaluasi ekspresi dengan parser kanonis'], subst: sym, substLabel: 'Ekspresi', steps: [`${sym} = ${expr.format(answer)}${unitText ? ' ' + unitText : ''}`], result: answer, chain: ['expression-evaluator'], path: 'canonical' };
    if (unitText) solved.unit = unitText;
    if (Array.isArray(answer)) solved.resultLines = answer.length && Array.isArray(answer[0]) ? answer.map(r => `[${r.join(', ')}]`) : [`[${answer.map(x => expr.format(x)).join(', ')}]`];
    else if (isScalar(answer) && !unitText && ast.type !== 'Equation') {
      // bentuk eksak sebagai tambahan di bawah hasil desimal
      const frac = exactForm.fractionForDisplay(ast), rad = frac ? null : exactForm.radicalForDisplay(ast);
      const extra = frac ? String(frac) : rad;
      if (extra) { solved.resultLines = [expr.format(answer), `= ${extra}`]; solved.steps.push(`Bentuk eksak: ${extra}`); }
    }
    if (ast.type === 'FunctionCall' && ['inv', 'inverse', 'solve'].includes(ast.name)) {
      const A = expr.evaluate(ast.args[0], this.evalContext());
      if (Array.isArray(A) && Array.isArray(A[0]) && A.length === A[0].length) {
        const { warning } = require('./engines/matrix_diagnostics').diagnose(A.map(row => row.map(Number)));
        if (warning) { solved.warnings = [warning]; solved.notes = [warning]; }
      }
    }
    if (isScalar(answer)) this.ctx.ans = answer;
    return this._record(line, detected, solved, {
      symbolic: sym,
      verifyAst: ast,
      expressionAnalysis,
      segments: [{ input: line, module: 'expression-evaluator', ranking: [], solved, path: 'canonical' }],
    });
  }
  explain(run) { return explainer.explain(run && run.final, { input: run && run.input, path: run && run.path }); }
  modules() { return this.registry.map(m => ({ name: m.name, file: m.file, description: m.description })); }
}
function createPipeline(options) { return new Pipeline(options); }
module.exports = { Pipeline, createPipeline };
