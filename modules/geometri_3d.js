'use strict';
/** Geometri 3D: volume & luas permukaan (kubus, balok, tabung, kerucut, bola, prisma, limas). */
const { makeSolver } = require('../utils/shape');

const A = (...x) => x; // alias pendek
const shapes = {
  kubus: {
    names: ['kubus'], aliases: { s: A('sisi', 'rusuk', 's') },
    variants: [{ need: ['s'], goals: { volume: { f: 'V = s³', e: 's^3' }, luas: { f: 'L = 6 × s²', e: '6*s^2' } } }],
  },
  balok: {
    names: ['balok'], aliases: { p: A('panjang', 'p'), l: A('lebar', 'l'), t: A('tinggi', 't') },
    variants: [{ need: ['p', 'l', 't'], goals: { volume: { f: 'V = p × l × t', e: 'p*l*t' }, luas: { f: 'L = 2 × (pl + pt + lt)', e: '2*(p*l+p*t+l*t)' } } }],
  },
  tabung: {
    names: ['tabung', 'silinder'], aliases: { r: A('jari-jari', 'jari', 'radius', 'r'), d: A('diameter', 'd'), t: A('tinggi', 't') },
    derive: { r: { from: 'd', f: (d) => d / 2, text: 'r = d ÷ 2' } },
    variants: [{ need: ['r', 't'], goals: { volume: { f: 'V = π × r² × t', e: 'pi*r^2*t' }, luas: { f: 'L = 2 × π × r × (r + t)', e: '2*pi*r*(r+t)' } } }],
  },
  kerucut: {
    names: ['kerucut'], aliases: { r: A('jari-jari', 'jari', 'radius', 'r'), d: A('diameter', 'd'), t: A('tinggi', 't'), s: A('garis pelukis', 'pelukis', 's') },
    derive: { r: { from: 'd', f: (d) => d / 2, text: 'r = d ÷ 2' } },
    variants: [
      { need: ['r', 't'], goals: { volume: { f: 'V = ⅓ × π × r² × t', e: 'pi*r^2*t/3' }, luas: { f: 'L = π × r × (r + √(r² + t²))', e: 'pi*r*(r+sqrt(r^2+t^2))' } } },
      { need: ['r', 's'], goals: { luas: { f: 'L = π × r × (r + s)', e: 'pi*r*(r+s)' } } },
    ],
  },
  bola: {
    names: ['bola', 'sphere'], aliases: { r: A('jari-jari', 'jari', 'radius', 'r'), d: A('diameter', 'd') },
    derive: { r: { from: 'd', f: (d) => d / 2, text: 'r = d ÷ 2' } },
    variants: [{ need: ['r'], allowZero: true, goals: { volume: { f: 'V = 4/3 × π × r³', e: '4*pi*r^3/3' }, luas: { f: 'L = 4 × π × r²', e: '4*pi*r^2' } } }],
  },
  prisma: {
    names: ['prisma segitiga', 'prisma'], aliases: { a: A('alas segitiga', 'alas', 'a'), ta: A('tinggi segitiga', 'ta'), t: A('tinggi prisma', 'tinggi', 't') },
    variants: [{ need: ['a', 'ta', 't'], goals: {
      volume: { f: 'V = ½ × a × ta × t', e: 'a*ta*t/2' },
      luas: { f: 'L = 2 × ½ × a × ta + keliling alas × t', e: '2*(a*ta/2)+(a+2*sqrt((a/2)^2+ta^2))*t' },
    } }],
  },
  limas: {
    names: ['limas segiempat', 'limas persegi', 'limas'], aliases: { s: A('sisi alas', 'sisi', 's'), t: A('tinggi', 't') },
    variants: [{ need: ['s', 't'], goals: {
      volume: { f: 'V = ⅓ × s² × t', e: 's^2*t/3' },
      luas: { f: 'L = s² + 2 × s × √((s/2)² + t²)', e: 's^2+2*s*sqrt((s/2)^2+t^2)' },
    } }],
  },
};

const solve = makeSolver({
  family: '3d',
  shapes,
  goalWords: { volume: /\b(volume|volum|isi|kapasitas)\b/, luas: /\b(luas|area|permukaan)\b/ },
  prefix: { v: 'volume', l: 'luas' }, defaultGoal: 'volume', power: { volume: 3, luas: 2 },
  example: 'volume balok p=10 l=5 t=3',
});

module.exports = {
  name: 'geometri_3d',
  description: 'Volume & luas permukaan: kubus, balok, tabung, kerucut, bola, prisma, limas',
  keywords: ['volume', 'volum', 'luas permukaan', 'kubus', 'balok', 'tabung', 'silinder', 'kerucut', 'bola', 'prisma', 'limas', 'isi', 'kapasitas'],
  patterns: [
    { re: /^\s*[vl]\s+(?:kubus|balok|tabung|silinder|kerucut|bola|prisma|limas)\b/i, w: 10 },
    { re: /\b(?:kubus|balok|tabung|silinder|kerucut|bola|prisma|limas)\b/i, w: 4 },
    { re: /\bvolume\b|\bvolum\b|luas permukaan/i, w: 5 },
  ],
  formulas: {
    kubus: 'V = s³ · L = 6s²', balok: 'V = p·l·t · L = 2(pl+pt+lt)', tabung: 'V = πr²t · L = 2πr(r+t)',
    kerucut: 'V = ⅓πr²t · L = πr(r+s)', bola: 'V = 4/3 πr³ · L = 4πr²', prisma: 'V = luas alas × t', limas: 'V = ⅓ × luas alas × t',
  },
  note: 'Volume & luas permukaan bangun ruang',
  solve,
};
