import {defaultPreferences,normalizePreferences,preferencesKey,readLegacyPreferences} from './preferences.js';
import {assertFileOrigin,createFileCommitFeed,fileCommitEvent,installClientKey} from './fileCommits.js';
import {starterFiles} from './data.js';
import {readLegacyStorage} from './storageMigration.js';

const databaseName='overture-skyspace';
const stores=['files','settings','metadata'];
const migratedKey='legacy-migration-complete';
const errorMessage=error=>error?.name==='QuotaExceededError'
  ? 'Browser storage is full. Your unsaved changes can still be exported.'
  : error?.name==='RevisionConflict'
    ? 'A newer copy was saved in another tab. Export your unsaved changes before reloading.'
    : 'Browser storage is unavailable. Your unsaved changes can still be exported.';
const arrayFallback=Object.freeze([]);

function request(operation) {
  return new Promise((resolve,reject)=>{
    operation.onsuccess=()=>resolve(operation.result);
    operation.onerror=()=>reject(operation.error);
  });
}
function connect() {
  return new Promise((resolve,reject)=>{
    const opening=indexedDB.open(databaseName,1);
    opening.onupgradeneeded=()=>{
      for(const name of stores) opening.result.createObjectStore(name,{keyPath:'key'});
    };
    opening.onblocked=()=>reject(Error('Close older Skyspace tabs and reload.'));
    opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>resolve(opening.result);
  });
}
async function transact(db,names,mode,run) {
  const transaction=db.transaction(names,mode);
  const finished=new Promise((resolve,reject)=>{
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(transaction.error??Error('Storage transaction aborted.'));
  });
  // Attach the rejection handler before awaiting any individual request.
  finished.catch(()=>{});
  try{
    const result=await run(name=>transaction.objectStore(name));
    await finished;
    return result;
  }catch(error){
    try{transaction.abort();}catch{/* already finished */}
    await finished.catch(()=>{});
    throw error;
  }
}

async function migrate(db) {
  await transact(db,stores,'readwrite',async store=>{
    const fs=store('files'),ss=store('settings');
    if(!await request(ss.get(installClientKey))){
      await request(ss.add({key:installClientKey,rev:1,value:crypto.randomUUID()}));
    }
    if(await request(store('metadata').get(migratedKey))){
      if(!await request(ss.get(preferencesKey))){
        await request(ss.add({key:preferencesKey,rev:1,value:readLegacyPreferences(localStorage)}));
      }
      return;
    }
    const legacy=readLegacyStorage(localStorage,starterFiles);
    const [fileKeys,settingKeys]=await Promise.all([request(fs.getAllKeys()),request(ss.getAllKeys())]);
    const wantedFiles=new Set(fileKeys),wantedSettings=new Set(settingKeys);
    for(const value of legacy.files){
      if(!wantedFiles.has(value.id)) fs.add({key:value.id,rev:1,value});
      wantedFiles.add(value.id);
    }
    for(const [key,value] of legacy.settings){
      if(!wantedSettings.has(key)) ss.add({key,rev:1,value});
      wantedSettings.add(key);
    }
    const [fileCount,settingCount]=await Promise.all([request(fs.count()),request(ss.count())]);
    if(fileCount!==wantedFiles.size||settingCount!==wantedSettings.size) throw Error('Migration count did not match the saved data.');
    await request(store('metadata').add({key:migratedKey,files:legacy.files.length,settings:legacy.settings.size}));
  });
}

let files=[];
let loading=true;
let globalError='';
let snapshot={files,loading,storageError:false,storageMessage:''};
const values=new Map();
const revisions={files:new Map(),settings:new Map()};
const pending={files:new Map(),settings:new Map()};
const problems={files:new Map(),settings:new Map()};
const subscribers=new Set();
const fileCommits=createFileCommitFeed();
// A tab session is a page lifetime. Reloads create a new session, and opener tabs cannot share its ID.
export const sessionId=crypto.randomUUID();
export const subscribeFileCommits=fileCommits.subscribe;
let db;
let channel;
let start;
let timer;
let queue=Promise.resolve();

