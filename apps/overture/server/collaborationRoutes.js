import {cloudEnvelope,isRevision,normalizeEmail,roleValid,uuid} from './collaborationModel.js';
import {createSessionAuthorization} from './sessionAuthorization.js';

export function collaborationRoutes(app,{config,storage}){
  const {authorized}=createSessionAuthorization({config,storage});
  const fail=(c,error,status)=>c.json({error},status);
  function route(run){
    return async c=>{
      if(c.req.header('Origin')!==config.appOrigin)return fail(c,'origin_not_allowed',403);
      const auth=await authorized(c,!['GET','HEAD'].includes(c.req.method));
      if(auth.error)return auth.error;
      if(!storage.listCloudFiles)return fail(c,'cloud_unavailable',503);
      const {id,shareId}=c.req.param();
      if(id&&!uuid(id)||shareId&&!uuid(shareId))return fail(c,'bad_id',400);
      try{
        return await run(c,auth.session.account_id,id,shareId);
      }catch(error){
        if([400,403,404,409,413].includes(error.status)&&/^[a-z_]+$/.test(error.code))return fail(c,error.code,error.status);
        throw error;
      }
    };
  }
  const body=c=>c.req.json().catch(()=>null);
  app.get('/files',route(async(c,account)=>c.json(await storage.listCloudFiles(account))));
  app.post('/files',route(async(c,account)=>{
    const data=await body(c),id=data?.document?.id;
    if(!uuid(id)||!cloudEnvelope(data.document,id))return fail(c,'invalid_file',400);
    return c.json(await storage.createCloudFile(account,id,data.document),201);
  }));
  app.get('/files/:id',route(async(c,account,id)=>{
    const after=c.req.query('after');
    if(after!==undefined&&!isRevision(Number(after)))return fail(c,'invalid_revision',400);
    return c.json(await storage.readCloudFile(account,id,after===undefined?null:Number(after)));
  }));
  app.put('/files/:id',route(async(c,account,id)=>{
    const data=await body(c);
    if(!isRevision(data?.baseRev)||!cloudEnvelope(data?.document,id))return fail(c,'invalid_file',400);
    const result=await storage.updateCloudFile(account,id,data.baseRev,data.document);
    return c.json(result,result.conflict?409:200);
  }));
  app.get('/files/:id/shares',route(async(c,account,id)=>c.json(await storage.readFileShares(account,id))));
  app.post('/files/:id/invitations',route(async(c,account,id)=>{
    const data=await body(c),email=normalizeEmail(data?.email);
    if(!email||!roleValid(data?.role))return fail(c,'invalid_invitation',400);
    return c.json(await storage.inviteToFile(account,id,email,data.role),201);
  }));
  app.post('/invitations/:id/accept',route(async(c,account,id)=>c.json(await storage.acceptFileInvite(account,id))));
  app.delete('/files/:id/shares/:type/:shareId',route(async(c,account,id,shareId)=>{
    const type=c.req.param('type');
    if(!['invite','member'].includes(type))return fail(c,'invalid_share',400);
    await storage.removeFileShare(account,id,shareId,type);
    return c.body(null,204);
  }));
  app.delete('/files/:id',route(async(c,account,id)=>{
    await storage.trashCloudFile(account,id,false);
    return c.body(null,204);
  }));
  app.post('/files/:id/restore',route(async(c,account,id)=>{
    await storage.trashCloudFile(account,id,true);
    return c.body(null,204);
  }));
}
