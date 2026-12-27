'use strict';
/** Kalkulus memakai satu engine simbolik kanonis: core/engines/calculus + core/engines/symbolic. */
const { ZError } = require('../utils/guard');
const Numerics = require('../core/engines/advanced_numerics');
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

function display(ast, variable, readable = false) {
  let text = Symbolic.formatPolynomial(ast, variable) || (readable ? Symbolic.formatReadable(ast) : Symbolic.print(ast));
  if (fmt.isUnicode()) text = text.replace(/\^(-?\d+)/g, (_match, exponent) => fmt.sup(exponent));
  return text;
}

function implicitDerivativeAst(ast, ctx) {
  if (ast.type !== 'Equation') throw new ZError('Turunan implisit memerlukan persamaan, contoh: turunan implisit x^2+y^2=25');
  const relation = AST.BinaryExpression('-', ast.left, ast.right);
  const fx = Symbolic.simplify(Symbolic.derivative(relation, 'x'));
  const fy = Symbolic.simplify(Symbolic.derivative(relation, 'y'));
  if (fy.type === 'NumberLiteral' && fy.value === 0) throw new ZError('Turunan dy/dx tidak terdefinisi karena turunan parsial terhadap y bernilai 0.');
  const quotient = Symbolic.simplify(AST.UnaryExpression('-', AST.BinaryExpression('/', fx, fy)));
  const fxText = Symbolic.print(fx), fyText = Symbolic.print(fy);
  const result = `dy/dx = ${Symbolic.print(quotient)}`;
  return {
    formula: ['F(x,y)=0  →  dy/dx = −Fₓ/Fᵧ'],
    subst: `F(x,y) = ${Symbolic.print(ast.left)} − (${Symbolic.print(ast.right)})`,
    steps: [`Fₓ = ∂F/∂x = ${fxText}`, `Fᵧ = ∂F/∂y = ${fyText}`, result].map(ctx.t),
    result: ctx.t(result),
    notes: ['Turunan implisit berlaku pada titik dengan Fᵧ ≠ 0.'],
  };
}

function implicitDerivative(input, ctx) {
  let source = String(input || '').toLowerCase();
  source = source.replace(/^\s*(?:(?:hitung\s+)?turunan\s+implisit|implicit\s+derivative|differentiate\s+implicitly)(?:\s+(?:dari|of))?\s*/i, '').trim();
  return implicitDerivativeAst(parseExpression(source), ctx);
}


