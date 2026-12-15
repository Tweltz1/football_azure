# Shapes a body, brings it to the game's rest pose (arms down) and skins it to the game's 20 bones.
import numpy as np
from mh import *

def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(a @ b); s = np.linalg.norm(v)
    if s < 1e-9: return np.eye(3)
    k = v / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + s * K + (1 - c) * K @ K
def rot_axis(axis, ang):
    k = axis / np.linalg.norm(axis); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
def part(R, t=0.5):
    # a fraction of a rotation
    ang = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    if ang < 1e-9: return np.eye(3)
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * np.sin(ang))
    return rot_axis(ax, ang * t)
def about(p, R):
    M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M
def ap(M, p): return M[:3, :3] @ p + M[:3, 3]

BONES = [('root', None), ('hips', 'root'), ('spine', 'hips'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck'),
         ('clavL', 'chest'), ('upperArmL', 'clavL'), ('foreArmL', 'upperArmL'), ('handL', 'foreArmL'),
         ('clavR', 'chest'), ('upperArmR', 'clavR'), ('foreArmR', 'upperArmR'), ('handR', 'foreArmR'),
         ('thighL', 'hips'), ('shinL', 'thighL'), ('footL', 'shinL'), ('thighR', 'hips'), ('shinR', 'thighR'), ('footR', 'shinR')]
BIX = {b[0]: i for i, b in enumerate(BONES)}

def collapse(name):
    s = 'L' if name.endswith('.L') else 'R' if name.endswith('.R') else ''
    n = name[:-2] if s else name
    if n in ('root', 'pelvis', 'spine05'): return [('hips', 1)]
    if n in ('spine04', 'spine03'): return [('spine', 1)]
    if n in ('spine02', 'spine01', 'breast'): return [('chest', 1)]
    if n.startswith('neck'): return [('neck', 1)]
    if n == 'clavicle': return [('clav' + s, 1)]
    if n == 'shoulder01': return [('clav' + s, 0.5), ('upperArm' + s, 0.5)]
    if n.startswith('upperarm'): return [('upperArm' + s, 1)]
    if n.startswith('lowerarm'): return [('foreArm' + s, 1)]
    if n.startswith(('wrist', 'metacarpal', 'finger')): return [('hand' + s, 1)]
    if n.startswith('upperleg'): return [('thigh' + s, 1)]
    if n.startswith('lowerleg'): return [('shin' + s, 1)]
    if n.startswith(('foot', 'toe')): return [('foot' + s, 1)]
    return [('head', 1)]

def build(targets):
    V, F, G = load_base()
    for name, w in targets: target(V, name, w)
    V *= 0.1
    mb, J = skeleton(V)
    W = weights()
    names = list(W.keys())
    N = len(V)
    # dense MakeHuman weights
    WM = np.zeros((N, len(names)), np.float32)
    for bi, n in enumerate(names):
        a = np.array(W[n]);
        if len(a): WM[a[:, 0].astype(int), bi] = a[:, 1]
    WM /= np.maximum(WM.sum(1, keepdims=True), 1e-9)
    h = lambda n: J[n + '____head']
    T = {n: np.eye(4) for n in names}
    out = {}
    for s, sx in (('L', 1), ('R', -1)):
        m = np.array([sx, 1, 1.0])
        Jc, Ju, Je, Jw = h('shoulder01.' + s), h('upperarm01.' + s), h('lowerarm01.' + s), h('wrist.' + s)
        Ru = rot_between(Je - Ju, np.array([0.041, -0.295, 0.0]) * m)
        Ts = about(Jc, part(Ru, 0.3)); Ju2 = ap(Ts, Ju)
        Tu = np.eye(4); Tu[:3, :3] = Ru; Tu[:3, 3] = Ju2 - Ru @ Ju
        Je2 = ap(Tu, Je)
        Rf = rot_between(Ru @ (Jw - Je), np.array([0.022, -0.265, 0.03]) * m) @ Ru
        Tf = np.eye(4); Tf[:3, :3] = Rf; Tf[:3, 3] = Je2 - Rf @ Je
        Jw2 = ap(Tf, Jw)
        Jh, Jk, Ja = h('upperleg01.' + s), h('lowerleg01.' + s), h('foot.' + s)
        Rt = rot_between(Jk - Jh, np.array([-0.012, -0.386, 0.008]) * m)
        Tt = about(Jh, Rt); Jk2 = ap(Tt, Jk)
        Rs = rot_between(Rt @ (Ja - Jk), np.array([-0.004, -0.412, -0.012]) * m) @ Rt
        Tsn = np.eye(4); Tsn[:3, :3] = Rs; Tsn[:3, 3] = Jk2 - Rs @ Jk
        Ja2 = ap(Tsn, Ja)
        Tft = np.eye(4); Tft[:3, 3] = Ja2 - Ja
        for n in names:
            if not n.endswith('.' + s): continue
            b = n[:-2]
            if b == 'shoulder01': T[n] = Ts
            elif b.startswith('upperarm'): T[n] = Tu
            elif b.startswith(('lowerarm', 'wrist', 'metacarpal', 'finger')): T[n] = Tf
            elif b.startswith('upperleg'): T[n] = Tt
            elif b.startswith('lowerleg'): T[n] = Tsn
            elif b.startswith(('foot', 'toe')): T[n] = Tft
        # relaxed hands: fingers curl in a little instead of standing straight
        pn = np.cross(h('finger2-1.' + s) - Jw, h('finger5-1.' + s) - Jw)
        for fnum, curl in ((2, 1.0), (3, 1.1), (4, 1.2), (5, 1.3), (1, 0.35)):
            Tc = Tf
            for seg, ang in ((1, 0.3), (2, 0.5), (3, 0.35)):
                nm = f'finger{fnum}-{seg}.{s}'; j = h(nm); d = J[nm + '____tail'] - j
                ax = np.cross(d, pn); R = rot_axis(ax, CURL * ang * curl)
                Tc = Tc @ about(j, R); T[nm] = Tc
        out.update({'clav' + s: h('clavicle.' + s), 'upperArm' + s: Ju2, 'foreArm' + s: Je2, 'hand' + s: Jw2, 'thigh' + s: Jh, 'shin' + s: Jk2, 'foot' + s: Ja2})
    TM = np.stack([T[n] for n in names])                     # (B,4,4)
    Vh = np.concatenate([V, np.ones((N, 1))], 1)
    P = np.einsum('nb,bij,nj->ni', WM, TM, Vh)[:, :3]
    zc = (out['thighL'][2] + out['thighR'][2]) / 2
    out.update({'root': np.zeros(3), 'hips': np.array([0, h('root')[1], zc]), 'spine': np.array([0, h('spine04')[1], h('spine04')[2]]), 'chest': np.array([0, h('spine02')[1], h('spine02')[2]]),
                'neck': np.array([0, h('neck01')[1], h('neck01')[2]]), 'head': np.array([0, h('head')[1], h('head')[2]])})
    # the game's bone weights
    WG = np.zeros((N, len(BONES)), np.float32)
    for bi, n in enumerate(names):
        for g, f in collapse(n): WG[:, BIX[g]] += WM[:, bi] * f
    # eyes, landmarks
    marks = {k: ap(T.get(k.split('____')[0], np.eye(4)), v) for k, v in J.items()}
    body = np.array([g == 'body' for g in G])
    # ground the feet
    used = np.unique(np.concatenate([np.array(f) for f, g in zip(F, G) if g == 'body']))
    y0 = P[used, 1].min(); P[:, 1] -= y0
    for k in out:
        if k != 'root': out[k] = out[k] - np.array([0, y0, 0])
    for k in marks: marks[k] = marks[k] - np.array([0, y0, 0])
    return {'P': P, 'F': F, 'G': G, 'WG': WG, 'WM': WM, 'names': names, 'J': out, 'marks': marks}

def tris_of(faces):
    t = []
    for f in faces:
        t.append([f[0], f[1], f[2]])
        if len(f) == 4: t.append([f[0], f[2], f[3]])
    return np.array(t, int)

def normals(P, tri):
    n = np.zeros_like(P); fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    for i in range(3): np.add.at(n, tri[:, i], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

def top4(W):
    idx = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, idx, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    idx[w < 1e-4] = 0; return idx.astype(np.uint8), w.astype(np.float32)

CURL = 1.0
MAN = [('macrodetails/caucasian-male-young', 1.0), ('macrodetails/universal-male-young-maxmuscle-averageweight', 0.45)]
