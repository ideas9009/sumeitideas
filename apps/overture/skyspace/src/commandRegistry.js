const mod=(key,extra={})=>({key,mod:true,...extra});
const plain=(key,extra={})=>({key,...extra});

const details={
  account:['Skyspace account','Sign in, manage linked accounts, or export your cloud data.'],
  'home-search':['Search files','Find a file by its name or app.',[mod('k')]],
  tools:['Tools','Search commands and manage restore points.',[mod(' ',{code:'Space',shift:true})]],
  'focus-mode':['Focus Mode','Hide the editor chrome and work on the canvas.',[mod('.')]],
  inspector:['Inspector','Show or hide the current selection controls.',[mod('\\',{code:'Backslash'})]],
  'clear-search':['Clear search','Clear the search field and show all files.'],
  import:['Import','Open a Skyspace or CSV file from your device.'],
  back:['Back to Skyspace','Return to your workspace and recent files.'],
  insert:['Insert','Open the tools for adding content to the canvas.'],
  'sheet-setup':['Sheet setup','Change the sheet layout, size, and tabs.'],
  more:['More file actions','Copy text, open a window, or set toolbar preferences.'],
  export:['Export','Download the file or choose a different format.'],
  present:['Present','Start the slide show at the current slide.'],
  'presenter-view':['Presenter View','See speaker notes and the next slide while presenting.'],
  undo:['Undo','Reverse the last file-level edit.',[mod('z')]],
  redo:['Redo','Restore the last file-level edit you reversed.',[mod('y',{nonMac:true}),mod('z',{shift:true})]],
  'native-undo':['Undo typing','Undo text editing on the focused writing surface.',[mod('z')]],
  'native-redo':['Redo typing','Redo text editing on the focused writing surface.',[mod('y',{nonMac:true}),mod('z',{shift:true})]],
  bold:['Bold','Apply bold to the selected text.',[mod('b')]],
  italic:['Italic','Apply italics to the selected text.',[mod('i')]],
  underline:['Underline','Underline the selected text.',[mod('u')]],
  'find-and-replace':['Find and replace','Find or replace text in the document.',[mod('f'),mod('h',{nonMac:true})]],
  link:['Link','Insert or edit a link at the caret.',[mod('k')]],
  'page-break':['Page break','Start a new page at the caret.',[mod('Enter')]],
  'paste-plain-text':['Paste plain text','Paste the clipboard text without formatting.',[mod('v',{shift:true})]],
  'format-painter':['Format Painter','Copy formatting and apply it to another selection.',[mod('c',{alt:true}),mod('v',{alt:true})]],
  'script-wheel':['Open quick tools','Open scene and emotion tools in Scripting Mode.',[plain('g',{alt:true,code:'KeyG'})]],
  'slash-menu':['Insert at the caret','Open the insert menu at a blank line or after a space.',[plain('/')]],
  group:['Group','Move and resize selected slide objects as a group.',[mod('g')]],
  ungroup:['Ungroup','Edit grouped slide objects independently again.',[mod('g',{shift:true})]],
  'edit-cell':['Edit cell','Edit the active cell from the spreadsheet grid.',[plain('F2'),plain('Enter')]],
  'toggle-document-outline':['Toggle document outline','Show the document headings in the sidebar.'],
  'toggle-scene-navigation':['Toggle scene navigation','Show the marked scenes in the sidebar.'],
  'print-document':['Print document','Open the print dialog for this document.'],
  'zoom-out':['Zoom out','Reduce the size of the canvas preview.'],
  'zoom-in':['Zoom in','Increase the size of the canvas preview.'],
  'align-left':['Align left','Align the selected content to the left edge.'],
  'align-center':['Align center','Center the selected content horizontally.'],
  'align-right':['Align right','Align the selected content to the right edge.'],
  justify:['Justify','Align the selected text with both margins.'],
  highlight:['Highlight text','Set the highlight on the selected text.'],
  'text-color':['Text color','Choose a color for the selected text.'],
};
export const commandId=label=>label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function commandFor(id,kind,label){
  const [name,description,keys]=details[id]??[label??id,'',[]];
  const shortcut=['bold','italic','underline'].includes(id)&&kind!=='write'?[]:keys??[];
  return {id,label:label??name,shortcut,description};
}
export function shortcutMatches(event,spec){
  if(event.defaultPrevented||event.isComposing||event.getModifierState?.('AltGraph'))return false;
  const mod=Boolean(event.ctrlKey||event.metaKey);
  if(mod!==Boolean(spec.mod)||event.ctrlKey&&event.metaKey||Boolean(event.altKey)!==Boolean(spec.alt)||Boolean(event.shiftKey)!==Boolean(spec.shift))return false;
  if(spec.code==='Backslash'||spec.code==='Space')return event.code===spec.code;
  return event.key?.toLowerCase()===spec.key.toLowerCase()||Boolean(spec.code&&event.code===spec.code);
}
export const isCommandShortcut=(event,id)=>commandFor(id,'write').shortcut.some(spec=>shortcutMatches(event,spec));
export function appleShortcuts(platform=globalThis.navigator?.platform??''){
  return /Mac|iPhone|iPad|iPod/i.test(platform);
}
export function formatShortcut(command,apple=appleShortcuts()){
  return command.shortcut.filter(key=>!key.nonMac||!apple).map(spec=>{
    const key=spec.code==='Space'?'Space':spec.key.length===1?spec.key.toUpperCase():spec.key;
    if(apple)return [spec.mod?'⌘':'',spec.alt?'⌥':'',spec.shift?'⇧':'',key].join('');
    return [spec.mod&&'Ctrl',spec.alt&&'Alt',spec.shift&&'Shift',key].filter(Boolean).join('+');
  }).join(' / ');
}
export function ariaShortcuts(command,apple=appleShortcuts()){
  return command.shortcut.filter(key=>!key.nonMac||!apple).map(spec=>{
    const key=spec.code==='Space'?'Space':spec.key.length===1?spec.key.toUpperCase():spec.key;
    return [spec.mod&&(apple?'Meta':'Control'),spec.alt&&'Alt',spec.shift&&'Shift',key].filter(Boolean).join('+');
  }).join(' ');
}
export function commandTitle(id,kind,label){
  const command=commandFor(id,kind,label);
  const shortcut=formatShortcut(command);
  return shortcut?command.label+' ('+shortcut+')':command.label;
}

