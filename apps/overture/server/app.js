import {randomUUID} from 'node:crypto';
import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {secureHeaders} from 'hono/secure-headers';
import {getConnInfo} from '@hono/node-server/conninfo';
import {allowedMethods,createRateLimiter,originDecision} from './policy.js';
import {accountRoutes} from './accountRoutes.js';
import {collaborationRoutes} from './collaborationRoutes.js';
import {defaultFileLimit} from './collaborationModel.js';

export function createApp({config,storage,log=console.log}) {
  const app=new Hono();
  const rateLimit=createRateLimiter();
  const limitFileTraffic=createRateLimiter({limit:420});
  const fileTraffic=path=>path==='/files'||path.startsWith('/files/')||path.startsWith('/invitations/');
  app.use('*',async(c,next)=>{
    const id=randomUUID();
    const started=performance.now();
    c.header('X-Request-ID',id);
    c.header('Cache-Control','no-store');
    try{await next();}
    finally{
      log(JSON.stringify({event:'http_request',requestId:id,method:allowedMethods.includes(c.req.method)?c.req.method:'OTHER',
        status:c.res.status,durationMs:Math.round(performance.now()-started)}));
    }
  });
  app.use('*',secureHeaders({
    contentSecurityPolicy:{defaultSrc:["'none'"],frameAncestors:["'none'"],baseUri:["'none'"]},
    referrerPolicy:'no-referrer',strictTransportSecurity:config.dev?false:'max-age=31536000',
  }));
  app.use('*',async(c,next)=>{
    c.header('Vary','Origin',{append:true});
    const decision=originDecision({
      method:c.req.method,origin:c.req.header('Origin'),
      requestedMethod:c.req.header('Access-Control-Request-Method'),
      requestedHeaders:c.req.header('Access-Control-Request-Headers'),
    },config.appOrigin);
    if(decision.cors){
      c.header('Access-Control-Allow-Origin',config.appOrigin);
      c.header('Access-Control-Allow-Credentials','true');
    }
    // Use the peer address the runtime supplies. Do not trust a client-provided forwarding header.
    const address=getConnInfo(c).remote.address??'unknown';
    const quota=(fileTraffic(c.req.path)?limitFileTraffic:rateLimit)(address,Date.now());
    if(!quota.allowed){
      c.header('Retry-After',String(quota.retryAfter));
      return c.json({error:'rate_limited'},429);
    }
    if(decision.status===204){
      c.header('Access-Control-Allow-Methods',allowedMethods.join(', '));
      c.header('Access-Control-Allow-Headers','Content-Type, X-CSRF-Token');
      c.header('Vary','Access-Control-Request-Method, Access-Control-Request-Headers',{append:true});
      return c.body(null,204);
    }
    if(decision.status===403)return c.json({error:'origin_not_allowed'},403);
    if(decision.status===405)return c.json({error:'method_not_allowed'},405);
    await next();
  });
  const limited=(maxSize)=>bodyLimit({maxSize,onError:c=>c.json({error:'request_too_large'},413)});
  const regularBody=limited(1024*1024),fileBody=limited((config.cloudLimits?.file??defaultFileLimit)+2048);
  app.use('*',(c,next)=>(fileTraffic(c.req.path)?fileBody:regularBody)(c,next));
  app.get('/health',async c=>{
    try{await storage.checkHealth();}catch{return c.json({status:'unavailable'},503);}
    return c.json({status:'ok'});
  });
  accountRoutes(app,{config,storage});
  collaborationRoutes(app,{config,storage});
  app.notFound(c=>c.json({error:'not_found'},404));
  app.onError((_error,c)=>c.json({error:'internal_error'},500));
  return app;
}

