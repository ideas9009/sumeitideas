import {useSyncExternalStore} from 'react';
import {mutateFiles,setting,subscribeWorkspace,workspaceSnapshot} from './workspaceStore.js';

function changeFile(id,changes,options) {
  return mutateFiles(items=>items.map(file=>{
    if(file.id!==id)return file;
    const patch=typeof changes==='function'?changes(file):changes;
    if(!patch||Object.entries(patch).every(([key,value])=>Object.is(value,file[key])))return file;
    return {...file,...patch,updated:new Date().toISOString()};
  }),options);
}

export function useWorkspace() {
  const workspace=useSyncExternalStore(subscribeWorkspace,workspaceSnapshot);
  return {...workspace,mutate:mutateFiles,changeFile};
}

export function useWorkspaceSetting(key) {
  return useSyncExternalStore(subscribeWorkspace,()=>setting(key));
}

export function fileUrl(id) {
  return '?file='+encodeURIComponent(id);
}

