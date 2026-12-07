import React, {useEffect, useRef, useState} from 'react';
import {downloadFile} from './data.js';
import {buildCaptionFile, formatProductionTime, parseProductionTime} from './productionFormats.js';
import {scriptEmotions, scriptWheelKeys} from './ScriptWheel.jsx';
import {WriteSymbol} from './icons.jsx';

export const screenplayStyles = {
  scene: ['Scene heading', 'h2'],
  action: ['Action', 'p'],
  character: ['Character', 'p'],
  dialogue: ['Dialogue', 'p'],
  parenthetical: ['Parenthetical', 'p'],
  transition: ['Transition', 'p'],
};

export const screenplayTemplate = [
  '<h2 class="script-scene">INT. LOCATION - DAY</h2>',
  '<p class="script-action">Describe what the audience can see or hear.</p>',
  '<p class="script-character">CHARACTER</p>',
  '<p class="script-parenthetical">(quietly)</p>',
  '<p class="script-dialogue">Write the character’s dialogue here.</p>',
  '<p class="script-transition">CUT TO:</p>',
  '<p><br></p>',
].join('');

const productionModes = {
  Scripting: {icon:'movie', description:'Write and organize scenes'},
  Captions: {icon:'closed_caption', description:'Time captions and export SRT or WebVTT'},
  Transcriptions: {icon:'record_voice_over', description:'Add spoken entries with timestamps'},
};

