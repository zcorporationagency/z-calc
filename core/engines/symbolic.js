'use strict';
const P=require('../expr-parser');const A=require('../ast');const {ZError}=require('../../utils/guard');const fmt=require('../../utils/format');
const num=(v)=>{if(!Number.isFinite(v))throw new ZError('Penyederhanaan simbolik menghasilkan nilai non-finite');return A.NumberLiteral(v);}, bin=(o,l,r)=>A.BinaryExpression(o,l,r), fn=(n,...args)=>A.FunctionCall(n,args);
function simplify(n){if(n.type==='BinaryExpression'){let l=simplify(n.left),r=simplify(n.right);if(l.type==='NumberLiteral'&&r.type==='NumberLiteral'){const a=l.value,b=r.value;switch(n.operator){case '+':return num(a+b);case '-':return num(a-b);case '*':return num(a*b);case '/':if(b!==0)return num(a/b);break;case '^':return num(Math.pow(a,b));}}if(n.operator==='+'){if(isZero(l))return r;if(isZero(r))return l;}if(n.operator==='-'){if(isZero(r))return l;}if(n.operator==='*'){if(isZero(l)||isZero(r))return num(0);if(isOne(l))return r;if(isOne(r))return l;}if(n.operator==='/'&&isOne(r))return l;if(n.operator==='/'&&l.type==='BinaryExpression'&&r.type==='BinaryExpression'&&l.operator==='*'&&r.operator==='*'&&l.left.type==='NumberLiteral'&&r.left.type==='NumberLiteral'&&Math.abs(l.left.value-r.left.value)<1e-12)return bin('/',l.right,r.right);if(n.operator==='^'){if(isOne(r))return l;if(isZero(r))return num(1);}return bin(n.operator,l,r);}if(n.type==='UnaryExpression'){const a=simplify(n.argument);if(a.type==='NumberLiteral')return num(n.operator==='-'?-a.value:a.value);return A.UnaryExpression(n.operator,a);}if(n.type==='FunctionCall')return fn(n.name,...n.args.map(simplify));return n;}
const isZero=n=>n.type==='NumberLiteral'&&n.value===0;const isOne=n=>n.type==='NumberLiteral'&&n.value===1;
function evaluateConstant(n, variable, variableValue = 0) {
 if(n.type==='NumberLiteral')return n.value;
 if(n.type==='Variable'){
  if(n.name===variable)return variableValue;
  if(n.name==='e')return Math.E;if(n.name==='pi')return Math.PI;if(n.name==='tau')return 2*Math.PI;
  return null;
 }
 if(n.type==='UnaryExpression'){const a=evaluateConstant(n.argument,variable,variableValue);return a===null?null:n.operator==='-'?-a:a;}
 if(n.type==='BinaryExpression'){
  const a=evaluateConstant(n.left,variable,variableValue),b=evaluateConstant(n.right,variable,variableValue);if(a===null||b===null)return null;
  switch(n.operator){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return b===0?null:a/b;case '^':return Math.pow(a,b);default:return null;}
 }
 if(n.type==='FunctionCall'&&n.args.length===1){const a=evaluateConstant(n.args[0],variable,variableValue);if(a===null)return null;const f={sin:Math.sin,cos:Math.cos,tan:Math.tan,ln:Math.log,log:Math.log10,log10:Math.log10,log2:Math.log2,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs}[n.name];return f?f(a):null;}
 return null;
}
function linearCoefficients(n, variable) {
 try {
  const slopeNode=simplify(derivative(n,variable));
  if(slopeNode.type!=='NumberLiteral'||!Number.isFinite(slopeNode.value)||slopeNode.value===0)return null;
  const intercept=evaluateConstant(n,variable,0);
  return Number.isFinite(intercept)?{slope:slopeNode.value,intercept}:null;
 } catch { return null; }
}
function derivative(n,v='x'){
 switch(n.type){case'NumberLiteral':return num(0);case'Variable':return num(n.name===v?1:0);case'UnaryExpression':return A.UnaryExpression(n.operator,derivative(n.argument,v));case'BinaryExpression':{const l=n.left,r=n.right,dl=derivative(l,v),dr=derivative(r,v);switch(n.operator){case'+':return bin('+',dl,dr);case'-':return bin('-',dl,dr);case'*':return bin('+',bin('*',dl,r),bin('*',l,dr));case'/':return bin('/',bin('-',bin('*',dl,r),bin('*',l,dr)),bin('^',r,num(2)));case'^':if(r.type==='NumberLiteral')return bin('*',bin('*',r,bin('^',l,num(r.value-1))),dl);return bin('*',bin('^',l,r),bin('+',bin('*',dr,fn('ln',l)),bin('*',r,bin('/',dl,l))));default:throw new ZError('Operator tidak dapat diturunkan');}}case'FunctionCall':{const a=n.args[0],da=derivative(a,v),f=n.name;const inner=(fnName,scale)=>bin('*',scale,da);if(f==='sin')return inner('cos',fn('cos',a));if(f==='cos')return inner('sin',A.UnaryExpression('-',fn('sin',a)));if(f==='tan')return bin('/',da,bin('^',fn('cos',a),num(2)));if(f==='ln')return bin('/',da,a);if(f==='log'||f==='log10')return bin('/',da,bin('*',a,fn('ln',num(10))));if(f==='log2')return bin('/',da,bin('*',a,fn('ln',num(2))));if(f==='asin')return bin('/',da,fn('sqrt',bin('-',num(1),bin('^',a,num(2)))));if(f==='acos')return A.UnaryExpression('-',bin('/',da,fn('sqrt',bin('-',num(1),bin('^',a,num(2))))));if(f==='atan')return bin('/',da,bin('+',num(1),bin('^',a,num(2))));if(f==='exp')return bin('*',fn('exp',a),da);if(f==='sqrt')return bin('/',da,bin('*',num(2),fn('sqrt',a)));if(f==='abs')throw new ZError('Turunan abs tidak mulus di nol');throw new ZError(`Aturan turunan ${f} belum tersedia`);}default:throw new ZError('Tipe AST tidak dapat diturunkan');}
}
function integrate(n,v='x'){
 if(n.type==='NumberLiteral')return bin('*',n,A.Variable(v));
 if(n.type==='Variable'){if(n.name===v)return bin('/',bin('^',n,num(2)),num(2));return bin('*',n,A.Variable(v));}
 if(n.type==='UnaryExpression')return A.UnaryExpression(n.operator,integrate(n.argument,v));
 if(n.type==='BinaryExpression'){
  const l=n.left,r=n.right;
  if(['+','-'].includes(n.operator))return bin(n.operator,integrate(l,v),integrate(r,v));
  if(n.operator==='*'){
   if(l.type==='NumberLiteral')return bin('*',l,integrate(r,v));
   if(r.type==='NumberLiteral')return bin('*',r,integrate(l,v));
  }
  if(n.operator==='/'){
   const linear=linearCoefficients(r,v), numerator=evaluateConstant(l,v,0);
   if(linear&&Number.isFinite(numerator))return bin('*',num(numerator/linear.slope),fn('ln',fn('abs',r)));
  }
  if(n.operator==='^'&&r.type==='NumberLiteral'){
   // Trigonometric squares: use the double-angle identities rather than
   // rejecting a common classroom integral such as sin(x)^2.
   if(r.value===2 && l.type==='FunctionCall' && ['sin','cos'].includes(l.name) && l.args.length===1){
    const u=l.args[0], linear=linearCoefficients(u,v);
    if(linear){
     const divisor=linear.slope;
     const first=bin('/',u,num(2*divisor));
     const doubleAngle=fn('sin',bin('*',num(2),u));
     const second=bin('/',doubleAngle,num(4*divisor));
     return l.name==='sin' ? bin('-',first,second) : bin('+',first,second);
    }
   }
   const linear=linearCoefficients(l,v);
   if(linear){
    if(r.value===-1)return bin('*',num(1/linear.slope),fn('ln',fn('abs',l)));
    const next=r.value+1;
    return bin('/',bin('^',l,num(next)),num(linear.slope*next));
   }
  }
 }
 if(n.type==='FunctionCall'&&n.args[0]){
  const linear=linearCoefficients(n.args[0],v);
  if(linear){const u=n.args[0],a=num(linear.slope);
   if(n.name==='exp')return bin('/',n,a);
   if(n.name==='sin')return bin('/',A.UnaryExpression('-',fn('cos',u)),a);
   if(n.name==='cos')return bin('/',fn('sin',u),a);
   if(n.name==='tan')return bin('/',A.UnaryExpression('-',fn('ln',fn('abs',fn('cos',u)))),a);
   if(n.name==='ln')return bin('/',bin('-',bin('*',u,fn('ln',u)),u),a);
   if(n.name==='sqrt')return bin('/',bin('^',u,num(1.5)),num(1.5*linear.slope));
  }
 }
 throw new ZError('Integral simbolik untuk bentuk ini belum didukung; gunakan integral numerik');
}
function substitute(n,values){if(n.type==='Variable'&&Object.prototype.hasOwnProperty.call(values,n.name))return num(values[n.name]);if(n.type==='BinaryExpression')return bin(n.operator,substitute(n.left,values),substitute(n.right,values));if(n.type==='UnaryExpression')return A.UnaryExpression(n.operator,substitute(n.argument,values));if(n.type==='FunctionCall')return fn(n.name,...n.args.map(x=>substitute(x,values)));return n;}
function print(n){switch(n.type){case'NumberLiteral':return n.raw||String(n.value);case'Variable':return n.name;case'UnaryExpression':return n.operator+`(${print(n.argument)})`;case'BinaryExpression':return `(${print(n.left)} ${n.operator} ${print(n.right)})`;case'FunctionCall':return `${n.name}(${n.args.map(print).join(', ')})`;default:return '[expression]';}}
function expand(n){
 if(n.type==='UnaryExpression')return A.UnaryExpression(n.operator,expand(n.argument));
 if(n.type==='FunctionCall')return fn(n.name,...n.args.map(expand));
 if(n.type!=='BinaryExpression')return n;
 const l=expand(n.left),r=expand(n.right);
 if(n.operator==='*'&&r.type==='BinaryExpression'&&['+','-'].includes(r.operator))return expand(bin(r.operator,bin('*',l,r.left),bin('*',l,r.right)));
 if(n.operator==='*'&&l.type==='BinaryExpression'&&['+','-'].includes(l.operator))return expand(bin(l.operator,bin('*',l.left,r),bin('*',l.right,r)));
 return simplify(bin(n.operator,l,r));
}
function formatPolynomial(n, variable) {
 const Poly=require('./polynomial');
 const variables=new Set(); let unsupported=false;
 try {
  A.walk(n,node=>{
   if(node.type==='Variable')variables.add(node.name);
   else if(node.type==='FunctionCall'||node.type==='MatrixExpression'||node.type==='Equation'||node.type==='Comparison'||node.type==='Assignment')unsupported=true;
  });
  if(unsupported||variables.size>1)return null;
  const v=variable||(variables.size?[...variables][0]:'x');
  const coefficients=Poly.toCoefficients(n,v);
  const number=value=>{
   const nearest=Math.round(value);
   if(Math.abs(value-nearest)<=1e-12*Math.max(1,Math.abs(value)))return String(nearest);
   const rational=fmt.frac(value,1000);
   return rational?rational.replace('/', ' / '):String(Number(value.toPrecision(12)));
  };
  const terms=[];
  for(let power=coefficients.length-1;power>=0;power--){
   const coefficient=coefficients[power];
   if(coefficient===0)continue;
   const sign=coefficient<0?'-':'+';
   const magnitude=Math.abs(coefficient);
   let body;
   if(power===0)body=number(magnitude);
   else {
    const rational=fmt.frac(magnitude,1000);
    if(rational&&rational.includes('/')){
     const [numerator,denominator]=rational.split('/').map(Number);
     const variableTerm=`${numerator===1?'':numerator}${v}${power===1?'':`^${power}`}`;
     body=`${variableTerm} / ${denominator}`;
    } else {
     const coefficient=magnitude===1?'':number(magnitude);
     body=coefficient+v+(power===1?'':`^${power}`);
    }
   }
   terms.push({sign,body});
  }
  if(!terms.length)return '0';
  return terms.map((term,index)=>`${index===0?(term.sign==='-'?'-':''):term.sign==='-'?' - ':' + '}${term.body}`).join('');
 } catch { return null; }
}
function formatExpanded(n, variable) { return formatPolynomial(n,variable)||print(n); }
function factorPolynomial(n,v='x'){
 const Poly=require('./polynomial');
 try {
  const coefficients=Poly.toCoefficients(n,v), info=Poly.factorQuadratic(coefficients);
  if(!info.real)return{factored:print(n),supported:false,reason:'Tidak memiliki akar real'};
  if(!info.factorableOverIntegers){
   const [c,b,a]=coefficients;
   // Exact, useful surd factorization for x² + c (e.g. x² - 2).
   if(a===1&&b===0&&Number.isSafeInteger(c)&&c<0){
    const radicand=-c, root=Math.sqrt(radicand);
    if(!Number.isInteger(root)){
     const shown=String(radicand);
     return{factored:`(${v} - sqrt(${shown}))(${v} + sqrt(${shown}))`,supported:true,roots:[`sqrt(${shown})`,`-sqrt(${shown})`]};
    }
   }
   return{factored:print(n),supported:false,roots:info.roots,reason:'Akar real bukan bilangan bulat atau surd sederhana'};
  }
  const [r1,r2]=info.roots;const a=coefficients[2];
  const lin=(r)=>r===0?`${v}`:r>0?`(${v} - ${r})`:`(${v} + ${-r})`;
  const fs=[r1,r2].sort((p,q)=>Math.abs(p)-Math.abs(q)||q-p).map(lin);
  const grouped=r1===r2?`${lin(r1)}²`:fs.join('');
  return{factored:`${a===1?'':a===-1?'-':a}${grouped}`,supported:true,roots:info.roots};
 } catch(e) { return{factored:print(n),supported:false,reason:e.message}; }
}

function parse(s){return P.parse(s);}
module.exports={parse,simplify,derivative,integrate,substitute,expand,formatPolynomial,formatExpanded,factorPolynomial,print};
