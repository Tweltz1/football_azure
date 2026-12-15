# Builds the game's people from the CC0 MakeHuman base mesh: body, face, clothes, boots -> skinned GLB.
import sys, numpy as np
from collections import defaultdict
from body import *
from glb import write_glb

def noise(P, f, seed=0.0):
    x, y, z = P[:, 0] * f + seed, P[:, 1] * f + seed * 1.7, P[:, 2] * f - seed
    return (np.sin(x * 1.0 + np.sin(y * 1.3 + z * 0.7) * 1.4) + np.sin(y * 1.7 + np.sin(z * 1.1 + x * 0.9) * 1.2) + np.sin(z * 1.3 + np.sin(x * 1.9 + y * 0.6))) / 3

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def nearest(Q, P, chunk=400):
    out = np.zeros(len(Q), int)
    for i in range(0, len(Q), chunk):
        d = ((Q[i:i + chunk, None, :] - P[None, :, :]) ** 2).sum(2); out[i:i + chunk] = d.argmin(1)
    return out

def clip(tri, f):
    """Keep the part of a triangle mesh where f > 0. Returns triangles over an extended vertex list, a function that
    extends per-vertex arrays to the new points, and the directed cut edges."""
    N = len(f); ea, eb, et = [], [], []; cache = {}
    def cut(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in cache:
            t = f[k[0]] / (f[k[0]] - f[k[1]]); cache[k] = N + len(ea); ea.append(k[0]); eb.append(k[1]); et.append(t)
        return cache[k]
    out = []; rim = []
    ins = f[tri] > 0; cnt = ins.sum(1)
    out_full = tri[cnt == 3]
    for t, m in zip(tri[(cnt == 1) | (cnt == 2)], ins[(cnt == 1) | (cnt == 2)]):
        if m.sum() == 1:
            i = int(np.argmax(m)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            ab, ac = cut(a, b), cut(a, c); out.append([a, ab, ac]); rim.append((ab, ac))
        else:
            i = int(np.argmin(m)); c, a, b = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            bc, ac = cut(b, c), cut(a, c); out += [[a, b, bc], [a, bc, ac]]; rim.append((bc, ac))
    ea, eb, et = np.array(ea, int), np.array(eb, int), np.array(et)
    def ext(A):
        A = np.asarray(A)
        if not len(ea): return A.copy()
        tt = et if A.ndim == 1 else et[:, None]
        return np.concatenate([A, A[ea] * (1 - tt) + A[eb] * tt])
    T = np.concatenate([out_full, np.array(out, int).reshape(-1, 3)])
    return T, ext, np.array(rim, int).reshape(-1, 2)

def relax(Q, tri, it=6, lam=0.5, w=None):
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(it):
        acc = np.zeros_like(Q); cnt = np.zeros(len(Q))
        np.add.at(acc, e[:, 0], Q[e[:, 1]]); np.add.at(cnt, e[:, 0], 1)
        m = cnt > 0; tgt = Q.copy(); tgt[m] = acc[m] / cnt[m][:, None]
        l = lam if w is None else (lam * w)[:, None]
        Q = Q + (tgt - Q) * l
    return Q

def lerp(a, b, t): return a + (b - a) * t

def simplify(jobs):
    """jobs: [(P, tri, ratio)] -> list of reduced tri arrays (same vertices, fewer triangles, open edges kept)."""
    import tempfile, subprocess, json, os
    d = tempfile.mkdtemp(); meta = []
    for i, (P, tri, ratio) in enumerate(jobs):
        np.ascontiguousarray(P, np.float32).tofile(f'{d}/{i}.pos'); np.ascontiguousarray(tri, np.uint32).tofile(f'{d}/{i}.idx'); meta.append({'id': i, 'ratio': ratio})
    json.dump(meta, open(d + '/jobs.json', 'w'))
    subprocess.run(['node', '/home/user/mh/simplify.mjs', d], check=True)
    return [np.fromfile(f'{d}/{i}.out', np.uint32).reshape(-1, 3).astype(int) for i in range(len(jobs))]

class Model:
    def __init__(self): self.parts = []
    def add(self, P, tri, mat, W, col=None, nrm=None, keep=1.0):
        P = np.asarray(P, float); tri = np.asarray(tri, int)
        if col is None: col = np.ones((len(P), 3))
        self.parts.append({'P': P, 'tri': tri, 'mat': mat, 'W': np.asarray(W, np.float32), 'col': col, 'nrm': nrm, 'keep': keep})
    def reduce(self, scale=1.0):
        todo = [p for p in self.parts if p['keep'] < 1]
        for p in todo:
            if p['nrm'] is None: p['nrm'] = normals(p['P'], p['tri'])
            p.setdefault('tri0', p['tri'])
        for p, t in zip(todo, simplify([(p['P'], p['tri0'], max(p['keep'] * scale, 0.04)) for p in todo])): p['tri'] = t
    def mesh(self, name='body'):
        Ps, Ns, Ws, Cs, prims = [], [], [], [], defaultdict(list); off = 0
        for p in self.parts:
            used = np.unique(p['tri']); re = -np.ones(len(p['P']), int); re[used] = np.arange(len(used))
            n = p['nrm'] if p['nrm'] is not None else normals(p['P'], p['tri'])
            Ps.append(p['P'][used]); Ns.append(n[used]); Ws.append(p['W'][used]); Cs.append(p['col'][used])
            prims[p['mat']].append(re[p['tri']] + off); off += len(used)
        ji, jw = top4(np.concatenate(Ws))
        return {'name': name, 'pos': np.concatenate(Ps), 'nrm': np.concatenate(Ns), 'color': np.concatenate(Cs), 'joints': ji, 'weights': jw,
                'prims': [(m, np.concatenate(t)) for m, t in prims.items()]}

def loft(rings, close_u=True):
    """rings: list of (K,3). Returns P, tri with outward normals when rings run bottom->top... (caller flips if needed)."""
    K = len(rings[0]); P = np.concatenate(rings); tri = []
    for r in range(len(rings) - 1):
        for k in range(K if close_u else K - 1):
            a = r * K + k; b = r * K + (k + 1) % K; c = a + K; d = b + K
            tri += [[a, b, d], [a, d, c]]
    return P, np.array(tri)

def outline(P, sel, y, c, K=48, band=0.02, smooth=3):
    """Largest distance from the centre line in each direction, for body points near height y."""
    p = P[sel]; p = p[np.abs(p[:, 1] - y) < band]
    ang = np.arctan2(p[:, 0] - c[0], p[:, 2] - c[1]); rad = np.hypot(p[:, 0] - c[0], p[:, 2] - c[1])
    r = np.zeros(K); b = np.floor((ang + np.pi) / (2 * np.pi) * K).astype(int) % K
    np.maximum.at(r, b, rad)
    for _ in range(4):   # fill empty directions from neighbours
        e = r < 1e-6; r[e] = np.maximum(np.roll(r, 1), np.roll(r, -1))[e]
    for _ in range(smooth): r = np.maximum(r, (np.roll(r, 1) + r + np.roll(r, -1)) / 3)
    for _ in range(2): r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
    a = (np.arange(K) + 0.5) / K * 2 * np.pi - np.pi
    return a, r

def ring(a, r, y, c):
    return np.stack([c[0] + np.sin(a) * r, np.full(len(a), y) if np.isscalar(y) else y, c[1] + np.cos(a) * r], 1)

def raycast_z(Q, P, tri):
    """For 2D points Q (x,y), the front-most z of the surface."""
    A, B, C = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
    out = np.full(len(Q), -9.0)
    for i, q in enumerate(Q):
        v0 = B[:, :2] - A[:, :2]; v1 = C[:, :2] - A[:, :2]; v2 = q - A[:, :2]
        den = v0[:, 0] * v1[:, 1] - v1[:, 0] * v0[:, 1]; den[np.abs(den) < 1e-14] = 1e-14
        u = (v2[:, 0] * v1[:, 1] - v1[:, 0] * v2[:, 1]) / den; v = (v0[:, 0] * v2[:, 1] - v2[:, 0] * v0[:, 1]) / den
        ok = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
        if ok.any(): out[i] = (A[ok, 2] + u[ok] * (B[ok, 2] - A[ok, 2]) + v[ok] * (C[ok, 2] - A[ok, 2])).max()
    return out

def make(kind='man', outfit='tunic', out='/home/user/sculpt/mh/man.glb', hair=None):
    T = {'man': MAN, 'woman': WOMAN, 'stocky': STOCKY}[kind]
    B = build(T); P = B['P']; WG = B['WG']; WM = B['WM']; names = B['names']; J = B['J']
    faces = [np.array(f) for f, g in zip(B['F'], B['G']) if g == 'body']
    eyeL = P[np.unique(np.concatenate([np.array(f) for f, g in zip(B['F'], B['G']) if g == 'helper-l-eye']))]
    N = len(P); tri_all = tris_of(faces); nrm = normals(P, tri_all)
    bodyv = np.zeros(N, bool); bodyv[np.unique(tri_all)] = True
    wsum = lambda *pre: WM[:, [i for i, n in enumerate(names) if n.startswith(pre)]].sum(1)
    M = Model()
    hipY, neckY = J['hips'][1], J['neck'][1]
    waistY = hipY + 0.085
    # ---- what each point wears
    legw = wsum('upperleg', 'lowerleg', 'pelvis', 'root', 'spine05', 'foot', 'toe')
    armw = wsum('upperarm', 'lowerarm', 'shoulder')
    handw = wsum('wrist', 'metacarpal', 'finger')
    neckw = wsum('neck', 'head', 'jaw') + WG[:, BIX['head']]
    forew = wsum('lowerarm')
    y = P[:, 1]; x = P[:, 0]; z = P[:, 2]
    bootTop = J['footL'][1] + 0.235
    isarm = (armw + handw) > 0.5
    # how far down the forearm, 0 at the elbow and 1 at the wrist
    fl = np.zeros(N)
    for s in 'LR':
        e, h = J['foreArm' + s], J['hand' + s]; d = (h - e) / np.linalg.norm(h - e) ** 2
        side = (x > 0) if s == 'L' else (x < 0); fl[side] = ((P[side] - e) @ d)
    sleeveEnd = 0.5 if outfit != 'long' else 0.93
    a_arm = smoothstep(0.3, 0.7, armw + handw); a_fore = smoothstep(0.3, 0.7, forew + handw)
    yV = neckY - 0.1
    shirt_f = np.minimum.reduce([lerp(y - (waistY - 0.05), 0.1, a_arm), (0.4 - neckw) * 0.12, lerp(0.1, (sleeveEnd - fl) * 0.26, a_fore),
                                 np.minimum(np.maximum(np.abs(x) - 0.5 * (y - yV), 0.02 - z), 0.1)])
    pants_f = np.minimum.reduce([(waistY + 0.03) - y, y - (bootTop - 0.06), lerp(0.1, -0.1, a_arm), (legw - 0.35) * 0.1])
    shoew = wsum('lowerleg', 'foot', 'toe')
    boot_f = np.minimum.reduce([(bootTop - 0.025) - y, (shoew - 0.5) * 0.1, lerp(0.1, -0.1, a_arm)])
    def garment(field, mat, off, fold=0.0, extra=None, seed=1.0, smooth=0, minoff=0.004, keep=0.45, cinch=None):
        tri, ext, rim = clip(tri_all, field)
        d = np.full(N, off) + fold * (noise(P, 30, seed) * 0.6 + noise(P, 75, seed + 3) * 0.4)
        if extra is not None: d = d + extra
        if cinch is not None: d = lerp(d, 0.006, np.exp(-((y - cinch) / 0.024) ** 2) * (1 - a_arm))
        Pq, nq, Wq, dq = ext(P), ext(nrm), ext(WG), ext(d)
        nq = nq / (np.linalg.norm(nq, axis=1, keepdims=True) + 1e-12)
        Q = Pq + nq * dq[:, None]
        if smooth:
            Q = relax(Q, tri, smooth)
            dd = ((Q - Pq) * nq).sum(1); push = np.maximum(minoff - dd, 0); Q = Q + nq * push[:, None]
        M.add(Q, tri, mat, Wq, keep=keep)
        if len(rim):
            n0 = len(Q); a, b = rim[:, 0], rim[:, 1]
            PP = np.concatenate([Q, Pq - nq * 0.003]); t = np.concatenate([np.stack([b, a, a + n0], 1), np.stack([b, a + n0, b + n0], 1)])
            M.add(PP, t, mat, np.concatenate([Wq, Wq]))
    # sleeves end in a rolled cuff; the shirt blouses over the belt
    cuffS = 0.007 * smoothstep(sleeveEnd - 0.2, sleeveEnd - 0.06, fl) * a_fore
    blouse = 0.005 * np.exp(-((y - (waistY + 0.045)) / 0.05) ** 2) * (1 - a_arm) + 0.004 * a_arm
    garment(pants_f, 'pants', 0.008, 0.003, seed=2.0, smooth=3)
    bust = (0.015 * np.exp(-((y - (J['upperArmL'][1] - 0.1)) / 0.06) ** 2) * (z > 0) * (1 - a_arm)) if kind == 'woman' else 0
    garment(shirt_f, 'shirt', 0.013, 0.005, extra=cuffS + blouse + bust, seed=5.0, smooth=26 if kind == 'woman' else 14, minoff=0.005, cinch=waistY - 0.012)
    # ---- skin: everything not well under cloth
    lipw = smoothstep(0.42, 0.8, wsum('oris')) * (z > 0.1)
    col = np.ones((N, 3)); lipc = np.array([0.8, 0.58, 0.56]); col = col * (1 - lipw[:, None]) + lipc * lipw[:, None]
    skin_f = 0.014 - np.maximum.reduce([shirt_f, pants_f, boot_f])
    tri, ext, rim = clip(tri_all, skin_f)
    nq = ext(nrm); nq = nq / (np.linalg.norm(nq, axis=1, keepdims=True) + 1e-12)
    hd = ext(WG)[:, BIX['head']] + ext(WG)[:, BIX['neck']] > 0.5; th_ = hd[tri].all(1)
    M.add(ext(P), tri[th_], 'skin', ext(WG), col=ext(col), nrm=nq, keep=0.72)
    M.add(ext(P), tri[~th_], 'skin', ext(WG), col=ext(col), nrm=nq, keep=0.4)
    # ---- boots: a lofted shoe on each foot and a shaft up the calf
    K = 28; th = (np.arange(K) + 0.5) / K * 2 * np.pi
    for s, sx in (('L', 1), ('R', -1)):
        side = (x > 0) if s == 'L' else (x < 0)
        ank = J['foot' + s]
        fsel = bodyv & side & (shoew > 0.5) & (y < ank[1] + 0.035)
        fp = P[fsel]; z0, z1 = fp[:, 2].min() - 0.008, fp[:, 2].max() + 0.01
        rings = []; ns = 15
        for i in range(ns):
            u = i / (ns - 1); zs = z0 + (z1 - z0) * u
            sl = fp[np.abs(fp[:, 2] - np.clip(zs, z0 + 0.02, z1 - 0.022)) < 0.014]
            cx = (sl[:, 0].min() + sl[:, 0].max()) / 2; hw = (sl[:, 0].max() - sl[:, 0].min()) / 2 + 0.008
            yt = sl[:, 1].max() + 0.009; yb = -0.002
            k = 1.0
            if u < 0.16: k = np.sqrt(1 - ((0.16 - u) / 0.16) ** 2) * 0.75 + 0.25
            if u > 0.8: k = np.sqrt(max(1 - ((u - 0.8) / 0.2) ** 2, 0)) * 0.92 + 0.08
            hw *= k; hh = (yt - yb) / 2 * (k if u > 0.8 else 1); ym = yb + hh
            cs, sn = np.cos(th), np.sin(th)
            px = cx + hw * np.sign(cs) * np.abs(cs) ** 0.75
            py = ym + hh * np.where(sn > 0, np.abs(sn) ** 0.8, -np.abs(sn) ** 0.35)
            rings.append(np.stack([px, py, np.full(K, zs)], 1))
        Pb, tb = loft(rings)
        Pb = np.concatenate([Pb, [rings[0].mean(0)], [rings[-1].mean(0)]]); n0 = len(Pb) - 2
        caps = [[n0, (k + 1) % K, k] for k in range(K)] + [[n0 + 1, (ns - 1) * K + k, (ns - 1) * K + (k + 1) % K] for k in range(K)]
        tb = np.concatenate([tb, np.array(caps)])
        Wf = np.zeros((len(Pb), len(BONES))); Wf[:, BIX['foot' + s]] = 1
        M.add(Pb, tb, 'boots', Wf, keep=0.6)
        leg = bodyv & side & (wsum('lowerleg', 'foot', 'upperleg', 'toe') > 0.5)
        ys = np.linspace(ank[1] - 0.03, bootTop, 9); rings = []; cs, sn = np.cos(th), np.sin(th)
        def sect(yy, grow):
            bd = 0.012
            while (leg & (np.abs(y - yy) < bd)).sum() < 10: bd += 0.006
            sl = P[leg & (np.abs(y - yy) < bd)]
            cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
            rx, rz = (sl[:, 0].max() - sl[:, 0].min()) / 2 + grow, (sl[:, 2].max() - sl[:, 2].min()) / 2 + grow
            return np.stack([cx + rx * cs, np.full(K, yy), cz + rz * sn], 1)
        for i, yy in enumerate(ys):
            t = i / (len(ys) - 1)
            rings.append(sect(yy, 0.011 + 0.003 * np.sin(i * 2.1) * (t < 0.8) + 0.006 * smoothstep(0.8, 1, t)))
        top = ys[-1]
        shaft = [*rings, sect(top - 0.03, 0.02), sect(top - 0.034, 0.012)]
        Pb, tb = loft(shaft[:9]); Pb2, tb2 = loft([shaft[8], shaft[9], shaft[10]]); Pb3, tb3 = loft([sect(top - 0.004, 0.003), shaft[8]])
        for PP, tt in ((Pb, tb[:, ::-1]), (Pb2, tb2[:, ::-1]), (Pb3, tb3[:, ::-1])):
            M.add(PP, tt, 'boots', WG[leg][nearest(PP, P[leg])], keep=0.7)
    # ---- eyes
    HW = np.zeros(len(BONES)); HW[BIX['head']] = 1
    ec = eyeL.mean(0); er = (eyeL.max(0) - eyeL.min(0)).mean() / 2 * 1.0
    for sx in (1, -1):
        c = ec * np.array([sx, 1, 1]); rings = []; U, Vn = 20, 14
        Pp = []; cls = []
        for i in range(Vn + 1):
            th = i / Vn * np.pi * 0.6          # from the pole facing forward
            for k in range(U):
                ph = k / U * 2 * np.pi
                Pp.append(c + er * np.array([np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), np.cos(th)]))
        Pp = np.array(Pp); tri = []
        for i in range(Vn):
            for k in range(U):
                a = i * U + k; b = i * U + (k + 1) % U; tri.append([a, b + U, b]); tri.append([a, a + U, b + U])
        tri = np.array(tri); band = tri[:, 0] // U
        HWs = np.tile(HW, (len(Pp), 1))
        M.add(Pp, tri[band < 2], 'pupil', HWs); M.add(Pp, tri[(band >= 2) & (band < 6)], 'iris', HWs); M.add(Pp, tri[band >= 6], 'eye', HWs)
    # ---- brows: strips laid on the brow ridge
    headsel = bodyv & (WG[:, BIX['head']] > 0.5)
    htri = tri_all[headsel[tri_all].all(1)]; htri = htri[nrm[htri[:, 0], 2] > 0.1]
    thick = 0.0036 if kind != 'woman' else 0.0024
    for sx in (1, -1):
        nu, nv = 14, 4; Q = []
        for i in range(nu):
            t = i / (nu - 1)
            bx = ec[0] + (-0.016 + 0.036 * t); by = ec[1] + 0.0155 + 0.004 * np.sin(np.pi * min(t * 1.2, 1) ** 0.8) - 0.003 * t
            h = thick * (0.55 + 0.45 * np.sin(np.pi * (0.25 + 0.6 * t))) * (1 - 0.55 * t ** 3)
            for jv in range(nv): Q.append([sx * bx, by + (jv / (nv - 1) - 0.5) * 2 * h])
        Q = np.array(Q); zz = raycast_z(Q, P, htri) + 0.0011
        Pp = np.column_stack([Q, zz]); tri = []
        for i in range(nu - 1):
            for jv in range(nv - 1):
                a = i * nv + jv; b = a + nv
                tri += [[a, b, b + 1], [a, b + 1, a + 1]] if sx > 0 else [[a, b + 1, b], [a, a + 1, b + 1]]
        M.add(Pp, np.array(tri), 'hair', np.tile(HW, (len(Pp), 1)))
    # ---- tunic skirt and belt
    if outfit in ('tunic', 'long'):
        torso = bodyv & (~isarm) & (handw < 0.3)
        c = (0.0, J['hips'][2] + 0.012)
        drop = 0.5 if kind == 'woman' else 0.2
        ys = np.linspace(waistY + 0.012, hipY - drop, 9 if drop < 0.3 else 13); rings = []
        for i, yy in enumerate(ys):
            t = i / (len(ys) - 1)
            a, r = outline(P, torso, max(yy, hipY - 0.26), c, band=0.022)
            if yy < hipY - 0.26: r = r * (1 + (hipY - 0.26 - yy) * 1.5) + (hipY - 0.26 - yy) * 0.08
            rings.append(ring(a, r * (1.0 + 0.1 * t) + 0.012 + (0.012 if drop < 0.3 else 0.02) * min(t * 4, 1) + 0.01 * t + 0.004 * np.sin(a * 7 + 1.3) * t, yy, c))
        Ps, tri = loft(rings[::-1])
        near = nearest(Ps, P[torso]); Wn = WG[torso][near].copy()
        # the skirt follows each thigh more the lower it hangs, so a lifted knee carries the cloth with it
        tt = np.clip((ys[0] - Ps[:, 1]) / (ys[0] - ys[-1]), 0, 1) ** 0.35 * (0.94 if drop < 0.3 else 0.985); sl_ = smoothstep(-0.03, 0.03, Ps[:, 0])
        Wn = np.zeros((len(Ps), len(BONES))); Wn[:, BIX['hips']] = 1 - tt; Wn[:, BIX['thighL']] = tt * sl_; Wn[:, BIX['thighR']] = tt * (1 - sl_)
        M.add(Ps, tri, 'skirt', Wn, keep=0.6)
        by = waistY - 0.012; rings = []
        for dy, dr in ((-0.021, 0.019), (-0.019, 0.025), (0.019, 0.025), (0.021, 0.019)):
            a, r = outline(P, torso, by + dy, c, band=0.02); rings.append(ring(a, r + dr * 0.25 + 0.009, by + dy, c))
        Ps, tri = loft(rings[::-1]); near = nearest(Ps, P[torso])
        M.add(Ps, tri, 'belt', WG[torso][near])
        a, r = outline(P, torso, by, c, band=0.02); k = len(a) // 2; fz = c[1] + r[k] + 0.02
        bw, bh, bd = 0.021, 0.027, 0.006
        bp = np.array([[sxx * bw, by + syy * bh, fz + szz * bd] for sxx in (-1, 1) for syy in (-1, 1) for szz in (-1, 1)])
        bt = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [1, 5, 7], [1, 7, 3], [0, 2, 6], [0, 6, 4]])
        M.add(bp, bt, 'metal', WG[torso][nearest(bp, P[torso])])
    bones = [{'name': n, 'parent': p, 'pos': J[n]} for n, p in BONES]
    from hair import hair_styles
    HS = hair_styles(P, tri_all, nrm, WG[:, BIX['head']] * bodyv, J, ec, kind, lambda yy, c, K: outline(P, bodyv & ~isarm & (handw < 0.3), yy, c, K=K, band=0.015, smooth=2))
    if hair:
        for hn in hair.split('+'):
            hp, ht = HS[hn]; M.add(hp, ht, 'hair', np.tile(HW, (len(hp), 1)))
    else:
        hm = []
        red = simplify([(hp, ht, 0.55) for hp, ht in HS.values()])
        for (hn, (hp, ht0)), ht in zip(HS.items(), red):
            nn = normals(hp, ht0); u = np.unique(ht); re = -np.ones(len(hp), int); re[u] = np.arange(len(u))
            hm.append({'name': 'hair_' + hn, 'pos': hp[u] - J['head'], 'nrm': nn[u], 'color': np.ones((len(u), 3)), 'prims': [('hair', re[ht])]})
        write_glb(out.replace('.glb', '-hair.glb'), hm, None, {'hair': (0.29, 0.18, 0.1)})
    M.reduce()
    m = M.mesh()
    M.reduce(0.3); mlo = M.mesh('body_lo')
    cols = {'skin': (0.85, 0.66, 0.51), 'hair': (0.29, 0.18, 0.1), 'shirt': (0.18, 0.44, 0.56), 'skirt': (0.18, 0.44, 0.56), 'pants': (0.29, 0.25, 0.22), 'boots': (0.23, 0.16, 0.12), 'belt': (0.23, 0.16, 0.1), 'metal': (0.72, 0.63, 0.38),
            'eye': (0.8, 0.79, 0.77), 'iris': (0.2, 0.27, 0.3), 'pupil': (0.03, 0.03, 0.03)}
    write_glb(out, [m, mlo] if not hair else [m], bones, cols)
    print('lo tris', sum(len(t) for _, t in mlo['prims']))
    print(kind, 'verts', len(m['pos']), 'tris', sum(len(t) for _, t in m['prims']) // 3, 'height', round(float(P[:, 1].max()), 3))
    return B

WOMAN = [('macrodetails/caucasian-female-young', 1.0), ('macrodetails/universal-female-young-averagemuscle-averageweight', 1.0)]
STOCKY = [('macrodetails/caucasian-male-young', 1.0), ('macrodetails/universal-male-young-maxmuscle-averageweight', 0.5), ('macrodetails/universal-male-young-averagemuscle-maxweight', 0.55)]
if __name__ == '__main__':
    k = sys.argv[1] if len(sys.argv) > 1 else 'man'
    h = sys.argv[2] if len(sys.argv) > 2 else None
    if k == 'export':
        for kk in ('man', 'woman', 'stocky'): make(kk, out=f'/home/user/repo/survival-game/public/models/person-{kk}.glb')
    elif h:
        for hn in h.split(','): make(k, out=f'/home/user/sculpt/mh/{k}_{hn}.glb', hair=hn)
    else: make(k, out=f'/home/user/sculpt/mh/{k}.glb')
