import {Icon} from './icons.jsx';
import {editingOrigin} from './fileCommits.js';
import React, {useLayoutEffect, useRef, useState} from 'react';
import {ShapeGraphic, shapeLabel} from './ScriptShapes.jsx';

const minWidth = 80;
const minHeight = 48;
const shapeMinimum = 16;
const clamp = (value,min,max) => Math.min(Math.max(value,min), Math.max(min,max));
const radians = angle => angle * Math.PI / 180;
const degrees = angle => angle * 180 / Math.PI;
const normalizeAngle = angle => ((Math.round(angle) + 180) % 360 + 360) % 360 - 180;
const grips = ['nw','n','ne','e','se','s','sw','w'];
const gripNames = {nw:'top left',n:'top',ne:'top right',e:'right',se:'bottom right',s:'bottom',sw:'bottom left',w:'left'};

export function newTextBox(position = {}) {
  return {
    id:crypto.randomUUID(),x:60,y:90,w:260,h:112,angle:0,fill:null,border:null,
    direction:'horizontal',vertical:'top',padding:12,layer:'front',html:'',...position,
  };
}

export function fitTextBox(box, changes, bounds) {
  const next = {...box,...changes};
  next.w = Math.round(clamp(next.w, next.shape ? shapeMinimum : minWidth, Math.min(1000,bounds.width)));
  next.h = Math.round(clamp(next.h, next.shape ? shapeMinimum : minHeight, Math.min(900,bounds.height)));
  next.x = Math.round(clamp(next.x, 0, bounds.width - next.w));
  next.y = Math.round(clamp(next.y, 0, bounds.height - next.h));
  next.angle = normalizeAngle(next.angle);
  return next;
}

function resize(box, grip, dx, dy) {
  const cos = Math.cos(radians(box.angle));
  const sin = Math.sin(radians(box.angle));
  const side = grip.includes('e') ? 1 : grip.includes('w') ? -1 : 0;
  const edge = grip.includes('s') ? 1 : grip.includes('n') ? -1 : 0;
  const w = Math.max(box.shape ? shapeMinimum : minWidth,box.w + side * (dx * cos + dy * sin));
  const h = Math.max(box.shape ? shapeMinimum : minHeight,box.h + edge * (-dx * sin + dy * cos));
  const centerX = side * (w-box.w) / 2;
  const centerY = edge * (h-box.h) / 2;
  return {w,h,x:box.x+(box.w-w)/2+centerX*cos-centerY*sin,y:box.y+(box.h-h)/2+centerX*sin+centerY*cos};
}

export function TextBox({box,selected,sheet,onSelect,onChange,onRemove,onPaste,onKeyDown}) {
  const text = useRef(null);
  const pointer = useRef(null);
  const [preview,setPreview] = useState(null);
  const item = preview ?? box;
  const objectName = box.shape ? shapeLabel(box.shape).toLowerCase() : "text box";

  useLayoutEffect(() => {
    if (text.current && text.current.innerHTML !== box.html) text.current.innerHTML = box.html;
  }, [box.html]);

  function start(event, action) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(box.id);
    const page = sheet.current;
    const element = page.getBoundingClientRect();
    const scale = element.width / page.clientWidth;
    const centerX = element.left + (box.x + box.w / 2) * scale;
    const centerY = element.top + (box.y + box.h / 2) * scale;
    pointer.current = {
      action,origin:box,scale,centerX,centerY,x:event.clientX,y:event.clientY,
      startAngle:Math.atan2(event.clientY-centerY,event.clientX-centerX),
      bounds:{width:page.clientWidth,height:page.clientHeight},next:null,
    };
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event) {
    const active = pointer.current;
    if (!active) return;
    const {origin,action,scale,bounds} = active;
    const dx = (event.clientX-active.x) / scale;
    const dy = (event.clientY-active.y) / scale;
    let changes;
    if (action === 'move') {
      changes = {x:origin.x+dx,y:origin.y+dy};
    } else if (action === 'rotate') {
      const actual = Math.atan2(event.clientY-active.centerY,event.clientX-active.centerX);
      const angle = origin.angle + degrees(actual-active.startAngle);
      changes = {angle:event.shiftKey ? Math.round(angle/15)*15 : angle};
    } else {
      changes = resize(origin,action,dx,dy);
    }
    active.next = fitTextBox(origin,changes,bounds);
    setPreview(active.next);
  }
  function finish(save) {
    const next = pointer.current?.next;
    pointer.current = null;
    setPreview(null);
    if (next && save) onChange(box.id,{x:next.x,y:next.y,w:next.w,h:next.h,angle:next.angle});
  }
  function key(event, action) {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onRemove(box.id);
      return;
    }
    const offset = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!offset) return;
    event.preventDefault();
    const step = event.shiftKey ? 15 : 4;
    const [x,y] = offset.map(direction => direction*step);
    if (action === 'move') onChange(box.id,{x:box.x+x,y:box.y+y});
    else if (action === 'rotate') onChange(box.id,{angle:box.angle+x+y});
    else onChange(box.id,resize(box,action,x,y));
  }
  function handle(action) {
    return {
      onPointerDown:event => start(event,action), onPointerMove:move,
      onPointerUp:() => finish(true), onPointerCancel:() => finish(false),
      onKeyDown:event => key(event,action),
    };
  }
  return <div className="write-floating-box" data-box-id={box.id} data-selected={selected} data-layer={item.layer} data-shape={item.shape}
    style={{left:item.x,top:item.y,width:item.w,height:item.h,transform:`rotate(${item.angle}deg)`,backgroundColor:item.fill ?? undefined,border:item.border ? '1px solid ' + item.border : undefined}}
    onPointerDown={() => onSelect(box.id)}>
    {box.shape && <button type="button" className="script-shape-body" aria-label={shapeLabel(box.shape)}
      {...handle("move")} onFocus={() => onSelect(box.id)}>
      <ShapeGraphic shape={box.shape} />
    </button>}
    {selected && <div className="write-box-handles">
      <button type="button" className="write-box-move" aria-label={"Move " + objectName} title="Drag or use arrow keys to move" {...handle('move')}>✥</button>
      <button type="button" className="write-box-rotate" aria-label={"Rotate " + objectName} title="Drag to rotate. Hold Shift to snap." {...handle('rotate')}><Icon name="rotate" size={16}/></button>
      {grips.map(grip => <button type="button" tabIndex={grip === 'se' ? 0 : -1} key={grip} className="write-box-grip" data-grip={grip} aria-label={'Resize ' + objectName + ' from ' + gripNames[grip]} {...handle(grip)} />)}
    </div>}
    {!box.shape && <div className="write-box-text-space" data-align={item.vertical} data-direction={item.direction} style={{padding:item.padding}}>
      <div ref={text} className="write-box-text" contentEditable suppressContentEditableWarning role="textbox" aria-label="Text box content" aria-multiline="true"
        data-placeholder="Type here" onFocus={() => onSelect(box.id)} onInput={event => onChange(box.id,{html:event.currentTarget.innerHTML},editingOrigin(event.nativeEvent.inputType))}
        onPaste={onPaste} onDrop={event=>event.preventDefault()} onKeyDown={onKeyDown} />
    </div>}
  </div>;
}

