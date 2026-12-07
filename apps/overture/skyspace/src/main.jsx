import './tokens.css';
import './base.css';
import './components.css';
import './home.css';
import './script.css';
import './grids.css';
import './stage.css';
import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {apps, createFile, displayDate, populateGrid} from './data.js';
import {Editor} from './Editors.jsx';
import {exportFile, maxImportBytes, nativeFileAccept, parseNativeFile} from './nativeFiles.js';
import {Icon} from './icons.jsx';
import {AppDock} from './AppDock.jsx';
import {AccountMenu} from './AccountMenu.jsx';
import {CloudPage} from './CloudPage.jsx';
import {CloudFiles,ShareDialog} from './CloudFiles.jsx';
import {cloudIdValid} from './cloudApi.js';
import {useCloudAccount} from './useCloudAccount.js';
import {FontGallery} from './FontGallery.jsx';
import {fileUrl,useWorkspace,useWorkspaceSetting} from './workspace.js';
import {flushFile,workspaceSnapshot} from './workspaceStore.js';
import {commandFor,formatShortcut,isCommandShortcut} from './commandRegistry.js';
import {importIntoWorkspace} from './fileSchema.js';
import {acknowledgeDetachedEditor, returnHomeEvent, returnToWorkspace} from './editorNavigation.js';
import {parseCSV} from './exporters.js';
import {EditorShell} from './InspectorPanel.jsx';
import {preferencesKey} from './preferences.js';
import {Button,IconButton,RichTooltip,Segments} from './SkyspaceUI.jsx';
import overtureLogo from './overture-wordmark.svg';

function AppIcon({kind}) {
  return <span className={'app-icon ' + kind}><Icon name={kind} /></span>;
}

