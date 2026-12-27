'use strict';
/**
 * Calculation Certificate: ringkasan opsional dari hasil API (tanpa mengubah format hasil lama).
 * Informasi yang tidak tersedia ditulis null, tidak dikarang.
 */
function certify(output) {
  if (!output || !output.result) throw new TypeError('certify membutuhkan hasil dari execute()');
  const { result, verification = {}, warnings = [], metadata = {} } = output;
  return {
    value: result.value,
    unit: result.unit ?? null,
    exact: result.exact ?? null,
    numerical: { estimatedError: verification.estimatedError ?? null, residual: verification.residual ?? null },
    verification: { status: verification.status ?? 'UNVERIFIED', method: verification.method ?? null },
    warnings,
    provenance: { engine: metadata.engine ?? 'Z-CALC', engineVersion: metadata.version ?? null },
  };
}
module.exports = { certify };
