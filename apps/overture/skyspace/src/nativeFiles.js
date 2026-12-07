import {allColumns,cellParts,extent,maxGridRows} from './gridModel.js';
import {createFile, downloadFile} from './data.js';
import {migrateEnvelope,nativeFormat,nativeVersion,uniqueId,validId,validTimestamp} from './fileSchema.js';
import {normalizeCaptions} from './productionFormats.js';
import {isFontName} from './scriptFonts.js';
import {designs, normalizeAnimations, normalizeBackground, normalizeTransition, slideSizes} from './stageModel.js';

export const nativeExtensions = {write:'.script',grid:'.grid',deck:'.stage'};
const legacyExtensions = {write:'.skyw',grid:'.skyg',deck:'.skyd'};
export const nativeFileAccept = [...Object.values(nativeExtensions), ...Object.values(legacyExtensions)].join(',');
const themeNames = Object.keys(designs);
const shapeNames = ['rectangle','ellipse','diamond','triangle'];
const tags = new Set('A B BLOCKQUOTE BR CAPTION CODE COL COLGROUP DIV EM FONT H1 H2 H3 H4 H5 H6 HR I IMG LI OL P PRE S SPAN STRIKE STRONG SUB SUP TABLE TBODY TD TH THEAD TR U UL'.split(' '));
const blockedTags = new Set(['SCRIPT','STYLE','TEMPLATE','IFRAME','OBJECT','EMBED','SVG','MATH','LINK','BASE']);
const styles = new Set('background-color border border-color border-left border-radius border-spacing border-style border-width color float font-family font-size font-style font-weight height line-height margin margin-top margin-bottom margin-left padding text-align text-decoration text-decoration-line vertical-align white-space width'.split(' '));
const writeClasses = /^(?:write-(?:box|shape|shape-space|rectangle|ellipse|diamond|triangle|table|image|page-break)|script-(?:scene|action|character|dialogue|parenthetical|transition|transcript))$/;
export const maxImportBytes = 4 * 1024 * 1024;
export const maxStageImageBytes = 768 * 1024;
export const stageImageTypes = ['image/png','image/jpeg','image/webp','image/gif'];

export function safeStageImage(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(maxStageImageBytes / 3) * 4 + 30) return undefined;
  return /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : undefined;
}

