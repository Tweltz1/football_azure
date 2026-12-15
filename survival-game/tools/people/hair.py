# Hair and beards grown from the scalp: the skin under the hairline is lifted into a shell, then shaped per style.
import numpy as np
from people import clip, relax, noise, smoothstep, loft, lerp
from body import normals

def hair_styles(P, tri_all, nrm, headw, J, eye, kind, outl):
    hs = headw > 0.5
    tri = tri_all[hs[tri_all].all(1)]
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    ey = eye[1]; top = P[hs, 1].max(); cz = (P[hs, 2].min() + P[hs, 2].max()) / 2 - 0.015
    phi = np.abs(np.arctan2(x, z - cz))                    # 0 at the front, pi at the back
    # hairline height around the head
    k = np.array([0.0, 0.45, 0.85, 1.08, 1.22, 1.36, 1.5, 1.85, 2.05, 2.6, 3.15])
    hl = np.array([0.073, 0.074, 0.066, 0.03, -0.014, 0.012, 0.021, 0.019, -0.04, -0.078, -0.085]) + ey
    line = np.interp(phi, k, hl)
    ear = (np.abs(x) > 0.066) & (y < ey + 0.026) & (z > -0.045) & (z < 0.045)
    f_scalp = y - line
    N = len(P)
    def shell(field, thick, fold=0.0, smooth=4, seed=1.0, freq=60, taper=0.012, drape=None):
        t, ext, rim = clip(tri, field)
        Pq, nq, fq = ext(P), ext(nrm), ext(field)
        nq = nq / (np.linalg.norm(nq, axis=1, keepdims=True) + 1e-12)
        d = ext(thick) * smoothstep(-0.001, taper, fq) + 0.0015
        d = d * (1 + fold * noise(Pq, freq, seed))
        Q = Pq + nq * d[:, None]
        if smooth: 
            Q = relax(Q, t, smooth, 0.4)
            dd = ((Q - Pq) * nq).sum(1); Q = Q + nq * np.maximum(0.0015 - dd, 0)[:, None]
        n0 = len(Q); a, b = rim[:, 0], rim[:, 1]
        PP = np.concatenate([Q, Pq - nq * 0.002]); tt = np.concatenate([t, np.stack([b, a, a + n0], 1), np.stack([b, a + n0, b + n0], 1)])
        if drape:
            # hair hanging from the back and sides of the hairline
            y_end, minphi, out, wave = drape
            ph = np.abs(np.arctan2(Q[:, 0], Q[:, 2] - cz))
            e = rim[(ph[rim[:, 0]] > minphi) & (ph[rim[:, 1]] > minphi)]
            ids = np.unique(e); re = {v: i for i, v in enumerate(ids)}; n = 7; base = Q[ids]
            dirn = base - np.array([0, 0, cz]); dirn[:, 1] = 0; dirn /= np.linalg.norm(dirn, axis=1, keepdims=True) + 1e-9
            # start a little outside the head so the curtain covers the hairline
            cols = []
            for i in range(n + 1):
                u = i / n; yy = base[:, 1] + (y_end - base[:, 1]) * u
                r = 0.012 + out * np.sin(u * np.pi * 0.5) + wave * np.sin(ph[ids] * 11 + u * 5) * u
                pinch = 1 - 0.1 * np.sin(u * np.pi) * (yy < ey - 0.04)
                cols.append(np.stack([(base[:, 0] + dirn[:, 0] * r) * pinch, yy + 0.004 * (i == 0), base[:, 2] + dirn[:, 2] * r], 1))
            D = np.concatenate(cols); m = len(ids); dt = []
            for (va, vb) in e:
                ia, ib = re[va], re[vb]
                for i in range(n):
                    p0, p1, q0, q1 = i * m + ia, i * m + ib, (i + 1) * m + ia, (i + 1) * m + ib
                    dt += [[p0, q0, q1], [p0, q1, p1]]
            off = len(PP); PP = np.concatenate([PP, D]); tt = np.concatenate([tt, np.array(dt) + off])
        return PP, tt
    def join(*parts):
        Ps, Ts, off = [], [], 0
        for p, t in parts: Ps.append(p); Ts.append(t + off); off += len(p)
        return np.concatenate(Ps), np.concatenate(Ts)
    def tube(path, radii, K=10, squash=1.0):
        path = np.array(path, float); rings = []
        for i, (c, r) in enumerate(zip(path, radii)):
            d = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; d /= np.linalg.norm(d)
            u = np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u)
            a = np.arange(K) / K * 2 * np.pi
            rings.append(c + r * (np.cos(a)[:, None] * v * squash + np.sin(a)[:, None] * u))
        p, t = loft(rings); p = np.concatenate([p, [path[0]], [path[-1]]]); n0 = len(p) - 2; L = len(rings)
        caps = [[n0, (j + 1) % K, j] for j in range(K)] + [[n0 + 1, (L - 1) * K + j, (L - 1) * K + (j + 1) % K] for j in range(K)]
        return p, np.concatenate([t, np.array(caps)])[:, ::-1]
    def blob(c, r, n=10):
        rings = []
        for i in range(1, n):
            th = i / n * np.pi; a = np.arange(12) / 12 * 2 * np.pi
            rings.append(np.array(c) + np.stack([np.sin(th) * np.cos(a) * r[0], np.full(12, np.cos(th)) * r[1], np.sin(th) * np.sin(a) * r[2]], 1))
        p, t = loft(rings); p = np.concatenate([p, [np.array(c) + [0, r[1], 0]], [np.array(c) - [0, r[1], 0]]]); n0 = len(p) - 2; L = len(rings)
        caps = [[n0, j, (j + 1) % 12] for j in range(12)] + [[n0 + 1, (L - 1) * 12 + (j + 1) % 12, (L - 1) * 12 + j] for j in range(12)]
        return p, np.concatenate([t, np.array(caps)])
    up = smoothstep(ey + 0.03, top - 0.01, y)               # 0 at the sides, 1 on the crown
    front = smoothstep(1.3, 0.3, phi)
    back = smoothstep(1.6, 2.6, phi)
    S = {}
    S['buzz'] = shell(f_scalp, np.full(N, 0.004), 0.1, 2, taper=0.006)
    S['short'] = shell(f_scalp, 0.007 + 0.011 * up + 0.006 * front * up, 0.16, 3, 2.0, 45)
    S['swept'] = shell(f_scalp, 0.008 + 0.014 * up + 0.02 * front * up + 0.004 * back, 0.18, 3, 3.0, 40)
    S['curly'] = shell(f_scalp, 0.02 + 0.014 * up, 0.55, 1, 4.0, 95)
    S['messy'] = shell(f_scalp, 0.012 + 0.016 * up + 0.01 * front, 0.6, 1, 6.0, 60)
    # long hair hangs from the hairline to the shoulders; a bob stops at the jaw
    def curtain(y_end, minphi, thick=0.014, wave=0.003):
        K = 48; y0 = ey + 0.032; ys = np.linspace(y0, y_end, 9); rings = []; inner = []
        a, r0 = outl(y0, (0.0, cz), K)
        order = np.argsort(np.mod(a, 2 * np.pi)); order = order[np.abs(a[order]) > minphi]; aa = a[order]
        rprev = r0[order] + 0.003
        for i, yy in enumerate(ys):
            u = i / (len(ys) - 1)
            _, rb = outl(yy, (0.0, cz), K); rb = rb[order]
            r = np.maximum(rb + 0.01, (r0[order] + thick) * (1 - 0.2 * u)) + wave * np.sin(aa * 9 + u * 4) * u
            edge = smoothstep(0.0, 0.3, np.abs(aa) - minphi) if False else smoothstep(minphi, minphi + 0.3, np.abs(aa))
            r = lerp(rb + 0.003, r, edge * smoothstep(-0.05, 0.3, u))
            r = np.minimum(r, rprev + 0.02); rprev = r
            rings.append(np.stack([np.sin(aa) * r, np.full(len(aa), yy), cz + np.cos(aa) * r], 1))
            ri = np.maximum(r - 0.012, rb + 0.002); inner.append(np.stack([np.sin(aa) * ri, np.full(len(aa), yy + 0.002), cz + np.cos(aa) * ri], 1))
        p1, t1 = loft(rings, close_u=False); p2, t2 = loft([rings[-1], inner[-1]], close_u=False)
        return join((p1, t1[:, ::-1]), (p2, t2[:, ::-1]))
    S['long'] = join(shell(f_scalp, 0.011 + 0.011 * up + 0.006 * back, 0.2, 3, 5.0, 50), curtain(J['neck'][1] - 0.075, 1.25))
    S['bob'] = join(shell(f_scalp, 0.012 + 0.012 * up + 0.008 * front, 0.18, 3, 7.0, 50), curtain(J['head'][1] - 0.055, 1.05, 0.016, 0.002))
    hb = [0, top - 0.07, cz - 0.09]
    cap_tied = shell(f_scalp, 0.007 + 0.007 * up + 0.004 * back, 0.2, 3, 8.0, 80)
    S['tied'] = join(cap_tied, tube([[0, hb[1] + 0.01, hb[2] + 0.02], hb, [0, hb[1] - 0.04, hb[2] - 0.028], [0, hb[1] - 0.1, hb[2] - 0.03], [0, hb[1] - 0.16, hb[2] - 0.018]], [0.02, 0.028, 0.03, 0.024, 0.008], squash=1.0))
    S['bun'] = join(cap_tied, blob([0, top - 0.03, cz - 0.095], [0.036, 0.034, 0.034]))
    # ---- beards: the same idea on the jaw
    my = eye[1] - 0.069                                    # mouth line
    jawline = np.interp(phi, [0, 0.5, 0.9, 1.3, 1.6], [my + 0.022, my + 0.02, my + 0.012, my + 0.03, my + 0.06])
    lips = ((x / 0.03) ** 2 + ((y - my) / 0.0105) ** 2) < 1
    under = 0.03 + (z - (J['head'][2] + 0.0)) * 0.0                 # keep off the neck
    f_beard = np.minimum.reduce([jawline - y, 1.5 - phi, (y - (my - 0.062)) + 0.5 * np.clip(z - 0.08, -0.1, 0.1), np.where(lips & (z > 0.1), -0.01, 0.05), np.where(ear, -0.02, 0.05)])
    f_beard = np.where(z < 0.02, -0.02, f_beard)
    S['beard'] = shell(f_beard, np.full(N, 0.011), 0.35, 2, 9.0, 90, taper=0.008)
    S['stubble'] = shell(f_beard, np.full(N, 0.0025), 0.2, 0, 9.0, 90, taper=0.006)
    f_goat = np.minimum(f_beard, 0.027 - np.abs(x))
    S['goatee'] = shell(f_goat, np.full(N, 0.009), 0.3, 2, 9.5, 90, taper=0.006)
    f_mo = np.minimum.reduce([f_beard, 0.036 - np.abs(x), y - (my + 0.002)])
    S['moustache'] = shell(f_mo, np.full(N, 0.007), 0.3, 1, 9.7, 90, taper=0.004)
    return S
