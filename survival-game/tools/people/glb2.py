# Minimal GLB writer: skinned or static meshes with named materials and a named bone tree.
import json, struct
import numpy as np

def write_glb(path, meshes, bones=None, materials=None, extras_nodes=None, textures=None):
    # textures: {matname: {'map': bytes, 'normal': bytes, 'orm': bytes}} (jpeg/png bytes, embedded)
    """meshes: [{name, pos(N,3), nrm(N,3), prims:[(matname, idx(M,3))], joints(N,4)?, weights(N,4)?, parent?: bone name, color(N,3)?}]
    bones: [{name, parent(name|None), pos(world xyz)}]  materials: {name: (r,g,b) linear-ish 0..1}"""
    bins = bytearray(); views = []; accs = []
    def add(arr, target=None, ctype=5126, typ='VEC3', minmax=False):
        nonlocal bins
        while len(bins) % 4: bins += b'\0'
        off = len(bins); b = arr.tobytes(); bins += b
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
        if target: v['target'] = target
        views.append(v)
        a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    mats = []; mat_ix = {}; images = []; texs = []
    def tex(b):
        nonlocal bins
        while len(bins) % 4: bins += b'\0'
        views.append({'buffer': 0, 'byteOffset': len(bins), 'byteLength': len(b)}); bins += b
        images.append({'bufferView': len(views) - 1, 'mimeType': 'image/png' if b[:4] == b'\x89PNG' else 'image/jpeg'}); texs.append({'source': len(images) - 1, 'sampler': 0}); return {'index': len(texs) - 1}
    def mat(name):
        if name not in mat_ix:
            c = (materials or {}).get(name, (0.8, 0.8, 0.8))
            mat_ix[name] = len(mats)
            md = {'name': name, 'pbrMetallicRoughness': {'baseColorFactor': [c[0], c[1], c[2], 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.8}, 'doubleSided': name in ('hair', 'lash', 'skirt', 'outfit')}
            t = (textures or {}).get(name)
            if t:
                if t.get('map'): md['pbrMetallicRoughness']['baseColorTexture'] = tex(t['map'])
                if t.get('normal'): md['normalTexture'] = tex(t['normal'])
                if t.get('orm'): md['pbrMetallicRoughness']['metallicRoughnessTexture'] = tex(t['orm']); md['pbrMetallicRoughness']['metallicFactor'] = 1.0; md['pbrMetallicRoughness']['roughnessFactor'] = 1.0; md['occlusionTexture'] = dict(md['pbrMetallicRoughness']['metallicRoughnessTexture'])
            mats.append(md)
        return mat_ix[name]
    nodes = []; skins = []; gmeshes = []
    bone_ix = {}
    if bones:
        for b in bones:
            bone_ix[b['name']] = len(nodes); nodes.append({'name': b['name']})
        for b in bones:
            n = nodes[bone_ix[b['name']]]
            p = np.array(b['pos'], float)
            if b['parent']:
                par = next(x for x in bones if x['name'] == b['parent'])
                n['translation'] = (p - np.array(par['pos'], float)).tolist()
                nodes[bone_ix[b['parent']]].setdefault('children', []).append(bone_ix[b['name']])
            else: n['translation'] = p.tolist()
        ibm = np.zeros((len(bones), 16), np.float32)
        for i, b in enumerate(bones):
            m = np.eye(4, dtype=np.float32); m[:3, 3] = -np.array(b['pos'], np.float32); ibm[i] = m.T.reshape(16)
        ibm_acc = add(ibm, typ='MAT4')
        skins.append({'joints': [bone_ix[b['name']] for b in bones], 'inverseBindMatrices': ibm_acc, 'skeleton': bone_ix[bones[0]['name']]})
    roots = [bone_ix[bones[0]['name']]] if bones else []
    for m in meshes:
        pos = np.ascontiguousarray(m['pos'], np.float32); nrm = np.ascontiguousarray(m['nrm'], np.float32)
        attrs = {'POSITION': add(pos, 34962, minmax=True), 'NORMAL': add(nrm, 34962)}
        if m.get('uv') is not None: attrs['TEXCOORD_0'] = add(np.ascontiguousarray(m['uv'], np.float32), 34962, typ='VEC2')
        for ek, ev in (m.get('extra') or {}).items(): attrs[ek] = add(np.ascontiguousarray(ev, np.float32), 34962, typ='SCALAR')
        if m.get('color') is not None: attrs['COLOR_0'] = add(np.ascontiguousarray(m['color'], np.float32), 34962)
        skinned = m.get('joints') is not None
        if skinned:
            attrs['JOINTS_0'] = add(np.ascontiguousarray(m['joints'], np.uint8), 34962, ctype=5121, typ='VEC4')
            attrs['WEIGHTS_0'] = add(np.ascontiguousarray(m['weights'], np.float32), 34962, typ='VEC4')
        prims = []
        for name, idx in m['prims']:
            idx = np.ascontiguousarray(idx, np.uint32).reshape(-1)
            if not len(idx): continue
            prims.append({'attributes': attrs, 'indices': add(idx, 34963, ctype=5125, typ='SCALAR'), 'material': mat(name)})
        gmeshes.append({'name': m['name'], 'primitives': prims})
        node = {'name': m['name'], 'mesh': len(gmeshes) - 1}
        if skinned: node['skin'] = 0
        nodes.append(node)
        if m.get('parent'): nodes[bone_ix[m['parent']]].setdefault('children', []).append(len(nodes) - 1); node['translation'] = (-np.array(next(x for x in bones if x['name'] == m['parent'])['pos'], float)).tolist() if m.get('worldspace') else [0, 0, 0]
        else: roots.append(len(nodes) - 1)
    g = {'asset': {'version': '2.0', 'generator': 'hearthreach-people'}, 'scene': 0, 'scenes': [{'nodes': roots}], 'nodes': nodes, 'meshes': gmeshes, 'materials': mats,
         'buffers': [{'byteLength': len(bins)}], 'bufferViews': views, 'accessors': accs}
    if skins: g['skins'] = skins
    if images: g['images'] = images; g['textures'] = texs; g['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
    js = json.dumps(g, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    while len(bins) % 4: bins += b'\0'
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bins)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bins), 0x004E4942)); f.write(bins)
