import './account.css';
import React,{useEffect,useRef,useState} from 'react';
import {accountMessages,accountSyncKey,normalizeApiOrigin,storeSelection,syncPreference} from './accountModel.js';
import {commandFor} from './commandRegistry.js';
import {LegalDraft} from './LegalDrafts.jsx';
import {Button} from './SkyspaceUI.jsx';
import {useWorkspaceSetting} from './workspace.js';
import {updateSetting} from './workspaceStore.js';

const api=normalizeApiOrigin(import.meta.env.VITE_SKYSPACE_API_ORIGIN,import.meta.env.DEV);
const providers={google:'Google',microsoft:'Microsoft'};

async function request(path,{method='GET',csrf,data,signal=AbortSignal.timeout(12000)}={}){
  if(!api)throw Error('offline');
  const headers={};
  if(csrf)headers['X-CSRF-Token']=csrf;
  if(data)headers['Content-Type']='application/json';
  const response=await fetch(api+path,{
    method,headers,credentials:'include',cache:'no-store',redirect:'error',signal,
    body:data?JSON.stringify(data):undefined,
  });
  if(!response.ok){
    const payload=await response.json().catch(()=>({}));
    throw Error(payload.error??'unavailable');
  }
  if(response.status!==204)return response.json();
}

function ProviderMark({provider}){
  if(provider==='microsoft')return <svg width="18" height="18" viewBox="0 0 23 23" aria-hidden="true">
    <path fill="#f25022" d="M0 0h11v11H0z"/><path fill="#7fba00" d="M12 0h11v11H12z"/>
    <path fill="#00a4ef" d="M0 12h11v11H0z"/><path fill="#ffb900" d="M12 12h11v11H12z"/>
  </svg>;
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285f4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.8-3.5 6.1-8.6 6.1-14.8z"/>
    <path fill="#34a853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5a12.2 12.2 0 0 1-18.2-6.4H5.9v5.2A20 20 0 0 0 24 44z"/>
    <path fill="#fbbc05" d="M12.7 27.7a12 12 0 0 1 0-7.4v-5.2H5.9a20 20 0 0 0 0 17.8z"/>
    <path fill="#ea4335" d="M24 11.9c3 0 5.6 1 7.7 3l5.8-5.7A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.9 15.1l6.8 5.2A12 12 0 0 1 24 11.9z"/>
  </svg>;
}

const titles={account:'Skyspace account',link:'Link another sign-in',privacy:'Privacy Policy',terms:'Terms',
  sync:'Sync settings',devices:'Devices',delete:'Delete my cloud data',consent:'Choose files for sync'};

