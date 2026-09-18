import { normalizeLayout, validBillingDate } from './dashboard-model.js';
export const KEYS = { data: 'investmentAppData_v21', settings: 'investmentAppSettings_v21', theme: 'investmentsTheme_v21', welcome: 'hasSeenWelcomeWarning_v21' };
export const RATES = { USD: 1, EUR: .92, GBP: .78, JPY: 157, CAD: 1.37, AUD: 1.5, INR: 83.5, CNY: 7.25, CHF: .9, NZD: 1.63, SGD: 1.35, HKD: 7.8, KRW: 1375, MXN: 16.7, BRL: 5.15, RUB: 91.5, ZAR: 18.5, TRY: 32.2 };
export const PALETTES = { vibrant: ['#3b82f6','#ec4899','#f59e0b','#10b981','#8b5cf6','#ef4444','#6366f1'], pastel: ['#93c5fd','#f9a8d4','#fcd34d','#86efac','#c4b5fd','#fca5a5'], ocean: ['#0284c7','#38bdf8','#075985','#0ea5e9','#7dd3fc'], forest: ['#15803d','#22c55e','#86efac','#16a34a','#4ade80'] };
export const CHARTS = { incomeVsExpense: 'Financial Overview', expenseBreakdown: 'Expense Breakdown', savingsTrend: 'Net Savings Trend', incomeSources: 'Income Sources' };
export const DEFAULT_SETTINGS = { theme: 'system', currency: 'USD', dateFormat: 'MM/DD/YYYY', bgTheme: 'theme-aurora', fontTheme: 'font-sans', glassStrength: 'medium', animSpeed: 'normal', cardRadius: 'modern', chartTheme: 'vibrant', wallpaperQuality: 'subtle', visibleCharts: Object.fromEntries(Object.keys(CHARTS).map(key => [key,true])) };
export function emptyData() {
  return { investments: [], income: [], subscriptions: [], budgetGoals: [], goals: [], categories: [
    ['general','General'],['food','Food & Dining'],['utilities','Utilities'],['transport','Transportation'],['housing','Housing'],['shopping','Shopping'],['entertainment','Entertainment'],['health','Health'],['education','Education'],['travel','Travel'],
  ].map(([id,name]) => ({ id,name })) };
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = value => (typeof value === 'number' || typeof value === 'string' && value.trim() !== '') && Number.isFinite(Number(value));
export function normalizeData(input) {
  if (!object(input)) throw Error('Backup records must be an object.');
  const next = { ...emptyData(), ...input };
  for (const key of Object.keys(emptyData())) {
    if (!Array.isArray(next[key])) throw Error(`Invalid ${key} records.`);
    const ids = new Set();
    for (const item of next[key]) {
      if (!object(item) || typeof item.id !== 'string' || typeof item.name !== 'string' || ids.has(item.id)) throw Error(`Invalid or duplicate ${key} record.`);
      ids.add(item.id);
      if (item.nextBillingDate !== undefined && item.nextBillingDate !== '' && !validBillingDate(item.nextBillingDate)) throw Error('Invalid next billing date.');
      for (const field of ['purchaseDate','dateReceived','startDate','targetDate','category','type','cycle','status']) {
        if (item[field] !== undefined && typeof item[field] !== 'string') throw Error(`Invalid ${field} in ${key}.`);
      }
      if (['investments','income','subscriptions'].includes(key) && !finite(item.amount)) throw Error(`Invalid amount in ${key}.`);
      if (key === 'budgetGoals' && (!finite(item.targetAmount) || Number(item.targetAmount) <= 0)) throw Error('Invalid budget target.');
      if (item.transactions !== undefined && (!Array.isArray(item.transactions) || item.transactions.some(t => !object(t) || !finite(t.amount)))) throw Error('Invalid savings transactions.');
    }
  }
  if (!next.categories.some(c => c.id === 'general')) next.categories = [{id:'general',name:'General'}, ...next.categories];
  return next;
}
export function normalizeSettings(input = {}) {
  if (!object(input)) throw Error('Invalid settings.');
  const next = { ...DEFAULT_SETTINGS, ...input, visibleCharts: { ...DEFAULT_SETTINGS.visibleCharts } };
  const enums = { theme:['system','light','dark'], currency:Object.keys(RATES), dateFormat:['MM/DD/YYYY','DD/MM/YYYY','YYYY-MM-DD'], bgTheme:['theme-aurora','theme-ocean','theme-sunset','theme-minimal','theme-gold','theme-ethereal'], fontTheme:['font-sans','font-serif','font-mono'], glassStrength:['low','medium','high'], animSpeed:['static','slow','normal','fast'], cardRadius:['standard','modern','pill'], chartTheme:Object.keys(PALETTES), wallpaperQuality:['full','subtle','static'] };
  for (const [key,values] of Object.entries(enums)) if (!values.includes(next[key])) next[key] = DEFAULT_SETTINGS[key];
  for (const key of Object.keys(CHARTS)) if (typeof input.visibleCharts?.[key] === 'boolean') next.visibleCharts[key] = input.visibleCharts[key];
  next.dashboardLayout = normalizeLayout(input.dashboardLayout);
  return next;
}
export function parseBackup(text, current) {
  const parsed = JSON.parse(text);
  if (!object(parsed) || (!Object.hasOwn(parsed,'data') && !Object.hasOwn(parsed,'settings'))) throw Error('Choose an Investments JSON or .db backup.');
  return { data: parsed.data === undefined ? current.data : normalizeData(parsed.data), settings: parsed.settings === undefined ? current.settings : normalizeSettings(parsed.settings) };
}
export function readStore(storage) {
  const raw = storage.getItem(KEYS.data);
  const preferences = storage.getItem(KEYS.settings);
  const settings = normalizeSettings(preferences ? JSON.parse(preferences) : {});
  // The previous header persisted theme independently; keep that preference.
  const theme = storage.getItem(KEYS.theme);
  if (['light','dark','system'].includes(theme)) settings.theme = theme;
  return { data: raw ? normalizeData(JSON.parse(raw)) : emptyData(), settings };
}
export function writeStore(storage, next) {
  const values = [[KEYS.data,JSON.stringify(next.data)],[KEYS.settings,JSON.stringify(next.settings)],[KEYS.theme,next.settings.theme]];
  const before = values.map(([key]) => [key,storage.getItem(key)]);
  try { for (const [key,value] of values) storage.setItem(key,value); }
  catch (error) { for (const [key,value] of before) { try { if (value === null) storage.removeItem(key); else storage.setItem(key,value); } catch { /* Retain original error. */ } } throw error; }
}
export function money(value, currency = 'USD') { return new Intl.NumberFormat('en-US',{ style:'currency',currency }).format(Number(value) || 0); }
export function day(value, format = 'MM/DD/YYYY') {
  if (!value) return 'N/A';
  const parts = String(value).slice(0,10).split('-');
  if (parts.length !== 3) return value;
  const [y,m,d] = parts;
  return format === 'YYYY-MM-DD' ? `${y}-${m}-${d}` : format === 'DD/MM/YYYY' ? `${d}/${m}/${y}` : `${m}/${d}/${y}`;
}
export function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export const sum = items => items.reduce((total,item) => total + Number(item.amount || 0),0);
export function recurring(items) { const factors = {Daily:30,Weekly:4,Monthly:1,Quarterly:1/3,'Half-Yearly':1/6,Yearly:1/12}; return items.reduce((total,item) => total + Number(item.amount) * (factors[item.cycle] ?? 1),0); }
export function report(data,start,end) {
  const within = (item,key) => item[key]?.slice(0,10) >= start && item[key]?.slice(0,10) <= end;
  const expenses = data.investments.filter(item => within(item,'purchaseDate'));
  const income = data.income.filter(item => within(item,'dateReceived'));
  return { expenses,income,totalExpenses:sum(expenses),totalIncome:sum(income) };
}