const shared=[['Toggle inspector',null,'Inspector','inspector'],['Focus mode',null,'Focus Mode','focus-mode'],
  ['Export file',null,'Export','export'],['Copy file text',null,'Copy file text']];
const script={
  Home:['Paragraph style','Font family','Font size','Bold','Italic','Underline','Strikethrough','Superscript','Subscript','Text color','Highlight text','Align left','Align center','Align right','Justify','Bulleted list','Numbered list','Decrease indent','Increase indent','Clear formatting','Paste plain text','Format Painter'],
  Insert:['Text box','Draw text box','Shapes','Table','Link','Picture','Horizontal line','Page break','Insert symbol'],
  Layout:['Canvas appearance','Page orientation','Page margins','Create slides from headings','Header text','Footer text','Page numbers','Line Height','Paragraph spacing before','Paragraph spacing after'],
  Production:['Scripting Mode','Captions Mode','Transcriptions Mode','Mark scene','Mark paragraph','Insert scene template','Open caption editor','Open transcription editor'],
  Audio:['Read aloud','Stop'],
};
const grid={Cell:['Font family','Font size','Text color','Bold','Italic','Underline','Number format','Decimals','Cell fill','Borders','Wrap text'],Sheet:['Canvas appearance','Add sheet','Add Rows','Add Column','Freeze header','Freeze first column','Freeze to active cell','Rename sheet','Duplicate sheet','Delete sheet','Import CSV'],Data:['Go to cell','Create summary sheet','Create Stage deck','Add conditional rule']};
const deck={Home:['Add slide','Duplicate slide','Remove slide','Move earlier','Move later','Save Slide as Template'],Insert:['Text box','Insert shape','Insert picture','Insert table','Insert from Grids'],Format:['Font family','Font size','Text color','Bold','Italic','Underline','Letter Spacing','Line Height','Shape fill','Alt text','Arrange objects evenly','Group','Ungroup','Bring to front','Send to back','Remove object'],Design:['Slide size','Variant','Background','Apply design to all slides'],Transitions:['Preview transition','Apply transition to all slides'],Animations:['Preview all animations','Add effect','Duplicate effect','Remove effect']};
const extras={write:[['Find and replace','Home'],['Print document','Home']],grid:[],deck:[['Present',null],['Presenter View',null]]};
export function commandsFor(kind){
  const tabs=({write:script,grid,deck})[kind]??{};
  const entries=Object.entries(tabs).flatMap(([tab,labels])=>labels.map(label=>[label,kind==='deck'?({Design:'Home',Transitions:'Animations'})[tab]??tab:tab]));
  return [...shared,...entries,['Undo',null],['Redo',null],...(extras[kind]??[])].map(([label,tab,target=label,id=commandId(label)])=>({
    ...commandFor(id,kind,label),tab,target,
  }));
}

export const commandEvent='skyspace-inspector-command';
export function dispatchCommand(tab,target){if(tab)window.dispatchEvent(new CustomEvent(commandEvent,{detail:{tab,target}}));}

