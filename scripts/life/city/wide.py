#!/usr/bin/env python3
"""
LIFE · the full city — the whole real city round each pilot club's playable district (owner, 19.12.2026: "fill the
overhead map and make a FULL city on it, even where it can't be played, so it never looks like a broken, missing
city"). Writes public/life/city/<club>.wide.json in the district's own frame (lib/life/hood/district/build.ts
`buildDistrict`: home at the origin, the walk to the ground up −z, Tel Aviv squeezed), without what the district
already draws. Decoded by lib/life/hood/district/wide.ts; drawn by the map (MapScreen) and the 3D street
(rush-render/look/wideCity.ts).

Source: Overture Maps Foundation, release 2026-12-16.0 (buildings, transportation segments, base water / land_use /
land), fetched as GeoParquet by bbox from the public S3 bucket. Licence: ODbL 1.0 (OpenStreetMap-derived layers) and
CDLA-Permissive-2.0 (Microsoft / Google footprints). The parquet files are not committed.

Run (python 3, duckdb with the spatial extension):
  python3 scripts/life/city/wide.py [SRC_DIR]
SRC_DIR (default content/life/city/wide-src/) holds <town>-{buildings,roads,water,land_use,land}.parquet for
town tlv (lat 32.025–32.150, lon 34.735–34.860) and ath (lat 37.940–38.030, lon 23.690–23.810).

Format: every feature is one string of integers (`venc`: zigzag, 5-bit groups, base64url letters). Coordinates are in
units of `q` metres; a ring or line is its first point absolute, then deltas; rings are not closed.
  b: "h x z dx dz ..."        buildings, h in whole metres, nearest and biggest first
  r: [[ "x z dx dz ..." ], ...] roads, one list per class in `roadClass` (width in `roadWidth`)
  w / g / s: "x z dx dz ..."  water, green (parks, grass, pitches, cemeteries, woods), sand (beaches)
"""
import json, math, subprocess, sys, os, zlib
import duckdb

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'content/life/city/wide-src')
RELEASE = '2026-12-16.0'
FETCHED = '2026-12-19'
CLUBS = {
  'hapoel-tel-aviv': {'town': 'tlv', 'bbox': (32.025, 34.735, 32.150, 34.860), 'h0': 12, 'minArea': 30},
  'panathinaikos': {'town': 'ath', 'bbox': (37.940, 23.690, 38.030, 23.810), 'h0': 18, 'minArea': 45},
}
Q = 0.5            # metres per unit
EPS = 1.5          # Douglas–Peucker, real metres, in the near ring
NEAR = 1000        # metres (game frame) past the district's bounds: the near ring, drawn in full
FAR_EPS = 3        # Douglas–Peucker past it
FAR_AREA = 2       # past it, a building smaller than this many times minArea is left out
CELL = 10          # the district's street-line grid (for roads), metres
BCELL = 5          # the district's building grid, metres
SCELL = 4          # the district's carriageway-and-pavement grid, metres
BUDGET = int(os.environ.get("WIDE_BUDGET", 1_500_000)) # bytes per club
ROAD_W = {'motorway': 14, 'trunk': 14, 'primary': 12, 'secondary': 10, 'tertiary': 8, 'residential': 6, 'unclassified': 6, 'service': 4, 'living_street': 4, 'pedestrian': 4}
ROAD_CLASSES = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street', 'pedestrian', 'other']
# footways, paths, steps, tracks and cycleways are left out: at map scale they are noise, and the district draws its own
SKIP_ROADS = {'footway', 'path', 'steps', 'cycleway', 'track', 'bridleway', 'unknown'}
GREEN_USE = {'park', 'grass', 'garden', 'cemetery', 'recreation_ground', 'pitch', 'village_green', 'dog_park', 'playground', 'meadow', 'golf_course', 'zoo', 'flowerbed', 'orchard', 'stadium', 'track'}
GREEN_LAND = {'forest', 'wood', 'scrub', 'grassland', 'grass', 'heath', 'shrubbery'}
SAND_LAND = {'beach', 'sand'}
WATER_SKIP = {'swimming_pool', 'waterfall', 'spring', 'drain', 'ditch'}


