# Measures a body so armour shaped on one body can be refitted to another: for the trunk, each arm and each leg,
# the outline of the clothed body at many heights between the joints. The game maps every armour point from the
# old outline to the new one and keeps its distance off the surface.
import sys, json, struct
import numpy as np
from scipy.spatial import ConvexHull

def read_glb(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + jl]); bin_ = b[20 + jl + 8:]
    CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = np.dtype(CT[a['componentType']]); off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        if st and st != dt.itemsize * n:
            raw = np.frombuffer(bin_, np.uint8, st * (a['count'] - 1) + dt.itemsize * n, off); idx = (np.arange(a['count'])[:, None] * st + np.arange(dt.itemsize * n)[None]).reshape(-1)
            return np.frombuffer(raw[idx].tobytes(), dt).reshape(a['count'], n)
        return np.frombuffer(bin_, dt, a['count'] * n, off).reshape(a['count'], n)
    nodes = g['nodes']; par = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []): par[c] = i
    def world(i):
        p = np.zeros(3)
        while i is not None: p += np.array(nodes[i]['matrix'][12:15] if 'matrix' in nodes[i] else nodes[i].get('translation', [0, 0, 0])); i = par.get(i)
        return p
    out = {'joints': {}, 'meshes': []}
    for i, n in enumerate(nodes):
        if 'mesh' not in n or 'skin' not in n: continue
        sk = g['skins'][n['skin']]; names = [nodes[j]['name'] for j in sk['joints']]
        for j in sk['joints']: out['joints'][nodes[j]['name']] = world(j)
        for pr in g['meshes'][n['mesh']]['primitives']:
            a = pr['attributes']; P = acc(a['POSITION']).astype(float); J = acc(a['JOINTS_0']).astype(int); W = acc(a['WEIGHTS_0']).astype(float)
            if g['accessors'][a['WEIGHTS_0']]['componentType'] != 5126: W = W / W.sum(1, keepdims=True)
            out['meshes'].append({'name': n.get('name', ''), 'P': P, 'J': J, 'W': W, 'tri': acc(pr['indices']).reshape(-1, 3).astype(int), 'bones': names})
    return out

def cloud(g, want):
    """Dense points on the body with, for each, how much it belongs to the arms and to each limb."""
    Ps, Ws = [], []; names = None
    for m in g['meshes']:
        if not want(m['name']): continue
        names = m['bones']; W = np.zeros((len(m['P']), len(names)))
        np.add.at(W, (np.repeat(np.arange(len(W)), 4), m['J'].reshape(-1)), m['W'].reshape(-1))
        t = m['tri']; P = m['P']
        Ps += [P, (P[t[:, 0]] + P[t[:, 1]]) / 2, (P[t[:, 1]] + P[t[:, 2]]) / 2, (P[t[:, 2]] + P[t[:, 0]]) / 2, (P[t[:, 0]] + P[t[:, 1]] + P[t[:, 2]]) / 3]
        Ws += [W, (W[t[:, 0]] + W[t[:, 1]]) / 2, (W[t[:, 1]] + W[t[:, 2]]) / 2, (W[t[:, 2]] + W[t[:, 0]]) / 2, (W[t[:, 0]] + W[t[:, 1]] + W[t[:, 2]]) / 3]
    return np.concatenate(Ps), np.concatenate(Ws), names

K, SEG = 24, 8
def outline(pts, cx=None):
    """Centre and K radii of the convex outline of points seen from above. Angle 0 faces forward (+z), pi/2 the body's left (+x)."""
    if len(pts) < 4: return None
    q = pts[:, [0, 2]]
    try: h = q[ConvexHull(q).vertices]
    except Exception: return None
    c = np.array([(h[:, 0].min() + h[:, 0].max()) / 2 if cx is None else cx, (h[:, 1].min() + h[:, 1].max()) / 2])
    e = np.concatenate([h + (np.roll(h, -1, 0) - h) * t for t in np.linspace(0, 1, 40, endpoint=False)]) - c
    a = np.arctan2(e[:, 0], e[:, 1]); r = np.hypot(e[:, 0], e[:, 1]); out = np.zeros(K)
    for k in range(K):
        d = np.abs((a - k * 2 * np.pi / K + np.pi) % (2 * np.pi) - np.pi); out[k] = r[d < np.pi / K * 1.01].max() if (d < np.pi / K * 1.01).any() else np.nan
    if np.isnan(out).any():
        ok = ~np.isnan(out); out = np.interp(np.arange(K), np.concatenate([np.where(ok)[0] - K, np.where(ok)[0], np.where(ok)[0] + K]), np.tile(out[ok], 3))
    return c, out

