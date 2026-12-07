import {isCommandShortcut} from './commandRegistry.js';
import {Icon} from './icons.jsx';
import React,{useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Appearance,Button,IconButton,IconSegments,Precision,Section,Segments,Stepper,SwatchGrid,Switch} from './SkyspaceUI.jsx';
import {InspectorPanel} from './InspectorPanel.jsx';
import {GridDeck} from './GridDeck.jsx';
import {SummarizeGrid} from './ExpertControls.jsx';
import {Formatting,textStyle} from './Typography.jsx';
import {cellValue,formulaHints} from './formulas.js';
import {parseCSV} from './exporters.js';
import {addressAt,addresses,allColumns,cellParts,currentSheet,formattedValue,makeSheet,maxGridRows,rangeBox,rewriteReferences,sheetsFor} from './gridModel.js';

const defaults={Compact:26,Cozy:34,Comfortable:44};
const colors=['#fbefb8','#dceaff','#d5f1e2','#eadfff','#ffd8e1','#ffffff'];
const formats=['Auto','Plain Text Lock','Number','Currency $','Currency ₹','Currency €','Percent','Date'];
const ops=['>','<','=','Contains','Color Scale'];
const rowHeader=44,colHeader=32;
const empty={};
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const number=value=>value!==''&&typeof value!=='object'&&Number.isFinite(Number(value));
function offsets(length,sizes,standard){
  const list=[0];
  for(let i=0;i<length;i++)list.push(list[i]+(sizes?.[i]??standard));
  return list;
}
function indexAt(list,n){
  let lo=0,hi=list.length-1;
  while(lo+1<hi){const mid=(lo+hi)>>1;if(list[mid]<=n)lo=mid;else hi=mid;}
  return lo;
}
function visible(list,start,end,frozen){
  const pinned=Math.min(frozen,list.length-1,indexAt(list,end-start)+2);
  const selected=new Set(Array.from({length:pinned},(_,i)=>i));
  for(let i=Math.max(0,indexAt(list,start)-1);i<=Math.min(list.length-2,indexAt(list,end)+2);i++)selected.add(i);
  return [...selected];
}
function Spark({values,bar}){
  if(!values.length)return null;
  const nums=values.slice(0,200);
  const low=Math.min(...nums),high=Math.max(...nums);
  const y=n=>19-16*(n-low)/(high-low||1);
  return <svg className="grid-spark" viewBox="0 0 100 22" role="img" aria-label="Sparkline">
    {bar?nums.map((n,i)=><rect key={i} x={i*100/nums.length} y={y(n)} width={Math.max(.4,96/nums.length-1)} height={Math.max(1,21-y(n))} fill="currentColor"/>):
      <polyline fill="none" strokeWidth="2" stroke="currentColor" points={nums.map((n,i)=>[2+96*i/Math.max(1,nums.length-1),y(n)].join(',')).join(' ')}/>}
  </svg>;
}
function structure(sheet,axis,index,delta){
  const field=axis===0?'rows':'cols';
  const limit=axis===0?maxGridRows:allColumns.length;
  if(delta<0&&sheet[field]===1||delta>0&&sheet[field]===limit)return sheet;
  function shift(cell){
    if(delta<0&&cell[axis]===index)return null;
    const result=[...cell];
    if(result[axis]>=index)result[axis]+=delta;
    return result;
  }
  function keys(map,isContent){
    const next={};
    for(const [key,value] of Object.entries(map??{})){
      const from=cellParts(key),to=from&&shift(from);
      if(to)next[addressAt(...to)]=isContent&&sheet.formatting?.[key]?.numFormat!=='Plain Text Lock'?rewriteReferences(value,shift):value;
    }
    return next;
  }
  const dimension=axis===0?'rowHeights':'colWidths';
  const sizes=Object.fromEntries(Object.entries(sheet[dimension]??{}).flatMap(([key,value])=>{
    const i=Number(key);
    return delta<0&&i===index?[]:[[i>=index?i+delta:i,value]];
  }));
  const filters={};
  for(const [key,value] of Object.entries(sheet.filters??{})){
    const i=Number(key);
    if(axis===1&&delta<0&&i===index)continue;
    filters[axis===1&&i>=index?i+delta:i]=value;
  }
  const rules=(sheet.rules??[]).flatMap(rule=>{
    let [r1,c1,r2,c2]=rule.box;
    let lo=axis===0?r1:c1,hi=axis===0?r2:c2;
    if(delta<0&&lo===hi&&lo===index)return [];
    if(index<lo){lo+=delta;hi+=delta;}
    else if(index<=hi)hi+=delta;
    return [{...rule,box:axis===0?[lo,c1,hi,c2]:[r1,lo,r2,hi]}];
  });
  return {...sheet,[field]:sheet[field]+delta,content:keys(sheet.content,true),formatting:keys(sheet.formatting,false),[dimension]:sizes,filters,rules};
}
function GridDisclosure({title,children}) {
  return <Section title={title} contentClassName="grid-inspector-controls">{children}</Section>;
}
export function GridEditor({file,onChange,tab,inspectorTabs}){
  const sheet=currentSheet(file),sheets=sheetsFor(file);
  const {content,formatting=empty,rows,cols}=sheet;
  const [anchor,setAnchor]=useState('A1'),[end,setEnd]=useState('A1');
  const [edit,setEdit]=useState(null),[draft,setDraft]=useState(''),[bar,setBar]=useState(false);
  const [groupFold,setGroupFold]=useState({});
  const [menu,setMenu]=useState(null),[filterSearch,setFilterSearch]=useState('');
  const [rangeInput,setRangeInput]=useState('');
  const [hintIndex,setHintIndex]=useState(0);
  const [condition,setCondition]=useState({op:'>',value:'',color:'#d5f1e2'});
  const [error,setError]=useState('');
  const [scroll,setScroll]=useState({left:0,top:0,w:800,h:600});
  const [resizing,setResizing]=useState(null);
  const viewport=useRef(null),input=useRef(null),csv=useRef(null),gesture=useRef(null),resize=useRef(null);
  const safe=address=>{const [r,c]=cellParts(address);return addressAt(Math.min(r,rows-1),Math.min(c,cols-1));};
  const selected=safe(anchor),selection=rangeBox(selected,safe(end));
  const selectedStyle=formatting[selected]??{};
  const [sr,sc]=cellParts(selected);
  const values=useMemo(()=>{
    const memo=new Map();
    return address=>cellValue(content,address,formatting,new Set(),memo);
  },[content,formatting]);
  const shown=useMemo(()=>Array.from({length:rows},(_,i)=>i).filter(r=>!r||Object.entries(sheet.filters??{}).every(([c,filter])=>{
    const value=String(values(addressAt(r,Number(c))));
    return (!filter.query||value.toLowerCase().includes(filter.query.toLowerCase()))&&!(filter.hidden??[]).includes(value);
  })),[rows,sheet.filters,values]);
  const density=defaults[sheet.density]??34;
  const rowSizes=Array.from(shown,r=>resizing?.axis===0&&resizing.index===r?resizing.size:sheet.rowHeights?.[r]??density);
  const colSizes=resizing?.axis===1?{...sheet.colWidths,[resizing.index]:resizing.size}:sheet.colWidths;
  const rowPos=offsets(shown.length,rowSizes,density),colPos=offsets(cols,colSizes,110);
  const frozenRows=Math.min(shown.length,sheet.freezeRows??0),frozenCols=Math.min(cols,sheet.freezeCols??0);
  const viewRows=visible(rowPos,scroll.top,scroll.top+scroll.h,frozenRows);
  const viewCols=visible(colPos,scroll.left,scroll.left+scroll.w,frozenCols);
  const rangeSize=(selection[2]-selection[0]+1)*(selection[3]-selection[1]+1);
  const used=useMemo(()=>Object.keys(content).filter(key=>{
    const [r,c]=cellParts(key)??[-1,-1];return r>=selection[0]&&r<=selection[2]&&c>=selection[1]&&c<=selection[3];
  }).map(key=>({value:values(key),format:formatting[key]?.numFormat})),[content,formatting,values,...selection]);
  const nums=used.filter(row=>row.format!=='Plain Text Lock'&&number(row.value)).map(row=>Number(row.value));
  const totals=sum(nums);
  function changeSheets(fn,active,options){
    onChange(latest=>{
      const next=fn(sheetsFor(latest));
      const activeSheet=active??latest.activeSheet??sheet.id;
      const result=next.find(item=>item.id===activeSheet)??next[0];
      return {sheets:next,activeSheet:result.id};
    },options);
  }
  function patch(fn){changeSheets(all=>all.map(item=>item.id===sheet.id?(typeof fn==='function'?fn(item):{...item,...fn}):item));}
  function select(address,extend=false,focus=true){
    if(!extend)setAnchor(address);
    setEnd(address);
    if(focus)requestAnimationFrame(()=>viewport.current?.focus({preventScroll:true}));
  }
  function reveal(address){
    const [r,c]=cellParts(address);
    const i=shown.indexOf(r),node=viewport.current;
    if(i<0||!node)return;
    if(i>=frozenRows&&(rowPos[i]<node.scrollTop||rowPos[i+1]+colHeader>node.scrollTop+node.clientHeight))node.scrollTop=Math.max(0,rowPos[i]-rowPos[frozenRows]);
    if(c>=frozenCols&&(colPos[c]<node.scrollLeft||colPos[c+1]+rowHeader>node.scrollLeft+node.clientWidth))node.scrollLeft=Math.max(0,colPos[c]-colPos[frozenCols]);
  }
  useLayoutEffect(()=>{
    const node=viewport.current;
    function measure(){setScroll({left:node.scrollLeft,top:node.scrollTop,w:node.clientWidth,h:node.clientHeight});}
    measure();const observer=new ResizeObserver(measure);observer.observe(node);
    node.addEventListener('scroll',measure,{passive:true});
    return()=>{observer.disconnect();node.removeEventListener('scroll',measure);};
  },[]);
  useLayoutEffect(()=>{if(edit&&!bar)input.current?.focus();},[edit]);
  function setValue(address,value){
    patch(current=>{
      const next={...current.content};
      if(value)next[address]=value;else delete next[address];
      return {...current,content:next};
    });
  }
  function format(change){
    if(rangeSize>100000){setError('Select up to 100,000 cells to format.');return;}
    patch(current=>{
      const next={...current.formatting};
      for(const key of addresses(selection))next[key]={...next[key],...change};
      return {...current,formatting:next};
    });
  }
  function begin(address,value=content[address]??''){setBar(false);setDraft(value);setEdit(address);}
  function finish(save=true){if(edit&&save)if(draft!==(content[edit]??''))setValue(edit,draft);setEdit(null);setBar(false);}
  function navigate(e,base){
    const [r,c]=cellParts(base);
    const i=shown.indexOf(r);
    const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1],Enter:[e.shiftKey?-1:1,0],Tab:[0,e.shiftKey?-1:1]}[e.key];
    if(!delta)return false;
    if(e.key==='Tab'&&(c+delta[1]<0||c+delta[1]>=cols))return false;
    e.preventDefault();
    const address=addressAt(shown[Math.min(shown.length-1,Math.max(0,i+delta[0]))],Math.min(cols-1,Math.max(0,c+delta[1])));
    select(address,e.key.startsWith('Arrow')&&e.shiftKey);reveal(address);return true;
  }
  function key(e){
    if(e.target!==viewport.current||e.ctrlKey||e.metaKey||e.altKey)return;
    if(isCommandShortcut(e,'edit-cell')||(e.shiftKey&&['Enter','F2'].includes(e.key))){e.preventDefault();begin(selected);return;}
    if(e.key==='Delete'||e.key==='Backspace'){
      patch(current=>({...current,content:Object.fromEntries(Object.entries(current.content).filter(([key])=>{
        const [r,c]=cellParts(key)??[-1,-1];return r<selection[0]||r>selection[2]||c<selection[1]||c>selection[3];
      }))}));return;
    }
    if(navigate(e,safe(end)))return;
    if(e.key.length===1&&!e.isComposing){e.preventDefault();begin(selected,e.key);}
  }
  function paste(e){
    if(e.target!==viewport.current)return;
    e.preventDefault();
    const data=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
    patch(current=>{
      const next={...current.content};
      let width=current.cols;
      data.slice(0,maxGridRows-sr).forEach((line,i)=>line.split('\t').slice(0,allColumns.length-sc).forEach((value,j)=>{
        const key=addressAt(sr+i,sc+j);if(value)next[key]=value;else delete next[key];
        width=Math.max(width,sc+j+1);
      }));
      return {...current,content:next,cols:width,rows:Math.max(current.rows,Math.min(maxGridRows,sr+data.length))};
    });
  }
  function fill(from,to){
    if(!to||from===to)return;
    const [r,c]=cellParts(from);
    const orig=content[from]??'',style=formatting[from];
    patch(current=>{
      const next={...current.content},nextFormatting={...current.formatting};
      for(const dest of addresses(rangeBox(from,to))){
        const [dr,dc]=cellParts(dest);
        if(orig)next[dest]=style?.numFormat==='Plain Text Lock'?orig:rewriteReferences(orig,([ar,ac],absCol,absRow)=>[ar+(absRow?0:dr-r),ac+(absCol?0:dc-c)]);
        else delete next[dest];
        if(style)nextFormatting[dest]={...style};
      }
      return {...current,content:next,formatting:nextFormatting};
    });
  }
  function dragMove(e){
    if(resize.current){
      const data=resize.current;
      const position=data.axis===0?e.clientY:e.clientX;
      data.size=Math.round(Math.max(18,Math.min(600,data.base+position-data.start)));
      setResizing({...data});return;
    }
    if(!gesture.current||!e.buttons&&e.pointerType==='mouse')return;
    const address=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]')?.dataset.cell;
    if(address&&address!==gesture.current.target){if(!viewport.current.hasPointerCapture(e.pointerId)&&e.buttons)viewport.current.setPointerCapture(e.pointerId);gesture.current.target=address;setEnd(address);}
  }
  function dragEnd(e){
    if(resize.current){
      const {axis,index,size}=resize.current,field=axis===0?'rowHeights':'colWidths';
      resize.current=null;setResizing(null);
      if(e.type==='pointerup'&&size)patch(current=>({...current,[field]:{...current[field],[index]:size}}));
    }
    const active=gesture.current;
    gesture.current=null;
    if(e.type==='pointerup'&&active?.fill)fill(active.from,active.target);
  }
  function startResize(e,axis,index,base){
    e.preventDefault();e.stopPropagation();
    resize.current={axis,index,base,start:axis===0?e.clientY:e.clientX,size:base};
    viewport.current.setPointerCapture(e.pointerId);
  }
  function switchSheet(id){setAnchor('A1');setEnd('A1');setEdit(null);setMenu(null);changeSheets(all=>all,id);viewport.current.scrollTo(0,0);}
  function addSheet(copy=false){
    const next=copy?{...sheet,id:crypto.randomUUID(),name:sheet.name+' copy'}:makeSheet('Sheet '+(sheets.length+1));
    changeSheets(all=>[...all,next],next.id);setAnchor('A1');setEnd('A1');
  }
  function removeSheet(){
    if(sheets.length<2)return;
    changeSheets(all=>all.filter(item=>item.id!==sheet.id),sheets.find(item=>item.id!==sheet.id).id);
  }
  function sort(col,numeric,descending){
    patch(current=>{
      const order=Array.from({length:rows-1},(_,i)=>i+1);
      order.sort((a,b)=>{
        const x=values(addressAt(a,col)),y=values(addressAt(b,col));
        if(x===''||y==='')return x===y?0:x===''?1:-1;
        return (numeric&&number(x)&&number(y)?Number(x)-Number(y):String(x).localeCompare(String(y),undefined,{numeric}))* (descending?-1:1);
      });
      const index=new Map(order.map((r,i)=>[r,i+1]));
      const move=(map,formulas)=>Object.fromEntries(Object.entries(map).map(([key,v])=>{
        const [r,c]=cellParts(key),to=index.get(r)??r;
        return [addressAt(to,c),formulas&&formatting[key]?.numFormat!=='Plain Text Lock'?rewriteReferences(v,([ar,ac],_,abs)=>[abs?ar:ar+to-r,ac]):v];
      }));
      return {...current,content:move(current.content,true),formatting:move(current.formatting,false)};
    });
  }
  function styleFor(address,r,c,v){
    const fmt=formatting[address]??{};
    let fill=fmt.fill;
    for(const rule of sheet.rules??[]){
      const [r1,c1,r2,c2]=rule.box;
      if(r<r1||r>r2||c<c1||c>c2)continue;
      const matches=rule.op==='Contains'?String(v).toLowerCase().includes(rule.value.toLowerCase()):rule.op==='='?String(v)===rule.value:rule.op==='>'?number(v)&&Number(v)>Number(rule.value):number(v)&&Number(v)<Number(rule.value);
      if(rule.op==='Color Scale'&&number(v)){
        const data=Object.keys(content).filter(key=>{const [a,b]=cellParts(key);return a>=r1&&a<=r2&&b>=c1&&b<=c2;}).map(values).filter(number).map(Number);
        const lo=Math.min(...data),hi=Math.max(...data);
        fill='hsl(151 47% '+(92-37*(Number(v)-lo)/(hi-lo||1))+'%)';
      }else if(matches)fill=rule.color;
    }
    return {...textStyle(fmt),textAlign:fmt.align??(fmt.numFormat!=='Plain Text Lock'&&number(v)?'right':'left'),
      backgroundColor:fill,alignItems:fmt.vertical==='top'?'flex-start':fmt.vertical==='bottom'?'flex-end':'center',
      whiteSpace:fmt.wrap?'pre-wrap':'nowrap',borderColor:fmt.border&&fmt.border!=='None'?'#73889c':undefined,
      borderStyle:fmt.border&&fmt.border!=='None'?'solid':undefined,
      borderWidth:fmt.border==='Bottom'?'0 0 1px':fmt.border&&fmt.border!=='None'?'1px':undefined};
  }
  const formulaToken=/^=.*?([A-Z_]+)$/i.exec(draft)?.[1]?.toUpperCase();
  const hints=formulaToken&&selectedStyle.numFormat!=='Plain Text Lock'?Object.entries(formulaHints).filter(([name])=>name.startsWith(formulaToken)).slice(0,6):[];
  function useHint(name){
    if(!name||!formulaToken)return;
    setDraft(draft.slice(0,-formulaToken.length)+name+'(');setHintIndex(0);
  }
  function formulaKeys(e){
    if(hints?.length&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();setHintIndex(i=>(i+(e.key==='ArrowDown'?1:-1)+hints.length)%hints.length);return true;
    }
    if(hints?.length&&e.key==='Tab'&&!e.shiftKey){
      e.preventDefault();useHint(hints[Math.min(hintIndex,hints.length-1)][0]);return true;
    }
    return false;
  }
  const cases=menu?Array.from(new Set(Array.from({length:rows-1},(_,i)=>String(values(addressAt(i+1,menu.col)))))).sort():[];
  const filter=menu?sheet.filters?.[menu.col]??{}:{};
  function filterPatch(changes){patch(current=>({...current,filters:{...current.filters,[menu.col]:{...current.filters?.[menu.col],...changes}}}));}
  const available=[...new Set(sheets.map(item=>item.group??''))];
  return <>
    <InspectorPanel label="Grids inspector" title={tab} compactTabs={inspectorTabs}>
      {tab==='Cell'&&<><GridDisclosure title="Style"><Formatting value={selectedStyle} onChange={format} showAlignment={false} compactFontRow/>
        <SwatchGrid label="Cell fill" colors={colors} value={selectedStyle.fill} onChange={fill=>format({fill})}/>
        <label>Borders <select aria-label="Borders" value={selectedStyle.border??'None'} onChange={e=>{
          if(e.target.value!=='Outer'){format({border:e.target.value,edges:undefined});return;}
          patch(current=>{
            const next={...current.formatting};
            const [r1,c1,r2,c2]=selection;
            if(rangeSize>100000)return current;
            for(const key of addresses(selection)){const [r,c]=cellParts(key);next[key]={...next[key],border:'Outer',edges:[r===r1,c===c2,r===r2,c===c1]};}
            return {...current,formatting:next};
          });
        }}>{['None','All','Outer','Bottom'].map(v=><option key={v}>{v}</option>)}</select></label>
        <IconSegments label="Horizontal alignment" value={selectedStyle.align??(selectedStyle.numFormat!=='Plain Text Lock'&&number(values(selected))?'right':'left')}
          options={[['left','Left','format_align_left'],['center','Center','format_align_center'],['right','Right','format_align_right'],['justify','Justify','format_align_justify']]} onChange={align=>format({align})}/>
        <IconSegments label="Vertical alignment" value={selectedStyle.vertical??'middle'}
          options={[['top','Top','vertical_align_top'],['middle','Middle','vertical_align_center'],['bottom','Bottom','vertical_align_bottom']]} onChange={vertical=>format({vertical})}/>
        <Switch label="Wrap text" checked={Boolean(selectedStyle.wrap)} onChange={wrap=>format({wrap})}/>
      </GridDisclosure><GridDisclosure title="Number"><label>Number format <select aria-label="Number format" value={selectedStyle.numFormat??'Auto'} onChange={e=>format({numFormat:e.target.value})}>{formats.map(v=><option key={v}>{v}</option>)}</select></label>
      <Stepper label="Decimals" min={0} max={10} value={selectedStyle.decimals??2} onChange={decimals=>format({decimals})}/></GridDisclosure></>}
      {tab==='Sheet'&&<><Appearance value={file.appearance} onChange={appearance=>onChange({appearance})}/>
      <GridDisclosure title="Sheet layout"><Segments label="Density" value={sheet.density??'Cozy'} options={Object.entries(defaults).map(([name,height])=>[name,name+' '+height])} onChange={density=>patch({density})}/>
        <Switch label="Freeze header" checked={Boolean(sheet.freezeRows)} onChange={value=>patch({freezeRows:value?1:0})}/>
        <Switch label="Freeze first column" checked={Boolean(sheet.freezeCols)} onChange={value=>patch({freezeCols:value?1:0})}/>
        <div className="sky-create-actions"><Button onClick={()=>patch({freezeRows:sr,freezeCols:sc})}>Freeze to active cell</Button><Button onClick={()=>patch({freezeRows:0,freezeCols:0})}>Unfreeze panes</Button></div>
        <div className="sky-create-actions">
        {[['Insert row',0,sr,1],['Delete row',0,sr,-1],['Insert column',1,sc,1],['Delete column',1,sc,-1]].map(([label,axis,index,delta])=><Button key={label} onClick={()=>patch(current=>structure(current,axis,index,delta))}>{label}</Button>)}</div>
        <div className="sky-create-actions"><Button onClick={()=>patch({rows:Math.min(maxGridRows,rows+10)})}>+ Add Rows</Button><Button onClick={()=>patch({cols:Math.min(allColumns.length,cols+1)})}>+ Add Column</Button></div>
        <Precision label="Column width" min={24} max={600} value={sheet.colWidths?.[sc]??110} onChange={width=>patch(current=>({...current,colWidths:{...current.colWidths,[sc]:width}}))}/>
        <Precision label="Row height" min={18} max={600} value={sheet.rowHeights?.[sr]??density} onChange={height=>patch(current=>({...current,rowHeights:{...current.rowHeights,[sr]:height}}))}/>
      </GridDisclosure><GridDisclosure title="Sheet tabs"><Button onClick={()=>addSheet()}>Add sheet</Button>
        <label>Rename sheet <input key={sheet.id+sheet.name} defaultValue={sheet.name} maxLength={60} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==sheet.name)patch({name});}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>
        <label>Tab color <input type="color" value={sheet.color??'#8fe0b5'} onChange={e=>patch({color:e.target.value})}/></label>
        <label>Tab group <input key={sheet.id} defaultValue={sheet.group??''} maxLength={50} onBlur={e=>patch({group:e.target.value.trim()})}/></label>
        <div className="sky-create-actions"><Button onClick={()=>addSheet(true)}>Duplicate sheet</Button><Button disabled={sheets.length<2} onClick={removeSheet}>Delete sheet</Button></div>
        <Button onClick={()=>csv.current.click()}>Import CSV</Button><input ref={csv} hidden type="file" accept=".csv,text/csv" onChange={async e=>{
          const f=e.target.files[0];e.target.value='';if(!f)return;
          try{if(f.size>4*1024*1024)throw Error('CSV exceeds 4 MB.');const parsed=parseCSV(await f.text(),f.name.replace(/\.csv$/i,''));const newSheet={...currentSheet(parsed),name:parsed.title};changeSheets(all=>[...all,newSheet],newSheet.id,{origin:'import'});setAnchor('A1');setEnd('A1');setError('');}
          catch(err){setError(err.message);}
        }}/>
      </GridDisclosure></>}
      {tab==='Data'&&<><GridDisclosure title="Navigation"><form onSubmit={e=>{e.preventDefault();const key=rangeInput.toUpperCase().trim();const part=cellParts(key);if(part&&part[0]<rows&&part[1]<cols){select(key);reveal(key);}else setError('Address is outside this sheet.');}}><input aria-label="Cell address" value={rangeInput} onChange={e=>setRangeInput(e.target.value)} placeholder="A1"/><Button type="submit">Go to cell</Button></form></GridDisclosure>
        <GridDisclosure title="Conditional formatting"><label>Condition <select aria-label="Condition" value={condition.op} onChange={e=>setCondition({...condition,op:e.target.value})}>{ops.map(v=><option key={v}>{v}</option>)}</select></label>
        {condition.op!=='Color Scale'&&<><label>Value <input value={condition.value} onChange={e=>setCondition({...condition,value:e.target.value})}/></label><input aria-label="Rule color" type="color" value={condition.color} onChange={e=>setCondition({...condition,color:e.target.value})}/></>}
        <Button onClick={()=>patch(current=>({...current,rules:[...(current.rules??[]),{...condition,box:selection,id:crypto.randomUUID()}]}))}>Add conditional rule</Button>
        {(sheet.rules??[]).map(rule=><div key={rule.id}>{addressAt(...rule.box.slice(0,2))}–{addressAt(...rule.box.slice(2))} {rule.op} {rule.value} <IconButton compact icon="close" label="Remove rule" onClick={()=>patch({rules:sheet.rules.filter(x=>x.id!==rule.id)})}/></div>)}
        </GridDisclosure><GridDisclosure title="Analyze & reuse"><SummarizeGrid file={file}/><GridDeck file={file}/></GridDisclosure></>}
      {error&&<p role="alert">{error}</p>}
    </InspectorPanel>
    <div className="grid-formula"><output aria-label="Active cell">{selected}{selected!==safe(end)?':'+safe(end):''}</output><label><span className="grid-fx" aria-hidden="true">fx</span><input aria-label="Formula bar" value={edit===selected?draft:content[selected]??''} onChange={e=>{setBar(true);setDraft(e.target.value);setEdit(selected);}} onBlur={e=>{if(!e.relatedTarget?.closest('.grid-hints'))finish();}} onKeyDown={e=>{if(formulaKeys(e))return;if(e.key==='Enter'){e.preventDefault();finish();select(selected);}if(e.key==='Escape'){finish(false);select(selected);}}}/></label></div>
    <div ref={viewport} className="grid-viewport" data-appearance={file.appearance??'light'} role="grid" aria-label="Spreadsheet" aria-rowcount={rows} aria-colcount={cols} aria-activedescendant={'cell-'+selected} tabIndex={0}
      onKeyDown={key} onPaste={paste} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} onLostPointerCapture={e=>{if(e.target===viewport.current)dragEnd(e);}}>
      <div className="grid-plane" style={{width:rowHeader+colPos.at(-1),height:colHeader+rowPos.at(-1)}}>
        <div className="grid-head grid-corner" style={{left:scroll.left,top:scroll.top,width:rowHeader,height:colHeader}}/>
        {viewCols.map(c=><div className="grid-head grid-col" role="columnheader" key={'h'+c} style={{left:rowHeader+colPos[c]+(c<frozenCols?scroll.left:0),top:scroll.top,width:colPos[c+1]-colPos[c],height:colHeader,zIndex:c<frozenCols?7:5}}>
          <span>{allColumns[c]}</span><Button tone="ghost" className="grid-filter-trigger" aria-expanded={menu?.col===c} data-filtered={Boolean(sheet.filters?.[c]?.query||sheet.filters?.[c]?.hidden?.length)} aria-label={'Sort or filter '+allColumns[c]} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setFilterSearch('');setMenu({col:c,left:Math.min(r.left,window.innerWidth-255),top:r.bottom});}}><Icon name="down" size={14}/></Button>
          <span className="grid-col-resize" onPointerDown={e=>startResize(e,1,c,colPos[c+1]-colPos[c])}/></div>)}
        {viewRows.map(i=>{
          const r=shown[i];
          return <div role="row" key={r} className="grid-row">
            <div className="grid-head grid-row-head" role="rowheader" style={{left:scroll.left,top:colHeader+rowPos[i]+(i<frozenRows?scroll.top:0),width:rowHeader,height:rowSizes[i],zIndex:i<frozenRows?7:5}}>{r+1}
              <span className="grid-row-resize" onPointerDown={e=>startResize(e,0,r,rowSizes[i])}/></div>
            {viewCols.map(c=>{
              const address=addressAt(r,c),value=values(address),fmt=formatting[address]??{};
              const inRange=r>=selection[0]&&r<=selection[2]&&c>=selection[1]&&c<=selection[3];
              const style=styleFor(address,r,c,value);
              if(fmt.border==='Outer'&&fmt.edges)style.borderWidth=fmt.edges.map(v=>v?'1px':'0').join(' ');
              return <div id={'cell-'+address} data-cell={address} data-active={address===selected} role="gridcell" aria-label={address} aria-selected={inRange} key={address} className="grid-cell"
                style={{left:rowHeader+colPos[c]+(c<frozenCols?scroll.left:0),top:colHeader+rowPos[i]+(i<frozenRows?scroll.top:0),width:colPos[c+1]-colPos[c],height:rowSizes[i],zIndex:(i<frozenRows?2:0)+(c<frozenCols?1:0),...style}}
                onPointerDown={e=>{if(e.button!==0||e.target.closest('input,button'))return;select(address,e.shiftKey,false);viewport.current?.focus({preventScroll:true});gesture.current={from:address,target:address};}}
                onDoubleClick={e=>{if(!e.target.closest('button,input'))begin(address);}}>
                {edit===address&&!bar&&<input ref={input} aria-label={'Edit '+address} value={draft} onChange={e=>setDraft(e.target.value)}
                  onBlur={e=>{if(!e.relatedTarget?.closest('.grid-hints'))finish();}} onKeyDown={e=>{if(formulaKeys(e))return;if(e.key==='Escape'){finish(false);select(address);}else if(['Enter','Tab'].includes(e.key)){finish();navigate(e,address);}}}/>}
                {(edit!==address||bar)&&(typeof value==='object'?<Spark {...value}/>:<span>{formattedValue(value,fmt)}</span>)}
                {address===selected&&!edit&&<button type="button" className="grid-fill" aria-label="Fill handle" onPointerDown={e=>{e.stopPropagation();gesture.current={from:address,fill:true};viewport.current.setPointerCapture(e.pointerId);}}/>}
              </div>;
            })}
          </div>;
        })}
      </div>
    </div>
    {hints?.length>0&&<div className="grid-hints" aria-label="Formula suggestions">{hints.map(([name,syntax],index)=><Button key={name} aria-pressed={index===hintIndex} onMouseDown={e=>e.preventDefault()} onClick={()=>{useHint(name);input.current?.focus();}}>{name}({syntax})</Button>)}</div>}
    {menu&&<div className="grid-column-menu" style={{left:Math.max(0,menu.left),top:menu.top}} role="dialog" aria-label="Column sort and filter">
      <Button onClick={()=>setMenu(null)}>Close</Button><Button onClick={()=>sort(menu.col,false,false)}>Sort A→Z</Button><Button onClick={()=>sort(menu.col,false,true)}>Sort Z→A</Button>
      <Button onClick={()=>sort(menu.col,true,false)}>Numeric ↑</Button><Button onClick={()=>sort(menu.col,true,true)}>Numeric ↓</Button>
      <label>Search filter <input value={filter.query??''} onChange={e=>filterPatch({query:e.target.value})}/></label>
      <label>Find values <input value={filterSearch} onChange={e=>setFilterSearch(e.target.value)}/></label>
      <Button onClick={()=>filterPatch({query:'',hidden:[]})}>Clear filter</Button>
      {cases.filter(value=>value.toLowerCase().includes(filterSearch.toLowerCase())).map(value=><label key={value}><input type="checkbox" checked={!(filter.hidden??[]).includes(value)} onChange={e=>filterPatch({hidden:e.target.checked?(filter.hidden??[]).filter(v=>v!==value):[...(filter.hidden??[]),value]})}/>{value||'(Blank)'}</label>)}
      </div>}
    <div className="grid-sheet-tabs" aria-label="Sheets">
      {available.map(group=><React.Fragment key={group}>{group&&<Button aria-expanded={!groupFold[group]} onClick={()=>setGroupFold({...groupFold,[group]:!groupFold[group]})}><Icon name={groupFold[group]?'chevron':'down'} size={13}/> {group}</Button>}
        {!groupFold[group]&&sheets.filter(item=>(item.group??'')===group).map(item=><Button key={item.id} aria-current={item.id===sheet.id?'page':undefined} onClick={()=>switchSheet(item.id)}><i style={{background:item.color??'#8fe0b5'}}/>{item.name}</Button>)}</React.Fragment>)}
      <IconButton compact icon="plus" label="Add sheet" onClick={()=>addSheet()}/>
    </div>
    <footer className="grid-status"><span>Count {used.length}</span><span>Sum {totals.toLocaleString()}</span><span>Avg {nums.length?(totals/nums.length).toLocaleString():'—'}</span></footer>
  </>;
}

