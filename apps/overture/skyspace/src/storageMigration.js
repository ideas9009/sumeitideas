import {preferencesKey,readLegacyPreferences} from './preferences.js';
import {isRecord,migrateGrid,migrateWorkspaceFile} from './fileSchema.js';

export const filesKey='overture-skyspace-files-v1';
export const fontsKey='overture-skyspace-fonts-v1';
export const templatesKey='overture-skyspace-stage-templates-v1';
export const checkpointPrefix='skyspace-checkpoints-';

function readList(storage,key,fallback=[]) {
  const raw=storage.getItem(key);
  if(raw===null) return fallback;
  const data=JSON.parse(raw);
  if(!Array.isArray(data)) throw Error('The saved data for '+key+' is not a list.');
  return data;
}

export function readLegacyStorage(storage,starterFiles,now=new Date().toISOString()) {
  const used=new Set();
  const files=readList(storage,filesKey,starterFiles).map(file=>{
    if(!isRecord(file)||!['write','grid','deck'].includes(file.kind)) throw Error('A saved Skyspace file has an invalid type.');
    return migrateWorkspaceFile(file,used,now);
  });
  const kindById=new Map(files.map(({id,kind})=>[id,kind]));
  const settings=new Map([[fontsKey,readList(storage,fontsKey)],[templatesKey,readList(storage,templatesKey)],[preferencesKey,readLegacyPreferences(storage)]]);
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(checkpointPrefix)) continue;
    const versions=readList(storage,key);
    settings.set(key,versions.map(version=>{
      if(!isRecord(version?.data)) return version;
      const kind=kindById.get(key.slice(checkpointPrefix.length));
      if(kind!=='grid'&&(kind||!Array.isArray(version.data.sheets)&&!isRecord(version.data.content))) return version;
      return {...version,data:migrateGrid(version.data)};
    }));
  }
  return {files,settings};
}

