import {getCookie,setCookie} from 'hono/cookie';
import {csrfFor,equalToken,hashToken,sessionCookie,validToken} from './authModel.js';

export function createSessionAuthorization({config,storage}){
  const cookie=sessionCookie(config.dev);
  const readSessionToken=c=>{
    const token=getCookie(c,cookie.name);
    return validToken(token)?token:null;
  };
  const clearCookie=(c,{name,options}=cookie)=>setCookie(c,name,'',{...options,maxAge:0});
  async function authorized(c,mutating=false){
    const token=readSessionToken(c);
    if(!token)return {error:c.json({error:'session_required'},401)};
    if(mutating&&!equalToken(c.req.header('X-CSRF-Token'),csrfFor(token)))return {error:c.json({error:'csrf_invalid'},403)};
    const tokenHash=hashToken(token),session=await storage.getSession(tokenHash);
    if(!session){
      clearCookie(c);
      return {error:c.json({error:'session_required'},401)};
    }
    return {token,tokenHash,session};
  }
  return {cookie,readSessionToken,clearCookie,authorized};
}
