import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {animationBatches, animationKind, normalizeTransition, sizeFor} from './stageModel.js';
import {animationFrames, motionVector, playCue, transitionFrames} from './stageMotion.js';
import {Icon} from './icons.jsx';

function Scene({slide,previous,canvas,mode,advance,action,audio}) {
  const stage = useRef(null);
  const incoming = useRef(null);
  const outgoing = useRef(null);
  const [moving,setMoving] = useState(false);
  const transition = normalizeTransition(slide.stageTransition,slide.transition);
  const ratio = sizeFor(slide).ratio;

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = new Set();
    const running = new Set();
    const objects = new Map([...incoming.current.querySelectorAll('[data-stage-object]')].map(node => [node.dataset.stageObject,node]));
    const animated = mode === 'transition' ? [] : (slide.animations ?? []);
    const batches = animationBatches(reduced ? animated.map(entry => ({...entry,duration:0})) : animated);
    const known = new Set();
    const positions = new Map();
    let cursor = 0;
    let busy = true;
    let autoAdvance;
    const shouldTransition = mode !== 'animation' && transition.effect !== 'none';
    const transitionTime = shouldTransition && !reduced ? transition.duration : 0;
    if (mode === 'animation' && batches.length) setMoving(true);

    for (const entry of animated) {
      if (known.has(entry.objectId)) continue;
      known.add(entry.objectId);
      const node = objects.get(entry.objectId);
      if (node && animationKind(entry.effect) === 'Entrance') node.style.visibility = 'hidden';
    }

    function later(callback,delay) {
      const timer = window.setTimeout(() => {timers.delete(timer);callback();},delay);
      timers.add(timer);
      return timer;
    }
    function animate(node,frames,options,finish) {
      if (!node || !frames?.length || !options.duration) {
        finish?.();
        return;
      }
      const animation = node.animate(frames,options);
      running.add(animation);
      animation.onfinish = () => {
        finish?.();
        animation.cancel();
        running.delete(animation);
      };
    }
    function execute(entry) {
      const node = objects.get(entry.objectId);
      if (!node) return;
      const kind = animationKind(entry.effect);
      if (kind === 'Entrance') node.style.visibility = 'visible';
      const displacement = motionVector(entry.direction,entry.distance,stage.current.getBoundingClientRect());
      const current = positions.get(entry.objectId) ?? {x:0,y:0};
      const frames = animationFrames(entry,displacement);
      const path = kind === 'Motion paths';
      const finish = () => {
        if (kind === 'Exit') node.style.visibility = 'hidden';
        if (path && entry.effect !== 'loop') {
          const next = {x:current.x+displacement.x,y:current.y+displacement.y};
          positions.set(entry.objectId,next);
          node.style.translate = next.x + 'px ' + next.y + 'px';
        }
      };
      const content = node.firstElementChild;
      const animateObject = path ? content : node;
      animate(animateObject,frames,{duration:entry.duration,iterations:entry.repeat,easing:'ease-in-out',fill:'both'},finish);
    }
    function advanceTimer() {
      if (mode !== 'show' || transition.after === null) return;
      autoAdvance = later(() => advance(),transition.after);
    }
    function playBatch() {
      const batch = batches[cursor++];
      busy = true;
      setMoving(true);
      for (const {entry,start} of batch.steps) later(() => execute(entry),start);
      later(ready,batch.length);
    }
    function ready() {
      busy = false;
      setMoving(false);
      if (cursor < batches.length && (mode === 'animation' || !batches[cursor].onClick)) playBatch();
      else if (cursor === batches.length) advanceTimer();
    }
    function morph() {
      const nextCanvas = incoming.current.firstElementChild;
      const previousCanvas = outgoing.current.firstElementChild;
      const old = new Map([...previousCanvas.querySelectorAll('[data-stage-object]')].map(node => [node.dataset.stageObject,node]));
      const options = {duration:transitionTime,easing:'ease-in-out',fill:'both'};
      animate(nextCanvas,[{background:previousCanvas.style.background},{background:nextCanvas.style.background}],options);
      previousCanvas.style.background = 'transparent';
      previousCanvas.removeAttribute('data-motif');
      for (const [id,nextNode] of objects) {
        const oldNode = old.get(id);
        if (!oldNode) {
          animate(nextNode,[{opacity:0},{opacity:1}],options);
          continue;
        }
        old.delete(id);
        const from = oldNode.getBoundingClientRect();
        const to = nextNode.getBoundingClientRect();
        oldNode.style.visibility = 'hidden';
        if (!to.width || !to.height || nextNode.style.visibility === 'hidden') continue;
        const transform = 'translate(' + (from.x-to.x) + 'px,' + (from.y-to.y) + 'px) scale(' + (from.width/to.width) + ',' + (from.height/to.height) + ')';
        animate(nextNode,[{transform,transformOrigin:'top left'},{transform:'none',transformOrigin:'top left'}],options);
      }
      for (const node of old.values()) animate(node,[{opacity:1},{opacity:0}],options,() => {node.style.visibility = 'hidden';});
    }
    action.current = source => {
      if (mode !== 'show') return;
      if (busy) {
        if (source !== 'canvas' && cursor === batches.length) advance();
        return;
      }
      if (cursor < batches.length) playBatch();
      else if (source !== 'canvas' || transition.onClick) {
        window.clearTimeout(autoAdvance);
        advance();
      }
    };

    if (shouldTransition) playCue(audio,transition.sound);
    if (transitionTime) {
      const effect = transition.effect;
      const direction = transition.direction;
      if (outgoing.current) {
        animate(outgoing.current,transitionFrames(effect,direction,true),{duration:transitionTime,easing:'ease-in-out',fill:'both'});
        later(() => {if (outgoing.current) outgoing.current.hidden = true;},transitionTime);
      }
      if (effect === 'morph' && outgoing.current) morph();
      else {
        const frames = effect === 'uncover' && !outgoing.current ? transitionFrames('fade',direction) : transitionFrames(effect,direction);
        animate(incoming.current,frames,{duration:transitionTime,easing:'ease-in-out',fill:'both'});
      }
      setMoving(true);
    } else if (outgoing.current) outgoing.current.hidden = true;
    later(ready,transitionTime);
    return () => {
      action.current = null;
      for (const timer of timers) window.clearTimeout(timer);
      for (const animation of running) animation.cancel();
    };
  }, []);

  const usePrevious = previous && mode !== 'animation' && !['none','flash'].includes(transition.effect);
  return <div className="present-canvas stage-scene" ref={stage} data-effect={transition.effect} aria-busy={moving}
    style={{'--stage-ratio':ratio}} onClick={() => action.current?.('canvas')}>
    {usePrevious && <div className="stage-scene-layer stage-scene-out" ref={outgoing} aria-hidden="true">{canvas(previous,transition.effect === 'morph')}</div>}
    <div className="stage-scene-layer stage-scene-in" ref={incoming}>{canvas(slide,true)}</div>
  </div>;
}