const templateNames={write:'Screenplay',grid:'Budget Tracker',deck:'Pitch Deck'};
function App() {
  const {files, loading, storageMessage, mutate, changeFile} = useWorkspace();
  const {session,unavailable}=useCloudAccount();
  const {showButtonLabels}=useWorkspaceSetting(preferencesKey);
  const [view, setView] = useState('home');
  const [filter,setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [openMenu, setOpenMenu] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingRename, setPendingRename] = useState(null);
  const search = useRef(null);
  const fileInput = useRef(null);
  const [importError, setImportError] = useState('');
  const [pendingImport,setPendingImport]=useState(null);

  useEffect(() => {
    function onKey(event) {
      if (isCommandShortcut(event,'home-search')&&!document.querySelector('dialog[open]')) {
        event.preventDefault();
        search.current?.focus();
      }
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    }
    const goHome = () => browse('home');
    window.addEventListener('keydown', onKey);
    window.addEventListener(returnHomeEvent, goHome);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(returnHomeEvent, goHome);
    };
  }, []);
  function browse(nextView) {
    setView(nextView);
    setQuery('');
    setOpenMenu(null);
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    window.scrollTo(0, 0);
  }
  function addFile(kind,starter=false) {
    if(loading)return;
    let file = createFile(kind);
    if(starter){
      file.title=templateNames[kind];
      if(kind==='write') file.content='<h1>Screenplay</h1><h2>INT. LOCATION - DAY</h2><p>Describe the action.</p><p><strong>CHARACTER</strong></p><p>Write dialogue here.</p>';
      if(kind==='grid')file=populateGrid(file,{A1:'Category',B1:'Budget',C1:'Actual',D1:'Variance',A2:'Operations',B2:'1000',C2:'750',D2:'=B2-C2'});
      if(kind==='deck') file.content=['Our pitch','The problem','Our solution','Next steps'].map(title=>({title,body:'',theme:'ink'}));
    }
    setOpenMenu(null);
    if (!mutate(items => [file,...items])) return;
    const tab=window.open('about:blank','_blank');
    void flushFile(file.id).then(saved=>{
      if(!saved){tab?.close();setImportError('The new file could not be saved.');return;}
      if(tab&&!tab.closed)tab.location.replace(fileUrl(file.id));
      else window.location.assign(fileUrl(file.id));
    });
  }
  async function saveImport(file,choice){
    if(!choice&&workspaceSnapshot().files.some(item=>item.id===file.id)){
      setPendingImport(file);
      return;
    }
    let savedId;
    const accepted=mutate(items=>{
      const next=importIntoWorkspace(items,file,choice);
      savedId=next.find(item=>item===file||!items.includes(item))?.id;
      return next;
    },{origin:'import'});
    if(accepted&&savedId&&await flushFile(savedId))browse('files');
    else setImportError('The file could not be saved in browser storage.');
  }
  async function importFile(event) {
    const selected = event.target.files[0];
    event.target.value = '';
    if (!selected||loading) return;
    setImportError('');
    try {
      if (selected.size > maxImportBytes) throw new Error('This file exceeds the 4 MB import limit.');
      const input=await selected.text();
      const file = /\.csv$/i.test(selected.name) ? parseCSV(input,selected.name.slice(0,-4)) : parseNativeFile(input,selected.name);
      await saveImport(file);
    } catch (error) {
      setImportError(error.message);
    }
  }
  const searching = Boolean(query.trim());
  const visibleFiles = files.filter(file => searching
    ? [file.title, apps[file.kind].name, apps[file.kind].type].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
    : view==='home' && filter!=='all' ? file.kind===filter : !apps[view] || file.kind === view).sort((a,b) => b.updated.localeCompare(a.updated));
  const listedFiles = view === 'home' && !searching ? visibleFiles.slice(0,5) : visibleFiles;
  return <div className="skyspace-workspace" onClick={() => { if (openMenu) setOpenMenu(null); }}>
    <header className="skyspace-titlebar">
      <div className="skyspace-inner skyspace-titlebar-inner">
        <div className="skyspace-wordmark">
          <a className="skyspace-overture-link" href="/apps/overture" aria-label="Overture homepage">
            <img src={overtureLogo} alt="" width="1100" height="150" />
          </a>
          <button type="button" className="skyspace-overview-button" onClick={() => browse('home')}>Skyspace</button>
        </div>
        <div className="search">
          <Icon name="search" size={18} />
          <input ref={search} aria-label="Search files" placeholder="Search files" value={query} onChange={e => setQuery(e.target.value)} />
          {query ? <IconButton icon="close" command="clear-search" showLabel={showButtonLabels} onClick={()=>setQuery('')}/> : <kbd>{formatShortcut(commandFor('home-search'))}</kbd>}
        </div>
        <div className="skyspace-actions">
          <AccountMenu files={files} loading={loading}/>
          <input ref={fileInput} type="file" accept={nativeFileAccept+",.csv"} hidden onChange={importFile} />
          <IconButton command="import" icon="upload_file" showLabel={showButtonLabels} disabled={loading} onClick={()=>fileInput.current.click()}/>
          <div className="new-wrap" onClick={e => e.stopPropagation()}>
            <Button tone="primary" disabled={loading} aria-expanded={openMenu === 'new'} onClick={() => setOpenMenu(openMenu === 'new' ? null : 'new')}><Icon name="plus" size={19}/> New</Button>
            {openMenu === 'new' && <div className="popup">{Object.entries(apps).map(([kind, app]) => <button key={kind} onClick={() => {setQuery(''); addFile(kind);}}><AppIcon kind={kind} />{app.action}</button>)}</div>}
          </div>
        </div>
      </div>
    </header>
    <main className="skyspace-view" key={searching ? 'search' : view}>
      
      <div className="skyspace-inner skyspace-content">
        {importError && <p className="storage-error" role="alert">{importError}</p>}
        {view === 'home' && !searching && <>
          <section className="apps-section" aria-label="Quick create">
            <div className="apps-grid">{Object.entries(apps).map(([kind,app])=><article className="app-card quick-create-card" data-app={kind} key={kind}>
              <div className="quick-create-title"><AppIcon kind={kind}/><h3>{app.name}</h3></div><div className="sky-create-actions">
                <Button onClick={()=>addFile(kind)}><Icon name="plus" size={14}/> Blank</Button>
                <Button tone="ghost" onClick={()=>addFile(kind,true)}>{templateNames[kind]}</Button>
              </div>
            </article>)}</div>
          </section>
        </>}
        {view==='home'&&!searching&&<Segments label="Recent files filter" value={filter} onChange={setFilter} options={[['all','All'],...Object.entries(apps).map(([kind,app])=>[kind,app.name])]} />}
        {view==='home'&&!searching&&<CloudFiles session={session} unavailable={unavailable}/>}
        {view === "fonts" && !searching ? <FontGallery /> : <section className="files-section" aria-labelledby="files-title">
          <div className="section-heading"><div><h2 id="files-title">{searching ? 'Search results' : apps[view]?.name ?? (view === 'home' ? 'Recent files' : 'All files')}</h2>
            {!searching && apps[view] && <p>{apps[view].description}</p>}
          </div>
          {view === 'home' && !searching && <button className="text-button" onClick={() => browse('files')}>View all files</button>}
          {!searching && apps[view] && <Button tone="secondary" onClick={() => addFile(view)}><Icon name="plus" size={17}/>{apps[view].action}</Button>}</div>
          {storageMessage && <p className="storage-error" role="status">{storageMessage}</p>}
          {loading?<p role="status">Loading workspace…</p>:listedFiles.length ? <div className="file-table"><table>
            <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Last edited</th><th scope="col" aria-label="Actions" /></tr></thead>
            <tbody>{listedFiles.map(file => <tr key={file.id}>
              <td><a className="file-name" href={fileUrl(file.id)} target="_blank" rel="opener"><AppIcon kind={file.kind} /><span>{file.title}</span></a></td>
              <td className="file-type">{apps[file.kind].type}</td>
              <td className="file-date">{displayDate(file.updated)}</td>
              <td className="row-actions"><div className="new-wrap" onClick={e => e.stopPropagation()}>
                <button className="icon-button" aria-label={'Actions for ' + file.title} aria-expanded={openMenu === file.id} onClick={() => setOpenMenu(openMenu === file.id ? null : file.id)}><Icon name="more" size={18} /></button>
                {openMenu === file.id && <div className="popup row-popup">
                  <button onClick={() => { setOpenMenu(null); setPendingRename({id:file.id,title:file.title}); }}>Rename</button>
                  <button onClick={() => { exportFile(file); setOpenMenu(null); }}>Export</button>
                  <button className="danger" onClick={() => { setOpenMenu(null); setPendingDelete(file); }}>Delete</button>
                </div>}
              </div></td>
            </tr>)}</tbody>
          </table></div> : <div className="empty-state"><Icon name={searching ? 'search' : 'folder'} size={26} /><p>{searching ? 'No files match your search.' : 'No files here yet.'}</p></div>}
        </section>}
      </div>
    </main>
    <AppDock active={searching ? null : view} onSelect={browse} />
    <RichTooltip/>
    {pendingImport&&<Modal title="A file with this ID already exists" onClose={()=>setPendingImport(null)}>
      <p>Choose whether to replace the workspace file with “{pendingImport.title}” or import a separate copy.</p>
      <div className="dialog-actions">{[['replace','Replace'],['copy','Keep both']].map(([choice,label])=>
        <Button key={choice} onClick={()=>{const incoming=pendingImport;setPendingImport(null);void saveImport(incoming,choice).catch(error=>setImportError(error.message));}}>{label}</Button>)}
        <Button tone="ghost" autoFocus onClick={()=>setPendingImport(null)}>Cancel</Button>
      </div>
    </Modal>}
    {pendingDelete && <Modal title="Delete file?" onClose={() => setPendingDelete(null)}>
      <p>“{pendingDelete.title}” will be removed from this workspace.</p>
      <div className="dialog-actions"><button className="soft-button" autoFocus onClick={() => setPendingDelete(null)}>Cancel</button><button className="danger-button" onClick={() => { mutate(current => current.filter(file => file.id !== pendingDelete.id)); setPendingDelete(null); }}>Delete file</button></div>
    </Modal>}
    {pendingRename && <Modal title="Rename file" onClose={() => setPendingRename(null)}>
      <form onSubmit={e => { e.preventDefault(); if (!pendingRename.title.trim()) return; changeFile(pendingRename.id, {title:pendingRename.title.trim()}); setPendingRename(null); }}>
        <input autoFocus className="rename-input" aria-label="New file name" value={pendingRename.title} onChange={e => setPendingRename({...pendingRename, title:e.target.value})} />
        <div className="dialog-actions"><button type="button" className="soft-button" onClick={() => setPendingRename(null)}>Cancel</button><button className="primary" disabled={!pendingRename.title.trim()}>Save name</button></div>
      </form>
    </Modal>}
  </div>;
}
function Modal({title, children, onClose}) {
  const modal = useRef(null);
  useEffect(() => {
    modal.current.showModal();
  }, []);
  return <dialog ref={modal} aria-label={title} onCancel={onClose}><h2>{title}</h2>{children}</dialog>;
}
function FilePage({id}) {
  const {files, loading, storageError, storageMessage, changeFile} = useWorkspace();
  const {session}=useCloudAccount();
  const file = files.find(item => item.id === id);
  useEffect(() => {
    if (file) acknowledgeDetachedEditor();
  }, [file?.id]);
  useEffect(() => {
    document.title = file ? (file.title.trim() || 'Untitled') + ' | ' + apps[file.kind].name : loading?'Loading | Skyspace':'File unavailable | Skyspace';
  }, [file?.title, file?.kind, loading]);
  return <main className="dedicated-editor" data-app={file?.kind}>
    {storageMessage&&<p className="storage-error" role="alert">{storageMessage}</p>}
    {file&&session?.account&&<aside className="cloud-bar" aria-label="Cloud file sharing"><ShareDialog file={file} session={session}/></aside>}
    {loading?<p role="status">Loading file…</p>:file ? <EditorShell key={file.id} kind={file.kind}><Editor file={file} onChange={(changes,options)=>changeFile(file.id,changes,options)} storageError={storageError} /></EditorShell> :
      <section className="empty-state"><Icon name="folder" size={28} /><h1>File unavailable</h1><p>This file may have been deleted or saved in another browser profile.</p><a href="./" onClick={returnToWorkspace}>Open the workspace</a></section>}
  </main>;
}
const params=new URLSearchParams(window.location.search);
const fileId=params.get('file'),cloudId=params.get('cloud');
createRoot(document.getElementById('root')).render(cloudIdValid(cloudId)?<CloudPage id={cloudId}/>:fileId?<FilePage id={fileId}/>:<App/>);