export function safeLink(value) {
  try {
    const url = new URL(value.trim());
    return ['https:','http:','mailto:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function cleanDocumentHTML(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const element of template.content.querySelectorAll('*')) {
    const tag = element.tagName.toUpperCase();
    if (blockedTags.has(tag)) {
      element.remove();
      continue;
    }
    if (!tags.has(tag)) {
      element.replaceWith(...element.childNodes);
      continue;
    }
    const original = Object.fromEntries(Array.from(element.attributes, a => [a.name,a.value]));
    const inline = element.style;
    const cleanStyles = Array.from(inline, property => [property, inline.getPropertyValue(property)])
      .filter(([property,value]) => styles.has(property) && !/[\\]|url\s*\(|expression\s*\(/i.test(value));
    for (const attr of element.getAttributeNames()) element.removeAttribute(attr);
    for (const [property,value] of cleanStyles) element.style.setProperty(property,value);
    const classes = (original.class ?? '').split(/\s+/).filter(name => writeClasses.test(name));
    if (classes.length) element.className = classes.join(' ');
    if(tag==='TABLE'&&classes.includes('write-table')&&['Minimal','Grid','None'].includes(original['data-border-style']))element.dataset.borderStyle=original['data-border-style'];
    if(tag==='TH'&&['col','row'].includes(original.scope))element.scope=original.scope;
    const marker = original['data-script-marker'];
    const markerLabel = original['data-script-label']?.trim().slice(0,120);
    if (/^(?:P|H[1-6]|DIV|BLOCKQUOTE|LI)$/.test(tag) && ['scene','paragraph'].includes(marker) && markerLabel) {
      element.dataset.scriptMarker = marker;
      element.dataset.scriptLabel = markerLabel;
    }
    if (tag === 'A' && original.href && safeLink(original.href)) {
      element.setAttribute('href',safeLink(original.href));
      element.setAttribute('target','_blank');
      element.setAttribute('rel','noopener noreferrer');
    }
    if (tag === 'IMG') {
      if (!/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(original.src ?? '')) {
        element.remove();
        continue;
      }
      element.setAttribute('src',original.src);
      element.setAttribute('alt', original.alt ?? '');
    }
    if (tag === 'FONT') {
      for (const attr of ['size','face','color']) {
        if (original[attr] !== undefined) element.setAttribute(attr,original[attr]);
      }
    }
    for (const attr of ['colspan','rowspan','start']) {
      if (/^[1-9]\d{0,3}$/.test(original[attr] ?? '')) element.setAttribute(attr,original[attr]);
    }
    if (classes.some(name => ['write-shape','write-shape-space','write-page-break'].includes(name))) {
      element.setAttribute('contenteditable','false');
      if (original['aria-label']) element.setAttribute('aria-label',original['aria-label']);
      if (classes.includes('write-shape')) element.setAttribute('role','img');
    }
    if (classes.includes('write-box') && tag === 'TABLE') element.setAttribute('role','presentation');
  }
  return template.innerHTML;
}

const record = value => value && typeof value === 'object' && !Array.isArray(value);
const number = (value,min,max,fallback) => Number.isFinite(value) ? Math.min(max,Math.max(min,value)) : fallback;
const color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : fallback;
const string = value => typeof value === 'string' ? value : '';
const option = (value, options, fallback) => options.includes(value) ? value : fallback;

function format(value) {
  if (!record(value)) return {};
  return {
    font: isFontName(value.font) ? value.font : undefined,
    size: number(value.size,8,144,undefined),
    color: color(value.color,undefined),
    align: option(value.align,['left','center','right','justify'],undefined),
    bold: value.bold === true, italic: value.italic === true, underline: value.underline === true,
    letterSpacing:number(value.letterSpacing,-2,12,undefined),lineHeight:number(value.lineHeight,.9,2.2,undefined),
    numFormat:option(value.numFormat,['Auto','Plain Text Lock','Number','Currency $','Currency ₹','Currency €','Percent','Date'],undefined),
    decimals:number(value.decimals,0,10,undefined),fill:color(value.fill,undefined),
    vertical:option(value.vertical,['top','middle','bottom'],undefined),wrap:value.wrap===true,
    border:option(value.border,['None','All','Outer','Bottom'],undefined),
    edges:Array.isArray(value.edges)&&value.edges.length===4?value.edges.map(Boolean):undefined,
  };
}
function box(value,used) {
  return {
    id:uniqueId(value.id,used),
    shape: option(value.shape,shapeNames,undefined),
    x: number(value.x,0,1200,30), y: number(value.y,0,100000,80),
    w: number(value.w,shapeNames.includes(value.shape) ? 16 : 80,1000,250), h: number(value.h,shapeNames.includes(value.shape) ? 16 : 48,900,110),
    angle: number(value.angle,-180,180,0),
    fill: color(value.fill,null), border: color(value.border,null),
    padding: number(value.padding,0,32,12),
    vertical: option(value.vertical,['top','middle','bottom'],'top'),
    direction: option(value.direction,['horizontal','clockwise','counterclockwise'],'horizontal'),
    layer: option(value.layer,['front','behind'],'front'),
    html: cleanDocumentHTML(string(value.html)),
  };
}
function slide(value) {
  const data = {
    title:string(value.title), body:string(value.body), theme:option(value.theme,themeNames,'ink'),
    background:color(value.background,undefined), notes:string(value.notes),
    size:option(value.size,Object.keys(slideSizes),'wide'),
    ...normalizeBackground(value),
    stageTransition:normalizeTransition(value.stageTransition,value.transition),
  };
  const objectIds = new Map();
  const used=new Set();
  if (Array.isArray(value.objects)) {
    data.objects = value.objects.filter(record).flatMap(item => {
      const src = item.type === 'image' ? safeStageImage(item.src) : undefined;
      if (item.type === 'image' && !src) return [];
      const key=typeof item.id==='string'&&!objectIds.has(item.id)?item.id:null;
      const id=uniqueId(key,used);
      if(key)objectIds.set(key,id);
      return [{
        id, type:option(item.type,['text','image','table','chart',...shapeNames],'text'),
        text:string(item.text), fill:color(item.fill,'#7796fd'), format:format(item.format),
        x:number(item.x,0,960,72), y:number(item.y,0,540,130),
        w:number(item.w,50,960,250), h:number(item.h,32,540,100),
        ...(src ? {src,alt:string(item.alt)} : {}),
        angle:number(item.angle,-180,180,undefined),group:string(item.group).slice(0,120)||undefined,
        cells:['chart','table'].includes(item.type)&&Array.isArray(item.cells)?item.cells.slice(0,100).map(row=>Array.isArray(row)?row.slice(0,26).map(v=>string(v).slice(0,4000)):[]):undefined,
        chartKind:option(item.chartKind,['bar','line'],undefined),
        source:record(item.source)&&typeof item.source.fileId==='string'&&typeof item.source.range==='string'?{fileId:item.source.fileId.slice(0,120),sheetId:string(item.source.sheetId).slice(0,120),range:item.source.range.slice(0,32)}:undefined,
      }];
    });
  } else {
    objectIds.set('slide-title','slide-title');
    objectIds.set('slide-body','slide-body');
  }
  data.animations = normalizeAnimations(value.animations,objectIds);
  return data;
}
const address = key => Boolean(cellParts(key));
const appearances=['light','warm','dark'];
const gridContent=content=>Object.fromEntries(Object.entries(record(content)?content:{}).filter(([key,value])=>address(key)&&typeof value==='string'));
const gridFormatting=source=>Object.fromEntries(Object.entries(record(source)?source:{}).filter(([key])=>address(key)).map(([key,value])=>[key,format(value)]));
function gridSheet(value,used){
  const content=gridContent(value.content),formatting=gridFormatting(value.formatting),size=extent({content,formatting},1,1);
  const integer=(v,min,max,fallback)=>Math.round(number(v,min,max,fallback));
  const rows=integer(value.rows,size.rows,maxGridRows,Math.max(size.rows,50));
  const cols=integer(value.cols,size.cols,allColumns.length,Math.max(size.cols,20));
  const sizes=(map,limit)=>Object.fromEntries(Object.entries(record(map)?map:{}).filter(([key,val])=>/^\d+$/.test(key)&&Number(key)<limit&&Number.isFinite(val)).map(([key,val])=>[key,integer(val,18,600,34)]));
  const id=uniqueId(value.id,used);
  const ruleIds=new Set();
  const filters=Object.fromEntries(Object.entries(record(value.filters)?value.filters:{}).filter(([key,value])=>/^\d+$/.test(key)&&Number(key)<cols&&record(value)).map(([key,filter])=>[key,{query:string(filter.query).slice(0,4000),hidden:Array.isArray(filter.hidden)?filter.hidden.slice(0,maxGridRows).map(v=>string(v).slice(0,4000)):[]}]));
  const rules=Array.isArray(value.rules)?value.rules.slice(0,500).filter(rule=>record(rule)&&Array.isArray(rule.box)&&rule.box.length===4&&rule.box.every(Number.isInteger)).map(rule=>({
    id:uniqueId(rule.id,ruleIds),op:option(rule.op,['>','<','=','Contains','Color Scale'],'>'),value:string(rule.value).slice(0,4000),color:color(rule.color,'#d5f1e2'),box:rule.box.map((v,i)=>integer(v,0,i%2?cols-1:rows-1,0))
  })):[];
  return {id,name:string(value.name).trim().slice(0,60)||'Sheet',group:string(value.group).slice(0,50),color:color(value.color,undefined),content,formatting,rows,cols,
    rowHeights:sizes(value.rowHeights,rows),colWidths:sizes(value.colWidths,cols),density:option(value.density,['Compact','Cozy','Comfortable'],'Cozy'),
    freezeRows:integer(value.freezeRows,0,rows-1,0),freezeCols:integer(value.freezeCols,0,cols-1,0),rules,filters};
}

export function serializeFile(file) {
  const {kind,id,title,created,updated,content,boxes,layout,captions,appearance,comments,sheets,activeSheet}=file;
  const payload=kind==='grid'?{sheets,activeSheet}:kind==='write'?{content,boxes,layout,captions,comments}:{content};
  return JSON.stringify({format:nativeFormat,version:nativeVersion,id,kind,title,created,updated,appearance,...payload},null,2);
}
export function parseNativeFile(text,name) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file does not contain valid Skyspace data.'); }
  data=migrateEnvelope(data);
  if (!Object.hasOwn(nativeExtensions,data.kind)) {
    throw new Error('Choose a supported .script, .grid, or .stage file.');
  }
  const filename = name.toLowerCase();
  if (!filename.endsWith(nativeExtensions[data.kind]) && !filename.endsWith(legacyExtensions[data.kind])) {
    throw new Error('The file extension does not match the Skyspace file type.');
  }
  const file = createFile(data.kind);
  if(validId(data.id))file.id=data.id;
  if(validTimestamp(data.updated))file.updated=data.updated;
  file.created=validTimestamp(data.created)?data.created:file.updated;
  file.appearance=option(data.appearance,appearances,'light');
  file.title = string(data.title).trim().slice(0,200) || file.title;
  if (data.kind === 'write' && typeof data.content === 'string') {
    file.content = cleanDocumentHTML(data.content);
    const boxIds=new Set(),commentIds=new Set();
    file.boxes=Array.isArray(data.boxes)?data.boxes.filter(record).map(item=>box(item,boxIds)):[];
    file.captions = normalizeCaptions(data.captions);
    file.layout = {
      margin: option(data.layout?.margin,['narrow','normal','wide'],'normal'),
      orientation: option(data.layout?.orientation,['portrait','landscape'],'portrait'),
      headerText:string(data.layout?.headerText).slice(0,200),footerText:string(data.layout?.footerText).slice(0,200),
      showPageNumbers:option(data.layout?.showPageNumbers,['none','bottom-center','bottom-right'],'none'),
    };
    file.comments=Array.isArray(data.comments)?data.comments.filter(record).slice(0,1000).map(note=>({
      id:uniqueId(note.id,commentIds),quote:string(note.quote).slice(0,8000),text:string(note.text).slice(0,2000),created:validTimestamp(note.created)?note.created:file.created,
      resolved:note.resolved===true,occurrence:Math.round(number(note.occurrence,0,100000,0)),
    })).filter(note=>note.quote&&note.text):[];
  } else if (data.kind === 'grid' && Array.isArray(data.sheets) && data.sheets.some(record)) {
    const ids=new Set();
    file.sheets=data.sheets.filter(record).slice(0,200).map(item=>gridSheet(item,ids));
    file.activeSheet=(file.sheets.find(sheet=>sheet.id===data.activeSheet)??file.sheets[0]).id;
  } else if (data.kind === 'deck' && Array.isArray(data.content) && data.content.length && data.content.every(record)) {
    file.content=data.content.map(slide);
  } else {
    throw new Error('The contents do not match this Skyspace file type.');
  }
  return file;
}
export function exportFile(file) {
  const name = file.title.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'') || 'Untitled';
  downloadFile(name + nativeExtensions[file.kind],serializeFile(file),'application/json;charset=utf-8');
}

