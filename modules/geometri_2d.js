'use strict';
/** Geometri 2D: luas & keliling (persegi, persegi panjang, segitiga, lingkaran, trapesium, belah ketupat, dll). */
const { makeSolver } = require('../utils/shape');
const { ZError } = require('../utils/guard');

const D = { r: { from: 'd', f: (d) => d / 2, text: 'r = d ÷ 2' } };
const shapes = {
  persegi: {
    names: ['persegi', 'bujur sangkar'], aliases: { s: ['sisi', 's'] },
    variants: [{ need: ['s'], goals: { luas: { f: 'L = s²', e: 's^2' }, keliling: { f: 'K = 4 × s', e: '4*s' } } }],
  },
  persegi_panjang: {
    names: ['persegi panjang'], aliases: { p: ['panjang', 'p'], l: ['lebar', 'l'] },
    variants: [{ need: ['p', 'l'], goals: { luas: { f: 'L = p × l', e: 'p*l' }, keliling: { f: 'K = 2 × (p + l)', e: '2*(p+l)' } } }],
  },
  segitiga_siku: {
    names: ['segitiga siku-siku', 'segitiga siku'], aliases: { a: ['alas', 'a'], t: ['tinggi', 't'] },
    variants: [{ need: ['a', 't'], goals: { luas: { f: 'L = ½ × a × t', e: 'a*t/2' }, keliling: { f: 'K = a + t + √(a² + t²)', e: 'a+t+sqrt(a^2+t^2)' } } }],
  },
  segitiga_sama_sisi: {
    names: ['segitiga sama sisi'], aliases: { s: ['sisi', 's'] },
    variants: [{ need: ['s'], goals: { luas: { f: 'L = (√3 / 4) × s²', e: 'sqrt(3)/4*s^2' }, keliling: { f: 'K = 3 × s', e: '3*s' } } }],
  },
  segitiga: {
    names: ['segitiga'], aliases: { a: ['alas', 'sisi a', 'a'], t: ['tinggi', 't'], b: ['sisi b', 'b'], c: ['sisi c', 'c'] },
    variants: [
      { need: ['a', 't'], goals: { luas: { f: 'L = ½ × a × t', e: 'a*t/2' } } },
      { need: ['a', 'b', 'c'], goals: {
        luas: { f: 'L = √(s(s−a)(s−b)(s−c)), s = ½(a+b+c)', e: 'sqrt(((a+b+c)/2)*(((a+b+c)/2)-a)*(((a+b+c)/2)-b)*(((a+b+c)/2)-c))' },
        keliling: { f: 'K = a + b + c', e: 'a+b+c' },
      } },
    ],
  },
  lingkaran: {
    names: ['lingkaran', 'bundar'], aliases: { r: ['jari-jari', 'jari', 'radius', 'r'], d: ['diameter', 'd'] }, derive: D,
    variants: [{ need: ['r'], goals: { luas: { f: 'L = π × r²', e: 'pi*r^2' }, keliling: { f: 'K = 2 × π × r', e: '2*pi*r' } } }],
  },
  trapesium: {
    names: ['trapesium'], aliases: { a: ['sisi sejajar a', 'sisi atas', 'a'], b: ['sisi sejajar b', 'sisi bawah', 'b'], t: ['tinggi', 't'], c: ['c'], d: ['d'] },
    variants: [
      { need: ['a', 'b', 't'], goals: { luas: { f: 'L = ½ × (a + b) × t', e: '(a+b)*t/2' } } },
      { need: ['a', 'b', 'c', 'd'], goals: { keliling: { f: 'K = a + b + c + d', e: 'a+b+c+d' } } },
    ],
  },
  belah_ketupat: {
    names: ['belah ketupat'], aliases: { d1: ['diagonal 1', 'd1'], d2: ['diagonal 2', 'd2'], s: ['sisi', 's'] },
    variants: [
      { need: ['d1', 'd2'], goals: { luas: { f: 'L = ½ × d₁ × d₂', e: 'd1*d2/2' }, keliling: { f: 'K = 4 × √((d₁/2)² + (d₂/2)²)', e: '4*sqrt((d1/2)^2+(d2/2)^2)' } } },
      { need: ['s'], goals: { keliling: { f: 'K = 4 × s', e: '4*s' } } },
    ],
  },
  jajar_genjang: {
    names: ['jajar genjang', 'jajaran genjang'], aliases: { a: ['alas', 'a'], t: ['tinggi', 't'], b: ['sisi miring', 'sisi b', 'b'] },
    variants: [
      { need: ['a', 't'], goals: { luas: { f: 'L = a × t', e: 'a*t' } } },
      { need: ['a', 'b'], goals: { keliling: { f: 'K = 2 × (a + b)', e: '2*(a+b)' } } },
    ],
  },
  layang_layang: {
    names: ['layang-layang', 'layang layang'], aliases: { d1: ['diagonal 1', 'd1'], d2: ['diagonal 2', 'd2'], a: ['sisi pendek', 'a'], b: ['sisi panjang', 'b'] },
    variants: [
      { need: ['d1', 'd2'], goals: { luas: { f: 'L = ½ × d₁ × d₂', e: 'd1*d2/2' } } },
      { need: ['a', 'b'], goals: { keliling: { f: 'K = 2 × (a + b)', e: '2*(a+b)' } } },
    ],
  },
  elips: {
    names: ['elips', 'ellipse'], aliases: { a: ['sumbu a', 'a'], b: ['sumbu b', 'b'] },
    variants: [{ need: ['a', 'b'], goals: {
      luas: { f: 'L = π × a × b', e: 'pi*a*b' },
      keliling: { f: 'K ≈ π × (3(a+b) − √((3a+b)(a+3b)))', e: 'pi*(3*(a+b)-sqrt((3*a+b)*(a+3*b)))' },
    } }],
  },
  segi_enam: {
    names: ['segi enam', 'segienam', 'heksagon'], aliases: { s: ['sisi', 's'] },
    variants: [{ need: ['s'], goals: { luas: { f: 'L = (3√3 / 2) × s²', e: '3*sqrt(3)/2*s^2' }, keliling: { f: 'K = 6 × s', e: '6*s' } } }],
  },
};

