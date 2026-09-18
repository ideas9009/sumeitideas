export const TILE_NAMES = { net:'Net Savings', spending:'Expenses', earned:'Income', recurring:'Recurring / month', incomeVsExpense:'Financial Overview', expenseBreakdown:'Expense Breakdown', savingsTrend:'Net Savings Trend', incomeSources:'Income Sources', recent:'Recent expenses', upcoming:'Upcoming subscriptions' };
export const SUMMARY_TILES = ['net','spending','earned','recurring'];
const units=(value,minimum=1)=>Math.max(minimum,Math.min(3,Math.round(value*2)/2));
export function widgetPixels(units,halfCell,gap=16) { return units*2*(halfCell+gap)-gap; }
export function widgetHeightPixels(units,halfCell,gap=16) { return units===.5?widgetPixels(1,halfCell,gap)/2:widgetPixels(units,halfCell,gap); }
export function snapWidgetDimensions(width,height,columnWidth,gap=16,columns=4) {
  const heights=[.5,1,1.5,2,2.5,3];
  const snappedHeight=heights.reduce((closest,value)=>Math.abs(widgetHeightPixels(value,columnWidth,gap)-height)<Math.abs(widgetHeightPixels(closest,columnWidth,gap)-height)?value:closest);
  return {width:Math.min(columns,units((width+gap)/(2*(columnWidth+gap)))),height:snappedHeight};
}
export function snapWidgetSize(width,height,columnWidth,gap=16) {
  if(width>columnWidth*3+gap*2||height>330)return 'large';
  if(width>columnWidth*1.5+gap/2||height>190)return 'medium';
  return 'small';
}
export function normalizeLayout(input) {
  const ids=Object.keys(TILE_NAMES);
  const supplied=Array.isArray(input?.order)?input.order:[];
  const order=[...new Set((input?.version!==3?[...SUMMARY_TILES,...supplied.filter(id=>id!=='upcoming')]:supplied).filter(id=>ids.includes(id)))];
  const dimensions=Object.fromEntries(ids.map(id=>{const old=input?.dimensions?.[id],legacy=Number.isFinite(old?.columns);return [id,{width:units(Number.isFinite(old?.width)?old.width:legacy?old.columns:SUMMARY_TILES.includes(id)?1:2),height:units(Number.isFinite(old?.height)?(legacy?old.height/160:old.height):1,.5)}];}));
  return {version:3,order:[...order,...ids.filter(id=>!order.includes(id))],dimensions,sizes:Object.fromEntries(ids.map(id=>[id,['small','medium','large'].includes(input?.sizes?.[id])?input.sizes[id]:SUMMARY_TILES.includes(id)?'small':'medium']))};
}
export function moveTile(layout,source,target) {
  const next=normalizeLayout(layout);
  if(source===target||!next.order.includes(source)||!next.order.includes(target))return next;
  const index=next.order.indexOf(target);
  next.order.splice(next.order.indexOf(source),1);next.order.splice(index,0,source);
  return next;
}
export function monthSummary(data,date) {
  const [year,month,day]=date.split('-').map(Number);
  const previousMonth=month===1?12:month-1,previousYear=month===1?year-1:year;
  const previous=`${previousYear}-${String(previousMonth).padStart(2,'0')}`;
  const cutoff=Math.min(day,new Date(previousYear,previousMonth,0).getDate());
  const totals=(prefix,limit)=>{
    const filter=(rows,key)=>rows.filter(row=>typeof row[key]==='string'&&row[key].slice(0,7)===prefix&&Number(row[key].slice(8,10))<=limit);
    const income=filter(data.income,'dateReceived'),expenses=filter(data.investments,'purchaseDate');
    const sum=rows=>rows.reduce((n,row)=>n+Number(row.amount),0);
    return {income:sum(income),expenses:sum(expenses),count:income.length+expenses.length};
  };
  return {current:totals(date.slice(0,7),day),previous:totals(previous,cutoff),previousEnd:`${previous}-${String(cutoff).padStart(2,'0')}`};
}
export function validBillingDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
export function billingSummary(subscriptions,date) {
  const end=new Date(`${date}T00:00:00Z`);end.setUTCDate(end.getUTCDate()+30);
  const endDate=end.toISOString().slice(0,10);
  const dated=subscriptions.filter(s=>validBillingDate(s.nextBillingDate));
  const upcoming=dated.filter(s=>s.nextBillingDate>=date&&s.nextBillingDate<=endDate).sort((a,b)=>a.nextBillingDate.localeCompare(b.nextBillingDate));
  return {upcoming,total:upcoming.reduce((n,s)=>n+Number(s.amount),0),missing:subscriptions.length-dated.length,overdue:dated.filter(s=>s.nextBillingDate<date).length};
}
