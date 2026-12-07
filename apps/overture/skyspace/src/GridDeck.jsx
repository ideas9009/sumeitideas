import {currentSheet,extent} from './gridModel.js';
import React,{useState} from 'react';
import {columns,rowCount,createFile} from './data.js';
import {cellValue} from './formulas.js';
import {fileUrl,useWorkspace} from './workspace.js';
import {flushFile} from './workspaceStore.js';

export function GridDeck({file}) {
  const {mutate} = useWorkspace();
  const {content,formatting}=currentSheet(file);
  const size=extent({content,formatting},0,0);
  const fields = columns.slice(0,size.cols).filter(col => String(cellValue(content,col+'1',formatting) ?? '').trim());
  const rows = Array.from({length:Math.max(0,size.rows-1)},(_,i) => i+2).filter(row => fields.some(col => content[col+row]));
  const [title,setTitle] = useState('');
  const [error,setError] = useState('');
  const selected = fields.includes(title) ? title : fields[0];
  const value = (col,row) => String(cellValue(content,col+row,formatting) ?? '');
  async function generate() {
    const deck = createFile('deck');
    deck.title = file.title + ' — slides';
    deck.content = rows.map(row => ({
      theme:'ink', title:value(selected,row) || 'Row '+row,
      body:fields.filter(col => col !== selected && value(col,row)).map(col => value(col,1)+' · '+value(col,row)).join('\n'),
    }));
    if (mutate(files => [...files,deck])&&await flushFile(deck.id)) window.location.assign(fileUrl(deck.id));
    else setError('Storage is full. The presentation could not be saved.');
  }
  return <div className="write-toolbar">
    <label>Slide title column <select value={selected ?? ''} disabled={!fields.length} onChange={event => setTitle(event.target.value)}>
      {fields.map(col => <option key={col} value={col}>{col} · {value(col,1)}</option>)}</select></label>
    <button className="soft-button" disabled={!rows.length} onClick={generate}>Create Stage deck ({rows.length} slides)</button>
    <small>{error || 'Row 1 supplies field names. Each populated row becomes a slide.'}</small>
  </div>;
}
