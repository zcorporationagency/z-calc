'use strict';
const node = (type, fields = {}) => Object.freeze({ type, ...fields });
const NumberLiteral = (value, raw, unit) => node('NumberLiteral', unit ? { value, raw: raw || String(value), unit } : { value, raw: raw || String(value) });
const Variable = (name) => node('Variable', { name });
const UnaryExpression = (operator, argument) => node('UnaryExpression', { operator, argument });
const BinaryExpression = (operator, left, right) => node('BinaryExpression', { operator, left, right });
const FunctionCall = (name, args) => node('FunctionCall', { name, args: Object.freeze(args.slice()) });
const MatrixExpression = (rows) => node('MatrixExpression', { rows: Object.freeze(rows.map((r) => Object.freeze(r.slice()))) });
const Equation = (left, right) => node('Equation', { left, right });
const Assignment = (name, expression) => node('Assignment', { name, expression });
const Comparison = (operator, left, right) => node('Comparison', { operator, left, right });
function walk(ast, visitor, depth = 0, maxDepth = 256) {
  if (!ast || depth > maxDepth) throw new RangeError('AST terlalu dalam');
  visitor(ast);
  for (const key of ['left', 'right', 'argument', 'expression']) if (ast[key]) walk(ast[key], visitor, depth + 1, maxDepth);
  if (ast.args) ast.args.forEach((n) => walk(n, visitor, depth + 1, maxDepth));
  if (ast.rows) ast.rows.forEach((r) => r.forEach((n) => walk(n, visitor, depth + 1, maxDepth)));
}
module.exports = { node, NumberLiteral, Variable, UnaryExpression, BinaryExpression, FunctionCall, MatrixExpression, Equation, Assignment, Comparison, walk };
