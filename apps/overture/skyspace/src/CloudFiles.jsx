import './cloud-files.css';
import React,{useEffect,useRef,useState} from 'react';
import {cloudError,cloudFileUrl,cloudIdValid,cloudRequest,inviteUrl} from './cloudApi.js';
import {encodeCloudFile} from './useCloudDocument.js';
import {Button} from './SkyspaceUI.jsx';

const permissionLabel={owner:'Owner',edit:'Can edit',view:'Can view'};

export function inviteHint(){
  const link=new URL(location.href);
  const requested=link.searchParams.get('invite');
  const key='skyspace-open-invitation';
  try{
    if(cloudIdValid(requested)){sessionStorage.setItem(key,requested);return requested;}
    return link.searchParams.get('account')==='signed_in'?sessionStorage.getItem(key):null;
  }catch{return cloudIdValid(requested)?requested:null;}
}

function shareEmail(invitation,title){
  const link=new URL(inviteUrl(invitation.id),location.href).href;
  const subject='Skyspace invitation';
  const body='I invited you to “'+title+'” in Skyspace with '+permissionLabel[invitation.role].toLowerCase()+
    ' access. Sign in with the invited Google address and accept the invitation.\n\n'+link;
  return 'mailto:'+encodeURIComponent(invitation.email)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}

export function CloudFiles({session,unavailable}){
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [waiting,setWaiting]=useState(false);
  const [desired]=useState(inviteHint);
  const selected=useRef(null);
  async function load(signal){
    if(!session)return;
    try{
      const next=await cloudRequest('/files',{signal});
      setData(next);
      setError('');
    }catch(cause){if(!signal?.aborted)setError(cloudError(cause));}
  }
  useEffect(()=>{
    setData(null);setError('');
    if(!session)return;
    const abort=new AbortController();
    const refresh=()=>void load(AbortSignal.any([abort.signal,AbortSignal.timeout(12000)]));
    refresh();
    window.addEventListener('focus',refresh);
    return ()=>{abort.abort();window.removeEventListener('focus',refresh);};
  },[session]);
  useEffect(()=>{
    if(!desired||!data?.invitations.some(item=>item.invitationId===desired))return;
    selected.current?.scrollIntoView({block:'nearest',behavior:'instant'});
  },[data,desired]);

  if(!session){
    return desired?<p role="status" className="cloud-panel">
      Sign in with the Google address that received this invitation.
      {unavailable?' The sign-in service is unavailable right now.':''}
    </p>:null;
  }

  async function change(operation){
    setWaiting(true);
    try{await operation();}catch(cause){setError(cloudError(cause));}
    finally{setWaiting(false);}
  }
  function accept(invitation){
    void change(async()=>{
      const result=await cloudRequest('/invitations/'+invitation.invitationId+'/accept',{method:'POST',csrf:session.csrf});
      try{sessionStorage.removeItem('skyspace-open-invitation');}catch{/* The invitation is already accepted. */}
      location.assign(cloudFileUrl(result.id));
    });
  }
  const verified=session.account.identities.some(identity=>identity.verifiedForInvites);
  return <section className="cloud-panel" aria-label="Shared files">
    <div className="cloud-panel-heading"><h2>Shared files</h2><Button onClick={()=>void load()} disabled={waiting}>Refresh</Button></div>
    {error&&<p role="alert">{error}</p>}
    {desired&&data&&!data.invitations.some(item=>item.invitationId===desired)&&
      <p>This invitation is unavailable. Check that you signed in with the address that received it.</p>}
    {!verified&&<p>To receive invitations, sign in again with a Gmail or Google Workspace address.</p>}
    {data?.invitations.map(invitation=><div className="cloud-file-row" key={invitation.invitationId}
      ref={invitation.invitationId===desired?selected:undefined}>
      <span>{invitation.title} · Invitation · {permissionLabel[invitation.role]}</span>
      <Button disabled={waiting} onClick={()=>accept(invitation)}>Accept invitation</Button>
    </div>)}
    {data?.files.map(file=><div className="cloud-file-row" key={file.id}>
      <span>{file.deleted?file.title:<a href={cloudFileUrl(file.id)}>{file.title}</a>} · {file.deleted?'In cloud trash':permissionLabel[file.role]}</span>
      {file.deleted&&<Button disabled={waiting} onClick={()=>void change(async()=>{
        await cloudRequest('/files/'+file.id+'/restore',{method:'POST',csrf:session.csrf});await load();
      })}>Restore</Button>}
    </div>)}
    {data&&!data.files.length&&!data.invitations.length&&<p>No shared files yet. Open a local file to create a shared copy.</p>}
  </section>;
}

