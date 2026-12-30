import React, { useEffect, useRef, useState } from 'react';
import { distanceKm } from './device';
import { IconClose, IconSearch } from './icons';

/**
 * Pick the exact pickup pin: the curb or end of the driveway, or (mode "public") a public meeting spot like a
 * store lot, park or library. Only someone on the way ever gets it, as directions.
 * In the iPhone app this is Apple Maps on the phone (ZoneMapPlugin.pick in ios-junk-app HoodViewController.swift,
 * with Apple's place search). In a browser it's OpenStreetMap tiles you drag under a fixed pin, and OSM place search.
 */
const native = () => (typeof window !== 'undefined' && window.Capacitor?.Plugins?.ZoneMap) || null;

/** Asks the phone's own map first. Resolves { lat, lng, name } or null if cancelled; 'web' means use the sheet. */
export async function pickOnPhone({ start, mode, placeName }) {
  const plugin = native();
  if (!plugin || !window.Capacitor?.isNativePlatform?.()) return 'web';
  try {
    const r = await plugin.pick({ lat: start.lat, lng: start.lng, mode, name: placeName || '', wide: !!start.wide });
    return r && typeof r.lat === 'number' ? { lat: r.lat, lng: r.lng, name: r.name || '' } : null;
  } catch (error) {
    if (error && (error.code === 'UNIMPLEMENTED' || /not implemented/i.test(error.message || ''))) return 'web';
    return null;
  }
}

const TILE = 256;
const HEIGHT = 340;
const toWorld = (lat, lng, z) => {
  const n = TILE * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
};
const fromWorld = (x, y, z) => {
  const n = TILE * 2 ** z;
  const lng = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lat, lng };
};

/** A place's short name from an OSM search result: "Target", "Loring Park". */
const shortName = (r) => (r.name || String(r.display_name || '').split(',')[0] || '').trim();
const SUGGESTIONS = ['Police station', 'Library', 'Park', 'Grocery store'];

