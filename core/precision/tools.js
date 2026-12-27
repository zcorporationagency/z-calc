'use strict';
/** Perintah presisi: ukur …, lstsq A b=[…], sertifikat …. */
const M = require('../engines/matrix');
const { evaluate } = require('./expression_uncertainty');
const { certify } = require('./certificate');
const { makeResult } = require('../../lib/result');
const { ZError } = require('../../utils/guard');
const { version } = require('../../package.json');

const MEASURE = /^(?:ukur|uncertainty)\s+(.+)$/i;
const LSTSQ = /^(?:lstsq|leastsquares|least\s+squares)\s+(\[\s*\[[\s\S]*?\]\s*\])\s*(?:b\s*=\s*)?(\[[^\[\]]*\])$/i;
const CERTIFICATE = /^(?:sertifikat|certificate)\s+(.+)$/i;

const done = (name, subst, value, resultLines, method) => ({
  formula: [name], subst, steps: resultLines, result: value, resultLines, chain: ['precision-tools'], path: 'canonical',
  verification: { status: 'CALCULATION_OK', reason: method, method },
});

function run(line, execute) {
  let m = line.match(MEASURE);
  if (m) {
    const r = evaluate(m[1]);
    const text = `${Number(r.value.toPrecision(12))} ± ${Number(r.uncertainty.toPrecision(3))}`;
    return done('Perambatan ketidakpastian orde pertama', m[1], r.value, [text], 'orde pertama; tiap literal ± independen, variabel melacak korelasi');
  }
  m = line.match(LSTSQ);
  if (m) {
    let A, b;
    try { A = JSON.parse(m[1]); b = JSON.parse(m[2]); } catch { throw new ZError('Format: lstsq [[1,1],[1,2],[1,3]] b=[1,2,2]'); }
    const { solution, residualNorm } = M.leastSquares(A, b);
    const lines = [...solution.map((v, i) => `x${i + 1} = ${v}`), `‖Ax−b‖ = ${residualNorm}`];
    return done('Least squares (QR Householder)', `A = ${m[1]}, b = ${m[2]}`, solution, lines, 'QR Householder; residual dilaporkan');
  }
  m = line.match(CERTIFICATE);
  if (m) {
    if (CERTIFICATE.test(m[1])) throw new ZError('Sertifikat tidak bisa bertingkat');
    const c = certify(makeResult(execute(m[1]), { version, includeExplanation: false }));
    const lines = [
      `Nilai: ${typeof c.value === 'object' ? JSON.stringify(c.value) : c.value}${c.unit ? ` ${c.unit}` : ''}`,
      `Eksak: ${c.exact === null ? '-' : c.exact.formatted ?? JSON.stringify(c.exact)}`,
      `Status: ${c.verification.status} (${c.verification.method || '-'})`,
      `Estimasi galat: ${c.numerical.estimatedError ?? '-'} | residual: ${c.numerical.residual ?? '-'}`,
      ...c.warnings,
      `Mesin: ${c.provenance.engine}`,
    ];
    return { ...done('Calculation Certificate', m[1], c.value, lines, 'ringkasan hasil'), verification: { ...c.verification, reason: 'status mengikuti perhitungan asal' }, certificate: c };
  }
  return null;
}

module.exports = { run };
