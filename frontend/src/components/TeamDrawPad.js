// Draw your own team picture: a round canvas made for a finger on an iPhone (works with a mouse too).
// Strokes are kept as points from 0 to 1, so undo redraws cleanly and the saved picture is sharp at 512 x 512.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const OUT = 512;
const INKS = [['#ffffff', 'White'], ['#1b1b1f', 'Black'], ['#e03131', 'Red'], ['#f08c00', 'Orange'], ['#ffd43b', 'Yellow'],
  ['#2f9e44', 'Green'], ['#1971c2', 'Blue'], ['#7048e8', 'Purple'], ['#8d5524', 'Brown'], ['#f783ac', 'Pink']];
// Brush widths on the 512 px picture.
const SIZES = [{ w: 8, label: 'Thin' }, { w: 18, label: 'Medium' }, { w: 36, label: 'Thick' }];

function paint(ctx, ops, base, px) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, px, px);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const op of ops) {
    if (op.fill) { ctx.fillStyle = op.fill; ctx.fillRect(0, 0, px, px); continue; }
    stroke(ctx, op, px, 0);
  }
}

// Draws a stroke from point `from` on (from 0 draws the whole thing).
function stroke(ctx, op, px, from) {
  const w = (op.w / OUT) * px;
  const pts = op.pts;
  ctx.strokeStyle = op.color;
  ctx.fillStyle = op.color;
  ctx.lineWidth = w;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0][0] * px, pts[0][1] * px, w / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  const start = Math.max(0, from - 1);
  ctx.moveTo(pts[start][0] * px, pts[start][1] * px);
  for (let i = start + 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * px, pts[i][1] * px);
  ctx.stroke();
}

/** Full-screen drawing pad. `save(dataUrl)` resolves truthy when the picture was saved. */
export default function TeamDrawPad({ base, save, close }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const ops = useRef([]);
  const live = useRef(null);
  const [size, setSize] = useState(0);
  const [color, setColor] = useState(INKS[0][0]);
  const [width, setWidth] = useState(SIZES[1].w);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const dpr = typeof window !== 'undefined' ? Math.min(3, window.devicePixelRatio || 1) : 1;

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    paint(c.getContext('2d'), ops.current, base, c.width);
  }, [base]);

  // Fit the round canvas to the screen (and again when the phone turns).
  useLayoutEffect(() => {
    const fit = () => {
      const el = wrap.current;
      if (!el) return;
      setSize(Math.floor(Math.max(160, Math.min(el.clientWidth, el.clientHeight, 440))));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  useEffect(() => { redraw(); }, [size, redraw]);

  // The page behind stays put while drawing.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
  }, [close]);

  const at = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const down = (e) => {
    if (busy || live.current) return;
    e.preventDefault();
    canvas.current.setPointerCapture?.(e.pointerId);
    const op = { color, w: width, pts: [at(e)] };
    live.current = { id: e.pointerId, op };
    ops.current = [...ops.current, op];
    stroke(canvas.current.getContext('2d'), op, canvas.current.width, 0);
  };
  const move = (e) => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return;
    e.preventDefault();
    const events = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent];
    const from = l.op.pts.length;
    for (const ev of events) {
      const p = at(ev);
      const last = l.op.pts[l.op.pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 0.002) l.op.pts.push(p);
    }
    if (l.op.pts.length > from) {
      const ctx = canvas.current.getContext('2d');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      stroke(ctx, l.op, canvas.current.width, from);
    }
  };
  const up = (e) => {
    if (!live.current || live.current.id !== e.pointerId) return;
    live.current = null;
    setCount(ops.current.length);
  };

  const undo = () => { ops.current = ops.current.slice(0, -1); setCount(ops.current.length); redraw(); };
  const clear = () => { ops.current = []; setCount(0); redraw(); };
  const fill = () => { ops.current = [...ops.current, { fill: color }]; setCount(ops.current.length); redraw(); };

  const done = async () => {
    if (!ops.current.length || busy) return;
    const out = document.createElement('canvas');
    out.width = OUT;
    out.height = OUT;
    paint(out.getContext('2d'), ops.current, base, OUT);
    setBusy(true);
    const okay = await save(out.toDataURL('image/jpeg', 0.9));
    setBusy(false);
    if (okay) close();
  };

  return (
    <div className="draw-pad" role="dialog" aria-modal="true" aria-label="Draw your team picture">
      <div className="draw-pad-top">
        <button type="button" className="draw-pad-text" onClick={close} disabled={busy}>Cancel</button>
        <h2>Draw your picture</h2>
        <button type="button" className="draw-pad-text draw-pad-save" onClick={done} disabled={busy || !count}>{busy ? 'Checking…' : 'Save'}</button>
      </div>
      <div className="draw-pad-stage" ref={wrap}>
        {size > 0 && (
          <canvas
            ref={canvas}
            className="draw-pad-canvas"
            width={Math.round(size * dpr)}
            height={Math.round(size * dpr)}
            style={{ width: size, height: size }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            aria-label="Drawing area"
          />
        )}
      </div>
      <div className="draw-pad-tools">
        <div className="draw-pad-inks" role="radiogroup" aria-label="Color">
          {INKS.map(([c, label]) => (
            <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={label} className={c === color ? 'active' : ''} style={{ '--ink': c }} onClick={() => setColor(c)} />
          ))}
        </div>
        <div className="draw-pad-row">
          <div className="draw-pad-sizes" role="radiogroup" aria-label="Brush size">
            {SIZES.map((s) => (
              <button key={s.w} type="button" role="radio" aria-checked={s.w === width} aria-label={s.label} className={s.w === width ? 'active' : ''} onClick={() => setWidth(s.w)}>
                <span style={{ width: 6 + s.w / 2.2, height: 6 + s.w / 2.2, background: color }} />
              </button>
            ))}
          </div>
          <button type="button" className="draw-pad-tool" onClick={fill} disabled={busy}>Fill</button>
          <button type="button" className="draw-pad-tool" onClick={undo} disabled={busy || !count}>Undo</button>
          <button type="button" className="draw-pad-tool" onClick={clear} disabled={busy || !count}>Clear</button>
        </div>
        <p className="draw-pad-note">Everyone in the league sees it. Pictures are checked before they show.</p>
      </div>
    </div>
  );
}
