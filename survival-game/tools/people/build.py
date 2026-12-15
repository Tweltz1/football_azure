# Builds the game's people from the Quaternius CC0 packs. Run: python3 build.py <out models dir> [preview dir]
import sys, os, json, subprocess, tempfile; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from quat import *
from scipy.spatial import cKDTree

OUT = sys.argv[1]; PREVIEW = sys.argv[2] if len(sys.argv) > 2 else None
SCALE = 0.975
HAND_SHRINK = 0.14
HAIRDIR = UB + 'Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/'
UPPER = [BIX[k] for k in ('chest', 'neck', 'head', 'clavL', 'clavR', 'upperArmL', 'upperArmR', 'foreArmL', 'foreArmR', 'handL', 'handR')]

def islands(tri, nv, keep_min):
    """Drop loose scraps: connected pieces with fewer than keep_min triangles."""
    par = np.arange(nv)
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in tri:
        ra, rb, rc = find(a), find(b), find(c); par[rb] = ra; par[rc] = ra
    root = np.array([find(t[0]) for t in tri]); ids, cnt = np.unique(root, return_counts=True)
    ok = set(ids[cnt >= keep_min]); return tri[np.array([r in ok for r in root], bool)]

def weld_key(P): return np.round(P * 2000).astype(np.int64)

def simplify(jobs):
    d = tempfile.mkdtemp(); meta = []
    for i, (pos, tri, ratio) in enumerate(jobs):
        np.ascontiguousarray(pos, np.float32).tofile(f'{d}/{i}.pos'); np.ascontiguousarray(tri, np.uint32).tofile(f'{d}/{i}.idx'); meta.append({'id': i, 'ratio': ratio, 'err': 0.03})
    json.dump(meta, open(d + '/jobs.json', 'w'))
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simplify.mjs'), d], check=True)
    return [np.fromfile(f'{d}/{i}.out', np.uint32).reshape(-1, 3).astype(int) for i in range(len(jobs))]

def part_name(n, outfit):
    n = n.lower()
    for k in ('hood', 'pauldron', 'belt', 'bracer', 'knee', 'arms', 'legs', 'feet', 'boots', 'body'):
        if k in n: return outfit + '_' + {'boots': 'feet', 'knee': 'kneepads'}.get(k, k)
    return outfit + '_body'

NECK_SLIM, SHOULDER_OUT = 0.17, 0.014
def reshape(P, WG, J):
    """A slimmer neck and slightly broader shoulders than the pack's bodies, for body and clothes alike."""
    P = P.copy(); y0, y1 = J['neck'][1] - 0.015, J['head'][1] + 0.02
    t = np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1); bump = np.sin(t * np.pi) ** 0.8 * ((P[:, 1] > y0) & (P[:, 1] < y1))
    core = np.clip(1.6 - np.abs(P[:, 0]) / 0.07, 0, 1)                      # the column of the neck, not the shoulders beside it
    zc = J['neck'][2] + (J['head'][2] - J['neck'][2]) * t; k = 1 - NECK_SLIM * bump * core
    P[:, 0] *= k; P[:, 2] = zc + (P[:, 2] - zc) * k
    for s, sg in (('L', 1), ('R', -1)):
        w = WG[:, [BIX[b + s] for b in ('upperArm', 'foreArm', 'hand')]].sum(1) + 0.5 * WG[:, BIX['clav' + s]]
        P[:, 0] += sg * SHOULDER_OUT * np.clip(w, 0, 1)
    return P

