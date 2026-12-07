import {useEffect,useState} from 'react';
import {cloudApi,cloudAuthChanged,cloudRequest} from './cloudApi.js';

export function useCloudAccount(){
  const [session,setSession]=useState(undefined);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    let closed=false,controller;
    if(!cloudApi){setSession(null);return;}
    async function refresh(){
      controller?.abort();
      const current=new AbortController();
      controller=current;
      try{
        const result=await cloudRequest('/me',{signal:AbortSignal.any([current.signal,AbortSignal.timeout(12000)])});
        if(closed||current.signal.aborted)return;
        setSession(previous=>previous?.csrf===result?.csrf?previous:result);
        setUnavailable(false);
      }catch(error){
        if(closed||current.signal.aborted)return;
        if(error.status===401){setSession(null);setUnavailable(false);}
        else setUnavailable(true);
      }
    }
    function reset(){
      setSession(null);
      void refresh();
    }
    void refresh();
    window.addEventListener('focus',refresh);
    window.addEventListener('online',refresh);
    window.addEventListener(cloudAuthChanged,reset);
    return ()=>{
      closed=true;
      controller?.abort();
      window.removeEventListener('focus',refresh);
      window.removeEventListener('online',refresh);
      window.removeEventListener(cloudAuthChanged,reset);
    };
  },[]);
  return {session,unavailable};
}
