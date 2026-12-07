import {allColumns,maxGridRows,makeSheet,extent} from './gridModel.js';
export const apps = {
  write: { name: 'Script', type: 'Document', description: 'Capture ideas and shape them into polished documents.', action: 'New document' },
  grid: { name: 'Grids', type: 'Spreadsheet', description: 'Organize data, run calculations, and find the numbers that matter.', action: 'New spreadsheet' },
  deck: { name: 'Stage', type: 'Presentation', description: 'Turn your story into slides ready to present.', action: 'New presentation' },
};
export const columns = allColumns;
export const rowCount = maxGridRows;
export function blankSlide() {
  return { title: '', body: '', theme: 'ink' };
}
const starterDefinitions = [
  { id: 'starter-write', kind: 'write', title: 'Welcome to Skyspace', updated: new Date().toISOString(), content: '<h1>Welcome to Skyspace</h1><p>Skyspace brings documents, spreadsheets, and presentations together in one workspace.</p><h2>Make it yours</h2><p>Edit this page, or go back to your workspace to create something new.</p>' },
  { id: 'starter-grid', kind: 'grid', title: 'Project budget', updated: new Date().toISOString(), content: { A1:'Category', B1:'Budget', C1:'Actual', D1:'Remaining', A2:'Design', B2:'1200', C2:'850', D2:'=B2-C2', A3:'Development', B3:'2800', C3:'2000', D3:'=B3-C3', A4:'Total', B4:'=SUM(B2:B3)', C4:'=SUM(C2:C3)', D4:'=B4-C4' } },
  { id: 'starter-deck', kind: 'deck', title: 'Project kickoff', updated: new Date().toISOString(), content: [
    {title:'Project kickoff', body:'Goals, milestones, and next steps', theme:'ink'},
    {title:'What we’re building', body:'Define the scope.\nAlign on responsibilities.\nAgree on the first milestone.', theme:'light'}
  ] },
];
export function gridPayload(content={},formatting={},id) {
  const sheet=makeSheet('Sheet 1',content,formatting);
  if(id)sheet.id=id;
  return {sheets:[sheet],activeSheet:sheet.id};
}
export function populateGrid(file,content,formatting={}) {
  const sheet=file.sheets[0];
  return {...file,sheets:[{...sheet,content,formatting,...extent({content,formatting})}]};
}
export const starterFiles=starterDefinitions.map(({content,...file})=>({
  ...file,created:file.updated,...(file.kind==='grid'?gridPayload(content,{},'legacy'):{content}),
}));
export function createFile(kind) {
  const now=new Date().toISOString();
  return {id:crypto.randomUUID(),kind,title:'Untitled '+apps[kind].type.toLowerCase(),created:now,updated:now,
    ...(kind==='grid'?gridPayload():{content:kind==='write'?'':[blankSlide()]})};
}
export function displayDate(value) {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString() ? 'Today' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

