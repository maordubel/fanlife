#!/usr/bin/env python3
"""LIFE · the city — the whole of Athens and Piraeus on one map, from the sea to Nea Filadelfeia: main roads, great parks,
water, the metro lines and their stations, in the quarters' shared metres (Omonia at the origin, x east, z south).
Writes public/life/city/athens/map.json. Sources: Overture Maps (roads, land use, water; ODbL) from the public bucket and
the metro route relations of the OpenStreetMap extract (athens-fetch.mjs RAW_DIR/rels.raw.json; ODbL).
Run: python3 scripts/life/city/athens-map.py RAW_DIR     (duckdb with spatial)"""
import json, math, os, sys, duckdb
RAW = sys.argv[1]; RELEASE = '2026-12-16.0'
S, W, N, E = 37.9250, 23.6150, 38.0560, 23.8000
LAT0, LON0 = 37.9841, 23.7281; KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110540
P = lambda lo, la: ((lo - LON0) * KX, (LAT0 - la) * KZ)
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def venc(v):  # wide.py's own letters: zigzag, five bits a letter
  o = ''
  for n in v:
    u = n * 2 if n >= 0 else -n * 2 - 1
    while u > 31: o += ALPHA[(u & 31) | 32]; u >>= 5
    o += ALPHA[u]
  return o
def dp(p, eps):
  if len(p) < 3: return p
  keep = {0, len(p) - 1}; st = [(0, len(p) - 1)]
  while st:
    i, j = st.pop(); (ax, az), (bx, bz) = p[i], p[j]; vx, vz = bx - ax, bz - az; L2 = vx * vx + vz * vz; md, mi = 0, -1
    for k in range(i + 1, j):
      px, pz = p[k]; t = 0 if not L2 else max(0, min(1, ((px - ax) * vx + (pz - az) * vz) / L2)); d = math.hypot(px - ax - t * vx, pz - az - t * vz)
      if d > md: md, mi = d, k
    if md > eps: keep.add(mi); st += [(i, mi), (mi, j)]
  return [p[k] for k in sorted(keep)]
def line(p, eps):
  q = [(round(x), round(z)) for x, z in dp(p, eps)]; v = [q[0][0], q[0][1]]
  for a, b in zip(q, q[1:]):
    if a != b: v += [b[0] - a[0], b[1] - a[1]]
  return venc(v) if len(v) > 2 else None
con = duckdb.connect(); con.execute("install httpfs; load httpfs; install spatial; load spatial; set s3_region='us-west-2'")
src = f's3://overturemaps-us-west-2/release/{RELEASE}'
BOX = f'bbox.xmin < {E} and bbox.xmax > {W} and bbox.ymin < {N} and bbox.ymax > {S}'; CLIP = f'st_makeenvelope({W},{S},{E},{N})'
def parts(g):
  g = json.loads(g); t = g['type']; c = g['coordinates'] if 'coordinates' in g else []
  if t == 'LineString': yield c
  elif t == 'MultiLineString': yield from c
  elif t == 'Polygon': yield c[0]
  elif t == 'MultiPolygon': yield from (q[0] for q in c)
  elif t == 'GeometryCollection':
    for k in g['geometries']: yield from parts(json.dumps(k))
area = lambda p: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2
CLASSES = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
roads = {c: [] for c in CLASSES}
for g, c in con.execute(f"select st_asgeojson(st_intersection(geometry,{CLIP})), class from read_parquet('{src}/theme=transportation/type=segment/*') where {BOX} and subtype='road' and class in ('motorway','trunk','primary','secondary','tertiary')").fetchall():
  for l in parts(g):
    p = [P(*q[:2]) for q in l]; e = line(p, 6)
    if e: roads[c].append(e)
water, green = [], []
for g, k in con.execute(f"select st_asgeojson(st_intersection(geometry,{CLIP})), class from read_parquet('{src}/theme=base/type=water/*') where {BOX} and class not in ('swimming_pool','fountain','drain','ditch','stream')").fetchall():
  for l in parts(g):
    p = [P(*q[:2]) for q in l]
    if json.loads(g)['type'].endswith('Polygon') and area(p) > 4000: water.append(line(p, 5))
