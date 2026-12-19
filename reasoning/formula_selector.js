'use strict';

const CATALOG = Object.freeze({
  mean: Object.freeze({ formula: 'μ = Σxᵢ / n', requires: ['data'] }),
  variance: Object.freeze({ formula: 'σ² = Σ(xᵢ − μ)² / n', requires: ['data'] }),
  sampleVariance: Object.freeze({ formula: 's² = Σ(xᵢ − x̄)² / (n − 1)', requires: ['data'] }),
  derivativePower: Object.freeze({ formula: 'd(xⁿ)/dx = n·xⁿ⁻¹', requires: ['expression', 'variable'] }),
  integrationPower: Object.freeze({ formula: '∫xⁿ dx = xⁿ⁺¹/(n+1) + C, n ≠ −1', requires: ['expression', 'variable'] }),
  quadratic: Object.freeze({ formula: 'x = (−b ± √(b² − 4ac))/(2a)', requires: ['a', 'b', 'c'] }),
  determinant2: Object.freeze({ formula: 'det([[a,b],[c,d]]) = ad − bc', requires: ['matrix'] }),
  normal: Object.freeze({ formula: 'f(x) = exp(−(x−μ)²/(2σ²))/(σ√(2π))', requires: ['x', 'mean', 'sigma'] }),
  projectileMotion: Object.freeze({ formula: 'T = 2v₀sin(θ)/g; R = v₀²sin(2θ)/g; Hmax = v₀²sin²(θ)/(2g)', requires: ['initialSpeed', 'angle'], assumptions: ['tanpa hambatan udara', 'ketinggian awal dan akhir sama'] }),
  kineticEnergy: Object.freeze({ formula: 'Eₖ = ½mv²', requires: ['mass', 'speed'] }),
  ohmsLaw: Object.freeze({ formula: 'V = I·R', requires: ['voltage', 'current', 'resistance'], minimumKnown: 2, note: 'Dua dari tiga besaran cukup untuk menghitung besaran yang belum diketahui.' }),
  rlcImpedance: Object.freeze({ formula: 'Z = R + j(Xₗ − X꜀); |Z| = √(R² + (Xₗ − X꜀)²); φ = atan2(Xₗ − X꜀, R)', requires: ['resistance', 'inductance', 'capacitance', 'frequency'] }),
  kcl: Object.freeze({ formula: 'ΣIₘₐₛᵤₖ = ΣIₖₑₗᵤₐᵣ', requires: ['incomingCurrent', 'outgoingCurrent'] }),
  kvl: Object.freeze({ formula: 'ΣVₗₒₒₚ = 0; Vₛᵤₘᵦₑᵣ = ΣVⱼₐₜᵤₕ', requires: ['sourceVoltage', 'voltageDrops'] }),
});

const TOPIC_FORMULAS = Object.freeze({
  projectileMotion: 'projectileMotion', kineticEnergy: 'kineticEnergy',
  ohmsLaw: 'ohmsLaw', rlcImpedance: 'rlcImpedance', kcl: 'kcl', kvl: 'kvl',
});

function select(intent, context = {}) {
  const descriptor = typeof intent === 'string' ? { intent } : (intent || {});
  const topic = descriptor.topic || context.topic;
  let key = topic && TOPIC_FORMULAS[topic];
  if (!key) {
    const type = descriptor.intent || descriptor.domain;
    if (type === 'statistics') key = 'mean';
    else if (type === 'calculus') key = 'derivativePower';
    else if (type === 'matrix') key = 'determinant2';
    else if (type === 'probability') key = 'normal';
    else if (type === 'algebra' && ['a', 'b', 'c'].every((name) => context[name] !== undefined)) key = 'quadratic';
  }
  if (!key) return null;
  const entry = CATALOG[key];
  const present = context.variables || context;
  const available = entry.requires.filter((name) => present[name] !== undefined && present[name] !== null && present[name] !== '');
  const missing = entry.minimumKnown
    ? (available.length >= entry.minimumKnown ? [] : [`${entry.minimumKnown} dari ${entry.requires.join(', ')}`])
    : entry.requires.filter((name) => present[name] === undefined || present[name] === null || present[name] === '');
  return {
    id: key, ...entry,
    reason: topic ? `Topik terdeteksi: ${topic}` : `Kategori terdeteksi: ${descriptor.intent || descriptor.domain}`,
    ...(context.includeReadiness ? { missing, ready: missing.length === 0 } : {}),
  };
}

module.exports = { CATALOG, select, TOPIC_FORMULAS };
