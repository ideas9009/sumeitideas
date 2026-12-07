import React, {useEffect, useRef, useState} from 'react';
import {WriteSymbol} from './icons.jsx';

const paths = {
  rectangle: 'M0 0H100V100H0Z',
  ellipse: 'M50 0a50 50 0 1 0 0 100 50 50 0 1 0 0-100Z',
  diamond: 'm50 0 50 50-50 50L0 50Z',
  triangle: 'm50 0 50 100H0Z',
};
export const scriptShapes = Object.keys(paths);
export const shapeLabel = shape => shape[0].toUpperCase() + shape.slice(1);

export function ShapeGraphic({shape}) {
  return <svg className="script-shape-graphic" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={paths[shape]} fill="currentColor" />
  </svg>;
}

export function ShapePicker({onInsert}) {
  const [open, setOpen] = useState(false);
  const picker = useRef(null);
  const trigger = useRef(null);
  const first = useRef(null);
  useEffect(() => {
    if (!open) return;
    first.current.focus();
    function dismiss(event) {
      if (!picker.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return <div className="script-shape-picker" ref={picker} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    trigger.current.focus();
  }}>
    <button ref={trigger} type="button" className="soft-button script-labeled-action" aria-expanded={open}
      aria-controls={open ? 'script-shape-options' : undefined} onClick={() => setOpen(value => !value)}>
      <WriteSymbol name="shape_line" /> Shapes <WriteSymbol name="chevron_down" />
    </button>
    {open && <div id="script-shape-options" className="script-shape-options" role="group" aria-label="Insert shape">
      {scriptShapes.map((shape, index) => <button key={shape} ref={index === 0 ? first : undefined} type="button"
        aria-label={shapeLabel(shape)} onClick={() => {setOpen(false); onInsert(shape);}}>
        <ShapeGraphic shape={shape} />
      </button>)}
    </div>}
  </div>;
}
