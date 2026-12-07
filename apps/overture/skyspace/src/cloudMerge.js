const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const isNamed=value=>object(value)&&typeof value.id==='string';
const missing=Symbol('missing value');

export function sameCloudValue(a,b){
  if(Object.is(a,b))return true;
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((value,index)=>sameCloudValue(value,b[index]));
  if(!object(a)||!object(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&sameCloudValue(a[key],b[key]));
}

function changedSpan(base,changed){
  let start=0,end=base.length,changedEnd=changed.length;
  while(start<end&&start<changedEnd&&base[start]===changed[start])start++;
  while(end>start&&changedEnd>start&&base[end-1]===changed[changedEnd-1]){end--;changedEnd--;}
  return {start,end,text:changed.slice(start,changedEnd)};
}

function combineText(base,local,remote){
  const a=changedSpan(base,local),b=changedSpan(base,remote);
  const [left,right]=b.end<=a.start?[b,a]:a.end<=b.start?[a,b]:[];
  if(!left)return null;
  return base.slice(0,left.start)+left.text+base.slice(left.end,right.start)+right.text+base.slice(right.end);
}

function mergeableLists(base,local,remote){
  const all=[base,local,remote];
  return all.every(list=>list.every(isNamed)&&new Set(list.map(item=>item.id)).size===list.length);
}

function mergeNamedList(base,local,remote,path,merge,clash){
  const maps=[base,local,remote].map(list=>new Map(list.map(item=>[item.id,item])));
  const [before,left,right]=maps;
  const prior=[...before.keys()];
  const ids=map=>[...map.keys()];
  const retainedOrder=map=>ids(map).filter(id=>before.has(id));
  const a=retainedOrder(left),b=retainedOrder(right);
  const moved=order=>!sameCloudValue(order,prior.filter(id=>order.includes(id)));
  if(moved(a)&&moved(b)&&!sameCloudValue(a,b))return clash(path,remote);
  const [first,second]=moved(a)&&!moved(b)?[left,right]:[right,left];
  const order=ids(first);
  for(const [index,id] of ids(second).entries()){
    if(order.includes(id))continue;
    const neighbors=ids(second);
    const previous=neighbors.slice(0,index).reverse().find(key=>order.includes(key));
    const next=neighbors.slice(index+1).find(key=>order.includes(key));
    order.splice(previous?order.indexOf(previous)+1:next?order.indexOf(next):order.length,0,id);
  }
  return order.flatMap(id=>{
    const value=merge(...maps.map(map=>map.has(id)?map.get(id):missing),[...path,id]);
    return value===missing?[]:[value];
  });
}

export function mergeCloudDocuments(base,local,remote){
  const conflicts=[];
  function clash(path,value){
    conflicts.push(path.join('.'));
    return value;
  }
  function merge(before,left,right,path){
    if(sameCloudValue(left,right)||sameCloudValue(right,before))return left;
    if(sameCloudValue(left,before))return right;
    if(path.length===1&&path[0]==='updated')return right;
    if(before===missing||left===missing||right===missing)return clash(path,right);
    if(object(before)&&object(left)&&object(right)){
      const keys=new Set([...Object.keys(before),...Object.keys(left),...Object.keys(right)]);
      return Object.fromEntries([...keys].flatMap(key=>{
        const value=merge(...[before,left,right].map(item=>Object.hasOwn(item,key)?item[key]:missing),[...path,key]);
        return value===missing?[]:[[key,value]];
      }));
    }
    if(Array.isArray(before)&&Array.isArray(left)&&Array.isArray(right)){
      if(mergeableLists(before,left,right))return mergeNamedList(before,left,right,path,merge,clash);
      if(before.length===left.length&&left.length===right.length)return right.map((value,index)=>merge(before[index],left[index],value,[...path,index]));
    }
    if(typeof before==='string'&&typeof left==='string'&&typeof right==='string'){
      const field=path.at(-1);
      if(field==='html'||field==='content'&&path.length===1||['text','body','notes'].includes(field)){
        const merged=combineText(before,left,right);
        if(merged!==null)return merged;
      }
    }
    return clash(path,right);
  }
  const document=merge(base,local,remote,[]);
  return {document,conflicts};
}

export function mapTextOffset(before,after,position){
  const change=changedSpan(before,after);
  if(position<=change.start)return position;
  if(position>=change.end)return position+change.text.length-(change.end-change.start);
  return change.start+Math.min(position-change.start,change.text.length);
}
