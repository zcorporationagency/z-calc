'use strict';

/**
 * Structural expression analysis for Z-CALC.
 *
 * This module deliberately does not implement parsing, evaluation, symbolic
 * differentiation, or integration. It reuses the canonical AST/parser and the
 * polynomial engine so that analysis cannot drift into a second math engine.
 */
const Parser = require('../core/expr-parser');
const AST = require('../core/ast');
const Polynomial = require('../core/engines/polynomial');
const { ZError } = require('./guard');

const CONSTANTS = Object.freeze({
  e: Math.E,
  pi: Math.PI,
  tau: Math.PI * 2,
});

const BINARY_OPERATORS = new Set(['+', '-', '*', '/', '%', '^']);
const RELATION_TYPES = new Set(['Equation', 'Comparison']);
const TRANSCENDENTAL_FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh', 'ln', 'log', 'log10', 'log2', 'exp',
]);
const DEFAULT_LIMITS = Object.freeze({
  maxInputLength: 10000,
  maxNodes: 10000,
  maxDepth: 256,
});

function isConstantName(name) {
  return Object.prototype.hasOwnProperty.call(CONSTANTS, String(name).toLowerCase());
}

function positiveInteger(value, label, fallback, maximum) {
  const result = value === undefined ? fallback : value;
  if (!Number.isInteger(result) || result < 1 || result > maximum) {
    throw new ZError(`${label} harus berupa bilangan bulat 1..${maximum}`);
  }
  return result;
}

function getChildren(node) {
  switch (node.type) {
    case 'NumberLiteral':
    case 'Variable':
      return [];
    case 'UnaryExpression':
      if (!['+', '-'].includes(node.operator) || !node.argument) {
        throw new ZError('AST UnaryExpression tidak valid');
      }
      return [node.argument];
    case 'BinaryExpression':
      if (!BINARY_OPERATORS.has(node.operator) || !node.left || !node.right) {
        throw new ZError('AST BinaryExpression tidak valid');
      }
      return [node.left, node.right];
    case 'FunctionCall':
      if (typeof node.name !== 'string' || !node.name || !Array.isArray(node.args)) {
        throw new ZError('AST FunctionCall tidak valid');
      }
      return node.args;
    case 'MatrixExpression':
      if (!Array.isArray(node.rows) || node.rows.some(row => !Array.isArray(row))) {
        throw new ZError('AST MatrixExpression tidak valid');
      }
      return node.rows.flat();
    case 'Equation':
    case 'Comparison':
      if (!node.left || !node.right) throw new ZError(`AST ${node.type} tidak valid`);
      return [node.left, node.right];
    case 'Assignment':
      if (typeof node.name !== 'string' || !node.expression) {
        throw new ZError('AST Assignment tidak valid');
      }
      return [node.expression];
    default:
      throw new ZError(`Tipe AST tidak didukung oleh Expression Analyzer: ${String(node.type)}`);
  }
}

