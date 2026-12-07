import React,{useEffect,useState} from 'react';
import {ShareDialog} from './CloudFiles.jsx';
import {useCloudAccount} from './useCloudAccount.js';
import {useCloudDocument} from './useCloudDocument.js';
import {exportFile} from './nativeFiles.js';
import {viewOnlyHTML} from './exporters.js';
import {Editor} from './Editors.jsx';
import {EditorShell} from './InspectorPanel.jsx';
import {Button} from './SkyspaceUI.jsx';
import {flushFile,mutateFiles} from './workspaceStore.js';

function CloudDocument({id,session}){
  const state=useCloudDocument(id,session);
  const {file,role,recovery,status,error,blocked}=state;
  const [savingCopy,setSavingCopy]=useState(false);
  const [copyError,setCopyError]=useState('');
  useEffect(()=>{
    document.title=file?file.title+' | Shared Skyspace':'Shared file | Skyspace';
  },[file?.title]);

  async function saveCopy(){
    setSavingCopy(true);
    setCopyError('');
    const id=crypto.randomUUID();
    const now=new Date().toISOString();
    const copy={...recovery,id,title:recovery.title+' (conflicted copy from this browser)',created:now,updated:now};
    if(mutateFiles(files=>[copy,...files])&&await flushFile(id)){
      state.discardRecovery();
    }else setCopyError('The local copy could not be saved. Download your draft to keep it.');
    setSavingCopy(false);
  }
  const canWrite=(role==='owner'||role==='edit')&&!recovery;
  return <main className="dedicated-editor" data-app={file?.kind}>
    {!file?<section className="cloud-preview"><h1>Shared file</h1><p>{status}</p><a href="./">Back to Skyspace</a></section>
    :canWrite?<EditorShell key={file.id} kind={file.kind}>
      <Editor file={file} onChange={state.change} readCurrent={state.current} storageError={Boolean(error)} cloud/>
    </EditorShell>:<CloudPreview file={file} recovery={Boolean(recovery)}/>}
    <aside className="cloud-bar" aria-label="Shared file controls">
      <span role="status">{status}</span>
      {role==='owner'&&file&&<ShareDialog file={file} cloud session={session}/>}
      {error&&<span role="alert">{error}</span>}
      {blocked&&<Button onClick={()=>location.reload()}>Reload</Button>}
      {recovery&&<>
        <Button onClick={()=>exportFile(recovery)}>Download my draft</Button>
        <Button disabled={savingCopy} onClick={()=>void saveCopy()}>Save draft as local copy</Button>
      </>}
      {copyError&&<span role="alert">{copyError}</span>}
    </aside>
  </main>;
}

function CloudPreview({file,recovery}){
  return <article className="cloud-preview">
    <a href="./">Back to Skyspace</a>
    <h1>{file.title}</h1>
    <p>{recovery?'Latest shared version':'View only'}</p>
    <Button onClick={()=>exportFile(file)}>Download file</Button>
    <iframe title={file.title} sandbox="" srcDoc={viewOnlyHTML(file)}/>
  </article>;
}

export function CloudPage({id}){
  const {session,unavailable}=useCloudAccount();
  if(session?.account)return <CloudDocument key={session.account.id+':'+id} id={id} session={session}/>;
  return <main className="dedicated-editor"><section className="cloud-preview">
    <h1>Shared file</h1>
    <p role="status">{unavailable?'The account service is unavailable.':session===undefined?'Checking your sign-in…':'Sign in from Skyspace to open this file.'}</p>
    <a href="./">Open Skyspace</a>
  </section></main>;
}
