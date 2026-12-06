export const allowedMethods=Object.freeze(['GET','HEAD','OPTIONS','POST','PUT','PATCH','DELETE']);
const allowedHeaders=new Set(['content-type','x-csrf-token']);

export function acceptsOrigin(origin,appOrigin) {
  return typeof origin==='string'&&origin===appOrigin;
}

export function originDecision({method,origin,requestedMethod,requestedHeaders},appOrigin) {
  const matched=acceptsOrigin(origin,appOrigin);
  if(method==='OPTIONS'){
    const headers=(requestedHeaders??'').split(',').map(header=>header.trim().toLowerCase()).filter(Boolean);
    if(!matched||!allowedMethods.includes(requestedMethod)||!headers.every(header=>allowedHeaders.has(header)))return {status:403,cors:false};
    return {status:204,cors:true};
  }
  if(allowedMethods.includes(method)&&method!=='GET'&&method!=='HEAD'&&!matched)return {status:403,cors:false};
  if(!allowedMethods.includes(method))return {status:405,cors:matched};
  return {status:null,cors:matched};
}

export function createRateLimiter({limit=120,windowMs=60000,maxKeys=4096}={}) {
  const buckets=new Map();
  let pruneAt=0;
  return function take(key,now){
    if(now>=pruneAt){
      for(const [address,bucket] of buckets)if(bucket.expires<=now)buckets.delete(address);
      pruneAt=now+windowMs;
    }
    let bucket=buckets.get(key);
    if(!bucket||bucket.expires<=now){
      if(!bucket&&buckets.size>=maxKeys)return {allowed:false,retryAfter:Math.ceil(windowMs/1000)};
      bucket={count:0,expires:now+windowMs};
      buckets.set(key,bucket);
    }
    if(bucket.count>=limit)return {allowed:false,retryAfter:Math.max(1,Math.ceil((bucket.expires-now)/1000))};
    bucket.count++;
    return {allowed:true};
  };
}

