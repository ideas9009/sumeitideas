import {cloudCipher,storageLimits} from './collaborationModel.js';

const loopback=new Set(['localhost','127.0.0.1','[::1]']);

function origin(value,key,dev) {
  try{
    const url=new URL(value);
    if(value!==url.origin||!['http:','https:'].includes(url.protocol))throw Error();
    if(dev&&!loopback.has(url.hostname))throw Error();
    if(!dev&&(url.protocol!=='https:'||loopback.has(url.hostname)))throw Error();
    return url.origin;
  }catch{
    throw Error(key+' must be an exact '+(dev?'loopback HTTP or HTTPS':'public HTTPS')+' origin without a trailing slash');
  }
}

function databaseUrl(value) {
  try{
    const url=new URL(value);
    if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname||url.pathname.length<2)throw Error();
    return value;
  }catch{throw Error('DATABASE_URL must be a PostgreSQL connection URL');}
}

export function readConfig(env) {
  if(env.DEV!==undefined&&!['true','false'].includes(env.DEV))throw Error('DEV must be true or false');
  const dev=env.DEV==='true', port=Number(env.PORT??3001);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be an integer from 1 to 65535');
  const appOrigin=origin(env.APP_ORIGIN,'APP_ORIGIN',dev);
  const apiOrigin=origin(env.API_ORIGIN,'API_ORIGIN',dev);
  if(appOrigin===apiOrigin)throw Error('APP_ORIGIN and API_ORIGIN must be different');
  if(dev&&new URL(appOrigin).hostname!==new URL(apiOrigin).hostname)throw Error('Development origins must use the same loopback hostname');
  const providers={};
  for(const name of ['google','microsoft']){
    const prefix=name.toUpperCase(),clientId=env[prefix+'_CLIENT_ID'],secret=env[prefix+'_CLIENT_SECRET'];
    if(Boolean(clientId)!==Boolean(secret))throw Error(prefix+' client ID and secret must be configured together');
    if(clientId)providers[name]={clientId,secret};
  }

  return Object.freeze({
    dev,port,appOrigin,apiOrigin,databaseUrl:databaseUrl(env.DATABASE_URL),
    hostname:dev?'127.0.0.1':'0.0.0.0',providers,cloudEncryption:cloudCipher(env.CLOUD_FILE_KEY),cloudLimits:storageLimits(env),
  });
}

