'use strict';
/** Nilai eksak sudut istimewa. */
const { ZError } = require('../../utils/guard');
const { n, show, out } = require('./shared');

const FAMILIES = [];
const EXACT = {
  sin: { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' },
  cos: { 0: '1', 30: '√3/2', 45: '√2/2', 60: '1/2', 90: '0' },
  tan: { 0: '0', 30: '√3/3', 45: '1', 60: '√3', 90: null },
};
function exactTrig(fn, deg) {
  const norm = ((deg % 360) + 360) % 360;
  let ref, sign = 1, f = fn;
  if (norm <= 90) ref = norm;
  else if (norm <= 180) { ref = 180 - norm; if (fn === 'cos' || fn === 'tan') sign = -1; }
  else if (norm <= 270) { ref = norm - 180; if (fn === 'sin' || fn === 'cos') sign = -1; }
  else { ref = 360 - norm; if (fn === 'sin' || fn === 'tan') sign = -1; }
  if (!(ref in EXACT[f])) return undefined;
  const v = EXACT[f][ref];
  if (v === null) return null;
  return sign < 0 && v !== '0' ? `−${v}` : v;
}
FAMILIES.push({
  id: 'trig-eksak', re: /\b(?:nilai\s+)?eksak\s+(sin|cos|tan)\s*\(?\s*(-?\d+(?:\.\d+)?)\s*(?:derajat|°|deg)?\s*\)?/i,
  run(m) {
    const fn = m[1].toLowerCase(), deg = n(m[2]);
    const exact = exactTrig(fn, deg);
    if (exact === null) throw new ZError(`${fn}(${show(deg)}°) tidak terdefinisi`);
    if (exact === undefined) throw new ZError(`${show(deg)}° bukan sudut istimewa (kelipatan 30° atau 45°)`, 'Untuk nilai desimal tulis: sin 50');
    const rad = deg * Math.PI / 180;
    const approx = +({ sin: Math.sin, cos: Math.cos, tan: Math.tan }[fn](rad)).toPrecision(12);
    return out({ formula: ['Tabel sudut istimewa: 0°, 30°, 45°, 60°, 90°'], subst: `${fn}(${show(deg)}°)`, steps: [`${fn}(${show(deg)}°) = ${exact}`], result: Math.abs(approx) < 1e-12 ? 0 : approx, label: `${fn}(${show(deg)}°)`, resultLines: [`${fn}(${show(deg)}°) = ${exact}`, `≈ ${show(Math.abs(approx) < 1e-12 ? 0 : approx)}`], verification: { kind: 'trigonometry', context: { fn, x: deg, radians: false } } });
  },
});

module.exports = FAMILIES;
