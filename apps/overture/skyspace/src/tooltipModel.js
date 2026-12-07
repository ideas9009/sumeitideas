export const tooltipTiming=Object.freeze({open:400,describe:1000,leave:110,touch:550});

export function tooltipTransition(state,event,now) {
  const {type,anchor}=event;
  if(type==='dismiss')return null;
  if(type==='enter'){
    if(state?.anchor===anchor&&state.input!=='touch'){
      return {...state,[event.input==='focus'?'focused':'hovered']:true,hideAt:null};
    }
    if(state?.anchor===anchor&&state.input==='touch'&&event.input==='focus')return state;
    const touch=event.input==='touch';
    const adjacent=state&&state.phase!=='waiting'&&!touch&&state.input!=='touch';
    return {
      anchor,command:event.command,input:event.input,compact:event.compact||touch,
      phase:adjacent?'compact':'waiting',
      showAt:adjacent?null:now+(touch?tooltipTiming.touch:tooltipTiming.open),
      describeAt:event.compact||touch?null:now+tooltipTiming.describe,
      hideAt:null,hovered:event.input==='hover',focused:event.input==='focus',overCard:false,
    };
  }
  if(!state||(anchor&&state.anchor!==anchor))return state;
  if(type==='tick'){
    if(state.hideAt!==null&&now>=state.hideAt)return null;
    if(state.describeAt!==null&&now>=state.describeAt){
      return {...state,phase:'detailed',showAt:null,describeAt:null};
    }
    if(state.showAt!==null&&now>=state.showAt)return {...state,phase:'compact',showAt:null};
    return state;
  }
  if(type==='blur')return null;
  if(type==='release')return state.input==='touch'&&state.phase==='waiting'?null:state;
  if(type==='card-enter')return {...state,overCard:true,hideAt:null};
  const key=({leave:'hovered',depart:'focused','card-leave':'overCard'})[type];
  if(!key)return state;
  const next={...state,[key]:false};
  if(next.hovered||next.focused||next.overCard||next.input==='touch')return next;
  if(next.phase==='waiting')return null;
  return {...next,hideAt:now+tooltipTiming.leave};
}

export function nextTooltipDeadline(state) {
  if(!state)return null;
  const times=[state.showAt,state.describeAt,state.hideAt].filter(time=>time!==null);
  return times.length?Math.min(...times):null;
}

export function tooltipPosition(anchor,size,viewport,{gap=8,margin=8}={}) {
  const minX=(viewport.left??0)+margin,minY=(viewport.top??0)+margin;
  const maxX=Math.max(minX,minX+viewport.width-2*margin-size.width);
  const maxY=Math.max(minY,minY+viewport.height-2*margin-size.height);
  const below=anchor.bottom+gap,above=anchor.top-gap-size.height;
  const flip=below>maxY&&(above>=minY||anchor.top-minY>minY+viewport.height-2*margin-anchor.bottom);
  return {
    left:Math.max(minX,Math.min(maxX,(anchor.left+anchor.right-size.width)/2)),
    top:Math.max(minY,Math.min(maxY,flip?above:below)),
    placement:flip?'top':'bottom',
  };
}

