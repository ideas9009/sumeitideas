import {cleanDocumentHTML} from './nativeFiles.js';
import {exportAs} from './exporters.js';
import {InspectorPanel,useInspector} from './InspectorPanel.jsx';
import {commandFor,commandTitle,formatShortcut,isCommandShortcut} from './commandRegistry.js';
import {useCommandTab} from './commandHooks.js';
import {Appearance,Button,FieldLabel,IconButton,Precision,Stepper} from './SkyspaceUI.jsx';
import {ScriptComments,ScriptPageControls,ScriptSpacing,ScriptTable} from './ScriptInspector.jsx';
import {OutlineDeck} from './ExpertControls.jsx';
import {SuiteHeader} from './SuiteRibbon.jsx';
import {editingOrigin} from './fileCommits.js';
import {mapTextOffset} from './cloudMerge.js';
import {useWorkspaceSetting} from './workspace.js';
import {preferencesKey} from './preferences.js';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {apps} from './data.js';
import {alignments} from './Typography.jsx';
import {FontPicker} from './FontPicker.jsx';
import {ScriptAudio} from './ScriptAudio.jsx';
import {isFontName, loadDocumentFonts, loadScriptFont} from './scriptFonts.js';
import {ShapePicker, scriptShapes} from './ScriptShapes.jsx';
import {WriteSymbol} from './icons.jsx';
import {BoxControls, fitTextBox, newTextBox, TextBox} from './WriteTextBox.jsx';
import {imageHTML, InsertDialog, insertTable, linkHTML, matchingRanges, pageBreak} from './WriteExtras.jsx';
import {formatProductionTime} from './productionFormats.js';
import {ProductionDialog, ProductionToolbar, screenplayStyles, screenplayTemplate} from './ScriptProduction.jsx';
import {isScriptWheelShortcut, ScriptMarkerDialog, ScriptWheel} from './ScriptWheel.jsx';

const sizes = [10, 12, 14, 16, 18, 24, 32];
const zoomLevels = [75, 85, 100, 115, 125, 150];
const alignCommand = {left:'justifyLeft',center:'justifyCenter',right:'justifyRight',justify:'justifyFull'};
const textColors = [
  ['Ink','#24243a'], ['Gray','#5e5e75'], ['Red','#b32649'], ['Amber','#986000'],
  ['Green','#247b59'], ['Blue','#285bb8'], ['Violet','#5142b5'], ['Pink','#a83379'],
];

function Tool({icon, label, onClick, pressed, disabled, size, shortcut}) {
  return <IconButton compact kind="write" icon={icon} command={shortcut} label={label} className="write-tool"
    aria-pressed={pressed} disabled={disabled} data-size={size} onMouseDown={event=>event.preventDefault()} onClick={onClick}/>;
}

function SelectTool({label, icon, value, onChange, className, children}) {
  return <label className={'write-select ' + (className ?? '')}>
    {icon && <WriteSymbol name={icon} />}
    <select aria-label={label} title={label} value={value} onChange={event => onChange(event.target.value)}>{children}</select>
    <WriteSymbol name="chevron_down" />
  </label>;
}

function TextColorTool({value, onChange}) {
  const group = useRef(null);
  const button = useRef(null);
  const customInput = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!group.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  function apply(color) {
    setOpen(false);
    onChange(color);
  }
  return <div className="write-color-group" ref={group} onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      button.current.focus();
    }
  }}>
    <IconButton compact kind="write" command="text-color" icon="format_color_text" className="write-tool write-text-color"
      ref={button} aria-expanded={open} style={{'--ink':value}} onMouseDown={event=>event.preventDefault()} onClick={()=>setOpen(visible=>!visible)}/>
    {open && <div className="write-color-popover" role="group" aria-label="Choose text color">
      <div className="write-swatches">{textColors.map(([label,color]) => <button type="button" key={color} aria-label={label} aria-pressed={value === color} title={label} style={{backgroundColor:color}} onClick={() => apply(color)} />)}</div>
      <div className="write-custom-color">
        <label>Custom <input ref={customInput} type="color" aria-label="Custom text color" defaultValue={value} /></label>
        <button type="button" onClick={() => apply(customInput.current.value)}>Apply</button>
      </div>
    </div>}
  </div>;
}

const sceneSelector = '.script-scene,[data-script-marker="scene"]';
const paragraphSelector = 'p,h1,h2,h3,h4,h5,h6,div,blockquote,li';

function documentDetails(surface) {
  const visibleText = [surface,...surface.parentElement.querySelectorAll('.write-box-text')].map(node=>node.innerText).join(' ').replace(/\u200B/g, '').trim();
  const headings = Array.from(surface.querySelectorAll('h1,h2,h3')).map(heading => ({
    label: heading.textContent.trim(),
    level: Number(heading.tagName[1]),
    element: heading,
  })).filter(heading => heading.label);
  const scenes = [];
  for (const element of surface.querySelectorAll(sceneSelector + ',[data-script-marker="paragraph"]')) {
    const label = element.dataset.scriptLabel ?? element.textContent.trim();
    if (!label) continue;
    if (element.matches(sceneSelector)) scenes.push({label, element, parts:[]});
    else scenes.at(-1)?.parts.push({label, element});
  }
  return {
    words: visibleText ? visibleText.split(/\s+/u).length : 0,
    characters: Array.from(visibleText).length,
    headings,
    scenes,
  };
}

function replaceSharedContent(root,html){
  const current=document.getSelection();
  if(!current?.anchorNode||!root.contains(current.anchorNode)||!root.contains(current.focusNode)){
    root.innerHTML=html;
    return null;
  }
  function offset(node,position){
    const range=document.createRange();
    range.selectNodeContents(root);
    range.setEnd(node,position);
    return range.toString().length;
  }
  const before=root.textContent;
  const anchor=offset(current.anchorNode,current.anchorOffset),focus=offset(current.focusNode,current.focusOffset);
  root.innerHTML=html;
  function point(index){
    let remaining=mapTextOffset(before,root.textContent,index);
    const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node;
    while((node=nodes.nextNode())){
      if(remaining<=node.length)return [node,remaining];
      remaining-=node.length;
    }
    return [root,root.childNodes.length];
  }
  current.setBaseAndExtent(...point(anchor),...point(focus));
  return current.rangeCount?current.getRangeAt(0).cloneRange():null;
}

