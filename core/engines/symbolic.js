'use strict';
const P=require('../expr-parser');const A=require('../ast');const {ZError}=require('../../utils/guard');const fmt=require('../../utils/format');
const num=(v)=>{if(!Number.isFinite(v))throw new ZError('Penyederhanaan simbolik menghasilkan nilai non-finite');return A.NumberLiteral(v);}, bin=(o,l,r)=>A.BinaryExpression(o,l,r), fn=(n,...args)=>A.FunctionCall(n,args);
function isTotalOnReals(n) {
 switch(n.type) {
  case 'NumberLiteral': case 'Variable': return true;
  case 'UnaryExpression': return isTotalOnReals(n.argument);
  case 'BinaryExpression': {
   if (!isTotalOnReals(n.left) || !isTotalOnReals(n.right)) return false;
   if (n.operator === '+' || n.operator === '-' || n.operator === '*') return true;
   if (n.operator === '/') return n.right.type === 'NumberLiteral' && n.right.value !== 0;
   if (n.operator === '^') {
    if (n.right.type !== 'NumberLiteral' || !Number.isInteger(n.right.value)) return false;
    if (n.right.value > 0) return true;
    return n.left.type === 'NumberLiteral' && n.left.value !== 0;
   }
   return false;
  }
  case 'FunctionCall': {
   if (!n.args.every(isTotalOnReals)) return false;
   const name = String(n.name).toLowerCase();
   if (['abs','sin','cos','exp','floor','ceil','round','trunc','sinh','cosh','tanh','min','max'].includes(name)) return true;
   if (['sqrt','ln','log','log10','log2'].includes(name) && n.args.length === 1 && n.args[0].type === 'NumberLiteral') {
    const value = n.args[0].value;
    return name === 'sqrt' ? value >= 0 : value > 0;
   }
   return false;
  }
  default: return false;
 }
}
function simplify(n) {
 if(n.type==='BinaryExpression'){
  let l=simplify(n.left),r=simplify(n.right);
  if(l.type==='NumberLiteral'&&r.type==='NumberLiteral'){
   const a=l.value,b=r.value; let value;
   switch(n.operator){
    case '+':value=a+b;break;case '-':value=a-b;break;case '*':value=a*b;break;
    case '/':if(b!==0)value=a/b;break;case '^':value=Math.pow(a,b);break;
   }
   if(Number.isFinite(value))return num(value);
   if(!Number.isNaN(value))throw new ZError('Penyederhanaan simbolik menghasilkan nilai non-finite');
  }
  if(n.operator==='+'){if(isZero(l))return r;if(isZero(r))return l;}
  if(n.operator==='-'){if(isZero(r))return l;}
  if(n.operator==='*'){
   if(isZero(l)&&isTotalOnReals(r))return num(0);
   if(isZero(r)&&isTotalOnReals(l))return num(0);
   if(isOne(l))return r;if(isOne(r))return l;
  }
  if(n.operator==='/'&&isOne(r))return l;
  if(n.operator==='/'&&l.type==='BinaryExpression'&&r.type==='BinaryExpression'&&l.operator==='*'&&r.operator==='*'&&l.left.type==='NumberLiteral'&&r.left.type==='NumberLiteral'&&l.left.value===r.left.value&&l.left.value!==0)return bin('/',l.right,r.right);
  if(n.operator==='^'){
   if(isOne(r))return l;
   if(isZero(r)&&l.type==='NumberLiteral'&&l.value!==0)return num(1);
   if(isZero(r)&&l.type==='BinaryExpression'&&l.operator==='^'&&l.right.type==='NumberLiteral'&&l.right.value>0)return num(1);
  }
  return bin(n.operator,l,r);
 }
 if(n.type==='UnaryExpression'){const a=simplify(n.argument);if(a.type==='NumberLiteral')return num(n.operator==='-'?-a.value:a.value);return A.UnaryExpression(n.operator,a);}
 if(n.type==='FunctionCall')return fn(n.name,...n.args.map(simplify));
 return n;
}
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
function sameAst(left,right){
 try{return JSON.stringify(simplify(left))===JSON.stringify(simplify(right));}catch{return false;}
}
function polynomialAst(coefficients,v){
 let result=num(0);
 for(let power=0;power<coefficients.length;power++){
  const coefficient=coefficients[power];
  if(coefficient===0)continue;
  const term=power===0?num(coefficient):power===1?bin('*',num(coefficient),A.Variable(v)):bin('*',num(coefficient),bin('^',A.Variable(v),num(power)));
  result=addTerm(result,term);
 }
 return simplify(result);
}
function addTerm(left,right){return left.type==='NumberLiteral'&&left.value===0?right:bin('+',left,right);}
function differentiateCoefficients(coefficients){return coefficients.length<=1?[0]:coefficients.slice(1).map((value,index)=>value*(index+1));}
function integratePolynomialTimesLinearFunction(polyNode,functionNode,v){
 const Poly=require('./polynomial');
 let coefficients;
 try{coefficients=Poly.toCoefficients(polyNode,v);}catch{return null;}
 const linear=linearCoefficients(functionNode.args[0],v);
 if(!linear)return null;
 const a=linear.slope,u=functionNode.args[0],kind=functionNode.name;
 if(!['exp','sin','cos'].includes(kind))return null;
 if(kind==='exp'){
  let derivativeCoefficients=coefficients.slice(),sum=num(0);
  for(let order=0;order<coefficients.length;order++){
   if(derivativeCoefficients.every(value=>value===0))break;
   const coefficient=(-1)**order/(a**(order+1));
   sum=addTerm(sum,bin('*',num(coefficient),polynomialAst(derivativeCoefficients,v)));
   derivativeCoefficients=differentiateCoefficients(derivativeCoefficients);
  }
  return simplify(bin('*',fn('exp',u),sum));
 }
 const recur=(values,trig)=>{
  if(values.every(value=>value===0))return num(0);
  const polynomial=polynomialAst(values,v),derived=differentiateCoefficients(values);
  if(trig==='sin'){
   const first=bin('/',bin('*',num(-1),bin('*',polynomial,fn('cos',u))),num(a));
   return simplify(bin('+',first,bin('/',recur(derived,'cos'),num(a))));
  }
  const first=bin('/',bin('*',polynomial,fn('sin',u)),num(a));
  return simplify(bin('-',first,bin('/',recur(derived,'sin'),num(a))));
 };
 return recur(coefficients,kind);
}
function flattenProduct(n){return n.type==='BinaryExpression'&&n.operator==='*'?[...flattenProduct(n.left),...flattenProduct(n.right)]:[n];}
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
   const factors=flattenProduct(n);
   if(factors.length>2){
    for(let index=0;index<factors.length;index++){
     const candidate=factors[index];
     if(candidate.type!=='FunctionCall'||candidate.args.length!==1)continue;
     const other=factors.filter((_,i)=>i!==index).reduce((product,factor)=>product?bin('*',product,factor):factor,null);
     if(!other||!sameAst(other,derivative(candidate.args[0],v)))continue;
     const u=candidate.args[0];
     if(candidate.name==='exp')return fn('exp',u);
     if(candidate.name==='sin')return A.UnaryExpression('-',fn('cos',u));
     if(candidate.name==='cos')return fn('sin',u);
    }
    for(let index=0;index<factors.length;index++){
     const candidate=factors[index];
     if(candidate.type!=='BinaryExpression'||candidate.operator!=='^'||candidate.right.type!=='NumberLiteral')continue;
     const other=factors.filter((_,i)=>i!==index).reduce((product,factor)=>product?bin('*',product,factor):factor,null);
     if(other&&sameAst(other,derivative(candidate.left,v))&&candidate.right.value!==-1){
      return bin('/',bin('^',candidate.left,num(candidate.right.value+1)),num(candidate.right.value+1));
     }
    }
   }
   for(const [polyNode,functionNode] of [[l,r],[r,l]]){
    if(functionNode.type==='FunctionCall'&&functionNode.args.length===1){
     const primitive=integratePolynomialTimesLinearFunction(polyNode,functionNode,v);
     if(primitive)return primitive;
    }
    if(functionNode.type==='BinaryExpression'&&functionNode.operator==='^'&&functionNode.right.type==='NumberLiteral'){
     const base=functionNode.left,exponent=functionNode.right.value;
     try{
      if(sameAst(polyNode,derivative(base,v))&&exponent!==-1)return bin('/',bin('^',base,num(exponent+1)),num(exponent+1));
     }catch{/* not a supported substitution */}
    }
    if(functionNode.type==='FunctionCall'&&functionNode.args.length===1&&sameAst(polyNode,derivative(functionNode.args[0],v))){
     const u=functionNode.args[0];
     if(functionNode.name==='exp')return fn('exp',u);
     if(functionNode.name==='sin')return A.UnaryExpression('-',fn('cos',u));
     if(functionNode.name==='cos')return fn('sin',u);
    }
   }
  }
  if(n.operator==='/'){
   const linear=linearCoefficients(r,v), numerator=evaluateConstant(l,v,0);
   if(linear&&Number.isFinite(numerator))return bin('*',num(numerator/linear.slope),fn('ln',fn('abs',r)));
   if(l.type==='NumberLiteral'&&l.value===1){
    if(r.type==='FunctionCall'&&r.name==='sqrt'&&r.args[0].type==='BinaryExpression'&&r.args[0].operator==='-'){
     const inside=r.args[0],oneMinus=inside.left.type==='NumberLiteral'&&inside.left.value===1&&inside.right.type==='BinaryExpression'&&inside.right.operator==='^'&&inside.right.right.type==='NumberLiteral'&&inside.right.right.value===2&&inside.right.left.type==='Variable'&&inside.right.left.name===v;
     if(oneMinus)return fn('asin',A.Variable(v));
    }
    if(r.type==='BinaryExpression'&&r.operator==='+'&&r.left.type==='NumberLiteral'&&r.left.value===1&&r.right.type==='BinaryExpression'&&r.right.operator==='^'&&r.right.right.type==='NumberLiteral'&&r.right.right.value===2&&r.right.left.type==='Variable'&&r.right.left.name===v)return fn('atan',A.Variable(v));
   }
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
function substitute(n,values){if(n.type==='Variable'&&Object.prototype.hasOwnProperty.call(values,n.name)){const value=values[n.name];return value&&typeof value==='object'&&typeof value.type==='string'?value:num(value);}if(n.type==='BinaryExpression')return bin(n.operator,substitute(n.left,values),substitute(n.right,values));if(n.type==='UnaryExpression')return A.UnaryExpression(n.operator,substitute(n.argument,values));if(n.type==='FunctionCall')return fn(n.name,...n.args.map(x=>substitute(x,values)));return n;}
function print(n){switch(n.type){case'NumberLiteral':return n.raw||String(n.value);case'Variable':return n.name;case'UnaryExpression':return n.operator+`(${print(n.argument)})`;case'BinaryExpression':return `(${print(n.left)} ${n.operator} ${print(n.right)})`;case'FunctionCall':return `${n.name}(${n.args.map(print).join(', ')})`;default:return '[expression]';}}

function formatReadable(n) {
 const precedence = { '+': 2, '-': 2, '*': 3, '/': 3, '^': 4 };
 const flattenProduct = node => node.type === 'BinaryExpression' && node.operator === '*'
  ? [...flattenProduct(node.left), ...flattenProduct(node.right)] : [node];
 const rank = node => node.type === 'NumberLiteral' ? 0 : node.type === 'Variable' ? 1 : node.type === 'FunctionCall' ? 2 : 3;
 const render = (node, parent = 0, side = '') => {
  if (node.type === 'NumberLiteral') return node.raw || String(node.value);
  if (node.type === 'Variable') return node.name;
  if (node.type === 'FunctionCall') return `${node.name}(${node.args.map(arg => render(arg)).join(', ')})`;
  if (node.type === 'UnaryExpression') {
   const value = `${node.operator}${render(node.argument, 4)}`;
   return 4 < parent ? `(${value})` : value;
  }
  if (node.type !== 'BinaryExpression') return print(node);
  const op = node.operator, level = precedence[op] || 1;
  let value;
  if (op === '*') {
   const factors = flattenProduct(node).sort((left, right) => rank(left) - rank(right));
   value = factors.map(factor => render(factor, level)).join('·');
  } else {
   const left = render(node.left, level, 'left');
   const right = render(node.right, level + (['-', '/', '^'].includes(op) ? 1 : 0), 'right');
   value = `${left} ${op} ${right}`;
  }
  return level < parent ? `(${value})` : value;
 };
 return render(n);
}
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
 const variables=new Set(); let unsupported=false, variableZeroOrNegativePower=false;
 try {
  A.walk(n,node=>{
   if(node.type==='Variable')variables.add(node.name);
   else if(node.type==='FunctionCall'||node.type==='MatrixExpression'||node.type==='Equation'||node.type==='Comparison'||node.type==='Assignment')unsupported=true;
   else if(node.type==='BinaryExpression'&&node.operator==='^'&&node.right.type==='NumberLiteral'&&node.right.value<=0)variableZeroOrNegativePower=true;
  });
  // Polynomial display conversion must not erase the original domain of x^0 or x^-n.
  if(unsupported||variables.size>1||(variables.size>0&&variableZeroOrNegativePower))return null;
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
module.exports={parse,simplify,derivative,integrate,substitute,expand,formatPolynomial,formatExpanded,formatReadable,factorPolynomial,print};
