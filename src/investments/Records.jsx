import { useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { Panel } from './Charts';
import { day, money, today } from './model';
import { validBillingDate } from './dashboard-model';

const NAMES = { investments:'Expense', income:'Income', subscriptions:'Subscription', budgetGoals:'Budget goal', goals:'Life goal', funds:'Funds' };
export function Modal({ title, children, onClose }) {
  const ref=useRef(null);
  // Removing the dialog closes it. Closing in effect cleanup instead fires a
  // stale onClose during StrictMode's development setup/cleanup cycle.
  useEffect(()=>{ const dialog=ref.current; if (!dialog.open) dialog.showModal(); },[]);
  return <dialog ref={ref} className="inv-modal" aria-labelledby="inv-modal-title" onCancel={onClose} onClose={onClose} onClick={e=>{
    if(e.target!==e.currentTarget)return; const r=e.currentTarget.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();
  }}><div className="inv-panel-heading"><h2 id="inv-modal-title">{title}</h2><button type="button" className="inv-icon-button" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></div>{children}</dialog>;
}
export function RecordForm({ collection, item={}, categories, onSave, onClose }) {
  const [error,setError]=useState('');
  const amount=collection==='budgetGoals'?'targetAmount':'amount';
  return <Modal title={`${item.id && collection!=='funds'?'Edit':'Add'} ${NAMES[collection]}`} onClose={onClose}>
    <form className="inv-form" onSubmit={e=>{
      e.preventDefault(); const values=Object.fromEntries(new FormData(e.currentTarget));
      if(values.nextBillingDate&&!validBillingDate(values.nextBillingDate)){setError('Enter a valid billing date.');return;}
      if(values.name !== undefined){ values.name=values.name.trim(); if(!values.name){setError('Enter a name.');return;} }
      if(values[amount]!==undefined){values[amount]=Number(values[amount]);if(!Number.isFinite(values[amount])||values[amount]<0||(collection==='budgetGoals'&&values[amount]===0)){setError('Enter a valid amount.');return;}}
      if(onSave(values))onClose(); else setError('Could not save. Your existing records are unchanged.');
    }}>
      {collection!=='funds'&&<label>Name<input name="name" defaultValue={item.name||''} required maxLength={200} autoFocus /></label>}
      {collection!=='goals'&&<label>{collection==='budgetGoals'?'Target amount':'Amount'}<input name={amount} type="number" min={collection==='budgetGoals'?'0.01':'0'} step="0.01" defaultValue={collection==='funds'?'':item[amount]??''} required autoFocus={collection==='funds'} /></label>}
      {['investments','income','goals'].includes(collection)&&<label>{collection==='goals'?'Target date':'Date'}<input type="date" name={collection==='investments'?'purchaseDate':collection==='income'?'dateReceived':'targetDate'} defaultValue={item.purchaseDate||item.dateReceived||item.targetDate||today()} required /></label>}
      {collection==='investments'&&<label>Category<select name="category" defaultValue={item.category||'general'}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      {collection==='income'&&<label>Type<select name="type" defaultValue={item.type||'One-Time'}>{['One-Time','Monthly','Quarterly','Half-Yearly','Yearly'].map(v=><option key={v}>{v}</option>)}</select></label>}
      {collection==='subscriptions'&&<label>Cycle<select name="cycle" defaultValue={item.cycle||'Monthly'}>{['Daily','Weekly','Monthly','Quarterly','Half-Yearly','Yearly'].map(v=><option key={v}>{v}</option>)}</select></label>}
      {collection==='subscriptions'&&<label>Next billing date (optional)<input type="date" name="nextBillingDate" defaultValue={item.nextBillingDate||''}/><small>Enter the next known charge date. Update it after each renewal; no dates are guessed.</small></label>}
      {collection==='goals'&&<label>Status<select name="status" defaultValue={item.status||'Not Started'}>{['Not Started','In Progress','Completed'].map(v=><option key={v}>{v}</option>)}</select></label>}
      {error&&<p role="alert">{error}</p>}<button className="inv-primary" type="submit">Save {NAMES[collection]}</button>
    </form>
  </Modal>;
}
export function Records({ collection, data, settings, onEdit, onDelete }) {
  const [query,setQuery]=useState('');
  const rows=data[collection].filter(item=>`${item.name} ${item.type||''} ${item.cycle||''} ${data.categories.find(c=>c.id===item.category)?.name||''}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="inv-toolbar"><label className="inv-search">Search<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a record…" /></label><button className="inv-primary" onClick={()=>onEdit(collection)}><Plus size={18}/>Add {NAMES[collection]}</button></div>
    <Panel><div className="inv-table-scroll"><table><thead><tr><th>Item</th><th>Details</th><th>Amount</th><th>Actions</th></tr></thead><tbody>{rows.map(item=><tr key={item.id}><td><strong>{item.name}</strong><small>{day(item.purchaseDate||item.dateReceived||item.startDate,settings.dateFormat)}</small></td><td>{collection==='investments'?(data.categories.find(c=>c.id===item.category)?.name||'General'):item.cycle||item.type}</td><td>{money(item.amount,settings.currency)}</td><td><div className="inv-actions"><button className="inv-icon-button" aria-label={`Edit ${item.name}`} onClick={()=>onEdit(collection,item)}><Pencil size={17}/></button><button className="inv-icon-button inv-danger" aria-label={`Delete ${item.name}`} onClick={()=>onDelete(collection,item)}><Trash2 size={17}/></button></div></td></tr>)}</tbody></table>{!rows.length&&<p className="inv-empty">No records found.</p>}</div></Panel></>;
}
export function Budget({ data, settings, onEdit, onDelete }) {
  return <><div className="inv-toolbar"><h2>Build toward your goals</h2><div className="inv-actions"><button onClick={()=>onEdit('budgetGoals')}>Add Budget</button><button className="inv-primary" onClick={()=>onEdit('goals')}>Add Goal</button></div></div>
    <div className="inv-grid-two">{data.budgetGoals.map(goal=>{const saved=(goal.transactions||[]).reduce((s,t)=>s+Number(t.amount),0);return <Panel key={goal.id} title={goal.name} action={<button aria-label={`Delete ${goal.name}`} className="inv-icon-button inv-danger" onClick={()=>onDelete('budgetGoals',goal)}><Trash2 size={18}/></button>}><p>Target: {money(goal.targetAmount,settings.currency)}</p><strong className="inv-large-number">{money(saved,settings.currency)}</strong><progress aria-label={`${goal.name} saved`} max={Number(goal.targetAmount)} value={Math.max(0,saved)}/><div className="inv-actions"><button onClick={()=>onEdit('funds',goal)}>Add Funds</button><button onClick={()=>onEdit('budgetGoals',goal)}>Edit goal</button></div></Panel>;})}</div>
    {!data.budgetGoals.length&&<Panel><p className="inv-empty">No savings goals yet.</p></Panel>}
    <Panel title="Life goals">{data.goals.map(goal=><div className="inv-list-row" key={goal.id}><span><strong>{goal.name}</strong><small>Due {day(goal.targetDate,settings.dateFormat)} · {goal.status}</small></span><div className="inv-actions"><button onClick={()=>onEdit('goals',goal)}>Edit</button><button className="inv-danger" onClick={()=>onDelete('goals',goal)}>Delete</button></div></div>)}{!data.goals.length&&<p className="inv-empty">Add a goal to get started.</p>}</Panel></>;
}
