export const installClientKey='installClientId';
const localOrigins=new Set(['user','undo','import']);

export function assertFileOrigin(origin) {
  if(!localOrigins.has(origin)&&!(typeof origin==='string'&&/^remote:[A-Za-z0-9_-]{1,128}$/.test(origin))) {
    throw new TypeError('Invalid file change origin');
  }
}

export function editingOrigin(inputType) {
  return inputType==='historyUndo'||inputType==='historyRedo'?'undo':'user';
}

export function fileCommitEvent(record) {
  return Object.freeze({
    fileId:record.key,rev:record.rev,origin:record.origin,kind:record.value===null?'delete':'upsert',ts:record.ts,
  });
}

export function createFileCommitFeed() {
  const listeners=new Set();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return ()=>listeners.delete(listener);
    },
    emit(event) {
      for(const listener of [...listeners]){
        try{listener(event);}catch{/* A listener cannot turn a durable write into a failed save. */}
      }
    },
  };
}

