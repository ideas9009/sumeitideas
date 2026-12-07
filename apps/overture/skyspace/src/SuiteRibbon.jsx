import {Button,IconButton} from './SkyspaceUI.jsx';
import {exportAs,exportChoices} from './exporters.js';
import {InspectorTabs,useInspector} from './InspectorPanel.jsx';
import {currentSheet} from './gridModel.js';
import {SuiteTools} from './SuiteTools.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {apps,columns,rowCount} from './data.js';
import {cellValue} from './formulas.js';
import {WriteSymbol} from './icons.jsx';
import {useWorkspaceSetting} from './workspace.js';
import {updateSetting} from './workspaceStore.js';
import {preferencesKey} from './preferences.js';
import {EditorWindowButton} from './EditorWindowButton.jsx';
import {nativeExtensions} from './nativeFiles.js';
import {returnToWorkspace} from './editorNavigation.js';

const icons = {write:'edit_note',grid:'table_chart',deck:'movie'};

function plainHTML(html) {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  template.content.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
  template.content.querySelectorAll('p,div,h1,h2,h3,li,tr').forEach(node => node.append('\n'));
  return template.content.textContent.trim();
}

function fileText(file) {
  if (file.kind === 'write') return [plainHTML(file.content),...(file.boxes ?? []).map(box => plainHTML(box.html))].filter(Boolean).join('\n');
  if (file.kind === 'deck') return file.content.map(slide => (slide.objects ? slide.objects.filter(item => item.type === 'text').map(item => item.text) : [slide.title,slide.body]).filter(Boolean).join('\n')).join('\n\n');
  const sheet=currentSheet(file);
  const populated = Object.keys(sheet.content);
  const lastCol = Math.max(0,...populated.map(key => columns.indexOf(key.match(/^[A-Z]+/)?.[0])));
  const lastRow = Math.min(rowCount, Math.max(1,...populated.map(key => Number(key.replace(/^[A-Z]+/,'')) || 1)));
  return Array.from({length:lastRow},(_,i) => columns.slice(0,lastCol+1).map(col => cellValue(sheet.content,col+(i+1),sheet.formatting)).join('\t')).join('\n');
}

export function SuiteHeader({file,onChange,onExport,storageError,actions,quick,tabs,mobileQuick,cloud}) {
  const shell = useInspector();
  const {showButtonLabels,defaultCanvasAppearance}=useWorkspaceSetting(preferencesKey);
  const untitled = 'Untitled ' + apps[file.kind].type.toLowerCase();
  const saveStatus=cloud?'Shared cloud file':storageError?'Saving unavailable':'Saved on this device';
  const [copyStatus,setCopyStatus]=useState('');
  const exportMenu = useRef(null);
  const fileMenu = useRef(null);

  useEffect(() => {
    const menus = [exportMenu.current, fileMenu.current];

    function onOutsidePress(event) {
      for (const menu of menus) {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
      }
    }

    function onEscape(event) {
      if (event.key !== 'Escape') return;
      const openMenu = menus.find(menu => menu.open);
      if (!openMenu) return;
      event.preventDefault();
      openMenu.open = false;
      openMenu.querySelector('summary')?.focus();
    }

    document.addEventListener('pointerdown', onOutsidePress, true);
    document.addEventListener('keydown', onEscape, true);
    return () => {
      document.removeEventListener('pointerdown', onOutsidePress, true);
      document.removeEventListener('keydown', onEscape, true);
    };
  }, []);

  function closeOtherMenu(event, otherMenu) {
    if (event.currentTarget.open && otherMenu.current) otherMenu.current.open = false;
  }

  async function changePreferences(patch) {
    const saved=await updateSetting(preferencesKey,value=>({...value,...patch}));
    if(!saved)setCopyStatus('Toolbar preferences could not be saved.');
  }

  async function copy() {
    try { await navigator.clipboard.writeText(fileText(file)); setCopyStatus('File text copied.'); }
    catch { setCopyStatus('Clipboard unavailable'); }
  }
  return <header className="write-header">
      <div className="write-identity">
        <IconButton as="a" className="write-back write-tool" href="./" onClick={returnToWorkspace}
          command="back" icon="arrow_back" showLabel={showButtonLabels}/>
        <span className="write-app-icon"><WriteSymbol name={icons[file.kind]} /></span>
        <div className="write-file">
          <input aria-label="File name" value={file.title} placeholder={untitled} maxLength={cloud?200:undefined} onChange={event => onChange({title:event.target.value})} onBlur={() => { if (!file.title.trim()) onChange({title:untitled}); }} />
          <div className="write-file-meta"><span>{apps[file.kind].name}</span><span className="write-meta-divider" aria-hidden="true" /><span className="sky-save-dot" data-error={storageError} role="status" aria-label={saveStatus} title={saveStatus}/></div>
        </div>
      </div>
      <div className="sky-header-tabs">{tabs && <InspectorTabs {...tabs}/>}</div>
      <div className="sky-header-actions">
        <div className="sky-header-quick">{actions}{quick}</div>
        <SuiteTools file={file} onChange={onChange} showButtonLabels={showButtonLabels}/>
        <details ref={exportMenu} onToggle={event => closeOtherMenu(event, fileMenu)}><IconButton as="summary" tone={file.kind==='deck'?'ghost':'primary'} command="export" icon="down" iconEnd showLabel/>
          <div className="sky-menu">{exportChoices[file.kind].map(([key,label])=><Button tone="ghost" key={key} onClick={event=>{
            event.currentTarget.closest('details').open=false;
            if(key==='native'&&onExport)onExport();else exportAs(file,key);
          }}>{label}</Button>)}</div>
        </details>
        <IconButton command="inspector" icon="left_panel_open" showLabel={showButtonLabels} aria-expanded={shell.open} onClick={()=>shell.setOpen(!shell.open)}/>
        <details ref={fileMenu} onToggle={event => closeOtherMenu(event, exportMenu)}><IconButton as="summary" command="more" icon="more" showLabel={showButtonLabels}/> <div className="sky-menu" onClick={event=>{
          if(event.target.closest('button')){
            fileMenu.current.open=false;
            fileMenu.current.querySelector('summary').focus();
          }
        }}>
          <div className="sky-mobile-file-actions">{actions}{mobileQuick}</div>
          <Button tone="ghost" onClick={copy}>Copy file text</Button>
          {!cloud&&<EditorWindowButton storageError={storageError} fileId={file.id}/>}
          <Button tone="ghost" onClick={()=>shell.setFocus(true)}>Focus Mode</Button>
          <Button tone="ghost" aria-pressed={showButtonLabels} onClick={()=>changePreferences({showButtonLabels:!showButtonLabels})}>Show button labels</Button>
          <label className="sky-menu-setting">Default canvas appearance
            <select value={defaultCanvasAppearance} onChange={event=>{
              fileMenu.current.open=false;
              fileMenu.current.querySelector('summary').focus();
              void changePreferences({defaultCanvasAppearance:event.target.value});
            }}>
              <option value="light">Light</option><option value="warm">Warm Paper</option><option value="dark">Matte Dark</option>
            </select>
          </label>
        </div></details>
      </div>
      <span className="sky-visually-hidden" role="status">{copyStatus}</span>
    </header>;
}
