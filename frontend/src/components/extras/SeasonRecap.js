// League Pass: the season recap video. The scenes (recapStory.js) are drawn on a canvas and recorded as they play,
// all on the phone or computer; nothing is uploaded. Then it goes to the share sheet, or downloads.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { haptic } from '../../playoffapp/native';
import { teamColor, TEAM_BADGES } from '../teamLook';
import { picSvg } from '../teamPics';
import { recapScenes, sceneSeconds } from './recapStory';

const W = 720;
const H = 1280;
const POS = { QB: '#e5484d', RB: '#30a46c', WR: '#3e63dd', TE: '#f76b15', K: '#6f6d7a', DEF: '#6e56cf' };
const INK = '#101014';
const display = (px) => `800 ${px}px "Showdown Display", "Arial Narrow", sans-serif`;
const body = (px, w = 600) => `${w} ${px}px -apple-system, "Segoe UI", Roboto, sans-serif`;
const ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

const loadImage = (src, cors) => new Promise((ok) => {
  const img = new Image();
  if (cors) img.crossOrigin = 'anonymous';
  img.onload = () => ok(img);
  img.onerror = () => ok(null);
  setTimeout(() => ok(null), 4000);
  img.src = src;
});
const svgUrl = (inner, box) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="240" height="240">${inner}</svg>`)}`;

/** Each team's color and picture, ready to draw. A picture that can't be used in a video falls back to initials. */
export async function loadLooks(teams) {
  const out = {};
  await Promise.all(teams.map(async (t) => {
    const look = { color: teamColor(t.id, t), name: t.name, scale: 0.8 };
    if (t.badge === 'drawn' && t.drawing?.url) { look.img = await loadImage(t.drawing.url, true); look.scale = 1; }
    else if (t.badge && picSvg(t.badge)) look.img = await loadImage(svgUrl(picSvg(t.badge), 48));
    else if (t.badge && TEAM_BADGES[t.badge]) { look.img = await loadImage(svgUrl(TEAM_BADGES[t.badge].paths.map((d) => `<path d="${d}" fill="#fff" fill-rule="${TEAM_BADGES[t.badge].rule || 'nonzero'}"/>`).join(''), 24)); look.scale = 0.58; }
    out[t.id] = look;
  }));
  return out;
}

function lines(g, text, width, max = 3) {
  const out = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width <= width || !line) line = next; else { out.push(line); line = word; }
  }
  out.push(line);
  const cut = out.slice(0, max);
  if (out.length > max) cut[max - 1] += '…';
  return cut.map((l) => { let s = l; while (s.length > 2 && g.measureText(s).width > width) s = `${s.replace(/…$/, '').slice(0, -1)}…`; return s; });
}
/** Big text that wraps, shrinking until it fits in three lines. Returns the y under it. */
function headline(g, text, x, y, { size = 120, width = W - 112, color = '#fff' } = {}) {
  let px = size;
  g.font = display(px);
  while (px > 56 && (lines(g, text, width, 9).length > 3 || String(text).split(/\s+/).some((w) => g.measureText(w).width > width))) { px -= 6; g.font = display(px); }
  g.fillStyle = color;
  const list = lines(g, text, width);
  list.forEach((l, i) => g.fillText(l, x, y + px * 0.8 + i * px * 0.92));
  return y + px * 0.8 + (list.length - 1) * px * 0.92 + px * 0.25;
}
function disc(g, look, cx, cy, r, ring = '') {
  if (!look || r <= 0) return;
  if (ring) { g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, r + Math.max(4, r * 0.06), 0, Math.PI * 2); g.fill(); }
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = look.color; g.fill(); g.clip();
  if (look.img) { const s = r * 2 * look.scale; g.drawImage(look.img, cx - s / 2, cy - s / 2, s, s); } else {
    const words = look.name.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean);
    g.fillStyle = '#fff'; g.font = display(r * 0.95); g.textAlign = 'center';
    g.fillText((words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase(), cx, cy + r * 0.34);
    g.textAlign = 'left';
  }
  g.restore();
}

