import {useEffect,useRef,useState} from 'react';
import {isCommandShortcut} from './commandRegistry.js';
import {historyPatch,historyValue} from './fileHistory.js';

export function useFileHistory(file,onChange){
  const history=useRef({past:[],future:[],current:file});
  const [counts,setCounts]=useState([0,0]);
  function updateCounts() {
    setCounts([history.current.past.length,history.current.future.length]);
  }
  useEffect(()=>{
    if(history.current.current===file)return;
    // External revisions invalidate edits against an older snapshot.
    history.current={past:[],future:[],current:file};
    updateCounts();
  },[file]);

  function change(value,{nativeText=false,origin='user'}={}){
    let entry;
    const accepted=onChange(latest=>{
      if(latest!==history.current.current||origin==='import'||origin.startsWith('remote:')){
        history.current={past:[],future:[],current:latest};
        updateCounts();
      }
      const patch=typeof value==='function'?value(latest):value;
      if(origin==='user')entry=historyPatch(latest,patch,nativeText);
      return patch;
    },{origin});
    if(entry){
      history.current.past=[...history.current.past.slice(-49),entry];
      history.current.future=[];
      updateCounts();
    }
    return accepted;
  }
  function recognize(next) {history.current.current=next;}
  function step(redo){
    const {past,future}=history.current;
    const from=redo?future:past,to=redo?past:future;
    if(!from.length)return;
    const entry=from.at(-1);
    const recognized=history.current.current;
    let applied=false;
    onChange(latest=>{
      if(latest!==recognized){
        history.current={past:[],future:[],current:latest};
        return null;
      }
      applied=true;
      return historyValue(latest,entry,redo);
    },{origin:'undo'});
    if(applied){from.pop();to.push(entry);}
    updateCounts();
  }
  useEffect(()=>{
    function key(event){
      if(event.target.closest?.('input,textarea,select,dialog,[contenteditable],.present-overlay,.script-wheel'))return;
      const redo=isCommandShortcut(event,'redo');
      if(!redo&&!isCommandShortcut(event,'undo'))return;
      event.preventDefault();step(redo);
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[onChange,file.id]);
  return {change,recognize,undo:()=>step(false),redo:()=>step(true),canUndo:counts[0]>0,canRedo:counts[1]>0};
}