const solve = makeSolver({
  family: '2d',
  shapes,
  validate({ values, shape }) {
    if (shape === 'segitiga' && ['a', 'b', 'c'].every((key) => values[key] !== undefined)) {
      const [a, b, c] = [values.a, values.b, values.c].sort((x, y) => x - y);
      if (!(a + b > c)) throw new ZError('Sisi-sisi tidak membentuk segitiga: jumlah dua sisi harus lebih besar dari sisi ketiga');
    }
  },
  goalWords: { luas: /\b(luas|area)\b/, keliling: /\b(keliling|perimeter)\b/ },
  prefix: { l: 'luas', k: 'keliling' }, defaultGoal: 'luas', power: { luas: 2, keliling: 1 },
  example: 'luas lingkaran r=7',
});

module.exports = {
  name: 'geometri_2d',
  description: 'Luas & keliling: persegi, persegi panjang, segitiga, lingkaran, trapesium, belah ketupat, dll',
  keywords: ['luas', 'keliling', 'persegi', 'persegi panjang', 'segitiga', 'lingkaran', 'trapesium', 'belah ketupat', 'jajar genjang', 'layang-layang', 'elips', 'segi enam', 'area', 'perimeter'],
  patterns: [
    { re: /^\s*[lk]\s+(?:persegi|segitiga|lingkaran|trapesium|belah|jajar|layang|elips|segi)\b/i, w: 10 },
    { re: /\b(?:persegi|segitiga|lingkaran|trapesium|belah ketupat|jajar genjang|jajaran genjang|layang[- ]layang|elips|segi ?enam|bujur sangkar)\b/i, w: 4 },
    { re: /\bkeliling\b|\bluas\b/i, w: 2 },
  ],
  formulas: {
    persegi: 'L = s² · K = 4s', persegi_panjang: 'L = p·l · K = 2(p+l)', segitiga: 'L = ½·a·t', lingkaran: 'L = πr² · K = 2πr',
    trapesium: 'L = ½(a+b)t', belah_ketupat: 'L = ½·d₁·d₂ · K = 4s', jajar_genjang: 'L = a·t · K = 2(a+b)',
  },
  note: 'Luas & keliling bangun datar',
  solve,
};
