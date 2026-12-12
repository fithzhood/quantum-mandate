"""Builds quantum-mandate-map.js: the world map, cut into the game's 20 regions.
Coasts: Natural Earth 10m land (public domain), simplified. Region cells: map-cells.mjs.
Run: python tools/build-map.py <ne_10m_land.geojson>   (needs node and shapely)"""
import json, math, subprocess, sys, os, tempfile
from shapely.geometry import shape, Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely import affinity, make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
OUT = os.path.join(HERE, '..', 'quantum-mandate-map.js')
W, LON0, TOP, BOT = 1000.0, -169.0, 78.0, -56.0
TOL = 0.12            # simplification, degrees
MIN_AREA = 0.2        # islands smaller than this (square degrees) are dropped

def my(lat):
    return 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))
K = W / (2 * math.pi)
H = (my(TOP) - my(BOT)) * K
def proj(lon, lat):
    return ((lon - LON0) / 360.0 * W, (my(TOP) - my(max(-80, min(85, lat)))) * K)

# ---------------------------------------------------------------- land
gj = json.load(open(SRC, encoding='utf-8'))
polys = []
for f in gj['features']:
    g = shape(f['geometry'])
    for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
        if p.area < MIN_AREA:
            continue
        c = p.representative_point()
        if c.y < -60:
            continue
        holes = [h for h in p.interiors if Polygon(h).area > 0.5]
        p = Polygon(p.exterior, holes)
        if c.x < -169 and c.y > 55:
            p = affinity.translate(p, 360, 0)
        polys.append(p)
land = make_valid(unary_union(polys)).simplify(TOL, preserve_topology=True)
land = land.intersection(box(-171, -60, 193, 86))

# ---------------------------------------------------------------- cells
tmp = os.path.join(tempfile.gettempdir(), 'qm-cells.json')
subprocess.run(['node', os.path.join(HERE, 'cells-json.mjs'), tmp], check=True)
data = json.load(open(tmp, encoding='utf-8'))

def cell_geom(rings):
    g = None
    for r in rings:
        p = make_valid(Polygon(r))
        g = p if g is None else g.symmetric_difference(p)
    return make_valid(g)

regions, cells = {}, {}
for rid, rings in data['cells'].items():
    cells[rid] = cell_geom(rings)
    regions[rid] = make_valid(land.intersection(cells[rid]))

# checks: overlaps on land, and the biggest neutral pieces
ids = list(regions)
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        ov = regions[a].intersection(regions[b]).area
        if ov > 0.05:
            print('OVERLAP', a, b, round(ov, 2))
neutral = land.difference(unary_union(list(regions.values())))
pieces = sorted((neutral.geoms if hasattr(neutral, 'geoms') else [neutral]), key=lambda p: -p.area)
print('neutral pieces:', [(round(p.area, 1), round(p.representative_point().x), round(p.representative_point().y)) for p in pieces[:14] if p.area > 0.3])
for rid in ids:
    print(rid, round(regions[rid].area, 1))

# ---------------------------------------------------------------- output
def polys_of(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    out = []
    for s in getattr(g, 'geoms', []):
        out += polys_of(s)
    return out

def ring_d(coords):
    # relative commands on a 0.1 grid: a third of the absolute size
    pts, last = [], None
    for x, y in coords:
        px, py = proj(x, y)
        q = (int(round(px * 10)), int(round(py * 10)))
        if q != last:
            pts.append(q); last = q
    if len(pts) > 1 and pts[0] == pts[-1]: pts.pop()
    if len(pts) < 3: return ''
    f = lambda v: ('%g' % (v / 10.0))
    out = ['M' + f(pts[0][0]) + ' ' + f(pts[0][1]) + 'l']
    seg = []
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        dx, dy = f(bx - ax), f(by - ay)
        seg.append(dx + ('' if dy.startswith('-') else ' ') + dy)
    body = ''
    for i, t in enumerate(seg):
        body += t if (i == 0 or t.startswith('-')) else ' ' + t
    return out[0] + body + 'z'

def path_d(g, min_area=0):
    d = []
    for p in polys_of(g):
        if p.area < min_area: continue
        d.append(ring_d(p.exterior.coords))
        d += [ring_d(h.coords) for h in p.interiors]
    return ''.join(d)

def cx(g):
    b = g.bounds
    x0, y0 = proj(b[0], b[3]); x1, y1 = proj(b[2], b[1])
    return [round(x0, 1), round(y0, 1), round(x1, 1), round(y1, 1)]

land_buf = land.buffer(2.5).simplify(0.3)
out = {'w': W, 'h': round(H, 1), 'neutral': path_d(neutral, 0.3), 'regions': {}}
for rid in ids:
    hit = make_valid(cells[rid].intersection(land_buf)).simplify(0.25)
    lon, lat = data['labels'][rid]
    out['regions'][rid] = {'d': path_d(regions[rid]), 'hit': path_d(hit, 0.05), 'label': [round(v, 1) for v in proj(lon, lat)], 'box': cx(regions[rid])}
grat = []
for lon in range(-150, 181, 30):
    x, _ = proj(lon, 0); grat.append('M%g 0V%g' % (round(x, 1), round(H, 1)))
for lat in (-30, 0, 30, 60):
    _, y = proj(0, lat); grat.append('M0 %gH%g' % (round(y, 1), W))
out['grat'] = ''.join(grat)
js = ('// World map for Quantum Mandate, generated by tools/build-map.py. Do not edit by hand.\n'
      '// Coasts: Natural Earth 10m land, public domain, simplified; Miller projection.\n'
      'const WORLD_MAP = ' + json.dumps(out, separators=(',', ':')) + ';\n')
open(OUT, 'w', encoding='utf-8').write(js)
print('bytes', len(js), 'h', round(H, 1), 'neutral', len(out['neutral']), 'regions', sum(len(r['d']) for r in out['regions'].values()), 'hit', sum(len(r['hit']) for r in out['regions'].values()))
