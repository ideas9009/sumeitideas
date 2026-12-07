import {isCommandShortcut} from './commandRegistry.js';
import {InspectorPanel} from './InspectorPanel.jsx';
import {Button,Disclosure,FieldLabel,Precision} from './SkyspaceUI.jsx';
import {StageEmbed,StageTable,StageTemplates,grips,positions,useStageTemplates,selectionBounds,transformSelection} from './StageExtensions.jsx';
import {chartHTML} from './exporters.js';
import {ArrangeObjects} from './ExpertControls.jsx';
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {blankSlide} from './data.js';
import {Icon} from './icons.jsx';
import {Formatting, textStyle} from './Typography.jsx';
import {maxImportBytes, maxStageImageBytes, safeStageImage, serializeFile, stageImageTypes} from './nativeFiles.js';
import {StageAnimations, StageDesign, StageTransitions} from './StageControls.jsx';
import {StagePlayback} from './StagePlayback.jsx';
import {designFor, sizeFor} from './stageModel.js';

const deckWidth = 960;
const deckHeight = 540;
const shapes = ['rectangle','ellipse','diamond','triangle'];
const legacyTitle = 'slide-title';
const legacyBody = 'slide-body';
const layouts = [['title-body','Title and body'],['title','Title only'],['columns','Two columns'],['blank','Blank']];
const alignments = [
  ['Left', () => ({x:0})], ['Center', item => ({x:Math.round((deckWidth-item.w)/2)})], ['Right', item => ({x:deckWidth-item.w})],
  ['Top', () => ({y:0})], ['Middle', item => ({y:Math.round((deckHeight-item.h)/2)})], ['Bottom', item => ({y:deckHeight-item.h})],
];

function objectsFor(slide) {
  return slide.objects ?? [
    {id:legacyTitle,type:'text',text:slide.title ?? '',x:72,y:130,w:816,h:105,format:{size:60,bold:true}},
    {id:legacyBody,type:'text',text:slide.body ?? '',x:72,y:257,w:816,h:165,format:{size:32}},
  ];
}
function newSlide(layout, previous) {
  const {theme,designVariant,size,background,backgroundEnd,backgroundAngle,hideMotif} = previous;
  const slide = {...blankSlide(),theme,designVariant,size,background,backgroundEnd,backgroundAngle,hideMotif};
  if (layout === 'title-body') return slide;
  const [title, body] = objectsFor(slide);
  if (layout === 'blank') return {...slide,objects:[]};
  if (layout === 'title') return {...slide,objects:[title]};
  return {...slide,objects:[
    {...title,y:56}, {...body,y:198,w:390,h:270},
    {...body,id:crypto.randomUUID(),x:498,y:198,w:390,h:270},
  ]};
}
function objectStyle(item) {
  const style = {
    left: item.x / deckWidth * 100 + '%',
    top: item.y / deckHeight * 100 + '%',
    width: item.w / deckWidth * 100 + '%',
    height: item.h / deckHeight * 100 + '%',
  };
  if (['image','table','chart'].includes(item.type)) return style;
  if (item.type !== 'text') return {...style,backgroundColor:item.fill};
  return {...style,...textStyle(item.format),fontSize:((item.format?.size ?? 32) / deckWidth * 100) + 'cqw',letterSpacing:((item.format?.letterSpacing??0)/9.6)+'cqw'};
}
function SlidePicture({item}) {
  return <img className="stage-picture" src={item.src} alt={item.alt ?? ''} draggable={false} />;
}
function Canvas({slide, objects = objectsFor(slide), canvas, children, onBlankClick, thumbnail, playback, canvasEvents}) {
  const Surface = thumbnail ? 'span' : 'div';
  const design = designFor(slide);
  const color = slide.background ?? design.background;
  const background = slide.backgroundEnd ? 'linear-gradient(' + (slide.backgroundAngle ?? 135) + 'deg,' + color + ',' + slide.backgroundEnd + ')' : color;
  return <Surface className="slide-canvas" data-motif={slide.hideMotif ? undefined : design.motif} style={{background,color:design.foreground,'--stage-design-accent':design.accent,'--stage-ratio':sizeFor(slide).ratio}} ref={canvas} {...canvasEvents} onPointerDown={event => { if (event.target === event.currentTarget) onBlankClick?.(event); }}>
    {children ?? objects.map(item => {
      const {left,top,width,height,...visual} = objectStyle(item);
      return <Surface key={item.id} className="slide-object" data-stage-object={playback ? item.id : undefined} style={{left,top,width,height}}>
        <Surface className="slide-object stage-object-content" data-type={item.type} style={{...visual,rotate:(item.angle??0)+'deg'}}>
          {item.type === 'text' && <Surface className="slide-object-text">{item.text}</Surface>}
          {item.type === 'image' && <SlidePicture item={item} />}
          {item.type==='table'&&<StageTable item={item} thumbnail={thumbnail}/>}
          {item.type==='chart'&&<Surface className="stage-data-chart" dangerouslySetInnerHTML={{__html:chartHTML(item.cells??[],item.chartKind)}}/>}
        </Surface>
      </Surface>;
    })}
  </Surface>;
}

