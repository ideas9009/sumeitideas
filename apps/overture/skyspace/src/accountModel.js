export const accountSyncKey=id=>'skyspace-sync-consent:'+id;

export function syncPreference(value){
  return {
    seen:value?.seen===true,
    all:value?.all===true,
    files:Array.isArray(value?.files)?[...new Set(value.files.filter(item=>typeof item==='string'))]:[],
  };
}

export function storeSelection(value,selected,localIds){
  const allowed=new Set(localIds);
  const previous=syncPreference(value);
  return {...previous,seen:true,files:[...new Set([...previous.files,...selected.filter(id=>allowed.has(id))])]};
}

export function normalizeApiOrigin(value,dev){
  try{
    const url=new URL(value);
    const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    if(url.origin!==value)return null;
    if(loopback?dev&&['http:','https:'].includes(url.protocol):url.protocol==='https:')return url.origin;
  }catch{/* Local-only mode needs no API. */}
  return null;
}

export const accountMessages={
  signed_in:'Signed in. Your local files are still on this device.',
  linked:'The sign-in was linked to this account.',
  identity_already_linked:'This sign-in belongs to another Skyspace account. The accounts remain separate.',
  expired:'This sign-in attempt expired. Start it again from Skyspace.',
  cancelled:'Sign-in was cancelled.',
  failed:'The sign-in could not be verified. Try again.',
  session_required:'Your session ended. Sign in again to continue.',
  last_identity:'Keep at least one sign-in on this account.',
};
