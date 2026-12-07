import React,{createContext,useContext,useEffect,useState} from 'react';
import {isCommandShortcut} from './commandRegistry.js';
import {Button,IconButton,RichTooltip,Segments} from './SkyspaceUI.jsx';

const Shell = createContext(null);
export const useInspector = () => useContext(Shell);
export function EditorShell({children,kind}) {
  const [open,setOpen] = useState(()=>!window.matchMedia('(max-width: 800px)').matches);
  const [focus,setFocus] = useState(false);
  useEffect(()=>{
    function key(e) {
      if (e.defaultPrevented || document.querySelector('dialog[open],.present-overlay,.script-wheel')) return;
      if (isCommandShortcut(e,'inspector')) {
        e.preventDefault(); setOpen(value=>!value);
      } else if (isCommandShortcut(e,'focus-mode')) {
        e.preventDefault(); setFocus(value=>!value);
      } else if (e.key==='Escape') {
        if (focus) setFocus(false);
        else if (window.matchMedia('(max-width: 800px)').matches) setOpen(false);
      }
    }
    const show=()=>setOpen(true);
    window.addEventListener('keydown',key);window.addEventListener('skyspace-open-inspector',show);
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('skyspace-open-inspector',show);};
  },[focus]);
  return <Shell.Provider value={{open,setOpen,focus,setFocus}}>
    <div className="sky-editor-shell" data-kind={kind} data-inspector={open} data-focus={focus}>
      {children}
      <RichTooltip/>
      {focus && <Button className="sky-exit-focus" onClick={()=>setFocus(false)}>Exit Focus · Esc</Button>}
    </div>
  </Shell.Provider>;
}
export function InspectorTabs({options,value,onChange,label}) {
  const {setOpen}=useInspector();
  return <Segments label={label+' tabs'} options={options} value={value} onChange={tab=>{onChange(tab);setOpen(true);}}/>;
}

export function InspectorPanel({children,title,compactTabs,label='Inspector'}) {
  const {open,setOpen} = useInspector();
  return <><button type="button" aria-label="Dismiss inspector drawer" className="sky-drawer-backdrop" hidden={!open} onClick={()=>setOpen(false)}/><aside className="sky-inspector" aria-label={label} hidden={!open}>
    <header><strong>{title}</strong><IconButton compact icon="close" label="Close inspector" onClick={()=>setOpen(false)}/></header>
    {compactTabs && <div className="sky-drawer-tabs"><InspectorTabs {...compactTabs}/></div>}
    {children}
  </aside></>;
}

