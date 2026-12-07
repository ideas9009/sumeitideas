import {useEffect,useRef,useState} from 'react';
import {cloudError,cloudRequest} from './cloudApi.js';
import {persistCloudDraft,readCloudDraft} from './cloudDrafts.js';
import {mergeCloudDocuments,sameCloudValue} from './cloudMerge.js';
import {nativeExtensions,parseNativeFile,serializeFile} from './nativeFiles.js';

const writable=role=>role==='owner'||role==='edit';
export const encodeCloudFile=(file,id=file.id)=>JSON.parse(serializeFile({...file,id}));
const sanitize=document=>parseNativeFile(JSON.stringify(document),'shared'+(nativeExtensions[document?.kind]??''));
const equivalent=(a,b)=>sameCloudValue({...a,updated:null},{...b,updated:null});

export function useCloudDocument(id,session){
  const [view,setView]=useState({status:'Loading shared file…'});
  const engine=useRef(null);
  useEffect(()=>{
    const account=session.account.id;
    let stopped=false,busy=false,blocked=false,pending=false,first=true,failed=0,started=false;
    let timer,journal,controller,base,file,metadata,revision,role,recovery,status='Loading shared file…',error='';
    const path='/files/'+encodeURIComponent(id);
    function publish(){
      if(!stopped)setView({file,metadata,role,status,error,recovery,pending,blocked});
    }
    function storeDraft(){
      clearTimeout(journal);
      if(!file||!base)return;
      const record=pending||recovery?{base,revision,document:encodeCloudFile(recovery??file),conflict:Boolean(recovery)}:null;
      void persistCloudDraft(account,id,record).catch(()=>{
        if(record&&!stopped){error='The browser could not save the offline draft. Download a copy to keep these edits.';publish();}
      });
    }
    function delaySave(){
      clearTimeout(journal);
      journal=setTimeout(storeDraft,250);
    }
    function schedule(delay){
      clearTimeout(timer);
      if(!stopped&&!blocked)timer=setTimeout(()=>void sync(),delay);
    }
    function reconcile(before,local,remote){
      const merged=mergeCloudDocuments(before,local,remote);
      if(merged.conflicts.length){
        recovery=sanitize(local);
        pending=false;
        status='Conflicting edits preserved as a separate draft';
        return sanitize(remote);
      }
      const comparable=encodeCloudFile(sanitize(merged.document));
      pending=!equivalent(comparable,remote);
      return pending?sanitize(merged.document):sanitize(remote);
    }
    function applySnapshot(result,sent,previousBase){
      if(!result?.meta||!result?.document||!Number.isInteger(result.rev))throw Error('cloud_unavailable');
      const clean=sanitize(result.document);
      const remote=encodeCloudFile(clean);
      const before=encodeCloudFile(file??clean);
      base=remote;
      revision=result.rev;
      metadata=result.meta;
      role=metadata.role;
      if(!writable(role)&&pending){
        recovery=file;
        pending=false;
        file=clean;
      }else if(sent){
        if(!equivalent(before,sent))file=reconcile(sent,before,remote);
        else{
          pending=false;
          if(!equivalent(before,remote))file=clean;
        }
      }else if(pending&&previousBase){
        if(!equivalent(before,remote))file=reconcile(previousBase,before,remote);
        else pending=false;
      }else{pending=false;file=clean;}
      storeDraft();
    }
    async function sync(){
      if(stopped||busy||blocked)return;
      busy=true;
      clearTimeout(timer);
      const abort=new AbortController();
      controller=abort;
      const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(12000)]);
      try{
        if(first){
          first=false;
          const saved=await readCloudDraft(account,id).catch(()=>null);
          if(stopped)return;
          if(saved?.document&&saved.base&&Number.isInteger(saved.revision)){
            base=saved.base;revision=saved.revision;
            file=sanitize(saved.document);
            if(saved.conflict)recovery=file;
            else pending=true;
          }
        }
        const previous=base;
        if(started&&pending&&writable(role)&&!recovery){
          const sent=encodeCloudFile(file);
          status='Saving shared changes…';
          publish();
          const response=await cloudRequest(path,{
            method:'PUT',csrf:session.csrf,data:{baseRev:revision,document:sent},signal,conflict:true,
          });
          if(stopped)return;
          applySnapshot(response,response.conflict?null:sent,previous);
        }else{
          const response=await cloudRequest(path+(started&&revision?'?after='+revision:''),{signal});
          if(stopped)return;
          if(response.document)applySnapshot(response,null,previous);
          else if(response.role){
            role=response.role;
            if(!writable(role)&&pending){
              recovery=file;
              file=sanitize(base);
              pending=false;
              storeDraft();
            }
          }
        }
        started=true;
        failed=0;error='';
        status=recovery?'Your separate draft is ready to download'
          :pending?'Saving shared changes…':writable(role)?'Shared changes saved':'View only · Live updates';
      }catch(failure){
        if(stopped)return;
        const sizeBlocked=failure.status===413;
        blocked=[401,403,404].includes(failure.status);
        failed++;
        if((blocked||sizeBlocked)&&pending){
          recovery=file;
          pending=false;
          if(base)file=sanitize(base);
          role=failure.status===403?'view':role;
          storeDraft();
        }
        if(blocked){
          role=undefined;
          file=undefined;
        }
        error=cloudError(failure);
        status=blocked?'Shared access unavailable':sizeBlocked?'Unsynced changes preserved as a separate draft':'Offline · Retrying connection';
      }finally{
        busy=false;
        if(!stopped){
          publish();
          const pause=failed?Math.min(30000,1500*2**Math.min(failed,4)):pending&&!recovery?350:document.visibilityState==='visible'?2000:10000;
          schedule(pause);
        }
      }
    }
    function change(patch){
      if(stopped||blocked||!file||!writable(role)||recovery)return false;
      const value=typeof patch==='function'?patch(file):patch;
      if(!value||Object.entries(value).every(([key,next])=>Object.is(file[key],next)))return true;
      file={...file,...value,updated:new Date().toISOString()};
      pending=true;status='Saving shared changes…';
      publish();
      delaySave();
      schedule(550);
      return true;
    }
    function discardRecovery(){
      recovery=null;
      if(!blocked)status=writable(role)?'Shared changes saved':'View only · Live updates';
      if(base)void persistCloudDraft(account,id,null).catch(()=>{});
      publish();
    }
    function resume(){
      if(document.visibilityState!=='hidden')schedule(0);
    }
    engine.current={change,current:()=>file,discardRecovery};
    void sync();
    window.addEventListener('focus',resume);
    window.addEventListener('online',resume);
    window.addEventListener('pagehide',storeDraft);
    document.addEventListener('visibilitychange',resume);
    return ()=>{
      if(pending||recovery)storeDraft();
      stopped=true;
      engine.current=null;
      controller?.abort();
      window.removeEventListener('focus',resume);
      window.removeEventListener('online',resume);
      window.removeEventListener('pagehide',storeDraft);
      document.removeEventListener('visibilitychange',resume);
      clearTimeout(timer);
      clearTimeout(journal);
    };
  },[id,session]);
  return {...view,change:patch=>engine.current?.change(patch),current:()=>engine.current?.current(),
    discardRecovery:()=>engine.current?.discardRecovery()};
}