function solveOdeIVP(input, ctx) {
  const number = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
  const values = {};
  const parameter = new RegExp(`\\b(x0|y0|dy0|x1|h|step)\\s*=\\s*(${number})`, 'gi');
  let source = String(input || '').toLowerCase().replace(/[′’]/g, "'");
  source = source.replace(/^\s*(?:(?:selesaikan|solve|ode|ivp|persamaan\s+diferensial(?:\s+biasa)?|differential\s+equation)\s*)+/i, '');
  source = source.replace(parameter, (_match, key, raw) => { values[key.toLowerCase()] = Number(raw); return ' '; }).trim();
  if (!Object.keys(values).length) return null;
  const equation = source.match(/^y(''?)\s*=\s*(.+)$/i);
  if (!equation) throw new ZError("Format ODE IVP: ode ivp y'=x+y x0=0 y0=1 x1=1 h=0.1; untuk orde dua gunakan y''=... dan dy0=...");
  for (const required of ['x0', 'y0', 'x1']) if (!Number.isFinite(values[required])) throw new ZError(`Parameter ${required}= wajib diisi dan harus finite`);
  const order = equation[1].length === 2 ? 2 : 1;
  if (order === 2 && !Number.isFinite(values.dy0)) throw new ZError("ODE orde dua memerlukan kondisi awal dy0=...");
  const stepSize = values.h ?? values.step ?? 0.1;
  const rhs = parseExpression(equation[2]);
  const evaluateRhs = (x, y, dy = 0) => {
    const result = Evaluator.evaluate(rhs, { variables: { x, y, dy, yp: dy, yprime: dy }, angle: 'rad' });
    if (typeof result !== 'number' || !Number.isFinite(result)) throw new ZError('Ruas kanan ODE harus menghasilkan bilangan real finite');
    return result;
  };
  const result = order === 1
    ? Engine.solveIVP((x, y) => evaluateRhs(x, y), { x0: values.x0, y0: values.y0, x1: values.x1, stepSize, maxSteps: 10000 })
    : Engine.solveSecondOrderIVP((x, y, dy) => evaluateRhs(x, y, dy), { x0: values.x0, y0: values.y0, dy0: values.dy0, x1: values.x1, stepSize, maxSteps: 10000 });
  const shown = result.points.length <= 41 ? result.points : result.points.filter((_point, index) => index === 0 || index === result.points.length - 1 || index % Math.ceil(result.points.length / 40) === 0);
  const lines = shown.map(point => order === 1
    ? `x=${fmt.num(point.x)} | y=${fmt.num(point.y)}`
    : `x=${fmt.num(point.x)} | y=${fmt.num(point.y)} | y'=${fmt.num(point.dy)}`);
  return {
    formula: [order === 1 ? "y' = f(x,y), metode Runge-Kutta orde 4" : "y'' = f(x,y,y'), dikonversi menjadi sistem orde satu dan diselesaikan dengan Runge-Kutta orde 4"],
    subst: `${equation[0]}, x0=${values.x0}, y0=${values.y0}${order === 2 ? `, dy0=${values.dy0}` : ''}, x1=${values.x1}, h=${stepSize}`,
    steps: [`Metode: ${result.method.toUpperCase()}`, `Jumlah langkah: ${result.steps}`, `Solusi akhir pada x=${fmt.num(result.final.x)}: y=${fmt.num(result.final.y)}${order === 2 ? `, y'=${fmt.num(result.final.dy)}` : ''}`].map(ctx.t),
    result: { ...result, order },
    resultLines: lines,
    notes: ['Ini solusi numerik initial-value problem (IVP), bukan solusi simbolik umum.', 'Akurasi dipengaruhi ukuran langkah; gunakan h yang lebih kecil untuk pemeriksaan konvergensi.'],
  };
}

function solveOde(input, ctx) {
  const ivp = solveOdeIVP(input, ctx);
  if (ivp) return ivp;
  let source = String(input || '').toLowerCase().replace(/[′’]/g, "'").replace(/\s+/g, '');
  source = source.replace(/^(?:(?:selesaikan|solve|ode|persamaan(?:diferensial(?:biasa)?)?|differentialequation)[: ]*)+/i, '');
  const equation = source.match(/^(.+)=0$/);
  if (!equation) throw new ZError("Format ODE belum dikenali. Gunakan bentuk y'' + a*y' + b*y = 0.");
  const lhs = equation[1];
  const coeff = { 2: 0, 1: 0, 0: 0 };
  const term = /([+-]?)(?:(\d+(?:\.\d+)?)\*?)?(y''|y'|y)/gy;
  let cursor = 0, hit;
  while ((hit = term.exec(lhs)) !== null) {
    if (hit.index !== cursor) throw new ZError("ODE harus berupa kombinasi linear y'', y', dan y dengan koefisien konstan.");
    const order = hit[3] === "y''" ? 2 : hit[3] === "y'" ? 1 : 0;
    const magnitude = hit[2] === undefined ? 1 : Number(hit[2]);
    coeff[order] += (hit[1] === '-' ? -1 : 1) * magnitude;
    cursor = term.lastIndex;
  }
  if (cursor !== lhs.length || !Number.isFinite(coeff[2]) || coeff[2] === 0) {
    throw new ZError("ODE harus berbentuk a*y'' + b*y' + c*y = 0 dengan a tidak nol.");
  }
  const a = coeff[2], b = coeff[1], c = coeff[0];
  const p = b / a, q = c / a, discriminant = p * p - 4 * q;
  let result, characteristic;
  if (discriminant > 1e-12) {
    const r1 = (-p + Math.sqrt(discriminant)) / 2, r2 = (-p - Math.sqrt(discriminant)) / 2;
    result = `y(x) = C1*e^(${fmt.num(r1)}x) + C2*e^(${fmt.num(r2)}x)`;
    characteristic = `r₁ = ${fmt.num(r1)}, r₂ = ${fmt.num(r2)}`;
  } else if (discriminant < -1e-12) {
    const alpha = -p / 2, beta = Math.sqrt(-discriminant) / 2;
    const envelope = Math.abs(alpha) < 1e-12 ? '' : `e^(${fmt.num(alpha)}x)*`;
    const frequency = Math.abs(beta - 1) < 1e-12 ? 'x' : `${fmt.num(beta)}x`;
    result = `y(x) = ${envelope}(C1*cos(${frequency}) + C2*sin(${frequency}))`;
    characteristic = `r = ${fmt.num(alpha)} ± ${fmt.num(beta)}i`;
  } else {
    const r = -p / 2;
    const envelope = Math.abs(r) < 1e-12 ? '' : `e^(${fmt.num(r)}x)*`;
    result = `y(x) = ${envelope}(C1 + C2*x)`;
    characteristic = `r = ${fmt.num(r)} (akar kembar)`;
  }
  return {
    formula: ['a r² + b r + c = 0', 'y(x) ditentukan dari akar persamaan karakteristik'],
    subst: `${fmt.num(a)}r² ${b < 0 ? '−' : '+'} ${fmt.num(Math.abs(b))}r ${c < 0 ? '−' : '+'} ${fmt.num(Math.abs(c))} = 0`,
    steps: [`Persamaan karakteristik: r² ${p < 0 ? '−' : '+'} ${fmt.num(Math.abs(p))}r ${q < 0 ? '−' : '+'} ${fmt.num(Math.abs(q))} = 0`, `Diskriminan = ${fmt.num(discriminant)}`, characteristic, result].map(ctx.t),
    result: ctx.t(result),
    notes: ['Solusi umum ODE linear homogen orde dua dengan koefisien konstan; C1 dan C2 ditentukan oleh kondisi awal/batas.'],
  };
}

function derivative(input, ctx) {
  if (/\bimplisit\b/i.test(String(input || ''))) return implicitDerivative(input, ctx);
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
  source = source.replace(/^\s*(?:hitung\s+)?(?:turunan|derivatif|diferensial|derivative|differentiate)(?:\s+(?:dari|of))?\s*/i, '').trim();
  source = source.replace(/^\s*[a-z_]\w*\s*\(\s*[a-z_]\w*\s*\)\s*=\s*/i, '').replace(/^\s*y\s*=\s*/i, '');
  if (!source) throw new ZError('Fungsi yang diturunkan kosong', 'Contoh: turunan x^2 + 3x');

  const ast = parseExpression(source);
  if (ast.type === 'Equation') return implicitDerivativeAst(ast, ctx);
  const variable = pickVar(ast, hint || (at && at.variable));
  const result = Engine.higherDerivative(ast, order, variable);
  const expr = display(result.ast, variable, true);
  const label = `f${'′'.repeat(order)}(${variable})`;
  const steps = [`f(${variable}) = ${display(ast, variable, true)}`, `${label} = ${expr}`];
  const common = {
    formula: ['d/dx [xⁿ] = n·xⁿ⁻¹', '(f·g)′ = f′g + fg′', '(f/g)′ = (f′g − fg′)/g²'].map(ctx.t),
    subst: `f(${variable}) = ${display(ast, variable, true)}`,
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

/** Penyebut (dan pangkat negatif) yang bisa bernilai nol = calon titik singular. */
function denominators(node, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (node.type === 'BinaryExpression') {
    if (node.operator === '/') found.push(node.right);
    if (node.operator === '^' && (node.right.type === 'UnaryExpression' || node.right.value < 0)) found.push(node.left);
  }
  if (node.type === 'FunctionCall' && node.name === 'tan') found.push({ type: 'FunctionCall', name: 'cos', args: node.args });
  for (const child of [node.left, node.right, node.argument, ...(node.args || [])]) denominators(child, found);
  return found;
}
/** Tolak integral tentu yang melewati singularitas tak terintegralkan (|f| tumbuh secepat 1/h atau lebih). */
function assertConvergent(ast, variable, a, b) {
  if (![a, b].every(Number.isFinite) || a === b) return;
  const at = (node, x) => { try { return Evaluator.evaluate(node, { variables: { [variable]: x }, angle: 'rad' }); } catch { return NaN; } };
  const lo = Math.min(a, b), hi = Math.max(a, b), steps = 4000, width = (hi - lo) / steps;
  for (const den of denominators(ast)) {
    const g = (x) => at(den, x), roots = [];
    for (let i = 0; i <= steps; i++) {
      const x = lo + i * width, y = g(x), next = i < steps ? g(x + width) : NaN;
      if (Math.abs(y) < 1e-12) roots.push(x);
      else if (y * next < 0) {
        let l = x, r = x + width;
        for (let k = 0; k < 80; k++) { const m = (l + r) / 2; if (g(l) * g(m) <= 0) r = m; else l = m; }
        roots.push((l + r) / 2);
      } else if (i > 0 && i < steps && Math.abs(y) <= Math.abs(g(x - width)) && Math.abs(y) <= Math.abs(next)) {
        let l = x - width, r = x + width;
        for (let k = 0; k < 100; k++) { const p = l + (r - l) / 3, q = r - (r - l) / 3; if (Math.abs(g(p)) < Math.abs(g(q))) r = q; else l = p; }
        if (Math.abs(g((l + r) / 2)) < 1e-10) roots.push((l + r) / 2);
      }
    }
    for (const c of roots) {
      for (const side of [-1, 1]) {
        const near = (h) => (c + side * h < lo || c + side * h > hi ? NaN : Math.abs(at(ast, c + side * h)) * h);
        const far = near(1e-3), close = near(1e-6);
        if (Number.isFinite(far) && Number.isFinite(close) && close > 1e-4 && close >= far * 0.5) {
          throw new ZError(`Integral divergen: integran tak terbatas di ${variable} = ${fmt.num(Math.abs(c) < 1e-12 ? 0 : +c.toPrecision(6))}`, 'Integral ini tidak punya nilai finite, jadi tidak saya hitung');
        }
      }
    }
  }
}

function integral(input, ctx) {
  let source = String(input || '').toLowerCase(), bounds = null, hint = null;
  const explicitlyDefinite = /\b(?:integral|integrasi)\s+tentu\b/i.test(source);
  const boundValue = (value) => ({ pi: Math.PI, tau: 2 * Math.PI, e: Math.E }[value.toLowerCase()] ?? Number(value));
  // Compact input: "integral 0 5 x^2 dx".
  let match = source.match(/^\s*(?:hitung\s+)?(?:integral|integrasi|∫)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(.+)$/i);
  if (match) { bounds = [Number(match[1]), Number(match[2])]; source = match[3]; }
  else {
    match = source.match(/(?:dari\s+)?(-?(?:\d+(?:\.\d+)?|pi|tau|e))\s*(?:sampai|hingga|s\/d|sd|to)\s*(-?(?:\d+(?:\.\d+)?|pi|tau|e))/i);
    if (match) { bounds = [boundValue(match[1]), boundValue(match[2])]; source = source.replace(match[0], ' '); }
  }
  source = source.replace(/^\s*(?:hitung\s+)?(?:integral|integrasi|antiturunan|∫)\s*(?:tak\s+tentu|tentu)?\s*(?:dari\s+)?/i, '').trim();
  if (explicitlyDefinite && !bounds) throw new ZError('Integral tentu memerlukan batas bawah dan batas atas. Contoh: integral tentu 0 sampai pi sin(x)^2 dx');
  match = source.match(/\s*\bd([a-z_]\w*)\s*$/i);
  if (match) { hint = match[1]; source = source.slice(0, match.index); }
  source = source.replace(/^\s*[a-z_]\w*\s*\(\s*[a-z_]\w*\s*\)\s*=\s*/i, '').replace(/^\s*y\s*=\s*/i, '').trim();
  if (!source) throw new ZError('Fungsi yang diintegralkan kosong', 'Contoh: integral 2x dx');

  const ast = parseExpression(source);
  const variable = pickVar(ast, hint);
  if (bounds) assertConvergent(ast, variable, bounds[0], bounds[1]);
  let antiderivative;
  try { antiderivative = Engine.integrate(ast, variable); }
  catch (error) {
    if (!bounds) throw error;
    const [a, b] = bounds;
    const estimate = Engine.integrateAdaptive(ast, variable, a, b);
    if (!estimate.converged) {
      throw new ZError(
        `Integral numerik belum konvergen setelah ${estimate.evaluations} evaluasi (estimasi galat ${fmt.num(estimate.estimatedError)}).`,
        'Sistem tidak akan menyatakan hasil numerik sebagai jawaban final bila toleransi integrasi belum tercapai.'
      );
    }
    const value = estimate.value;
    if (!Number.isFinite(value)) throw new ZError('Integral numerik tidak menghasilkan bilangan finite.');
    const expression = Symbolic.print(ast);
    return {
      formula: ['Integral tentu numerik — adaptive Simpson'],
      subst: `∫[${fmt.num(a)}→${fmt.num(b)}] ${display(ast, variable)} d${variable}`,
      steps: [
        `Adaptive Simpson selesai dengan ${estimate.evaluations} evaluasi`,
        `Estimasi integral = ${fmt.num(value)}`,
        `Estimasi galat numerik ≈ ${fmt.num(estimate.estimatedError)}`,
      ].map(ctx.t),
      result: value, label: 'Integral (aproksimasi)',
      method: estimate.method, estimatedError: estimate.estimatedError,
      evaluations: estimate.evaluations, converged: estimate.converged,
      notes: ['Hasil merupakan aproksimasi numerik adaptive Simpson; bukan antiturunan simbolik eksak.', 'Estimasi galat bersifat diagnostik numerik, bukan batas galat tersertifikasi untuk semua fungsi.'],
      verificationSpec: { kind: 'definite-integral', context: { expression, variable, a, b } },
    };
  }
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
    return { ...common, subst: `∫[${fmt.num(a)}→${fmt.num(b)}] ${display(ast, variable)} d${variable}`.replace('→', ctx.g.arrow), steps: steps.map(ctx.t), result: value, label: 'Luas', verificationSpec: { kind: 'definite-integral', context: { expression: Symbolic.print(ast), variable, a, b, intervals: 2000 } } };
  }
  return { ...common, steps: steps.map(ctx.t), result: ctx.t(`∫ ${display(ast, variable)} d${variable} = ${primitiveText} + C`) };
}

module.exports = {
  name: 'kalkulus',
  description: 'Turunan orde-n, integral tak tentu/tentu, dan limit melalui satu engine simbolik kanonis',
  keywords: ['biseksi', 'bisection', 'turunan', 'derivatif', 'diferensial', 'integral', 'integrasi', 'antiturunan', 'derivative', 'differentiate', 'implicit derivative', 'turunan implisit', 'kalkulus', 'limit', 'lim', 'ode', 'initial value problem', 'ivp', 'persamaan diferensial'],
  patterns: [{ re: /^\s*(?:biseksi|bisection)\b/i, w: 14 }, { re: /\b(?:turunan|derivatif|diferensial|integral|integrasi|antiturunan|differentiate|derivative|implicit\s+derivative|limit|lim)\b/i, w: 10 }, { re: /d\s*\/\s*d[a-z]/i, w: 10 }, { re: /∫/, w: 10 }, { re: /\bd[xyt]\s*$/i, w: 4 }, { re: /\by\s*''\s*[+-=]/i, w: 12 }, { re: /\b(?:ode|persamaan\s+diferensial)\b/i, w: 12 }],
  formulas: { pangkat: 'd/dx xⁿ = n·xⁿ⁻¹', sin: 'd/dx sin x = cos x', exp: 'd/dx eˣ = eˣ', ln: 'd/dx ln x = 1/x', int_pangkat: '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C', int_1x: '∫ 1/x dx = ln|x| + C' },
  note: 'Kalkulus simbolik menggunakan engine kanonis core/engines/calculus.js',
  solve(input, ctx) {
    const bis = input.match(/^\s*(?:biseksi|bisection)\s+(.+?)\s+(?:dari\s+|from\s+)?(-?\d+(?:\.\d+)?)\s+(?:sampai|hingga|to)\s+(-?\d+(?:\.\d+)?)\s*$/i);
    if (bis) {
      const found = Numerics.bisection(bis[1].replace(/=\s*0\s*$/, ''), Number(bis[2]), Number(bis[3]));
      const root = typeof found === 'number' ? found : found.root;
      return { formula: ['Metode biseksi: belah interval yang berganti tanda'], subst: `f(x) = ${bis[1]} pada [${bis[2]}, ${bis[3]}]`, steps: [`Akar hampiran = ${fmt.num(+root.toPrecision(10))}`], result: +root.toPrecision(10), label: 'x', notes: ['Hasil numerik (hampiran)'] };
    }
    if (/\b(?:ode|persamaan\s+diferensial|differential\s+equation)\b|\by\s*''\s*[+-=]/i.test(input)) return solveOde(input, ctx);
    if (/\b(?:limit|lim)\b/i.test(input)) {
      const text = String(input);
      const infinityPrefix = text.match(/(?:limit|lim)\s+([a-z_]\w*)\s*(?:approaches?|menuju|->|→|=|to)\s*([+-]?(?:inf(?:inity)?|∞))\s+(.+)$/i);
      if (infinityPrefix) {
        const variable = infinityPrefix[1], target = infinityPrefix[2].toLowerCase(), expression = infinityPrefix[3];
        const sign = target.startsWith('-') ? -1 : 1;
        const replacement = sign < 0 ? '(-1/t)' : '(1/t)';
        const transformed = normalizeExpression(expression).replace(new RegExp(`\\b${variable}\\b`, 'gi'), replacement);
        const value = Engine.limit(transformed, 't', 0, { side: 'right', h: 0.1, steps: 7 });
        return { formula: ['lim(x→∞) f(x)'], subst: `${variable} → ${target}, f(${variable}) = ${expression}`, steps: [`Substitusi ${variable} = ${replacement}`, `Estimasi limit ≈ ${fmt.num(value)}`], result: value };
      }
      const match = text.match(/(?:limit|lim)\s+(.+?)\s+(?:as\s+)?([a-z_]\w*)\s*(?:approaches?|menuju|->|→|=|to)\s*(-?\d+(?:\.\d+)?)([+-])?/i);
      if (!match) throw new ZError('Format limit: limit sin(x)/x x->0, atau lim x->inf (1+1/x)^x');
      const side = match[4] === '+' ? 'right' : match[4] === '-' ? 'left' : 'both';
      const value = Engine.limit(normalizeExpression(match[1]), match[2], Number(match[3]), { side });
      return { formula: ['lim(x→a) f(x)'], subst: `${match[2]} → ${match[3]}${match[4] || ''}, f(${match[2]}) = ${match[1]}`, steps: [`Estimasi limit ${side === 'both' ? 'dari kedua sisi' : side === 'right' ? 'dari sisi kanan' : 'dari sisi kiri'} ≈ ${fmt.num(value)}`], result: value };
    }
    if (/integral|integrasi|antiturunan|∫/i.test(input)) return integral(input, ctx);
    return derivative(input, ctx);
  },
};