/** Draws one scene. t: seconds into it. Everything is flat color; the motion is slides and counts. */
export function drawScene(g, s, looks, t) {
  const look = looks[s.teamId];
  const back = s.kind === 'champ' ? '#ffd60a' : s.kind === 'pick' ? (POS[s.pos] || POS.DEF) : INK;
  g.fillStyle = back;
  g.fillRect(0, 0, W, H);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const inn = ease(t / 0.5);
  const x = 56 - (1 - inn) * 90;
  const dark = s.kind === 'champ';
  const main = dark ? INK : '#fff';
  const soft = dark ? 'rgba(16,16,20,0.7)' : 'rgba(255,255,255,0.78)';
  g.globalAlpha = inn;
  if (s.kicker) { g.font = body(36); g.fillStyle = soft; g.fillText(s.kicker, x, 170); }

  if (s.kind === 'title') {
    const list = s.teams.slice(0, 16);
    const cols = 4;
    list.forEach((id, i) => { const p = ease((t - 0.15 - i * 0.05) / 0.35); disc(g, looks[id], 128 + (i % cols) * 155, 200 + Math.floor(i / cols) * 155, 62 * p); });
    const top = 200 + Math.ceil(list.length / cols) * 155;
    const y = headline(g, s.title, x, top, { size: 130 });
    g.font = body(40); g.fillStyle = soft; g.fillText(s.sub, x, y + 40);
  } else if (s.kind === 'pick') {
    const y = headline(g, s.title, x, 210, { size: 150 });
    g.font = body(40); g.fillStyle = '#fff';
    lines(g, s.sub, W - 112, 3).forEach((l, i) => g.fillText(l, x, y + 40 + i * 52));
    disc(g, look, W / 2, 940 + (1 - ease((t - 0.2) / 0.6)) * 420, 210, '#fff');
  } else if (s.kind === 'grades') {
    [[s.top, 'Best', '#30a46c', 0.1], [s.low, 'Worst', '#e5484d', 0.9]].forEach(([row, label, color, at], i) => {
      const p = ease((t - at) / 0.45);
      const y = 230 + i * 470;
      g.globalAlpha = p;
      g.fillStyle = color; g.fillRect(0, y, W * p, 430);
      disc(g, looks[row.teamId], 150, y + 130, 84, '#fff');
      g.font = display(230); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(row.grade, W - 56, y + 220); g.textAlign = 'left';
      headline(g, row.name, 56, y + 262, { size: 76 });
      g.font = body(34); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText(`${label} draft`, 262, y + 142);
    });
  } else if (s.kind === 'table') {
    s.rows.forEach((r, i) => {
      const p = ease((t - 0.2 - (s.rows.length - 1 - i) * 0.22) / 0.7);
      const y = 230 + i * 158;
      g.globalAlpha = Math.min(1, p * 2);
      g.font = body(32, 700); g.fillStyle = '#fff';
      g.fillText(lines(g, `${r.place}. ${r.name}`, W - 372, 1)[0], 160, y + 34);
      g.fillStyle = '#26262e'; g.fillRect(160, y + 54, W - 216, 40);
      g.fillStyle = looks[r.teamId]?.color || '#3e63dd'; g.fillRect(160, y + 54, (W - 216) * (Math.max(0, r.total) / s.max) * p, 40);
      g.font = display(56); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText((Math.round(r.total * p * 10) / 10).toFixed(1), W - 56, y + 40); g.textAlign = 'left';
      disc(g, looks[r.teamId], 98, y + 48, 44);
    });
  } else if (s.kind === 'last') {
    const y = headline(g, s.title, x, 210, { size: 130 });
    g.font = body(38); g.fillStyle = soft; lines(g, s.sub, W - 112, 2).forEach((l, i) => g.fillText(l, x, y + 40 + i * 50));
    g.save(); g.translate(W / 2, 930); g.rotate(Math.min(0.42, Math.max(0, t - 0.7) * 0.6)); disc(g, look, 0, 0, 200, '#26262e'); g.restore();
  } else if (s.kind === 'champ') {
    if (s.over) {
      for (let i = 0; i < 46; i++) {
        const fall = ((t * (190 + (i * 53) % 170) + (i * 211) % 1400) % 1400) - 80;
        g.fillStyle = ['#e5484d', '#3e63dd', '#30a46c', '#6e56cf', '#fff'][i % 5];
        g.save(); g.translate((i * 137) % W, fall); g.rotate(t * 2 + i); g.fillRect(-7, -12, 14, 24); g.restore();
      }
    }
    const y = headline(g, s.title, x, 210, { size: 150, color: main });
    g.font = body(40, 700); g.fillStyle = main; g.fillText(s.sub, x, y + 40);
    disc(g, look, W / 2, Math.max(900, y + 300), 205 * ease((t - 0.2) / 0.5), '#fff');
  }
  g.globalAlpha = 1;
  g.font = body(26); g.fillStyle = soft; g.fillText('Fantasy Playoff Showdown', 56, H - 56);
}

