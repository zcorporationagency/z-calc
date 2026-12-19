'use strict';
const GraphingEngine = require('../core/engines/graphing');
const { ZError } = require('../utils/guard');

function parsePair(text, name) {
  const pattern = new RegExp(`\\b${name}\\s*(?:=|:)?\\s*(-?\\d+(?:\\.\\d+)?)\\s*(?:\\.\\.|to|sampai|hingga|,)\\s*(-?\\d+(?:\\.\\d+)?)`, 'i');
  const match = text.match(pattern);
  return match ? { min: Number(match[1]), max: Number(match[2]) } : null;
}
function splitFunctions(text) {
  const parts = text.split(/\s+(?:and|dan)\s+|\s*[;|]\s*/i).map(value => value.trim()).filter(Boolean);
  return parts.length ? parts : [text.trim()];
}
module.exports = {
  name: 'graphing',
  description: 'Plot fungsi Cartesian dengan multi-kurva, sumbu, grid, domain, dan range',
  keywords: ['plot', 'grafik', 'graph', 'plotkan'],
  patterns: [{ re: /\b(?:plot|grafik|graph)\b/i, w: 8 }],
  formulas: { cartesian: 'y = f(x)' },
  solve(input) {
    const match = input.match(/(?:plotkan|plot|grafik|graph)\s+(.+)/i);
    if (!match) throw new ZError('Tuliskan fungsi, contoh: plot x^2');
    const raw = match[1];
    const domain = parsePair(raw, 'domain') || { min: -10, max: 10 };
    const range = parsePair(raw, 'range');
    const functionsText = raw
      .replace(/\bdomain\s*(?:=|:)?\s*-?\d+(?:\.\d+)?\s*(?:\.\.|to|sampai|hingga|,)\s*-?\d+(?:\.\d+)?/i, '')
      .replace(/\brange\s*(?:=|:)?\s*-?\d+(?:\.\d+)?\s*(?:\.\.|to|sampai|hingga|,)\s*-?\d+(?:\.\d+)?/i, '')
      .trim();
    const functions = splitFunctions(functionsText);
    if (!functions.length) throw new ZError('Fungsi grafik kosong');
    const result = GraphingEngine.plot(functions, { domain, range });
    return {
      formula: ['Plot Kartesius y = f(x)'],
      subst: `f(x) = ${functions.join(' ; ')}`,
      steps: [`${functions.length} fungsi disampel pada ${result.domain.min} ≤ x ≤ ${result.domain.max}`],
      notes: [`Domain x: ${result.domain.min} sampai ${result.domain.max}`, `Range y: ${result.range.min} sampai ${result.range.max}`],
      result: result.ascii,
      resultLines: result.ascii.split('\n')
    };
  }
};
