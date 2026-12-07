import React, {useEffect, useRef, useState} from 'react';
import {WriteSymbol} from './icons.jsx';

export const scriptWheelKeys = 'Alt+G';

export function isScriptWheelShortcut(event) {
  const letter = event.key.toLowerCase() === 'g' || event.code === 'KeyG';
  return letter && event.altKey && !event.ctrlKey && !event.metaKey
    && !event.shiftKey && !event.repeat && !event.isComposing;
}

export const scriptEmotions = [
  ['Joy','#fff1a6'],
  ['Sadness','#c6e3fc'],
  ['Anger','#fbcbd0'],
  ['Fear','#ddd3fa'],
  ['Calm','#ccebd8'],
];

export function ScriptWheel({position, onClose, onHighlight, onMark}) {
  const first = useRef(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { first.current.focus({preventScroll:true}); }, []);
  return <div className="script-wheel-overlay" onPointerDown={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="script-wheel" role="dialog" aria-modal="true" aria-label="Script quick tools"
      style={{left:position.x,top:position.y}} onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
        if (event.key === 'Tab') {
          const buttons = [...event.currentTarget.querySelectorAll('button')];
          if (event.shiftKey && document.activeElement === buttons[0]) {
            event.preventDefault();
            buttons.at(-1)?.focus();
          } else if (!event.shiftKey && document.activeElement === buttons.at(-1)) {
            event.preventDefault();
            buttons[0]?.focus();
          }
        }
      }}>
      <div className="script-wheel-ring" aria-hidden="true" />
      <button type="button" ref={first} className="wheel-emotion-trigger" aria-expanded={expanded} onPointerEnter={() => setExpanded(true)} onClick={() => setExpanded(true)}><WriteSymbol name="ink_highlighter" />Emotions</button>
      {expanded && scriptEmotions.map(([label,color],index) => (
        <button key={label} type="button" className="wheel-emotion" data-slot={index} style={{'--emotion-color':color}} onClick={() => onHighlight(label,color)}>{label}</button>
      ))}
      <button type="button" className="wheel-scene" onClick={() => onMark('scene')}><WriteSymbol name="movie" />Mark scene</button>
      <button type="button" className="wheel-paragraph" onClick={() => onMark('paragraph')}><WriteSymbol name="bookmark_add" />Mark paragraph</button>
      <button type="button" className="wheel-close" aria-label="Close quick tools" onClick={onClose}><WriteSymbol name="close" /></button>
    </div>
  </div>;
}

export function ScriptMarkerDialog({marker, onSave, onClose}) {
  const dialog = useRef(null);
  const [label, setLabel] = useState(marker.label);
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="write-dialog script-marker-dialog" aria-labelledby="script-marker-heading" onCancel={onClose}>
    <form onSubmit={event => {
      event.preventDefault();
      if (!label.trim()) return;
      dialog.current.close();
      onSave(label.trim());
    }}>
      <h2 id="script-marker-heading">{marker.kind === 'scene' ? 'Name this scene' : 'Name this paragraph'}</h2>
      <label>Navigation label <input value={label} onChange={event => setLabel(event.target.value)} maxLength={120} autoFocus required /></label>
      <div className="dialog-actions">
        {marker.label && <button type="button" className="soft-button" onClick={() => {dialog.current.close(); onSave('');}}>Remove marker</button>}
        <button type="button" className="soft-button" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={!label.trim()}><WriteSymbol name="check_circle" />Save marker</button>
      </div>
    </form>
  </dialog>;
}