const VIDEO_TYPES = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
const videoType = () => (typeof window !== 'undefined' && window.MediaRecorder && HTMLCanvasElement.prototype.captureStream
  ? VIDEO_TYPES.find((t) => window.MediaRecorder.isTypeSupported(t)) || '' : '');

export default function SeasonRecap({ league, early = false }) {
  const canvas = useRef(null);
  const stop = useRef(() => {});
  const [state, setState] = useState('idle'); // idle | playing | ready
  const [clip, setClip] = useState(null);
  const [note, setNote] = useState('');
  const done = league.draft.status === 'done';
  const scenes = useMemo(() => (done ? recapScenes(league) : []), [league, done]);
  const type = videoType();
  useEffect(() => () => stop.current(), []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  if (!league.pass || (!done && !early)) return null;
  if (!done) return <section className="playoff-card"><h2>Season recap video</h2><p className="playoff-muted">Ready once your draft is done, and it grows as the playoffs go on.</p></section>;

  const make = async () => {
    stop.current();
    haptic('select');
    setState('playing'); setNote(''); setClip(null);
    let live = true;
    let raf = 0;
    let rec = null;
    stop.current = () => { live = false; cancelAnimationFrame(raf); try { if (rec?.state === 'recording') rec.stop(); } catch (e) { /* already stopped */ } };
    const [looks] = await Promise.all([loadLooks(league.teams), document.fonts?.load?.('800 40px "Showdown Display"').catch(() => {})]);
    if (!live || !canvas.current) return;
    const g = canvas.current.getContext('2d');
    drawScene(g, scenes[0], looks, 0);
    const parts = [];
    try {
      if (type) {
        rec = new window.MediaRecorder(canvas.current.captureStream(30), { mimeType: type, videoBitsPerSecond: 5000000 });
        rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
        rec.onstop = () => {
          if (!live) return;
          const blob = new Blob(parts, { type: type.split(';')[0] });
          if (blob.size) setClip({ blob, url: URL.createObjectURL(blob) }); else setNote("This browser couldn't save the video. Try it in the iPhone app.");
          setState('ready');
        };
        rec.start(1000);
      }
    } catch (e) { rec = null; }
    const ends = scenes.reduce((list, s) => [...list, (list[list.length - 1] || 0) + sceneSeconds(s)], []);
    const total = ends[ends.length - 1];
    let before = performance.now();
    let at = 0;
    const tick = (now) => {
      if (!live) return;
      // The phone was locked or the page was behind another: carry on from the same spot instead of skipping ahead.
      at += Math.min(0.1, (now - before) / 1000);
      before = now;
      const i = Math.min(scenes.length - 1, ends.findIndex((e) => at < e) === -1 ? scenes.length - 1 : ends.findIndex((e) => at < e));
      drawScene(g, scenes[i], looks, at - (ends[i - 1] || 0));
      if (at < total) { raf = requestAnimationFrame(tick); return; }
      if (rec) rec.stop(); else { setState('ready'); setNote("This browser can play the recap but can't save it. Try it in the iPhone app."); }
    };
    raf = requestAnimationFrame(tick);
  };
  const share = async () => {
    const ext = clip.blob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([clip.blob], `showdown-recap-${league.season}.${ext}`, { type: clip.blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = clip.url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setNote('Video downloaded.');
  };

  return (
    <section className="playoff-card sdx-recap">
      <h2>Season recap video</h2>
      {state === 'idle' && <p className="playoff-muted">{league.seasonOver ? 'The whole season, from first pick to champion.' : 'The season so far. Make another after each round.'}</p>}
      {state !== 'idle' && !clip && <canvas ref={canvas} width={W} height={H} aria-label="Season recap playing" />}
      {clip && <video src={clip.url} controls playsInline loop muted />}
      {state === 'playing' && <p className="playoff-muted" role="status">Playing and saving at the same time. Stay on this page until it ends.</p>}
      <div className="playoff-row">
        {state === 'idle' && <button type="button" onClick={make}>Make the video</button>}
        {clip && <button type="button" className="playoff-primary" onClick={share}>Share video</button>}
        {state === 'ready' && <button type="button" className={clip ? 'playoff-link' : ''} onClick={make}>{clip ? 'Make it again' : 'Play again'}</button>}
      </div>
      {note && <p role="status">{note}</p>}
    </section>
  );
}