export function WriteEditor({file,onChange,onExport,storageError,history,cloud}) {
  const {showButtonLabels}=useWorkspaceSetting(preferencesKey);
  const editor = useRef(null);
  const sheet = useRef(null);
  const imageInput = useRef(null);
  const findInput = useRef(null);
  const drawStart = useRef(null);
  const [tab,setTab] = useState('Home');
  const {setOpen}=useInspector();
  useCommandTab(setTab,target=>{
    if(['Mark scene','Mark paragraph','Insert scene template'].includes(target))setProductionMode('Scripting');
    else if(target==='Open caption editor')setProductionMode('Captions');
    else if(target==='Open transcription editor')setProductionMode('Transcriptions');
  });
  const [cell,setCell]=useState(null);
  const [slash,setSlash]=useState(null);
  const [painting,setPainting]=useState(false);
  const painter=useRef(null);
  const pendingPlain=useRef(false);
  const commentSelection=useRef(null);
  const plainTimer=useRef(null);
  function slashItems(){return [
    ...[1,2,3].map(n=>['Heading '+n,()=>run('formatBlock','h'+n)]),
    ['Bulleted list',()=>run('insertUnorderedList')],['Numbered list',()=>run('insertOrderedList')],
    ['Table',()=>setDialog('table')],['Text Box',()=>placeBox()],
    ...['rectangle','ellipse','diamond','triangle'].map(shape=>['Shape · '+shape,()=>insertShape(shape)]),
    ['Divider',()=>run('insertHorizontalRule')],['Page Break',()=>run('insertHTML',pageBreak)],
    ['Callout',()=>run('insertHTML','<blockquote>Callout</blockquote>')],
    ...(productionMode==='Scripting' ? Object.keys(screenplayStyles).map(style=>[screenplayStyles[style][0],()=>applyScreenplayStyle(style)]) : []),
  ];}

  const [selectedBox,setSelectedBox] = useState(null);
  const [drawing,setDrawing] = useState(false);
  const [drawPreview,setDrawPreview] = useState(null);
  const [dialog,setDialog] = useState(null);
  const [productionDialog, setProductionDialog] = useState(null);
  const [productionMode, setProductionMode] = useState(null);
  const [marker, setMarker] = useState(null);
  const [wheel, setWheel] = useState(null);
  const lastPointer = useRef(null);
  const [notice,setNotice] = useState('');
  const [finding,setFinding] = useState(false);
  const [query,setQuery] = useState('');
  const [replacement,setReplacement] = useState('');
  const [matchIndex,setMatchIndex] = useState(-1);
  const boxes = file.boxes ?? [];
  const box = boxes.find(item => item.id === selectedBox);
  useEffect(()=>{if(box){setTab(box.shape?'Shape':'Text Box');setOpen(true);}else if(tab==='Shape'||tab==='Text Box')setTab('Home');},[selectedBox]);
  useEffect(()=>{if(cell){setTab('Table');setOpen(true);}else if(!cell&&tab==='Table')setTab('Home');},[cell]);
  const layout = {orientation:'portrait',margin:'normal',...file.layout};
  const selection = useRef(null);
  const [format, setFormat] = useState({align:'left'});
  const [outlineOpen, setOutlineOpen] = useState(() => window.matchMedia('(min-width: 960px)').matches);
  const [zoom, setZoom] = useState(100);
  const [details, setDetails] = useState({headings:[],scenes:[],words:0,characters:0});
  const [activeHeading, setActiveHeading] = useState(null);

  useEffect(() => {
    if (editor.current.innerHTML !== file.content) {
      if(cloud)selection.current=replaceSharedContent(editor.current,file.content);
      else{
        editor.current.innerHTML = file.content;
        selection.current = null;
      }
    }
    loadDocumentFonts(sheet.current);
    setDetails(documentDetails(editor.current));
  }, [file.content,file.boxes]);

  function bounds() {
    return {width:sheet.current.clientWidth,height:sheet.current.clientHeight};
  }
  function changeBox(id,changes,origin='user') {
    const size = bounds();
    onChange(latest => ({boxes:(latest.boxes ?? []).map(item => item.id === id ? fitTextBox(item,changes,size) : item)}),{nativeText:Object.hasOwn(changes,'html'),origin});
  }
  function removeBox(id) {
    if (id === selectedBox) setSelectedBox(null);
    selection.current = null;
    onChange(latest => ({boxes:(latest.boxes ?? []).filter(item => item.id !== id)}));
  }
  function addBox(options) {
    const item = fitTextBox(newTextBox(options),{},bounds());
    onChange(latest => ({boxes:[...(latest.boxes ?? []),item]}));
    setSelectedBox(item.id);
    requestAnimationFrame(() => sheet.current?.querySelector('[data-box-id="' + item.id + '"] ' + (item.shape ? '.write-box-move' : '.write-box-text'))?.focus({preventScroll:true}));
  }
  function fromViewport(x,y) {
    const rect = sheet.current.getBoundingClientRect();
    const scale = zoom / 100;
    return {x:(x-rect.left)/scale,y:(y-rect.top)/scale};
  }
  function placeBox() {
    const saved = selection.current;
    const caret = saved && editor.current.contains(saved.commonAncestorContainer) ? saved.getBoundingClientRect() : null;
    addBox(caret && (caret.width || caret.height) ? fromViewport(caret.left,caret.bottom+12) : {});
  }
  function adjustOrientation(orientation) {
    const size = {width:orientation === 'landscape' ? 1050 : 770,height:bounds().height};
    onChange(latest => ({layout:{...latest.layout,orientation},boxes:(latest.boxes ?? []).map(item=>fitTextBox(item,{},size))}));
  }
  function drawnBox(event) {
    const origin = drawStart.current;
    if (!origin) return null;
    const end = fromViewport(event.clientX,event.clientY);
    return {x:Math.min(origin.x,end.x),y:Math.min(origin.y,end.y),w:Math.abs(end.x-origin.x),h:Math.abs(end.y-origin.y)};
  }
  function convertBox(event) {
    const inlineShape = event.target.closest(".write-shape");
    const shape = inlineShape && scriptShapes.find(name => inlineShape.classList.contains("write-" + name));
    if (shape) {
      const rect = inlineShape.getBoundingClientRect();
      const item = fitTextBox(newTextBox({shape, ...fromViewport(rect.left,rect.top), w:rect.width*100/zoom, h:rect.height*100/zoom}),{},bounds());
      const spacer = document.createElement("span");
      spacer.className = "write-shape-space";
      spacer.contentEditable = "false";
      spacer.style.width = rect.width*100/zoom + "px";
      spacer.style.height = rect.height*100/zoom + "px";
      inlineShape.replaceWith(spacer);
      const content = editor.current.innerHTML;
      selection.current = null;
      onChange(latest => ({content, boxes:[...(latest.boxes ?? []),item]}));
      setSelectedBox(item.id);
      return;
    }
    const legacy = event.target.closest('table.write-box');
    if (!legacy) return;
    const rect = legacy.getBoundingClientRect();
    const item = fitTextBox(newTextBox({...fromViewport(rect.left,rect.top),w:rect.width*100/zoom,h:rect.height*100/zoom,html:legacy.querySelector('td')?.innerHTML ?? ''}),{},bounds());
    const spacer = document.createElement('p');
    spacer.style.height=item.h+'px';
    spacer.append(document.createElement('br'));
    legacy.replaceWith(spacer);
    const content=editor.current.innerHTML;
    onChange(latest=>({content,boxes:[...(latest.boxes ?? []),item]}));
    setSelectedBox(item.id);
    selection.current=null;
  }
  function selectionSurface(node) {
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const surface = element?.closest('[contenteditable="true"]');
    return surface && sheet.current?.contains(surface) ? surface : null;
  }

  function rememberSelection() {
    const current = window.getSelection();
    const surface = selectionSurface(current?.anchorNode);
    if (!current?.rangeCount || !surface?.contains(current.focusNode)) return;
    selection.current = current.getRangeAt(0).cloneRange();
    if(!selection.current.collapsed && selection.current.toString().trim())commentSelection.current=selection.current.cloneRange();
    const anchor = current.anchorNode.nodeType === Node.ELEMENT_NODE ? current.anchorNode : current.anchorNode.parentElement;
    const nextCell=anchor.closest('.write-table td,.write-table th');
    setCell(previous=>previous===nextCell?previous:nextCell);
    const computed=getComputedStyle(anchor);
    const block=anchor.closest('p,li,h1,h2,h3,blockquote,td,th')??anchor;
    const blockStyle=getComputedStyle(block);
    const heading = anchor.closest('h1,h2,h3,[data-script-marker]');
    const family = document.queryCommandValue('fontName').split(',')[0].replace(/['"]/g, '').trim();
    const color = document.queryCommandValue('foreColor');
    const rgb = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    setActiveHeading(heading);
    setFormat({
      font: isFontName(family) ? family : 'Arial',
      size:Math.max(8,Math.min(144,parseFloat(computed.fontSize)||16)),
      lineHeight:parseFloat(blockStyle.lineHeight)/(parseFloat(blockStyle.fontSize)||16)||1.5,
      before:parseFloat(blockStyle.marginTop)||0,after:parseFloat(blockStyle.marginBottom)||0,
      color: rgb ? '#' + rgb.slice(1).map(n => Number(n).toString(16).padStart(2,'0')).join('') : /^#[\da-f]{6}$/i.test(color) ? color : '#24243a',
      align: alignments.find(([name]) => document.queryCommandState(alignCommand[name]))?.[0] ?? 'left',
      paragraph: heading?.tagName.toLowerCase() ?? 'p',
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikeThrough: document.queryCommandState('strikeThrough'),
      superscript: document.queryCommandState('superscript'),
      subscript: document.queryCommandState('subscript'),
    });
  }
  useEffect(() => {
    document.addEventListener('selectionchange', rememberSelection);
    return () => document.removeEventListener('selectionchange', rememberSelection);
  }, []);

  function saveContent(event) {
    const content = editor.current.innerHTML;
    if (content !== file.content) onChange({content},{nativeText:true,origin:editingOrigin(event?.nativeEvent?.inputType)});
  }
  function run(command, value) {
    const saved = selection.current;
    const surface = selectionSurface(saved?.commonAncestorContainer) ?? editor.current;
    surface.focus({preventScroll:true});
    const current = window.getSelection();
    if (saved && surface.contains(saved.commonAncestorContainer)) {
      current.removeAllRanges();
      current.addRange(saved);
    }
    document.execCommand('styleWithCSS', false, false);
    if (command === "fontName") loadScriptFont(value);
    document.execCommand(command, false, value);
    rememberSelection();
    saveSurface(surface);
  }
  function saveSurface(surface) {
    if (surface === editor.current) saveContent();
    else changeBox(surface.closest('[data-box-id]').dataset.boxId,{html:surface.innerHTML});
  }
  function productionCaret(toEnd = true) {
    const saved = selection.current;
    const range = document.createRange();
    if (saved && editor.current.contains(saved.commonAncestorContainer)) {
      selection.current = saved.cloneRange();
    } else {
      range.selectNodeContents(editor.current);
      range.collapse(false);
      selection.current = range;
    }
    selection.current.collapse(!toEnd);
  }
  function applyScreenplayStyle(style) {
    productionCaret(false);
    const previous = productionBlock();
    const [, tag] = screenplayStyles[style];
    run('formatBlock', tag);
    const node = window.getSelection()?.anchorNode;
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const paragraph = element?.closest(tag);
    if (paragraph && editor.current.contains(paragraph)) {
      for (const key of Object.keys(screenplayStyles)) paragraph.classList.remove('script-' + key);
      paragraph.classList.remove('script-transcript');
      paragraph.classList.add('script-' + style);
      if (previous?.dataset.scriptMarker) {
        paragraph.dataset.scriptMarker = previous.dataset.scriptMarker;
        paragraph.dataset.scriptLabel = previous.dataset.scriptLabel;
      }
      saveContent();
    } else {
      run('insertHTML', '<' + tag + ' class="script-' + style + '"><br></' + tag + '>');
    }
  }
  function insertScreenplayTemplate() {
    productionCaret();
    run('insertHTML', screenplayTemplate);
  }
  function productionBlock() {
    const node = selection.current?.startContainer;
    const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    const block = element?.closest(paragraphSelector);
    return block && block !== editor.current && editor.current.contains(block) ? block : null;
  }
  function toggleProductionMode(mode) {
    const next = productionMode === mode ? null : mode;
    setProductionMode(next);
    setNotice('');
    setWheel(null);
    if (next === 'Scripting' && window.innerWidth >= 960) setOutlineOpen(true);
  }
  function openMarker(kind) {
    setWheel(null);
    productionCaret(false);
    const target = productionBlock();
    if (kind === 'paragraph') {
      const beforeScene = target && [...editor.current.querySelectorAll(sceneSelector)].some(scene =>
        target.compareDocumentPosition(scene) & Node.DOCUMENT_POSITION_PRECEDING);
      if (!beforeScene || target.matches(sceneSelector)) {
        setNotice('Place the cursor in a paragraph below a scene heading to mark it.');
        return;
      }
    }
    setNotice('');
    setMarker({kind,target,label:target?.dataset.scriptMarker === kind ? target.dataset.scriptLabel : ''});
  }
  function saveMarker(label) {
    let target = marker.target;
    if (!target?.isConnected) {
      if (marker.kind === 'scene') {
        run('formatBlock','h2');
        target = productionBlock();
      }
      if (!target) {
        setNotice('Place the cursor inside a paragraph and try marking the scene again.');
        setMarker(null);
        return;
      }
    }
    if (label) {
      target.dataset.scriptMarker = marker.kind;
      target.dataset.scriptLabel = label;
      if (!target.textContent.trim()) target.textContent = label;
      setNotice('Marker saved: ' + label);
    } else {
      delete target.dataset.scriptMarker;
      delete target.dataset.scriptLabel;
      setNotice('Marker removed.');
    }
    setMarker(null);
    saveContent();
    goToHeading(target);
    if (window.innerWidth >= 960) setOutlineOpen(true);
  }
  function highlightEmotion(label, color) {
    setWheel(null);
    const saved = selection.current;
    if (!saved || !editor.current.contains(saved.commonAncestorContainer) || saved.collapsed || !saved.toString().trim()) {
      setNotice('Select some text before applying an emotion highlight.');
      return;
    }
    run('hiliteColor', color);
    setNotice(label + ' highlight applied.');
  }
  const openQuickWheel = useCallback(() => {
    const bounds = editor.current.getBoundingClientRect();
    const stage = sheet.current.closest('.write-stage').getBoundingClientRect();
    const left = Math.max(bounds.left, stage.left);
    const right = Math.min(bounds.right, stage.right);
    const top = Math.max(bounds.top, stage.top);
    const bottom = Math.min(bounds.bottom, stage.bottom);
    const last = lastPointer.current;
    const inside = last && last.x >= left && last.x <= right && last.y >= top && last.y <= bottom;
    const pointer = inside ? last : {x:(stage.left + stage.right)/2, y:(stage.top + stage.bottom)/2};
    const halfWidth = Math.min(420, window.innerWidth - 16) / 2 + 8;
    const halfHeight = Math.min(340, window.innerHeight - 16) / 2 + 8;
    setWheel({
      x: Math.min(window.innerWidth-halfWidth, Math.max(halfWidth, pointer.x)),
      y: Math.min(window.innerHeight-halfHeight, Math.max(halfHeight, pointer.y)),
    });
  }, []);
  useEffect(() => {
    if (productionMode !== 'Scripting' || dialog || productionDialog || marker || wheel) return;
    function handleWheelKey(event) {
      if (event.defaultPrevented || !isScriptWheelShortcut(event)) return;
      event.preventDefault();
      openQuickWheel();
    }
    window.addEventListener('keydown', handleWheelKey);
    return () => window.removeEventListener('keydown', handleWheelKey);
  }, [productionMode, dialog, productionDialog, marker, wheel, openQuickWheel]);
  function closeQuickWheel() {
    setWheel(null);
    editor.current.focus({preventScroll:true});
    if (selection.current && editor.current.contains(selection.current.commonAncestorContainer)) {
      const current = window.getSelection();
      current.removeAllRanges();
      current.addRange(selection.current);
    }
  }
  function appendTranscript({speaker, transcript, time}) {
    setProductionDialog(null);
    productionCaret();
    const entry = document.createElement('p');
    entry.className = 'script-transcript';
    const label = [time === null ? '' : '[' + formatProductionTime(time) + ']', speaker ? speaker + ':' : ''].filter(Boolean).join(' ');
    if (label) {
      const marker = document.createElement('strong');
      marker.textContent = label + ' ';
      entry.append(marker);
    }
    entry.append(transcript);
    run('insertHTML', entry.outerHTML + '<p><br></p>');
  }
  function setSpacing(value,property='lineHeight') {
    const saved = selection.current;
    const surface = selectionSurface(saved?.commonAncestorContainer) ?? editor.current;
    const selector = 'p,div,h1,h2,h3,h4,h5,h6,li,blockquote,pre,td';
    let blocks = Array.from(surface.querySelectorAll(selector)).filter(node=>saved?.intersectsNode(node) && !node.querySelector(selector));
    if (!blocks.length) {
      run('formatBlock','p');
      const node = window.getSelection().anchorNode;
      const paragraph = (node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement)?.closest('p');
      blocks = paragraph && surface.contains(paragraph) ? [paragraph] : [];
    }
    for (const block of blocks) block.style[property] = value;
    saveSurface(surface);
  }
  function inlineStyle(styles){
    const saved=selection.current?.cloneRange();
    if(!saved)return;
    const span=document.createElement('span');
    Object.assign(span.style,styles);
    const fragment=saved.cloneContents();
    for(const element of fragment.querySelectorAll('*')){
      for(const property of Object.keys(styles))element.style[property]='';
      if(element.tagName==='FONT'||(['B','STRONG','I','EM','U','S','STRIKE'].includes(element.tagName) && 'fontWeight' in styles)){
        element.replaceWith(...element.childNodes);
      }
    }
    if(saved.collapsed)span.textContent='\u200B';else span.append(fragment);
    const markerId=crypto.randomUUID();
    span.dataset.formatAnchor=markerId;
    run('insertHTML',span.outerHTML);
    const node=sheet.current.querySelector('[data-format-anchor="'+markerId+'"]');
    if(node){
      node.removeAttribute('data-format-anchor');
      const range=document.createRange();
      range.selectNodeContents(node);
      if(saved.collapsed)range.collapse(false);
      window.getSelection().removeAllRanges();window.getSelection().addRange(range);
      rememberSelection();saveSurface(selectionSurface(node));
    }
  }
  function copyFormat(){
    const anchor=selection.current?.startContainer;
    const node=anchor?.nodeType===1?anchor:anchor?.parentElement;
    if(!node||!sheet.current.contains(node))return;
    const css=getComputedStyle(node);
    painter.current=Object.fromEntries(['fontFamily','fontSize','color','fontWeight','fontStyle','textDecorationLine'].map(key=>[key,css[key]]));
    setPainting(true);
  }
  function paint(){if(painter.current){inlineStyle(painter.current);setPainting(false);}}
  async function pastePlain(){
    try{run('insertText',await navigator.clipboard.readText());}
    catch{setNotice('Clipboard unavailable. Use '+formatShortcut(commandFor('paste-plain-text','write'))+' to paste plain text.');}
  }
  function pasteText(event) {
    event.preventDefault();
    rememberSelection();
    const forcePlain = pendingPlain.current;
    pendingPlain.current = false;
    clearTimeout(plainTimer.current);
    const clipboard = event.clipboardData;
    const richText = forcePlain ? '' : clipboard.getData('text/html');
    const sanitized = richText ? cleanDocumentHTML(richText).trim() : '';
    if (sanitized) run('insertHTML',sanitized);
    else run('insertText',clipboard.getData('text/plain'));
  }
  function openFind() {
    setFinding(true);
    requestAnimationFrame(() => findInput.current?.focus());
  }
  function shortcut(event) {
    if(event.defaultPrevented||event.isComposing)return;
    if(slash){
      const list=slashItems().filter(([label])=>label.toLowerCase().includes(slash.query.toLowerCase()));
      if(event.key==='Escape'){event.preventDefault();setSlash(null);return;}
      if(['ArrowDown','ArrowUp','Enter'].includes(event.key)){
        event.preventDefault();
        if(event.key==='Enter'){list[slash.index]?.[1]();setSlash(null);}
        else setSlash({...slash,index:list.length?(slash.index+list.length+(event.key==='ArrowDown'?1:-1))%list.length:0});
        return;
      }
      if(event.key==='Backspace'||event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
        event.preventDefault();setSlash({...slash,index:0,query:event.key==='Backspace'?slash.query.slice(0,-1):slash.query+event.key});return;
      }
    }
    if(isCommandShortcut(event,'slash-menu')&&selectionSurface(event.target)){
      rememberSelection();
      const range=selection.current;
      if(range?.collapsed){
        const prefix=range.startContainer.nodeType===3?range.startContainer.textContent.slice(0,range.startOffset):'';
        if(!prefix||/\s$/.test(prefix)){
          event.preventDefault();
          const rect=range.getBoundingClientRect(),fallback=event.target.getBoundingClientRect();
          setSlash({x:Math.max(8,Math.min(window.innerWidth-255,rect.left||fallback.left)),y:Math.max(8,Math.min(window.innerHeight-245,rect.bottom||fallback.top+20)),query:'',index:0});
          return;
        }
      }
    }
    if (event.key === 'Escape') {
      drawStart.current=null;
      setDrawPreview(null);
      setDrawing(false);
      setSelectedBox(null);
    }
    if(event.target.closest('dialog,.script-wheel'))return;
    const surface=selectionSurface(event.target);
    if(!surface&&event.target.closest('input,textarea,select,[contenteditable]'))return;
    if(isCommandShortcut(event,'find-and-replace')){
      event.preventDefault();
      openFind();
    }else if(surface&&isCommandShortcut(event,'link')){
      event.preventDefault();
      rememberSelection();
      setDialog('link');
    }else if(event.target===editor.current&&isCommandShortcut(event,'page-break')){
      event.preventDefault();
      run('insertHTML',pageBreak);
    }else if(surface&&isCommandShortcut(event,'paste-plain-text')){
      pendingPlain.current=true;
      clearTimeout(plainTimer.current);
      plainTimer.current=setTimeout(()=>{pendingPlain.current=false;},1500);
    }else if(surface&&isCommandShortcut(event,'format-painter')){
      event.preventDefault();
      if(event.key.toLowerCase()==='c')copyFormat();else paint();
    }
  }
  function searchDocument(mode) {
    const surfaces = [editor.current,...sheet.current.querySelectorAll('.write-box-text')];
    const ranges = surfaces.flatMap(surface => matchingRanges(surface,query));
    if (!ranges.length) { setMatchIndex(-1);setNotice('No matches');return; }
    const index = mode === 'previous' ? (matchIndex <= 0 ? ranges.length-1 : matchIndex-1) : (matchIndex+1) % ranges.length;
    function pick(range) {
      selectionSurface(range.startContainer)?.focus({preventScroll:true});
      const current = window.getSelection();
      current.removeAllRanges();
      current.addRange(range);
      selection.current = range.cloneRange();
    }
    if (mode === 'all' || mode === 'replace') {
      const targets = mode === 'all' ? [...ranges].reverse() : [ranges[matchIndex >= 0 && matchIndex < ranges.length ? matchIndex : index]];
      const changed = new Set();
      for (const range of targets) {
        changed.add(selectionSurface(range.startContainer));
        pick(range);
        document.execCommand(replacement ? 'insertText' : 'delete',false,replacement);
      }
      for (const surface of changed) if (surface) saveSurface(surface);
      setMatchIndex(-1);
      setNotice('Replaced ' + targets.length + (targets.length === 1 ? ' match' : ' matches'));
    } else {
      pick(ranges[index]);
      ranges[index].startContainer.parentElement?.scrollIntoView({block:'nearest'});
      setMatchIndex(index);
      setNotice((index+1) + ' of ' + ranges.length);
    }
  }
  function applyInsert(values) {
    setDialog(null);
    if (dialog === 'link') {
      const selected = selection.current?.toString();
      if (!values.text && selected) run('createLink',values.url);
      else run('insertHTML',linkHTML(values.url,values.text || values.url));
    } else run('insertHTML',insertTable(values.rows,values.columns));
  }
  async function addImage(event) {
    const chosen = event.target.files[0];
    event.target.value = '';
    if (!chosen) return;
    try { run('insertHTML',await imageHTML(chosen)); setNotice(''); }
    catch (error) { setNotice(error.message); }
  }
  function insertShape(shape) {
    const stage = sheet.current.closest(".write-stage").getBoundingClientRect();
    const page = sheet.current.getBoundingClientRect();
    const saved = selection.current;
    const caret = saved && editor.current.contains(saved.commonAncestorContainer) ? saved.getBoundingClientRect() : null;
    const visibleCaret = caret?.height && caret.bottom >= stage.top && caret.bottom < stage.bottom - 24
      && caret.left >= stage.left && caret.left < stage.right - 24;
    const position = visibleCaret ? fromViewport(caret.left,caret.bottom+12)
      : fromViewport(Math.max(stage.left,page.left)+32,Math.max(stage.top,page.top)+40);
    addBox({...position, shape, w:120, h:90});
  }
  function goToHeading(heading) {
    editor.current.focus({preventScroll:true});
    const range = document.createRange();
    range.selectNodeContents(heading);
    range.collapse(true);
    const current = window.getSelection();
    current.removeAllRanges();
    current.addRange(range);
    heading.scrollIntoView({block:'nearest'});
    rememberSelection();
  }
  const levelIndex = zoomLevels.indexOf(zoom);

  const sceneNavigation = productionMode === 'Scripting';
  const contextTab=cell?'Table':box?.shape?'Shape':box?'Text Box':null;
  const options=[['Home','Format'],['Insert','Insert'],['Layout','Layout'],['Production','Mode'],['Audio','Audio']];
  if(contextTab)options.splice(1,0,[contextTab,contextTab]);
  const inspectorTabs={label:'Script inspector',options,value:tab,onChange:setTab};
  const sectionTitle=tab==='Home'?'Text':options.find(([key])=>key===tab)?.[1]??tab;
  return <section className="skywrite-editor script-studio" onKeyDown={shortcut}
    onPointerMove={event => { if (!wheel) lastPointer.current = {x:event.clientX,y:event.clientY}; }}>
    <style>{'@page{size:' + layout.orientation + ';margin:' + ({narrow:'10mm',normal:'20mm',wide:'29mm'}[layout.margin]) + '}'}</style>
    <SuiteHeader {...{file,onChange,onExport,storageError,cloud}} tabs={inspectorTabs}
      actions={<><IconButton command="undo" icon="undo" showLabel={showButtonLabels} disabled={!history.canUndo} onClick={history.undo}/>
        <IconButton command="redo" icon="redo" showLabel={showButtonLabels} disabled={!history.canRedo} onClick={history.redo}/></>}
      quick={<IconButton command="insert" icon="insert" className="sky-quick-insert" showLabel={showButtonLabels}
        onMouseDown={event=>event.preventDefault()} onClick={()=>{setTab('Insert');setOpen(true);}}/>}/>
    <InspectorPanel label="Script inspector" title={sectionTitle} compactTabs={inspectorTabs}>
      <div className="write-ribbon" data-appearance={file.appearance}>
      <div className="script-command-bar">
      <div className="script-view-tools" role="group" aria-label="Document utilities">
        {sceneNavigation && <Tool icon="tune" label="Open quick tools" shortcut="script-wheel" pressed={Boolean(wheel)} onClick={openQuickWheel} />}
        <Tool icon="left_panel_open" label={sceneNavigation ? "Toggle scene navigation" : "Toggle document outline"} pressed={outlineOpen} onClick={() => setOutlineOpen(open => !open)} />
        <Tool icon="search" label="Find and replace" shortcut="find-and-replace" pressed={finding} onClick={()=>finding ? (setFinding(false),setNotice('')) : openFind()} />
        <Tool icon="print" label="Print document" onClick={()=>exportAs(file,'pdf')} />
      </div>
    </div>
    {['Home','Text Box','Shape'].includes(tab) && <div className="write-toolbar script-format-toolbar" role="group" aria-label="Document formatting">
      <div className="script-format-fields">
        <FieldLabel>Paragraph style</FieldLabel>
        <SelectTool className="write-style-select" label="Paragraph style" value={format.paragraph ?? 'p'} onChange={value => run('formatBlock',value)}>
          <option value="p">Normal text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option>
        </SelectTool>
        <FieldLabel>Font family</FieldLabel>
        <FontPicker value={format.font ?? "Arial"} onChange={family => run("fontName",family)} />
        <Stepper slider label="Font size" min={8} max={144} value={Math.round(format.size??16)}
          onChange={size=>inlineStyle({fontSize:size+'px'})}/>
      </div>
      <div className="write-tools script-format-icons script-text-icons">
        <Tool icon="format_bold" label="Bold" shortcut="bold" pressed={Boolean(format.bold)} onClick={() => run('bold')} />
        <Tool icon="format_italic" label="Italic" shortcut="italic" pressed={Boolean(format.italic)} onClick={() => run('italic')} />
        <Tool icon="format_underlined" label="Underline" shortcut="underline" pressed={Boolean(format.underline)} onClick={() => run('underline')} />
        {[['strikethrough_s','Strikethrough','strikeThrough'],['superscript','Superscript','superscript'],['subscript','Subscript','subscript']].map(([icon,label,command]) => <Tool key={command} icon={icon} label={label} pressed={Boolean(format[command])} onClick={() => run(command)} />)}
        <Tool icon="ink_highlighter" label="Highlight text" onClick={() => run('hiliteColor','#fff1a6')} />
        <TextColorTool value={format.color ?? '#24243a'} onChange={color => run('foreColor',color)} />
      </div>
      <div className="write-tools script-format-icons script-alignment-icons">
        {alignments.map(([id,label]) => <Tool icon={'format_align_' + id} key={id} label={id === 'justify' ? label : 'Align ' + label.toLowerCase()} pressed={format.align === id} onClick={() => run(alignCommand[id])} />)}
      </div>
      <div className="write-tools script-format-icons script-list-icons">
        <Tool icon="format_list_bulleted" label="Bulleted list" onClick={() => run('insertUnorderedList')} />
        <Tool icon="format_list_numbered" label="Numbered list" onClick={() => run('insertOrderedList')} />
        <Tool icon="format_indent_decrease" label="Decrease indent" onClick={() => run('outdent')} />
        <Tool icon="format_indent_increase" label="Increase indent" onClick={() => run('indent')} />
        <Tool icon="format_clear" label="Clear formatting" onClick={() => run('removeFormat')} />
      </div>
    </div>}
    {['Home','Text Box'].includes(tab) && <><div className="sky-create-actions"><Button title={commandTitle('paste-plain-text','write')} onClick={pastePlain}>Paste plain text</Button>
      <Button title={commandTitle('format-painter','write')} aria-pressed={painting} onClick={()=>painting?paint():copyFormat()}>Format Painter</Button></div>
      <ScriptComments {...{file,sheet,onChange}} selectedRange={commentSelection} jump={item=>{
        const roots=sheet.current.querySelectorAll('.paper,.write-box-text');
        const range=Array.from(roots).flatMap(root=>matchingRanges(root,item.quote))[item.occurrence??0];
        if(!range){setNotice('The quoted text has changed.');return;}
        selectionSurface(range.startContainer)?.focus();
        const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);rememberSelection();
      }}/></>}
    {tab==='Table' && <><Button tone="ghost" onClick={()=>setTab('Home')}>Text formatting</Button><ScriptTable cell={cell} save={()=>saveSurface(selectionSurface(cell)??editor.current)}/></>}
    {tab === 'Insert' && <div className="write-toolbar" role="group" aria-label="Insert controls">
      <div className="write-tools">
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={placeBox}><WriteSymbol name="text_fields" />Text box</button>
        <button type="button" aria-pressed={drawing} onClick={() => setDrawing(value => !value)} className="soft-button script-labeled-action"><WriteSymbol name="edit_note" />Draw text box</button>
        <ShapePicker onInsert={insertShape} />
      </div>
      <div className="write-tools">
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={() => setDialog('table')}><WriteSymbol name="table_chart" />Table</button>
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={() => setDialog('link')}><WriteSymbol name="link" />Link</button>
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={() => imageInput.current.click()}><WriteSymbol name="image" />Picture</button>
        <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={addImage} />
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={() => run('insertHorizontalRule')}><WriteSymbol name="horizontal_rule" />Horizontal line</button>
        <button className="soft-button script-labeled-action" type="button" onMouseDown={event => event.preventDefault()} onClick={() => run('insertHTML',pageBreak)}><WriteSymbol name="insert_page_break" />Page break</button>
        <SelectTool label="Insert symbol" value="" onChange={value => run('insertText',value)}>
          <option value="" disabled>Symbol</option>{['©','®','™','°','±','×','÷','€','₹','—','•'].map(symbol => <option key={symbol}>{symbol}</option>)}
        </SelectTool>
      </div>
    </div>}
    {tab === 'Layout' && <><Appearance value={file.appearance} onChange={appearance=>onChange({appearance})}/>
      <ScriptPageControls layout={layout} update={changes=>onChange({layout:{...layout,...changes}})}/>
      <ScriptSpacing format={format} apply={(key,value)=>setSpacing(value,key)}/>
      <OutlineDeck file={file}/></>}
      {tab === 'Layout' && <div className="write-toolbar" role="group" aria-label="Layout controls">
      <label className="write-layout-label"><WriteSymbol name="draft" />Orientation <select aria-label="Page orientation" value={layout.orientation} onChange={event => adjustOrientation(event.target.value)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
      <label className="write-layout-label"><WriteSymbol name="tune" />Margins <select aria-label="Page margins" value={layout.margin} onChange={event => onChange({layout:{...layout,margin:event.target.value}})}><option value="narrow">Narrow</option><option value="normal">Normal</option><option value="wide">Wide</option></select></label>
    </div>}
    {tab === 'Audio' && <ScriptAudio sheet={sheet} />}
    {tab === 'Production' && <ProductionToolbar mode={productionMode} onMode={toggleProductionMode} onStyle={applyScreenplayStyle} onTemplate={insertScreenplayTemplate}
      onOpenMedia={setProductionDialog} onMark={openMarker} onHighlight={highlightEmotion} scenesOpen={outlineOpen} onToggleScenes={() => setOutlineOpen(open => !open)} />}
    {(box || (tab === 'Insert' && boxes.length > 0)) && <BoxControls box={box} boxes={boxes} onChange={changeBox} onSelect={id => {setSelectedBox(id);selection.current=null;}} onCopy={item => addBox({...item,id:crypto.randomUUID(),x:item.x+18,y:item.y+18})} onRemove={removeBox} />}
    {finding && <div className="write-find" role="search" aria-label="Find and replace">
      <input ref={findInput} aria-label="Find text" placeholder="Find text" value={query} onChange={event=>{setQuery(event.target.value);setMatchIndex(-1);setNotice('');}} onKeyDown={event=>{if(event.key==='Enter')searchDocument(event.shiftKey?'previous':'next');if(event.key==='Escape'){setFinding(false);setNotice('');}}} />
      <button className="soft-button" type="button" disabled={!query} onClick={()=>searchDocument('previous')}>Previous</button>
      <button className="soft-button" type="button" disabled={!query} onClick={()=>searchDocument('next')}>Next</button>
      <input aria-label="Replace with" placeholder="Replace with" value={replacement} onChange={event=>setReplacement(event.target.value)} />
      <button className="soft-button" type="button" disabled={!query} onClick={()=>searchDocument('replace')}>Replace</button>
      <button className="soft-button" type="button" disabled={!query} onClick={()=>searchDocument('all')}>Replace all</button>
    </div>}
    {(notice || drawing) && <div className="write-notice" role="status">{drawing ? 'Drag on the page to draw a text box. Press Escape to cancel.' : notice}</div>}
    </div></InspectorPanel>
    {slash && <div role="listbox" aria-label="Insert command" className="sky-slash" style={{left:slash.x,top:slash.y}}>
      <strong>/{slash.query}</strong>{slashItems().filter(([label])=>label.toLowerCase().includes(slash.query.toLowerCase())).map(([label,action],i)=>
        <button type="button" role="option" aria-selected={i===slash.index} key={label} onMouseDown={e=>e.preventDefault()} onClick={()=>{action();setSlash(null);}}>{label}</button>)}</div>}

    <div className={'write-workspace' + (outlineOpen ? ' with-outline' : '')}>
      {outlineOpen && <aside className="write-outline" aria-labelledby="script-outline-title">
        <div className="script-outline-heading">
          <WriteSymbol name={sceneNavigation ? "movie" : "format_list_bulleted"} />
          <h2 id="script-outline-title">{sceneNavigation ? 'Scenes' : 'Document outline'}</h2>
          <Tool icon="close" label="Close navigation panel" size="small" onClick={() => setOutlineOpen(false)} />
        </div>
        {sceneNavigation ? (details.scenes.length ? <nav className="script-scenes" aria-label="Scenes and marked paragraphs">
          {details.scenes.map(({label,element,parts}, index) => <div key={index}>
            <button type="button" className="script-scene-link" aria-current={activeHeading === element ? 'location' : undefined} onClick={() => goToHeading(element)}>{label}</button>
            {parts.map((part, partIndex) => <button type="button" data-level="2" key={partIndex} aria-current={activeHeading === part.element ? 'location' : undefined} onClick={() => goToHeading(part.element)}>{part.label}</button>)}
          </div>)}
        </nav> : <div className="script-outline-empty"><WriteSymbol name="movie" /><p>Mark a scene or insert a scene template to start your scene list.</p></div>) : details.headings.length ? <nav aria-label="Document outline">
          {details.headings.map(({label,level,element}, index) => <button type="button" key={index} data-level={level} aria-current={activeHeading === element ? 'location' : undefined} onClick={() => goToHeading(element)}>{label}</button>)}
        </nav> : <div className="script-outline-empty"><WriteSymbol name="article" /><p>Choose a heading style from Home to add it to your outline.</p></div>}
      </aside>}
      <div className="write-stage" onPointerDown={event => {
        if (!event.target.closest('.write-floating-box, .write-draw-overlay')) setSelectedBox(null);
      }}>
        <div className="write-sheet" ref={sheet} data-orientation={layout.orientation} data-margin={layout.margin} data-appearance={file.appearance??"light"} style={{zoom:zoom / 100}}>
          {layout.headerText && <div className="sky-page-header">{layout.headerText}</div>}
          <div className="paper"  ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-label="Document content" aria-multiline="true" data-placeholder="Start writing." spellCheck onInput={saveContent} onFocus={()=>setSelectedBox(null)} onPointerDown={event=>{setSelectedBox(null);setSlash(null);const next=event.target.closest('.write-table td,.write-table th');if(next){setCell(next);setTab('Table');setOpen(true);}}} onPaste={pasteText}
            onClick={event=>{if(event.target.closest('a') && !(event.ctrlKey || event.metaKey))event.preventDefault();}}
            onPointerUp={()=>{if(painting&&window.getSelection()?.toString()){rememberSelection();paint();}}} onDoubleClick={convertBox} onDrop={event => event.preventDefault()} />
          {(layout.footerText||layout.showPageNumbers&&layout.showPageNumbers!=='none')&&<div className="sky-page-footer" data-number={layout.showPageNumbers}>{layout.footerText}<span>{layout.showPageNumbers&&layout.showPageNumbers!=='none'?'1':''}</span></div>}
          {boxes.map(item => <TextBox key={item.id} box={item} sheet={sheet} selected={item.id===selectedBox} onSelect={setSelectedBox} onChange={changeBox} onRemove={removeBox} onPaste={pasteText} />)}
          {drawing && <div className="write-draw-overlay" onPointerDown={event=>{
            if(event.button!==0)return;
            drawStart.current=fromViewport(event.clientX,event.clientY);
            event.currentTarget.setPointerCapture(event.pointerId);
          }} onPointerMove={event=>setDrawPreview(drawnBox(event))} onPointerUp={event=>{
            const area=drawnBox(event);
            drawStart.current=null;
            setDrawPreview(null);
            setDrawing(false);
            if(area && area.w>=5 && area.h>=5)addBox(area);
          }} onPointerCancel={()=>{drawStart.current=null;setDrawPreview(null);setDrawing(false);}}>
            {drawPreview && <div className="write-draw-preview" style={{left:drawPreview.x,top:drawPreview.y,width:drawPreview.w,height:drawPreview.h}} />}
          </div>}
        </div>
      </div>
    </div>

    <footer className="write-status">
      <div className="write-metrics"><WriteSymbol name="article" /><span>{details.words.toLocaleString()} {details.words === 1 ? 'word' : 'words'}</span><span className="write-meta-divider" aria-hidden="true" /><span>{details.characters.toLocaleString()} characters</span></div>
      <div className="write-zoom" role="group" aria-label="Page zoom">
        <Tool icon="zoom_out" label="Zoom out" size="small" disabled={levelIndex === 0} onClick={() => setZoom(zoomLevels[levelIndex-1])} />
        <SelectTool label="Zoom level" value={zoom} onChange={value=>setZoom(Number(value))}>
          {zoomLevels.map(level => <option value={level} key={level}>{level}%</option>)}
        </SelectTool>
        <Tool icon="zoom_in" label="Zoom in" size="small" disabled={levelIndex === zoomLevels.length-1} onClick={() => setZoom(zoomLevels[levelIndex+1])} />
      </div>
    </footer>
    {dialog && <InsertDialog mode={dialog} onClose={()=>setDialog(null)} onInsert={applyInsert} />}
    {productionDialog && <ProductionDialog mode={productionDialog} file={file} onChange={onChange} onClose={()=>setProductionDialog(null)} onInsertTranscript={appendTranscript} />}
    {marker && <ScriptMarkerDialog marker={marker} onSave={saveMarker} onClose={() => setMarker(null)} />}
    {wheel && <ScriptWheel position={wheel} onClose={closeQuickWheel} onHighlight={highlightEmotion} onMark={openMarker} />}
  </section>;
}