/** The browser version of the picker. */
export function PinPickerSheet({ start, mode, placeName, onDone, onCancel }) {
  const isPublic = mode === 'public';
  // start.wide: location is off, so the map starts zoomed out over the US and you search your address or town.
  const wide = !!start.wide;
  // mode "area": someone with location off picking the area Curbsy shows free stuff around.
  const isArea = mode === 'area';
  const [zoom, setZoom] = useState(wide ? 4 : isArea ? 13 : isPublic ? 15 : 18);
  const [center, setCenter] = useState(start);
  const [name, setName] = useState(placeName || '');
  const [named, setNamed] = useState(placeName ? start : null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState('');
  const box = useRef(null);
  const drag = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const read = () => setWidth(Math.round(el.getBoundingClientRect().width));
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  // Moving well away from the place you picked means it's no longer that place.
  useEffect(() => {
    if (named && distanceKm(named.lat, named.lng, center.lat, center.lng) > 0.3) { setName(''); setNamed(null); }
  }, [center, named]);

  const c = toWorld(center.lat, center.lng, zoom);
  const left = c.x - width / 2;
  const top = c.y - HEIGHT / 2;
  const tiles = [];
  const n = 2 ** zoom;
  if (width) {
    for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + HEIGHT) / TILE); ty += 1) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx += 1) {
        const wrapped = ((tx % n) + n) % n;
        tiles.push({ key: `${zoom}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`, x: tx * TILE - left, y: ty * TILE - top });
      }
    }
  }

  const onDown = (e) => {
    if (e.target.closest && e.target.closest('button, a')) return; // zoom buttons and the credit link still work
    drag.current = { x: e.clientX, y: e.clientY, from: c };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    setCenter(fromWorld(d.from.x - (e.clientX - d.x), d.from.y - (e.clientY - d.y), zoom));
  };
  const onUp = () => { drag.current = null; };

  const search = async (q) => {
    const text = (q ?? query).trim();
    if (!text) return;
    setSearching(true);
    setNote('');
    try {
      const pad = 0.25;
      const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8'
        + (wide ? '' : `&bounded=1&viewbox=${start.lng - pad},${start.lat + pad},${start.lng + pad},${start.lat - pad}`)
        + `&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      const list = res.ok ? await res.json() : [];
      const found = (Array.isArray(list) ? list : [])
        .map((r) => ({ name: shortName(r), detail: String(r.display_name || '').split(',').slice(1, 3).join(',').trim(), lat: Number(r.lat), lng: Number(r.lon), town: /^(city|town|village|hamlet|administrative|municipality|county|state)$/.test(r.addresstype || r.type || '') }))
        .filter((r) => r.name && Number.isFinite(r.lat) && Number.isFinite(r.lng))
        .sort((a, b) => (wide ? 0 : distanceKm(start.lat, start.lng, a.lat, a.lng) - distanceKm(start.lat, start.lng, b.lat, b.lng)));
      setResults(found);
      if (!found.length) setNote(wide ? 'Nothing found. Try your town and state, like "Madison, WI".' : 'Nothing found nearby. Try another name, or drag the map to the spot.');
    } catch {
      setNote('Search isn\'t working right now. Drag the map to the spot instead.');
    } finally {
      setSearching(false);
    }
  };

  const choose = (r) => {
    setCenter({ lat: r.lat, lng: r.lng });
    if (!isPublic) {
      // Home pin: jump the map there (a town shows the town, an address lands on it), then drag to the spot.
      setResults([]);
      setZoom(r.town || isArea ? 14 : 18);
      return;
    }
    setName(r.name);
    setNamed({ lat: r.lat, lng: r.lng });
    setResults([]);
    setZoom(17);
  };

  // Too far out to be a real spot, so nobody posts from the middle of the country by accident.
  const ready = isPublic ? name.trim().length >= 2 : zoom >= (isArea ? 11 : 13);
  return (
    <div className="jk-sheet-backdrop" role="presentation" onClick={onCancel}>
      <div className="jk-sheet jk-pin-sheet" role="dialog" aria-modal="true" aria-label={isPublic ? 'Pick a public spot' : isArea ? 'Your area' : 'Move the pickup pin'} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="jk-icon-btn jk-sheet-close" onClick={onCancel} aria-label="Close"><IconClose /></button>
        <h2>{isPublic ? 'Pick a public spot' : isArea ? 'Your area' : 'Pickup pin'}</h2>
        <p className="jk-muted">
          {isPublic ? 'Somewhere busy and well lit, like a store lot, library or police station. Search or drag the map.'
            : isArea ? 'Search your town or drag the map. Curbsy shows free stuff around this spot, and nobody else sees it.'
              : wide && zoom < 13 ? 'Search your address or town, then drag the map so the pin sits where the item will be.'
              : 'Drag the map so the pin sits where the item will be, like the curb or the end of the driveway.'}
        </p>
        <form className="jk-pin-search" onSubmit={(e) => { e.preventDefault(); search(); }}>
          <IconSearch size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search" autoFocus={wide}
            placeholder={isPublic ? 'Search for a store, park or library' : 'Search an address or town'} />
        </form>
        {isPublic && !results.length && !name && (
          <p className="jk-pin-suggest">
            {SUGGESTIONS.map((s) => <button key={s} type="button" className="jk-link" onClick={() => { setQuery(s); search(s); }}>{s}</button>)}
          </p>
        )}
        {searching && <p className="jk-muted">Searching…</p>}
        {note && <p className="jk-muted">{note}</p>}
        {results.length > 0 && (
          <ul className="jk-pin-results">
            {results.map((r) => (
              <li key={`${r.lat},${r.lng}`}>
                <button type="button" onClick={() => choose(r)}>
                  <strong>{r.name}</strong>
                  <small>{wide ? r.detail : `${(distanceKm(start.lat, start.lng, r.lat, r.lng) / 1.609344).toFixed(1)} mi · ${r.detail}`}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div ref={box} className="jk-pin-map" style={{ height: HEIGHT }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="jk-zone-tiles">
            {tiles.map((t) => <img key={t.key} src={t.src} alt="" draggable={false} style={{ left: t.x, top: t.y, width: TILE, height: TILE }} />)}
          </div>
          <svg className="jk-pin-marker" width="36" height="44" viewBox="0 0 36 44" aria-hidden="true">
            <path d="M18 43s-15-13.3-15-25A15 15 0 0 1 33 18c0 11.7-15 25-15 25z" />
            <circle cx="18" cy="18" r="5.5" />
          </svg>
          <div className="jk-pin-zoom">
            <button type="button" onClick={() => setZoom((z) => Math.min(19, z + 1))} aria-label="Zoom in">+</button>
            <button type="button" onClick={() => setZoom((z) => Math.max(wide ? 3 : 12, z - 1))} aria-label="Zoom out">−</button>
          </div>
          <a className="jk-zone-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
        </div>
        {isPublic && <p className="jk-pin-name">{name ? <strong>{name}</strong> : <span className="jk-muted">Pick a place from the search</span>}</p>}
        <button type="button" className="jk-btn jk-btn-primary jk-full" disabled={!ready}
          onClick={() => onDone({ lat: Math.round(center.lat * 1e6) / 1e6, lng: Math.round(center.lng * 1e6) / 1e6, name: isPublic ? name.trim() : '' })}>
          {isArea ? 'Use this area' : 'Use this spot'}
        </button>
      </div>
    </div>
  );
}
