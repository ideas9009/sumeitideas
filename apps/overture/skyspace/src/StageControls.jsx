import React,{useState} from 'react';
import {
  defaultAnimation, designs, designVariants, directionalEffects, directionalTransitions, directions, effectGroups, effectLabels,
  designFor, maxAnimations, normalizeTransition, slideCues, slideSizes, transitionGroups, triggers,
} from './stageModel.js';

function Options({values}) {
  return Object.entries(values).map(([value,label]) => <option key={value} value={value}>{label}</option>);
}

function NumberField({label,value,min,max,step=1,onChange}) {
  return <label>{label}<input type="number" min={min} max={max} step={step} key={value} defaultValue={value} onBlur={event => {
    const next = event.currentTarget.valueAsNumber;
    const result = Number.isFinite(next) ? Math.min(max,Math.max(min,next)) : value;
    event.currentTarget.value = result;
    if (result !== value) onChange(result);
  }} onKeyDown={event => {if (event.key === 'Enter') event.currentTarget.blur();}} /></label>;
}

function Gallery({groups,active,onSelect,disabled}) {
  return <div className="stage-gallery">
    {Object.entries(groups).map(([group,items]) => <div key={group} className="stage-gallery-group" role="group" aria-label={group}>
      <span>{group}</span>
      <div>{Object.entries(items).map(([value,name]) => <button className="soft-button" key={value} disabled={disabled} aria-pressed={active === value} onClick={() => onSelect(value)}>{name}</button>)}</div>
    </div>)}
  </div>;
}

export function StageDesign({slide,updateSlide,applyToDeck}) {
  const design = designFor(slide);
  const start = slide.background ?? design.background;
  const end = slide.backgroundEnd ?? design.accent;
  const appearance = {theme:slide.theme, designVariant:slide.designVariant, size:slide.size, background:slide.background, backgroundEnd:slide.backgroundEnd, backgroundAngle:slide.backgroundAngle, hideMotif:slide.hideMotif};
  return <div className="stage-panel">
    <div className="stage-design-gallery" role="group" aria-label="Slide themes">
      {Object.entries(designs).map(([theme,item]) => <button key={theme} className="stage-design-card" aria-pressed={theme === slide.theme} onClick={() => updateSlide({theme,background:undefined,backgroundEnd:undefined,hideMotif:false})}>
        <span aria-hidden="true" className="stage-design-preview" style={{background:item.background,color:item.foreground,'--stage-sample-accent':item.accent}}>Aa</span>
        <span>{item.name}</span>
      </button>)}
    </div>
    <div className="ribbon-row">
      <label>Slide size <select aria-label="Slide size" value={slide.size ?? 'wide'} onChange={event => updateSlide({size:event.target.value})}><Options values={Object.fromEntries(Object.entries(slideSizes).map(([size,item]) => [size,item.name]))} /></select></label>
      <label>Variant <select aria-label="Variant" value={slide.designVariant ?? 'original'} onChange={event => updateSlide({designVariant:event.target.value})}><Options values={designVariants} /></select></label>
      <label>Background <select aria-label="Background" value={slide.backgroundEnd ? 'gradient' : slide.background ? 'solid' : 'theme'} onChange={event => {
        const fill = event.target.value;
        updateSlide({background:fill === 'theme' ? undefined : start,backgroundEnd:fill === 'gradient' ? end : undefined});
      }}><option value="theme">Theme</option><option value="solid">Solid</option><option value="gradient">Gradient</option></select></label>
      <label className="color-label">Start color <input type="color" value={start} onChange={event => updateSlide({background:event.target.value})} /></label>
      {slide.backgroundEnd && <>
        <label className="color-label">End color <input type="color" value={end} onChange={event => updateSlide({backgroundEnd:event.target.value})} /></label>
        <NumberField label="Angle (°)" value={slide.backgroundAngle ?? 135} min={0} max={360} onChange={backgroundAngle => updateSlide({backgroundAngle})} />
      </>}
      <label><input type="checkbox" checked={!slide.hideMotif} onChange={event => updateSlide({hideMotif:!event.target.checked})} /> Theme decoration</label>
      <button className="soft-button" onClick={() => applyToDeck(appearance)}>Apply design to all slides</button>
    </div>
  </div>;
}

export function StageTransitions({slide,updateSlide,applyToDeck,preview}) {
  const transition = normalizeTransition(slide.stageTransition,slide.transition);
  const change = changes => updateSlide({stageTransition:{...transition,...changes}});
  return <div className="stage-panel">
    <Gallery groups={transitionGroups} active={transition.effect} onSelect={effect => change({effect})} />
    <div className="ribbon-row">
      <button className="soft-button" onClick={preview}>Preview transition</button>
      <label>Direction <select aria-label="Direction" disabled={!directionalTransitions.includes(transition.effect)} value={transition.direction} onChange={event => change({direction:event.target.value})}><Options values={directions} /></select></label>
      <NumberField label="Duration (s)" value={transition.duration/1000} min={.1} max={10} step={.1} onChange={seconds => change({duration:Math.round(seconds*1000)})} />
      <label>Sound <select aria-label="Sound" value={transition.sound} onChange={event => change({sound:event.target.value})}><Options values={slideCues} /></select></label>
      <label><input type="checkbox" checked={transition.onClick} disabled={transition.after === null} onChange={event => change({onClick:event.target.checked})} /> Advance on click</label>
      <label><input type="checkbox" checked={transition.after !== null} onChange={event => change(event.target.checked ? {after:5000} : {after:null,onClick:true})} /> Advance after</label>
      {transition.after !== null && <NumberField label="Advance (s)" value={transition.after/1000} min={.5} max={120} step={.1} onChange={seconds => change({after:Math.round(seconds*1000)})} />}
      <button className="soft-button" onClick={() => applyToDeck({stageTransition:transition})}>Apply transition to all slides</button>
    </div>
  </div>;
}