def person(key, body_file, outfits):
    gb = gl.load(UB + 'Base Characters/Godot - UE/' + body_file); Tb, Jb = pose(gb)
    J0 = {k: np.array(v, float).copy() for k, v in Jb.items()}
    for sd, sg in (('L', 1), ('R', -1)):
        for bn in ('upperArm', 'foreArm', 'hand'): Jb[bn + sd] = np.array(Jb[bn + sd], float) + [sg * SHOULDER_OUT, 0, 0]
    meshes = []; lo_jobs = []
    for outfit, ofile in outfits:
        go = gl.load(EXP + 'Outfits/' + ofile); To, Jo = pose(go)
        OP = []; byname = {}
        for m in go['meshes']:
            P, Nn, WG, WM = skin(go, m, To)
            P = reshape(P, WG, J0)
            hand = WG[:, BIX['handL']] + WG[:, BIX['handR']] > 0.5
            P, Nn, UV, WG, t = sub(P, Nn, m['TEXCOORD_0'], WG, m['tri'], ~hand)
            if len(t): t = islands(t, len(P), 24)
            if not len(t): continue
            pn = part_name(m['name'], outfit)
            if 'hood' not in pn and 'pauldron' not in pn: OP.append(P); OP.append((P[t[:, 0]] + P[t[:, 1]] + P[t[:, 2]]) / 3)
            byname.setdefault(pn, []).append((P, Nn, UV, WG, t))
        for pn, ps in byname.items():
            off = 0; Ps, Ns, Us, Ws, Ts = [], [], [], [], []
            for P, Nn, UV, WG, t in ps: Ps.append(P); Ns.append(Nn); Us.append(UV); Ws.append(WG); Ts.append(t + off); off += len(P)
            P, Nn, UV, WG, t = np.concatenate(Ps), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Ws), np.concatenate(Ts)
            j, w = top4(WG)
            meshes.append({'name': pn, 'pos': P * SCALE, 'nrm': Nn, 'uv': UV, 'joints': j, 'weights': w, 'prims': [(outfit, t)]})
        tree = cKDTree(np.concatenate(OP))
        for m in gb['meshes']:
            P, Nn, WG, WM = skin(gb, m, Tb); tri = m['tri']; UV = m['TEXCOORD_0']
            P = reshape(P, WG, J0)
            # hands a little smaller, shrunk towards the wrist they hang from
            for hs in 'LR':
                wh = WG[:, BIX['hand' + hs]][:, None]; P = Jb['hand' + hs] + (P - Jb['hand' + hs]) * (1 - HAND_SHRINK * wh)
            if 'Hair' in m['mat'] or 'Eye' in m['mat']:
                if outfit != outfits[0][0]: continue
                j, w = top4(WG); meshes.append({'name': 'brows' if 'Hair' in m['mat'] else 'eyes', 'pos': P * SCALE, 'nrm': Nn, 'uv': UV, 'joints': j, 'weights': w, 'prims': [(('brow' + m['mat'][-1]) if 'Hair' in m['mat'] else 'eye', tri)]}); continue
            if outfit == outfits[0][0]:
                # the bare body under armour, as a close padded suit: trunk and arms, and the legs, without head, hands or feet
                cw = (WG[tri[:, 0]] + WG[tri[:, 1]] + WG[tri[:, 2]]) / 3; cy = P[tri].mean(1)[:, 1]
                head = (cw[:, BIX['head']] + cw[:, BIX['neck']] > 0.6) & (cy > Jb['neck'][1] + 0.035)
                hand = cw[:, BIX['handL']] + cw[:, BIX['handR']] > 0.45
                foot = cw[:, BIX['footL']] + cw[:, BIX['footR']] > 0.5
                leg = cw[:, [BIX[k] for k in ('thighL', 'thighR', 'shinL', 'shinR')]].sum(1) > 0.5
                for nm, sel in (('under_body', ~head & ~hand & ~foot & ~leg), ('under_legs', leg & ~foot)):
                    idx = tri[sel]; used = np.unique(idx); re = -np.ones(len(P), int); re[used] = np.arange(len(used))
                    j, w = top4(WG[used])
                    meshes.append({'name': nm, 'pos': (P[used] + Nn[used] * 0.004) * SCALE, 'nrm': Nn[used], 'uv': UV[used], 'joints': j, 'weights': w, 'prims': [('under', re[idx])]})
            d, _ = tree.query(P); upper = WG[:, UPPER].sum(1) > 0.5
            bare = (d > 0.035) & upper
            bare |= (WG[:, BIX['head']] + WG[:, BIX['neck']] > 0.6) & (P[:, 1] > Jb['neck'][1] - 0.02)
            bare |= WG[:, BIX['handL']] + WG[:, BIX['handR']] > 0.35
            # the wrist too, well up inside the cuff, so no gap opens between sleeve and hand
            for hs in 'LR':
                bare |= (WG[:, BIX['hand' + hs]] + WG[:, BIX['foreArm' + hs]] > 0.6) & (np.linalg.norm(P - Jb['hand' + hs], axis=1) < 0.13)
            kt = bare[tri].any(1); ring = np.zeros(len(P), bool); ring[np.unique(tri[kt])] = True; ring &= ~bare
            P = P.copy(); P[ring] -= Nn[ring] * 0.012
            P, Nn, UV, WG, tri = sub(P, Nn, UV, WG, tri, bare | ring); tri = islands(tri, len(P), 40)
            j, w = top4(WG)
            meshes.append({'name': 'skin_' + outfit, 'pos': P * SCALE, 'nrm': Nn, 'uv': UV, 'joints': j, 'weights': w, 'prims': [('skin', tri)]})
    # far-distance copies with fewer triangles
    los = simplify([(m['pos'], m['prims'][0][1], 0.16 if m['name'].startswith('skin') else 0.2) for m in meshes])
    lo = []
    for m, t in zip(meshes, los):
        used = np.unique(t); re = -np.ones(len(m['pos']), int); re[used] = np.arange(len(used))
        lo.append({**m, 'name': m['name'] + '_lo', 'pos': m['pos'][used], 'nrm': m['nrm'][used], 'uv': m['uv'][used], 'joints': m['joints'][used], 'weights': m['weights'][used], 'prims': [(m['prims'][0][0], re[t])]})
    bones = [{'name': n, 'parent': p, 'pos': Jb[n] * SCALE} for n, p in BONES]
    mats = {k: (1, 1, 1) for k in ('skin', 'eye', 'brow1', 'brow2', 'peasant', 'ranger', 'under')}
    write_glb(f'{OUT}/person-{key}.glb', meshes + lo, bones, mats)
    print(key, {m['name']: len(m['prims'][0][1]) for m in meshes}, 'lo', sum(len(m['prims'][0][1]) for m in lo))
    print('  joints', {k: np.round(v * SCALE, 3).tolist() for k, v in Jb.items()})
    # hair: static meshes in the head bone's own space
    hm = []
    for f in sorted(os.listdir(HAIRDIR)):
        if not f.endswith('.gltf') or f.startswith('Eyebrows'): continue
        gh = gl.load(HAIRDIR + f); Jh = gh['bind'][gh['names'].index('Head')][:3, 3]
        for m in gh['meshes']:
            hm.append({'name': 'hair_' + f[5:-5].lower(), 'pos': (m['P'] - Jh) * SCALE, 'nrm': m['N'], 'uv': m['TEXCOORD_0'], 'prims': [('hair' + m['mat'][-1], m['tri'])]})
    write_glb(f'{OUT}/person-{key}-hair.glb', hm, None, {'hair1': (1, 1, 1), 'hair2': (1, 1, 1)})
    print('  hair', [(m['name'], len(m['prims'][0][1])) for m in hm], 'head joint', np.round(Jh, 3))
    if PREVIEW:
        T = MC + 'Textures/'; B = UB + 'Base Characters/Textures/'
        tx = {'peasant': {'map': img(T + 'Peasant/T_Peasant_BaseColor.png', 1024)}, 'ranger': {'map': img(T + 'Ranger/T_Ranger_BaseColor.png', 1024)}, 'skin': {'map': img(B + SKIN[key], 1024)}, 'eye': {'map': img(B + 'T_Eye_Brown.png', 256, fmt='PNG')}}
        for outfit, _ in outfits:
            ms = [m for m in meshes if m['name'].startswith(outfit) or m['name'] in ('skin_' + outfit, 'eyes', 'brows')]
            write_glb(f'{PREVIEW}/q_{key}_{outfit}.glb', ms, bones, {**mats, 'brow1': (0.25, 0.15, 0.08), 'brow2': (0.25, 0.15, 0.08)}, textures={k: v for k, v in tx.items()})

