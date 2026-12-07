import {createFile, downloadFile, populateGrid} from './data.js';
import {cleanDocumentHTML,exportFile,safeStageImage} from './nativeFiles.js';
import {currentSheet,addressAt,extent} from './gridModel.js';
import {cellValue} from './formulas.js';
import {designFor,sizeFor} from './stageModel.js';

export const escapeHTML = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const fileName = title => title.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'')||'Untitled';
export const exportChoices = {
  write:[['native','Skyspace Script (.script)'],['pdf','PDF · Print / Save as PDF'],['md','Markdown (.md)'],['html','HTML (.html)'],['doc','Word-compatible (.doc)']],
  grid:[['native','Skyspace Grid (.grid)'],['csv','CSV (.csv)'],['xls','Excel-compatible (.xls)']],
  deck:[['native','Skyspace Stage (.stage)'],['pdf','PDF Slides · Print / Save as PDF'],['html','Standalone HTML Deck (.html)']],
};
export function gridValues(file){
  const sheet=currentSheet(file);
  const keys=Object.keys(sheet.content??{});
  const size=keys.length?extent(sheet,0,0):{rows:0,cols:0};
  const memo=new Map();
  return Array.from({length:size.rows},(_,r)=>Array.from({length:size.cols},(_,c)=>{
    const value=cellValue(sheet.content,addressAt(r,c),sheet.formatting,new Set(),memo);
    return typeof value==='object'?(value.values??[]).join(' '):String(value);
  }));
}
export function parseCSV(text,title='Imported CSV'){
  const rows=[];
  let row=[],value='',quoted=false,closed=false;
  const input=text.replace(/^\uFEFF/,'');
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(quoted){
      if(ch==='"'&&input[i+1]==='"'){value+='"';i++;}
      else if(ch==='"'){quoted=false;closed=true;}
      else value+=ch;
    }else if(ch===','||ch==='\r'||ch==='\n'){
      row.push(value);value='';closed=false;
      if(ch!==','){rows.push(row);row=[];if(ch==='\r'&&input[i+1]==='\n')i++;}
    }else if(ch==='"'&&!value&&!closed)quoted=true;
    else if(closed||ch==='"')throw Error('Invalid CSV quoting.');
    else value+=ch;
  }
  if(quoted)throw Error('A quoted CSV field was left open.');
  if(row.length||value||closed)rows.push([...row,value]);
  if(rows.length>10000||rows.some(row=>row.length>702))throw Error('CSV exceeds the grid size.');
  const content={},formatting={};
  rows.forEach((row,r)=>row.forEach((value,c)=>{
    if(!value)return;
    const address=addressAt(r,c);
    content[address]=value;
    if(value.startsWith('=')||/^0\d/.test(value))formatting[address]={numFormat:'Plain Text Lock'};
  }));
  return populateGrid({...createFile('grid'),title},content,formatting);
}
function markdown(html){
  const t=document.createElement('template');t.innerHTML=cleanDocumentHTML(html);
  function read(node){
    if(node.nodeType===3)return node.textContent;
    const body=Array.from(node.childNodes,read).join('');
    const tag=node.nodeName;
    if(/^H[1-6]$/.test(tag))return '\n'+'#'.repeat(Number(tag[1]))+' '+body+'\n';
    if(tag==='BR')return '\n';
    if(tag==='STRONG'||tag==='B')return '**'+body+'**';
    if(tag==='EM'||tag==='I')return '*'+body+'*';
    if(tag==='A'&&node.href)return '['+body+']('+node.href+')';
    if(tag==='LI')return (node.parentNode?.nodeName==='OL'?'1. ':'- ')+body+'\n';
    if(tag==='HR')return '\n---\n';
    if(tag==='TD'||tag==='TH')return body+' | ';
    if(['P','DIV','TR','BLOCKQUOTE','UL','OL','TABLE'].includes(tag))return body+'\n';
    return body;
  }
  return read(t.content).replace(/\n{3,}/g,'\n\n').trim()+'\n';
}
function documentBody(file){
  const layout=file.layout??{};
  const page=layout.showPageNumbers==='bottom-right'?'right':'center';
  return '<header>'+escapeHTML(layout.headerText)+'</header>'+cleanDocumentHTML(file.content)+
    (file.boxes??[]).map(box=>box.shape?'':'<div>'+cleanDocumentHTML(box.html)+'</div>').join('')+
    '<footer style="text-align:'+page+'">'+escapeHTML(layout.footerText)+(layout.showPageNumbers&&layout.showPageNumbers!=='none'?' <span class="page-count"></span>':'')+'</footer>';
}
const hex = (value,fallback) => /^#[\da-f]{6}$/i.test(value??'')?value:fallback;
function objectHTML(o){
  const f=o.format??{};
  const table=Array.isArray(o.cells)?'<table>'+o.cells.map(row=>'<tr>'+row.map(value=>'<td>'+escapeHTML(value)+'</td>').join('')+'</tr>').join('')+'</table>':'';
  const chart=o.type==='chart'&&Array.isArray(o.cells)?chartHTML(o.cells,o.chartKind):'';
  const bg=o.type==='text'||o.type==='image'||o.type==='table'||o.type==='chart'?'transparent':hex(o.fill,'#c6d3e0');
  const shape=({ellipse:'border-radius:50%',diamond:'clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)',triangle:'clip-path:polygon(50% 0,100% 100%,0 100%)'})[o.type]??'';
  const n=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
  return '<div class="slide-object" style="left:'+n(o.x)/9.6+'%;top:'+n(o.y)/5.4+'%;width:'+n(o.w,200)/9.6+'%;height:'+n(o.h,80)/5.4+
    '%;background:'+bg+';color:'+hex(f.color,'inherit')+';font-size:'+n(f.size,28)/9.6+'cqw;font-weight:'+(f.bold?700:400)+';font-style:'+(f.italic?'italic':'normal')+
    ';text-decoration:'+(f.underline?'underline':'none')+';text-align:'+(['left','center','right','justify'].includes(f.align)?f.align:'left')+
    ';letter-spacing:'+n(f.letterSpacing)/9.6+'cqw;line-height:'+n(f.lineHeight,1.2)+';transform:rotate('+n(o.angle)+'deg);'+shape+'">'+
    (o.type==='image'&&safeStageImage(o.src)?'<img src="'+o.src+'" alt="'+escapeHTML(o.alt)+'">':chart||table||escapeHTML(o.text))+'</div>';
}
export function chartHTML(cells,kind){
  const values=cells.flat().filter(value=>String(value).trim()!==''&&Number.isFinite(Number(value))).map(Number).slice(0,200);
  if(!values.length)return '<p>No numeric values</p>';
  const min=Math.min(0,...values), max=Math.max(0,...values), scale=Math.max(1,max-min);
  const y=value=>34-30*(value-min)/scale;
  const series=kind==='line'?'<polyline fill="none" stroke="currentColor" points="'+values.map((v,i)=>(4+92*i/Math.max(1,values.length-1))+','+y(v)).join(' ')+'"/>':
    values.map((v,i)=>'<rect fill="currentColor" x="'+(i*100/values.length+1)+'" y="'+Math.min(y(0),y(v))+'" width="'+Math.max(.3,98/values.length-1)+'" height="'+Math.max(.3,Math.abs(y(0)-y(v)))+'"/>').join('');
  return '<svg viewBox="0 0 100 38" role="img" aria-label="Chart" width="100%" height="100%">'+series+'</svg>';
}
function deckBody(file){
  return file.content.map(slide=>{
    const design=designFor(slide);
    const objects=slide.objects??[{type:'text',x:78,y:105,w:804,h:120,text:slide.title,format:{size:50,bold:true}},{type:'text',x:78,y:250,w:804,h:220,text:slide.body,format:{size:25}}];
    const start=hex(slide.background,design.background);
    const background=slide.backgroundEnd?'linear-gradient('+(Number(slide.backgroundAngle)||135)+'deg,'+start+','+hex(slide.backgroundEnd,start)+')':start;
    return '<section class="export-slide" style="--export-ratio:'+sizeFor(slide).ratio+';aspect-ratio:var(--export-ratio);background:'+background+';color:'+design.foreground+'">'+objects.map(objectHTML).join('')+'</section>';
  }).join('');
}
const css='body{margin:24px auto;max-width:960px;padding:0 16px;font:16px system-ui;color:#111;background:#fff}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px}img{max-width:100%}header,footer{color:#545454;margin:12px 0}.export-slide{position:relative;container-type:inline-size;width:100%;margin-bottom:20px;overflow:hidden}.slide-object{position:absolute;white-space:pre-wrap;overflow:hidden}.slide-object img{width:100%;height:100%;object-fit:contain}.write-page-break{break-after:page}@media print{body{max-width:none;margin:0;padding:0}.export-slide{width:min(100%,calc(188mm * var(--export-ratio)));margin:0 auto;break-after:page;print-color-adjust:exact}.export-slide:last-of-type{break-after:auto}nav.deck-nav{display:none}.export-slide[hidden]{display:block}.page-count{display:none}}';
function html(file,body,extra=''){
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHTML(file.title)+'</title><style>'+css+'</style></head><body>'+body+extra+'</body></html>';
}
export function viewOnlyHTML(file){
  if(file.kind==='write')return html(file,documentBody(file));
  if(file.kind==='deck')return html(file,deckBody(file));
  const sheet=currentSheet(file),size=extent(sheet,0,0),memo=new Map();
  const rows=Math.min(size.rows,200),columns=Math.min(size.cols,60);
  const table=Array.from({length:rows},(_,row)=>'<tr>'+Array.from({length:columns},(_,column)=>{
    const value=cellValue(sheet.content,addressAt(row,column),sheet.formatting,new Set(),memo);
    return '<td>'+escapeHTML(typeof value==='object'?(value.values??[]).join(' '):value)+'</td>';
  }).join('')+'</tr>').join('');
  const note=size.rows>rows||size.cols>columns?'<p>The preview shows the first '+rows+' rows and '+columns+' columns.</p>':'';
  return html(file,note+'<table>'+table+'</table>');
}
function printHTML(source){
  const frame=document.createElement('iframe');
  frame.title='Print preview';frame.style.cssText='position:fixed;width:1px;height:1px;bottom:0;border:0;opacity:0;pointer-events:none';
  frame.onload=()=>{
    frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
    frame.contentWindow.focus();frame.contentWindow.print();
  };
  frame.srcdoc=source;document.body.append(frame);
}
export function exportAs(file,choice){
  if(choice==='native')return exportFile(file);
  const name=fileName(file.title);
  if(choice==='md')return downloadFile(name+'.md',markdown(documentBody(file)),'text/markdown;charset=utf-8');
  if(file.kind==='grid'){
    const rows=gridValues(file);
    if(choice==='csv'){
      const safe=value=>/^\s*[=+@\-]/.test(value)&&!/^[-+]?\d+(?:\.\d+)?$/.test(value)?"'"+value:value;
      const csv=rows.map(row=>row.map(v=>'"'+safe(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
      return downloadFile(name+'.csv',csv,'text/csv;charset=utf-8');
    }
    return downloadFile(name+'.xls',html(file,'<table>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+escapeHTML(v)+'</td>').join('')+'</tr>').join('')+'</table>'),'application/vnd.ms-excel');
  }
  const body=file.kind==='write'?documentBody(file):deckBody(file);
  if(choice==='pdf'){
    const layout=file.layout??{}, margin=({narrow:10,normal:20,wide:29})[layout.margin]??20;
    const page=file.kind==='deck'?'A4 landscape;margin:9mm':'A4 '+(layout.orientation==='landscape'?'landscape':'portrait')+';margin:'+margin+'mm';
    const slot=layout.showPageNumbers==='bottom-right'?'bottom-right':layout.showPageNumbers==='bottom-center'?'bottom-center':'';
    const pageCount=file.kind==='write'&&slot?' @'+slot+'{content:counter(page)}':'';
    return printHTML(html(file,body,'<style>@page{size:'+page+';'+pageCount+'}</style>'));
  }
  const navigation=file.kind==='deck'?'<nav class="deck-nav"><button type="button" id="prev">Previous</button> <span id="slide-count" aria-live="polite"></span> <button type="button" id="next">Next</button></nav><script>const s=[...document.querySelectorAll(".export-slide")];let i=0;function show(){s.forEach((el,n)=>el.hidden=n!==i);document.getElementById("slide-count").textContent=(i+1)+" / "+s.length}function move(d){i=Math.max(0,Math.min(s.length-1,i+d));show()}prev.onclick=()=>move(-1);next.onclick=()=>move(1);addEventListener("keydown",e=>{if(e.key==="ArrowLeft")move(-1);if(e.key==="ArrowRight")move(1)});show();</script>':'';
  return downloadFile(name+'.'+choice,html(file,body,navigation),choice==='doc'?'application/msword':'text/html;charset=utf-8');
}

