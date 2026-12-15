# Turns the Quaternius (CC0) base characters + fantasy outfits into Hearthreach people:
# arms brought down to the game's rest pose, skinned to the game's 20 bones, textures shrunk.
import sys, io, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gl
from glb2 import write_glb
from PIL import Image

PACKS = os.environ.get('QUATERNIUS', '.') + '/'   # the folder holding the two unzipped packs
UB = PACKS + 'Universal Base Characters[Standard]/'
MC = PACKS + 'Modular Character Outfits - Fantasy[Standard]/'
EXP = MC + 'Legacy/Exports/glTF (Godot-Unreal)/'

def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(a @ b); s = np.linalg.norm(v)
    if s < 1e-9: return np.eye(3)
    k = v / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + s * K + (1 - c) * K @ K
def rot_axis(axis, ang):
    k = axis / np.linalg.norm(axis); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
def part(R, t):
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
TWIST = 0.25
FING = ('index', 'middle', 'ring', 'pinky', 'thumb')

def collapse(n):
    s = 'L' if n.endswith('_l') else 'R' if n.endswith('_r') else ''
    b = n[:-2] if s else n
    if b in ('root', 'pelvis'): return [('hips', 1)]
    if b == 'spine_01': return [('hips', 0.35), ('spine', 0.65)]
    if b == 'spine_02': return [('spine', 0.6), ('chest', 0.4)]
    if b == 'spine_03': return [('chest', 1)]
    if b == 'neck_01': return [('neck', 1)]
    if b == 'Head': return [('head', 1)]
    if b == 'clavicle': return [('clav' + s, 1)]
    if b == 'upperarm': return [('upperArm' + s, 1)]
    if b == 'lowerarm': return [('foreArm' + s, 1)]
    if b == 'hand' or b.startswith(FING): return [('hand' + s, 1)]
    if b == 'thigh': return [('thigh' + s, 1)]
    if b == 'calf': return [('shin' + s, 1)]
    return [('foot' + s, 1)]

def pose(g, curl=1.0):
    """Per-source-bone transforms that bring the T-pose to the game's rest pose, and the game's joint positions."""
    names = g['names']; J = {n: g['bind'][i][:3, 3].copy() for i, n in enumerate(names)}
    T = {n: np.eye(4) for n in names}; out = {}
    for s, sx in (('L', 1), ('R', -1)):
        q = '_' + s.lower(); m = np.array([sx, 1, 1.0])
        Jc, Ju, Je, Jw = J['clavicle' + q], J['upperarm' + q], J['lowerarm' + q], J['hand' + q]
        Ru = rot_between(Je - Ju, np.array([0.045, -0.295, 0.0]) * m)
        Ts = about(Jc, part(Ru, 0.22)); Ju2 = ap(Ts, Ju)
        Tu = np.eye(4); Tu[:3, :3] = Ru; Tu[:3, 3] = Ju2 - Ru @ Ju
        Je2 = ap(Tu, Je)
        Rf = rot_between(Ru @ (Jw - Je), np.array([0.03, -0.265, 0.035]) * m) @ Ru
        # palms face the thighs
        Rf = rot_axis(Rf @ (Jw - Je), TWIST * sx) @ Rf
        Tf = np.eye(4); Tf[:3, :3] = Rf; Tf[:3, 3] = Je2 - Rf @ Je
        Jw2 = ap(Tf, Jw)
        for n in names:
            if not n.endswith(q): continue
            b = n[:-2]
            if b == 'clavicle': T[n] = Ts
            elif b == 'upperarm': T[n] = Tu
            elif b in ('lowerarm', 'hand') or b.startswith(FING): T[n] = Tf
        pn = np.cross(J['index_01' + q] - Jw, J['pinky_01' + q] - Jw) * sx   # out of the back of the hand
        for f, c in (('index', 1.0), ('middle', 1.1), ('ring', 1.2), ('pinky', 1.3), ('thumb', 0.3)):
            Tc = Tf
            for seg, ang in ((1, 0.32), (2, 0.5), (3, 0.35)):
                nm = f'{f}_0{seg}{q}'; j = J[nm]; d = J[f'{f}_0{seg + 1}{"_leaf" if seg == 3 else ""}{q}'] - j
                ax = np.cross(pn, d); Tc = Tc @ about(j, rot_axis(ax, curl * ang * c)); T[nm] = Tc
            T[f'{f}_04_leaf{q}'] = Tc
        out.update({'clav' + s: Jc, 'upperArm' + s: Ju2, 'foreArm' + s: Je2, 'hand' + s: Jw2, 'thigh' + s: J['thigh' + q], 'shin' + s: J['calf' + q], 'foot' + s: J['foot' + q]})
    out.update({'root': np.zeros(3), 'hips': J['pelvis'], 'spine': J['spine_01'] * 0.4 + J['spine_02'] * 0.6, 'chest': J['spine_03'], 'neck': J['neck_01'], 'head': J['Head']})
    return T, out

def skin(g, m, T):
    names = g['names']; N = len(m['P'])
    WM = np.zeros((N, len(names)), np.float32)
    j = m['JOINTS_0'].astype(int); w = m['WEIGHTS_0'].astype(np.float32)
    for k in range(4): np.add.at(WM, (np.arange(N), j[:, k]), w[:, k])
    WM /= np.maximum(WM.sum(1, keepdims=True), 1e-9)
    TM = np.stack([T[n] for n in names])
    Vh = np.concatenate([m['P'], np.ones((N, 1))], 1)
    P = np.einsum('nb,bij,nj->ni', WM, TM, Vh)[:, :3]
    Nn = np.einsum('nb,bij,nj->ni', WM, TM[:, :3, :3], m['N'].astype(np.float64)); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
    WG = np.zeros((N, len(BONES)), np.float32)
    for bi, n in enumerate(names):
        for gb, f in collapse(n): WG[:, BIX[gb]] += WM[:, bi] * f
    return P, Nn, WG, WM

def top4(W):
    idx = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, idx, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    idx[w < 1e-4] = 0; return idx.astype(np.uint8), w.astype(np.float32)

def img(path, size, q=86, fmt='JPEG'):
    im = Image.open(path).convert('RGB' if fmt == 'JPEG' else 'RGBA').resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, fmt, quality=q); return b.getvalue()

def sub(P, Nn, UV, WG, tri, keepv):
    """Keep the triangles whose three corners are all kept; re-index."""
    kt = keepv[tri].all(1); tri = tri[kt]; used = np.unique(tri); re = -np.ones(len(P), int); re[used] = np.arange(len(used))
    return P[used], Nn[used], UV[used], WG[used], re[tri]
