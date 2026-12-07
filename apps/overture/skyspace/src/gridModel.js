export const allColumns = Array.from({length:702},(_,i)=>i<26 ? String.fromCharCode(65+i) : String.fromCharCode(64+Math.floor(i/26),65+i%26));
export const maxGridRows = 10000;
export function cellParts(address) {
  const match = /^([A-Z]{1,2})([1-9]\d{0,4})$/.exec(address);
  if (!match) return null;
  const col = allColumns.indexOf(match[1]);
  const row = Number(match[2])-1;
  return col>=0 && row<maxGridRows ? [row,col] : null;
}
export const addressAt = (row,col) => allColumns[col]+(row+1);
export function extent(sheet,minimumRows=50,minimumCols=20) {
  let rows=minimumRows, cols=minimumCols;
  for(const key of [...Object.keys(sheet.content ?? {}),...Object.keys(sheet.formatting ?? {})]){
    const cell=cellParts(key);
    if(cell){rows=Math.max(rows,cell[0]+1);cols=Math.max(cols,cell[1]+1);}
  }
  return {rows,cols};
}
export function makeSheet(name='Sheet 1',content={},formatting={}) {
  return {id:crypto.randomUUID(),name,content,formatting,...extent({content,formatting})};
}
export const sheetsFor=file=>file.sheets;
export const currentSheet=file=>file.sheets.find(sheet=>sheet.id===file.activeSheet)??file.sheets[0];
export function rangeBox(start,end=start){
  const [r1,c1]=cellParts(start),[r2,c2]=cellParts(end);
  return [Math.min(r1,r2),Math.min(c1,c2),Math.max(r1,r2),Math.max(c1,c2)];
}
export function* addresses([r1,c1,r2,c2]){
  for(let row=r1;row<=r2;row++) for(let col=c1;col<=c2;col++) yield addressAt(row,col);
}
export function rewriteReferences(formula,transform){
  if(!formula.startsWith('=')) return formula;
  return formula.replace(/"(?:[^"]|"")*"|\$?[A-Z]{1,2}\$?[1-9]\d*\b/gi,(token,index)=>{
    if(token.startsWith('"') || /[\w.]/.test(formula[index-1] ?? '')) return token;
    const cell=cellParts(token.replaceAll('$','').toUpperCase());
    if(!cell) return token;
    const [,absCol,,absRow]=/^(\$?)([A-Z]+)(\$?)/i.exec(token);
    const next=transform(cell,Boolean(absCol),Boolean(absRow));
    if(!next || next[0]<0 || next[0]>=maxGridRows || next[1]<0 || next[1]>=allColumns.length) return '#REF!';
    return absCol+allColumns[next[1]]+absRow+(next[0]+1);
  });
}
export function formattedValue(value,format={}){
  const mode=format.numFormat ?? 'Auto';
  if(mode==='Plain Text Lock'||mode==='Auto'||value==='')return String(value);
  const n=Number(value);
  if(mode==='Date'){
    const raw=String(value);
    const d=/^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw+'T00:00:00Z') : Number.isFinite(n) ? new Date(Date.UTC(1899,11,30)+n*86400000) : null;
    return d && Number.isFinite(d.getTime()) ? d.toISOString().slice(0,10) : raw;
  }
  if(!Number.isFinite(n))return String(value);
  const currency=({'Currency $':'USD','Currency ₹':'INR','Currency €':'EUR'})[mode];
  const digits=format.decimals ?? 2;
  return new Intl.NumberFormat(undefined,{style:currency?'currency':mode==='Percent'?'percent':'decimal',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(n);
}

