import React,{useEffect,useState} from 'react';
import {Button,Disclosure,Precision} from './SkyspaceUI.jsx';
import {matchingRanges} from './WriteExtras.jsx';

export function ScriptTable({cell,save}){
  const table=cell?.closest('.write-table');
  const [version,setVersion]=useState(0);
  if(!table || !cell.isConnected)return null;
  const row=cell.parentElement;
  const col=cell.cellIndex;
  const rows=Array.from(table.rows);
  function change(fn){fn();save();setVersion(n=>n+1);}
  function header(){
    const isHeader=rows[0].firstElementChild.tagName==='TH';
    for(const old of Array.from(rows[0].cells)){
      const node=document.createElement(isHeader?'td':'th');
      if(!isHeader)node.scope='col';
      node.style.cssText=old.style.cssText;
      node.append(...old.childNodes);
      old.replaceWith(node);
    }
  }
  return <Disclosure title="Table structure & style">
    <div className="sky-create-actions">
      <Button onClick={()=>change(()=>{const next=table.insertRow(row.rowIndex+1);for(let i=0;i<row.cells.length;i++)next.insertCell().append(document.createElement('br'));})}>Add Row</Button>
      <Button disabled={rows.length<2} onClick={()=>change(()=>table.deleteRow(row.rowIndex))}>Delete Row</Button>
      <Button onClick={()=>change(()=>rows.forEach(r=>{
        const index=Math.min(col+1,r.cells.length);
        const next=document.createElement(r.cells[0]?.tagName==='TH'?'th':'td');
        if(next.tagName==='TH')next.scope='col';
        next.append(document.createElement('br'));r.insertBefore(next,r.cells[index]??null);
      }))}>Add Column</Button>
      <Button disabled={row.cells.length<2} onClick={()=>change(()=>rows.forEach(r=>{if(r.cells[col])r.deleteCell(col);}))}>Delete Column</Button>
      <Button aria-pressed={rows[0]?.firstElementChild?.tagName==='TH'} onClick={()=>change(header)}>Header Row</Button>
    </div>
    <label>Cell fill <input key={version} type="color" aria-label="Cell fill" defaultValue="#ffffff" onChange={e=>change(()=>{cell.style.backgroundColor=e.target.value;})}/></label>
    <label>Border style <select aria-label="Border style" value={table.dataset.borderStyle??'Grid'} onChange={e=>change(()=>{table.dataset.borderStyle=e.target.value;})}>{['Minimal','Grid','None'].map(value=><option key={value}>{value}</option>)}</select></label>
  </Disclosure>;
}
export function ScriptComments({file,sheet,onChange,selectedRange,jump}){
  const [text,setText]=useState('');
  const comments=file.comments??[];
  useEffect(()=>{
    if(!window.CSS?.highlights||!window.Highlight)return;
    const roots=sheet.current?.querySelectorAll('.paper,.write-box-text')??[];
    const ranges=comments.filter(item=>!item.resolved).flatMap(item=>Array.from(roots).flatMap(root=>matchingRanges(root,item.quote)).slice(item.occurrence??0,(item.occurrence??0)+1));
    CSS.highlights.set('sky-comments',new Highlight(...ranges));
    return ()=>CSS.highlights.delete('sky-comments');
  },[comments,file.content,file.boxes,sheet]);
  function add(){
    const range=selectedRange.current;
    const quote=range?.toString().trim();
    if(!quote||!text.trim())return;
    const roots=sheet.current.querySelectorAll('.paper,.write-box-text');
    const matches=Array.from(roots).flatMap(root=>matchingRanges(root,quote));
    const at=matches.findIndex(match=>match.compareBoundaryPoints(Range.END_TO_START,range)<0 && match.compareBoundaryPoints(Range.START_TO_END,range)>0);
    onChange(latest=>({comments:[...(latest.comments??[]),{id:crypto.randomUUID(),quote,text:text.trim(),created:new Date().toISOString(),resolved:false,occurrence:Math.max(0,at)}]}));
    setText('');
  }
  function change(id,action){
    onChange(latest=>({comments:action==='delete'?(latest.comments??[]).filter(item=>item.id!==id):(latest.comments??[]).map(item=>item.id===id?{...item,resolved:!item.resolved}:item)}));
  }
  return <Disclosure title="Comments & margin notes">
    <label className="script-margin-note">Margin note<textarea value={text} onChange={e=>setText(e.target.value)} maxLength={2000}/></label>
    <Button className="script-note-submit" tone="secondary" disabled={!text.trim()||!selectedRange.current?.toString().trim()} onClick={add}>Add note to selection</Button>
    {comments.map(item=><article className="sky-note" key={item.id}><blockquote>{item.quote}</blockquote><p>{item.text}</p>
      <Button onClick={()=>jump(item)}>Jump</Button><Button onClick={()=>change(item.id,'resolve')}>{item.resolved?'Reopen':'Resolve'}</Button>
      <Button onClick={()=>change(item.id,'delete')}>Delete note</Button></article>)}
  </Disclosure>;
}
export function ScriptPageControls({layout,update}){
  return <Disclosure title="Headers & footers">
    <label>Header text <input value={layout.headerText??''} maxLength={200} onChange={e=>update({headerText:e.target.value})}/></label>
    <label>Footer text <input value={layout.footerText??''} maxLength={200} onChange={e=>update({footerText:e.target.value})}/></label>
    <label>Page numbers <select aria-label="Page numbers" value={layout.showPageNumbers??'none'} onChange={e=>update({showPageNumbers:e.target.value})}>
      <option value="none">None</option><option value="bottom-center">Bottom center</option><option value="bottom-right">Bottom right</option>
    </select></label>
  </Disclosure>;
}
export function ScriptSpacing({format,apply}){
  return <Disclosure title="Spacing">
    <Precision label="Line Height" min={1} max={2.5} step={.05} value={format.lineHeight??1.5} onChange={value=>apply('lineHeight',String(value))}/>
    <Precision label="Paragraph spacing before" min={0} max={96} value={format.before??0} onChange={value=>apply('marginTop',value+'px')}/>
    <Precision label="Paragraph spacing after" min={0} max={96} value={format.after??0} onChange={value=>apply('marginBottom',value+'px')}/>
  </Disclosure>;
}