function inspectTree(root, limits) {
  const active = new WeakSet();
  const variables = new Set();
  const functions = new Map();
  const operators = new Map();
  const nodeTypes = new Map();
  const features = {
    hasFunction: false,
    hasDivision: false,
    hasPower: false,
    hasNegativePower: false,
    hasVariableExponent: false,
    hasExponential: false,
    hasUnits: false,
    hasMatrix: false,
    hasRelation: false,
    hasVariableDenominator: false,
  };
  let nodeCount = 0;
  let maxDepth = 0;

  function visit(node, depth) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      throw new ZError('AST berisi node yang tidak valid');
    }
    if (active.has(node)) throw new ZError('AST mengandung siklus');
    if (depth > limits.maxDepth) throw new ZError(`Kedalaman AST melewati batas ${limits.maxDepth}`);
    nodeCount++;
    if (nodeCount > limits.maxNodes) throw new ZError(`Jumlah node AST melewati batas ${limits.maxNodes}`);
    maxDepth = Math.max(maxDepth, depth);
    active.add(node);

    const type = node.type;
    nodeTypes.set(type, (nodeTypes.get(type) || 0) + 1);
    if (type === 'NumberLiteral') {
      if (typeof node.value !== 'number' || !Number.isFinite(node.value)) {
        throw new ZError('AST NumberLiteral harus memiliki nilai finite');
      }
      if (node.unit) features.hasUnits = true;
    } else if (type === 'Variable') {
      if (typeof node.name !== 'string' || !node.name.trim()) throw new ZError('AST Variable tidak valid');
      if (!isConstantName(node.name)) variables.add(node.name);
    } else if (type === 'BinaryExpression') {
      operators.set(node.operator, (operators.get(node.operator) || 0) + 1);
      if (node.operator === '/') {
        features.hasDivision = true;
        if (subtreeHasVariable(node.right, new WeakSet(), 0, limits.maxDepth)) features.hasVariableDenominator = true;
      }
      if (node.operator === '^') {
        features.hasPower = true;
        if (subtreeHasVariable(node.right, new WeakSet(), 0, limits.maxDepth)) {
          features.hasVariableExponent = true;
          if (!subtreeHasVariable(node.left, new WeakSet(), 0, limits.maxDepth)) features.hasExponential = true;
        }
        const exponent = constantValue(node.right);
        if (exponent !== null && exponent < 0 && subtreeHasVariable(node.left, new WeakSet(), 0, limits.maxDepth)) features.hasNegativePower = true;
      }
    } else if (type === 'UnaryExpression') {
      const key = `unary${node.operator}`;
      operators.set(key, (operators.get(key) || 0) + 1);
    } else if (type === 'FunctionCall') {
      features.hasFunction = true;
      functions.set(node.name, (functions.get(node.name) || 0) + 1);
    } else if (type === 'MatrixExpression') {
      features.hasMatrix = true;
    } else if (RELATION_TYPES.has(type)) {
      features.hasRelation = true;
    }

    const children = getChildren(node);
    for (const child of children) visit(child, depth + 1);
    active.delete(node);
  }

  visit(root, 1);
  return {
    variables: [...variables].sort((a, b) => a.localeCompare(b)),
    functions: [...functions.keys()].sort((a, b) => a.localeCompare(b)),
    functionCalls: Object.fromEntries([...functions.entries()].sort(([a], [b]) => a.localeCompare(b))),
    operators: Object.fromEntries([...operators.entries()].sort(([a], [b]) => a.localeCompare(b))),
    nodeTypes: Object.fromEntries([...nodeTypes.entries()].sort(([a], [b]) => a.localeCompare(b))),
    features,
    nodeCount,
    maxDepth,
  };
}

function subtreeHasVariable(node, active = new WeakSet(), depth = 0, maxDepth = 1024) {
  if (!node || typeof node !== 'object') return false;
  if (depth > maxDepth) throw new ZError(`Kedalaman AST melewati batas ${maxDepth} saat pemeriksaan struktur`);
  if (active.has(node)) throw new ZError('AST mengandung siklus');
  if (node.type === 'Variable') return !isConstantName(node.name);
  active.add(node);
  const found = getChildren(node).some(child => subtreeHasVariable(child, active, depth + 1, maxDepth));
  active.delete(node);
  return found;
}

