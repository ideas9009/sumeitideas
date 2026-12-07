import {serve} from '@hono/node-server';
import {createApp} from './app.js';
import {readConfig} from './config.js';
import {acceptsOrigin} from './policy.js';
import {createPostgres} from './postgres.js';

async function start(){
  let config;
  try{config=readConfig(process.env);}
  catch(error){console.error(JSON.stringify({event:'invalid_configuration',reason:error.message}));return 1;}

  const storage=createPostgres(config.databaseUrl,config.cloudEncryption,config.cloudLimits);
  try{await storage.migrate();}
  catch{
    console.error(JSON.stringify({event:'database_startup_failed'}));
    await storage.close();
    return 1;
  }
  if(storage.purgeExpiredCloudFiles){
    const purge=()=>void storage.purgeExpiredCloudFiles().catch(()=>console.error(JSON.stringify({event:'cloud_cleanup_failed'})));
    purge();
    setInterval(purge,60*60*1000).unref();
  }
  const app=createApp({config,storage});
  const server=serve({fetch:app.fetch,port:config.port,hostname:config.hostname},info=>{
    console.info(JSON.stringify({event:'server_ready',port:info.port}));
  });
  server.requestTimeout=30000;
  // WebSockets are reserved for later. Reject cross-origin upgrades even though no route upgrades yet.
  server.on('upgrade',(request,socket)=>{
    socket.on('error',()=>socket.destroy());
    const status=acceptsOrigin(request.headers.origin,config.appOrigin)?'404 Not Found':'403 Forbidden';
    socket.end('HTTP/1.1 '+status+'\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
  });
  server.once('error',async()=>{
    console.error(JSON.stringify({event:'server_listen_failed'}));
    process.exitCode=1;
    await storage.close();
  });
  function stop(){
    server.close(async()=>{await storage.close();});
  }
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  return 0;
}

process.exitCode=await start();

