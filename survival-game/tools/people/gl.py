# Reads a .gltf + .bin: meshes with skin data and the joints' bind positions.
import json, os, numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load(path):
    g = json.load(open(path)); d = os.path.dirname(path)
    bufs = [open(os.path.join(d, b['uri'].replace('%20', ' ')), 'rb').read() for b in g['buffers']]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = CT[a['componentType']]; n = NC[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        if st and st != np.dtype(dt).itemsize * n:
            raw = np.frombuffer(bufs[v['buffer']], np.uint8, st * a['count'], off).reshape(a['count'], st)[:, :np.dtype(dt).itemsize * n]
            arr = np.frombuffer(raw.tobytes(), dt).reshape(a['count'], n)
        else: arr = np.frombuffer(bufs[v['buffer']], dt, a['count'] * n, off).reshape(a['count'], n)
        if a.get('normalized'): arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr.copy()
    skin = g['skins'][0]; names = [g['nodes'][j]['name'] for j in skin['joints']]
    ibm = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    bind = np.linalg.inv(ibm)
    par = {}
    for i, n in enumerate(g['nodes']):
        for c in n.get('children', []): par[c] = i
    parents = [g['nodes'][par[j]]['name'] if par.get(j) in skin['joints'] else None for j in skin['joints']]
    meshes = []
    for n in g['nodes']:
        if 'mesh' not in n: continue
        m = g['meshes'][n['mesh']]
        for pr in m['primitives']:
            A = pr['attributes']; o = {'name': m['name'], 'node': n['name'], 'mat': g['materials'][pr['material']]['name'], 'P': acc(A['POSITION']).astype(np.float64), 'N': acc(A['NORMAL']), 'tri': acc(pr['indices']).reshape(-1, 3).astype(int)}
            for k in A:
                if k.startswith(('TEXCOORD', 'COLOR', 'JOINTS', 'WEIGHTS')): o[k] = acc(A[k])
            pass
            o['TRS'] = {k: n.get(k) for k in ('translation', 'rotation', 'scale')}
            meshes.append(o)
    return {'names': names, 'parents': parents, 'bind': bind, 'meshes': meshes}
