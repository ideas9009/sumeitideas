let connection;
const documentTab=(()=>{
  try{
    const key='skyspace-collaboration-tab';
    let value=sessionStorage.getItem(key);
    if(!value){value=crypto.randomUUID();sessionStorage.setItem(key,value);}
    return value;
  }catch{return crypto.randomUUID();}
})();

function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const request=indexedDB.open('overture-skyspace-cloud-drafts',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  }).catch(error=>{connection=null;throw error;});
  return connection;
}

async function draftOperation(account,file,mode,operation){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('drafts',mode);
    const request=operation(transaction.objectStore('drafts'),[account,file,documentTab]);
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error??request.error??Error('Draft could not be stored'));
  });
}

export const readCloudDraft=(account,file)=>draftOperation(account,file,'readonly',(store,key)=>store.get(key));
export const persistCloudDraft=(account,file,value)=>draftOperation(account,file,'readwrite',(store,key)=>value?store.put(value,key):store.delete(key));