function formatExpression(node, parentPrecedence = 0) {
  switch (node.type) {
    case 'NumberLiteral':
      return `${node.raw === undefined ? String(node.value) : String(node.raw)}${node.unit ? ` ${node.unit}` : ''}`;
    case 'Variable':
      return node.name;
    case 'UnaryExpression': {
      const value = `${node.operator}${formatExpression(node.argument, 4)}`;
      return 4 < parentPrecedence ? `(${value})` : value;
    }
    case 'FunctionCall':
      return `${node.name}(${node.args.map(arg => formatExpression(arg)).join(', ')})`;
    case 'BinaryExpression': {
      const precedence = ({ '+': 2, '-': 2, '*': 3, '/': 3, '%': 3, '^': 4 })[node.operator];
      const left = formatExpression(node.left, node.operator === '^' ? precedence + 1 : precedence);
      const right = formatExpression(node.right, node.operator === '^' ? precedence : precedence + 1);
      const value = `${left} ${node.operator} ${right}`;
      return precedence < parentPrecedence ? `(${value})` : value;
    }
    case 'Equation':
      return `${formatExpression(node.left)} = ${formatExpression(node.right)}`;
    case 'Comparison':
      return `${formatExpression(node.left)} ${node.operator} ${formatExpression(node.right)}`;
    case 'Assignment':
      return `${node.name} = ${formatExpression(node.expression)}`;
    case 'MatrixExpression':
      return `[${node.rows.map(row => `[${row.map(item => formatExpression(item)).join(', ')}]`).join(', ')}]`;
    default:
      throw new ZError(`Tidak dapat memformat AST ${String(node.type)}`);
  }
}

function splitTerms(node) {
  const terms = [];
  function collect(current, sign = 1) {
    if (current.type === 'BinaryExpression' && current.operator === '+') {
      collect(current.left, sign);
      collect(current.right, sign);
      return;
    }
    if (current.type === 'BinaryExpression' && current.operator === '-') {
      collect(current.left, sign);
      collect(current.right, -sign);
      return;
    }
    if (current.type === 'UnaryExpression' && current.operator === '+') {
      collect(current.argument, sign);
      return;
    }
    if (current.type === 'UnaryExpression' && current.operator === '-') {
      collect(current.argument, -sign);
      return;
    }
    terms.push({ sign, expression: formatExpression(current) });
  }
  collect(node);
  return terms;
}

function constantValue(node) {
  switch (node.type) {
    case 'NumberLiteral':
      return node.unit ? null : node.value;
    case 'Variable':
      return isConstantName(node.name) ? CONSTANTS[node.name.toLowerCase()] : null;
    case 'UnaryExpression': {
      const value = constantValue(node.argument);
      return value === null ? null : node.operator === '-' ? -value : value;
    }
    case 'BinaryExpression': {
      const left = constantValue(node.left);
      const right = constantValue(node.right);
      if (left === null || right === null) return null;
      let value;
      switch (node.operator) {
        case '+': value = left + right; break;
        case '-': value = left - right; break;
        case '*': value = left * right; break;
        case '/': if (right === 0) return null; value = left / right; break;
        case '%': if (right === 0) return null; value = left % right; break;
        case '^': value = Math.pow(left, right); break;
        default: return null;
      }
      return Number.isFinite(value) ? value : null;
    }
    default:
      return null;
  }
}

function polynomialDegree(node) {
  switch (node.type) {
    case 'NumberLiteral':
      return node.unit ? null : 0;
    case 'Variable':
      return isConstantName(node.name) ? 0 : 1;
    case 'UnaryExpression':
      return polynomialDegree(node.argument);
    case 'BinaryExpression': {
      const left = polynomialDegree(node.left);
      const right = polynomialDegree(node.right);
      if (left === null || right === null) return null;
      switch (node.operator) {
        case '+':
        case '-': return Math.max(left, right);
        case '*': return left + right;
        case '/': return right === 0 && constantValue(node.right) !== null && constantValue(node.right) !== 0 ? left : null;
        case '^': {
          const exponent = constantValue(node.right);
          if (exponent === null || !Number.isInteger(exponent) || exponent < 0) return null;
          return left * exponent;
        }
        default:
          return null;
      }
    }
    default:
      return null;
  }
}

function replaceNamedConstants(node) {
  if (node.type === 'Variable' && isConstantName(node.name)) {
    const value = CONSTANTS[node.name.toLowerCase()];
    return AST.NumberLiteral(value, String(value));
  }
  if (node.type === 'UnaryExpression') return AST.UnaryExpression(node.operator, replaceNamedConstants(node.argument));
  if (node.type === 'BinaryExpression') {
    return AST.BinaryExpression(node.operator, replaceNamedConstants(node.left), replaceNamedConstants(node.right));
  }
  if (node.type === 'FunctionCall') return AST.FunctionCall(node.name, node.args.map(replaceNamedConstants));
  return node;
}

