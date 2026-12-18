'use strict';

const topics = Object.freeze([
  { topic: 'projectileMotion', domain: 'physics', intent: 'physics', re: /\b(?:gerak proyektil|gerak parabola|projectile motion|projectile)\b/i },
  { topic: 'kineticEnergy', domain: 'physics', intent: 'physics', re: /\b(?:energi kinetik(?:nya)?|kinetic energy)\b/i },
  { topic: 'kcl', domain: 'electronics', intent: 'electronics', re: /\b(?:kcl|kirchhoff(?:'s)? current law|hukum kirchhoff arus)\b/i },
  { topic: 'kvl', domain: 'electronics', intent: 'electronics', re: /\b(?:kvl|kirchhoff(?:'s)? voltage law|hukum kirchhoff tegangan)\b/i },
  { topic: 'rlcImpedance', domain: 'electronics', intent: 'electronics', re: /\b(?:impedansi rlc|rlc impedance|series rlc impedance)\b/i },
  { topic: 'ohmsLaw', domain: 'electronics', intent: 'electronics', re: /\b(?:hukum ohm|ohm'?s law)\b/i },
]);

const rules = [
  ['matrix', /\[\s*\[|\b(?:matriks|determinan|inverse|transpose|rank|eigen)\b/i],
  ['calculus', /\b(?:turunan|derivatif|integral|limit|lim|d\/d[a-z]|diferensial|ode|persamaan\s+diferensial)\b|\by\s*''\s*.*=/i],
  ['statistics', /\b(?:mean|median|modus|varians|statistik|regresi|korelasi|standar deviasi|persentil)\b/i],
  ['probability', /\b(?:peluang|probabilitas|permutasi|kombinasi|binomial|normal|harapan)\b/i],
  ['graphing', /\b(?:plot|grafik|gambar fungsi|graph)\b/i],
  ['symbolic', /\b(?:sederhanakan|simplifikasi|ekspansi|faktorkan|faktorisasi|substitusi)\b/i],
  ['geometry', /\b(?:luas|keliling|volume|luas permukaan)\b/i],
  ['conversion', /\b(?:ke|konversi|ubah)\b/i],
  ['physics', /\b(?:fisika|physics|gaya|massa|percepatan|kecepatan|momentum|energi|kalor|gelombang|gravitasi)\b/i],
  ['electronics', /\b(?:elektronika|electronics?|circuit|rangkaian|resistor|kapasitor|tegangan|arus listrik|impedansi)\b/i],
];

function detect(input) {
  const text = String(input || '').trim();
  if (!text) return { intent: 'empty', domain: null, topic: null, confidence: 1, signals: [] };

  for (const item of topics) {
    const match = item.re.exec(text);
    if (match) return {
      intent: item.intent, domain: item.domain, topic: item.topic,
      confidence: 0.99, signals: [match[0]],
    };
  }

  for (const [name, re] of rules) if (re.test(text)) return {
    intent: name, domain: ['physics', 'electronics'].includes(name) ? name : null,
    topic: null, confidence: 0.9, signals: [String(re)],
  };
  if (/^[a-z_]\w*\s*(?::=|=)\s*.+$/i.test(text)) return { intent: 'assignment', domain: null, topic: null, confidence: 1, signals: ['assignment operator'] };
  if (/[=<>]/.test(text)) return { intent: 'equation', domain: null, topic: null, confidence: 0.8, signals: ['comparison/equality operator'] };
  return { intent: 'arithmetic', domain: null, topic: null, confidence: 0.7, signals: ['numeric expression'] };
}

module.exports = { detect, rules, topics };
