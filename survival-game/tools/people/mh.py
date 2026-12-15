# Loads the CC0 MakeHuman base mesh, applies shape targets and returns the body in metres.
import json, os
import numpy as np
D = '/home/user/makehumancommunity/makehuman/makehuman/data/'

def load_base():
    V = []; F = []; G = []; g = None
    for ln in open(D + '3dobjs/base.obj'):
        if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith('g '): g = ln.split()[1]
        elif ln.startswith('f '):
            F.append([int(t.split('/')[0]) - 1 for t in ln.split()[1:]]); G.append(g)
    return np.array(V), F, G

def target(V, name, w=1.0):
    if not w: return
    p = D + 'targets/' + name + '.target'
    idx = []; d = []
    for ln in open(p):
        if ln.startswith('#') or not ln.strip(): continue
        a = ln.split(); idx.append(int(a[0])); d.append([float(a[1]), float(a[2]), float(a[3])])
    if idx: V[np.array(idx)] += w * np.array(d)

def skeleton(V):
    s = json.load(open(D + 'rigs/default.mhskel'))
    J = {k: V[np.array(v)].mean(0) for k, v in s['joints'].items()}
    return s['bones'], J

def weights():
    return json.load(open(D + 'rigs/default_weights.mhw'))['weights']
