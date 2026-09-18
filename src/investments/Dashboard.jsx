import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { GripVertical, Plus, SlidersHorizontal, Check } from 'lucide-react';
import { MiniChart, Breakdown } from './Charts';
import { money, sum, recurring, PALETTES, today, day } from './model';
import { TILE_NAMES, normalizeLayout, moveTile, billingSummary, SUMMARY_TILES, snapWidgetDimensions, widgetPixels, widgetHeightPixels } from './dashboard-model';
import { Modal } from './Records';
import './dashboard.css';

export default function Dashboard({data,settings,onEdit,update}) {
  const [editing,setEditing]=useState(false),[announcement,setAnnouncement]=useState(''),[preview,setPreview]=useState(null),[floating,setFloating]=useState(null);
  const dragged=useRef(null);
  const tileRefs=useRef({});
  const gridRef=useRef(null);
  const [grid,setGrid]=useState({half:100,gap:16,columns:8});
  const [outline,setOutline]=useState(null),[expanded,setExpanded]=useState(null);
  useEffect(()=>{
    const element=gridRef.current;
    const measure=()=>{const style=getComputedStyle(element),columns=style.gridTemplateColumns.split(' ').length,gap=parseFloat(style.columnGap)||16;setGrid({columns,gap,half:(element.clientWidth-gap*(columns-1))/columns});};
    measure();const observer=new ResizeObserver(measure);observer.observe(element);
    return()=>observer.disconnect();
  },[]);
  const shownWidth=id=>Math.min(layout.dimensions[id].width,grid.columns/2);
  const shownHeight=id=>widgetHeightPixels(layout.dimensions[id].height,grid.half,grid.gap);
  const reducedMotion=useReducedMotion();
  const date=today(),year=date.slice(0,4),savedLayout=normalizeLayout(settings.dashboardLayout),layout=preview||savedLayout;
  const visible=layout.order.filter(id=>settings.visibleCharts[id]!==false);
  const billing=billingSummary(data.subscriptions,date);
  const totalIncome=sum(data.income),totalExpenses=sum(data.investments);
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const totals=(rows,key)=>months.map((_,i)=>rows.filter(row=>row[key]?.slice(0,7)===`${year}-${String(i+1).padStart(2,'0')}`).reduce((n,row)=>n+Number(row.amount),0));
  const income=totals(data.income,'dateReceived'),expenses=totals(data.investments,'purchaseDate');
  const sources=Object.entries(data.income.reduce((acc,item)=>({...acc,[item.name]:(Object.hasOwn(acc,item.name)?acc[item.name]:0)+Number(item.amount)}),{})).map(([name,amount])=>({name,amount}));
  const changeLayout=(next,message)=>{const saved=update('dashboardLayout',next);setAnnouncement(saved===false?'Layout could not be saved.':message);};
  function endDrag(commit=false) {
    const drag=dragged.current;
    if(commit&&drag?.moved){if(drag.resizing&&drag.next)changeLayout({...savedLayout,dimensions:{...savedLayout.dimensions,[drag.id]:drag.next}},'Widget size saved.');else if(preview)changeLayout(preview,'Widget position saved.');}
    dragged.current=null;setPreview(null);setFloating(null);setOutline(null);
  }
  function startDrag(event,id) {
    if(!editing||event.button!==0||event.target.closest('button,select,input,a,summary,label'))return;
    const rect=event.currentTarget.getBoundingClientRect();
    dragged.current={id,x:event.clientX,y:event.clientY,offsetX:event.clientX-rect.left,offsetY:event.clientY-rect.top,width:rect.width,height:rect.height,moved:false};
    event.currentTarget.parentElement.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function startResize(event,id){
    if(!editing||event.button!==0)return;
    event.stopPropagation();event.preventDefault();event.currentTarget.focus({preventScroll:true});
    const rect=tileRefs.current[id].getBoundingClientRect();
    dragged.current={id,resizing:true,x:event.clientX,y:event.clientY,width:rect.width,height:rect.height,left:rect.left,top:rect.top,grid:{...grid},moved:false};
    gridRef.current.setPointerCapture(event.pointerId);
  }
  function resizeKey(event,id){
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    const next={...layout.dimensions[id]};
    if(event.key==='ArrowLeft'||event.key==='ArrowRight')next.width=Math.max(1,Math.min(3,grid.columns/2,shownWidth(id)+(event.key==='ArrowRight'?.5:-.5)));
    else next.height=Math.max(.5,Math.min(3,next.height+(event.key==='ArrowDown'?.5:-.5)));
    changeLayout({...layout,dimensions:{...layout.dimensions,[id]:next}},TILE_NAMES[id]+' resized.');
  }
  function dragMove(event) {
    const drag=dragged.current;if(!drag)return;
    if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
    drag.moved=true;
    if(drag.resizing){
      const {half,gap,columns}=drag.grid;
      drag.next=snapWidgetDimensions(drag.width+event.clientX-drag.x,drag.height+event.clientY-drag.y,half,gap,columns/2);
      setOutline({left:drag.left,top:drag.top,width:widgetPixels(drag.next.width,half,gap),height:widgetHeightPixels(drag.next.height,half,gap),label:drag.next.width+' × '+drag.next.height});
      return;
    }
    setFloating({...drag,left:event.clientX-drag.offsetX,top:event.clientY-drag.offsetY});
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-tile-id]')?.dataset.tileId;
    if(target&&target!==drag.id&&target!==drag.lastTarget){drag.lastTarget=target;setPreview(current=>moveTile(current||savedLayout,drag.id,target));}
    const scroller=event.currentTarget.closest('.inv-content');
    if(scroller){const r=scroller.getBoundingClientRect();if(event.clientY>r.bottom-50)scroller.scrollTop+=14;else if(event.clientY<r.top+50)scroller.scrollTop-=14;}
  }
  const contents={
    net:<><strong className="inv-stat-value" style={{color:'#60a5fa'}}>{money(totalIncome-totalExpenses,settings.currency)}</strong><small>Recorded income − expenses</small></>,
    spending:<><strong className="inv-stat-value" style={{color:'#f472b6'}}>{money(totalExpenses,settings.currency)}</strong><small>All-time expenses</small></>,
    earned:<><strong className="inv-stat-value" style={{color:'#34d399'}}>{money(totalIncome,settings.currency)}</strong><small>All-time income</small></>,
    recurring:<><strong className="inv-stat-value" style={{color:'#fb923c'}}>{money(recurring(data.subscriptions),settings.currency)}</strong><small>Monthly equivalent</small></>,
    upcoming:<><p className="inv-eyebrow">Today through the next 30 days</p><strong className="inv-large-number">{money(billing.total,settings.currency)}</strong><small className="inv-hint">Next entered charges only</small>
      {billing.upcoming.slice(0,3).map(item=><div className="inv-list-row" key={item.id}><span><strong>{item.name}</strong><small>{day(item.nextBillingDate,settings.dateFormat)}</small></span><button onClick={()=>onEdit('subscriptions',item)} aria-label={`Edit billing for ${item.name}`}>{money(item.amount,settings.currency)}</button></div>)}
      {!billing.upcoming.length&&<p className="inv-empty">No upcoming dates.</p>}
      {!!billing.missing&&<p className="inv-hint">{billing.missing} subscription(s) need a billing date.</p>}{!!billing.overdue&&<p className="inv-hint">{billing.overdue} billing date(s) have passed. Review them after renewal.</p>}
      <a href="#subscriptions">Manage subscriptions →</a></>,
    incomeVsExpense:<><p className="inv-eyebrow">{year} · recorded totals</p><MiniChart labels={months} series={[{name:'Income',values:income},{name:'Expenses',values:expenses}]} palette={PALETTES[settings.chartTheme]} currency={settings.currency}/></>,
    expenseBreakdown:<><p className="inv-eyebrow">This month · through today</p><Breakdown items={data.investments.filter(item=>item.purchaseDate?.slice(0,7)===date.slice(0,7)&&item.purchaseDate.slice(0,10)<=date)} settings={settings}/></>,
    savingsTrend:<><p className="inv-eyebrow">{year} · income minus spending</p><MiniChart type="line" labels={months} series={[{name:'Net savings',values:income.map((v,i)=>v-expenses[i])}]} palette={PALETTES[settings.chartTheme]} currency={settings.currency}/></>,
    incomeSources:<><p className="inv-eyebrow">All-time records</p><Breakdown items={sources} settings={settings}/></>,
    recent:<>{[...data.investments].sort((a,b)=>(b.purchaseDate||'').localeCompare(a.purchaseDate||'')).slice(0,5).map(item=><div className="inv-list-row" key={item.id}><span><strong>{item.name}</strong><small>{day(item.purchaseDate,settings.dateFormat)}</small></span><button onClick={()=>onEdit('investments',item)} aria-label={`Edit ${item.name}`}>{money(item.amount,settings.currency)}</button></div>)}{!data.investments.length&&<p className="inv-empty">Your latest recorded expenses will appear here.</p>}<a href="#investments">View expenses →</a></>,
  };
  return <>
    <div className="inv-dashboard-toolbar"><div className="inv-actions"><button className="inv-primary" onClick={()=>onEdit('investments',{category:settings.lastExpenseCategory||'general'})}><Plus size={18}/>Add expense</button><button onClick={()=>onEdit('income')}>Add income</button><button aria-pressed={editing} onClick={()=>{setEditing(!editing);endDrag();}}>{editing?<Check size={18}/>:<SlidersHorizontal size={18}/>} {editing?'Done':'Edit dashboard'}</button></div></div>
    {editing&&<div className="inv-layout-help"><p>Drag tiles to arrange; drag a corner to snap between sizes. Escape cancels.</p><button onClick={()=>changeLayout(normalizeLayout(), 'Default layout restored.')}>Reset layout</button></div>}
    <p className="inv-sr-only" role="status">{announcement}</p>
    <div ref={gridRef} className="inv-dashboard-grid" style={{gridAutoRows:1}} data-editing={editing} onPointerMove={dragMove} onPointerUp={()=>endDrag(true)} onPointerCancel={()=>endDrag()} onLostPointerCapture={()=>{if(dragged.current)endDrag();}} onKeyDown={event=>{if(event.key==='Escape')endDrag();}}>
      {visible.map((id)=>{const height=shownHeight(id);return <motion.section layout={!reducedMotion} transition={{layout:{duration:.18}}} key={id} ref={node=>{tileRefs.current[id]=node;}} tabIndex={-1} style={{gridColumn:`span ${shownWidth(id)*2}`,gridRow:`span ${Math.round(height+grid.gap)}`,height}} data-tile-id={id} data-compact={layout.dimensions[id].height===.5} className={`inv-panel inv-dashboard-tile ${layout.dimensions[id]?`inv-has-dimensions inv-cols-${layout.dimensions[id].width*2}`:''} inv-tile-${layout.sizes[id]} ${SUMMARY_TILES.includes(id)?'inv-summary-tile':''}`} aria-label={TILE_NAMES[id]} data-dragging={floating?.id===id} onPointerDown={event=>startDrag(event,id)}>
        <div className="inv-panel-heading"><h3>{TILE_NAMES[id]}</h3>{editing&&<GripVertical size={17}/>}</div>
        <div className="inv-widget-body">{contents[id]}</div>
        {!editing&&!SUMMARY_TILES.includes(id)&&<button className="inv-widget-details" onClick={()=>setExpanded(id)}>View details</button>}
        {editing&&<><span className="inv-size-label">{shownWidth(id)} × {layout.dimensions[id].height}</span><button className="inv-resize-corner" aria-label={`Resize ${TILE_NAMES[id]}`} title="Drag to resize; arrow keys also work" onPointerDown={event=>startResize(event,id)} onKeyDown={event=>resizeKey(event,id)}>◢</button></>}
      </motion.section>;})}
    </div>
    {expanded&&<Modal title={TILE_NAMES[expanded]} onClose={()=>setExpanded(null)}>{contents[expanded]}</Modal>}
    {outline&&<div className="inv-resize-outline" aria-hidden="true" style={{left:outline.left,top:outline.top,width:outline.width,height:outline.height}}><span>{outline.label}</span></div>}
    {floating&&<div aria-hidden="true" inert className="inv-panel inv-widget-floating" style={{left:floating.left,top:floating.top,width:floating.width,height:floating.height}}><div className="inv-panel-heading"><h3>{TILE_NAMES[floating.id]}</h3><GripVertical size={17}/></div><div className="inv-widget-body">{contents[floating.id]}</div></div>}
  </>;
}