const clamp = (value, min, max) => Math.min(max,Math.max(min,value));
function bounded(item, changes) {
  const next = {...item,...changes};
  next.w = clamp(next.w,50,deckWidth);
  next.h = clamp(next.h,32,deckHeight);
  next.x = clamp(next.x,0,deckWidth-next.w);
  next.y = clamp(next.y,0,deckHeight-next.h);
  return next;
}
function objectName(item) {
  if (item.id === legacyTitle) return 'Slide title';
  if (item.id === legacyBody) return 'Slide body';
  if (item.type === 'image') return item.alt || 'Picture';
  return item.type === 'text' ? 'Text box' : item.type[0].toUpperCase() + item.type.slice(1);
}
function slideTitle(slide) {
  const text = objectsFor(slide).find(item => item.type === 'text' && item.text.trim());
  return text?.text.trim() || 'Untitled slide';
}

export const stageTabGroups = [
  {key:'Format',label:'Format'},
  {key:'Home',label:'Slide'},
  {key:'Animations',label:'Animate'},
];

function GeometryField({label,unit,min,max,value,onChange}){
  return <label className="stage-geometry-row"><FieldLabel>{label}</FieldLabel>
    <span className="stage-unit-field"><input type="number" aria-label={label} key={value} defaultValue={value}
      min={min} max={max} onBlur={event=>{
        const input=event.currentTarget,next=input.valueAsNumber;
        input.value=Number.isFinite(next)?clamp(next,min,max):value;
        if(input.valueAsNumber!==value)onChange(input.valueAsNumber);
      }} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/><span aria-hidden="true">{unit}</span></span>
  </label>;
}