def frames():
  out = subprocess.run(['node', '--import', 'tsx', 'scripts/life/city/wide-frame.ts'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
  return json.loads(out.strip().splitlines()[-1])


def transformer(f):
  lat0, lon0 = f['origin']; kx = 111320 * math.cos(lat0 * math.pi / 180); kz = 110540
  hx, hz = f['home']['x'], f['home']['z']; c, s = math.cos(f['ang']), math.sin(f['ang']); sq = f['squeeze']
  def T(lon, lat):
    dx = ((lon - lon0) * kx - hx) * sq; dz = ((lat0 - lat) * kz - hz) * sq
    return (dx * c + dz * s, -dx * s + dz * c)
  return T


def dp(p, eps):
  if len(p) < 3: return p
  keep = [False] * len(p); keep[0] = keep[-1] = True; st = [(0, len(p) - 1)]
  while st:
    i, j = st.pop(); ax, az = p[i]; bx, bz = p[j]; vx, vz = bx - ax, bz - az; L2 = vx * vx + vz * vz; md, mi = 0, -1
    for k in range(i + 1, j):
      px, pz = p[k]
      if L2 == 0: d = math.hypot(px - ax, pz - az)
      else:
        t = max(0, min(1, ((px - ax) * vx + (pz - az) * vz) / L2)); d = math.hypot(px - ax - t * vx, pz - az - t * vz)
      if d > md: md, mi = d, k
    if md > eps and mi > 0: keep[mi] = True; st += [(i, mi), (mi, j)]
  return [q for q, k in zip(p, keep) if k]


def area(p):
  return abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2


def centroid(p):
  return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))


ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def venc(vals):
  """integers as one string: zigzag, then 5-bit groups (low first), 0x20 marks a group that continues; base64url letters"""
  out = []
  for v in vals:
    u = (v << 1) ^ (v >> 63) if v < 0 else v << 1
    while u >= 0x20: out.append(ALPHA[(u & 0x1f) | 0x20]); u >>= 5
    out.append(ALPHA[u])
  return ''.join(out)


def enc(p, closed):
  """quantised, first point absolute then deltas; a closed ring drops its repeated last point and its collapsed steps"""
  pts = [(round(x / Q), round(z / Q)) for x, z in p]
  if closed and len(pts) > 1 and pts[0] == pts[-1]: pts = pts[:-1]
  out = []; px = pz = None
  for x, z in pts:
    if px is None: out += [x, z]
    elif (x, z) != (px, pz): out += [x - px, z - pz]
    else: continue
    px, pz = x, z
  return out if len(out) >= (6 if closed else 4) else None


def chain(lines):
  """join road pieces that meet end to end where no third piece joins (Overture splits a street at every crossing)"""
  key = lambda q: (round(q[0] / Q), round(q[1] / Q))
  ends = {}
  for i, l in enumerate(lines):
    for q in (l[0], l[-1]): ends.setdefault(key(q), []).append(i)
  used = [False] * len(lines); out = []
  def nxt(q, me):
    c = [j for j in ends.get(key(q), []) if j != me]
    return c[0] if len(c) == 1 and len(ends[key(q)]) == 2 and not used[c[0]] else None
  for i, l in enumerate(lines):
    if used[i]: continue
    used[i] = True; cur = list(l); me = i
    for direction in (0, 1):
      me = i
      while True:
        j = nxt(cur[-1], me)
        if j is None: break
        used[j] = True; m = lines[j]
        cur += (m[1:] if key(m[0]) == key(cur[-1]) else m[::-1][1:]); me = j
      cur.reverse()
    out.append(cur)
  return out


def rings(gj, polygons=False):
  """the outer rings of a (multi)polygon, or the lines of a (multi)linestring, as lists of [lon, lat]"""
  t, c = gj['type'], gj.get('coordinates')
  if t == 'GeometryCollection': return [r for g in gj['geometries'] for r in rings(g, polygons)]
  if polygons and t not in ('Polygon', 'MultiPolygon'): return []
  if t == 'Polygon': return [c[0]] if c else []
  if t == 'MultiPolygon': return [poly[0] for poly in c if poly]
  if t == 'LineString': return [c]
  if t == 'MultiLineString': return list(c)
  return []


