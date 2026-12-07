import React, {useEffect, useId, useRef, useState} from 'react';
import {Icon} from './icons.jsx';
import {fontFamilyStyle, starterFontNames, useSavedFonts} from './fontLibrary.js';
import {loadScriptFont, systemFontNames} from './scriptFonts.js';

const pageSize = 24;

export function FontPreview({family, children}) {
  useEffect(() => { loadScriptFont(family); }, [family]);
  return <span className="font-preview-text" style={fontFamilyStyle(family)}>{children}</span>;
}

export function FontPicker({value, onChange, disabled}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const saved = useSavedFonts();
  const root = useRef(null);
  const trigger = useRef(null);
  const search = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open || disabled) return;
    search.current.focus();
    function dismiss(event) {
      if (!root.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, disabled]);

  function close() {
    setOpen(false);
    trigger.current.focus({preventScroll: true});
  }

  const matches = [...new Set([value, ...saved, ...systemFontNames, ...starterFontNames].filter(Boolean))]
    .filter(family => family.toLowerCase().includes(query.trim().toLowerCase()));

  return <div className="skyspace-font-picker" ref={root} onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    close();
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button type="button" className="font-picker-trigger" ref={trigger} aria-label="Font family" title={value || 'Choose font'}
      aria-expanded={open && !disabled} aria-controls={open && !disabled ? id : undefined} disabled={disabled}
      onClick={() => {setOpen(current => !current); setQuery(''); setLimit(pageSize);}}>
      {value ? <FontPreview family={value}>{value}</FontPreview> : <span>Choose font</span>}
      <Icon name="chevron" size={13} />
    </button>
    {open && !disabled && <div className="font-picker-popover" id={id} role="region" aria-label="Font choices">
      <input type="search" ref={search} aria-label="Filter font choices" placeholder="Find a font" value={query}
        onChange={event => {setQuery(event.target.value); setLimit(pageSize);}} />
      <div className="font-picker-results">
        {matches.slice(0,limit).map(family => <button type="button" key={family} aria-label={family} aria-pressed={value === family} onClick={() => {close(); onChange(family);}}>
          <span className="font-picker-name">{family}</span>
          <FontPreview family={family}>{family}</FontPreview>
        </button>)}
        {!matches.length && <p>No matching fonts. Browse more in Fonts on the Skyspace homepage.</p>}
        {matches.length > limit && <button className="font-show-more" type="button" onClick={() => setLimit(limit + pageSize)}>Show more fonts</button>}
      </div>
    </div>}
  </div>;
}
