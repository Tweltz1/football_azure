// "Update available" / "Update required" pop-up for the iPhone apps built from this website (Curbsy, Hood League,
// Weltzcraft Games, Fantasy Playoff Showdown). Does nothing on the website.
//
// Each app's build writes app-build.json next to index.html with its App Store key and version (see
// ios-*-app/add-local-plugins.js). When the app opens or comes back to the front, it asks
// weltzcraft.com/api/app-versions for the version on the App Store and the required minimum
// (weltzcraft-site/app-versions.json).
// - Newer version on the store: "Update available" with Not Now / Update, at most once a day and 3 times per version,
//   starting a day after that version came out (Apple's servers can take that long to offer it everywhere).
// - This version is below the required minimum (and the fix is live on the store): "Update required" with only
//   Update, every time the app opens, until it is updated.
// Nothing shows when the phone's iOS is too old for the new version.
import React, { useEffect, useState } from 'react';
import './appUpdate.css';

const VERSIONS_URL = 'https://weltzcraft.com/api/app-versions';
const SEEN_KEY = 'appUpdate.seen'; // { version, at, count } for the optional prompt
const DAY = 24 * 60 * 60 * 1000;
const MAX_OPTIONAL = 3;

/** Compares version strings like "1.0.2" and "1.1". Negative when a < b. */
export function compareVersions(a, b) {
  const pa = String(a || '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * Which prompt to show: 'required', 'optional' or null.
 * info = one app's entry from /api/app-versions; seen = { version, at, count } of earlier optional prompts.
 */
export function updateToShow(info, current, osVersion, seen, now) {
  if (!info || !current || !info.store) return null;
  if (info.storeMinOs && osVersion && compareVersions(osVersion, info.storeMinOs) < 0) return null;
  if (info.minimum && compareVersions(current, info.minimum) < 0 && compareVersions(info.store, info.minimum) >= 0) return 'required';
  if (compareVersions(info.store, current) <= 0) return null;
  const released = Date.parse(info.released || '');
  if (Number.isFinite(released) && now - released < DAY) return null;
  const s = seen || {};
  if (s.version === info.store && ((Number(s.count) || 0) >= MAX_OPTIONAL || now - (Number(s.at) || 0) < DAY)) return null;
  return 'optional';
}

/** iOS version from the web view's user agent ("iPhone OS 17_4" -> "17.4"). */
export function iosVersion(ua) {
  const m = /OS (\d+)[_.](\d+)(?:[_.](\d+))?/.exec(ua || '');
  return m ? [m[1], m[2], m[3]].filter(Boolean).join('.') : '';
}

const inApp = () => typeof window !== 'undefined' && window.location.protocol === 'capacitor:';

const readSeen = () => {
  try { return JSON.parse(window.localStorage.getItem(SEEN_KEY) || 'null') || {}; } catch (error) { return {}; }
};
const writeSeen = (value) => {
  try { window.localStorage.setItem(SEEN_KEY, JSON.stringify(value)); } catch (error) { /* private mode */ }
};

async function getJson(url, ms) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = window.setTimeout(() => ctrl && ctrl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
    return r.ok ? await r.json() : null;
  } finally {
    window.clearTimeout(t);
  }
}

let build; // this app's { app, version } from app-build.json
async function check() {
  if (build === undefined) build = await getJson('/app-build.json', 3000).catch(() => null);
  if (!build || !build.app || !build.version) return null;
  const all = await getJson(VERSIONS_URL, 8000).catch(() => null);
  const info = all && all.apps && all.apps[build.app];
  const kind = updateToShow(info, build.version, iosVersion(navigator.userAgent), readSeen(), Date.now());
  return kind ? { kind, info } : null;
}

export default function AppUpdatePrompt() {
  const [prompt, setPrompt] = useState(null);
  const [opens, setOpens] = useState(1); // bumps each time the app comes back to the front

  useEffect(() => {
    if (!inApp()) return undefined;
    const onChange = () => { if (document.visibilityState === 'visible') setOpens((n) => n + 1); };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    if (!inApp()) return undefined;
    let gone = false;
    const t = window.setTimeout(() => {
      check().then((found) => {
        if (gone || !found) return;
        if (found.kind === 'optional') {
          const s = readSeen();
          const count = s.version === found.info.store ? (Number(s.count) || 0) + 1 : 1;
          writeSeen({ version: found.info.store, at: Date.now(), count });
        }
        setPrompt(found);
      }).catch(() => {});
    }, 1500);
    return () => { gone = true; window.clearTimeout(t); };
  }, [opens]);

  if (!prompt) return null;
  const { kind, info } = prompt;
  const required = kind === 'required';
  const name = info.name || 'this app';
  const update = () => {
    if (!required) setPrompt(null);
    window.location.assign(info.url);
  };
  return (
    <div className="au-backdrop" role="presentation">
      <div className="au-alert" role="alertdialog" aria-modal="true" aria-labelledby="au-title" aria-describedby="au-body">
        <div className="au-text">
          <h2 id="au-title">{required ? 'Update Required' : 'Update Available'}</h2>
          <p id="au-body">
            {required
              ? (info.message || `This version of ${name} is no longer supported. Update to keep using it.`)
              : `A new version of ${name} is available on the App Store.`}
          </p>
        </div>
        <div className={required ? 'au-buttons au-one' : 'au-buttons'}>
          {required ? null : <button type="button" onClick={() => setPrompt(null)}>Not Now</button>}
          <button type="button" className="au-main" onClick={update}>Update</button>
        </div>
      </div>
    </div>
  );
}