export function ShareDialog({file,cloud,session}){
  const dialog=useRef(null);
  const uploadId=useRef(null);
  const [shares,setShares]=useState(null);
  const [email,setEmail]=useState('');
  const [role,setRole]=useState('edit');
  const [waiting,setWaiting]=useState(false);
  const [message,setMessage]=useState('');
  const [generated,setGenerated]=useState(null);
  const [trash,setTrash]=useState(false);
  const ownerPath='/files/'+file.id;
  const csrf=session.csrf;

  async function refresh(){
    setShares(await cloudRequest(ownerPath+'/shares'));
  }
  async function act(operation){
    setWaiting(true);
    setMessage('');
    try{await operation();}
    catch(error){setMessage(cloudError(error));}
    finally{setWaiting(false);}
  }
  function open(){
    setTrash(false);setMessage('');setGenerated(null);
    dialog.current.showModal();
    if(cloud)void act(refresh);
  }
  function create(){
    void act(async()=>{
      uploadId.current??=crypto.randomUUID();
      const result=await cloudRequest('/files',{method:'POST',csrf,data:{document:encodeCloudFile(file,uploadId.current)}});
      location.assign(cloudFileUrl(result.meta.id));
    });
  }
  function invite(event){
    event.preventDefault();
    void act(async()=>{
      const invitation=await cloudRequest(ownerPath+'/invitations',{method:'POST',csrf,data:{email,role}});
      setEmail('');setGenerated(invitation.accepted?null:invitation);
      setMessage(invitation.accepted?'Permission updated.':'Invitation created. They can accept it in Skyspace.');
      await refresh();
    });
  }
  function remove(id,type){
    void act(async()=>{
      await cloudRequest(ownerPath+'/shares/'+type+'/'+id,{method:'DELETE',csrf});
      if(generated?.id===id)setGenerated(null);
      await refresh();
    });
  }
  return <>
    <Button onClick={open}>{cloud?'Share':'Share file'}</Button>
    <dialog ref={dialog} className="account-panel cloud-share" aria-label={cloud?'Sharing and permissions':'Create shared file'}>
      <div className="account-panel-header"><h2>{cloud?'Sharing and permissions':'Create shared file'}</h2>
        <Button tone="ghost" onClick={()=>dialog.current.close()}>Close</Button></div>
      {message&&<p role="status">{message}</p>}
      {!cloud?<><p>Upload a shared copy of this file. Your original stays in this browser.</p>
        <Button disabled={waiting} onClick={create}>{waiting?'Creating…':'Create shared copy'}</Button></>:
        <>
          <form onSubmit={invite}>
            <label>Email address <input type="email" value={email} onChange={event=>setEmail(event.target.value)} required maxLength={254}/></label>
            <label>Permission <select value={role} onChange={event=>setRole(event.target.value)}><option value="edit">Can edit</option><option value="view">Can view</option></select></label>
            <Button type="submit" disabled={waiting}>Invite</Button>
          </form>
          {generated&&<p><a href={shareEmail(generated,file.title)}>Open invitation in your email app</a></p>}
          <h3>People with access</h3>
          <ul className="cloud-share-list">{shares?.members.map(member=><li key={member.id}>
            <span>{member.email} · {permissionLabel[member.role]}</span>
            <Button disabled={waiting} onClick={()=>remove(member.id,'member')}>Remove access</Button>
          </li>)}</ul>
          <h3>Pending invitations</h3>
          <ul className="cloud-share-list">{shares?.invitations.map(invitation=><li key={invitation.id}>
            <span>{invitation.email} · {permissionLabel[invitation.role]}</span>
            <a href={shareEmail(invitation,file.title)}>Email invitation</a>
            <Button disabled={waiting} onClick={()=>remove(invitation.id,'invite')}>Cancel invitation</Button>
          </li>)}</ul>
          <Button tone="ghost" onClick={()=>setTrash(value=>!value)}>Move shared file to trash</Button>
          {trash&&<div><p>Collaborators will lose access. You can restore the file for 30 days.</p>
            <Button tone="danger" disabled={waiting} onClick={()=>void act(async()=>{
              await cloudRequest(ownerPath,{method:'DELETE',csrf});
              location.assign('./');
            })}>Confirm move to trash</Button></div>}
        </>}
    </dialog>
  </>;
}
