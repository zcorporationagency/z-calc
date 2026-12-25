'use strict';
const { assert } = require('../util');
const R = require('../../core/router');
const E = require('../../core/evaluator');
module.exports = () => {
  const c = E.createContext({ registry: R.loadModules() });
  assert.equal(E.execute('fpb 24 18', c).final.result, 6);
  const bigGcd = E.execute('fpb 9007199254740993 3', c).final.result;
  assert.equal(bigGcd, 3);
  const bigLcm = E.execute('kpk 9007199254740993 3', c).final.result;
  assert.equal(bigLcm, 9007199254740993n);
  const bigRemainder = E.execute('sisa pembagian 9007199254740993 oleh 9007199254740994', c).final.result;
  assert.equal(bigRemainder, 9007199254740993n);
  const bigCombination = E.execute('kombinasi 60 30', c).final.result;
  assert.equal(bigCombination, 118264581564861424n);
  const bigPermutation = E.execute('permutasi 30 15', c).final.result;
  assert.equal(bigPermutation, 202843204931727360000n);
  assert.equal(E.execute('kombinasi 1.000 2', c).final.result, 499500);
  assert.throws(() => E.execute('fpb 1,5 2', c), /integer|tepat dua/i);
  assert.equal(E.execute('fpb 1 5 2', c).final.result, 1n, 'FPB supports more than two integers');

  assert.equal(E.execute('gabungan himpunan {1,2,2,3} dan {3,4}', c).final.result, '{1, 2, 3, 4}');
  assert.equal(E.execute('irisan himpunan {1,2,3} dan {2,3,4}', c).final.result, '{2, 3}');
  assert.equal(E.execute('selisih himpunan {1,2,3} dan {2,3,4}', c).final.result, '{1}');
  assert.equal(E.execute('beda setangkup himpunan {1,2,3} dan {2,3,4}', c).final.result, '{1, 4}');
  assert.equal(E.execute('symmetric difference {1,2,3} and {2,3,4}', c).final.result, '{1, 4}');
  assert.equal(E.execute('union {1,2} and {2,3}', c).final.result, '{1, 2, 3}');
  assert.equal(E.execute('apakah {1,2} subset {1,2,3}', c).final.result, 'BENAR');
  assert.equal(E.execute('apakah {1,4} subset {1,2,3}', c).final.result, 'SALAH');
  assert.throws(() => E.execute('gabungan himpunan {1,2} dan {2.5,3} trailing {4}', c), /tepat dua himpunan/i);

  const truth = E.execute('tabel kebenaran p AND q', c).final;
  assert.equal(truth.result.length, 4);
  assert.deepEqual(truth.result.map(row => row.result), [false, false, false, true]);
  const implication = E.execute('tabel kebenaran p -> q', c).final;
  assert.deepEqual(implication.result.map(row => row.result), [true, true, false, true]);
  assert.throws(() => E.execute('tabel kebenaran p and @', c), /token logika/i);

  assert.equal(E.execute('derajat simpul A pada graf A-B, A-C, B-C', c).final.result, 2);
  assert.equal(E.execute('graf terhubung A-B, B-C, C-D', c).final.result, 'TERHUBUNG');
  assert.equal(E.execute('lintasan dari A ke D pada graf A-B, B-C, C-D', c).final.result, 'A → B → C → D');
  assert.equal(E.execute('graf terhubung A-B, C-D', c).final.result, 'TIDAK TERHUBUNG');

  const directedPath = E.execute('dijkstra dari A ke D pada graf berarah berbobot A->B:2, A->C:10, B->C:1, C->D:2, B->D:8', c).final;
  assert.deepEqual(directedPath.result.path, ['A', 'B', 'C', 'D']);
  assert.equal(directedPath.result.distance, 5);
  const weightedPath = E.execute('lintasan terpendek dari A ke D pada graf berbobot A-B:4, B-D:3, A-C:2, C-D:2', c).final;
  assert.deepEqual(weightedPath.result.path, ['A', 'C', 'D']);
  assert.equal(weightedPath.result.distance, 4);
  assert.throws(() => E.execute('dijkstra dari A ke B pada graf berbobot A-B:-1', c), /tidak negatif/i);
  assert.deepEqual(E.execute('urutan topologis pada graf berarah A->B, A->C, B->D, C->D', c).final.result, ['A', 'B', 'C', 'D']);
  assert.equal(E.execute('urutan topologis pada graf berarah A->B, B->A', c).final.result, null);
  const mst = E.execute('minimum spanning tree pada graf berbobot A-B:4, B-C:2, A-C:9', c).final;
  assert.equal(mst.result.totalWeight, 6);
  assert.equal(mst.result.edges.length, 2);
  assert.throws(() => E.execute(`graf terhubung ${Array.from({ length: 1001 }, (_, i) => `n${i}-n${i+1}`).join(', ')}`, c), /1.000 simpul dan 1.000 sisi/i);

  const arithmetic = E.execute('diskrit barisan aritmetika a=2 d=3 n=5', c).final;
  assert.deepEqual(arithmetic.result, [2, 5, 8, 11, 14]);
  assert.match(arithmetic.resultLines[1], /Jumlah: 40/);
  const geometric = E.execute('diskrit barisan geometri a=2 r=3 n=5', c).final;
  assert.deepEqual(geometric.result, [2, 6, 18, 54, 162]);
  assert.match(geometric.resultLines[1], /Jumlah: 242/);
  const largeSequence = E.execute('diskrit barisan aritmetika a=9007199254740993 d=1 n=3', c).final;
  assert.deepEqual(largeSequence.result, [9007199254740993n, 9007199254740994n, 9007199254740995n]);
  assert.equal(largeSequence.resultLines[1], 'Jumlah: 27021597764222982');
  assert.throws(() => E.execute('diskrit barisan aritmetika a=1 d=2 n=1001', c), /antara 1 dan 1000/i);
};
