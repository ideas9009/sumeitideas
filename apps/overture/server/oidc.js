import {createLocalJWKSet,decodeJwt,jwtVerify} from 'jose';
import {hashToken,microsoftIssuer,microsoftSigningKeys,verifiedIdentity} from './authModel.js';

const google='https://accounts.google.com';
const microsoft='https://login.microsoftonline.com/common';
const endpoints={
  google:{
    authorize:google+'/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',
    jwks:'https://www.googleapis.com/oauth2/v3/certs',
  },
  microsoft:{
    authorize:microsoft+'/oauth2/v2.0/authorize',token:microsoft+'/oauth2/v2.0/token',
    jwks:microsoft+'/discovery/v2.0/keys',
  },
};
const scope='openid email profile';
const redirectUri=(origin,provider)=>origin+'/auth/'+provider+'/callback';

export function authorizationUrl(origin,provider,clientId,{state,nonce,verifier,link}){
  const url=new URL(endpoints[provider].authorize);
  url.search=new URLSearchParams({
    response_type:'code',client_id:clientId,redirect_uri:redirectUri(origin,provider),scope,state,nonce,
    code_challenge:hashToken(verifier),code_challenge_method:'S256',
    ...(link?{prompt:'select_account'}:{}),
  });
  return url.href;
}

async function providerJson(url,options){
  const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Identity provider request failed');
  return response.json();
}

export function createOidc(origin,providers){
  const keyCache=new Map();
  async function keys(provider,refresh=false){
    let entry=keyCache.get(provider);
    const now=Date.now();
    if(!entry||now-entry.at>(refresh?10000:3600000)){
      entry={at:now,promise:providerJson(endpoints[provider].jwks).then(result=>{
        if(!Array.isArray(result.keys))throw Error('Missing signing keys');
        return result.keys;
      })};
      keyCache.set(provider,entry);
      entry.promise.catch(()=>{if(keyCache.get(provider)===entry)keyCache.delete(provider);});
    }
    return entry.promise;
  }
  return {
    authorizationUrl:(provider,flow)=>authorizationUrl(origin,provider,providers[provider].clientId,flow),
    async exchange(provider,code,{verifier,nonce}){
      const {clientId,secret}=providers[provider];
      const {id_token:token}=await providerJson(endpoints[provider].token,{
        method:'POST',body:new URLSearchParams({
          grant_type:'authorization_code',code,client_id:clientId,client_secret:secret,
          redirect_uri:redirectUri(origin,provider),code_verifier:verifier,
        }),
      });
      if(typeof token!=='string'||token.length>32768)throw Error('Missing or oversized ID token');
      const isMicrosoft=provider==='microsoft';
      // Use the untrusted tenant only to constrain issuer and keys from the fixed Microsoft endpoint.
      const issuer=isMicrosoft?microsoftIssuer(decodeJwt(token).tid):[google,'accounts.google.com'];
      async function verify(refresh){
        const all=await keys(provider,refresh);
        return jwtVerify(token,createLocalJWKSet({keys:isMicrosoft?microsoftSigningKeys(all,issuer):all}),{
          algorithms:['RS256'],issuer,audience:clientId,clockTolerance:15,maxTokenAge:'10 minutes',
          requiredClaims:['exp','iat','sub','nonce'],
        });
      }
      const {payload}=await verify(false).catch(error=>{
        if(error.code!=='ERR_JWKS_NO_MATCHING_KEY')throw error;
        return verify(true);
      });
      if(isMicrosoft&&payload.ver!=='2.0')throw Error('Invalid Microsoft token version');
      return verifiedIdentity(provider,payload,{clientId,nonce});
    },
  };
}
