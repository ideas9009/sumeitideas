import React, {useState} from 'react';
import {Icon} from './icons.jsx';
import {detachEditor, isDetachedEditor} from './editorNavigation.js';
import {flushFile} from './workspaceStore.js';

export function EditorWindowButton({storageError,fileId}) {
  const [message, setMessage] = useState('');
  if (isDetachedEditor()) return null;

  function open() {
    if (storageError) {
      setMessage('Browser storage is unavailable. Export the file to keep your changes.');
      return;
    }
    setMessage('');
    detachEditor(setMessage,()=>flushFile(fileId));
  }

  return <div className="editor-window-action">
    <button type="button" className="soft-button editor-window-button" title="Open in window" aria-label="Open in window" onClick={open}>
      <Icon name="window" size={17} />
      <span>Open in window</span>
    </button>
    {message && <p className="editor-window-message" role="status">{message}</p>}
  </div>;
}
