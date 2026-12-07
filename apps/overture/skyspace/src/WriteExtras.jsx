import React, {useEffect, useRef, useState} from 'react';
import {safeLink} from './nativeFiles.js';

const escape = value => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
export const pageBreak = '<hr class="write-page-break" contenteditable="false" aria-label="Page break"><p><br></p>';

export function insertTable(rows,columns) {
  const row = '<tr>' + '<td><br></td>'.repeat(columns) + '</tr>';
  return '<table class="write-table"><tbody>' + row.repeat(rows) + '</tbody></table><p><br></p>';
}
export function imageHTML(file) {
  return new Promise((resolve,reject) => {
    if (!['image/png','image/jpeg','image/gif','image/webp'].includes(file.type) || file.size > 800 * 1024) {
      reject(new Error('Choose a PNG, JPEG, GIF, or WebP image 800 KB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve('<img class="write-image" src="' + reader.result + '" alt="' + escape(file.name.replace(/\.[^.]+$/,'')) + '"><p><br></p>');
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(file);
  });
}

export function matchingRanges(root, search) {
  if (!search) return [];
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu');
  const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const groups = [];
  let last = null;
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (parent.closest('[contenteditable="false"]')) continue;
    const block = parent.closest('p,div,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre') ?? root;
    if (block !== last) groups.push({nodes:[],text:''});
    const group = groups.at(-1);
    group.nodes.push({node,start:group.text.length,stop:group.text.length+node.length});
    group.text += node.data;
    last = block;
  }
  return groups.flatMap(({nodes,text})=>Array.from(text.matchAll(pattern), match=>{
    const start = nodes.find(item => item.stop > match.index);
    const stop = match.index + match[0].length;
    const end = nodes.find(item => item.stop >= stop);
    const range = document.createRange();
    range.setStart(start.node,match.index-start.start);
    range.setEnd(end.node,stop-end.start);
    return range;
  }));
}

export function InsertDialog({mode,onClose,onInsert}) {
  const dialog = useRef(null);
  const [error,setError] = useState('');
  useEffect(()=> { dialog.current.showModal(); },[]);
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (mode === 'link') {
      const url = safeLink(String(values.get('url')));
      if (!url) { setError('Enter an HTTP, HTTPS, or mailto link.'); return; }
      dialog.current.close();
      onInsert({url,text:String(values.get('text') ?? '').trim()});
    } else {
      dialog.current.close();
      onInsert({rows:Number(values.get('rows')),columns:Number(values.get('columns'))});
    }
  }
  return <dialog ref={dialog} className="write-dialog" aria-label={mode === 'link' ? 'Insert link' : 'Insert table'} onCancel={onClose}>
    <form onSubmit={submit}>
      <h2>{mode === 'link' ? 'Insert link' : 'Insert table'}</h2>
      {mode === 'link' ? <>
        <label>Link URL<input name="url" type="text" required autoFocus placeholder="https://example.com" /></label>
        <label>Display text<input name="text" type="text" placeholder="Use selected text or URL" /></label>
      </> : <>
        <label>Rows<input name="rows" type="number" required min="1" max="12" defaultValue="3" autoFocus /></label>
        <label>Columns<input name="columns" type="number" required min="1" max="8" defaultValue="3" /></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="dialog-actions"><button className="soft-button" type="button" onClick={onClose}>Cancel</button><button className="primary">Insert</button></div>
    </form>
  </dialog>;
}
export function linkHTML(url,text) {
  return '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(text) + '</a>';
}