export function AccountMenu({files,loading}){
  const [panel,setPanel]=useState(null);
  const [current,setCurrent]=useState(null);
  const [available,setAvailable]=useState([]);
  const [waiting,setWaiting]=useState(false);
  const [message,setMessage]=useState('');
  const [selected,setSelected]=useState([]);
  const [confirmation,setConfirmation]=useState('');
  const dialog=useRef(null);
  const trigger=useRef(null);
  const consentAccount=useRef(null);
  const account=current?.account;
  const preferenceKey=account?accountSyncKey(account.id):'skyspace-sync-signed-out';
  const pref=syncPreference(useWorkspaceSetting(preferenceKey));

  async function refresh(signal){
    if(!api)return;
    try{setCurrent(await request('/me',{signal}));}
    catch(error){if(error.message==='session_required')setCurrent(null);}
  }

  async function loadProviders(){
    setWaiting(true);
    try{
      const result=await request('/auth/providers');
      const names=result.providers.filter(name=>Object.hasOwn(providers,name));
      setAvailable(names);
      if(!names.length)setMessage('Sign-in is unavailable on this test server.');
    }catch{setMessage('Sign-in is unavailable right now. You can keep working offline.');}
    finally{setWaiting(false);}
  }

  useEffect(()=>{
    const abort=new AbortController();
    const url=new URL(window.location.href),result=url.searchParams.get('account');
    if(result){
      url.searchParams.delete('account');
      window.history.replaceState(window.history.state,'',url);
      if(Object.hasOwn(accountMessages,result))setMessage(accountMessages[result]);
      setPanel('account');
      void loadProviders();
    }
    void refresh(AbortSignal.any([abort.signal,AbortSignal.timeout(12000)]));
    const onFocus=()=>{void refresh();};
    window.addEventListener('focus',onFocus);
    window.addEventListener('online',onFocus);
    return ()=>{
      abort.abort();
      window.removeEventListener('focus',onFocus);
      window.removeEventListener('online',onFocus);
    };
  },[]);

  useEffect(()=>{
    if(!account||loading||pref.seen||consentAccount.current===account.id)return;
    consentAccount.current=account.id;
    if(files.length){
      setSelected([]);
      setPanel('consent');
    }else void updateSetting(preferenceKey,value=>storeSelection(value,[],[])).catch(()=>{});
  },[account,files.length,loading,pref.seen,preferenceKey]);

  useEffect(()=>{
    if(panel&&!dialog.current.open)dialog.current.showModal();
    if(!panel&&dialog.current.open)dialog.current.close();
  },[panel]);

  function open(panelName){
    setMessage('');
    setPanel(panelName);
    if(api&&(!account||panelName==='link'))void loadProviders();
  }

  function close(){
    if(panel==='consent'){void saveConsent([]);return;}
    setPanel(null);
    trigger.current?.focus();
  }

  async function saveConsent(ids){
    if(!account)return;
    await act(async()=>{
      const saved=await updateSetting(preferenceKey,value=>storeSelection(value,ids,files.map(file=>file.id)));
      if(!saved)throw Error('consent_storage');
      setPanel('account');
      setMessage(ids.length?'Selection saved on this device. Sync is coming in a later stage.':'Your files are still offline only.');
    });
  }

  async function act(operation){
    setWaiting(true);
    setMessage('');
    try{await operation();}
    catch(error){
      if(error.message==='session_required'){
        setCurrent(null);
        setPanel('account');
      }
      setMessage(Object.hasOwn(accountMessages,error.message)?accountMessages[error.message]:
        error.message==='consent_storage'?'Browser storage could not save your selection. No files were uploaded.':
          'The account service is unavailable right now. Your local files are still on this device.');
    }finally{setWaiting(false);}
  }

  const change=(path,method,data)=>request(path,{method,csrf:current?.csrf,data});
  const returnPath=()=>encodeURIComponent(window.location.pathname);

  function start(provider,link){
    if(!link){
      window.location.assign(api+'/auth/'+provider+'/start?returnPath='+returnPath());
      return;
    }
    void act(async()=>{
      const {url}=await change('/auth/'+provider+'/link?returnPath='+returnPath(),'POST');
      const destination=new URL(url);
      const expected=provider==='google'?'https://accounts.google.com':'https://login.microsoftonline.com';
      if(destination.origin!==expected)throw Error('invalid_redirect');
      window.location.assign(destination.href);
    });
  }

  return <>
    <button ref={trigger} type="button" className="sky-button ghost" data-command="account" aria-haspopup="dialog"
      title={commandFor('account').description} onClick={()=>open('account')}>{account?.displayName||account?.email||(account?'Account':'Sign in')}</button>
    <dialog ref={dialog} className="account-panel" aria-labelledby="skyspace-account-title" onCancel={event=>{event.preventDefault();close();}}>
      <div className="account-panel-header"><h2 id="skyspace-account-title">{titles[panel]??titles.account}</h2>
        <Button tone="ghost" onClick={close}>Close</Button></div>
      {waiting&&<p role="status">Contacting the account service…</p>}
      {message&&<p role="status">{message}</p>}
      {(panel==='account'&&!account||panel==='link')&&<>
        <p>{panel==='link'?'Choose the sign-in you want to add to this account.':'Sign in for optional cloud features. Offline editing is available without an account.'}</p>
        {!api&&<p role="status">Sign-in is unavailable in this offline build.</p>}
        <div className="account-providers">{available.map(provider=><Button key={provider} data-provider={provider}
          className="account-provider" disabled={waiting} onClick={()=>start(provider,panel==='link')}>
          <ProviderMark provider={provider}/>Sign in with {providers[provider]}</Button>)}</div>
        {!!api&&!waiting&&!available.length&&<Button onClick={()=>void loadProviders()}>Retry connection</Button>}
      </>}
      {panel==='account'&&account&&<>
        <p>{account.displayName||account.email||'Signed in'}</p>
        <div className="account-actions">
          <Button onClick={()=>open('sync')}>Sync settings</Button>
          <Button onClick={()=>open('devices')}>Devices</Button>
          <Button onClick={()=>open('link')}>Link another sign-in</Button>
          <Button disabled={waiting} onClick={()=>void act(async()=>{
            await change('/auth/logout','POST');
            setCurrent(null);setMessage('Signed out. Local files remain on this device.');
            void loadProviders();
          })}>Sign out</Button>
          {!!api&&<a href={api+'/me/export'} download rel="noreferrer">Export my cloud data</a>}
          <Button tone="danger" onClick={()=>{setConfirmation('');open('delete');}}>Delete my cloud data</Button>
        </div>
        <h3>Linked sign-ins</h3>
        <ul className="account-identities">{account.identities.map(identity=><li key={identity.provider+identity.subject}>
          {providers[identity.provider]}{identity.email?' · '+identity.email:''}{' '}
          {account.identities.length>1&&<Button tone="ghost" disabled={waiting} onClick={()=>void act(async()=>{
            await change('/me/identities/'+identity.provider,'DELETE',{subject:identity.subject});
            await refresh();
            setMessage('Sign-in unlinked. If you removed the current sign-in, use the remaining one next time.');
          })}>Unlink</Button>}
        </li>)}</ul>
      </>}
      {panel==='consent'&&<>
        <p>Choose which local files you want to sync when it becomes available. All files stay on this device.</p>
        <div className="account-consent">{files.map(file=><label key={file.id}><input type="checkbox" checked={selected.includes(file.id)}
          onChange={event=>{const checked=event.target.checked;setSelected(ids=>checked?[...ids,file.id]:ids.filter(id=>id!==file.id));}}/>{file.title||'Untitled'}</label>)}</div>
        <div className="account-actions"><Button disabled={waiting||!selected.length} onClick={()=>void saveConsent(selected)}>Sync these files</Button>
          <Button disabled={waiting} tone="ghost" onClick={()=>void saveConsent([])}>Keep files offline</Button></div>
      </>}
      {panel==='sync'&&<><ul>
        <li><strong>Offline only</strong> · Default. Files stay in this browser.</li>
        <li><strong>Synced</strong> · Opt in per file. Files will stay on the server until you delete them.</li>
        <li><strong>Live AI session</strong> · Temporary mode planned for later.</li>
      </ul><p>Sync is unavailable in this sign-in preview.</p>
        <label><input type="checkbox" checked={pref.all} disabled={waiting||!account} onChange={event=>{
          const all=event.target.checked;
          void act(async()=>{if(!await updateSetting(preferenceKey,value=>({...syncPreference(value),all})))throw Error('consent_storage');});
        }}/> Sync all my files when syncing is available</label>
        {!!pref.files.length&&<p>{pref.files.length} local files selected for future sync.</p>}
      </>}
      {panel==='devices'&&<p>Device names and revocation will be available with file sync.</p>}
      {panel==='delete'&&<><p>This permanently deletes the cloud account, its linked sign-ins and all data stored for it. Your local files stay in this browser.</p>
        <form onSubmit={event=>{event.preventDefault();if(confirmation!=='DELETE')return;void act(async()=>{
          await change('/me','DELETE',{confirmation});
          setCurrent(null);setPanel('account');setMessage('Cloud data deleted. Local files remain on this device.');
        });}}>
          <label>Type DELETE to confirm <input value={confirmation} onChange={event=>setConfirmation(event.target.value)} autoComplete="off"/></label>
          <Button type="submit" tone="danger" disabled={waiting||confirmation!=='DELETE'}>Delete my cloud data</Button>
        </form></>}
      {(panel==='terms'||panel==='privacy')&&<LegalDraft terms={panel==='terms'}/>}
      {(panel==='account'||panel==='link')&&<div className="account-legal-links">
        <Button tone="ghost" onClick={()=>open('privacy')}>Privacy Policy</Button>
        <Button tone="ghost" onClick={()=>open('terms')}>Terms</Button>
      </div>}
      {panel&&!['account','consent'].includes(panel)&&<Button tone="ghost" onClick={()=>open('account')}>Back to account</Button>}
    </dialog>
  </>;
}
