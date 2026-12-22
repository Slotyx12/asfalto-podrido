"""Convierte extractos de OpenStreetMap (JSON de Overpass, "out tags geom") en mapas del juego.

Uso: python tools/mapas.py CARPETA_CON_JSON maps/ [ciudad]     (requiere shapely)
Consulta: way/relation[building], way[highway], leisure, landuse, natural=water del recuadro.
Datos © colaboradores de OpenStreetMap, licencia ODbL.
Ejes del juego: +z es el norte y +x el oeste (la cámara mira hacia +z con +x a la izquierda).
"""
import json, math, sys, random, heapq, collections
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely import affinity
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree

SCALE, H = 1.25, 330
BIG = {'basílica de la sagrada': (108, 62, .785), 'seu vella': (92, 66, 1.35)} # largo, ancho y orientación
CITIES = {
    'castellbisbal': dict(c=(41.4767, 1.9817), lv=(2, 3), r=.5),
    'granollers': dict(c=(41.6079, 2.2876), lv=(2, 5), r=.5),
    'lleida': dict(c=(41.6162, 0.6270), lv=(3, 6), r=.72),
    'barcelona': dict(c=(41.4036, 2.1744), lv=(6, 8), r=.55),
}
HALF = dict(motorway=9, trunk=9, primary=9, secondary=8.5, tertiary=8, unclassified=7, residential=6.5, living_street=6, pedestrian=5.8,
            primary_link=6.5, secondary_link=6.5, tertiary_link=6.5)

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']

def flat(ring): return [round(v, 1) for x, y in list(ring.coords)[:-1] for v in (x, y)]

def dijkstra(adj, a, b, used=(), ban=None):
    q, best, prev = [(0, a)], {a: 0}, {}
    while q:
        d, n = heapq.heappop(q)
        if n == b:
            out = [b]
            while out[-1] != a: out.append(prev[out[-1]])
            return out[::-1]
        if d > best[n]: continue
        for m, w in adj[n].items():
            if n == a and m == ban: continue
            nd = d + w * (8 if frozenset((n, m)) in used else 1)
            if nd < best.get(m, 1e18): best[m] = nd; prev[m] = n; heapq.heappush(q, (nd, m))
    return None

