'use strict';
const { assert } = require('../util');
const { createPipeline } = require('../../core/pipeline');

module.exports = () => {
  const p = createPipeline();

  const det = p.execute('det [[1,2],[3,4]]').final;
  assert.equal(det.result, -2);

  // Absolute determinant cutoffs incorrectly rejected uniformly small but
  // well-conditioned matrices. The matrix engine now uses relative pivots.
  const smallInverse = p.execute('invers [[0.0000001,0],[0,0.0000001]]').final;
  assert.deepEqual(smallInverse.resultLines, [
    '┌ 10000000         0 ┐',
    '└        0  10000000 ┘',
  ]);
  assert.ok(smallInverse.steps.some((step) => step.includes('1×10⁻¹⁴')),
    'small determinant must be displayed rather than rounded to zero');

  assert.throws(() => p.execute('det [["2",0],[0,1]]'), /elemen matriks tidak valid/i);
  assert.throws(() => p.execute('[[1,2],[3,4]] + [[1,"x"],[0,1]]'), /elemen matriks tidak valid/i);
  assert.throws(() => p.execute('[[1e308,0],[0,1]] * [[1e308,0],[0,1]]'), /overflow numerik/i);

  // The solve parser must support 1×1 systems and numeric scientific notation.
  const oneByOne = p.execute('solve [[2]] b=[4]').final;
  assert.deepEqual(oneByOne.resultLines, ['λ1 = 2']);
  const scientific = p.execute('solve [[2,0],[0,4]] b=[4e0,8e0]').final;
  assert.deepEqual(scientific.resultLines, ['λ1 = 2', 'λ2 = 2']);

  const eigenvalues = p.execute('matriks eigenvalues [[2,1],[1,2]]').final;
  assert.deepEqual(eigenvalues.resultLines, ['λ1 = 3', 'λ2 = 1']);
  const eigenvectors = p.execute('matriks eigenvectors [[2,1],[1,2]]').final;
  assert.equal(eigenvectors.resultLines.length, 2);
  const lu = p.execute('matriks lu decomposition [[0,1],[1,1]]').final;
  assert.ok(lu.resultLines.some((line) => line.startsWith('P = ')));
  assert.ok(lu.steps.some((step) => step.includes('P·A = L·U')));
};