SKIN = {'man': 'T_Superhero_Male_Ligh.png', 'woman': 'T_Superhero_Female_Light_BaseColor.png'}
def textures():
    T = MC + 'Textures/'; B = UB + 'Base Characters/Textures/'; H = UB + 'Hairstyles/Textures/'
    os.makedirs(OUT + '/tex', exist_ok=True)
    def save(src, name, size, q=84, fmt='JPEG'):
        open(f'{OUT}/tex/{name}', 'wb').write(img(src, size, q, fmt))
    for o in ('Peasant', 'Ranger'):
        for i, suf in enumerate(('', '_2', '_3')): save(f'{T}{o}/T_{o}{suf}_BaseColor.png', f'{o.lower()}-{i + 1}.jpg', 1024)
        save(f'{T}{o}/T_{o}_Normal.png', f'{o.lower()}-n.jpg', 1024, 88); save(f'{T}{o}/T_{o}_ORM.png', f'{o.lower()}-orm.jpg', 512)
    for k, f in SKIN.items(): save(B + f, f'skin-{k}.jpg', 1024, 88)
    save(B + 'T_Superhero_Male_Normal.png', 'skin-man-n.jpg', 1024, 88); save(B + 'T_Superhero_Female_Normal.png', 'skin-woman-n.jpg', 1024, 88)
    save(B + 'T_Eye_Brown.png', 'eye.png', 256, fmt='PNG')
    save(H + 'T_Hair_1_BaseColor.png', 'hair-1.jpg', 1024); save(H + 'T_Hair_2_BaseColor.png', 'hair-2.jpg', 1024)
    save(H + 'T_Hair_1_Normal.png', 'hair-1-n.jpg', 1024, 88); save(H + 'T_Hair_2_Normal.png', 'hair-2-n.jpg', 1024, 88)

if __name__ == '__main__':
    person('man', 'Superhero_Male_FullBody.gltf', [('peasant', 'Male_Peasant.gltf'), ('ranger', 'Male_Ranger.gltf')])
    person('woman', 'Superhero_Female_FullBody.gltf', [('peasant', 'Female_Peasant.gltf'), ('ranger', 'Female_Ranger.gltf')])
    textures()