export function DeckEditor({file, update, tab:tools, inspectorTabs}) {
  const [index, setIndex] = useState(0);
  const [selection,setSelection]=useState([legacyTitle]);
  const selectedId=selection[0];
  function setSelectedId(id){setSelection(id?[id]:[]);}
  const [guides,setGuides]=useState([]);
  const [marquee,setMarquee]=useState(null);
  const templates=useStageTemplates();
  const [templateChoice,setTemplateChoice]=useState('');
  const [presenting, setPresenting] = useState(false);
  const [shape, setShape] = useState('rectangle');
  const [preview, setPreview] = useState(null);
  const [layout, setLayout] = useState('title-body');
  const [notesOpen, setNotesOpen] = useState(false);
  const [imageError, setImageError] = useState('');
  const canvas = useRef(null);
  const drag = useRef(null);
  const imageInput = useRef(null);
  const imageRequest = useRef(null);
  const finishImage = useRef(null);
  const playbackOpener = useRef(null);
  const audio = useRef(null);
  const slides = file.content;
  const current = Math.min(index, slides.length - 1);
  const slide = slides[current];
  const objects = objectsFor(slide);
  const selected = objects.find(item => item.id === selectedId);
  const selectedIndex = objects.indexOf(selected);
  const groupIds=new Set(objects.filter(item=>selection.includes(item.id)&&item.group).map(item=>item.group));
  const activeItems=objects.filter(item=>selection.includes(item.id)||item.group&&groupIds.has(item.group));
  const activeIds=new Set(activeItems.map(item=>item.id));
  const textItems=activeItems.filter(item=>item.type==='text');
  const shapeItems=activeItems.filter(item=>shapes.includes(item.type));
  function choose(item,extend=false){
    setSelection(prev=>extend?(prev.includes(item.id)?prev.filter(id=>id!==item.id):[...prev,item.id]):[item.id]);
  }
  function group(ungroup=false){
    if(ungroup?!activeItems.some(item=>item.group):activeItems.length<2)return;
    const group=ungroup?undefined:crypto.randomUUID();
    updateSlide({objects:objects.map(item=>activeIds.has(item.id)?{...item,group}:item)});
    setSelection(activeItems.map(item=>item.id));
  }
  function formatSelection(changes){
    updateSlide({objects:objects.map(item=>activeIds.has(item.id)&&item.type==='text'?{...item,format:{...item.format,...changes}}:item)});
  }
  const mixedFormat=Object.fromEntries(Object.entries(textItems[0]?.format??{}).filter(([key,value])=>textItems.every(item=>item.format?.[key]===value)));
  useEffect(()=>{
    const present=()=>startPlayback('show');
    function key(e){
      if(presenting||e.target.closest?.('input,textarea,select,[contenteditable],dialog'))return;
      const ungroup=isCommandShortcut(e,'ungroup');
      if(!ungroup&&!isCommandShortcut(e,'group'))return;
      if(ungroup?!activeItems.some(item=>item.group):activeItems.length<2)return;
      e.preventDefault();group(e.shiftKey);
    }
    window.addEventListener('skyspace-present',present);window.addEventListener('keydown',key);
    return ()=>{window.removeEventListener('skyspace-present',present);window.removeEventListener('keydown',key);};
  });

  useLayoutEffect(() => {
    finishImage.current = (src, alt) => {
      const item = {id:crypto.randomUUID(),type:'image',src,alt,x:130,y:90,w:350,h:225};
      const content = slides.map((entry,i) => i === current ? {...entry,objects:[...objects,item]} : entry);
      if (new Blob([serializeFile({...file,content})]).size > maxImportBytes) {
        setImageError('This picture would exceed the 4 MB Stage file limit. Try a smaller image.');
        return;
      }
      update(content);
      setSelectedId(item.id);
    };
  });
  useEffect(() => () => {
    imageRequest.current = null;
    audio.current?.close();
  }, []);

  function updateSlide(changes) {
    update(slides.map((item, i) => i === current ? {...item, ...changes} : item));
  }
  function applyToDeck(changes) {
    update(slides.map(item => ({...item,...changes})));
  }
  function startPlayback(mode,start = current) {
    playbackOpener.current = document.activeElement;
    if (mode !== 'animation' && window.AudioContext) {
      audio.current ??= new AudioContext();
      audio.current.resume().catch(() => {});
    }
    setPresenting({mode,start});
  }
  function changeObject(id, changes) {
    updateSlide({objects:objects.map(item => item.id === id ? bounded(item, changes) : item)});
  }
  function insert(type) {
    const id = crypto.randomUUID();
    const isBox = type === 'text';
    const offset = Math.min(objects.length * 14, 84);
    const item = {id,type,x:118+offset,y:58+offset,w:isBox ? 330 : 160,h:isBox ? 105 : 125};
    if (isBox) {
      item.text = '';
      item.format = {size:24};
    } else {
      item.fill = designFor(slide).accent;
    }
    updateSlide({objects:[...objects,item]});
    setSelectedId(id);
  }
  function insertData(data){
    const id=crypto.randomUUID();
    updateSlide({objects:[...objects,{id,x:110,y:110,w:500,h:240,...data}]});
    setSelectedId(id);
  }
  function selectSlide(i) {
    imageRequest.current = null;
    drag.current = null;
    setIndex(i);
    setSelectedId(legacyTitle);
    setPreview(null);
    setImageError('');
  }
  function addSlide(copy = false) {
    const next = copy ? {...slide} : newSlide(layout,slide);
    const template=templates.find(item=>item.id===templateChoice);
    if(!copy&&template){addTemplate(template.slide);return;}
    update([...slides.slice(0,current+1),next,...slides.slice(current+1)]);
    selectSlide(current+1);
  }
  function addTemplate(template){
    const ids=new Map(),groups=new Map();
    const elements=objectsFor(template).map(item=>{
      const id=crypto.randomUUID();ids.set(item.id,id);
      if(item.group&&!groups.has(item.group))groups.set(item.group,crypto.randomUUID());
      return {...item,id,group:groups.get(item.group)};
    });
    const next={...template,objects:elements,animations:(template.animations??[]).filter(item=>ids.has(item.objectId)).map(item=>({...item,objectId:ids.get(item.objectId)}))};
    update([...slides.slice(0,current+1),next,...slides.slice(current+1)]);selectSlide(current+1);
  }
  function moveSlide(direction) {
    const next = current + direction;
    const reordered = [...slides];
    [reordered[next],reordered[current]] = [reordered[current],reordered[next]];
    update(reordered);
    selectSlide(next);
  }
  async function insertPicture(event) {
    const picture = event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!picture) return;
    const request = {};
    imageRequest.current = request;
    setImageError('');
    if (!stageImageTypes.includes(picture.type) || picture.size > maxStageImageBytes) {
      setImageError('Choose a PNG, JPEG, WebP, or GIF up to 768 KB.');
      return;
    }
    try {
      const reader = new FileReader();
      const result = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(picture);
      });
      const src = safeStageImage(result);
      if (!src) throw new Error('Invalid picture');
      const image = new Image();
      image.src = src;
      await image.decode();
      if (imageRequest.current === request) finishImage.current(src,picture.name);
    } catch {
      if (imageRequest.current === request) setImageError('This picture could not be opened.');
    }
  }
  function moveLayer(to) {
    const reordered = [...objects];
    reordered.splice(selectedIndex,1);
    reordered.splice(to,0,selected);
    updateSlide({objects:reordered});
  }
  function startDrag(event, action) {
    if(event.button!==0||drag.current||!activeItems.length)return;
    event.preventDefault();event.stopPropagation();
    const rect=canvas.current.getBoundingClientRect();
    const box=selectionBounds(activeItems);
    const origin={x:rect.left+(box.x+box.w/2)*rect.width/deckWidth,y:rect.top+(box.y+box.h/2)*rect.height/deckHeight};
    drag.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,box,origin,action,items:activeItems,others:objects.filter(item=>!activeIds.has(item.id)),scaleX:deckWidth/rect.width,scaleY:deckHeight/rect.height};
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragMove(event) {
    const active=drag.current;
    if(!active||active.pointer!==event.pointerId)return;
    if(active.action==='rotate'){
      const {origin,box}=active;
      let angle=(Math.atan2(event.clientY-origin.y,event.clientX-origin.x)-Math.atan2(active.y-origin.y,active.x-origin.x))*180/Math.PI;
      if(event.shiftKey)angle=Math.round(angle/15)*15;
      const rad=angle*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
      const cx=box.x+box.w/2,cy=box.y+box.h/2;
      active.latest=active.items.map(item=>{
        const x=item.x+item.w/2-cx,y=item.y+item.h/2-cy;
        return {...item,x:Math.max(0,Math.min(deckWidth-item.w,cx+x*cos-y*sin-item.w/2)),y:Math.max(0,Math.min(deckHeight-item.h,cy+x*sin+y*cos-item.h/2)),angle:(((item.angle??0)+angle+540)%360)-180};
      });
    } else {
      const result=transformSelection(active.action,active.items,active.box,(event.clientX-active.x)*active.scaleX,(event.clientY-active.y)*active.scaleY,active.others);
      active.latest=result.items;setGuides(result.guides);
    }
    setPreview(active.latest);
  }
  function finishDrag(event,save) {
    const active=drag.current;
    if(!active||active.pointer!==event.pointerId)return;
    drag.current=null;setPreview(null);setGuides([]);
    if(save&&active.latest){
      const updates=new Map(active.latest.map(item=>[item.id,item]));
      updateSlide({objects:objects.map(item=>updates.get(item.id)??item)});
    }
  }
  const marqueeOrigin=useRef(null);
  function canvasPoint(event){
    const r=canvas.current.getBoundingClientRect();
    return {x:Math.max(0,Math.min(deckWidth,(event.clientX-r.left)*deckWidth/r.width)),y:Math.max(0,Math.min(deckHeight,(event.clientY-r.top)*deckHeight/r.height))};
  }
  function beginMarquee(event){
    if(event.button!==0)return;
    const point=canvasPoint(event);
    marqueeOrigin.current={...point,pointer:event.pointerId,previous:event.shiftKey?selection:[]};
    if(!event.shiftKey)setSelection([]);
    canvas.current.setPointerCapture(event.pointerId);
  }
  function moveMarquee(event){
    const first=marqueeOrigin.current;
    if(first?.pointer!==event.pointerId)return;
    const last=canvasPoint(event);
    setMarquee({x:Math.min(first.x,last.x),y:Math.min(first.y,last.y),w:Math.abs(first.x-last.x),h:Math.abs(first.y-last.y)});
  }
  function endMarquee(event){
    const first=marqueeOrigin.current;
    if(first?.pointer!==event.pointerId)return;
    marqueeOrigin.current=null;
    if(marquee&&event.type==='pointerup'){
      const {x,y,w,h}=marquee;
      const hit=objects.filter(item=>item.x<x+w&&item.x+item.w>x&&item.y<y+h&&item.y+item.h>y).map(item=>item.id);
      setSelection([...new Set([...first.previous,...hit])]);
    }
    setMarquee(null);
  }
  function nudge(event, item) {
    const moves = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const direction = moves[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = event.shiftKey ? 20 : 5;
    const box=selectionBounds(activeItems);
    const dx=clamp(direction[0]*step,-box.x,deckWidth-box.x-box.w),dy=clamp(direction[1]*step,-box.y,deckHeight-box.y-box.h);
    const mapped=activeItems.map(item=>({...item,x:item.x+dx,y:item.y+dy}));
    updateSlide({objects:objects.map(object=>mapped.find(next=>next.id===object.id)??object)});
  }
  const display=objects.map(original=>preview?.find(item=>item.id===original.id)??original);
  const selectedDisplay=display.filter(item=>activeIds.has(item.id));
  const handles={onPointerMove:dragMove,onPointerUp:e=>finishDrag(e,true),onPointerCancel:e=>finishDrag(e,false),onLostPointerCapture:e=>finishDrag(e,false)};
  const context=!activeItems.length?'Slide':activeItems.length>1?'Selection':
    textItems.length?'Text':shapeItems.length?'Shape':({table:'Table',chart:'Chart',image:'Image'})[selected?.type]??'Slide';
  const stageSectionTitle=tools==='Insert'?'Insert':tools==='Animations'?'Slide':tools==='Home'?'Slide':context;
  return <>
    <InspectorPanel label="Stage inspector" title={stageSectionTitle} compactTabs={inspectorTabs}>
    <div className="write-ribbon stage-ribbon">
      {tools === 'Home' && <Disclosure title="Slides"><div className="ribbon-row">
        <label>New slide layout <select value={layout} onChange={event => setLayout(event.target.value)}>
          {layouts.map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>My Templates <select value={templateChoice} onChange={e=>setTemplateChoice(e.target.value)}><option value="">Use built-in layout</option>{templates.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <button className="soft-button" onClick={() => addSlide()}><Icon name="plus" size={17} /> Add slide</button>
        <button className="soft-button" onClick={() => addSlide(true)}>Duplicate slide</button>
        <button className="soft-button" disabled={slides.length < 2} onClick={() => {
          update(slides.filter((_, i) => i !== current));
          selectSlide(Math.min(current,slides.length-2));
        }}>Remove slide</button>
        <button className="soft-button" disabled={current === 0} onClick={() => moveSlide(-1)}>Move earlier</button>
        <button className="soft-button" disabled={current === slides.length-1} onClick={() => moveSlide(1)}>Move later</button>
      </div></Disclosure>}
      {tools==='Home'&&<StageTemplates {...{slide,templates}} add={addTemplate}/>}
      {tools==='Insert'&&<StageEmbed insert={insertData} selected={selected} update={changes=>changeObject(selectedId,changes)}/>}
      {tools === 'Insert' && <div className="ribbon-row">
        <button className="soft-button" onClick={() => insert('text')}><Icon name="plus" size={17} /> Text box</button>
        <label>Shape <select aria-label="Slide shape" value={shape} onChange={event => setShape(event.target.value)}>
          {shapes.map(value => <option key={value}>{value}</option>)}
        </select></label>
        <button className="soft-button" onClick={() => insert(shape)}>Insert shape</button>
        <input ref={imageInput} type="file" accept={stageImageTypes.join(',')} hidden onChange={insertPicture} />
        <button className="soft-button" onClick={() => imageInput.current.click()}>Insert picture</button>
        {imageError && <span role="status">{imageError}</span>}
      </div>}
      {tools === 'Format' && <>
        {activeItems.length>0&&<Disclosure title="Size & rotation">
          <GeometryField unit="px" label="Object width" min={50} max={960} value={Math.round(selectionBounds(activeItems).w)} onChange={width=>{
            const box=selectionBounds(activeItems);const result=transformSelection('e',activeItems,box,width-box.w,0,[]);
            updateSlide({objects:objects.map(item=>result.items.find(next=>next.id===item.id)??item)});
          }}/>
          <GeometryField unit="px" label="Object height" min={32} max={540} value={Math.round(selectionBounds(activeItems).h)} onChange={height=>{
            const box=selectionBounds(activeItems);const result=transformSelection('s',activeItems,box,0,height-box.h,[]);
            updateSlide({objects:objects.map(item=>result.items.find(next=>next.id===item.id)??item)});
          }}/>
          <GeometryField unit="°" label="Rotation" min={-180} max={180} value={selected?.angle??0} onChange={angle=>updateSlide({objects:objects.map(item=>activeIds.has(item.id)?{...item,angle}:item)})}/>
        </Disclosure>}
        {textItems.length>0&&<Disclosure title="Typography">
          <Formatting value={mixedFormat} compactFontRow onChange={formatSelection}/>
          <Precision label="Letter Spacing" min={-2} max={12} step={.1} value={mixedFormat.letterSpacing??0} onChange={letterSpacing=>formatSelection({letterSpacing})}/>
            <Precision label="Line Height" min={.9} max={2.2} step={.05} value={mixedFormat.lineHeight??1.2} onChange={lineHeight=>formatSelection({lineHeight})}/>
        </Disclosure>}
        {selected?.source&&<StageEmbed refreshOnly selected={selected} update={changes=>changeObject(selectedId,changes)}/>}
        {selected?.type === 'image' && <div className="ribbon-row"><label>Alt text <input value={selected.alt ?? ''} onChange={event => changeObject(selectedId,{alt:event.target.value})} /></label></div>}
        {shapeItems.length>0 && <div className="ribbon-row">
          <label className="color-label">Shape fill <input type="color" aria-label="Shape fill" value={shapeItems[0].fill??'#7796fd'}
            onChange={event=>{
              const fill=event.target.value;
              const ids=new Set(shapeItems.map(item=>item.id));
              updateSlide({objects:objects.map(item=>ids.has(item.id)?{...item,fill}:item)});
            }}/></label>
        </div>}
      <Disclosure title="Arrange">
        <ArrangeObjects objects={objects} apply={next => updateSlide({objects:next})}/>
        <div className="ribbon-row">
        <Button disabled={activeItems.length<2} onClick={()=>group()}>Group</Button>
        <Button disabled={!activeItems.some(item=>item.group)} onClick={()=>group(true)}>Ungroup</Button>
        <label>Align to slide <select value="" disabled={!selected} onChange={event => {
          const command = alignments.find(([label]) => label === event.target.value);
          if (command) changeObject(selectedId,command[1](selected));
        }}><option value="" disabled>Choose alignment</option>{alignments.map(([label]) => <option key={label}>{label}</option>)}</select></label>
        <button className="soft-button" disabled={!selected || selectedIndex === objects.length-1} onClick={() => moveLayer(objects.length-1)}>Bring to front</button>
        <button className="soft-button" disabled={!selected || selectedIndex === 0} onClick={() => moveLayer(0)}>Send to back</button>
        <button className="soft-button" disabled={!selected} onClick={() => {
          updateSlide({objects:objects.filter(item => !activeIds.has(item.id)),animations:slide.animations?.filter(entry => !activeIds.has(entry.objectId))});
          setSelectedId(null);
        }}>Remove object</button>
      </div></Disclosure>
      </>}
      {tools==='Home'&&<Disclosure title="Design"><StageDesign key={current} slide={slide} updateSlide={updateSlide} applyToDeck={applyToDeck}/></Disclosure>}
      {tools==='Animations'&&<>
        <Disclosure title="Animations"><StageAnimations key={current} objects={objects} selectedId={selected?.id} selectObject={setSelectedId} objectName={objectName}
          animations={slide.animations??[]} update={animations=>updateSlide({animations})} preview={()=>startPlayback('animation')}/></Disclosure>
        <Disclosure title="Transitions"><StageTransitions key={current} slide={slide} updateSlide={updateSlide} applyToDeck={applyToDeck} preview={()=>startPlayback('transition')}/></Disclosure>
      </>}
    </div></InspectorPanel>
    <div className="deck-editor">
      <div className="slide-list stage-slide-list" aria-label="Slides">{slides.map((item, i) => <button className="slide-thumb stage-thumbnail" aria-label={'Slide ' + (i+1) + ', ' + slideTitle(item)} aria-current={current === i} onClick={() => selectSlide(i)} key={i}>
        <span aria-hidden="true" className="stage-thumbnail-preview"><Canvas slide={item} thumbnail /></span>
        <span className="stage-thumbnail-caption"><span>{i+1}</span><strong>{slideTitle(item)}</strong></span>
      </button>)}</div>
      <div className="slide-wrap">
        <div className="stage-canvas-tools" role="group" aria-label="Presentation controls">
          <Button tone="ghost" aria-expanded={notesOpen} onClick={()=>setNotesOpen(open=>!open)}>Notes</Button>
          <Button tone="ghost" onClick={()=>startPlayback('presenter')}>Presenter View</Button>
          <Button tone="ghost" onClick={()=>startPlayback('show',0)}>From beginning</Button>
        </div>
        <Canvas slide={slide} canvas={canvas} onBlankClick={beginMarquee} canvasEvents={{onPointerMove:moveMarquee,onPointerUp:endMarquee,onPointerCancel:endMarquee,onLostPointerCapture:endMarquee}}>
          {display.map(item=>{
            const style={...objectStyle(item),rotate:(item.angle??0)+'deg'};
            return <div key={item.id} className="slide-object" data-type={item.type} style={style} onPointerDown={e=>{if(e.shiftKey)e.preventDefault();choose(item,e.shiftKey);}}>
              {item.type==='text'?<textarea className="slide-object-text" aria-label={objectName(item)} placeholder={objectName(item)} value={item.text}
                onFocus={()=>{if(!activeIds.has(item.id))setSelectedId(item.id);}} onChange={event=>changeObject(item.id,{text:event.target.value})}/>:
              item.type==='table'?<StageTable item={item} onEdit={cells=>changeObject(item.id,{cells})}/>:
              <button type="button" className="shape-hit" aria-label={'Select '+objectName(item)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')choose(item,e.shiftKey);}}>
                {item.type==='image'&&<SlidePicture item={item}/>}
                {item.type==='chart'&&<span className="stage-data-chart" dangerouslySetInnerHTML={{__html:chartHTML(item.cells??[],item.chartKind)}}/>}
              </button>}
            </div>;
          })}
          {selectedDisplay.length>0&&<div className="object-selection advanced-handles" style={positions(selectionBounds(selectedDisplay))}>
            <Button className="stage-grip stage-move" aria-label="Move selection" onPointerDown={e=>startDrag(e,'move')} {...handles} onKeyDown={e=>nudge(e,selectedDisplay[0])}><Icon name="horizontal-arrows" size={14}/></Button>
            <Button className="stage-grip stage-rotate" aria-label="Rotate selection" onPointerDown={e=>startDrag(e,'rotate')} {...handles}><Icon name="rotate" size={14}/></Button>
            {grips.map(grip=><Button key={grip} className="stage-grip" data-grip={grip} aria-label={'Resize '+grip} onPointerDown={e=>startDrag(e,grip)} {...handles}/>)}
          </div>}
          {guides[0]!==undefined&&<i className="stage-guide vertical" style={{left:guides[0]/9.6+'%'}}/>}
          {guides[1]!==undefined&&<i className="stage-guide horizontal" style={{top:guides[1]/5.4+'%'}}/>}
          {marquee&&<i className="stage-marquee" style={positions(marquee)}/>}
        </Canvas>

        {notesOpen && <label className="stage-notes">Speaker notes<textarea rows={3} value={slide.notes ?? ''} onChange={event => updateSlide({notes:event.target.value})} /></label>}
      </div>
    </div>
    {presenting && <StagePlayback slides={slides} {...presenting} audio={audio.current} canvas={(item,playback) => <Canvas slide={item} playback={playback} />}
      onClose={() => {setPresenting(false);playbackOpener.current?.focus();}} />}
  </>;
}


