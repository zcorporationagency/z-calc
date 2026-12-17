'use strict';
function replacer(k,v){if(typeof v==='bigint')return{$type:'BigInt',value:v.toString()};if(v&&v.constructor&&v.constructor.name==='Decimal'&&typeof v.toString==='function')return{$type:'Decimal',value:v.toString()};return v;}
function reviver(k,v){if(v&&v.$type==='BigInt')return BigInt(v.value);if(v&&v.$type==='Decimal'){const N=require('../core/engines/numeric');return N.Decimal.from(v.value);}return v;}
function stringify(value,space=2){return JSON.stringify(value,replacer,space);}
function parse(text){return JSON.parse(text,reviver);}
module.exports={stringify,parse};
