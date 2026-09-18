import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, emptyData, normalizeData, normalizeSettings, parseBackup, readStore, writeStore, report, recurring, day } from './model.js';

function storage(seed={}) {
  const values=new Map(Object.entries(seed));
  return { getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value), removeItem:key=>values.delete(key) };
}
function fixture() {
  return {...emptyData(), investments:[{id:'e1',name:'Example',amount:'12.50',purchaseDate:'2026-09-17',category:'general',extra:'preserved'}],income:[{id:'i1',name:'Example income',amount:100,dateReceived:'2026-09-17',type:'One-Time'}], budgetGoals:[{id:'b1',name:'Goal',targetAmount:200,transactions:[{amount:25,date:'2026-09-16'}]}]};
}
test('legacy records, numeric strings, transactions and extra fields survive backup round trip',()=>{
  const original={data:fixture(),settings:normalizeSettings({bgTheme:'theme-minimal'})};
  const parsed=parseBackup(JSON.stringify(original),original);
  assert.deepEqual(parsed,original);
  const s=storage();writeStore(s,parsed);assert.deepEqual(readStore(s),original);
});
test('legacy preferences retain static Minimal and independent header theme',()=>{
  const s=storage({[KEYS.settings]:JSON.stringify({bgTheme:'theme-minimal',visibleCharts:{incomeSources:false}}),[KEYS.theme]:'dark'});
  const {settings}=readStore(s);
  assert.equal(settings.bgTheme,'theme-minimal');assert.equal(settings.theme,'dark');assert.equal(settings.wallpaperQuality,'subtle');assert.equal(settings.visibleCharts.incomeSources,false);
});
test('2.1 writes leave original version storage untouched',()=>{
  const s=storage({investmentAppData:'original data',investmentAppSettings:'original settings'});
  writeStore(s,{data:fixture(),settings:normalizeSettings()});
  assert.equal(s.getItem('investmentAppData'),'original data');assert.equal(s.getItem('investmentAppSettings'),'original settings');
});
test('invalid records, duplicates, dates, and non-finite amounts rejected',()=>{
  for(const patch of [{amount:'NaN'},{amount:Infinity},{purchaseDate:12}])assert.throws(()=>normalizeData({...fixture(),investments:[{...fixture().investments[0],...patch}]}));
  assert.throws(()=>normalizeData({...fixture(),investments:[...fixture().investments,...fixture().investments]}));
  assert.throws(()=>normalizeData({...fixture(),budgetGoals:[{id:'b',name:'bad',targetAmount:0}]}));
  assert.throws(()=>parseBackup('{"data":[]}',{data:fixture(),settings:normalizeSettings()}));
});
test('corrupt storage is reported without writes',()=>{
  const s=storage({[KEYS.data]:'broken json'});assert.throws(()=>readStore(s));assert.equal(s.getItem(KEYS.data),'broken json');
});
test('partial backups preserve the untouched half',()=>{
  const current={data:fixture(),settings:normalizeSettings()};
  assert.equal(parseBackup('{"settings":{"theme":"light"}}',current).data,current.data);
  assert.equal(parseBackup(JSON.stringify({data:fixture()}),current).settings,current.settings);
});
test('failed multi-key write rolls back prior values when storage permits',()=>{
  const s=storage({[KEYS.data]:'old',[KEYS.settings]:'old settings'}),set=s.setItem;
  let failed=false;s.setItem=(key,value)=>{if(key===KEYS.settings&&!failed){failed=true;throw Error('quota');}set(key,value);};
  assert.throws(()=>writeStore(s,{data:fixture(),settings:normalizeSettings()}));
  assert.equal(s.getItem(KEYS.data),'old');assert.equal(s.getItem(KEYS.settings),'old settings');assert.equal(s.getItem(KEYS.theme),null);
});
test('reports include both range boundaries and keep calendar dates unchanged',()=>{
  const result=report(fixture(),'2026-09-17','2026-09-17');assert.equal(result.totalExpenses,12.5);assert.equal(result.totalIncome,100);
  assert.equal(report(fixture(),'2026-09-18','2026-09-19').totalExpenses,0);assert.equal(day('2026-09-17','DD/MM/YYYY'),'17/09/2026');
});
test('legacy subscription normalization and invalid preference fallbacks',()=>{
  assert.equal(recurring([{amount:12,cycle:'Yearly'},{amount:6,cycle:'Quarterly'}]),3);
  assert.equal(normalizeSettings({wallpaperQuality:'invalid',theme:'invalid'}).wallpaperQuality,'subtle');
});
