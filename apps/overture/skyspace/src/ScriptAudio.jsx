import React, {useEffect, useRef, useState} from 'react';
import {WriteSymbol} from './icons.jsx';

const messages = {
  reading: 'Reading aloud…',
  paused: 'Paused.',
  empty: 'Add some text to the document to read aloud.',
  done: 'Finished reading.',
  error: 'Could not read aloud. Check that your browser has a text-to-speech voice available.',
};

export function ScriptAudio({sheet}) {
  const synth = window.speechSynthesis;
  const supported = Boolean(synth && window.SpeechSynthesisUtterance);
  const [state, setState] = useState('idle');
  const active = useRef(null);

  useEffect(() => {
    function cancel() {
      if (!active.current) return;
      active.current = null;
      synth.cancel();
    }
    function onHide() {
      cancel();
      setState('idle');
    }
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      cancel();
    };
  }, [synth]);

  function stop() {
    active.current = null;
    synth.cancel();
    setState('idle');
  }

  function play() {
    if (active.current) {
      if (state === 'paused') {
        synth.resume();
        setState('reading');
      } else {
        synth.pause();
        setState('paused');
      }
      return;
    }

    const text = Array.from(sheet.current.querySelectorAll('.paper, .write-box-text'), node => node.innerText)
      .join(' ').replace(/\s+/gu, ' ').trim();
    if (!text) {
      setState('empty');
      return;
    }
    const chunks = text.match(/.{1,180}(?:\s|$)|.{1,180}/gu);
    setState('reading');
    if (synth.paused) synth.resume();

    function speak(index) {
      const utterance = new window.SpeechSynthesisUtterance(chunks[index].trim());
      active.current = utterance;
      utterance.onend = () => {
        if (active.current !== utterance) return;
        if (index + 1 < chunks.length) speak(index + 1);
        else {
          active.current = null;
          setState('done');
        }
      };
      utterance.onerror = () => {
        if (active.current !== utterance) return;
        active.current = null;
        setState('error');
      };
      synth.speak(utterance);
    }
    speak(0);
  }

  const label = state === 'reading' ? 'Pause' : state === 'paused' ? 'Resume' : 'Read aloud';
  return <div className="write-toolbar script-audio" role="group" aria-label="Read aloud controls">
    <button className="primary script-audio-action" type="button" onClick={play} disabled={!supported}>
      <WriteSymbol name={state === 'reading' ? 'pause' : 'play_arrow'} /> {label}
    </button>
    <button className="soft-button script-audio-action" type="button" onClick={stop} disabled={state !== 'reading' && state !== 'paused'}>
      <WriteSymbol name="stop" /> Stop
    </button>
    <span className="production-guide" role="status">{supported ? messages[state] : 'Read aloud is unavailable in this browser.'}</span>
  </div>;
}
