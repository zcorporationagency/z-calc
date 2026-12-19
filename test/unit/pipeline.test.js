'use strict';
const { assert } = require('../util');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Storage = require('../../storage');
const Router = require('../../core/router');
const Evaluator = require('../../core/evaluator');
const Pipeline = require('../../core/pipeline');
const Config = require('../../config');
module.exports = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zcalc-'));
  try {
    const file = path.join(dir, 'db.json');
    const storage = Storage.createStorage({ file });
    const pipeline = Pipeline.createPipeline({ context: Evaluator.createContext({ registry: Router.loadModules() }), storage });
    assert.equal(pipeline.execute('zcalcx = 9').final.result, 9);
    assert.equal(pipeline.execute('zcalcx * 3').final.result, 27);
    assert.equal(pipeline.execute('decadd(0.1,0.2)').final.result.toString(), '0.3');
    assert.equal(pipeline.execute('decdiv(1,3,20)').final.result.toString(), '0.33333333333333333333');
    assert.equal(pipeline.execute('exactx = decadd(0.1,0.2)').final.result.toString(), '0.3');
    assert.equal(pipeline.execute('exactx * 3').final.result.toString(), '0.9');
    assert.equal(pipeline.execute('det([[1,2],[3,4]])').final.result, -2);
    assert.deepEqual(pipeline.execute('rref([[1,2],[2,4]])').final.result, [[1, 2], [0, 0]]);
    assert.deepEqual(pipeline.execute('solve([[2,1],[1,-1]],[5,1])').final.result, [2, 1]);
    assert.deepEqual(pipeline.execute('eigenvalues([[2,1],[1,2]])').final.result, [1, 3]);
    assert.equal(storage.history.list().length, 10);
    const reopened = Storage.createStorage({ file });
    assert.equal(reopened.variables.get('exactx').toString(), '0.3');
    assert.equal(reopened.session.get('ans'), -2);
    const ephemeral = Pipeline.createPipeline({ context: Evaluator.createContext({ registry: Router.loadModules() }) });
    assert.equal(ephemeral.execute('localx = 7').final.result, 7);
    assert.equal(ephemeral.execute('localx + 1').final.result, 8);
    assert.throws(() => ephemeral.execute('pi = 3'), /dicadangkan/i);
    assert.throws(() => ephemeral.execute('sin = 3'), /dicadangkan/i);
    assert.equal(ephemeral.execute('171!').final.result, require('../../core/engines/numeric').factorial(171));
    assert.equal(ephemeral.execute('ans + 1').final.result, require('../../core/engines/numeric').factorial(171) + 1n);
    const longExpression = '1+'.repeat(250) + '1';
    assert.equal(longExpression.length > 500, true);
    assert.equal(ephemeral.execute(longExpression).final.result, 251);
    assert.equal(Config.load({ runtime: null }).valid, false);
    const originalFeatures = { ...Config.get().features };
    Config.set({ features: { matrices: false } });
    assert.throws(() => ephemeral.execute('det([[1,2],[3,4]])'), /dinonaktifkan/i);
    Config.set({ features: originalFeatures });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
