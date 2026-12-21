'use strict';
const {assert, near}=require('../util');
const R=require('../../core/router'),E=require('../../core/evaluator');
const mod=require('../../modules/aritmatika');
module.exports=()=>{
  const c=E.createContext({registry:R.loadModules()});
  assert.equal(E.execute('8 * 7',c).final.result,56);
  near(mod.functions.round([2.675,2]),2.68);
  assert.equal(mod.functions.round([-1.5]),-1);
  assert.equal(mod.functions.round([1234,-2]),1200);
  assert.equal(mod.functions.max([1,9,-2]),9);
  assert.equal(mod.functions.min([1,9,-2]),-2);
  assert.throws(()=>mod.functions.max([]),/sedikitnya satu/i);
  assert.throws(()=>mod.functions.min([1,Infinity]),/finite/i);
};
