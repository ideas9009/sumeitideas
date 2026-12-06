import assert from 'node:assert/strict';
import test from 'node:test';
import {callbackReturn,csrfFor,equalToken,flowCookie,hashToken,microsoftIssuer,microsoftSigningKeys,randomToken,sessionCookie,verifiedIdentity} from './authModel.js';

test('session credentials and browser-flow binding use distinct token values',()=>{
  const token=randomToken(),other=randomToken();
  assert.ok(equalToken(token,token));
  assert.ok(!equalToken(token,other));
  assert.ok(!equalToken(token,'bad'));
  assert.notEqual(hashToken(token),csrfFor(token));
  assert.deepEqual(sessionCookie(false),{name:'__Host-skyspace_session',options:{secure:true,httpOnly:true,sameSite:'Lax',path:'/'}});
  assert.equal(sessionCookie(true).options.secure,false);
  assert.notEqual(flowCookie(false,token).name,flowCookie(false,other).name);
});

test('callback returns only to a normalized app path without an embedded URL or query',()=>{
  const origin='https://skyspace.example.com';
  assert.equal(callbackReturn('/apps/overture/skyspace/',origin),'/apps/overture/skyspace/');
  for(const bad of ['//other.example/path','https://other.example/','/\\other.example/','/a/../b','/path?x=1','/path#x','//[invalid']){
    assert.equal(callbackReturn(bad,origin),'/');
  }
});

test('Microsoft tenant restrictions apply to issuer, signing keys and identity',()=>{
  const tenant='11111111-2222-3333-4444-555555555555',nonce=randomToken();
  const issuer=microsoftIssuer(tenant);
  assert.throws(()=>microsoftIssuer('../common'));
  assert.deepEqual(microsoftSigningKeys([
    {kid:'shared',issuer:'https://login.microsoftonline.com/{tenantid}/v2.0'},
    {kid:'ours',issuer},{kid:'other',issuer:microsoftIssuer('aaaaaaaa-2222-3333-4444-555555555555')},
    {kid:'unscoped'},
  ],issuer).map(key=>key.kid),['shared','ours']);
  const claims={sub:'different-provider-subject',tid:tenant,email:'same@example.com',name:' Same ',nonce};
  const google=verifiedIdentity('google',claims,{nonce,clientId:'app'});
  const microsoft=verifiedIdentity('microsoft',claims,{nonce,clientId:'app'});
  assert.notEqual(google.provider,microsoft.provider);
  assert.match(microsoft.subject,/\|different-provider-subject$/);
  assert.equal(microsoft.displayName,'Same');
});

test('identity rejects incorrect nonce, a missing subject and unbound authorized parties',()=>{
  const nonce=randomToken();
  const client={nonce,clientId:'app'};
  for(const claims of [{sub:'sub',nonce:randomToken()},{nonce},{sub:'sub',nonce,azp:'other'},{sub:'sub',nonce,aud:['app','other']}]){
    assert.throws(()=>verifiedIdentity('google',claims,client));
  }
});
