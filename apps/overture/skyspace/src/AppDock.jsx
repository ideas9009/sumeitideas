import React, {useLayoutEffect, useRef, useState} from 'react';
import {apps} from './data.js';
import {Icon} from './icons.jsx';

const destinations = [['home', 'Home'], ...Object.entries(apps).map(([key, app]) => [key, app.name]), ['fonts', 'Fonts']];

function measure(dock) {
  const left = dock.getBoundingClientRect().left;
  return Array.from(dock.querySelectorAll('[data-destination]'), button => {
    const box = button.getBoundingClientRect();
    return {key:button.dataset.destination, width:box.width, center:box.left - left + box.width / 2};
  });
}

function nearestStop(stops, center) {
  return stops.reduce((nearest, stop) =>
    Math.abs(stop.center - center) < Math.abs(nearest.center - center) ? stop : nearest);
}

function magneticPosition(stops, desired, captured) {
  const center = Math.max(stops[0].center, Math.min(desired, stops.at(-1).center));

  // Capture the whole pill near a button. A wider release zone keeps small
  // movements from shaking it loose while the pointer is still down.
  if (captured && Math.abs(captured.center - center) <= captured.width * .58) {
    return {position:captured, captured};
  }
  const nearest = nearestStop(stops, center);
  if (Math.abs(nearest.center - center) <= nearest.width * .36) {
    return {position:nearest, captured:nearest};
  }

  const rightIndex = Math.max(1, stops.findIndex(stop => stop.center >= center));
  const left = stops[rightIndex - 1];
  const right = stops[rightIndex];
  const progress = (center - left.center) / (right.center - left.center);
  return {position:{center, width:left.width + (right.width - left.width) * progress}, captured:null};
}

export function AppDock({active, onSelect}) {
  const dock = useRef(null);
  const pointer = useRef(null);
  const skipClick = useRef(false);
  const [stops, setStops] = useState([]);
  const [drag, setDrag] = useState(null);

  useLayoutEffect(() => {
    function resize() { setStops(measure(dock.current)); }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(dock.current);
    return () => observer.disconnect();
  }, []);

  function start(event) {
    const button = event.target.closest('[data-destination]');
    if (!button || !event.isPrimary || event.button !== 0) return;
    skipClick.current = false;
    if (active && button.dataset.destination !== active) return;
    const positions = measure(event.currentTarget);
    const startStop = positions.find(stop => stop.key === button.dataset.destination);
    pointer.current = {id:event.pointerId, x:event.clientX, positions, startStop, captured:startStop, dragging:false};
  }

  function move(event) {
    const gesture = pointer.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const delta = event.clientX - gesture.x;
    if (!gesture.dragging) {
      if (Math.abs(delta) < 6) return;
      gesture.dragging = true;
      skipClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const next = magneticPosition(gesture.positions, gesture.startStop.center + delta, gesture.captured);
    gesture.captured = next.captured;
    setDrag(next);
  }

  function end(event) {
    const gesture = pointer.current;
    if (gesture?.id !== event.pointerId) return;
    pointer.current = null;
    setDrag(null);
    if (gesture.dragging && event.type === 'pointerup') {
      const center = gesture.startStop.center + event.clientX - gesture.x;
      const {captured} = magneticPosition(gesture.positions, center, gesture.captured);
      const {key} = captured ?? nearestStop(gesture.positions, center);
      if (key !== active) onSelect(key);
    }
  }

  const position = drag?.position ?? stops.find(stop => stop.key === active);
  return <nav className="skyspace-dock" aria-label="Skyspace apps">
    <div ref={dock} className="skyspace-dock-inner app-dock" data-dragging={drag ? 'true' : undefined}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={event => { if (event.target === event.currentTarget) end(event); }}
      onPointerLeave={event => { if (!pointer.current?.dragging) end(event); }}>
      <span aria-hidden="true" className="dock-slider" data-visible={Boolean(position)} data-magnetized={drag?.captured ? true : undefined}
        style={position ? {width:position.width, transform:'translateX(' + (position.center - position.width / 2) + 'px)'} : undefined}/>
      {destinations.map(([key,label]) =>
        <button key={key} type="button" data-destination={key} data-snap={drag?.captured?.key === key || undefined}
          className={key === 'home' ? 'skyspace-dock-home' : undefined}
          aria-current={active === key ? 'page' : undefined}
          aria-label={key === 'home' ? label : undefined}
          title={key === 'home' ? label : undefined}
          onClick={event => {
            if (skipClick.current && event.detail !== 0) return;
            onSelect(key);
          }}>
          <Icon name={key} size={key === 'home' ? 20 : 19}/>
          {key !== 'home' && <span>{label}</span>}
        </button>
      )}
    </div>
  </nav>;
}

