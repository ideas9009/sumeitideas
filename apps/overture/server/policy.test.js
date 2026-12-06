import test from 'node:test';
import assert from 'node:assert/strict';
import {readConfig} from './config.js';
import {acceptsOrigin,createRateLimiter,originDecision} from './policy.js';

const app='https://workspace.example.org';
const config={APP_ORIGIN:app,API_ORIGIN:'https://api.example.org',DATABASE_URL:'postgres://user:secret@database.example.org/db'};

test('production requires two exact HTTPS origins and sanitizes config errors',()=>{
  assert.equal(readConfig(config).appOrigin,app);
  assert.throws(()=>readConfig({...config,APP_ORIGIN:app+'/'}),/APP_ORIGIN/);
  assert.throws(()=>readConfig({...config,API_ORIGIN:'http://localhost:3001'}),/public HTTPS/);
  assert.throws(()=>readConfig({...config,API_ORIGIN:app}),/must be different/);
  assert.throws(()=>readConfig({...config,DATABASE_URL:'secret'}),error=>!error.message.includes('secret'));
});
test('DEV permits loopback origins only',()=>{
  assert.equal(readConfig({...config,DEV:'true',APP_ORIGIN:'http://localhost:5173',API_ORIGIN:'http://localhost:3001'}).hostname,'127.0.0.1');
  assert.throws(()=>readConfig({...config,DEV:'true'}),/loopback/);
});
test('mutations and WebSocket origin checks require the exact configured origin',()=>{
  for(const origin of [undefined,'null',app+'.evil.test',app+':444',app+'/']){
    assert.equal(acceptsOrigin(origin,app),false);
    assert.deepEqual(originDecision({method:'POST',origin},app),{status:403,cors:false});
  }
  assert.deepEqual(originDecision({method:'DELETE',origin:app},app),{status:null,cors:true});
  assert.deepEqual(originDecision({method:'GET'},app),{status:null,cors:false});
  assert.deepEqual(originDecision({method:'TRACE',origin:app},app),{status:405,cors:true});
});
test('preflight permits only supported methods and request headers',()=>{
  const base={method:'OPTIONS',origin:app,requestedMethod:'PUT'};
  assert.deepEqual(originDecision({...base,requestedHeaders:'Content-Type, X-CSRF-Token'},app),{status:204,cors:true});
  assert.deepEqual(originDecision({...base,requestedHeaders:'authorization'},app),{status:403,cors:false});
  assert.deepEqual(originDecision({...base,requestedMethod:'TRACE'},app),{status:403,cors:false});
});
test('rate limits reset and bound in-memory keys',()=>{
  const take=createRateLimiter({limit:2,windowMs:1000,maxKeys:1});
  assert.equal(take('a',0).allowed,true);
  assert.equal(take('a',1).allowed,true);
  assert.deepEqual(take('a',2),{allowed:false,retryAfter:1});
  assert.equal(take('b',2).allowed,false);
  assert.equal(take('b',1000).allowed,true);
});

