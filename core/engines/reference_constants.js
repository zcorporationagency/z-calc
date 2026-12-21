'use strict';

// Evaluate only constant scalar ASTs. This intentionally excludes variables,
// units, and arbitrary calls so trigonometric completeness cannot depend on
// solver-owned state or invoke non-reference code.
function evaluateConstantAst(node) {
  if (!node) throw new Error('Missing constant AST');
  let value;
  switch (node.type) {
    case 'NumberLiteral':
      if (node.unit || !Number.isFinite(node.value)) throw new Error('Not a scalar constant');
      value = node.value;
      break;
    case 'Variable':
      if (node.name.toLowerCase() === 'pi') value = Math.PI;
      else if (node.name.toLowerCase() === 'e') value = Math.E;
      else if (node.name.toLowerCase() === 'tau') value = 2 * Math.PI;
      else throw new Error('Not a constant symbol');
      break;
    case 'UnaryExpression': {
      const operand = evaluateConstantAst(node.argument);
      if (node.operator === '-') value = -operand;
      else if (node.operator === '+') value = operand;
      else throw new Error('Unsupported unary operator');
      break;
    }
    case 'FunctionCall': {
      const args = node.args.map(evaluateConstantAst);
      const functions = {
        abs: Math.abs, sqrt: Math.sqrt, cbrt: Math.cbrt,
        pow: Math.pow, min: Math.min, max: Math.max,
        exp: Math.exp, ln: Math.log, log: Math.log10,
        log10: Math.log10, log2: Math.log2,
      };
      const fn = functions[String(node.name).toLowerCase()];
      if (!fn) throw new Error('Unsupported constant function');
      value = fn(...args);
      break;
    }
    case 'BinaryExpression': {
      const left = evaluateConstantAst(node.left), right = evaluateConstantAst(node.right);
      if (node.operator === '+') value = left + right;
      else if (node.operator === '-') value = left - right;
      else if (node.operator === '*') value = left * right;
      else if (node.operator === '/') {
        if (right === 0) throw new Error('Division by zero');
        value = left / right;
      } else if (node.operator === '^') value = left ** right;
      else throw new Error('Unsupported constant operator');
      break;
    }
    default: throw new Error('AST is not a scalar constant');
  }
  if (!Number.isFinite(value)) throw new Error('Constant is not finite');
  return value;
}

module.exports = { evaluateConstantAst };
