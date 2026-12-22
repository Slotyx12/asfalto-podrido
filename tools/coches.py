"""Reduce el modelo «Car Concept» (Khronos, CC BY 4.0) a una malla ligera para el juego.
Uso: python tools/coches.py CarConcept.glb models/deportivo.bin
Necesita numpy. Descarta interior y texturas, agrupa por material y simplifica con métricas de error cuadrático."""
import sys, json, struct, heapq
from multiprocessing import Pool
import numpy as np

TARGET = {'pintura': 6800, 'adorno': 3600, 'cristal': 1000, 'oscuro': 1700, 'faro': 260, 'piloto': 260, 'llanta': 900, 'freno': 260}

def grupo(n, m):
    if n.startswith('WheelFrontL'): return 'llanta' if 'Rim' in n else 'freno' if 'Brake' in n else None
    if n.startswith(('Interior', 'Wheel', 'Engine', 'Axles', 'License')) or 'Hinge' in n: return None
    if n in ('BodyWindshieldWipers', 'BodyHoodInterior01', 'BodyHoodInterior02', 'BodyWindshieldWipersBase'): return None
    if 'Glass' in m: return 'cristal'
    if 'Paint 1' in m: return 'pintura'
    if 'Paint 2' in m: return 'adorno'
    if 'Headlight' in m: return 'faro'
    if 'Brakelight' in m or 'Signallight' in m: return 'piloto'
    return 'oscuro'

