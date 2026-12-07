import React,{forwardRef,useEffect,useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './icons.jsx';
import {ariaShortcuts,commandFor,commandId,formatShortcut} from './commandRegistry.js';
import {activeTooltip,sendTooltip,subscribeTooltip,tooltipSnapshot} from './tooltipController.js';
import {tooltipPosition} from './tooltipModel.js';

export function Button({tone='secondary',...props}) {
  return <button type="button" {...props} className={'sky-button '+tone+' '+(props.className ?? '')}/>;
}
export function Segments({label,value,options,onChange}) {
  return <div className="sky-segments" role="group" aria-label={label}>{options.map(([key,text]) =>
    <Button key={key} tone="ghost" aria-pressed={value===key} onClick={()=>onChange(key)}>{text}</Button>)}</div>;
}
export function Switch({label,checked,onChange}) {
  return <button type="button" className="sky-switch" role="switch" aria-checked={checked} onClick={()=>onChange(!checked)}><i aria-hidden="true"/>{label}</button>;
}
export function Precision({label,value,min,max,step=1,onChange}) {
  return <label className="sky-precision"><span>{label}</span><input type="range" aria-label={label+' slider'} {...{min,max,step,value}} onChange={e=>onChange(Number(e.target.value))}/>
    <input type="number" aria-label={label} key={value} defaultValue={value} {...{min,max,step}} onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber)) onChange(Math.min(max,Math.max(min,e.target.valueAsNumber)));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>;
}
export function Stepper({label,value,min,max,onChange,slider=false}) {
  function commit(input){
    if(!Number.isFinite(input.valueAsNumber)){input.value=value;return;}
    const next=Math.max(min,Math.min(max,Math.round(input.valueAsNumber)));
    input.value=next;
    if(next!==value)onChange(next);
  }
  return <div className="sky-stepper">
    <span>{label}</span>
    <div className="sky-stepper-value">
      <IconButton compact icon="minus" label={'Decrease '+label.toLowerCase()} disabled={value<=min}
        onMouseDown={event=>event.preventDefault()} onClick={()=>onChange(value-1)}/>
      <input type="number" aria-label={label} key={value} defaultValue={value} min={min} max={max}
        onBlur={event=>commit(event.currentTarget)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/>
      <IconButton compact icon="plus" label={'Increase '+label.toLowerCase()} disabled={value>=max}
        onMouseDown={event=>event.preventDefault()} onClick={()=>onChange(value+1)}/>
    </div>
    {slider&&<input type="range" aria-label={label+' slider'} min={min} max={max} value={value}
      onChange={event=>onChange(Number(event.target.value))}/>}
  </div>;
}
export function Section({title,children,contentClassName,initiallyOpen=true}) {
  return <details className="sky-disclosure" open={initiallyOpen}><summary><Icon name="chevron" size={14}/>{title}</summary>
    {contentClassName?<div className={contentClassName}>{children}</div>:children}</details>;
}
export const Disclosure=Section;
export function FieldLabel({children}) {
  return <span className="sky-field-label">{children}</span>;
}
export function IconSegments({label,value,options,onChange}) {
  return <div className="sky-segments sky-icon-segments" role="group" aria-label={label}>{options.map(([key,text,icon])=>
    <IconButton compact key={key} icon={icon} label={text} aria-pressed={key===value} onClick={()=>onChange(key)}/>)}</div>;
}
export function SwatchGrid({label,colors,value,onChange}) {
  return <div className="sky-swatch-field" role="group" aria-label={label}>
    <FieldLabel>{label}</FieldLabel>
    <div className="sky-swatches">
      {colors.map(color=><Button key={color} tone="ghost" className="sky-swatch" aria-label={'Apply fill '+color}
        aria-pressed={value===color} onClick={()=>onChange(color)}><i style={{backgroundColor:color}}/></Button>)}
      <Button tone="ghost" className="sky-swatch" title="No fill" aria-label="Clear fill" aria-pressed={!value} onClick={()=>onChange(undefined)}>
        <i><Icon name="slash" size={14}/></i>
      </Button>
      <label className="sky-swatch sky-swatch-custom" title="Custom color">
        <i><Icon name="plus" size={14}/></i><input type="color" aria-label="Custom cell fill" value={value??'#ffffff'} onChange={event=>onChange(event.target.value)}/>
      </label>
    </div>
  </div>;
}
export function ColorSwatch({label,value,onChange}) {
  return <label className="sky-swatch sky-swatch-custom" title={label}>
    <i style={{backgroundColor:value}}/><input type="color" aria-label={label} value={value} onChange={event=>onChange(event.target.value)}/>
  </label>;
}
export function Appearance({value,onChange}) {
  return <Disclosure title="Canvas appearance"><Segments label="Canvas appearance" value={value ?? 'light'} options={[['light','Light'],['warm','Warm Paper'],['dark','Matte Dark']]} onChange={onChange}/></Disclosure>;
}

export const IconButton=forwardRef(function IconButton({
  as:Element='button',icon,command,label,kind,compact=false,showLabel=false,disabled=false,iconEnd=false,
  tone='ghost',className='',children,onClick,...props
},forwardedRef){
  const node=useRef(null);
  const gesture=useRef(null);
  const held=useRef(false);
  const metadata=commandFor(command??commandId(label??icon),kind,label);
  const tooltipOpen=useSyncExternalStore(subscribeTooltip,()=>activeTooltip(node.current)===true);
  function setRef(element){
    node.current=element;
    if(typeof forwardedRef==='function')forwardedRef(element);
    else if(forwardedRef)forwardedRef.current=element;
  }
  function enter(input){sendTooltip({type:'enter',anchor:node.current,command:metadata,compact,input});}
  function release(){sendTooltip({type:'release',anchor:node.current});gesture.current=null;}
  function dismiss(){sendTooltip({type:'dismiss'});}
  return <Element {...(Element==='button'?{type:'button'}:{})} {...props} ref={setRef}
    className={'sky-button '+tone+' sky-icon-button '+className}
    aria-label={metadata.label} aria-disabled={disabled||undefined}
    aria-keyshortcuts={ariaShortcuts(metadata)||undefined} aria-description={metadata.description||undefined}
    aria-describedby={tooltipOpen?'skyspace-command-tooltip':undefined} data-rich-icon=""
    onPointerEnter={event=>{if(event.pointerType!=='touch')enter('hover');}}
    onPointerLeave={event=>{if(event.pointerType!=='touch')sendTooltip({type:'leave',anchor:node.current});}}
    onFocus={()=>{if(node.current.matches(':focus-visible'))enter('focus');}}
    onBlur={event=>sendTooltip({type:event.relatedTarget?.closest?.('[data-rich-icon]')?'depart':'blur',anchor:node.current})}
    onPointerDown={event=>{
      held.current=false;
      if(event.pointerType!=='touch')return;
      gesture.current={x:event.clientX,y:event.clientY,id:event.pointerId};
      enter('touch');
    }}
    onPointerMove={event=>{
      const start=gesture.current;
      if(start?.id===event.pointerId&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>10){
        gesture.current=null;
        if(tooltipSnapshot()?.anchor===node.current)dismiss();
      }
    }}
    onPointerUp={event=>{
      if(gesture.current?.id!==event.pointerId)return;
      held.current=Boolean(activeTooltip(node.current)&&tooltipSnapshot()?.input==='touch');
      release();
    }}
    onPointerCancel={()=>{gesture.current=null;if(tooltipSnapshot()?.anchor===node.current)dismiss();}}
    onContextMenu={event=>{if(gesture.current||held.current)event.preventDefault();}}
    onClick={event=>{
      if(held.current&&event.detail!==0){held.current=false;event.preventDefault();return;}
      held.current=false;
      dismiss();
      if(disabled){event.preventDefault();return;}
      onClick?.(event);
    }}>
    {!iconEnd&&<Icon name={icon} size={18}/>}
    {(showLabel||children)&&<span className="sky-inline-label">{children??metadata.label}</span>}
    {iconEnd&&<Icon name={icon} size={14}/>}
  </Element>;
});

export function RichTooltip(){
  const state=useSyncExternalStore(subscribeTooltip,tooltipSnapshot);
  const card=useRef(null);
  const shown=state&&state.phase!=='waiting';
  useEffect(()=>{
    function dismiss(){sendTooltip({type:'dismiss'});}
    function escape(event){if(event.key==='Escape')dismiss();}
    function outside(event){
      const active=tooltipSnapshot();
      if(active&&!active.anchor.contains(event.target)&&!card.current?.contains(event.target))dismiss();
    }
    window.addEventListener('scroll',dismiss,true);
    window.addEventListener('resize',dismiss);
    window.addEventListener('blur',dismiss);
    document.addEventListener('keydown',escape,true);
    document.addEventListener('pointerdown',outside,true);
    return ()=>{
      window.removeEventListener('scroll',dismiss,true);
      window.removeEventListener('resize',dismiss);
      window.removeEventListener('blur',dismiss);
      document.removeEventListener('keydown',escape,true);
      document.removeEventListener('pointerdown',outside,true);
      dismiss();
    };
  },[]);
  useLayoutEffect(()=>{
    if(!shown||!card.current)return;
    const anchor=state.anchor;
    if(!anchor.isConnected||!anchor.getClientRects().length){sendTooltip({type:'dismiss'});return;}
    const view=window.visualViewport;
    const {left,top,placement}=tooltipPosition(anchor.getBoundingClientRect(),card.current.getBoundingClientRect(),{
      width:view?.width??window.innerWidth,height:view?.height??window.innerHeight,
      left:view?.offsetLeft??0,top:view?.offsetTop??0,
    });
    Object.assign(card.current.style,{left:left+'px',top:top+'px'});
    card.current.dataset.placement=placement;
  },[shown,state]);
  if(!shown)return null;
  const shortcut=formatShortcut(state.command);
  return createPortal(<div id="skyspace-command-tooltip" className="sky-rich-tooltip" role="tooltip" ref={card}
    onPointerEnter={()=>sendTooltip({type:'card-enter'})} onPointerLeave={()=>sendTooltip({type:'card-leave'})}
    onClick={()=>sendTooltip({type:'dismiss'})}>
    <div className="sky-tooltip-title"><strong>{state.command.label}</strong>{shortcut&&<kbd>{shortcut}</kbd>}</div>
    {state.phase==='detailed'&&state.command.description&&<p>{state.command.description}</p>}
  </div>,document.body);
}