export function StagePlayback({slides,start,canvas,mode,onClose,audio}) {
  const [scene,setScene] = useState({index:start,previous:start > 0 ? start-1 : null,run:0});
  const action = useRef(null);
  const overlay = useRef(null);
  const presenter=mode==='presenter';
  const showing=mode==='show'||presenter;
  const [timer,setTimer]=useState({base:0,since:Date.now()});
  const [clock,setClock]=useState(Date.now());
  useEffect(()=>{
    if(!presenter||timer.since===null)return;
    const id=window.setInterval(()=>setClock(Date.now()),250);
    return ()=>window.clearInterval(id);
  },[presenter,timer.since]);
  const seconds=Math.floor((timer.base+(timer.since===null?0:Math.max(0,clock-timer.since)))/1000);
  const elapsed=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  function toggleTimer(){
    const now=Date.now();setClock(now);
    setTimer(timer.since===null?{...timer,since:now}:{base:timer.base+now-timer.since,since:null});
  }
  function resetTimer(){const now=Date.now();setClock(now);setTimer({base:0,since:timer.since===null?null:now});}
  const index = scene.index;
  function navigate(next) {
    if (!showing || next < 0 || next >= slides.length || next === index) return;
    setScene({index:next,previous:index,run:scene.run+1});
  }
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab') {
        const buttons = overlay.current.querySelectorAll('button:not(:disabled)');
        const first = buttons[0];
        const last = buttons[buttons.length-1];
        if (!overlay.current.contains(document.activeElement) || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      if (!showing || !['ArrowLeft','ArrowUp','PageUp','ArrowRight','ArrowDown','PageDown','Home','End',' '].includes(event.key)) return;
      if (event.key === ' ' && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (event.key === 'Home') navigate(0);
      else if (event.key === 'End') navigate(slides.length-1);
      else if (['ArrowLeft','ArrowUp','PageUp'].includes(event.key)) navigate(index-1);
      else action.current?.('button');
    }
    window.addEventListener('keydown',handleKey);
    return () => window.removeEventListener('keydown',handleKey);
  });
  const name = presenter ? 'Presenter View' : showing ? 'Slide presentation' : mode === 'animation' ? 'Animation preview' : 'Transition preview';
  return <div className={'present-overlay'+(presenter?' presenter-view':'')} ref={overlay} role="dialog" aria-modal="true" aria-label={name}>
    <button autoFocus className="present-close soft-button" onClick={onClose}><Icon name="close" /> Close</button>
    <div className="present-current"><Scene key={scene.run} slide={slides[index]} previous={slides[scene.previous]} mode={presenter?'show':mode} advance={() => navigate(index+1)} action={action} audio={audio} canvas={canvas} />
    <div className="present-controls">
      {showing ? <>
        <button className="soft-button" disabled={index === 0} onClick={() => navigate(index-1)}>Previous slide</button>
        <span aria-live="polite">{index+1} / {slides.length}</span>
        <button className="soft-button" onClick={() => action.current?.('button')}>Next step</button>
        <button className="soft-button" disabled={index === slides.length-1} onClick={() => navigate(index+1)}>Next slide</button>
      </> : <button className="soft-button" onClick={() => setScene({...scene,run:scene.run+1})}>Replay</button>}
    </div></div>
    {presenter&&<aside className="presenter-notes">
      <div className="presenter-timer"><output aria-label="Elapsed time">{elapsed}</output>
        <button className="soft-button" onClick={toggleTimer}>{timer.since===null?'Resume timer':'Pause timer'}</button>
        <button className="soft-button" onClick={resetTimer}>Reset timer</button></div>
      <h2>Next slide</h2>{slides[index+1]?<div className="presenter-next">{canvas(slides[index+1],false)}</div>:<p>End of presentation</p>}
      <h2>Speaker notes</h2><p className="presenter-note-text">{slides[index].notes||'No notes for this slide.'}</p>
      <nav className="presenter-jump" aria-label="Jump to slide">{slides.map((_,i)=><button key={i} className="soft-button" aria-current={i===index?'page':undefined} onClick={()=>navigate(i)}>{i+1}</button>)}</nav>
    </aside>}
  </div>;
}
