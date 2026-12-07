import React, {useEffect, useState} from 'react';
import {fetchFontCatalog, setFontSaved, starterFontNames, useSavedFonts} from './fontLibrary.js';
import {FontPreview} from './FontPicker.jsx';
import {isFontName, loadScriptFont} from './scriptFonts.js';
import {Icon} from './icons.jsx';

const pageSize = 18;

export function FontGallery() {
  const saved = useSavedFonts();
  const [catalog, setCatalog] = useState(starterFontNames);
  const [status, setStatus] = useState('loading');
  const [query, setQuery] = useState('');
  const [sample, setSample] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [limit, setLimit] = useState(pageSize);
  const [exact, setExact] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchFontCatalog().then(({names, available}) => {
      if (!active) return;
      setCatalog(names);
      setStatus(available ? 'ready' : 'unavailable');
    });
    return () => { active = false; };
  }, []);

  const name = query.trim();
  const matches = (onlySaved ? saved : [...new Set([...catalog,...saved])])
    .filter(family => family.toLowerCase().includes(name.toLowerCase()));
  if (!onlySaved && exact?.name === name && exact.found && !matches.includes(name)) matches.push(name);

  async function findExact() {
    setExact({name, pending: true});
    const found = await loadScriptFont(name);
    setExact(current => current?.name === name ? {name, found} : current);
  }

  return <section className="skyspace-font-gallery" aria-labelledby="fonts-title">
    <div className="font-gallery-heading">
      <h1 id="fonts-title">Fonts</h1>
      <p>Preview Google Fonts and save them for Script, Grids, and Stage.</p>
    </div>
    <div className="font-gallery-controls">
      <label><span>Search Google Fonts</span><input type="search" value={query} placeholder="Search by font name"
        onChange={event => {setQuery(event.target.value); setLimit(pageSize); setExact(null);}} /></label>
      <label><span>Preview text</span><input value={sample} onChange={event => setSample(event.target.value)} maxLength={90} placeholder="Type your own sample" /></label>
    </div>
    <div className="font-gallery-tabs" role="group" aria-label="Fonts to show">
      <button type="button" aria-pressed={!onlySaved} onClick={() => {setOnlySaved(false); setLimit(pageSize);}}>Browse fonts</button>
      <button type="button" aria-pressed={onlySaved} onClick={() => {setOnlySaved(true); setLimit(pageSize);}}>My library ({saved.length})</button>
    </div>
    {status === 'loading' && !onlySaved && <p role="status">Loading the Google Fonts catalog…</p>}
    {status === 'unavailable' && !onlySaved && <p role="status">The full catalog is unavailable. You can browse the 100 included families or look up an exact font name.</p>}
    {error && <p role="alert">{error}</p>}
    {!matches.length && (onlySaved
      ? <p>{saved.length ? 'No saved fonts match your search.' : 'Save a font to find it here and in your apps.'}</p>
      : status !== 'loading' && <p>No fonts match your search.</p>)}
    {!onlySaved && status !== 'loading' && isFontName(name) && !matches.some(family => family.toLowerCase() === name.toLowerCase()) &&
      <div className="font-exact-search">
        <button className="soft-button" type="button" disabled={exact?.name === name && exact.pending} onClick={findExact}>Look up “{name}” on Google Fonts</button>
        {exact?.name === name && exact.found === false && <p role="status">Google Fonts could not load that family. Check the spelling and try again.</p>}
      </div>}
    <div className="font-gallery-grid">
      {matches.slice(0,limit).map(family => {
        const added = saved.includes(family);
        return <article className="font-gallery-card" key={family}>
          <h2>{family}</h2>
          <FontPreview family={family}>{sample.trim() || family}</FontPreview>
          <button className="soft-button" type="button" aria-label={(added ? 'Remove ' : 'Save ') + family} aria-pressed={added} onClick={async () => {
            setError(await setFontSaved(family, !added) ? '' : 'Could not update your font library in this browser.');
          }}><Icon name={added ? 'check' : 'plus'} size={16} />{added ? 'Saved' : 'Save font'}</button>
        </article>;
      })}
    </div>
    {matches.length > limit && <button className="soft-button font-gallery-more" type="button" onClick={() => setLimit(limit + pageSize)}>Show more fonts</button>}
  </section>;
}
