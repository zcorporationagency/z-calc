'use strict';const {assert}=require('../util');const R=require('../../core/router'),E=require('../../core/evaluator');module.exports=()=>{const c=E.createContext({registry:R.loadModules()});assert.equal(E.execute('2x+3=7',c).final.result,2);
  const {createPipeline}=require('../../core/pipeline'); const p=createPipeline();
  const system=p.execute('selesaikan sistem x+y+z=6, x-y=2, z=1').final;
  assert.deepEqual(system.resultLines,['x = 3.5','y = 1.5','z = 1']);
  assert.equal(system.verification.status, 'VERIFIED', 'comma-separated 3-variable systems are independently verified');
  assert.equal(system.verification.residual, 0);
};
