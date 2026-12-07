import {nextTooltipDeadline,tooltipTransition} from './tooltipModel.js';

let current=null;
let timer;
const subscribers=new Set();
export const tooltipSnapshot=()=>current;
export function subscribeTooltip(callback){
  subscribers.add(callback);
  return ()=>subscribers.delete(callback);
}
export function sendTooltip(event){
  const now=performance.now();
  const next=tooltipTransition(current,event,now);
  if(next!==current){
    current=next;
    for(const callback of subscribers)callback();
  }
  clearTimeout(timer);
  const deadline=nextTooltipDeadline(current);
  if(deadline!==null)timer=setTimeout(()=>sendTooltip({type:'tick'}),Math.max(1,Math.ceil(deadline-now)));
}
export function activeTooltip(anchor){
  return current?.anchor===anchor&&current.phase!=='waiting';
}

