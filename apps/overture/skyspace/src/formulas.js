import {cellParts,rangeBox,addresses} from './gridModel.js';

export const formulaHints = {
  SUM:'range, …', AVERAGE:'range, …', MIN:'range, …', MAX:'range, …', COUNT:'range, …', COUNTA:'range, …',
  IF:'test, value_if_true, value_if_false', COUNTIF:'range, criterion', SUMIF:'range, criterion, sum_range',
  ROUND:'number, digits', ABS:'number', MEDIAN:'range, …', CONCAT:'value, …', LEN:'text', UPPER:'text', LOWER:'text',
  XLOOKUP:'lookup, lookup_range, result_range, if_missing', SPARKLINE:'range, "bar" (optional)',
};
const syntax = /\s+|"(?:[^"]|"")*"|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|\$?[A-Za-z_][A-Za-z_]*\$?\d*|>=|<=|!=|<>|[+\-*/^(),:=<>%&]|#REF!/gy;
class LiteralCell {
  constructor(value){this.value=value;}
  toString(){return String(this.value);}
}
const numeric = value => (typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value));
const number = value => {
  if(value==='' || typeof value==='boolean') return Number(value);
  if(!numeric(value)) throw Error('#VALUE!');
  return Number(value);
};
const compare = (a,b) => numeric(a)&&numeric(b) ? Number(a)-Number(b) : String(a).toLowerCase().localeCompare(String(b).toLowerCase());
const tests = {'=':n=>n===0,'!=':n=>n!==0,'<>':n=>n!==0,'>':n=>n>0,'<':n=>n<0,'>=':n=>n>=0,'<=':n=>n<=0};
function criterion(actual,wanted){
  const match=/^(<=|>=|<>|!=|=|<|>)(.*)$/.exec(String(wanted));
  return match ? tests[match[1]](compare(actual,match[2])) : compare(actual,wanted)===0;
}
function invoke(name,args){
  const flat=args.flat(), nums=flat.filter(numeric).map(Number);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  switch(name){
    case 'SUM':return sum(nums);
    case 'AVERAGE':if(!nums.length)throw Error('#DIV/0!');return sum(nums)/nums.length;
    case 'MIN':return nums.length?nums.reduce((a,b)=>Math.min(a,b)):0;
    case 'MAX':return nums.length?nums.reduce((a,b)=>Math.max(a,b)):0;
    case 'COUNT':return nums.length;
    case 'COUNTA':return flat.filter(value=>value!=='').length;
    case 'IF':return args[0]?args[1]:args[2];
    case 'COUNTIF':return [args[0]].flat().filter(value=>criterion(value,args[1])).length;
    case 'SUMIF':{const sums=[args[2]??args[0]].flat();return sum([args[0]].flat().map((value,i)=>criterion(value,args[1])&&numeric(sums[i])?Number(sums[i]):0));}
    case 'ROUND':{const p=10**Math.max(-15,Math.min(15,number(args[1]??0)));return Math.round(number(args[0])*p)/p;}
    case 'ABS':return Math.abs(number(args[0]));
    case 'MEDIAN':{if(!nums.length)throw Error('#NUM!');nums.sort((a,b)=>a-b);const mid=Math.floor(nums.length/2);return nums.length%2?nums[mid]:(nums[mid-1]+nums[mid])/2;}
    case 'CONCAT':return flat.join('');
    case 'LEN':return String(args[0]??'').length;
    case 'UPPER':return String(args[0]??'').toUpperCase();
    case 'LOWER':return String(args[0]??'').toLowerCase();
    case 'XLOOKUP':{const i=[args[1]].flat().findIndex(value=>compare(value,args[0])===0);if(i<0){if(args.length>3)return args[3];throw Error('#N/A');}return [args[2]].flat()[i]??'';}
    case 'SPARKLINE':return {values:[args[0]].flat().filter(numeric).map(Number),bar:String(args[1]).toLowerCase()==='bar'};
    default:throw Error('#NAME?');
  }
}
function evaluate(input,lookup){
  const tokens=[];
  let offset=0;
  while(offset<input.length){
    syntax.lastIndex=offset;
    const match=syntax.exec(input);
    if(!match)throw Error('#ERROR!');
    offset=syntax.lastIndex;
    if(match[0].trim())tokens.push(match[0]);
  }
  let cursor=0;
  const peek=()=>tokens[cursor], take=()=>tokens[cursor++];
  function accept(token){if(peek()!==token)return false;take();return true;}
  function expect(token){if(!accept(token))throw Error('#ERROR!');}
  function primary(run){
    if(accept('(')){const v=expression(0,run);expect(')');return v;}
    const raw=take();
    if(!raw)throw Error('#ERROR!');
    const token=raw.toUpperCase().replaceAll('$','');
    if(raw.startsWith('"'))return run?raw.slice(1,-1).replaceAll('""','"'):0;
    if(numeric(raw))return run?Number(raw):0;
    if(accept('(')){
      const args=[];
      if(!accept(')')){
        do{const active=run&&(token!=='IF'||args.length===0||(args.length===1?Boolean(args[0]):!args[0]));
          args.push(expression(0,active));}while(accept(','));
        expect(')');
      }
      return run?invoke(token,args):0;
    }
    if(token==='TRUE'||token==='FALSE')return run&&token==='TRUE';
    if(!cellParts(token)){if(!run)return 0;throw Error(token==='#REF!'?'#REF!':'#NAME?');}
    if(accept(':')){
      const last=take()?.toUpperCase().replaceAll('$','');
      if(!cellParts(last??''))throw Error('#REF!');
      const box=rangeBox(token,last);
      if(!run)return 0;
      if((box[2]-box[0]+1)*(box[3]-box[1]+1)>100000)throw Error('#NUM!');
      return Array.from(addresses(box),lookup);
    }
    return run?lookup(token):0;
  }
  const precedence={'=':1,'!=':1,'<>':1,'>':1,'<':1,'>=':1,'<=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5};
  function expression(min,run){
    let left=accept('-')?(run?-number(expression(5,run)):expression(5,false)):accept('+')?expression(5,run):primary(run);
    while(accept('%'))if(run)left=number(left)/100;
    while(precedence[peek()]>=min){
      const op=take(),right=expression(precedence[op]+(op==='^'?0:1),run);
      if(!run)continue;
      if(tests[op])left=tests[op](compare(left,right));
      else if(op==='&')left=String(left)+String(right);
      else {const a=number(left),b=number(right);
        if(op==='/'&&!b)throw Error('#DIV/0!');
        left=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?a/b:a**b;}
    }
    return left;
  }
  const value=expression(0,true);
  if(cursor!==tokens.length)throw Error('#ERROR!');
  if(typeof value==='number'&&!Number.isFinite(value))throw Error('#NUM!');
  return value;
}
export function cellValue(content,address,formatting={},stack=new Set(),memo=new Map()){
  function read(key){
    if(memo.has(key))return memo.get(key);
    if(stack.has(key))throw Error('#CYCLE!');
    const raw=content[key]??'';
    if(formatting[key]?.numFormat==='Plain Text Lock')return raw===''?'':new LiteralCell(raw);
    if(typeof raw!=='string'||!raw.startsWith('='))return raw;
    if(stack.size>=128)throw Error('#DEPTH!');
    stack.add(key);
    try{const value=evaluate(raw.slice(1),read);memo.set(key,value);return value;}
    finally{stack.delete(key);}
  }
  try{const result=read(address);return result instanceof LiteralCell?result.toString():result;}catch(error){return /^#[A-Z0-9!/]+\??$/.test(error.message)?error.message:'#ERROR!';}
}