def leer(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; d = json.loads(b[20:20 + n]); o = 28 + n
    def acc(i):
        a = d['accessors'][i]; v = d['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4', 5122: '<i2', 5120: 'i1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        s = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); w = np.dtype(t).itemsize * k; st = v.get('byteStride', w); r = np.ndarray((a['count'], k), t, b, s, (st, np.dtype(t).itemsize)).copy()
        if a.get('normalized'): r = r / np.iinfo(np.dtype(t)).max
        return r
    G = {}
    def mat(q):
        x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    def go(i, R, T):
        N = d['nodes'][i]
        if 'matrix' in N: M = np.array(N['matrix']).reshape(4, 4).T; r, t = M[:3, :3], M[:3, 3]
        else: r = mat(N.get('rotation', [0, 0, 0, 1])) * np.array(N.get('scale', [1, 1, 1])); t = np.array(N.get('translation', [0, 0, 0]))
        rueda = N.get('name', '') in ('WheelFrontL',)
        if rueda: print('eje', T + R @ t); R2, T2 = np.eye(3), np.zeros(3)
        else: R2, T2 = R @ r, T + R @ t
        if 'mesh' in N:
            for p in d['meshes'][N['mesh']]['primitives']:
                m = d['materials'][p['material']].get('name', '?') if 'material' in p else '-'; g = grupo(N.get('name', ''), m)
                if g: P = acc(p['attributes']['POSITION']) @ R2.T + T2; I = acc(p['indices']).reshape(-1, 3).astype(int); G.setdefault(g, []).append((P, I))
        for c in N.get('children', []): go(c, R2, T2)
    for r in d['scenes'][0]['nodes']: go(r, np.eye(3), np.zeros(3))
    return G

def simplificar(a):
    g, P, F, target = a; K = np.round(P * 5000).astype(int); _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P = P[first].astype(float); F = inv[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; F = np.unique(np.sort(F, 1), axis=0, return_index=True)[1] if False else F
    n0 = len(F); Q = np.zeros((len(P), 4, 4)); N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); A = np.linalg.norm(N, axis=1); ok = A > 1e-12; F, N, A = F[ok], N[ok], A[ok]; N /= A[:, None]
    pl = np.c_[N, -(N * P[F[:, 0]]).sum(1)]; q = pl[:, :, None] * pl[:, None, :] * A[:, None, None]
    for k in range(3): np.add.at(Q, F[:, k], q)
    E = {}
    for i, f in enumerate(F.tolist()):
        for x, y in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(f[x], f[y]), max(f[x], f[y])), []).append(i)
    for (x, y), l in E.items():
        if len(l) == 1: e = P[y] - P[x]; m = np.cross(e, N[l[0]]); L = np.linalg.norm(m); 
        else: continue
        if L > 1e-12: m /= L; v = np.r_[m, -m @ P[x]]; b = np.outer(v, v) * (e @ e) * 3; Q[x] += b; Q[y] += b
    faces = [tuple(f) for f in F.tolist()]; vf = [set() for _ in P]
    for i, f in enumerate(faces):
        for v in f: vf[v].add(i)
    P = [p for p in P]; ver = [0] * len(P); alive = [True] * len(faces); cnt = len(faces); H = []
    def cost(a, b):
        M = Q[a] + Q[b]; best = None
        c = [P[a], P[b], (P[a] + P[b]) / 2]
        try:
            if abs(np.linalg.det(M[:3, :3])) > 1e-14:
                s = np.linalg.solve(M[:3, :3], -M[:3, 3])
                if np.linalg.norm(s - c[2]) < np.linalg.norm(P[a] - P[b]) * 1.5: c.append(s)
        except np.linalg.LinAlgError: pass
        for p in c:
            v = np.r_[p, 1]; e = v @ M @ v
            if best is None or e < best[0]: best = (e, p)
        return best[0] + 1e-9 * np.linalg.norm(P[a] - P[b]), best[1]
    for (x, y) in E: e, p = cost(x, y); H.append((e, x, y, 0, 0, tuple(p)))
    heapq.heapify(H)
    while cnt > target and H:
        e, x, y, vx, vy, p = heapq.heappop(H)
        if ver[x] != vx or ver[y] != vy: continue
        p = np.array(p); bad = False
        for v, o in ((x, y), (y, x)):
            for i in vf[v]:
                f = faces[i]
                if o in f: continue
                a, b, c = (P[k] for k in f); n1 = np.cross(b - a, c - a); a, b, c = (p if k == v else P[k] for k in f); n2 = np.cross(b - a, c - a)
                if n1 @ n2 < .25 * np.sqrt((n1 @ n1) * (n2 @ n2)): bad = True; break
            if bad: break
        if bad: continue
        P[x] = p; Q[x] = Q[x] + Q[y]; ver[x] += 1; ver[y] = -1
        for i in list(vf[y]):
            f = faces[i]
            if x in f:
                alive[i] = False; cnt -= 1
                for v in f: vf[v].discard(i)
            else: faces[i] = tuple(x if v == y else v for v in f); vf[x].add(i)
        vf[y] = set(); nb = {v for i in vf[x] for v in faces[i]} - {x}
        for v in nb: e, q2 = cost(x, v); heapq.heappush(H, (e, x, v, ver[x], ver[v], tuple(q2)))
    F = np.array([f for f, k in zip(faces, alive) if k]); P = np.array(P)
    # normales suaves con corte por ángulo
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); u = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; inc = [[] for _ in P]
    for i, f in enumerate(F):
        for v in f: inc[v].append(i)
    out, idx, seen = [], [], {}
    for i, f in enumerate(F):
        for v in f:
            l = [j for j in inc[v] if u[j] @ u[i] > .8]; m = n[l].sum(0); m /= np.linalg.norm(m) or 1; k = (int(v), *np.round(m * 50).astype(int).tolist())
            if k not in seen: seen[k] = len(out); out.append((*P[v], *m))
            idx.append(seen[k])
    return g, n0, np.array(out), np.array(idx)

if __name__ == '__main__':
    G = leer(sys.argv[1]); T = []
    for g, L in G.items():
        o = 0; Ps, Fs = [], []
        for P, I in L: Ps.append(P); Fs.append(I + o); o += len(P)
        T.append((g, np.vstack(Ps), np.vstack(Fs), TARGET[g]))
    with Pool(8) as pool: R = pool.map(simplificar, T, 1)
    head, data = {}, b''
    for g, n0, V, I in R:
        lo, hi = V[:, :3].min(0), V[:, :3].max(0); s = np.maximum(hi - lo, 1e-6); print(g, n0, '->', len(I) // 3, 'vert', len(V), lo.round(2), hi.round(2))
        p = np.round((V[:, :3] - lo) / s * 65535).astype('<u2').tobytes(); p += b'\0' * (-len(p) % 4); q = np.round(V[:, 3:] * 127).astype('i1').tobytes(); q += b'\0' * (-len(q) % 4); r = I.astype('<u2').tobytes(); r += b'\0' * (-len(r) % 4)
        head[g] = dict(v=len(V), i=len(I), lo=lo.round(5).tolist(), s=s.round(5).tolist(), o=len(data)); data += p + q + r
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(sys.argv[2], 'wb').write(struct.pack('<I', len(h)) + h + data); print(len(data) + len(h) + 4, 'bytes')
