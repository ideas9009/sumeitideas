import React,{useState} from 'react';
import {Button,Disclosure,IconButton} from './SkyspaceUI.jsx';
import {useWorkspace,useWorkspaceSetting} from './workspace.js';
import {updateSetting} from './workspaceStore.js';
import {templatesKey} from './storageMigration.js';
import {addressAt,cellParts,currentSheet,rangeBox,sheetsFor} from './gridModel.js';
import {cellValue} from './formulas.js';

export const useStageTemplates=()=>useWorkspaceSetting(templatesKey);
export function StageTemplates({slide,templates,add}){
  const [name,setName]=useState('');
  const [error,setError]=useState('');
  async function save(update){
    const saved=await updateSetting(templatesKey,update);
    setError(saved?'':'This template could not be saved. Browser storage may be full.');
    return saved;
  }
  return <Disclosure title="My Templates">
    <form onSubmit={async e=>{e.preventDefault();if(!name.trim())return;if(await save(items=>[...items,{id:crypto.randomUUID(),name:name.trim(),slide}]))setName('');}}>
      <input aria-label="Template name" value={name} maxLength={100} onChange={e=>setName(e.target.value)}/>
      <Button type="submit" disabled={!name.trim()}>Save Slide as Template</Button>
    </form>
    {templates.map(item=><div className="sky-create-actions" key={item.id}><Button onClick={()=>add(item.slide)}>{item.name}</Button>
      <IconButton compact icon="close" label={'Delete template '+item.name} onClick={()=>save(items=>items.filter(entry=>entry.id!==item.id))}/></div>)}
    {error&&<p role="status">{error}</p>}
  </Disclosure>;
}
export const grips=['nw','n','ne','w','e','sw','s','se'];
export function selectionBounds(items){
  const x=Math.min(...items.map(o=>o.x)),y=Math.min(...items.map(o=>o.y));
  return {x,y,w:Math.max(...items.map(o=>o.x+o.w))-x,h:Math.max(...items.map(o=>o.y+o.h))-y};
}
export function positions(box){
  return {left:box.x/9.6+'%',top:box.y/5.4+'%',width:box.w/9.6+'%',height:box.h/5.4+'%'};
}
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function nearestGuide(values,targets){
  let best={delta:7,at:undefined};
  for(const value of values)for(const at of targets)if(Math.abs(at-value)<Math.abs(best.delta))best={delta:at-value,at};
  return best.at===undefined?{delta:0,at:undefined}:best;
}
export function transformSelection(action,items,box,dx,dy,others){
  const {x,y,w,h}=box;
  const xs=[0,480,960,...others.flatMap(o=>[o.x,o.x+o.w/2,o.x+o.w])];
  const ys=[0,270,540,...others.flatMap(o=>[o.y,o.y+o.h/2,o.y+o.h])];
  if(action==='move'){
    const xGuide=nearestGuide([x+dx,x+w/2+dx,x+w+dx],xs);
    const yGuide=nearestGuide([y+dy,y+h/2+dy,y+h+dy],ys);
    dx=clamp(dx+xGuide.delta,-x,960-x-w);
    dy=clamp(dy+yGuide.delta,-y,540-y-h);
    return {items:items.map(o=>({...o,x:o.x+dx,y:o.y+dy})),guides:[xGuide.at,yGuide.at]};
  }
  const [west,east,north,south]='wens'.split('').map(key=>action.includes(key));
  const xGuide=nearestGuide(west?[x+dx]:east?[x+w+dx]:[],xs);
  const yGuide=nearestGuide(north?[y+dy]:south?[y+h+dy]:[],ys);
  const minW=Math.min(w,w*Math.max(...items.map(o=>50/o.w))),minH=Math.min(h,h*Math.max(...items.map(o=>32/o.h)));
  const left=west?clamp(x+dx+xGuide.delta,0,x+w-minW):x;
  const top=north?clamp(y+dy+yGuide.delta,0,y+h-minH):y;
  const width=east?clamp(w+dx+xGuide.delta,minW,960-x):x+w-left;
  const height=south?clamp(h+dy+yGuide.delta,minH,540-y):y+h-top;
  const a=width/w,b=height/h;
  return {items:items.map(o=>({...o,x:left+(o.x-x)*a,y:top+(o.y-y)*b,w:o.w*a,h:o.h*b})),guides:[xGuide.at,yGuide.at]};
}
export function gridData(files,source){
  const file=files.find(file=>file.id===source.fileId&&file.kind==='grid');
  if(!file)throw Error('Source not found. Showing cached cells.');
  const sheet=source.sheetId?sheetsFor(file).find(item=>item.id===source.sheetId):currentSheet(file);
  if(!sheet)throw Error('The source sheet is unavailable.');
  const [first,last=first]=source.range.trim().toUpperCase().split(':');
  if(!cellParts(first)||!cellParts(last))throw Error('Enter a range like A1:D8.');
  const [r,c,endR,endC]=rangeBox(first,last);
  if(endR-r>=100||endC-c>=26)throw Error('Select up to 100 rows and 26 columns.');
  if(endR>=sheet.rows||endC>=sheet.cols)throw Error('The range is outside the source sheet.');
  const memo=new Map();
  return Array.from({length:endR-r+1},(_,y)=>Array.from({length:endC-c+1},(_,x)=>{
    const value=cellValue(sheet.content,addressAt(r+y,c+x),sheet.formatting,new Set(),memo);
    return typeof value==='object'?(value.values??[]).join(' '):String(value);
  }));
}
export function StageEmbed({insert,selected,update,refreshOnly=false}){
  const {files,loading}=useWorkspace();
  const grids=files.filter(file=>file.kind==='grid');
  const [open,setOpen]=useState(false),[grid,setGrid]=useState(''),[sheetId,setSheet]=useState(''),[range,setRange]=useState('A1:D5'),[kind,setKind]=useState('table'),[error,setError]=useState('');
  const file=grids.find(item=>item.id===grid)??grids[0];
  const sheet=file?(sheetsFor(file).find(item=>item.id===sheetId)??currentSheet(file)):null;
  function commit(refresh=false){
    try{
      const source=refresh?selected.source:{fileId:file.id,sheetId:sheet.id,range};
      const cells=gridData(files,source);
      if(refresh)update({cells});else insert({type:kind==='table'?'table':'chart',chartKind:kind==='table'?undefined:kind,cells,source});
      setError('');setOpen(false);
    }catch(err){setError(err.message);}
  }
  return <Disclosure title="Data on the slide">
    {!refreshOnly&&<><Button onClick={()=>insert({type:'table',cells:[['Heading','Heading'],['',''],['','']]})}>Insert table</Button>
    <Button aria-expanded={open} onClick={()=>setOpen(!open)}>Insert from Grids</Button>
    {open&&<form onSubmit={e=>{e.preventDefault();commit();}}>
      {!grids.length&&<p>Create or import a Grids file first.</p>}
      <label>Grids file <select aria-label="Grids file" value={file?.id??''} onChange={e=>{setGrid(e.target.value);setSheet('');}}>{grids.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label>Sheet <select aria-label="Sheet" value={sheet?.id??''} onChange={e=>setSheet(e.target.value)}>{file&&sheetsFor(file).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Range <input value={range} onChange={e=>setRange(e.target.value)}/></label>
      <label>Embed as <select aria-label="Embed as" value={kind} onChange={e=>setKind(e.target.value)}><option value="table">Table</option><option value="bar">Bar chart</option><option value="line">Line chart</option></select></label>
      <Button type="submit" disabled={!file}>Insert range</Button>
    </form>}</>}
    {selected?.source&&!loading&&(!grids.some(item=>item.id===selected.source.fileId)
      ? <p role="status">Source not found. Showing cached cells.</p>
      : <Button onClick={()=>commit(true)}>Refresh from Grids</Button>)}
    {error&&<p role="alert">{error}</p>}
  </Disclosure>;
}
export function StageTable({item,thumbnail,onEdit}){
  const rows=item.cells??[];
  const Tag=thumbnail?'span':'div';
  return <Tag className="stage-data-table" role={thumbnail?undefined:'table'}>{rows.map((row,r)=><Tag className="stage-data-row" key={r} role={thumbnail?undefined:'row'}>
    {row.map((value,c)=><Tag className="stage-data-cell" key={c} role={thumbnail?undefined:'cell'}>{onEdit?<input key={value+':'+r+':'+c} aria-label={'Table row '+(r+1)+' column '+(c+1)} defaultValue={value}
      onBlur={e=>{if(e.target.value!==value)onEdit(rows.map((line,i)=>i===r?line.map((v,j)=>j===c?e.target.value:v):line));}}
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>:value}</Tag>)}
  </Tag>)}</Tag>;
}

