import React,{useEffect,useState} from 'react';
import {GridEditor} from './GridEditor.jsx';
import {WriteEditor} from './WriteEditor.jsx';
import {DeckEditor,stageTabGroups} from './DeckEditor.jsx';
import {exportFile} from './nativeFiles.js';
import {loadScriptFont} from './scriptFonts.js';
import {SuiteHeader} from './SuiteRibbon.jsx';
import {IconButton} from './SkyspaceUI.jsx';
import {useFileHistory} from './useFileHistory.js';
import {useInspector} from './InspectorPanel.jsx';
import {useCommandTab} from './commandHooks.js';
import {useWorkspaceSetting} from './workspace.js';
import {preferencesKey} from './preferences.js';
import {sheetsFor} from './gridModel.js';
import {workspaceSnapshot} from './workspaceStore.js';

const editors = {grid:GridEditor,deck:DeckEditor};
export function Editor({file,onChange,storageError,readCurrent,cloud}) {
  const history=useFileHistory(file,(change,options)=>{
    const accepted=onChange(change,options);
    if(accepted!==false)history.recognize(readCurrent?readCurrent():workspaceSnapshot().files.find(item=>item.id===file.id));
    return accepted;
  });
  const {setOpen}=useInspector();
  const {showButtonLabels}=useWorkspaceSetting(preferencesKey);
  const [tab,setTab]=useState(file.kind==='grid'?'Cell':'Format');
  useCommandTab(file.kind==='write'?null:setTab);
  useEffect(() => {
    const formats = file.kind === 'grid' ? sheetsFor(file).flatMap(sheet=>Object.values(sheet.formatting??{}))
      : file.kind === 'deck' ? file.content.flatMap(slide => (slide.objects ?? []).map(item => item.format))
      : [];
    for (const family of new Set(formats.map(format => format?.font))) loadScriptFont(family);
  }, [file.kind,file.sheets,file.content]);
  if (file.kind === "write") return <WriteEditor file={file} onChange={history.change} history={history} onExport={() => exportFile(file)} storageError={storageError} cloud={cloud}/>;
  const Component = editors[file.kind];
  const stage = file.kind==='deck';
  const tabs=stage
    ? {label:'Stage inspector',options:stageTabGroups.map(({key,label})=>[key,label]),
      value:tab==='Insert'?'':tab,onChange:setTab}
    : {label:'Grids inspector',options:[['Cell','Cell'],['Sheet','Sheet'],['Data','Data']],value:tab,onChange:setTab};
  function showTab(value){setTab(value);setOpen(true);}
  const sheetSetup=<IconButton command="sheet-setup" icon="sheet_setup" className="sky-sheet-setup"
    showLabel={showButtonLabels} onClick={()=>showTab('Sheet')}/>;
  return <section className="editor skywrite-editor script-studio suite-editor">
    <SuiteHeader file={file} onChange={history.change} storageError={storageError} onExport={()=>exportFile(file)} tabs={tabs} mobileQuick={stage?null:sheetSetup} cloud={cloud}
      actions={<><IconButton command="undo" icon="undo" showLabel={showButtonLabels} disabled={!history.canUndo} onClick={history.undo}/>
        <IconButton command="redo" icon="redo" showLabel={showButtonLabels} disabled={!history.canRedo} onClick={history.redo}/></>}
      quick={file.kind==='deck'?<>
        <IconButton command="insert" icon="insert" className="sky-quick-insert" showLabel={showButtonLabels} onClick={()=>showTab('Insert')}/>
        <IconButton tone="primary" command="present" icon="play" className="sky-present" showLabel onClick={()=>window.dispatchEvent(new Event('skyspace-present'))}/>
      </>:sheetSetup}/>
    <Component key={file.id} file={file} tab={tab} inspectorTabs={tabs} onChange={history.change} update={content => history.change({content})} />
  </section>;
}


