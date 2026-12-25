'use strict';
const {assert}=require('../util');
const R=require('../../core/router'),E=require('../../core/evaluator');
const {createPipeline}=require('../../core/pipeline');
module.exports=()=>{
  const c=E.createContext({registry:R.loadModules()});
  assert.equal(E.execute('2x+3=7',c).final.result,2);
  const p=createPipeline();
  const system=p.execute('selesaikan sistem x+y+z=6, x-y=2, z=1').final;
  assert.deepEqual(system.resultLines,['x = 3.5','y = 1.5','z = 1']);
  assert.equal(system.verification.status,'VERIFIED','comma-separated 3-variable systems are independently verified');
  assert.equal(system.verification.residual,0);

  const quintic=p.execute('x*(x-1)*(x+1)*(x-2)*(x-3)=0').final;
  assert.equal(quintic.verification.status,'VERIFIED');
  assert.deepEqual(quintic.resultLines,['x₁ = -1','x₂ = 0','x₃ = 1','x₄ = 2','x₅ = 3']);
  const quartic=p.execute('x^4-5x^2+4=0').final;
  assert.equal(quartic.verification.status,'VERIFIED');
  assert.deepEqual(quartic.resultLines,['x₁ = -2','x₂ = -1','x₃ = 1','x₄ = 2']);
  assert.equal(p.execute('x^2+1=0').final.result, 'x = ±i', 'pure imaginary quadratic roots should omit the coefficient 1');
  assert.equal(p.execute('x^2=0').final.result,0);
  assert.equal(p.execute('x^2=0').final.verification.status,'VERIFIED');
  assert.equal(p.execute('2x+3=7').final.result,2);
  assert.equal(p.execute('x+x=2').final.result,1);
  const largeCoefficient=p.execute('9007199254740993x=9007199254740993').final;
  assert.equal(largeCoefficient.result,1);
  assert.equal(largeCoefficient.verification.status,'PRECISION_LIMITED','unsafe source literals remain conservatively flagged by the independent Number-based verifier');

  const infinite=p.execute('x+y=2').final;
  assert.equal(infinite.result,'tak hingga solusi');
  assert.equal(infinite.verification.status,'NOT_APPLICABLE');
  const inconsistent=p.execute('x+y=2;2x+2y=5').final;
  assert.equal(inconsistent.result,'tidak ada solusi');
  assert.equal(inconsistent.verification.status,'NOT_APPLICABLE');
  assert.throws(()=>p.execute('x/x=1'),/tidak dapat membuktikan seluruh domain/i);
  assert.throws(()=>p.execute('0*(1/x)=0'),/tidak dapat membuktikan seluruh domain/i);
  assert.throws(()=>p.execute('x^0=1'),/tidak dapat membuktikan seluruh domain/i, 'x^0 must not be promoted to a polynomial identity on all real values');
};
