import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';

export const megabyte=1024*1024;
export const defaultFileLimit=10*megabyte;
export const defaultOwnerQuota=100*megabyte;
export const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
export const roleValid=value=>value==='view'||value==='edit';
export const knownKind=value=>['write','grid','deck'].includes(value);
export const canEdit=role=>role==='owner'||role==='edit';
export const isRevision=value=>Number.isInteger(value)&&value>0&&value<=2147483647;

export function normalizeEmail(value){
  if(typeof value!=='string')return null;
  const email=value.trim().toLowerCase();
  return email.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email)?email:null;
}

export function verifiedGoogleEmail(provider,claims){
  if(provider!=='google'||claims.email_verified!==true)return null;
  const email=normalizeEmail(claims.email);
  return email&&(email.endsWith('@gmail.com')||typeof claims.hd==='string'&&claims.hd.trim())?email:null;
}

export function cloudEnvelope(input,id){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.id!==id||
     input.format!=='Overture Skyspace'||input.version!==2||!knownKind(input.kind)||
     typeof input.title!=='string'||input.title.length>300)return null;
  if(input.kind==='write'&&typeof input.content!=='string'||input.kind==='deck'&&(!Array.isArray(input.content)||!input.content.length)||
     input.kind==='grid'&&(!Array.isArray(input.sheets)||!input.sheets.length))return null;
  return input;
}

export function storageLimits(env){
  const read=(key,fallback,max)=>{
    const value=env[key]===undefined?fallback:Number(env[key]);
    if(!Number.isInteger(value)||value<1||value>max)throw Error(key+' must be a whole number of MB between 1 and '+max);
    return value*megabyte;
  };
  const file=read('CLOUD_FILE_MAX_MB',defaultFileLimit/megabyte,25);
  const account=read('CLOUD_ACCOUNT_MAX_MB',defaultOwnerQuota/megabyte,1000);
  if(account<file)throw Error('The cloud account limit must cover one file');
  return {file,account};
}

export function cloudCipher(encodedKey){
  if(!encodedKey)return null;
  if(!/^[0-9a-f]{64}$/i.test(encodedKey))throw Error('CLOUD_FILE_KEY must contain 64 hexadecimal characters');
  const key=Buffer.from(encodedKey,'hex');
  return {
    seal(id,json){
      const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
      cipher.setAAD(Buffer.from(id));
      const data=Buffer.concat([cipher.update(json,'utf8'),cipher.final()]);
      return Buffer.concat([iv,cipher.getAuthTag(),data]);
    },
    open(id,buffer){
      const decipher=createDecipheriv('aes-256-gcm',key,buffer.subarray(0,12));
      decipher.setAAD(Buffer.from(id));
      decipher.setAuthTag(buffer.subarray(12,28));
      return JSON.parse(Buffer.concat([decipher.update(buffer.subarray(28)),decipher.final()]).toString('utf8'));
    },
  };
}
