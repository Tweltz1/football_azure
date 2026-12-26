#!/usr/bin/env python3
"""Paints the fair's materials (color, bumps, roughness) into public/surfaces. Everything tiles.
python3 tools/surfaces.py [name ...]"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'surfaces')

def noise(n, scale, seed, slope=1.8, stretch=(1, 1)):
    """Cloudy noise from 0 to 1. scale: how many blobs across the tile. stretch squashes it along x or y."""
    r = np.random.default_rng(seed)
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n * stretch[1], np.fft.fftfreq(n) * n * stretch[0], indexing='ij')
    f = np.hypot(fx, fy); amp = np.where(f < scale * 0.5, 0, 1 / np.maximum(f, 1) ** slope)
    a = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * amp).real
    a = (a - a.mean()) / a.std(); return np.clip(a * 0.2 + 0.5, 0, 1)

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def tint(base, k): return np.stack([np.full_like(k, c) * k for c in base], -1)
def blend(a, b, t): return a + (np.asarray(b, float) - a) * t[..., None]
def blur(h, px):
    n = h.shape[0]; f = np.fft.fftfreq(n); fy, fx = np.meshgrid(f, f, indexing='ij')
    return np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * (np.pi * px) ** 2 * (fx ** 2 + fy ** 2))).real

def save(name, rgb, h, rough, k, small=512):
    """rough None: the material is evenly rough and needs no picture for it."""
    n = h.shape[0]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    l = np.sqrt(dx * dx + dy * dy + 1); nm = np.stack([-dx / l, dy / l, 1 / l], -1) * 127 + 128
    put = lambda a, s, q, m=None: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((m or n,) * 2, Image.LANCZOS).save(f'{OUT}/{name}-{s}.webp', quality=q, method=6)
    put(rgb, 'c', 84); put(nm, 'n', 86)
    if rough is not None: put(np.stack([np.full_like(rough, 255), np.clip(rough, 0.04, 1) * 255, np.zeros_like(rough)], -1), 'r', 80, small)
    print(name, n)

def grid(n): return np.meshgrid(np.arange(n) / n, np.arange(n) / n)

def cobble():
    """Worn granite setts, each a little tilted, with sand and moss between them."""
    n, rows, cols = 1024, 9, 7; u, v = grid(n); rng = np.random.default_rng(4)
    wob, fine, mid, big = noise(n, 6, 1), noise(n, 90, 2, 1.0), noise(n, 24, 3, 1.4), noise(n, 3, 4)
    y = v * rows + (wob - 0.5) * 0.22; r = np.floor(y).astype(int); fy = y - r; r %= rows
    shift = np.array([0, .47, .12, .6, .25, .72, .05, .55, .33])
    x = u * cols + shift[r] + (noise(n, 6, 9) - 0.5) * 0.22
    cuts = np.arange(cols) + rng.uniform(-0.16, 0.16, (rows, cols)); xx = x % cols
    c = np.zeros_like(r); left = np.zeros_like(xx); right = np.zeros_like(xx)
    for i in range(cols):
        a = cuts[r, i]; b = cuts[r, (i + 1) % cols] + (cols if i == cols - 1 else 0)
        for w in (0, cols, -cols): m = (xx + w >= a) & (xx + w < b); c[m] = i; left[m] = (xx + w - a)[m]; right[m] = (b - xx - w)[m]
    aspect = rows / cols; ex = np.minimum(left, right) * aspect; ey = np.minimum(fy, 1 - fy); rad = 0.2
    qx, qy = np.maximum(rad - ex, 0), np.maximum(rad - ey, 0); d = np.where((qx > 0) & (qy > 0), rad - np.hypot(qx, qy), np.minimum(ex, ey))
    d = d - 0.045 + (mid - 0.5) * 0.06; top = ss(0, 0.13, d)
    P = lambda lo, hi: rng.uniform(lo, hi, (rows, cols))[r, c]
    tone, warm, tx, ty, lift = P(0.68, 1.12), P(-1, 1), P(-.16, .16), P(-.16, .16), P(-.1, .1)
    pits = ss(0.62, 0.74, fine) * top
    h = top * (0.8 + lift + tx * (left - right) + ty * (fy - 0.5) * 2) + (mid - 0.5) * 0.22 * top + (fine - 0.5) * 0.10 - pits * 0.09
    ao = np.clip(1 + (h - blur(h, 9)) * 0.85, 0.35, 1.25)
    stone = np.stack([(112 + warm * 9), (106 + warm * 1), (113 - warm * 8)], -1) * (tone * mix(0.78, 1.18, mid) * mix(0.86, 1.12, fine))[..., None]
    speck = ss(0.7, 0.8, noise(n, 200, 12, 0.4)); stone = blend(stone, (176, 170, 172), speck * 0.35)
    moss = ss(0.5, 0.68, big + (mid - 0.5) * 0.5); joint = blend(tint((58, 48, 50), mix(0.6, 1.25, fine)), (52, 66, 40), moss * 0.8)
    rgb = joint + (stone - joint) * top[..., None]; rgb = blend(rgb, (60, 70, 44), moss * ss(0.5, 0, d / 0.13 - 0.3) * top * 0.4)
    save('cobble', rgb * ao[..., None], h, mix(0.95, 0.66, top) + (fine - 0.5) * 0.25, 7)

def boards():
    """Pier boards: sawn grain, knots, nails and gaps. Grain runs along u."""
    n, m = 1024, 14; u, v = grid(n); rng = np.random.default_rng(8); r = np.floor(v * m).astype(int); f = v * m - r
    tone, off, grey = rng.uniform(0.7, 1.12, m)[r], rng.uniform(0, 1, m)[r], rng.uniform(0, 1, m)[r]
    cut = (u + off) % 1; seam = np.minimum(cut, 1 - cut) * m
    warp = noise(n, 3, 21, 1.8, (1, 0.25)); lines = noise(n, 5, 22, 1.0, (9, 1)); fine = noise(n, 60, 23, 0.7, (12, 1))
    g = np.zeros((n, n))
    for i in range(m): g[r == i] = np.roll(lines, int(off[int((i + .5) / m * n), 0] * n), 1)[r == i]
    ring = 0.5 + 0.5 * np.sin((f * 5 + warp * 16 + off * 40) * 2.2); grain = np.clip(ring * 0.4 + g * 0.45 + fine * 0.35, 0, 1)
    edge = ss(0.015, 0.075, np.minimum(f, 1 - f)) * ss(0.03, 0.1, seam)
    nail = np.zeros((n, n))
    for i in range(m):
        for s in (0.022, -0.022):
            for t in (0.25, 0.75):
                cx = ((-off[int((i + .5) / m * n), 0] + s) % 1) * n; cy = (i + t) / m * n; yy, xx = np.ogrid[:n, :n]; nail = np.maximum(nail, ss(5.5, 3.5, np.hypot(xx - cx, yy - cy)))
    k = tone * mix(0.62, 1.18, grain); rgb = np.stack([mix(134, 128, grey) * k, mix(94, 112, grey) * k, mix(66, 98, grey) * k], -1)
    h = edge * (0.8 + (tone - 0.9) * 0.4) + grain * 0.16 * edge + nail * 0.05; ao = np.clip(1 + (h - blur(h, 7)) * 0.9, 0.3, 1.15)
    rgb = blend(blend(rgb, (15, 11, 14), 1 - edge), (62, 52, 50), nail * 0.9) * ao[..., None]; wet = ss(0.58, 0.72, noise(n, 4, 25))
    save('boards', rgb * mix(1, 0.74, wet)[..., None], h, mix(0.8 - grain * 0.12, 0.42, wet), 6)

def paint():
    """Old fairground paint over wood: brush marks, hairline cracks, and chips down to the timber. White, tinted by each piece."""
    n = 512; brush, cloud, fine = noise(n, 6, 31, 1.0, (10, 1)), noise(n, 3, 32), noise(n, 50, 33, 0.9)
    wood = noise(n, 5, 34, 1.0, (10, 1)); w = ss(0.84, 0.88, noise(n, 7, 35, 1.5, (1.8, 1)) * 0.8 + fine * 0.2)
    crack = ss(0.018, 0.0, np.abs(noise(n, 5, 36, 1.5, (4, 1)) - 0.5)) * ss(0.5, 0.62, cloud)
    k = mix(0.84, 1.03, brush) * mix(0.86, 1.04, cloud) * (1 - crack * 0.3); base = np.stack([255 * k, 252 * k, 245 * k], -1)
    rim = np.clip(blur(w, 2.4) - w, 0, 1); rgb = blend(base * (1 - rim * 0.5)[..., None], (0, 0, 0), np.zeros_like(k)); rgb = rgb + (tint((150, 112, 84), mix(0.6, 1.2, wood)) - rgb) * w[..., None]
    save('paint', rgb, (1 - w) * 0.5 + brush * 0.22 - crack * 0.2 + w * wood * 0.2, mix(0.44, 0.9, w) + (brush - 0.5) * 0.3 + (cloud - 0.5) * 0.15, 4, 256)

def cloth():
    """Heavy canvas: weave, soft creases and a little wear."""
    n = 512; u, v = grid(n); a = np.sin(u * 2 * np.pi * 96); b = np.sin(v * 2 * np.pi * 96); weave = np.where(np.sign(np.sin(u * 2 * np.pi * 48) * np.sin(v * 2 * np.pi * 48)) > 0, np.abs(a), np.abs(b))
    crease = noise(n, 3, 41, 2.9, (1, 1.6)); fold = 1 - np.abs(noise(n, 3, 42, 2.8) - 0.5) * 2; stain = ss(0.6, 0.75, noise(n, 3, 43)); fine = noise(n, 70, 44, 0.8)
    k = mix(0.9, 1.0, weave) * mix(0.82, 1.06, crease) * mix(0.94, 1.03, fine) * (1 - stain * 0.04); fold = ss(0.86, 1, fold)
    save('cloth', np.stack([255 * k, 251 * k, 243 * k], -1), weave * 0.16 + crease * 2.2 + fold * 0.35, 0.9 + (fine - 0.5) * 0.12, 4, 256)

def iron():
    """Cast iron under many coats of paint, rusting where water sits. White, tinted by each piece."""
    n = 512; a, f, b = noise(n, 8, 51, 1.4), noise(n, 60, 52, 0.8), noise(n, 3, 53); rust = ss(0.66, 0.78, a * 0.6 + b * 0.4 + (f - 0.5) * 0.15)
    k = mix(0.8, 1.1, a) * mix(0.9, 1.08, f); rgb = np.stack([240 * k] * 3, -1); rgb = rgb + (tint((236, 142, 96), mix(0.7, 1.25, f)) - rgb) * (rust * 0.45)[..., None]
    save('iron', rgb, a * 0.6 + f * 0.25 - rust * 0.12, mix(0.5, 0.95, rust) + (f - 0.5) * 0.25, 3, 256)

def brass():
    """Brass that gets polished by hands: tarnish, fingerprints and fine scratches."""
    n = 512; t, f = noise(n, 4, 61, 1.6), noise(n, 40, 62, 0.9); s = ss(0.68, 0.74, noise(n, 12, 63, 0.7, (14, 1))) + ss(0.7, 0.76, noise(n, 12, 64, 0.7, (1, 14))); tar = ss(0.5, 0.75, t)
    k = mix(1.0, 0.62, tar) * mix(0.94, 1.04, f); save('brass', np.stack([255 * k, 250 * k, 238 * k], -1), f * 0.12 - s * 0.05, 0.24 + tar * 0.3 + (f - 0.5) * 0.12 + s * 0.12, 2, 256)

def strokes(n, count, seed, draw, back, soft=0):
    im = Image.new('RGB', (n, n), back); d = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for i in range(count):
        for px, xy, w, col in draw(r, i / count):
            for ox in (-n, 0, n):
                for oy in (-n, 0, n):
                    q = [(x + ox, y + oy) for x, y in xy]
                    if px == 'line': d.line(q, fill=col, width=w)
                    else: d.polygon(q, fill=col)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(soft)) if soft else im, float)

def grass():
    """Short fairground grass, blade over blade, with clover and trodden patches."""
    n = 1024
    def blade(r, t):
        x, y, a, l = r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.283), r.uniform(14, 34); k = mix(0.35, 1.15, t) * r.uniform(0.8, 1.15); dry = r.random() < 0.13
        c = (122, 116, 62) if dry else (62, 104, 52); b = a + r.uniform(-.5, .5); p = [(x, y), (x + np.cos(a) * l / 2, y + np.sin(a) * l / 2), (x + (np.cos(a) + np.cos(b)) * l / 2, y + (np.sin(a) + np.sin(b)) * l / 2)]
        return [('line', p, 2 if r.random() < .6 else 3, tuple(int(q * k) for q in c))]
    a = strokes(n, 26000, 71, blade, (26, 30, 20), 0.5); h = a.mean(-1) / 110; soil = ss(0.74, 0.9, noise(n, 5, 72) * 0.8 + noise(n, 60, 73, 0.9) * 0.2)
    a = blend(a, (70, 56, 46), soil * 0.75) * mix(0.8, 1.15, noise(n, 3, 74))[..., None]; save('grass', a, h, None, 2.5)

def leaf():
    """The dense inside of a hedge or tree, seen between the outer leaves."""
    n = 512
    def one(r, t):
        x, y, a, l = r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.283), r.uniform(13, 22); k = mix(0.25, 1.12, t) * r.uniform(0.85, 1.12); w = l * 0.3; ca, sa = np.cos(a), np.sin(a)
        P = [(0, 0), (l * .35, w), (l * .75, w * .7), (l, 0), (l * .75, -w * .7), (l * .35, -w)]; R = lambda q: (x + q[0] * ca - q[1] * sa, y + q[0] * sa + q[1] * ca)
        c = (92, 138, 84); return [('poly', [R(q) for q in P], 0, tuple(int(q * k) for q in c)), ('line', [R((0, 0)), R((l, 0))], 1, tuple(int(q * k * 1.25) for q in c))]
    a = strokes(n, 3400, 81, one, (14, 22, 16), 0.4); save('leaf', a, a.mean(-1) / 105, np.full((n, n), 0.85), 3, 128)

def sprig():
    """A spray of leaves on nothing, for the outside of trees and hedges."""
    n, s = 256, 4; im = Image.new('RGBA', (n * s, n * s), (70, 108, 66, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(5); c0 = n * s / 2; L = []
    for i in range(64): a = i * 2.4 + r.uniform(-.3, .3); L.append((r.uniform(0.0, 1) ** 0.6 * n * s * 0.33, a, r.uniform(-.7, .7)))
    for q, (rad, a, tw) in enumerate(sorted(L, key=lambda t: -t[0])):
        x, y, b, l = c0 + np.cos(a) * rad, c0 + np.sin(a) * rad, a + tw, n * s * r.uniform(0.13, 0.19); w = l * 0.27; k = r.uniform(0.78, 1.2) * mix(0.72, 1.05, rad / (n * s * 0.33)); ca, sa = np.cos(b), np.sin(b)
        R = lambda p: (x + p[0] * ca - p[1] * sa, y + p[0] * sa + p[1] * ca); C = lambda m: tuple(int(v * k * m) for v in (100, 150, 88)) + (255,)
        up = [(0, 0), (l * .2, w * .75), (l * .45, w), (l * .75, w * .62), (l, 0)]; d.polygon([R(p) for p in up], fill=C(1.06)); d.polygon([R((p[0], -p[1])) for p in up], fill=C(0.88)); d.line([R((0, 0)), R((l, 0))], fill=C(1.3), width=s)
    im.resize((n, n), Image.LANCZOS).save(f'{OUT}/sprig.webp', quality=88, method=6, exact=True); print('sprig')

ALL = dict(cobble=cobble, boards=boards, paint=paint, cloth=cloth, iron=iron, brass=brass, grass=grass, leaf=leaf, sprig=sprig)
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
