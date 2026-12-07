import {normalizeApiOrigin} from './accountModel.js';

export const cloudApi=normalizeApiOrigin(import.meta.env.VITE_SKYSPACE_API_ORIGIN,import.meta.env.DEV);
export const cloudAuthChanged='skyspace-cloud-auth-changed';
export const cloudIdValid=id=>typeof id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export const cloudFileUrl=id=>'?cloud='+encodeURIComponent(id);
export const inviteUrl=id=>'?invite='+encodeURIComponent(id);

export async function cloudRequest(path,{method='GET',csrf,data,signal=AbortSignal.timeout(12000),conflict=false}={}){
  if(!cloudApi)throw Error('cloud_unavailable');
  const headers={};
  if(csrf)headers['X-CSRF-Token']=csrf;
  if(data)headers['Content-Type']='application/json';
  const body=data?JSON.stringify(data):undefined;
  if(data?.document&&new TextEncoder().encode(body).byteLength>5*1024*1024){
    const error=Error('file_too_large');
    error.status=413;
    throw error;
  }
  const response=await fetch(cloudApi+path,{
    method,headers,credentials:'include',cache:'no-store',redirect:'error',signal,
    body,
  });
  const payload=response.status===204?null:await response.json().catch(()=>null);
  if(!response.ok){
    if(conflict&&response.status===409&&payload?.conflict)return payload;
    const error=Error(payload?.error??'cloud_unavailable');
    error.status=response.status;
    throw error;
  }
  return payload;
}

const messages={
  session_required:'Sign in to use shared Skyspace files.',
  cloud_unavailable:'Shared files are unavailable right now.',
  file_not_found:'This shared file is unavailable or your access has changed.',
  invite_not_found:'This invitation has expired or is for another account.',
  self_invite:'You already own this file.',
  invalid_invitation:'Enter a valid email address and choose a permission.',
  cloud_quota:'The owner has reached their cloud storage limit.',
  file_too_large:'Shared Skyspace files can be up to 5 MB.',
  request_too_large:'Shared Skyspace files can be up to 5 MB.',
  invite_limit:'This file has reached its limit of 50 collaborators and pending invitations.',
  view_only:'You have view access to this shared file.',
  csrf_invalid:'Your session changed. Reload Skyspace and try again.',
};
export function cloudError(error){
  return Object.hasOwn(messages,error.message)?messages[error.message]:'Skyspace could not finish the request. Try again.';
}
