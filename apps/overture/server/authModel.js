import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {verifiedGoogleEmail} from './collaborationModel.js';

export const flowSeconds=600;
export const sessionSeconds=7*24*60*60;
export const randomToken=()=>randomBytes(32).toString('base64url');
export const hashToken=value=>createHash('sha256').update(value).digest('base64url');
export const csrfFor=token=>hashToken('skyspace-csrf:'+token);
export const validToken=token=>typeof token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(token);

export function equalToken(left,right){
  return validToken(left)&&validToken(right)&&timingSafeEqual(Buffer.from(left),Buffer.from(right));
}

export function callbackReturn(path,origin){
  if(typeof path!=='string'||path.length>512||!path.startsWith('/'))return '/';
  try{
    const url=new URL(path,origin);
    return url.origin===origin&&url.pathname===path&&!url.search&&!url.hash?url.pathname:'/';
  }catch{return '/';}
}

export function microsoftIssuer(tenant){
  if(typeof tenant!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(tenant))throw Error('Invalid tenant');
  return 'https://login.microsoftonline.com/'+tenant+'/v2.0';
}

export function microsoftSigningKeys(keys,issuer){
  const common='https://login.microsoftonline.com/{tenantid}/v2.0';
  return keys.filter(key=>key.issuer===issuer||key.issuer===common);
}

export function verifiedIdentity(provider,claims,{nonce,clientId}){
  if(!equalToken(claims.nonce,nonce)||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>255)throw Error('Invalid identity claims');
  if((Array.isArray(claims.aud)&&claims.aud.length>1||claims.azp!==undefined)&&claims.azp!==clientId)throw Error('Invalid authorized party');
  const subject=provider==='microsoft'?microsoftIssuer(claims.tid)+'|'+claims.sub:claims.sub;
  const profileText=(value,limit)=>typeof value==='string'&&value.trim()?value.trim().slice(0,limit):null;
  return {provider,subject,email:profileText(claims.email,320),displayName:profileText(claims.name,200),
    verifiedInviteEmail:verifiedGoogleEmail(provider,claims)};
}

export function sessionCookie(dev){
  return {name:dev?'skyspace_session_dev':'__Host-skyspace_session',options:{secure:!dev,httpOnly:true,sameSite:'Lax',path:'/'}};
}

export function flowCookie(dev,state){
  const cookie=sessionCookie(dev);
  cookie.name=(dev?'skyspace_flow_dev_':'__Host-skyspace_flow_')+state;
  return cookie;
}
