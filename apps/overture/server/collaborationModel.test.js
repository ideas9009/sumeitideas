import assert from 'node:assert/strict';
import test from 'node:test';
import {canEdit,cloudCipher,cloudEnvelope,normalizeEmail,storageLimits,verifiedGoogleEmail} from './collaborationModel.js';

test('email grants require a provider that verifies control of the invitation address',()=>{
  assert.equal(normalizeEmail('  PERSON@GMAIL.COM '),'person@gmail.com');
  assert.equal(normalizeEmail('a@example.com\r\nBcc: b@example.com'),null);
  assert.equal(verifiedGoogleEmail('google',{email:'a@gmail.com',email_verified:true}),'a@gmail.com');
  assert.equal(verifiedGoogleEmail('google',{email:'a@example.com',email_verified:true,hd:'example.com'}),'a@example.com');
  assert.equal(verifiedGoogleEmail('google',{email:'a@example.com',email_verified:true}),null);
  assert.equal(verifiedGoogleEmail('google',{email:'a@gmail.com',email_verified:false}),null);
  assert.equal(verifiedGoogleEmail('microsoft',{email:'a@gmail.com',email_verified:true}),null);
  assert.equal(canEdit('owner'),true);
  assert.equal(canEdit('edit'),true);
  assert.equal(canEdit('view'),false);
});

test('a file ciphertext is authenticated, randomized and bound to the file id',()=>{
  const cipher=cloudCipher('6a'.repeat(32));
  const json=JSON.stringify({title:'A local test'});
  const data=cipher.seal('example',json);
  assert.deepEqual(cipher.open('example',data),{title:'A local test'});
  assert.notDeepEqual(data,cipher.seal('example',json));
  assert.throws(()=>cipher.open('different',data));
  data[data.length-1]^=1;
  assert.throws(()=>cipher.open('example',data));
  assert.throws(()=>cloudCipher('invalid'));
  assert.equal(cloudCipher(''),null);
});

test('a collaboration envelope must have the original file id and an accepted native file kind',()=>{
  const document={id:'a',title:'Sample',kind:'write',format:'Overture Skyspace',version:2,content:'<p>Sample</p>'};
  assert.equal(cloudEnvelope(document,'a'),document);
  assert.equal(cloudEnvelope(document,'b'),null);
  assert.equal(cloudEnvelope({...document,kind:'grid'},'a'),null);
  assert.equal(cloudEnvelope({...document,kind:'deck',content:[]},'a'),null);
  assert.equal(cloudEnvelope({...document,version:1},'a'),null);
});

test('storage limits have safe defaults and reject invalid overrides',()=>{
  assert.deepEqual(storageLimits({}),{file:10485760,account:104857600});
  assert.deepEqual(storageLimits({CLOUD_FILE_MAX_MB:'6',CLOUD_ACCOUNT_MAX_MB:'8'}),{file:6291456,account:8388608});
  assert.throws(()=>storageLimits({CLOUD_FILE_MAX_MB:'not numeric'}));
  assert.throws(()=>storageLimits({CLOUD_ACCOUNT_MAX_MB:'5'}));
});
