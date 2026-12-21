'use strict';
const A=require('../ast');const config=require('../../config');const {ZError}=require('../../utils/guard');
const clean=a=>{if(a.some(x=>!Number.isFinite(x)))throw new ZError('Koefisien polinomial mengalami overflow numerik');while(a.length>1&&a.at(-1)===0)a.pop();return a;};
function toCoefficients(ast,variable='x',limit=config.get().limits.symbolicDegree){switch(ast.type){case'NumberLiteral':return[ast.value];case'Variable':if(ast.name!==variable)throw new ZError(`Variabel ${ast.name} bukan ${variable}`);return[0,1];case'UnaryExpression':{const a=toCoefficients(ast.argument,variable,limit);return ast.operator==='-'?a.map(x=>-x):a;}case'BinaryExpression':{const l=toCoefficients(ast.left,variable,limit),r=toCoefficients(ast.right,variable,limit);switch(ast.operator){case'+':return clean(Array.from({length:Math.max(l.length,r.length)},(_,i)=>(l[i]||0)+(r[i]||0)));case'-':return clean(Array.from({length:Math.max(l.length,r.length)},(_,i)=>(l[i]||0)-(r[i]||0)));case'*':{if(l.length+r.length-2>limit)throw new ZError('Derajat polinomial melewati batas');const c=Array(l.length+r.length-1).fill(0);l.forEach((x,i)=>r.forEach((y,j)=>c[i+j]+=x*y));return clean(c);}case'/':if(r.length!==1||r[0]===0)throw new ZError('Pembagian polinomial hanya menerima penyebut konstanta nonnol');return clean(l.map(value=>value/r[0]));case'^':if(r.length!==1||!Number.isInteger(r[0])||r[0]<0||r[0]>limit)throw new ZError('Pangkat polinomial harus integer nonnegatif');let out=[1];for(let i=0;i<r[0];i++)out=multiply(out,l);return clean(out);default:throw new ZError('Operator tersebut tidak membentuk polinomial');}}default:throw new ZError('Ekspresi bukan polinomial');}}
function multiply(a,b,limit=config.get().limits.symbolicDegree){if(a.length+b.length-2>limit)throw new ZError('Derajat polinomial melewati batas');const c=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>c[i+j]+=x*y));return clean(c);}
function add(a,b){return clean(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+(b[i]||0)));}
function subtract(a,b){return clean(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)-(b[i]||0)));}
function evaluate(c,x){if(!Number.isFinite(x))throw new ZError('Nilai evaluasi polinomial harus finite');const result=c.reduceRight((s,v)=>s*x+v,0);if(!Number.isFinite(result))throw new ZError('Evaluasi polinomial mengalami overflow');return result;}
function derivative(c){return c.length<2?[0]:clean(c.slice(1).map((v,i)=>v*(i+1)));}
function divideByLinear(c,root,tol=1e-10){if(!Number.isFinite(root)||!(tol>0))throw new ZError('Akar dan toleransi harus valid');const n=c.length-1;if(n<1)throw new ZError('Polinom harus berderajat minimal satu');const q=Array(n).fill(0);q[n-1]=c[n];for(let i=n-2;i>=0;i--)q[i]=c[i+1]+root*q[i+1];const rem=c[0]+root*q[0];if(Math.abs(rem)>tol*Math.max(1,...c.map(Math.abs)))throw new ZError('Nilai bukan akar polinomial dalam toleransi');return{quotient:clean(q),remainder:rem};}
function factorQuadratic(c,tol=1e-10){
 if(c.length!==3)throw new ZError('Faktorisasi ini hanya menerima polinom derajat dua');
 if(c.some(x=>!Number.isFinite(x))||!(tol>0)||!Number.isFinite(tol))throw new ZError('Koefisien atau toleransi faktorisasi tidak valid');
 const [C,B,A1]=c,scale=Math.max(Math.abs(C),Math.abs(B),Math.abs(A1));
 if(scale===0||Math.abs(A1/scale)<=tol)throw new ZError('Koefisien pangkat dua nol atau terlalu kecil relatif terhadap skala polinom');
 const a=A1/scale,b=B/scale,cc=C/scale,d=b*b-4*a*cc;
 if(!Number.isFinite(d))throw new ZError('Diskriminan mengalami overflow');
 if(d<0)return{real:false,discriminant:d,roots:[],factorableOverIntegers:false};
 let roots;
 if(d===0) roots=[-b/(2*a),-b/(2*a)];
 else {
  const root=Math.sqrt(d),q=-0.5*(b+(b<0?-root:root));
  roots=q===0?[(-b+root)/(2*a),(-b-root)/(2*a)]:(b<0?[q/a,cc/q]:[cc/q,q/a]);
 }
 if(roots.some(x=>!Number.isFinite(x)))throw new ZError('Akar polinomial mengalami overflow');
 // Preserve the historical (+sqrt, -sqrt) result order without the unstable direct subtraction.
 const integerTolerance=64*Number.EPSILON;
 const rounded=roots.map(Math.round);
 const near=roots.every((x,i)=>Math.abs(x-rounded[i])<=integerTolerance*Math.max(1,Math.abs(x))&&Math.abs(x)<=Number.MAX_SAFE_INTEGER);
 const reconstructedB=near?-a*(rounded[0]+(rounded[1]??rounded[0])):NaN;
 const reconstructedC=near?a*rounded[0]*(rounded[1]??rounded[0]):NaN;
 const factorableOverIntegers=near&&Math.abs(reconstructedB-b)<=integerTolerance*Math.max(1,Math.abs(b))&&Math.abs(reconstructedC-cc)<=integerTolerance*Math.max(1,Math.abs(cc));
 if(factorableOverIntegers) roots=rounded;
 return{real:true,discriminant:d,roots,factorableOverIntegers};
}
module.exports={toCoefficients,add,subtract,multiply,evaluate,derivative,divideByLinear,factorQuadratic};
