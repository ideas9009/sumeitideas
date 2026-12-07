import {commandsFor,dispatchCommand,formatShortcut,isCommandShortcut} from './commandRegistry.js';
import {IconButton} from './SkyspaceUI.jsx';
import {useInspector} from './InspectorPanel.jsx';
import {useWorkspaceSetting} from './workspace.js';
import {checkpointPrefix} from './storageMigration.js';
import {flushFile,updateSetting} from './workspaceStore.js';
import {editableFields} from './fileHistory.js';
import React,{useEffect,useRef,useState} from 'react';

function capture(file) {
  return Object.fromEntries(editableFields[file.kind].filter(key => file[key] !== undefined).map(key => [key,file[key]]));
}

function visibleLabel(node){
  const explicit=node.getAttribute('aria-label');
  if(explicit)return explicit;
  const source=node.labels?.[0]??node;
  const copy=source.cloneNode(true);
  copy.querySelectorAll('[aria-hidden=true],svg,input,select,textarea').forEach(part=>part.remove());
  return copy.textContent.trim()||node.title||'';
}
export function SuiteTools({file,onChange,showButtonLabels}) {
  const dialog = useRef(null);
  const opener = useRef(null);
  const shell=useInspector();
  const commands=commandsFor(file.kind);
  const [query,setQuery] = useState('');
  const [name,setName] = useState('');
  const [notice,setNotice] = useState('');
  const key=checkpointPrefix+file.id;
  const versions=useWorkspaceSetting(key);
  function open() {
    if (dialog.current.open || document.querySelector('dialog[open],.present-overlay')) return;
    setQuery(''); setNotice('');
    dialog.current.showModal();
  }
  useEffect(() => {
    function shortcut(event) {
      if (isCommandShortcut(event,'tools')&&!document.querySelector('dialog[open],.script-wheel,.present-overlay')) {
        event.preventDefault(); opener.current?.click();
      }
    }
    window.addEventListener('keydown',shortcut);
    return () => window.removeEventListener('keydown',shortcut);
  },[]);
  function save(label) {
    return updateSetting(key,items=>[{id:crypto.randomUUID(),label,date:new Date().toISOString(),data:capture(file)},...items].slice(0,8));
  }
  async function restore(version) {
    if(!await save('Before restoring '+version.label)){setNotice('Could not back up the current version.');return;}
    const patch=Object.fromEntries(editableFields[file.kind].map(field=>[field,version.data[field]]));
    if(onChange(patch)===false||!await flushFile(file.id)){setNotice('Could not save the restored version.');return;}
    dialog.current.close();
  }
  const matches = commands.filter(({label})=>label.toLowerCase().includes(query.trim().toLowerCase()));
  function activate(item) {
    if (!item) return;
    dialog.current.close();
    const {label,tab,target}=item;
    if(label==='Toggle inspector'){shell.setOpen(value=>!value);return;}
    if(label==='Focus mode'){shell.setFocus(value=>!value);return;}
    if(label==='Copy file text'||label==='Export file'){
      const trigger=label==='Copy file text'?'More file actions':'Export';
      const menu=opener.current.closest('header').querySelector('summary[aria-label="'+trigger+'"]');
      if(menu&&!menu.closest('details').open)menu.click();
      if(label==='Export file')return;
    }
    if(tab){shell.setOpen(true);dispatchCommand(tab,target);}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const scope=opener.current.closest('section');
      const nodes=[...scope.querySelectorAll('button,select,input,textarea,summary')];
      const node=nodes.find(node=>{
        const label=visibleLabel(node);
        return (label===target||label.startsWith(target+' ('))&&!node.disabled&&node.getAttribute('aria-disabled')!=='true'&&node.getClientRects().length;
      });
      if(!node)return;
      node.focus();
      if(node.tagName==='BUTTON'||node.type==='color')node.click();
    }));
  }
  return <><IconButton ref={opener} command="tools" icon="tools" showLabel={showButtonLabels} onClick={open}/>
    <dialog ref={dialog} className="suite-dialog" aria-label="Workspace tools">
      <div className="suite-dialog-head"><strong>Tools</strong><button type="button" onClick={() => dialog.current.close()}>Close</button></div>
      <label>Find a command<input autoFocus type="search" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {if(event.key === 'Enter') activate(matches[0]);}} /></label>
      <div className="suite-matches">{matches.map(item => <button type="button" key={item.id} onClick={() => activate(item)}>{item.label} {formatShortcut(item)&&<kbd>{formatShortcut(item)}</kbd>}</button>)}{!matches.length && <span>No matching commands.</span>}</div>
      <details><summary>Restore points</summary><p>Keep up to eight versions of this file on this device.</p>
        <form onSubmit={async event=>{event.preventDefault();if(!name.trim())return;if(await save(name.trim())){setName('');setNotice('Restore point saved.');}else setNotice('Could not save this restore point. Browser storage may be full.');}}>
          <label>Version name<input value={name} maxLength={80} onChange={event => setName(event.target.value)}/></label>
          <button type="submit" disabled={!name.trim()}>Save restore point</button></form>
        {versions.map(version => <p key={version.id}>{version.label} · {new Date(version.date).toLocaleString()} <button type="button" onClick={() => restore(version)}>Restore</button></p>)}
      </details><span role="status">{notice}</span>
    </dialog></>;
}

