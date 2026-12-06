import {getCookie,setCookie} from 'hono/cookie';
import {callbackReturn,csrfFor,equalToken,flowCookie,flowSeconds,hashToken,randomToken,sessionCookie,sessionSeconds,validToken} from './authModel.js';
import {createOidc} from './oidc.js';

export function accountRoutes(app,{config,storage}){
  const providers=config.providers??{};
  const oidc=createOidc(config.apiOrigin,providers);
  const cookie=sessionCookie(config.dev);
  const expires=seconds=>new Date(Date.now()+seconds*1000);
  const providerFor=c=>Object.hasOwn(providers,c.req.param('provider'))?c.req.param('provider'):null;
  const fail=(c,code,status)=>c.json({error:code},status);

  function readSessionToken(c){
    const token=getCookie(c,cookie.name);
    return validToken(token)?token:null;
  }
  function clearCookie(c,{name,options}=cookie){
    setCookie(c,name,'',{...options,maxAge:0});
  }
  async function authorized(c,mutating=false){
    const token=readSessionToken(c);
    if(!token)return {error:fail(c,'session_required',401)};
    if(mutating&&!equalToken(c.req.header('X-CSRF-Token'),csrfFor(token)))return {error:fail(c,'csrf_invalid',403)};
    const tokenHash=hashToken(token),session=await storage.getSession(tokenHash);
    if(!session){
      clearCookie(c);
      return {error:fail(c,'session_required',401)};
    }
    return {token,tokenHash,session};
  }
  function finish(c,path,result){
    const url=new URL(path,config.appOrigin);
    url.searchParams.set('account',result);
    return c.redirect(url.href,303);
  }
  async function start(c,provider,linkSession,returnPath){
    const state=randomToken(),nonce=randomToken(),verifier=randomToken(),binding=randomToken();
    const link=Boolean(linkSession);
    await storage.putFlow({
      stateHash:hashToken(state),browserHash:hashToken(binding),provider,verifier,nonce,
      linkSession,returnPath:callbackReturn(returnPath,config.appOrigin),expiresAt:expires(flowSeconds),
    });
    const {name,options}=flowCookie(config.dev,state);
    setCookie(c,name,binding,{...options,maxAge:flowSeconds});
    return oidc.authorizationUrl(provider,{state,nonce,verifier,link});
  }

  app.get('/auth/providers',c=>c.json({providers:Object.keys(providers)}));
  app.get('/auth/:provider/start',async c=>{
    if(c.req.method!=='GET')return fail(c,'method_not_allowed',405);
    const provider=providerFor(c);
    if(!provider)return fail(c,'provider_unavailable',404);
    return c.redirect(await start(c,provider,null,c.req.query('returnPath')),303);
  });
  app.post('/auth/:provider/link',async c=>{
    const provider=providerFor(c);
    if(!provider)return fail(c,'provider_unavailable',404);
    const auth=await authorized(c,true);
    if(auth.error)return auth.error;
    return c.json({url:await start(c,provider,auth.tokenHash,c.req.query('returnPath'))});
  });
  app.get('/auth/:provider/callback',async c=>{
    if(c.req.method!=='GET')return fail(c,'method_not_allowed',405);
    const provider=providerFor(c);
    if(!provider)return fail(c,'provider_unavailable',404);
    const url=new URL(c.req.url);
    const state=url.searchParams.get('state'),code=url.searchParams.get('code');
    if(!validToken(state)||url.searchParams.getAll('state').length!==1)return finish(c,'/','expired');
    const flowClient=flowCookie(config.dev,state),binding=getCookie(c,flowClient.name);
    if(!validToken(binding))return finish(c,'/','expired');
    const flow=await storage.consumeFlow(hashToken(state),hashToken(binding),provider);
    clearCookie(c,flowClient);
    if(!flow)return finish(c,'/','expired');
    const path=callbackReturn(flow.return_path,config.appOrigin);
    if(url.searchParams.has('error'))return finish(c,path,'cancelled');
    if(!code||code.length>4096||url.searchParams.getAll('code').length!==1)return finish(c,path,'failed');
    const current=readSessionToken(c),previous=current&&hashToken(current);
    if(flow.link_session&&(!previous||!equalToken(previous,flow.link_session)))return finish(c,path,'session_required');
    let identity;
    try{identity=await oidc.exchange(provider,code,flow);}catch{return finish(c,path,'failed');}
    if(flow.link_session)return finish(c,path,await storage.linkIdentity(previous,identity));
    const token=randomToken();
    await storage.signIn(identity,hashToken(token),expires(sessionSeconds),previous);
    setCookie(c,cookie.name,token,{...cookie.options,maxAge:sessionSeconds});
    return finish(c,path,'signed_in');
  });
  app.post('/auth/logout',async c=>{
    const auth=await authorized(c,true);
    if(auth.error)return auth.error;
    await storage.revoke(auth.tokenHash);
    clearCookie(c);
    return c.body(null,204);
  });
  app.get('/me',async c=>{
    const auth=await authorized(c);
    if(auth.error)return auth.error;
    const account=await storage.profile(auth.session);
    return account?c.json({account,csrf:csrfFor(auth.token)}):fail(c,'session_required',401);
  });
  app.get('/me/export',async c=>{
    const auth=await authorized(c);
    if(auth.error)return auth.error;
    const account=await storage.profile(auth.session);
    if(!account)return fail(c,'session_required',401);
    c.header('Content-Disposition','attachment; filename="skyspace-cloud-data.json"');
    return c.json({format:'skyspace-cloud-export',version:1,account,files:[]});
  });
  app.delete('/me',async c=>{
    const auth=await authorized(c,true);
    if(auth.error)return auth.error;
    const data=await c.req.json().catch(()=>null);
    if(data?.confirmation!=='DELETE')return fail(c,'confirmation_required',400);
    await storage.deleteAccount(auth.session.account_id);
    clearCookie(c);
    return c.body(null,204);
  });
  app.delete('/me/identities/:provider',async c=>{
    const auth=await authorized(c,true);
    if(auth.error)return auth.error;
    const provider=c.req.param('provider'),data=await c.req.json().catch(()=>null);
    if(!['google','microsoft'].includes(provider)||typeof data?.subject!=='string'||data.subject.length>350)return fail(c,'invalid_identity',400);
    const result=await storage.unlink(auth.session,provider,data.subject);
    if(result!=='unlinked')return fail(c,result,result==='last_identity'?409:404);
    if(auth.session.provider===provider&&auth.session.subject===data.subject)clearCookie(c);
    return c.body(null,204);
  });
}
