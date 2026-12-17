'use strict';
const assert=require('node:assert/strict');
module.exports={assert,near:(actual,expected,tol=1e-9)=>assert.ok(Math.abs(actual-expected)<=tol*Math.max(1,Math.abs(expected)),`expected ${actual} ≈ ${expected}`)};