export function ProductionToolbar({mode, onMode, onStyle, onTemplate, onOpenMedia, onMark, onHighlight, scenesOpen, onToggleScenes}) {
  return <div className="write-toolbar production-toolbar">
    <div className="production-mode" role="group" aria-label="Production mode">
      {Object.entries(productionModes).map(([name, {icon, description}]) => (
        <button type="button" className="script-mode-card" aria-pressed={mode === name} aria-labelledby={'script-mode-' + name} aria-describedby={'script-mode-description-' + name} key={name} onClick={() => onMode(name)}>
          <span className="script-mode-icon"><WriteSymbol name={icon} /></span>
          <span className="script-mode-copy">
            <strong id={'script-mode-' + name}>{name} Mode</strong>
            <small id={'script-mode-description-' + name}>{description}</small>
          </span>
          {mode === name && <span className="script-mode-selected"><WriteSymbol name="check_circle" /></span>}
        </button>
      ))}
    </div>
    <p className="production-guide">{mode
      ? 'Select the active mode again to turn it off.'
      : 'Choose a mode to enable its tools.'}</p>
    {mode === 'Scripting' && <>
      <div className="production-scripting-tools" role="group" aria-label="Screenplay tools">
        <button type="button" className="soft-button" aria-pressed={scenesOpen} onClick={onToggleScenes}><WriteSymbol name="left_panel_open" />Scenes</button>
        <button type="button" className="soft-button" onClick={() => onMark('scene')}><WriteSymbol name="movie" />Mark scene</button>
        <button type="button" className="soft-button" onClick={() => onMark('paragraph')}><WriteSymbol name="bookmark_add" />Mark paragraph</button>
        <label className="production-select">
          <WriteSymbol name="ink_highlighter" />
          <select aria-label="Highlight emotion" value="" onChange={event => {
            const emotion = scriptEmotions.find(([name]) => name === event.target.value);
            if (emotion) onHighlight(...emotion);
          }}>
            <option value="" disabled>Highlight emotion</option>
            {scriptEmotions.map(([label]) => <option key={label}>{label}</option>)}
          </select>
        </label>
        <label className="production-select">
          <WriteSymbol name="title" />
          <select value="" aria-label="Screenplay style" onChange={event => onStyle(event.target.value)}>
            <option value="" disabled>Screenplay style</option>
            {Object.entries(screenplayStyles).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button type="button" className="soft-button" onClick={onTemplate}><WriteSymbol name="note_add" />Insert scene template</button>
      </div>
      <p className="production-guide script-shortcut"><span>Place the cursor to mark a scene or paragraph. Select text to highlight an emotion.</span><span><kbd>{scriptWheelKeys}</kbd> for quick tools</span></p>
    </>}
    {(mode === 'Captions' || mode === 'Transcriptions') && <div className="production-media-mode">
      <p className="production-guide">{mode === 'Captions'
        ? 'Write timed captions for a clip and export them as SRT or WebVTT.'
        : 'Play a recording and add speaker-labeled, timestamped entries to your document.'}</p>
      <button type="button" className="soft-button script-labeled-action" onClick={() => onOpenMedia(mode)}><WriteSymbol name="arrow_forward" />{mode === 'Captions' ? 'Open caption editor' : 'Open transcription editor'}</button>
    </div>}
  </div>;
}

export function ProductionDialog({mode, file, onChange, onClose, onInsertTranscript}) {
  const modal = useRef(null);
  const player = useRef(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const captions = file.captions ?? [];

  useEffect(() => { modal.current.showModal(); }, []);
  useEffect(() => {
    if (!mediaFile) return;
    const url = URL.createObjectURL(mediaFile);
    setMediaUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [mediaFile]);

  function changeCaptions(update) {
    onChange(latest => ({captions: update(latest.captions ?? [])}));
    setError('');
  }
  function changeCue(id, update) {
    changeCaptions(items => items.map(cue => cue.id === id ? {...cue, ...update} : cue));
  }
  function playhead() {
    return Math.round((player.current?.currentTime ?? 0) * 1000);
  }
  function addCue() {
    const previousEnd = captions.at(-1)?.end;
    const start = mediaUrl ? playhead() : parseProductionTime(previousEnd ?? '') ?? 0;
    const cue = {id: crypto.randomUUID(), start: formatProductionTime(start), end: formatProductionTime(start + 2000), text: ''};
    changeCaptions(items => [...items, cue]);
  }
  function exportCaptions(format) {
    try {
      const content = buildCaptionFile(captions, format);
      downloadFile((file.title.trim() || 'Captions') + '.' + format, content, format === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8');
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  }
  function insertTranscript(event) {
    event.preventDefault();
    const time = timestamp.trim() ? parseProductionTime(timestamp) : null;
    if (timestamp.trim() && time === null) {
      setError('Enter a time like 00:01:24.500.');
      return;
    }
    modal.current.close();
    onInsertTranscript({speaker: speaker.trim(), transcript: transcript.trim(), time});
  }

  return <dialog ref={modal} className="write-dialog production-dialog" aria-labelledby="production-dialog-title" onCancel={onClose}>
    <div className="production-dialog-header">
      <div className="script-dialog-title"><span className="script-mode-icon"><WriteSymbol name={productionModes[mode].icon} /></span><h2 id="production-dialog-title">{mode === 'Captions' ? 'Caption editor' : 'Transcription editor'}</h2></div>
      <button type="button" className="write-tool" aria-label="Close editor" title="Close editor" onClick={onClose}><WriteSymbol name="close" /></button>
    </div>
    <p className="production-guide">{mode === 'Captions' ? 'Add a cue, set its timing and text, then export the captions.' : 'Enter what was said, add a speaker or timestamp, and insert the entry into your document.'}</p>
    <label className="production-media"><span className="script-labeled-action"><WriteSymbol name="upload_file" />Open local audio or video</span>
      <input type="file" accept="audio/*,video/*" onChange={event => {
        const chosen = event.target.files?.[0];
        if (chosen) { setMediaFile(chosen); setError(''); }
      }} />
    </label>
    {mediaUrl && (mediaFile?.type.startsWith('video/')
      ? <video ref={player} src={mediaUrl} controls preload="metadata" onError={() => setError('This browser could not play the selected media.')} />
      : <audio ref={player} src={mediaUrl} controls preload="metadata" onError={() => setError('This browser could not play the selected media.')} />)}
    {mode === 'Transcriptions' ? <form className="production-transcript" onSubmit={insertTranscript}>
      <div className="production-time-fields">
        <label>Speaker <input value={speaker} maxLength={100} onChange={event => setSpeaker(event.target.value)} placeholder="Speaker name" /></label>
        <label>Timestamp <input value={timestamp} maxLength={24} onChange={event => setTimestamp(event.target.value)} placeholder="00:00:00.000" /></label>
        {mediaUrl && <button type="button" className="soft-button" onClick={() => setTimestamp(formatProductionTime(playhead()))}><WriteSymbol name="schedule" />Use playhead</button>}
      </div>
      <label>Transcript text <textarea rows={4} value={transcript} onChange={event => setTranscript(event.target.value)} required /></label>
      <button className="primary" disabled={!transcript.trim()}><WriteSymbol name="add" />Insert transcript entry</button>
    </form> : <div className="production-caption-editor">
      <div className="production-time-fields">
        <button type="button" className="primary" disabled={captions.length >= 2000} onClick={addCue}><WriteSymbol name="add" />Add caption</button>
        <button type="button" className="soft-button" disabled={!captions.length} onClick={() => exportCaptions('srt')}><WriteSymbol name="download" />Export SRT</button>
        <button type="button" className="soft-button" disabled={!captions.length} onClick={() => exportCaptions('vtt')}><WriteSymbol name="download" />Export WebVTT</button>
      </div>
      {captions.length === 0 && <p>Add captions with a start time, end time, and text.</p>}
      <ol className="production-cues">
        {captions.map(cue => <li key={cue.id}>
          <div className="production-time-fields">
            <label>Start <input maxLength={24} value={cue.start} onChange={event => changeCue(cue.id,{start:event.target.value})} /></label>
            <label>End <input maxLength={24} value={cue.end} onChange={event => changeCue(cue.id,{end:event.target.value})} /></label>
            {mediaUrl && <>
              <button type="button" className="soft-button" onClick={() => changeCue(cue.id, {start:formatProductionTime(playhead())})}>Set start</button>
              <button type="button" className="soft-button" onClick={() => changeCue(cue.id, {end:formatProductionTime(playhead())})}>Set end</button>
            </>}
            <button type="button" className="soft-button" onClick={() => changeCaptions(items => items.filter(item => item.id !== cue.id))}><WriteSymbol name="delete" />Remove</button>
          </div>
          <label>Caption text <textarea rows={2} value={cue.text} maxLength={2000} onChange={event => changeCue(cue.id,{text:event.target.value})} /></label>
        </li>)}
      </ol>
    </div>}
    {error && <p className="production-error" role="alert">{error}</p>}
  </dialog>;
}