function Measure({name,value,min,max,onChange}) {
  return <label>{name}<input aria-label={name} type="number" min={min} max={max} step="1" key={value} defaultValue={value}
    onBlur={event => { const next = event.currentTarget.valueAsNumber; if (Number.isFinite(next) && next !== value) onChange(next); }}
    onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}} /></label>;
}
export function BoxControls({box,boxes,onSelect,onChange,onCopy,onRemove}) {
  return <div className="write-box-controls" role="group" aria-label="Object controls">
    <label>Object <select aria-label="Select object" value={box?.id ?? ''} onChange={event => onSelect(event.target.value)}>
      <option value="" disabled>Choose object</option>
      {boxes.map((item,index) => <option key={item.id} value={item.id}>{item.shape ? shapeLabel(item.shape) : "Text box"} {index+1}</option>)}
    </select></label>
    {box && <>
      {[['w','Width',box.shape ? shapeMinimum : minWidth,1000],['h','Height',box.shape ? shapeMinimum : minHeight,900],['angle','Rotation',-180,180],['padding','Padding',0,32]].filter(([key]) => !box.shape || key !== 'padding').map(([key,label,min,max]) =>
        <Measure key={key} name={label} value={box[key]} min={min} max={max} onChange={value => onChange(box.id,{[key]:clamp(value,min,max)})} />)}
      {!box.shape && <><label>Text direction <select aria-label="Text direction" value={box.direction} onChange={event => onChange(box.id,{direction:event.target.value})}><option value="horizontal">Horizontal</option><option value="clockwise">Rotate 90°</option><option value="counterclockwise">Rotate 270°</option></select></label>
      <label>Text position <select aria-label="Vertical text position" value={box.vertical} onChange={event => onChange(box.id,{vertical:event.target.value})}><option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></label></>}
      <label>Layer <select aria-label="Object layer" value={box.layer} onChange={event => onChange(box.id,{layer:event.target.value})}><option value="front">In front of text</option><option value="behind">Behind text</option></select></label>
      {!box.shape && <><label><input type="checkbox" checked={Boolean(box.fill)} onChange={event => onChange(box.id,{fill:event.target.checked ? '#f5f2ff' : null})} /> Fill</label>
      {box.fill && <input type="color" aria-label="Text box fill color" value={box.fill} onInput={event => onChange(box.id,{fill:event.currentTarget.value})} />}
      <label><input type="checkbox" checked={Boolean(box.border)} onChange={event => onChange(box.id,{border:event.target.checked ? '#8b7cdb' : null})} /> Border</label>
      {box.border && <input type="color" aria-label="Text box border color" value={box.border} onInput={event => onChange(box.id,{border:event.currentTarget.value})} />}
      </>}
      <button type="button" className="soft-button" onClick={() => onCopy(box)}>Duplicate</button>
      <button type="button" className="soft-button" onClick={() => onRemove(box.id)}>Delete</button>
    </>}
  </div>;
}

