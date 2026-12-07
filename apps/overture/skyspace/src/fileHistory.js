export const editableFields={
  write:['title','content','boxes','layout','captions','comments','appearance'],
  grid:['title','sheets','activeSheet','appearance'],
  deck:['title','content','appearance'],
};

export function historyPatch(latest,patch,skipText=false) {
  const before={},after={};
  for(const key of editableFields[latest.kind]){
    if(!Object.hasOwn(patch,key)||patch[key]===latest[key]||skipText&&(key==='content'||key==='boxes'))continue;
    before[key]=latest[key];after[key]=patch[key];
  }
  return Object.keys(before).length?{before,after}:null;
}
export function historyValue(latest,entry,redo) {
  const values=redo?entry.after:entry.before;
  if(!Object.hasOwn(values,'boxes'))return values;
  const boxes=values.boxes?.map(box=>{
    const live=latest.boxes?.find(item=>item.id===box.id);
    return live?{...box,html:live.html}:box;
  });
  return {...values,boxes};
}

