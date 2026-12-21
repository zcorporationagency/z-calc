'use strict';
function explain(result, options = {}) {
  const steps = [];
  const add = (kind, text) => { if (text !== undefined && text !== null && text !== '') steps.push({ kind, text: String(text) }); };
  add('known', result && result.givens ? `Diketahui: ${typeof result.givens === 'string' ? result.givens : JSON.stringify(result.givens)}` : null);
  add('asked', result && result.asked ? `Ditanya: ${result.asked}` : null);
  const expressionAnalysis = result && result.expressionAnalysis;
  if (expressionAnalysis) {
    add('expression-analysis', `Analisis struktur ekspresi: ${expressionAnalysis.summary || expressionAnalysis.kind || 'tersedia'}`);
    const polynomial = expressionAnalysis.polynomial;
    if (polynomial && polynomial.isPolynomial && Array.isArray(polynomial.coefficients)) {
      add('expression-polynomial', `Koefisien polinomial (urutan pangkat naik): ${polynomial.coefficients.join(', ')}`);
    }
  }
  if (result && result.variableDetection) {
    const detected = Object.entries(result.variableDetection).filter(([, value]) => value !== null).map(([name, value]) => `${name} = ${value}`);
    add('variable-detection', detected.length ? `Variabel terdeteksi: ${detected.join('; ')}` : null);
  }
  if (result && Array.isArray(result.formula)) for (const formula of result.formula) add('formula', formula);
  else if (result && result.formula) add('formula', result.formula);
  add('formula-reason', result && result.formulaReason ? `Alasan pemilihan rumus: ${result.formulaReason}` : null);
  add('substitution', result && result.subst ? `${result.substLabel || 'Substitusi'}: ${result.subst}` : null);
  for (const step of (result && result.steps) || []) add('calculation', step);
  add('rounding', result && result.rounding ? `Pembulatan: ${result.rounding}` : null);
  add('assumption', result && result.assumptions ? `Asumsi: ${Array.isArray(result.assumptions) ? result.assumptions.join('; ') : result.assumptions}` : null);
  for (const note of (result && result.notes) || []) add('note', note);
  if (result && result.verification) add('verification', `Status verifikasi: ${result.verification.status} — ${result.verification.reason}`);
  add('origin', `Asal info: ${result && result.origin ? result.origin : options.path === 'legacy' ? 'hitungan engine legacy' : 'hitungan engine'}`);
  if (result && result.result !== undefined) add('answer', `Hasil akhir: ${Array.isArray(result.resultLines) ? result.resultLines.join('; ') : String(result.result)}`);
  return { steps, summary: steps.length ? steps.map(step => step.text).join('\n') : 'Tidak tersedia langkah penjelasan untuk operasi ini.' };
}
module.exports = { explain };
