import React, { useEffect, useRef, useState } from 'react';
import { milesToKm } from './device';

/**
 * A small map of the area Browse is searching: the chosen distance as a circle around the person's own spot.
 * Only they see it. In the iPhone app it's an Apple Maps picture drawn on the phone (ZoneMapPlugin in
 * ios-junk-app HoodViewController.swift); in a browser it's OpenStreetMap tiles with the circle on top.
 */
const HEIGHT = 150;
const plugin = () => (typeof window !== 'undefined' && window.Capacitor?.Plugins?.ZoneMap) || null;
const snapshots = new Map(); // "lat,lng,mi,width,dark" -> image, so flipping between distances is instant

const darkMode = () => typeof window !== 'undefined' && !!window.matchMedia
  && window.matchMedia('(prefers-color-scheme: dark)').matches;

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setWidth(Math.round(el.getBoundingClientRect().width));
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, [ref]);
  return width;
}

/** Tiles (256 px, Web Mercator) covering a width x height box centred on lat/lng, and the circle's size in pixels. */
export function tileLayout(lat, lng, km, width, height) {
  const meters = km * 1000;
  const cos = Math.cos((lat * Math.PI) / 180);
  // Zoom so the circle fills most of the height. Tiles come in whole zoom levels, so they're stretched (up to 2x)
  // to the in-between zoom.
  const exact = Math.max(1, Math.min(16, Math.log2((156543.03392 * cos * height) / (2.6 * meters))));
  const zoom = Math.floor(exact);
  const size = 256 * 2 ** (exact - zoom);
  const n = 2 ** zoom;
  const cx = ((lng + 180) / 360) * n * size;
  const s = Math.sin((lat * Math.PI) / 180);
  const cy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n * size;
  const radius = meters / ((156543.03392 * cos) / 2 ** exact);
  const left = cx - width / 2;
  const top = cy - height / 2;
  const tiles = [];
  for (let ty = Math.floor(top / size); ty <= Math.floor((top + height) / size); ty += 1) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(left / size); tx <= Math.floor((left + width) / size); tx += 1) {
      const wrapped = ((tx % n) + n) % n;
      tiles.push({ key: `${zoom}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`, x: tx * size - left, y: ty * size - top, size });
    }
  }
  return { zoom, radius, tiles };
}

export default function ZoneMap({ spot, radiusMi }) {
  const box = useRef(null);
  const width = useWidth(box);
  const native = plugin();
  const dark = darkMode();
  const km = milesToKm(radiusMi);
  const key = spot && width ? `${spot.lat.toFixed(4)},${spot.lng.toFixed(4)},${radiusMi},${width},${dark ? 1 : 0}` : '';
  const [, redraw] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!native || !key || snapshots.has(key)) return undefined;
    let live = true;
    native.snapshot({ lat: spot.lat, lng: spot.lng, km, width, height: HEIGHT, dark })
      .then(({ src }) => { snapshots.set(key, src); if (live) redraw((n) => n + 1); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [native, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = `Map of the area within ${radiusMi} ${radiusMi === 1 ? 'mile' : 'miles'} of you`;
  let body = null;
  if (spot && width && native && !failed) {
    const src = snapshots.get(key);
    body = src ? <img src={src} alt="" /> : <div className="jk-zone-loading" />;
  } else if (spot && width) {
    const { radius, tiles } = tileLayout(spot.lat, spot.lng, km, width, HEIGHT);
    body = (
      <>
        <div className="jk-zone-tiles">
          {tiles.map((t) => <img key={t.key} src={t.src} alt="" style={{ left: t.x, top: t.y, width: t.size, height: t.size }} />)}
        </div>
        <svg className="jk-zone-ring" width={width} height={HEIGHT} aria-hidden="true">
          <circle cx={width / 2} cy={HEIGHT / 2} r={radius - 1} />
          <circle className="jk-zone-dot-ring" cx={width / 2} cy={HEIGHT / 2} r="7" />
          <circle className="jk-zone-dot" cx={width / 2} cy={HEIGHT / 2} r="5" />
        </svg>
        <a className="jk-zone-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </>
    );
  }

  return (
    <div ref={box} className="jk-zone" role="img" aria-label={label} style={{ height: HEIGHT }}>
      {body}
    </div>
  );
}