function publish(){
  const storageMessage=globalError||problems.files.values().next().value||problems.settings.values().next().value||'';
  snapshot={files,loading,storageError:Boolean(storageMessage),storageMessage};
  for(const callback of subscribers) callback();
}
function serialize(task){
  const work=queue.then(task);
  queue=work.catch(()=>{});
  return work;
}
function subscribe(callback){
  subscribers.add(callback);ensureStarted();
  return ()=>subscribers.delete(callback);
}
function acceptRecord(store,record){
  const {key,value,rev}=record;
  if(rev<=(revisions[store].get(key)??0)) return;
  if(pending[store].has(key)){
    const conflict=Error('Newer revision');conflict.name='RevisionConflict';
    pending[store].get(key).blocked=true;
    problems[store].set(key,errorMessage(conflict));
    return;
  }
  revisions[store].set(key,rev);
  problems[store].delete(key);
  if(store==='settings'){values.set(key,key===preferencesKey?normalizePreferences(value):value);return;}
  const existing=files.some(file=>file.id===key);
  files=existing
    ? files.flatMap(file=>file.id===key?(value?[value]:[]):[file])
    : value?[...files,value]:files;
}
async function startStore(){
  try{
    db=await connect();
    db.onversionchange=()=>{db.close();db=null;globalError='Skyspace storage was updated in another tab. Reload this page.';publish();};
    await migrate(db);
    if(typeof BroadcastChannel==='function'){
      channel=new BroadcastChannel(databaseName);
      channel.onmessage=({data})=>{
        if(!data||!['files','settings'].includes(data.store)||typeof data.key!=='string')return;
        serialize(async()=>{
          if(!db)return;
          const record=await transact(db,[data.store],'readonly',store=>request(store(data.store).get(data.key)));
          if(record){acceptRecord(data.store,record);publish();}
        }).catch(error=>{globalError=errorMessage(error);publish();});
      };
    }
    const [records,settings]=await transact(db,['files','settings'],'readonly',store=>
      Promise.all([request(store('files').getAll()),request(store('settings').getAll())]));
    for(const record of records) acceptRecord('files',record);
    for(const record of settings) acceptRecord('settings',record);
  } catch(error) {
    db?.close();db=null;
    try{
      const legacy=readLegacyStorage(localStorage,starterFiles);
      files=legacy.files;
      for(const [key,value] of legacy.settings) values.set(key,value);
    }catch{files=starterFiles;}
    globalError=errorMessage(error);
  } finally {
    loading=false;
    publish();
  }
}
function ensureStarted(){
  if(start)return start;
  start=startStore();
  const flush=()=>{void flushStorage();};
  window.addEventListener('blur',flush);
  document.addEventListener('focusout',event=>{
    if(event.target.closest?.('input,textarea,select,[contenteditable]'))flush();
  });
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
  return start;
}

function stage(store,key,value,origin){
  const previous=pending[store].get(key);
  pending[store].set(key,{value,origin,blocked:previous?.blocked??false});
  clearTimeout(timer);
  timer=setTimeout(()=>{void flushStorage();},400);
}
async function writeOne(store,key,entry) {
  const expected=revisions[store].get(key)??0;
  // rev belongs to the IndexedDB record, increases once per durable file write, and never enters an exported file.
  const rev=expected+1;
  const record=store==='files'
    ? {key,rev,value:entry.value,origin:entry.origin,ts:new Date().toISOString()}
    : {key,rev,value:entry.value};
  try{
    await transact(db,[store],'readwrite',async get=>{
      const target=get(store),stored=await request(target.get(key));
      if((stored?.rev??0)!==expected){
        const error=Error('Newer revision');error.name='RevisionConflict';throw error;
      }
      await request(target.put(record));
    });
  }catch(error){
    if(error.name==='RevisionConflict'&&pending[store].has(key)) pending[store].get(key).blocked=true;
    problems[store].set(key,errorMessage(error));
    return;
  }
  revisions[store].set(key,rev);
  if(pending[store].get(key)===entry) pending[store].delete(key);
  problems[store].delete(key);
  if(store==='files')fileCommits.emit(fileCommitEvent(record));
  channel?.postMessage({store,key});
}
export async function flushStorage(){
  clearTimeout(timer);
  return serialize(async()=>{
    await ensureStarted();
    if(!db)return false;
    for(const store of ['files','settings']){
      for(const [key,entry] of [...pending[store]]){
        if(!entry.blocked&&pending[store].get(key)===entry) await writeOne(store,key,entry);
      }
    }
    publish();
    return !pending.files.size&&!pending.settings.size;
  });
}
export async function flushFile(id){
  await flushStorage();
  return Boolean(db&&!pending.files.has(id));
}
export function mutateFiles(transform,{origin='user'}={}){
  assertFileOrigin(origin);
  if(loading)return false;
  const remote=origin.startsWith('remote:');
  if(remote&&!db)return false;
  const before=new Map(files.map(file=>[file.id,file]));
  const next=transform(files).map(file=>
    !remote&&!before.has(file.id)&&!file.appearance&&['write','grid'].includes(file.kind)
      ? {...file,appearance:setting(preferencesKey).defaultCanvasAppearance}
      : file
  );
  const changes=[];
  for(const file of next){
    if(before.get(file.id)!==file) changes.push([file.id,file]);
    before.delete(file.id);
  }
  for(const id of before.keys()) changes.push([id,null]);
  // A server pull cannot discard a local draft. Sync can retry after resolving it.
  if(remote&&changes.some(([id])=>pending.files.has(id)))return false;
  for(const [id,file] of changes)stage('files',id,file,origin);
  files=next;
  publish();
  return Boolean(db);
}
export const workspaceSnapshot=()=>snapshot;
export const subscribeWorkspace=subscribe;
export const setting=key=>values.get(key)??(key===preferencesKey?defaultPreferences:key===installClientKey?null:arrayFallback);
export async function updateSetting(key,transform){
  await ensureStarted();
  if(!db)return false;
  const updated=transform(setting(key));
  const next=key===preferencesKey?normalizePreferences(updated):updated;
  values.set(key,next);
  stage('settings',key,next);
  publish();
  await flushStorage();
  return !pending.settings.has(key);
}

