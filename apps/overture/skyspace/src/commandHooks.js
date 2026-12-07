import {useEffect} from 'react';
import {commandEvent} from './commandRegistry.js';
export function useCommandTab(setTab,prepare){
  useEffect(()=>{
    if(!setTab)return;
    const open=e=>{setTab(e.detail.tab);prepare?.(e.detail.target);};
    window.addEventListener(commandEvent,open);
    return ()=>window.removeEventListener(commandEvent,open);
  },[setTab,prepare]);
}

