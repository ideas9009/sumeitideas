import {currentSheet,extent} from './gridModel.js';
import React,{useState} from 'react';
import {columns,createFile,populateGrid,rowCount} from './data.js';
import {cellValue} from './formulas.js';
import {fileUrl,useWorkspace} from './workspace.js';
import {flushFile} from './workspaceStore.js';

function useCreateOutput() {
  const {mutate} = useWorkspace();
  const [error,setError] = useState('');
  async function create(kind,title,content) {
    const file={...createFile(kind),title};
    const output=kind==='grid'?populateGrid(file,content):{...file,content};
    if (mutate(files => [...files,output])&&await flushFile(output.id)) window.location.assign(fileUrl(output.id));
    else setError('Storage is full. The new file could not be saved.');
  }
  return [create,error];
}

export function OutlineDeck({file}) {
  const [level,setLevel] = useState(2);
  const [notes,setNotes] = useState(false);
  const [create,error] = useCreateOutput();
  function generate() {
    const template = document.createElement('template');
    template.innerHTML = file.content;
    const slides = [];
    let title = file.title;
    let lines = [];
    let hasHeading = false;
    function flush() {
      const body = lines.join('\n').trim();
      if (hasHeading || body) slides.push({theme:'ink',title,body:notes ? '' : body,notes:notes ? body : ''});
      lines = [];
    }
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) { lines.push(node.textContent);return; }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (/^H[1-6]$/.test(node.tagName) && Number(node.tagName[1]) <= level) {
        flush();title = node.textContent.trim() || file.title;hasHeading = true;return;
      }
      if (node.matches('script,style,[contenteditable=false],img')) return;
      if (node.matches('br')) {lines.push('');return;}
      if (!node.querySelector('h1,h2,h3,h4,h5,h6,p,div,li,tr,br')) {lines.push(node.textContent);return;}
      Array.from(node.childNodes).forEach(visit);
    }
    Array.from(template.content.childNodes).forEach(visit);
    flush();
    create('deck',file.title+' — outline',slides.length ? slides : [{title:file.title,body:'',theme:'ink'}]);
  }
  return <div className="write-toolbar suite-operation"><button className="soft-button" onClick={generate}>Create slides from headings</button>
    <details><summary>Advanced outline settings</summary><label>Split at headings <select value={level} onChange={e => setLevel(Number(e.target.value))}><option value={1}>Level 1</option><option value={2}>Levels 1–2</option><option value={3}>Levels 1–3</option></select></label>
    <label><input type="checkbox" checked={notes} onChange={e => setNotes(e.target.checked)}/> Put section text in speaker notes</label></details>{error && <span role="status">{error}</span>}</div>;
}

export function SummarizeGrid({file}) {
  const [group,setGroup] = useState('');
  const [measure,setMeasure] = useState('');
  const [method,setMethod] = useState('Count');
  const [skipBlank,setSkipBlank] = useState(true);
  const [create,error] = useCreateOutput();
  const {content,formatting}=currentSheet(file);
  const value = (col,row) => String(cellValue(content,col+row,formatting) ?? '').trim();
  const size=extent({content,formatting},0,0);
  const fields = columns.slice(0,size.cols).filter(col => value(col,1));
  const by = fields.includes(group) ? group : fields[0];
  const metric = fields.includes(measure) ? measure : fields.find(col => col !== by) ?? by;
  const groups = new Map();
  for (let row=2; row<=size.rows && by; row++) {
    if (!fields.some(col => content[col+row])) continue;
    const category = value(by,row);
    if (!category && skipBlank) continue;
    const key = category || '(blank)';
    const stats = groups.get(key) ?? {count:0,sum:0,numeric:0};
    stats.count++;
    const raw = value(metric,row);
    if (raw && formatting?.[metric+row]?.numFormat!=='Plain Text Lock' && Number.isFinite(Number(raw))) {stats.sum += Number(raw);stats.numeric++;}
    groups.set(key,stats);
  }
  function generate() {
    const content = {A1:value(by,1),B1:method === 'Count' ? 'Row count' : method+' · '+value(metric,1)};
    let row = 2;
    for (const [key,stats] of groups) {
      // A leading equals sign in a group label must stay literal in the output.
      content['A'+row] = key.startsWith('=') ? ' '+key : key;
      content['B'+row] = method === 'Count' ? String(stats.count) : stats.numeric ? String(method === 'Sum' ? stats.sum : stats.sum/stats.numeric) : '';
      row++;
    }
    create('grid',file.title+' — summary',content);
  }
  const options = fields.map(col => <option value={col} key={col}>{col} · {value(col,1)}</option>);
  return <div className="write-toolbar suite-operation"><label>Group by <select value={by ?? ''} onChange={e => setGroup(e.target.value)}>{options}</select></label>
    <button className="soft-button" disabled={!groups.size} onClick={generate}>Create summary sheet</button>
    <details><summary>Advanced summary settings</summary><label>Calculation <select value={method} onChange={e => setMethod(e.target.value)}>{['Count','Sum','Average'].map(v => <option key={v}>{v}</option>)}</select></label>
    {method !== 'Count' && <label>Value column <select value={metric ?? ''} onChange={e => setMeasure(e.target.value)}>{options}</select></label>}
    <label><input type="checkbox" checked={skipBlank} onChange={e => setSkipBlank(e.target.checked)}/> Skip empty groups</label></details>{error && <span role="status">{error}</span>}</div>;
}

export function ArrangeObjects({objects,apply}) {
  const [cols,setCols] = useState(0);
  const [margin,setMargin] = useState(32);
  const [gap,setGap] = useState(16);
  const [keepTitle,setKeepTitle] = useState(false);
  const title = objects.find(item => item.type === 'text');
  const items = objects.filter(item => !keepTitle || item !== title);
  const across = Math.min(items.length,cols || Math.ceil(Math.sqrt(items.length)));
  const down = Math.ceil(items.length/across);
  const top = keepTitle && title ? Math.max(margin,title.y+title.h+gap) : margin;
  const w = Math.floor((960-2*margin-(across-1)*gap)/across);
  const h = Math.floor((540-top-margin-(down-1)*gap)/down);
  const fits = items.length > 0 && w >= 50 && h >= 32;
  function arrange() {
    const boxes = new Map(items.map((item,i) => [item.id,{...item,x:margin+(i%across)*(w+gap),y:top+Math.floor(i/across)*(h+gap),w,h}]));
    apply(objects.map(item => boxes.get(item.id) ?? item));
  }
  return <div className="write-toolbar suite-operation"><button className="soft-button" disabled={!fits} onClick={arrange}>Arrange objects evenly</button>
    <details><summary>Advanced layout settings</summary><label>Columns <select value={cols} onChange={e => setCols(Number(e.target.value))}>{[0,1,2,3,4,5,6].map(v => <option key={v} value={v}>{v || 'Automatic'}</option>)}</select></label>
    <label>Margin <input type="range" min="0" max="80" value={margin} onChange={e => setMargin(Number(e.target.value))}/>{margin} px</label>
    <label>Gap <input type="range" min="0" max="48" value={gap} onChange={e => setGap(Number(e.target.value))}/>{gap} px</label>
    <label><input type="checkbox" checked={keepTitle} onChange={e => setKeepTitle(e.target.checked)}/> Reserve space for the first text box</label>
    {!fits && <span>Choose more columns, reduce spacing, or free up space.</span>}</details></div>;
}