def main():
  F = frames(); con = duckdb.connect()
  for x in ['spatial']: con.execute(f'INSTALL {x}; LOAD {x};')
  for club, cfg in CLUBS.items():
    town = cfg['town']; s, w, n, e = cfg['bbox']; T = transformer(F[club])
    d = json.load(open(os.path.join(ROOT, f'public/life/city/{club}.json')))
    door = next(r for r in d['rooms'] if r['id'] == 'ground')['door']
    # what the district already draws, as three grids: its buildings (5 m cells their outline touches, grown one cell),
    # its carriageways and pavements (4 m cells within each street's half-width), and its streets' lines (10 m cells,
    # grown one cell) for the roads. A full-city building goes where it would stand on a district building or street;
    # a full-city road where it runs along a district street. Everything else the district left empty is filled.
    def grow(cells):
      return {(i + di, j + dj) for (i, j) in cells for di in (-1, 0, 1) for dj in (-1, 0, 1)}
    bm, sm, rm = set(), set(), set()
    for b in d['buildings']:
      xs = [q['x'] for q in b['p']]; zs = [q['z'] for q in b['p']]
      for i in range(math.floor(min(xs) / BCELL), math.floor(max(xs) / BCELL) + 1):
        for j in range(math.floor(min(zs) / BCELL), math.floor(max(zs) / BCELL) + 1): bm.add((i, j))
    for st in d['streets']:
      p = st['p']; half = st.get('road', 0) / 2 + st.get('walk', 0) + 1
      for a, b in zip(p, p[1:]):
        L = math.hypot(b['x'] - a['x'], b['z'] - a['z'])
        if L < 0.01: continue
        ux, uz = (b['x'] - a['x']) / L, (b['z'] - a['z']) / L; k = max(1, int(L / 2))
        for t in range(k + 1):
          x, z = a['x'] + (b['x'] - a['x']) * t / k, a['z'] + (b['z'] - a['z']) * t / k
          rm.add((math.floor(x / CELL), math.floor(z / CELL)))
          o = -half
          while o <= half: sm.add((math.floor((x - uz * o) / SCELL), math.floor((z + ux * o) / SCELL))); o += SCELL / 2
    bm, rm = grow(bm), grow(rm)
    onDistrict = lambda x, z: (math.floor(x / BCELL), math.floor(z / BCELL)) in bm or (math.floor(x / SCELL), math.floor(z / SCELL)) in sm
    inMask = lambda x, z: (math.floor(x / CELL), math.floor(z / CELL)) in rm

    env = f'ST_MakeEnvelope({w}, {s}, {e}, {n})'
    def layer(name, cols, where='TRUE', tol=0.00001):
      q = f"""SELECT {cols}, ST_AsGeoJSON(ST_SimplifyPreserveTopology(ST_Intersection(ST_GeomFromText(wkt), {env}), {tol})) AS g
              FROM '{SRC}/{town}-{name}.parquet' WHERE {where}"""
      return con.execute(q).fetchall()

    sq = F[club]['squeeze']; k = min(1, math.sqrt(sq) * 1.12) if sq < 1 else 1  # as buildDistrict: footprints keep more than the distances
    B = d['bounds']
    near = lambda x, z: max(B['x0'] - x, x - B['x1'], B['z0'] - z, z - B['z1'], 0) < NEAR
    out = {'b': [], 'r': [[] for _ in ROAD_CLASSES], 'w': [], 'g': [], 's': []}
    stats = {'dropMask': 0, 'dropSmall': 0}
    blds = []
    for bid, height, floors, cls, g in layer('buildings', 'id, height, num_floors, class', tol=0.000005):
      if not g: continue
      for ring in rings(json.loads(g), True):
        p = [T(lo, la) for lo, la in ring]
        if len(p) < 4: continue
        a = area(p) / (sq * sq)  # real square metres
        cx, cz = centroid(p[:-1]); nr = near(cx, cz)
        # past the near ring the city is seen from afar: fewer corners, and the sheds and kiosks left out
        if a < cfg['minArea'] * (1 if nr else FAR_AREA): stats['dropSmall'] += 1; continue
        if onDistrict(cx, cz): stats['dropMask'] += 1; continue
        if k < 1: p = [(cx + (x - cx) * k, cz + (z - cz) * k) for x, z in p]
        p = dp(p, (EPS if nr else FAR_EPS) * min(1, sq))
        h = height if height and 2 < height < 400 else floors * 3.2 if floors and 0 < floors < 120 else \
          3.5 if cls in ('roof', 'garage', 'garages', 'shed', 'carport', 'hut') else 7 if cls in ('house', 'detached', 'semidetached_house', 'bungalow') else cfg['h0']
        e2 = enc(p, True)
        if e2: blds.append((math.hypot(max(B['x0'] - cx, cx - B['x1'], 0), max(B['z0'] - cz, cz - B['z1'], 0)) / math.sqrt(a), venc([round(h)] + e2)))
    # nearest the district and biggest first (distance over the footprint's side): a budget trim takes from the end, so
    # far out the small buildings go before the big ones and the city thins gradually, never at a hard edge
    blds.sort(key=lambda t: t[0])
    out['b'] = [t[1] for t in blds]

    pieces = [[] for _ in ROAD_CLASSES]
    for cls, sub, nm, g in layer('roads', 'class, subtype, nm'):
      if not g or cls in SKIP_ROADS: continue
      ci = ROAD_CLASSES.index(cls) if cls in ROAD_CLASSES else len(ROAD_CLASSES) - 1
      for line in rings(json.loads(g)):
        p = [T(lo, la) for lo, la in line]
        if len(p) < 2: continue
        m = p[len(p) // 2] if len(p) > 2 else ((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2)
        if inMask(*m): stats['dropMask'] += 1; continue
        pieces[ci].append(p)
    for ci, ls in enumerate(pieces):
      for p in chain(ls):
        e2 = enc(dp(p, EPS), False)
        if e2: out['r'][ci].append(venc(e2))

    def polys(rows, key, keepIf, minA):
      for row in rows:
        if not row[-1] or not keepIf(row): continue
        for ring in rings(json.loads(row[-1]), True):
          p = dp([T(lo, la) for lo, la in ring], EPS)
          if len(p) < 4 or area(p) < minA: continue
          e2 = enc(p, True)
          if e2: out[key].append(venc(e2))
    polys(layer('water', 'class, subtype', tol=0.00002), 'w', lambda r: r[0] not in WATER_SKIP, 40)
    polys(layer('land_use', 'class, subtype', tol=0.00001), 'g', lambda r: r[0] in GREEN_USE, 60)
    land = layer('land', 'class, subtype', tol=0.00001)
    polys(land, 'g', lambda r: r[0] in GREEN_LAND, 60)
    polys(land, 's', lambda r: r[0] in SAND_LAND, 60)

    # what every coordinate spans (the map's zoom-out reaches it): metres, the district's frame
    cs = [T(w, n), T(e, n), T(w, s), T(e, s)]
    bounds = {'x0': round(min(c[0] for c in cs)), 'x1': round(max(c[0] for c in cs)), 'z0': round(min(c[1] for c in cs)), 'z1': round(max(c[1] for c in cs))}
    doc = {
      'club': club, 'name': d.get('name'),
      'source': f'Overture Maps Foundation, release {RELEASE} (buildings, transportation, base): OpenStreetMap contributors, Microsoft and Google building footprints',
      'licence': 'ODbL 1.0 (OpenStreetMap-derived layers), CDLA-Permissive-2.0 (ML footprints)', 'fetched': FETCHED,
      'bbox': [s, w, n, e], 'q': Q, 'door': {'x': door['x'], 'z': door['z']}, 'bounds': bounds, 'cell': CELL, 'bcell': BCELL,
      'roadClass': ROAD_CLASSES, 'roadWidth': [ROAD_W.get(c, 3) for c in ROAD_CLASSES], **out,
    }
    js = json.dumps(doc, separators=(',', ':'), ensure_ascii=False)
    if len(js.encode()) > BUDGET:
      # over budget: the end of the list goes (far and small first), so the city fades gradually outward
      extra = len(js.encode()) - BUDGET; cut = 0
      while extra > 0 and doc['b']: extra -= len(doc['b'].pop()) + 3; cut += 1
      js = json.dumps(doc, separators=(',', ':'), ensure_ascii=False); stats['dropBudget'] = cut
    open(os.path.join(ROOT, f'public/life/city/{club}.wide.json'), 'w').write(js)
    print(club, 'buildings', len(doc['b']), 'roads', sum(len(r) for r in doc['r']), 'water', len(doc['w']), 'green', len(doc['g']), 'sand', len(doc['s']),
          stats, 'kb', len(js.encode()) // 1024, 'gz kb', len(zlib.compress(js.encode(), 9)) // 1024)


if __name__ == '__main__':
  main()