export function StageAnimations({objects,animations,selectedId,selectObject,objectName,update,preview}) {
  const [index,setIndex] = useState(null);
  const [adding,setAdding] = useState(true);
  const active = animations[index];
  const names = new Map(objects.map(item => [item.id,objectName(item)]));
  const canAdd = !!selectedId && animations.length < maxAnimations;
  function selectEntry(next) {
    setIndex(next);
    selectObject(animations[next].objectId);
    setAdding(false);
  }
  function edit(changes) {
    update(animations.map((entry,i) => i === index ? {...entry,...changes} : entry));
  }
  function chooseEffect(effect) {
    if (!pickingNew) {
      edit({effect});
      return;
    }
    update([...animations,{...defaultAnimation,objectId:selectedId,effect}]);
    setIndex(animations.length);
    setAdding(false);
  }
  function reorder(offset) {
    const next = index + offset;
    const reordered = [...animations];
    [reordered[next],reordered[index]] = [reordered[index],reordered[next]];
    update(reordered);
    setIndex(next);
  }
  function remove() {
    update(animations.filter((_,i) => i !== index));
    setIndex(null);
    setAdding(true);
  }
  const pickingNew = adding || !active || active.objectId !== selectedId;
  return <div className="stage-panel">
    <div className="ribbon-row">
      <button className="soft-button" disabled={!animations.length} onClick={preview}>Preview all animations</button>
      <label>Object <select aria-label="Object" value={selectedId ?? ''} onChange={event => {
        selectObject(event.target.value || null);
        setAdding(true);
      }}><option value="">Select an object</option>{objects.map(item => <option key={item.id} value={item.id}>{names.get(item.id)}</option>)}</select></label>
      <button className="soft-button" disabled={!canAdd} onClick={() => setAdding(true)} aria-pressed={pickingNew}>Add effect</button>
      <span role="status">{pickingNew ? selectedId ? animations.length >= maxAnimations ? 'Animation limit reached' : 'Choose an effect to add' : 'Select an object to animate' : 'Choose an effect to replace the selected step'}</span>
    </div>
    <Gallery groups={effectGroups} active={!pickingNew && active.effect} disabled={pickingNew && !canAdd} onSelect={chooseEffect} />
    <div className="stage-animation-pane">
      <div className="stage-animation-order">
        <strong>Animation pane</strong>
        {animations.length ? <ol>{animations.map((entry,i) => <li key={i}>
          <button className="soft-button" aria-pressed={i === index && !adding} onClick={() => selectEntry(i)}>{names.get(entry.objectId) ?? 'Object'} · {effectLabels[entry.effect]} <small>{triggers[entry.trigger]}</small></button>
        </li>)}</ol> : <span>No animations on this slide</span>}
      </div>
      {active && !pickingNew && <div className="stage-animation-options ribbon-row">
        <label>Start <select aria-label="Start" value={active.trigger} onChange={event => edit({trigger:event.target.value})}><Options values={triggers} /></select></label>
        <NumberField label="Duration (s)" value={active.duration/1000} min={.1} max={10} step={.1} onChange={seconds => edit({duration:Math.round(seconds*1000)})} />
        <NumberField label="Delay (s)" value={active.delay/1000} min={0} max={15} step={.1} onChange={seconds => edit({delay:Math.round(seconds*1000)})} />
        <NumberField label="Repeat" value={active.repeat} min={1} max={10} onChange={repeat => edit({repeat:Math.round(repeat)})} />
        {directionalEffects.includes(active.effect) && <label>Direction <select aria-label="Direction" value={active.direction} onChange={event => edit({direction:event.target.value})}><Options values={directions} /></select></label>}
        {Object.hasOwn(effectGroups['Motion paths'],active.effect) && <NumberField label="Distance (%)" value={active.distance} min={5} max={90} onChange={distance => edit({distance:Math.round(distance)})} />}
        <button className="soft-button" disabled={index === 0} onClick={() => reorder(-1)}>Move earlier</button>
        <button className="soft-button" disabled={index === animations.length-1} onClick={() => reorder(1)}>Move later</button>
        <button className="soft-button" disabled={animations.length >= maxAnimations} onClick={() => {
          update([...animations.slice(0,index+1),{...active},...animations.slice(index+1)]);
          setIndex(index+1);
        }}>Duplicate effect</button>
        <button className="soft-button" onClick={remove}>Remove effect</button>
      </div>}
    </div>
  </div>;
}