def region(P, marks, cx=None, band=0.011):
    """Outlines at SEG steps between each pair of heights in marks (low to high)."""
    rows = []
    for i in range(len(marks) - 1):
        for j in range(SEG + (i == len(marks) - 2)):
            y = marks[i] + (marks[i + 1] - marks[i]) * j / SEG; o = outline(P[np.abs(P[:, 1] - y) < band], cx); rows.append(o)
    # fill heights with nothing to measure (the very top of the head, past the fingertips) from their neighbours, shrinking
    good = [i for i, o in enumerate(rows) if o is not None]
    for i in range(len(rows)):
        if rows[i] is None: j = min(good, key=lambda g: abs(g - i)); rows[i] = (rows[j][0], rows[j][1] * 0.5 ** abs(i - j))
    C = np.array([o[0] for o in rows]); R = np.array([o[1] for o in rows])
    for _ in range(2):   # ease along the height so plates don't ripple
        R[1:-1] = np.maximum(R[1:-1], (R[:-2] + 2 * R[1:-1] + R[2:]) / 4); C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    return {'y': [round(float(v), 4) for v in marks], 'c': np.round(C, 4).tolist(), 'r': np.round(R, 4).tolist()}

def measure(path, want):
    g = read_glb(path); P, W, names = cloud(g, want); J = g['joints']; ix = {n: i for i, n in enumerate(names)}
    w = lambda *ns: W[:, [ix[n] for n in ns]].sum(1)
    arms = w('upperArmL', 'upperArmR', 'foreArmL', 'foreArmR', 'handL', 'handR'); T = P[arms < 0.5]; top = T[:, 1].max()
    out = {'joints': {k: np.round(v, 4).tolist() for k, v in J.items()}}
    # the widest level of the head (about the brow) is a landmark of its own, and the skull above it is measured as a dome
    hy = np.linspace(J['head'][1] + 0.3 * (top - J['head'][1]), top - 0.25 * (top - J['head'][1]), 12); wide = []
    for y in hy: o = outline(T[np.abs(T[:, 1] - y) < 0.011], 0.0); wide.append(o[1].mean() if o else 0)
    yc = float(hy[int(np.argmax(wide))])
    out['trunk'] = region(T, [0.0, J['shinL'][1], J['thighL'][1], J['spine'][1], J['chest'][1], J['neck'][1], J['head'][1], yc, top], cx=0.0)
    c = np.array([0.0, yc, out['trunk']['c'][SEG * 7][1]]); Hd = T[T[:, 1] >= yc - 0.004] - c; dist = np.linalg.norm(Hd, axis=1); el = np.arcsin(np.clip(Hd[:, 1] / (dist + 1e-9), -1, 1)); az = np.arctan2(Hd[:, 0], Hd[:, 2])
    E = 8; S = np.full((E + 1, K), np.nan)
    for i in range(1, E + 1):
        for k in range(K):
            d = np.abs((az - k * 2 * np.pi / K + np.pi) % (2 * np.pi) - np.pi); m = (np.abs(el - i * np.pi / 2 / E) < np.pi / 2 / E * 0.75) & ((d < np.pi / K * 1.5) | (i >= E - 1))
            if m.any(): S[i, k] = dist[m].max()
    S[0] = out['trunk']['r'][SEG * 7]; S[E] = np.nanmax(S[E])
    for i in range(1, E):
        row = S[i]; ok = ~np.isnan(row)
        if ok.any() and not ok.all(): S[i] = np.interp(np.arange(K), np.concatenate([np.where(ok)[0] - K, np.where(ok)[0], np.where(ok)[0] + K]), np.tile(row[ok], 3))
        elif not ok.any(): S[i] = S[i - 1]
        S[i] = np.maximum(S[i], (np.roll(S[i], 1) + 2 * S[i] + np.roll(S[i], -1)) / 4)
    out['skull'] = {'c': np.round(c, 4).tolist(), 'E': E, 'r': np.round(S, 4).tolist()}
    for s in 'LR':
        A = P[w('upperArm' + s, 'foreArm' + s, 'hand' + s) > 0.5]; out['arm' + s] = region(A, [A[:, 1].min(), J['hand' + s][1], J['foreArm' + s][1], J['upperArm' + s][1], A[:, 1].max()])
        L = P[w('thigh' + s, 'shin' + s, 'foot' + s) > 0.5]; out['leg' + s] = region(L, [0.0, J['foot' + s][1], J['shin' + s][1], J['thigh' + s][1]])
    return out

if __name__ == '__main__':
    models, dst = sys.argv[1], sys.argv[2]
    new = lambda n: n in ('skin_peasant', 'peasant_arms', 'peasant_body', 'peasant_legs', 'peasant_feet')
    bare = lambda n: n in ('skin_peasant', 'under_body', 'under_legs', 'peasant_feet')   # the body under armour
    fit = {'old': measure(models + '/look9a.glb', lambda n: True), 'man': measure(models + '/person-man.glb', new), 'woman': measure(models + '/person-woman.glb', new),
           'man_bare': measure(models + '/person-man.glb', bare), 'woman_bare': measure(models + '/person-woman.glb', bare)}
    json.dump({'K': K, 'SEG': SEG, **fit}, open(dst, 'w'), separators=(',', ':'))
    for k, v in fit.items(): print(k, 'skull', v['skull']['c'], [round(r[0], 3) for r in v['skull']['r']], [round(r[6], 3) for r in v['skull']['r']], 'trunk marks', v['trunk']['y'], 'chest row', [round(x, 3) for x in v['trunk']['r'][SEG * 4][::6]], 'arm', v['armL']['y'], 'leg', v['legL']['y'])
