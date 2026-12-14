// Touch + mouse: short tap = act; drag = turn camera; two fingers = zoom; long press = options menu.
export class Input {
  constructor(el, { onTap, onLongPress, onDrag, onZoom }) {
    this.pointers = new Map();
    this.el = el;
    let start = null, moved = false, pinch0 = 0, lpTimer = null;
    const dist = () => { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        start = { x: e.clientX, y: e.clientY, t: performance.now(), button: e.button };
        moved = false;
        clearTimeout(lpTimer);
        lpTimer = setTimeout(() => { if (!moved && start) { onLongPress?.(start.x, start.y); start = null; } }, 480);
      } else if (this.pointers.size === 2) { pinch0 = dist(); moved = true; clearTimeout(lpTimer); }
    });
    el.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.pointers.size === 2) {
        const d = dist();
        if (pinch0 > 0) onZoom?.(pinch0 / d);
        pinch0 = d;
        return;
      }
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) { moved = true; clearTimeout(lpTimer); }
      if (moved) onDrag?.(dx, dy);
    });
    const end = (e) => {
      const had = this.pointers.delete(e.pointerId);
      clearTimeout(lpTimer);
      if (!had) return;
      if (this.pointers.size === 0 && start && !moved) {
        if (start.button === 2) onLongPress?.(start.x, start.y);
        else onTap?.(start.x, start.y);
      }
      if (this.pointers.size === 0) start = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', (e) => { this.pointers.delete(e.pointerId); start = null; clearTimeout(lpTimer); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); onZoom?.(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  }
}
