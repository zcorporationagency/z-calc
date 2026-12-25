'use strict';

/**
 * Stable, backwards-compatible explanation envelope for solver results.
 * This module only reports information already exposed by the pipeline/modules;
 * it never invents normalized values or verification outcomes.
 */
const PHASES = Object.freeze([
  ['problem-recognition', 'Problem Recognition'],
  ['variable-detection', 'Variable Detection'],
  ['formula-selection', 'Formula Selection'],
  ['unit-normalization', 'Unit Normalization'],
  ['calculation-process', 'Calculation Process'],
  ['result-verification', 'Result Verification'],
  ['final-answer', 'Final Answer'],
  ['explanation', 'Explanation'],
]);

function list(value) {
  return (Array.isArray(value) ? value : value == null ? [] : [value])
    .map((item) => String(item).trim()).filter(Boolean);
}
function objectEntries(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value).filter(([, item]) => item !== null && item !== undefined && item !== '');
}
function compact(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'bigint') return value.toString();
  if (value && typeof value.toString === 'function') return value.toString();
  return String(value);
}
function phase(id, status, items = []) {
  return { id, title: PHASES.find(([key]) => key === id)[1], status, items: list(items) };
}

function build(run) {
  const source = run && typeof run === 'object' ? run : {};
  const final = source.final && typeof source.final === 'object' ? source.final : {};
  const intent = source.intent && typeof source.intent === 'object' ? source.intent : {};
  const nlp = source.nlp && typeof source.nlp === 'object' ? source.nlp : {};
  const detected = final.variableDetection || nlp.variables || {};
  const variables = objectEntries(detected);
  const domain = nlp.domain || intent.domain || intent.intent || 'mathematics';
  const topic = nlp.topic || intent.topic || null;
  const problemItems = [`Domain: ${domain}`];
  if (topic) problemItems.push(`Topic: ${topic}`);
  if (source.understood) problemItems.push(`Interpreted input: ${source.original || source.understood}`);
  const expressionAnalysis = final.expressionAnalysis || source.expressionAnalysis;
  if (expressionAnalysis) {
    problemItems.push(`Expression structure: ${expressionAnalysis.summary || expressionAnalysis.kind || 'analyzed'}`);
  }
  if (final.asked) problemItems.push(`Asked: ${final.asked}`);
  else if (source.input) problemItems.push(`Input: ${source.input}`);

  const formulaItems = list(final.formula);
  const hasExecutedFormula = formulaItems.length > 0;
  const formulaReason = final.formulaReason || (source.suggestedFormula && source.suggestedFormula.reason);
  if (!formulaItems.length && source.suggestedFormula && source.suggestedFormula.formula) {
    formulaItems.push(`Candidate (not confirmed as executed): ${source.suggestedFormula.formula}`);
  }
  if (formulaReason) formulaItems.push(`Reason: ${formulaReason}`);

  const unitItems = [];
  for (const [name, value] of variables) {
    if (/[A-Za-zµμΩΩ°]/u.test(String(value))) unitItems.push(`Detected input ${name}: ${value}`);
  }
  const unitRelevant = unitItems.length > 0 || Boolean(final.unit)
    || /(?:m\s*\/\s*s|m\s*\/\s*s²|\b(?:kg|mg|mA|uA|µA|A|mV|kV|V|ohm|Ω|Hz|kHz|MHz|J|kJ|N|Pa|°C|deg|rad)\b)/iu.test(String(final.subst || ''));
  if (unitRelevant && final.subst) unitItems.push(`Calculation representation: ${final.subst}`);
  if (final.unit) unitItems.push(`Output unit: ${final.unit}`);
  if (unitRelevant) {
    unitItems.push('Values above are the input labels and substitution exposed by the domain module; conversion factors are not inferred by this report.');
  } else {
    unitItems.push('Not applicable: no physical unit was used or exposed for this calculation.');
  }

  const calculationItems = [];
  if (final.subst) calculationItems.push(`${final.substLabel || 'Substitution'}: ${final.subst}`);
  calculationItems.push(...list(final.steps));
  if (!calculationItems.length && source.tasks && Array.isArray(source.tasks)) {
    source.tasks.forEach((task, index) => {
      const answer = task && task.final ? (task.final.resultLines || [compact(task.final.result)]).join(' | ') : '';
      if (answer) calculationItems.push(`Task ${index + 1}: ${answer}`);
    });
  }

  const verification = final.verification && typeof final.verification === 'object' ? final.verification : null;
  const suppliedInterpretation = source.interpretation && typeof source.interpretation === 'object'
    ? source.interpretation : null;
  const interpretation = {
    status: String(suppliedInterpretation && suppliedInterpretation.status || 'UNCHECKED').toUpperCase(),
    reason: suppliedInterpretation && suppliedInterpretation.reason
      ? String(suppliedInterpretation.reason)
      : 'Kecocokan makna input belum diperiksa secara independen.',
  };
  const verificationItems = verification
    ? [`Status: ${verification.status}`, `Method: ${verification.method || 'not specified'}`, `Reason: ${verification.reason || 'No reason supplied.'}`]
    : ['The calculation did not expose a verification record; no verification pass is claimed.'];
  if (verification && verification.residual !== undefined && verification.residual !== null) verificationItems.push(`Residual: ${compact(verification.residual)}`);
  if (verification && verification.tolerance !== undefined && verification.tolerance !== null) verificationItems.push(`Tolerance: ${compact(verification.tolerance)}`);

  const answerItems = list(final.resultLines);
  if (!answerItems.length && Object.prototype.hasOwnProperty.call(final, 'result')) {
    answerItems.push(`${compact(final.result)}${final.unit ? ` ${final.unit}` : ''}`);
  }
  if (!answerItems.length && source.tasks && Array.isArray(source.tasks)) {
    source.tasks.forEach((task, index) => {
      const result = task && task.final;
      if (result) answerItems.push(`Task ${index + 1}: ${list(result.resultLines).join(' | ') || compact(result.result)}`);
    });
  }

  const explanationItems = [];
  if (source.reasoning && source.reasoning.summary) explanationItems.push(...String(source.reasoning.summary).split(/\r?\n/).filter(Boolean));
  else explanationItems.push(...list(final.notes));
  if (final.origin) explanationItems.push(`Origin: ${final.origin}`);

  const sections = [
    phase('problem-recognition', 'complete', problemItems),
    phase('variable-detection', variables.length ? 'complete' : 'partial', variables.length
      ? variables.map(([name, value]) => `${name}: ${value}`)
      : ['No structured variable extraction was provided by this solver path.']),
    phase('formula-selection', hasExecutedFormula ? 'complete' : formulaItems.length ? 'candidate' : 'unavailable', formulaItems.length
      ? formulaItems : ['No explicit selected formula was exposed by this solver path.']),
    phase('unit-normalization', unitRelevant ? 'reported' : 'not_applicable', unitItems),
    phase('calculation-process', calculationItems.length ? 'complete' : 'partial', calculationItems.length
      ? calculationItems : ['No step-by-step calculation trace was provided.']),
    phase('result-verification', verification ? String(verification.status || 'unknown').toLowerCase() : 'unavailable', verificationItems),
    phase('final-answer', answerItems.length ? 'complete' : 'unavailable', answerItems.length
      ? answerItems : ['No final answer was exposed.']),
    phase('explanation', explanationItems.length ? 'complete' : 'partial', explanationItems.length
      ? explanationItems : ['No additional explanation was exposed by the solver.']),
  ];

  return {
    version: 1,
    status: verification ? verification.status : 'UNVERIFIED',
    interpretation,
    domain,
    topic,
    sections,
  };
}

function renderLines(experience) {
  if (!experience || !Array.isArray(experience.sections)) return [];
  const interpretation = experience.interpretation || { status: 'UNCHECKED', reason: 'Kecocokan makna input belum diperiksa secara independen.' };
  return [
    `Interpretation Match [${String(interpretation.status || 'UNCHECKED').toUpperCase()}]`,
    `   ${interpretation.reason || 'Kecocokan makna input belum diperiksa secara independen.'}`,
    ...experience.sections.flatMap((section, index) => [
    `${String(index + 1).padStart(2, '0')}. ${section.title} [${String(section.status).toUpperCase()}]`,
      ...section.items.map((item) => `   ${item}`),
    ]),
  ];
}
function render(experience) {
  return ['Z-CALC // CALCULATION EXPERIENCE 2.0', ...renderLines(experience)].join('\n');
}

module.exports = { PHASES, build, renderLines, render };