function degreeLabel(degree, zero) {
  if (zero) return 'zero';
  if (degree === 0) return 'constant';
  if (degree === 1) return 'linear';
  if (degree === 2) return 'quadratic';
  return 'higher-degree';
}

function polynomialInfo(node, variables, options) {
  const structuralDegree = polynomialDegree(node);
  if (structuralDegree === null || options.features.hasUnits) {
    let reason = 'Bentuk ekspresi tidak termasuk polinomial.';
    if (options.features.hasUnits) reason = 'Ekspresi yang mengandung satuan tidak dianalisis sebagai polinomial.';
    else if (options.features.hasFunction) reason = 'Ekspresi mengandung pemanggilan fungsi.';
    else if (options.features.hasVariableDenominator) reason = 'Penyebut bergantung pada variabel.';
    return { isPolynomial: false, degree: null, variables, reason };
  }

  if (variables.length > 1) {
    return {
      isPolynomial: true,
      classification: 'multivariate',
      variable: null,
      variables,
      degree: null,
      degreeIsExact: false,
      coefficients: null,
      coefficientOrder: null,
      reason: 'Derajat dan koefisien multivariabel belum diekspansi; klasifikasi struktural berhasil.',
    };
  }

  const variable = variables[0] || null;
  const normalized = replaceNamedConstants(node);
  try {
    const coefficients = Polynomial.toCoefficients(normalized, variable || 'x', options.maxPolynomialDegree);
    const degree = Math.max(0, coefficients.length - 1);
    const zero = coefficients.length === 1 && coefficients[0] === 0;
    return {
      isPolynomial: true,
      classification: degreeLabel(degree, zero),
      variable,
      variables,
      degree,
      degreeIsExact: true,
      coefficients,
      coefficientOrder: 'ascending',
      leadingCoefficient: coefficients[coefficients.length - 1],
      constantTerm: coefficients[0] || 0,
      zero,
    };
  } catch (error) {
    return {
      isPolynomial: true,
      classification: variables.length ? degreeLabel(structuralDegree, false) : 'constant',
      variable,
      variables,
      degree: structuralDegree,
      degreeIsExact: false,
      coefficients: null,
      coefficientOrder: null,
      reason: `Koefisien tidak diekstrak: ${error.message}`,
    };
  }
}

function relationExpression(root) {
  if (root.type === 'Equation' || root.type === 'Comparison') {
    return AST.BinaryExpression('-', root.left, root.right);
  }
  if (root.type === 'Assignment') return root.expression;
  return root;
}

function classifyKind(root, polynomial, inspection) {
  if (root.type === 'Equation') return 'equation';
  if (root.type === 'Comparison') return 'comparison';
  if (root.type === 'MatrixExpression') return 'matrix';
  if (root.type === 'Assignment') return 'assignment';
  if (inspection.features.hasVariableExponent) {
    return inspection.features.hasFunction ? 'transcendental' : inspection.features.hasExponential ? 'exponential' : 'variable-power';
  }
  if (inspection.features.hasNegativePower || inspection.features.hasVariableDenominator) return 'rational';
  if (inspection.functions.some(name => TRANSCENDENTAL_FUNCTIONS.has(name)) && inspection.variables.length) return 'transcendental';
  if (inspection.features.hasFunction && inspection.variables.length) return 'algebraic-function';
  if (polynomial.isPolynomial) {
    if (polynomial.classification === 'multivariate') return 'multivariate-polynomial';
    if (polynomial.classification === 'zero') return 'zero';
    if (polynomial.degree === 0) return 'constant';
    if (polynomial.degree === 1) return 'linear';
    if (polynomial.degree === 2) return 'quadratic';
    return 'polynomial';
  }
  if (inspection.features.hasFunction) return 'function-expression';
  return 'algebraic-expression';
}