def build(name, src):
    cfg = CITIES[name]; la0, lo0 = cfg['c']; rng = random.Random(name)
    kx = 111320 * math.cos(math.radians(la0)) * SCALE; kz = 110950 * SCALE
    xy = lambda p: (-(p['lon'] - lo0) * kx, (p['lat'] - la0) * kz)
    area, inner = box(-H, -H, H, H), H - 10
    els = json.load(open(src, encoding='utf-8'))['elements']
    KEY = {'castellbisbal': ('sant vicen',), 'granollers': ('la porxada', 'sant esteve'), 'lleida': ('seu vella',), 'barcelona': ('basílica de la sagrada',)}[name]
    lines, edges, green, water, blds, marks = [], {}, [], [], [], []
    for e in els:
        t = e.get('tags', {}); nm = t.get('name', '')
        if e['type'] == 'relation':
            if 'building' not in t and not any(k in nm.lower() for k in KEY): continue
            ls = [LineString([xy(p) for p in m['geometry']]) for m in e.get('members', []) if m.get('role') in ('outer', 'outline') and len(m.get('geometry') or []) > 1]
            for q in polygonize(unary_union(ls)) if ls else []: blds.append((q, t))
            k = next((k for k in BIG if k in nm.lower() and 'dip' not in nm.lower()), None)
            if k and not ls: # la consulta no trae los contornos de las relaciones: planta aproximada desde su recuadro
                b = e['bounds']; x, z = xy(dict(lat=(b['minlat'] + b['maxlat']) / 2, lon=(b['minlon'] + b['maxlon']) / 2)); l, w, a = BIG[k]
                q = affinity.translate(affinity.rotate(box(-w / 2, -l / 2, w / 2, l / 2), -math.degrees(a), origin=(0, 0)), x, z)
                blds.append((q, dict(t, name=k)))
            continue
        pts = [xy(p) for p in e.get('geometry', []) if p]
        if len(pts) < 2: continue
        hw = t.get('highway')
        if hw:
            if hw not in HALF or t.get('tunnel') not in (None, 'no') or t.get('area') == 'yes' or t.get('indoor') == 'yes': continue
            if hw == 'pedestrian' and pts[0] == pts[-1]: continue
            lines.append((LineString(pts), HALF[hw]))
            for a, b in zip(pts, pts[1:]):
                if a != b: edges[(tuple(a), tuple(b))] = (HALF[hw], nm)
        elif len(pts) > 3:
            p = Polygon(pts).buffer(0)
            if 'building' in t: blds.append((p, t))
            elif t.get('natural') == 'water': water.append(p)
            else: green.append(p)
    near = [(l, w) for l, w in lines if l.intersects(area)]
    road = unary_union([l.buffer(w, quad_segs=3) for l, w in near]).intersection(area).buffer(2).buffer(-2).simplify(.35)
    corridor = unary_union([l.buffer(w + 1.8, quad_segs=3) for l, w in near])
    # edificios: se recorta lo que invade la calzada
    out = []; land = {}
    for p, t in blds:
        nm = t.get('name', '').lower()
        if name == 'castellbisbal' and t.get('amenity') == 'place_of_worship': nm = 'sant vicenç'
        hit = next((k for k in KEY if k in nm and 'dip' not in nm), None)
        if not p.intersects(area): continue
        if hit:
            land.setdefault(hit, []).append(p)
            continue
        if t.get('building') == 'roof' or t.get('layer', '0').startswith('-'): continue
        try: lv = float(t.get('building:levels', ''))
        except ValueError: lv = rng.randint(*cfg['lv'])
        if p.area < 40 and 'building:levels' not in t: lv = 1
        g = p.difference(corridor).intersection(box(-H + 1, -H + 1, H - 1, H - 1))
        for q in polys(g):
            q = q.buffer(-.8, join_style=2).buffer(.8, join_style=2).simplify(.5)
            for r in polys(q):
                if r.area > 28: out.append((Polygon(r.exterior), max(1, min(lv, 18))))
    for k, ps in land.items():
        p = unary_union(ps); q = p if 'porxada' in k else max(polys(p.difference(corridor)) or [p], key=lambda a: a.area)
        c = q.centroid; r = q.minimum_rotated_rectangle; rc = list(r.exterior.coords)
        a, b = max(zip(rc, rc[1:]), key=lambda s: math.dist(*s)); L = math.dist(a, b); W = r.area / L
        marks.append(dict(k=k, x=round(c.x, 1), z=round(c.y, 1), a=round(math.atan2(b[0] - a[0], b[1] - a[1]), 3), l=round(L, 1), w=round(W, 1), p=[flat(o.exterior) for o in polys(q.simplify(.5))]))
        out = [(o, l) for o, l in out if o.intersection(q).area < .4 * o.area]
    # grafo de calles
    adj = collections.defaultdict(dict); info = {}
    for (a, b), v in edges.items():
        if max(map(abs, a + b)) > inner: continue
        d = math.dist(a, b); adj[a][b] = adj[b][a] = d; info[frozenset((a, b))] = v
    # une calles que se tocan sobre el asfalto aunque en el plano no compartan nodo (dobles calzadas, plazas)
    rb = road.buffer(.5); pts = list(adj); pairs = sorted((math.dist(p, q), p, q) for i, p in enumerate(pts) for q in pts[i + 1:] if abs(p[0] - q[0]) < 55 and abs(p[1] - q[1]) < 55)
    def far(a, b, lim):
        q, best = [(0, a)], {a: 0}
        while q:
            d, n = heapq.heappop(q)
            if n == b: return False
            if d > lim: return True
            for m, w in adj[n].items():
                if d + w < best.get(m, 1e18): best[m] = d + w; heapq.heappush(q, (d + w, m))
        return True
    for d, p, q in pairs:
        if d < 55 and q not in adj[p] and far(p, q, 3 * d + 60) and LineString([p, q]).within(rb):
            adj[p][q] = adj[q][p] = d; info[frozenset((p, q))] = (min(max(info[frozenset((n, m))][0] for m in adj[n] if frozenset((n, m)) in info) for n in (p, q)), '')
    seen, comps = set(), []
    for n in list(adj):
        if n in seen: continue
        st, comp = [n], {n}
        while st:
            for m in adj[st.pop()]:
                if m not in comp: comp.add(m); st.append(m)
        seen |= comp; comps.append(comp)
    comp = max(comps, key=len); adj = {n: dict(adj[n]) for n in comp}
    changed = True
    while changed: # quita nodos intermedios casi rectos o muy juntos
        changed = False
        for n in list(adj):
            if len(adj[n]) != 2: continue
            a, b = adj[n]
            if b in adj[a]: continue
            dev = LineString([a, b]).distance(Point(n)); i1, i2 = info[frozenset((a, n))], info[frozenset((n, b))]
            if dev < 1.2 and i1[0] == i2[0] and math.dist(a, b) < 90:
                adj[a].pop(n); adj[b].pop(n); d = math.dist(a, b); adj[a][b] = adj[b][a] = d; info[frozenset((a, b))] = i1 if i1[1] else i2; del adj[n]; changed = True
    # circuito cerrado sobre calles sin fondo de saco, prefiriendo las anchas
    core = {n: dict(v) for n, v in adj.items()}
    while True:
        dead = [n for n in core if len(core[n]) < 2]
        if not dead: break
        for n in dead:
            for m in core[n]: core[m].pop(n, None)
            del core[n]
    wadj = {n: {m: d * (9 / info[frozenset((n, m))][0]) ** 1.5 for m, d in v.items()} for n, v in core.items()}
    best = None
    for _ in range(700):
        k = rng.choice((3, 4, 4, 5)); off = rng.random() * 360; an = []
        for i in range(k):
            a = math.radians(off + i * 360 / k + rng.uniform(-25, 25)); rad = rng.uniform(.3, .9); t = (math.cos(a) * rad * H, math.sin(a) * rad * H)
            n = min(core, key=lambda q: math.dist(q, t))
            if n not in an: an.append(n)
        if len(an) < 3: continue
        path, used, ok = [an[0]], set(), True
        for i in range(len(an)):
            s = dijkstra(wadj, an[i], an[(i + 1) % len(an)], used, path[-2] if len(path) > 1 else None)
            if not s: ok = False; break
            used |= {frozenset(e) for e in zip(s, s[1:])}; path += s[1:]
        if not ok: continue
        path = path[:-1]; go = True
        while go and len(path) > 4:
            go = False
            for i in range(len(path)):
                if path[i - 1] == path[(i + 1) % len(path)]:
                    for j in sorted({i, (i + 1) % len(path)}, reverse=True): path.pop(j)
                    go = True; break
        if len(path) < 6: continue
        L = sum(math.dist(path[i - 1], path[i]) for i in range(len(path)))
        rep = len(path) - len(set(path)); A = abs(sum(path[i - 1][0] * path[i][1] - path[i][0] * path[i - 1][1] for i in range(len(path)))) / 2
        sharp = 0; narrow = 0
        for i in range(len(path)):
            a, b, c = path[i - 2], path[i - 1], path[i]
            t = abs((math.atan2(c[0] - b[0], c[1] - b[1]) - math.atan2(b[0] - a[0], b[1] - a[1]) + math.pi) % (2 * math.pi) - math.pi)
            sharp += t > 1.9; narrow += math.dist(b, c) * (info[frozenset((b, c))][0] < 6.2)
        score = -abs(L - 1350) / 400 - max(0, 1000 - L) / 60 - rep * .7 + A / 45000 - sharp * .8 - narrow / L
        if best is None or score > best[0]: best = (score, path, L)
    score, path, L = best
    # la salida: el tramo recto más largo y ancho
    n = len(path); si = max(range(n), key=lambda i: math.dist(path[i], path[(i + 1) % n]) * (info[frozenset((path[i], path[(i + 1) % n]))][0] / 8)); path = path[si:] + path[:si]
    ids = {p: i for i, p in enumerate(adj)}
    E = [[ids[a], ids[b], info[frozenset((a, b))][0], info[frozenset((a, b))][1]] for a in adj for b in adj[a] if ids[a] < ids[b]]
    names = sorted({e[3] for e in E}); E = [[a, b, w, names.index(m)] for a, b, w, m in E]
    solid = unary_union([o for o, _ in out])
    gr = unary_union([g for g in green if g.is_valid]).intersection(area).difference(road.union(solid)).simplify(.6) if green else Polygon()
    wa = unary_union(water).intersection(area).difference(road) if water else Polygon()
    ser = lambda g: [[flat(p.exterior)] + [flat(i) for i in p.interiors] for p in polys(g) if p.area > 12]
    data = dict(name=name, H=H, nodes=[round(v, 1) for p in ids for v in p], edges=E, names=names, route=[ids[p] for p in path], length=round(L),
                road=ser(road), walk=ser(area.difference(road)), green=ser(gr), water=ser(wa), b=[[l, flat(o.exterior)] for o, l in out], marks=marks)
    print(f"{name}: {len(out)} edificios, {len(ids)} nodos, circuito {L:.0f} m con {len(path)} vértices ({len(path)-len(set(path))} repetidos), hitos {[m['k'] for m in marks]}")
    return data

if __name__ == '__main__':
    for n in sys.argv[3:] or CITIES:
        d = build(n, f'{sys.argv[1]}/{n}.json')
        json.dump(d, open(f'{sys.argv[2]}/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