for g in con.execute(f"select st_asgeojson(st_intersection(geometry,{CLIP})) from read_parquet('{src}/theme=base/type=land_use/*') where {BOX} and class in ('park','cemetery','garden','archaeological_site','recreation_ground') union all select st_asgeojson(st_intersection(geometry,{CLIP})) from read_parquet('{src}/theme=base/type=land/*') where {BOX} and class in ('wood','forest','scrub')").fetchall():
  for l in parts(g[0]):
    p = [P(*q[:2]) for q in l]
    if area(p) > 8000: green.append(line(p, 7))
rels = json.load(open(os.path.join(RAW, 'rels.raw.json')))['elements']; raw = {}
for f in os.listdir(RAW):
  if f.endswith('.raw.json') and f != 'rels.raw.json':
    for e in json.load(open(os.path.join(RAW, f)))['elements']:
      if e['type'] == 'node' and e.get('tags', {}).get('railway') == 'station': raw[e['id']] = e
metro = []
# stations by the year they opened, along the line (Line 1 from Piraeus; Line 2 from Anthoupoli; Line 3 from the Municipal
# Theatre): the operator's own dates of each extension
OPENED = {
  1: [(24, 1957)],
  2: [(2, 2013), (1, 2004), (6, 2000), (6, 2000), (1, 2004), (4, 2013)],
  3: [(3, 2022), (3, 2020), (1, 2013), (3, 2007), (1, 2003), (7, 2000), (9, 2004)],
}
# stations added later on track already running: the train passed, it did not stop
ADDED = {1: {4: 1989, 19: 1982, 20: 2004, 22: 1989}, 2: {}, 3: {18: 2010, 19: 2009, 20: 2010}}
for ref in (1, 2, 3):
  best = max((r for r in rels if r['tags'].get('route') == 'subway' and r['tags'].get('ref', '')[-1] == str(ref)), key=lambda r: len([m for m in r['members'] if m['type'] == 'node']))
  segs = [[P(q['lon'], q['lat']) for q in m['geometry'] if q] for m in best['members'] if m['type'] == 'way' and m.get('geometry') and 'platform' not in m.get('role', '')]
  stops = [P(m['lon'], m['lat']) for m in best['members'] if m['type'] == 'node' and 'stop' in m.get('role', 'stop')]
  if ref != 1 and stops[0][1 if ref == 2 else 0] > stops[-1][1 if ref == 2 else 0]: stops.reverse()  # Line 2 from the north, Line 3 from the west
  assert len(stops) == sum(n for n, _ in OPENED[ref]), (ref, len(stops))
  years = [y for n, y in OPENED[ref] for _ in range(n)]
  # each piece of track carried passengers from the year both stations it joins were open
  def year(p):
    best_d, best_y = 1e18, None
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
      vx, vz = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz or 1))); d = math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vz)
      if d < best_d: best_d, best_y = d, max(years[i], years[i + 1])
    return best_y
  track = {}
  for sg in segs:
    run, y = [sg[0]], None
    for a, b in zip(sg, sg[1:]):
      n = year(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
      if y is not None and n != y: track.setdefault(y, []).append(line(run, 5)); run = [a]
      y = n; run.append(b)
    if y is not None: track.setdefault(y, []).append(line(run, 5))
  metro.append({'line': ref, 'track': [[y, [t for t in ts if t]] for y, ts in sorted(track.items())], 'stops': [[round(x), round(z), ADDED[ref].get(i, y)] for i, ((x, z), y) in enumerate(zip(stops, years))]})
  print('line', ref, 'track', len(metro[-1]['track']), 'stops', len(metro[-1]['stops']))
x0, z1 = P(W, S); x1, z0 = P(E, N)
out = {'origin': [LAT0, LON0], 'bounds': {'x0': round(x0), 'x1': round(x1), 'z0': round(z0), 'z1': round(z1)}, 'source': f'Overture Maps Foundation, release {RELEASE}; OpenStreetMap', 'licence': 'ODbL 1.0, © OpenStreetMap contributors, © Overture Maps Foundation', 'classes': CLASSES, 'roads': [roads[c] for c in CLASSES], 'water': [w for w in water if w], 'green': [g for g in green if g], 'metro': metro}
js = json.dumps(out, separators=(',', ':')); open('public/life/city/athens/map.json', 'w').write(js)
print(len(js) // 1024, 'KB', {c: (len(r), sum(map(len, r)) // 1024) for c, r in roads.items()}, 'water', len(out['water']), 'green', len(out['green']))