const KIND_LABELS = Object.freeze({
  constant: 'konstanta',
  zero: 'ekspresi nol',
  linear: 'polinomial linear',
  quadratic: 'polinomial kuadrat',
  polynomial: 'polinomial',
  'multivariate-polynomial': 'polinomial multivariabel',
  rational: 'ekspresi rasional',
  exponential: 'ekspresi eksponensial',
  'variable-power': 'pangkat dengan eksponen variabel',
  transcendental: 'fungsi transendental',
  'algebraic-function': 'fungsi aljabar',
  'function-expression': 'ekspresi fungsi',
  equation: 'persamaan',
  comparison: 'perbandingan',
  matrix: 'matriks',
  assignment: 'assignment',
  'algebraic-expression': 'ekspresi aljabar',
});

/** Ringkasan singkat yang aman ditampilkan pada reasoning. */
function summarize(analysis) {
  if (!analysis || typeof analysis !== 'object') return '';
  const parts = [`Bentuk: ${KIND_LABELS[analysis.kind] || analysis.kind || 'tidak diketahui'}`];
  if (Array.isArray(analysis.variables) && analysis.variables.length) {
    parts.push(`variabel: ${analysis.variables.join(', ')}`);
  }
  if (Array.isArray(analysis.functions) && analysis.functions.length) {
    parts.push(`fungsi: ${analysis.functions.join(', ')}`);
  }
  const polynomial = analysis.polynomial;
  if (polynomial && polynomial.isPolynomial) {
    if (polynomial.degreeIsExact && Number.isInteger(polynomial.degree)) {
      parts.push(`derajat: ${polynomial.degree}`);
    } else if (Number.isInteger(polynomial.degree)) {
      parts.push(`derajat struktural: ${polynomial.degree} (belum eksak)`);
    }
  }
  return parts.join('; ');
}

function analyze(input, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new ZError('Opsi Expression Analyzer harus berupa objek');
  }
  const limits = {
    maxInputLength: positiveInteger(options.maxInputLength, 'maxInputLength', DEFAULT_LIMITS.maxInputLength, 1000000),
    maxNodes: positiveInteger(options.maxNodes, 'maxNodes', DEFAULT_LIMITS.maxNodes, 1000000),
    maxDepth: positiveInteger(options.maxDepth, 'maxDepth', DEFAULT_LIMITS.maxDepth, 1024),
  };
  if (options.maxPolynomialDegree !== undefined && (!Number.isInteger(options.maxPolynomialDegree) || options.maxPolynomialDegree < 0)) {
    throw new ZError('maxPolynomialDegree harus berupa bilangan bulat nonnegatif');
  }

  let root;
  if (typeof input === 'string') {
    const source = input.trim();
    if (!source) throw new ZError('Ekspresi tidak boleh kosong');
    if (source.length > limits.maxInputLength) {
      throw new ZError(`Panjang ekspresi melewati batas ${limits.maxInputLength} karakter`);
    }
    root = Parser.parse(source, { limits: { recursionDepth: limits.maxDepth } });
  } else {
    root = input;
  }

  const inspection = inspectTree(root, limits);
  const target = relationExpression(root);
  const polynomial = polynomialInfo(target, inspection.variables, {
    features: inspection.features,
    maxPolynomialDegree: options.maxPolynomialDegree,
  });
  const terms = ['MatrixExpression', 'Assignment'].includes(root.type) ? [] : splitTerms(target);

  return {
    type: 'ExpressionAnalysis',
    version: 1,
    expression: formatExpression(root),
    kind: classifyKind(root, polynomial, inspection),
    variables: inspection.variables,
    functions: inspection.functions,
    functionCalls: inspection.functionCalls,
    terms,
    structure: {
      nodeCount: inspection.nodeCount,
      depth: inspection.maxDepth,
      nodeTypes: inspection.nodeTypes,
      operators: inspection.operators,
    },
    features: inspection.features,
    polynomial,
  };
}

module.exports = {
  analyze,
  summarize,
  formatExpression,
  splitTerms,
};
