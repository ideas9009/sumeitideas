import {extent,makeSheet} from './gridModel.js';

export const nativeFormat='Overture Skyspace';
export const nativeVersion=2;
export const isRecord=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));

export const validId=value=>typeof value==='string'&&/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,119}$/u.test(value);
export function uniqueId(value,used=new Set(),generate=()=>crypto.randomUUID()) {
  let id=value;
  if(!validId(id)||used.has(id)) do {id=generate();} while(used.has(id));
  used.add(id);
  return id;
}
export function validTimestamp(value) {
  return typeof value==='string'&&value.length<=35&&/^\d{4}-\d\d-\d\dT/.test(value)&&Number.isFinite(Date.parse(value));
}

export function migrateGrid(file) {
  const {content,formatting,sheets:source,activeSheet,...rest}=file;
  const used=new Set();
  const sheets=(Array.isArray(source)?source.filter(isRecord):[]).map(sheet=>{
    const id=uniqueId(sheet.id,used);
    const size=extent(sheet);
    return {...size,...sheet,id,content:isRecord(sheet.content)?sheet.content:{},formatting:isRecord(sheet.formatting)?sheet.formatting:{}};
  });
  if(!sheets.length) sheets.push({...makeSheet('Sheet 1',isRecord(content)?content:{},isRecord(formatting)?formatting:{}),id:'legacy'});
  return {...rest,sheets,activeSheet:(sheets.find(sheet=>sheet.id===activeSheet)??sheets[0]).id};
}

export const migrations={1:data=>{
  if(data.kind==='grid'&&!isRecord(data.content)&&!Array.isArray(data.sheets)) {
    throw Error('The contents do not match this Skyspace file type.');
  }
  return {...(data.kind==='grid'?migrateGrid(data):data),version:2};
}};

export function migrateEnvelope(data) {
  if(!isRecord(data)||data.format!==nativeFormat||!Number.isInteger(data.version)||data.version<1) {
    throw Error('Choose a supported .script, .grid, or .stage file.');
  }
  if(data.version>nativeVersion) throw Error('This Skyspace file uses version '+data.version+'. Update Skyspace to open it.');
  while(data.version<nativeVersion) data=migrations[data.version](data);
  if(data.kind==='grid') {
    const {content,formatting,...rest}=data;
    return rest;
  }
  return data;
}

export function migrateWorkspaceFile(file,used,now) {
  const updated=validTimestamp(file.updated)?file.updated:now;
  return {...(file.kind==='grid'?migrateGrid(file):file),id:uniqueId(file.id,used),created:validTimestamp(file.created)?file.created:updated,updated};
}

export function importIntoWorkspace(files,file,choice) {
  const found=files.find(item=>item.id===file.id);
  if(!found) return [file,...files];
  if(choice==='replace') return files.map(item=>item.id===file.id?file:item);
  if(choice==='copy') return [{...file,id:uniqueId(null,new Set(files.map(item=>item.id)))},...files];
  throw Error('A file with this ID already exists. Choose Replace or Keep both.');
}

