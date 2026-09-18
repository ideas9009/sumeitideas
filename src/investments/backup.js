export function download(content,name,type='application/json') {
  const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let spreadsheetPromise;
export function loadSpreadsheet() {
  if(window.XLSX)return Promise.resolve(window.XLSX);
  if(!spreadsheetPromise)spreadsheetPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';script.async=true;
    const timer=setTimeout(()=>{script.remove();spreadsheetPromise=null;reject(Error('Spreadsheet library timed out. Try JSON export or retry online.'));},20000);
    script.onload=()=>{clearTimeout(timer);if(window.XLSX)resolve(window.XLSX);else{spreadsheetPromise=null;reject(Error('Spreadsheet library unavailable.'));}};
    script.onerror=()=>{clearTimeout(timer);script.remove();spreadsheetPromise=null;reject(Error('Spreadsheet export needs its library downloaded. Try again online or export JSON.'));};document.head.appendChild(script);
  });return spreadsheetPromise;
}
