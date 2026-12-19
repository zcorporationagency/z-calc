'use strict';
const intent=require('./intent');const {ZError}=require('../utils/guard');
function decompose(input){const parts=String(input).split(/\s+(?:lalu|kemudian|selanjutnya|then)\s+/i).map(s=>s.trim()).filter(Boolean);return parts.map((text,index)=>({index,text,intent:intent.detect(text)}));}
function solve(input,executor){if(typeof executor!=='function')throw new TypeError('problem solver membutuhkan executor');const tasks=decompose(input);const results=[];let previous;for(const task of tasks){try{const r=executor(task.text,{ans:previous,index:task.index});results.push({task,result:r});if(r&&r.final&&(typeof r.final.result==='number'||typeof r.final.result==='bigint'))previous=r.final.result;else if(r&&(typeof r.result==='number'||typeof r.result==='bigint'))previous=r.result;}catch(e){throw new ZError(`Submasalah ${task.index+1} gagal: ${e.message}`);}}return{tasks:results,final:results.at(-1)?.result};}
module.exports={decompose,solve};
