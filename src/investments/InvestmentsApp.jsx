import { useEffect, useState } from 'react';
import { LayoutDashboard, ReceiptText, Banknote, Repeat, PiggyBank, ChartNoAxesCombined, ArrowLeftRight, Info, Settings as SettingsIcon, Sun, Moon, LogOut, Wallet, Menu } from 'lucide-react';
import FluidWallpaper from '../components/wallpaper/FluidWallpaper';
import Dashboard from './Dashboard';
import Settings from './Settings';
import { Budget, Modal, RecordForm, Records } from './Records';
import { Reports, Converter, About } from './Tools';
import { download, loadSpreadsheet } from './backup';
import { KEYS, DEFAULT_SETTINGS, emptyData, normalizeData, normalizeSettings, parseBackup, readStore, writeStore } from './model';
import './investments.css';

const VIEWS=[['dashboard','Dashboard',LayoutDashboard,'#3b82f6'],['investments','Expenses',ReceiptText,'#ec4899'],['income','Income',Banknote,'#10b981'],['subscriptions','Subscriptions',Repeat,'#f97316'],['budget','Budget',PiggyBank,'#a855f7'],['reports','Reports',ChartNoAxesCombined,'#6366f1'],['converter','Converter',ArrowLeftRight,'#94a3b8'],['about','About',Info,'#94a3b8'],['settings','Settings',SettingsIcon,'#94a3b8']];
function viewFromHash(){const value=location.hash.slice(1);return VIEWS.some(v=>v[0]===value)?value:'dashboard';}
const MOBILE_PRIMARY=['dashboard','investments','reports'];
export default function InvestmentsApp(){
  const [initial]=useState(()=>{try{return {...readStore(localStorage),error:null,welcome:localStorage.getItem(KEYS.welcome)!=='true'};}catch(error){return{data:emptyData(),settings:normalizeSettings(),error:error.message,welcome:false};}});
  const [store,setStore]=useState({data:initial.data,settings:initial.settings});
  const [loadError]=useState(initial.error);
  const [welcome,setWelcome]=useState(initial.welcome);
  const [view,setView]=useState(viewFromHash);
  const [moreOpen,setMoreOpen]=useState(false);
  useEffect(()=>{const query=window.matchMedia('(max-width:560px)');const closeOnDesktop=()=>{if(!query.matches)setMoreOpen(false);};query.addEventListener('change',closeOnDesktop);return()=>query.removeEventListener('change',closeOnDesktop);},[]);
  const [systemDark,setSystemDark]=useState(()=>window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [editor,setEditor]=useState(null),[confirmation,setConfirmation]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const {data,settings}=store;
  const dark=settings.theme==='dark'||settings.theme==='system'&&systemDark;
  useEffect(()=>{const query=window.matchMedia('(prefers-color-scheme: dark)');const update=()=>setSystemDark(query.matches);query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
  useEffect(()=>{const change=()=>{setView(viewFromHash());setMoreOpen(false);};window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[]);
  useEffect(()=>{document.title=`Investments 2.1 · ${VIEWS.find(v=>v[0]===view)[1]}`;},[view]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6500);return()=>clearTimeout(timer);},[notice]);
  function commit(next){
    if(loadError){setNotice('Saved data could not be loaded; no changes were written.');return false;}
    try{writeStore(localStorage,next);setStore(next);return true;}catch{setNotice('Could not save to browser storage. Export a backup and check available storage.');return false;}
  }
  function update(key,value){return commit({...store,settings:normalizeSettings({...settings,[key]:value})});}
  function saveRecord(values){
    const {collection,item}=editor;
    const next=structuredClone(data);
    if(collection==='funds'){
      const target=next.budgetGoals.find(g=>g.id===item.id);if(!target)return false;
      target.transactions=[...(target.transactions||[]),{id:crypto.randomUUID(),amount:values.amount,date:new Date().toISOString()}];
    }else if(item?.id){next[collection]=next[collection].map(row=>row.id===item.id?{...row,...values}:row);}
    else next[collection].push({...values,id:crypto.randomUUID(),...(collection==='budgetGoals'?{transactions:[]}: {})});
    const preferences=collection==='investments'?normalizeSettings({...settings,lastExpenseCategory:values.category}):settings;
    const ok=commit({...store,data:next,settings:preferences});if(ok)setNotice('Saved successfully.');return ok;
  }
  function askDelete(collection,item){setConfirmation({title:`Delete ${item.name}?`,description:'This record will be removed from Investments 2.1.',action:()=>commit({...store,data:{...data,[collection]:data[collection].filter(row=>row.id!==item.id)}})});}
  async function exportBackup(type){
    if(busy)return;setBusy(true);
    try{
      if(type==='xlsx'){
        const XLSX=await loadSpreadsheet();const book=XLSX.utils.book_new();
        for(const [key,name] of [['investments','Expenses'],['income','Income'],['subscriptions','Subscriptions']])XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(data[key]),name);
        XLSX.writeFile(book,'investments_data.xlsx');
      }else download(JSON.stringify(store,null,2),`investments_backup.${type}`,type==='db'?'text/plain':'application/json');
      setNotice('Backup export prepared.');
    }catch(error){setNotice(error.message);}finally{setBusy(false);}
  }
  async function importBackup(file){
    try{const next=parseBackup(await file.text(),store);setConfirmation({title:'Import this backup?',description:'This replaces your Investments 2.1 records and preferences. Export a backup first if you want to keep the current data.',action:()=>{const ok=commit(next);if(ok)setNotice('Backup imported.');return ok;}});}catch(error){setNotice(`Import rejected: ${error.message}`);}
  }
  const edit=(collection,item)=>setEditor({collection,item});
  const minimal=settings.bgTheme==='theme-minimal';
  const style={ '--inv-radius':{standard:'16px',modern:'32px',pill:'48px'}[settings.cardRadius], '--inv-blur':minimal?'0px':{low:'10px',medium:'20px',high:'35px'}[settings.glassStrength], '--inv-glass-alpha':minimal?'.96':{low:'.35',medium:'.65',high:'.85'}[settings.glassStrength], '--inv-font':{'font-sans':'"Plus Jakarta Sans", sans-serif','font-serif':'Merriweather, serif','font-mono':'"Space Mono", monospace'}[settings.fontTheme] };
  if(loadError)return <div className="investments-app" data-theme="dark" style={style}><main className="inv-load-error"><h1>Your saved records need attention</h1><p>Investments could not read the existing 2.1 data: {loadError}</p><p>Nothing has been overwritten. Download the original stored values before attempting recovery.</p><button onClick={()=>{try{download(JSON.stringify(Object.fromEntries(Object.values(KEYS).map(key=>[key,localStorage.getItem(key)])),null,2),'investments-recovery.json');}catch(error){setNotice(error.message);}}}>Download recovery copy</button><button onClick={()=>location.reload()}>Retry</button><a href="/">Return to portfolio</a>{notice&&<p role="alert">{notice}</p>}</main></div>;
  return <div className="investments-app" data-theme={dark?'dark':'light'} data-minimal={minimal} style={style}>
    <FluidWallpaper theme={settings.bgTheme.replace('theme-','')} appearance={dark?'dark':'light'} quality={settings.wallpaperQuality} speed={settings.animSpeed}/>
    <aside className="inv-sidebar" aria-label="Investments navigation"><nav>{VIEWS.map(([id,label,Icon,color],index)=><a key={id} href={`#${id}`} aria-current={view===id?'page':undefined} title={label} style={{'--nav-accent':color}} className={index===6?'inv-nav-secondary':''}><Icon size={22} aria-hidden="true"/><span>{label}</span></a>)}</nav></aside>
    <nav className="inv-mobile-nav" aria-label="Investments navigation">
      {VIEWS.filter(([id])=>MOBILE_PRIMARY.includes(id)).map(([id,label,Icon])=><a key={id} href={`#${id}`} aria-current={view===id?'page':undefined}><Icon size={22} aria-hidden="true"/><span>{id==='dashboard'?'Home':label}</span></a>)}
      <button type="button" onClick={()=>setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen} data-active={!MOBILE_PRIMARY.includes(view)}><Menu size={22} aria-hidden="true"/><span>More</span></button>
    </nav>
    {moreOpen&&<Modal title="More" onClose={()=>setMoreOpen(false)}><nav className="inv-more-links" aria-label="More pages">{VIEWS.filter(([id])=>!MOBILE_PRIMARY.includes(id)).map(([id,label,Icon,color])=><a key={id} href={`#${id}`} aria-current={view===id?'page':undefined} onClick={()=>setMoreOpen(false)}><Icon size={22} color={color} aria-hidden="true"/><span>{label}</span></a>)}</nav></Modal>}
    <div className="inv-shell"><header className="inv-header"><h1>{VIEWS.find(v=>v[0]===view)[1]}</h1><div className="inv-header-pill"><span className="inv-wordmark">Investments</span><button className="inv-icon-button" aria-label={`Switch to ${dark?'light':'dark'} appearance`} onClick={()=>update('theme',dark?'light':'dark')}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button><a href="/" className="inv-icon-button" aria-label="Exit to portfolio"><LogOut size={20}/></a></div></header>
    <main className="inv-content" key={view}>
      {view==='dashboard'&&<Dashboard data={data} settings={settings} onEdit={edit} update={update}/>}
      {['investments','income','subscriptions'].includes(view)&&<Records collection={view} data={data} settings={settings} onEdit={edit} onDelete={askDelete}/>}
      {view==='budget'&&<Budget data={data} settings={settings} onEdit={edit} onDelete={askDelete}/>}
      {view==='reports'&&<Reports data={data} settings={settings}/>}
      {view==='converter'&&<Converter settings={settings}/>}
      {view==='about'&&<About/>}
      {view==='settings'&&<Settings data={data} settings={settings} dark={dark} update={update}
        onCategoryAdd={name=>{name=name.trim();if(!name)return false;if(data.categories.some(c=>c.name.toLowerCase()===name.toLowerCase())){setNotice('That category already exists.');return false;}return commit({...store,data:{...data,categories:[...data.categories,{id:crypto.randomUUID(),name}]}});}}
        onCategoryDelete={category=>setConfirmation({title:`Delete ${category.name}?`,description:'Existing expenses in this category will be moved to General.',action:()=>commit({...store,data:normalizeData({...data,categories:data.categories.filter(c=>c.id!==category.id),investments:data.investments.map(item=>item.category===category.id?{...item,category:'general'}:item)})})})}
        onExport={exportBackup} onImport={importBackup} onReset={()=>setConfirmation({title:'Reset all Investments 2.1 data?',description:'All 2.1 records and preferences will be cleared. Export a backup first. Investments 2.0 is not affected.',action:()=>{const ok=commit({data:emptyData(),settings:normalizeSettings(DEFAULT_SETTINGS)});if(ok)setNotice('Investments 2.1 reset.');return ok;}})}/>}
    </main></div>
    {editor&&<RecordForm collection={editor.collection} item={editor.item} categories={data.categories} onSave={saveRecord} onClose={()=>setEditor(null)}/>}
    {confirmation&&<Modal title={confirmation.title} onClose={()=>setConfirmation(null)}><p>{confirmation.description}</p><div className="inv-actions"><button onClick={()=>setConfirmation(null)} autoFocus>Cancel</button><button className="inv-primary" onClick={()=>{if(confirmation.action()!==false)setConfirmation(null);}}>Confirm</button></div></Modal>}
    {welcome&&<Modal title="Welcome to Investments" onClose={()=>{setWelcome(false);try{localStorage.setItem(KEYS.welcome,'true');}catch{/* No financial records changed. */}}}><Wallet size={40} color="#10b981"/><p>Your records are saved in this browser. Clearing browser data can remove them, so export regular backups.</p><p>Investments 2.1 keeps the data from the previous 2.1 page. Version 2.0 remains separate.</p><button className="inv-primary" onClick={()=>{try{localStorage.setItem(KEYS.welcome,'true');}catch{/* No financial records changed. */}setWelcome(false);}}>Get started</button></Modal>}
    {(notice||busy)&&<div className="inv-toast" role="status">{busy?'Preparing export…':notice}</div>}
  </div>;
}
