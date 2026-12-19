'use strict';
/** Teori bilangan diskrit: FPB, KPK, kombinasi, permutasi, dan faktorial. */
const Big = require('./lib/bigint-combinatorics');
const { ZError } = require('../utils/guard');

module.exports = {
  name: 'matematika_diskrit',
  description: 'FPB, KPK, kombinasi, permutasi, faktorial, dan prinsip pencacahan dengan integer eksak',
  keywords: ['fpb', 'kpk', 'kombinasi', 'permutasi', 'faktorial', 'diskrit'],
  patterns: [{ re: /\b(?:fpb|kpk|kombinasi|permutasi)\b/i, w: 7 }],
  formulas: {
    fpb: 'FPB(a,b) = gcd(a,b)',
    kpk: 'KPK(a,b) = |a×b| / FPB(a,b)',
    kombinasi: 'C(n,k) = n! / (k!(n-k)!)',
    permutasi: 'P(n,k) = n! / (n-k)!',
  },
  functions: {
    gcd: ([a, b]) => Big.gcd(a, b),
    lcm: ([a, b]) => Big.lcm(a, b),
    comb: ([n, k]) => Big.combinations(n, k),
    perm: ([n, k]) => Big.permutations(n, k),
  },
  solve(input) {
    const values = Big.parsePair(input, /\bfpb\b/.test(String(input).toLowerCase()) ? 'FPB' : /\bkpk\b/.test(String(input).toLowerCase()) ? 'KPK' : 'Kombinasi/permutasi');
    const low = String(input).toLowerCase();
    if (/\bfpb\b/.test(low)) {
      
      const value = Big.gcd(values[0], values[1]);
      return { formula: ['FPB menggunakan algoritma Euclid'], subst: `FPB(${values[0]}, ${values[1]})`, steps: [`FPB = ${value}`], result: value, verificationSpec: { kind: 'integer-discrete', context: { operation: 'gcd', a: String(values[0]), b: String(values[1]) } } };
    }
    if (/\bkpk\b/.test(low)) {
      
      const value = Big.lcm(values[0], values[1]);
      return { formula: ['KPK(a,b)=|a×b|/FPB(a,b)'], subst: `KPK(${values[0]}, ${values[1]})`, steps: [`KPK = ${value}`], result: value, verificationSpec: { kind: 'integer-discrete', context: { operation: 'lcm', a: String(values[0]), b: String(values[1]) } } };
    }
    const type = /\bkombinasi\b/.test(low) ? 'kombinasi' : /\bpermutasi\b/.test(low) ? 'permutasi' : null;
    if (!type) throw new ZError('Jenis operasi matematika diskrit belum dikenali');
    
    const value = type === 'kombinasi' ? Big.combinations(values[0], values[1]) : Big.permutations(values[0], values[1]);
    const formula = type === 'kombinasi' ? 'C(n,k)=n!/(k!(n-k)!)' : 'P(n,k)=n!/(n-k)!';
    return { formula: [formula], subst: `n=${values[0]}, k=${values[1]}`, steps: [`${type} = ${value}`], result: value, verificationSpec: { kind: 'integer-combinatorics', context: { operation: type === 'kombinasi' ? 'combination' : 'permutation', n: String(values[0]), k: String(values[1]) } } };
  },
};
