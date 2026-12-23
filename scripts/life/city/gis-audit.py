#!/usr/bin/env python3
"""
LIFE · the city audit (owner, 20.12.2026: open the street, building and entrance layers of both cities together and look
for doors that open onto a road, passages blocked by mistake, and stops whose marker is on the wrong side).

QGIS-style, without QGIS: the same layers in a GeoPackage, read with GDAL (pyogrio) and shapely. Steps:
  1. `scripts/life/city/gis-layers.ts` dumps each pilot city as the game holds it, with the game's own walkable mask.
  2. This script finds the three kinds of fault, writes the report `docs/life/gis-audit.md`, the GeoPackage
     `docs/life/gis/life-city-audit.gpkg` (WGS84, so it sits on an OpenStreetMap basemap; about 1 MB, gitignored) and
     the QGIS project `docs/life/gis/life-city-audit.qgz` that opens it (committed).

Run (from the repository root):
  python3 -m venv /tmp/gisenv && /tmp/gisenv/bin/pip install shapely pyogrio numpy scipy
  /tmp/gisenv/bin/python scripts/life/city/gis-audit.py [--layers layers.json] [--out docs/life/gis]

Nothing here changes the city: the report lists the fixes; tests/life-city-district.test.ts holds the confirmed ones.
"""
import argparse, base64, json, math, os, subprocess, sys, tempfile, uuid, zipfile
from datetime import date

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from scipy import ndimage
import pyogrio.raw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CITY = {'hapoel-tel-aviv': ('tlv', 'Tel Aviv'), 'panathinaikos': ('ath', 'Athens')}
# both pilot countries drive on the right: a stop's pole stands on the right of the way the bus goes
RIGHT_HAND = {'hapoel-tel-aviv': True, 'panathinaikos': True}


def georef(frame):
    """game metres (centred on the ground's door) -> (lon, lat). Inverse of build.ts districtFrame + toLocal + centred."""
    lat0, lon0 = frame['osmOrigin']
    kx, kz = 111320 * math.cos(lat0 * math.pi / 180), 110540
    a = frame['turnDeg'] * math.pi / 180
    c, s, sq, hx, hz, sh = math.cos(a), math.sin(a), frame['squeeze'], frame['home']['x'], frame['home']['z'], frame['shift']

    def f(x, z):
        x = x - sh
        dx, dz = x * c - z * s, x * s + z * c
        X, Z = hx + dx / sq, hz + dz / sq
        return lon0 + X / kx, lat0 - Z / kz
    return f


def to_geo(geom, f):
    return shapely.transform(geom, lambda xy: np.array([f(x, z) for x, z in xy]))


class Mask:
    def __init__(self, m):
        self.x0, self.z0, self.cell, self.w, self.h = m['x0'], m['z0'], m['cell'], m['w'], m['h']
        bits = np.frombuffer(base64.b64decode(m['bits']), dtype=np.uint8)
        self.a = np.unpackbits(bits, bitorder='little')[: self.w * self.h].reshape(self.h, self.w).astype(bool)
        self.lab, self.n = ndimage.label(self.a)  # 4-connected: a diagonal squeeze between two corners is not a way

    def ij(self, x, z):
        return int(math.floor((z - self.z0) / self.cell)), int(math.floor((x - self.x0) / self.cell))

    def inside(self, i, j):
        return 0 <= i < self.h and 0 <= j < self.w

    def walk(self, x, z):
        i, j = self.ij(x, z)
        return self.inside(i, j) and bool(self.a[i, j])

    def comp(self, x, z, reach=2.0):
        """the walkable component at or nearest (within reach) to a point; 0 = none"""
        i, j = self.ij(x, z)
        r = int(math.ceil(reach / self.cell))
        best, bd = 0, 1e9
        for di in range(-r, r + 1):
            for dj in range(-r, r + 1):
                ii, jj = i + di, j + dj
                if self.inside(ii, jj) and self.a[ii, jj] and di * di + dj * dj < bd:
                    best, bd = int(self.lab[ii, jj]), di * di + dj * dj
        return best

    def reaches(self, x, z, r, k):
        i, j = self.ij(x, z)
        n = int(math.ceil(r / self.cell))
        i0, i1, j0, j1 = max(0, i - n), min(self.h, i + n + 1), max(0, j - n), min(self.w, j + n + 1)
        if i0 >= i1 or j0 >= j1:
            return False
        ii, jj = np.mgrid[i0:i1, j0:j1]
        near = (ii - i) ** 2 + (jj - j) ** 2 <= n * n
        return bool(((self.lab[i0:i1, j0:j1] == k) & near).any())

    def area(self, k):
        return int((self.lab == k).sum()) * self.cell * self.cell


def depth_sev(depth):
    """a door 1 m or more into the asphalt is plainly in the road; under 30 cm it is on the kerb line"""
    return 'high' if depth >= 1 else 'medium' if depth >= 0.3 else 'low'


def street_lines(streets):
    return [(s, LineString([(q['x'], q['z']) for q in s['p']])) for s in streets if len(s['p']) >= 2]


def nearest_street(lines, pt, roads_only=True):
    best = None
    for s, ln in lines:
        if roads_only and s['road'] <= 0:
            continue
        d = ln.distance(pt)
        if best is None or d < best[1]:
            best = (s, d, ln)
    return best


def audit_city(club, L):
    tag, city = CITY[club]
    f = georef(L['frame'])
    M = Mask(L['mask'])
    lines = street_lines(L['streets'])
    bpolys = [(b, Polygon([(q['x'], q['z']) for q in b['p']])) for b in L['buildings'] if len(b['p']) >= 3]
    btree = shapely.STRtree([p for _, p in bpolys])
    main = M.comp(L['start']['x'], L['start']['z'])
    findings = []

    def add(kind, x, z, detail, severity, ref=''):
        findings.append({'kind': kind, 'x': round(x, 1), 'z': round(z, 1), 'detail': detail, 'severity': severity, 'ref': str(ref)})

    # 1. doors onto the road: a room's door, or the point the game walks him to, standing inside a carriageway
    seen = set()
    for d in L['rooms']:
        if d['onRoad']:
            s, dist, _ = nearest_street(lines, Point(d['door']['x'], d['door']['z']))
            add('door-on-road', d['door']['x'], d['door']['z'], f"room '{d['id']}' door {s['road']/2 - dist:.1f} m into the carriageway of {s['name'] or s['cls']} ({s['road']} m road, {s['walk']} m pavement)", depth_sev(s['road'] / 2 - dist), d['id'])
            seen.add((d['id'], round(d['door']['x']), round(d['door']['z'])))
    for d in L['doors']:
        key = (d['id'].replace('_', '-'), round(d['x']), round(d['z']))
        if d['onRoad'] and key not in seen:
            s, dist, _ = nearest_street(lines, Point(d['x'], d['z']))
            add('door-on-road', d['x'], d['z'], f"{'interaction point' if d['kind'] == 'place' else 'level door'} of '{d['id']}' {s['road']/2 - dist:.1f} m into the carriageway of {s['cls'] if d['id'] == 'home' else (s['name'] or s['cls'])}", depth_sev(s['road'] / 2 - dist), d['id'])
        # reachable: some point of the network that holds the start lies within the place's own trigger radius
        if not M.reaches(d['x'], d['z'], d['r'], main):
            k = M.comp(d['x'], d['z'])
            add('door-unreachable', d['x'], d['z'], f"'{d['id']}' ({d['kind']}): no point within its {d['r']} m reach is on the walkable network that holds the start" + (f" (it stands in a walled pocket of {M.area(k)} m²)" if k else ''), 'high', d['id'])
    # a door whose face looks away from its street (it opens onto the back of the plot)
    for d in L['rooms']:
        s, dist, ln = nearest_street(lines, Point(d['door']['x'], d['door']['z']), roads_only=False)
        foot = ln.interpolate(ln.project(Point(d['door']['x'], d['door']['z'])))
        vx, vz = foot.x - d['door']['x'], foot.y - d['door']['z']
        if math.hypot(vx, vz) > 1 and (vx * d['face']['x'] + vz * d['face']['z']) / math.hypot(vx, vz) < -0.3:
            add('door-faces-away', d['door']['x'], d['door']['z'], f"room '{d['id']}' faces away from {s['name'] or s['cls']}", 'low', d['id'])

    # 2. passages blocked by mistake: a station of a street where no point across it, kerb to kerb and both pavements, is walkable
    cuts = []
    for s, ln in lines:
        half = s['road'] / 2 + s['walk']
        L_ = ln.length
        run = []
        t = 1.0
        while t < L_ - 1.0:
            p, q = ln.interpolate(t), ln.interpolate(min(L_, t + 0.5))
            dx, dz = q.x - p.x, q.y - p.y
            n = math.hypot(dx, dz) or 1
            nx, nz = -dz / n, dx / n
            i, j = M.ij(p.x, p.y)
            if M.inside(i, j):
                across = [M.walk(p.x + nx * u, p.y + nz * u) for u in np.arange(-half, half + 0.01, 0.5)]
                if not any(across):
                    run.append((t, p.x, p.y))
                elif run:
                    cuts.append((s, run)); run = []
            t += 1.0
        if run:
            cuts.append((s, run))
    for s, run in cuts:
        if len(run) < 2:
            continue
        mx, mz = run[len(run) // 2][1], run[len(run) // 2][2]
        seg = LineString([(r[1], r[2]) for r in run]) if len(run) > 1 else Point(mx, mz)
        hit = [bpolys[k][0] for k in btree.query(seg.buffer(s['road'] / 2 + s['walk']), predicate='intersects')]
        what = (f"building {hit[0]['id']} ({hit[0]['src'] or 'osm'}, {hit[0]['h']} m)" + (f" and {len(hit) - 1} more" if len(hit) > 1 else '')) if hit else 'no building: a solid (trunk, the stadium wall) or a green edge'
        # a cut at the very end of a street that leads nowhere is the district's edge, not a fault
        ends = run[0][0] < 3 or run[-1][0] > s_len(s) - 3
        add('passage-blocked', mx, mz, f"{s['name'] or s['cls']} ({s['cls']}) shut across its whole width for {len(run)} m by {what}", 'low' if ends else ('high' if s['cls'] in ('pedestrian', 'living', 'residential') else 'medium'), s['id'])
    # walkable ground cut off from the network: a pocket of street or pavement he can see and never reach
    street_union = shapely.union_all([ln.buffer(s['road'] / 2 + s['walk']) for s, ln in lines])
    sizes = ndimage.sum(M.a, M.lab, index=np.arange(1, M.n + 1))
    for k in range(1, M.n + 1):
        if k == main or sizes[k - 1] * M.cell ** 2 < 40:
            continue
        ii, jj = np.nonzero(M.lab == k)
        cx, cz = M.x0 + (jj.mean() + 0.5) * M.cell, M.z0 + (ii.mean() + 0.5) * M.cell
        pocket = [(s, ln) for s, ln in lines if any(M.lab[i, j] == k for i, j in (M.ij(q.x, q.y) for q in (ln.interpolate(t) for t in np.arange(0, ln.length, 1.0))) if M.inside(i, j))]
        if pocket or street_union.contains(Point(cx, cz)):
            names = ', '.join(sorted({f"{s['name'] or s['cls']} (OSM {s['id']})" for s, _ in pocket})) or 'no street line'
            add('pocket-cut-off', cx, cz, f"{int(sizes[k - 1] * M.cell ** 2)} m² of street ground walled off from the network; streets in it: {names}", 'high' if pocket else 'medium', ';'.join(str(s['id']) for s, _ in pocket))

    # 3. the bus: the shelter (and the map marker, which follows it since #861) against the real pole
    stops = []
    bus = L.get('bus')
    if bus:
        line = LineString([(q['x'], q['z']) for q in bus['line']])
        for k, st in enumerate(bus['stops']):
            u = line.project(Point(st['shelter']['x'], st['shelter']['z']))
            a, b = line.interpolate(max(0, u - 1)), line.interpolate(min(line.length, u + 1))
            dx, dz = b.x - a.x, b.y - a.y
            foot = line.interpolate(u)

            def side(px, pz):
                return dx * (pz - foot.y) - dz * (px - foot.x)  # > 0: right of travel (x east, z south, proper rotation)
            sh = side(st['shelter']['x'], st['shelter']['z'])
            real = side(st['at']['x'], st['at']['z'])
            off = line.distance(Point(st['at']['x'], st['at']['z']))
            row = {'k': k, 'name': st['name'] or '(no name: line end)', 'osm': st['osm'], 'shelter': st['shelter'], 'at': st['at'], 'shelterSide': 'right' if sh > 0 else 'left', 'realSide': ('right' if real > 0 else 'left') if off >= 1.5 else 'on the road line', 'realOff': round(off, 1), 'shelterOpen': st['shelterOpen'], 'shelterOnRoad': st['shelterOnRoad']}
            stops.append(row)
            x, z = st['shelter']['x'], st['shelter']['z']
            if st['osm'] and off >= 1.5 and (sh > 0) != (real > 0):
                add('stop-wrong-side', x, z, f"stop '{row['name']}' (OSM {st['osm']}): shelter and marker on the {row['shelterSide']} of the line, the real pole {off:.1f} m to its {row['realSide']}", 'high', st['osm'])
            if RIGHT_HAND[club] and sh <= 0 and st['osm']:
                add('stop-left-of-travel', x, z, f"stop '{row['name']}': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground", 'low', st['osm'])
            if st['shelterOnRoad']:
                s, dist, _ = nearest_street(lines, Point(x, z))
                add('stop-on-road', x, z, f"stop '{row['name']}': shelter {s['road']/2 - dist:.1f} m inside the carriageway of {s['name'] or s['cls']} ({s['road']} m road; the shelter offset is 6.5 m from the line)", 'high', st['osm'] or k)
            if not st['shelterOpen']:
                add('stop-not-walkable', x, z, f"stop '{row['name']}': he cannot stand at the shelter (inside a footprint, a trunk or off the walkable ground)", 'high', st['osm'] or k)
            if st['osm'] and off > 12:
                add('stop-far-from-line', st['at']['x'], st['at']['z'], f"stop '{row['name']}': the real pole is {off:.0f} m from the bus line (a parallel street?), the shelter is drawn on the line", 'medium', st['osm'])

    return {'club': club, 'tag': tag, 'city': city, 'f': f, 'findings': findings, 'stops': stops, 'lines': lines, 'bpolys': bpolys, 'L': L, 'main': main, 'mask': M}


_LEN = {}


def s_len(s):
    k = id(s)
    if k not in _LEN:
        _LEN[k] = LineString([(q['x'], q['z']) for q in s['p']]).length
    return _LEN[k]


# ---------------------------------------------------------------- output: GeoPackage, QGIS project, report

def write_layer(path, name, geoms, fields, rows, gtype):
    data = [np.array([r[k] for r in rows], dtype=object if t == 'str' else (np.float64 if t == 'float' else np.int64)) for k, t in fields]
    pyogrio.raw.write(path, np.array(shapely.to_wkb(geoms), dtype=object), data, fields=[k for k, _ in fields], layer=name, driver='GPKG', crs='EPSG:4326', geometry_type=gtype, encoding='UTF-8', append=os.path.exists(path), layer_options={'SPATIAL_INDEX': 'NO'})


def write_gpkg(path, cities):
    if os.path.exists(path):
        os.remove(path)
    layers = []
    for c in cities:
        f, L, t = c['f'], c['L'], c['tag']
        g = [to_geo(ln, f) for _, ln in c['lines']]
        write_layer(path, f'{t}_streets', g, [('osm_id', 'int'), ('name', 'str'), ('cls', 'str'), ('road_m', 'float'), ('walk_m', 'float')], [{'osm_id': int(s['id']), 'name': s['name'] or '', 'cls': s['cls'], 'road_m': float(s['road']), 'walk_m': float(s['walk'])} for s, _ in c['lines']], 'LineString')
        roads = [(s, ln) for s, ln in c['lines'] if s['road'] > 0]
        write_layer(path, f'{t}_carriageway', [to_geo(ln.buffer(s['road'] / 2, cap_style='flat', quad_segs=2), f) for s, ln in roads], [('osm_id', 'int'), ('name', 'str')], [{'osm_id': int(s['id']), 'name': s['name'] or ''} for s, _ in roads], 'Polygon')
        write_layer(path, f'{t}_buildings', [to_geo(p, f) for _, p in c['bpolys']], [('id', 'int'), ('h_m', 'float'), ('src', 'str')], [{'id': int(b['id']), 'h_m': float(b['h']), 'src': b['src'] or ''} for b, _ in c['bpolys']], 'Polygon')
        greens = [gg for gg in L['green'] if len(gg['p']) >= 3]
        write_layer(path, f'{t}_green', [to_geo(Polygon([(q['x'], q['z']) for q in gg['p']]), f) for gg in greens], [('id', 'int'), ('kind', 'str'), ('name', 'str')], [{'id': int(gg['id']), 'kind': gg['kind'], 'name': gg['name'] or ''} for gg in greens], 'Polygon')
        ents = [{'id': r['id'], 'kind': 'room-door', 'basis': r['basis'], 'street': r['street'] or '', 'x': r['door']['x'], 'z': r['door']['z']} for r in L['rooms']] + [{'id': d['id'], 'kind': d['kind'], 'basis': '', 'street': '', 'x': d['x'], 'z': d['z']} for d in L['doors']]
        write_layer(path, f'{t}_entrances', [to_geo(Point(e['x'], e['z']), f) for e in ents], [('id', 'str'), ('kind', 'str'), ('basis', 'str'), ('street', 'str'), ('game_x', 'float'), ('game_z', 'float')], [{**e, 'game_x': float(e['x']), 'game_z': float(e['z'])} for e in ents], 'Point')
        if L.get('bus'):
            write_layer(path, f'{t}_bus_line', [to_geo(LineString([(q['x'], q['z']) for q in L['bus']['line']]), f)], [('name', 'str')], [{'name': 'home to ground'}], 'LineString')
            st = c['stops']
            write_layer(path, f'{t}_bus_poles', [to_geo(Point(s['at']['x'], s['at']['z']), f) for s in st], [('name', 'str'), ('osm_id', 'int'), ('side', 'str'), ('off_m', 'float')], [{'name': s['name'], 'osm_id': int(s['osm'] or 0), 'side': s['realSide'], 'off_m': float(s['realOff'])} for s in st], 'Point')
            write_layer(path, f'{t}_bus_shelters', [to_geo(Point(s['shelter']['x'], s['shelter']['z']), f) for s in st], [('name', 'str'), ('side', 'str'), ('walkable', 'int'), ('on_road', 'int')], [{'name': s['name'], 'side': s['shelterSide'], 'walkable': int(s['shelterOpen']), 'on_road': int(s['shelterOnRoad'])} for s in st], 'Point')
        fd = c['findings']
        write_layer(path, f'{t}_findings', [to_geo(Point(x['x'], x['z']), f) for x in fd] or [to_geo(Point(0, 0), f)], [('kind', 'str'), ('severity', 'str'), ('detail', 'str'), ('ref', 'str'), ('game_x', 'float'), ('game_z', 'float')], [{**x, 'game_x': float(x['x']), 'game_z': float(x['z'])} for x in fd] or [{'kind': 'none', 'severity': '', 'detail': '', 'ref': '', 'game_x': 0.0, 'game_z': 0.0}], 'Point')
        layers += [(f'{t}_findings', 'Point'), (f'{t}_bus_shelters', 'Point'), (f'{t}_bus_poles', 'Point'), (f'{t}_entrances', 'Point'), (f'{t}_bus_line', 'LineString'), (f'{t}_streets', 'LineString'), (f'{t}_carriageway', 'Polygon'), (f'{t}_buildings', 'Polygon'), (f'{t}_green', 'Polygon')]
    return layers


STYLE = {  # layer suffix -> (r,g,b,a, size or width)
    'findings': ('214,40,40,255', '3.2'), 'bus_shelters': ('30,90,200,255', '2.6'), 'bus_poles': ('255,140,0,255', '2.2'), 'entrances': ('20,140,60,255', '2'),
    'bus_line': ('30,90,200,200', '0.8'), 'streets': ('90,90,90,255', '0.3'), 'carriageway': ('60,60,60,90', '0'), 'buildings': ('180,170,160,170', '0'), 'green': ('120,190,110,120', '0'),
}


def symbol(kind, col, size):
    if kind == 'Point':
        return f'<symbol type="marker" name="0" alpha="1" clip_to_extent="1" force_rhr="0"><layer class="SimpleMarker" enabled="1" locked="0" pass="0"><Option type="Map"><Option type="QString" name="color" value="{col}"/><Option type="QString" name="name" value="circle"/><Option type="QString" name="size" value="{size}"/><Option type="QString" name="outline_color" value="35,35,35,255"/></Option></layer></symbol>'
    if kind == 'LineString':
        return f'<symbol type="line" name="0" alpha="1" clip_to_extent="1" force_rhr="0"><layer class="SimpleLine" enabled="1" locked="0" pass="0"><Option type="Map"><Option type="QString" name="line_color" value="{col}"/><Option type="QString" name="line_width" value="{size}"/></Option></layer></symbol>'
    return f'<symbol type="fill" name="0" alpha="1" clip_to_extent="1" force_rhr="0"><layer class="SimpleFill" enabled="1" locked="0" pass="0"><Option type="Map"><Option type="QString" name="color" value="{col}"/><Option type="QString" name="outline_color" value="110,110,110,255"/><Option type="QString" name="outline_width" value="0.1"/></Option></layer></symbol>'


WGS84 = '<spatialrefsys><wkt>GEOGCRS["WGS 84",DATUM["World Geodetic System 1984",ELLIPSOID["WGS 84",6378137,298.257223563]],CS[ellipsoidal,2],AXIS["latitude",north],AXIS["longitude",east],UNIT["degree",0.0174532925199433],ID["EPSG",4326]]</wkt><proj4>+proj=longlat +datum=WGS84 +no_defs</proj4><srsid>3452</srsid><srid>4326</srid><authid>EPSG:4326</authid><description>WGS 84</description><projectionacronym>longlat</projectionacronym><ellipsoidacronym>EPSG:7030</ellipsoidacronym><geographicflag>true</geographicflag></spatialrefsys>'


def write_qgz(path, gpkg_name, layers, extent):
    """a small QGIS 3 project: every layer of the GeoPackage (relative path), styled, over the OpenStreetMap tiles"""
    ids = {n: f'{n}_{uuid.uuid4().hex[:8]}' for n, _ in layers}
    osm_id = 'osm_tiles_' + uuid.uuid4().hex[:8]
    tree, maps, order = [], [], []
    for n, kind in layers:
        col, size = STYLE[n.split('_', 1)[1]]
        tree.append(f'<layer-tree-layer id="{ids[n]}" name="{n}" source="./{gpkg_name}|layername={n}" providerKey="ogr" checked="Qt::Checked" expanded="0"/>')
        order.append(f'<item>{ids[n]}</item>')
        maps.append(f'<maplayer type="vector" geometry="{ {"Point": "Point", "LineString": "Line", "Polygon": "Polygon"}[kind] }" autoRefreshEnabled="0"><id>{ids[n]}</id><datasource>./{gpkg_name}|layername={n}</datasource><layername>{n}</layername><srs>{WGS84}</srs><provider encoding="UTF-8">ogr</provider><renderer-v2 type="singleSymbol" symbollevels="0" enableorderby="0" forceraster="0"><symbols>{symbol(kind, col, size)}</symbols></renderer-v2></maplayer>')
    tree.append(f'<layer-tree-layer id="{osm_id}" name="OpenStreetMap" source="type=xyz&amp;url=https://tile.openstreetmap.org/%7Bz%7D/%7Bx%7D/%7By%7D.png&amp;zmax=19&amp;zmin=0" providerKey="wms" checked="Qt::Checked" expanded="0"/>')
    order.append(f'<item>{osm_id}</item>')
    maps.append(f'<maplayer type="raster" autoRefreshEnabled="0"><id>{osm_id}</id><datasource>type=xyz&amp;url=https://tile.openstreetmap.org/%7Bz%7D/%7Bx%7D/%7By%7D.png&amp;zmax=19&amp;zmin=0</datasource><layername>OpenStreetMap</layername><srs>{WGS84}</srs><provider>wms</provider></maplayer>')
    x0, y0, x1, y1 = extent
    qgs = f'''<!DOCTYPE qgis PUBLIC 'http://mrcc.com/qgis.dtd' 'SYSTEM'>
<qgis projectname="LIFE city audit" version="3.34.0-Prizren">
  <homePath path=""/>
  <title>LIFE city audit · Tel Aviv and Athens</title>
  <projectCrs>{WGS84}</projectCrs>
  <layer-tree-group>
    <customproperties/>
    {''.join(tree)}
    <custom-order enabled="0">{''.join(order)}</custom-order>
  </layer-tree-group>
  <mapcanvas name="theMapCanvas" annotationsVisible="1"><units>degrees</units><extent><xmin>{x0}</xmin><ymin>{y0}</ymin><xmax>{x1}</xmax><ymax>{y1}</ymax></extent><rotation>0</rotation><destinationsrs>{WGS84}</destinationsrs><rendermaptile>0</rendermaptile></mapcanvas>
  <projectlayers>{''.join(maps)}</projectlayers>
  <properties><Paths><Absolute type="bool">false</Absolute></Paths></properties>
</qgis>
'''
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('life-city-audit.qgs', qgs)


KIND_TITLE = {
    'door-on-road': 'Doors that open onto a road', 'door-unreachable': 'Doors off the walkable network', 'door-faces-away': 'Doors that face away from their street',
    'passage-blocked': 'Passages blocked across their whole width', 'pocket-cut-off': 'Streets walled off from the network (a passage shut at both ends)',
    'stop-wrong-side': 'Stops whose shelter and marker are on the other side from the real pole', 'stop-left-of-travel': 'Shelters on the left of the bus’s way',
    'stop-on-road': 'Shelters standing in the carriageway', 'stop-not-walkable': 'Shelters he cannot stand at', 'stop-far-from-line': 'Real poles far from the drawn line',
}
FIX = {
    'door-on-road': 'Move the door to the pavement edge (`build.ts` puts the door on the nearest street’s pavement edge; after `fitWalks` narrows the pavement, re-place it at `road/2 + walk` from the centreline), and keep the interaction point on the same side.',
    'door-unreachable': 'Clear the footprint or solid between the door and the street (`prepareFronts` clears 1.6 m round each room door; widen it where this fires).',
    'door-faces-away': 'Recompute `face` from the door toward the nearest point of its street.',
    'passage-blocked': 'Drop or trim the footprint where it crosses a mapped street (the `fitWalks` filter only drops footprints whose middle is on the carriageway); for a pedestrian way, cut the building out of the way’s width.',
    'pocket-cut-off': 'The street piece is drawn but its ends meet no other street and footprints seal them: join it to the streets it meets in OSM (the joining piece was clipped from the district), or drop the piece and the footprints sealing it.',
    'stop-wrong-side': 'Put the shelter on the real pole’s side: offset with the sign of the pole’s side, not always `beside(+6.5)`.',
    'stop-left-of-travel': '`beside()` in `district/bus.ts` adds the normal (cos ry, −sin ry), which is the left of the way in the game’s frame although its comment says the kerb on the right. Either flip the sign or, better, take the side from the real pole (the line is ridden both ways).',
    'stop-on-road': 'Offset the shelter by the street’s own `road/2 + walk/2` instead of the fixed 6.5 m (a primary road is 16 m wide, so 6.5 m from its centre is still on the asphalt).',
    'stop-not-walkable': 'The line ends are synthetic stops with no pole: place them on the pavement (`nearestOpen`) or drop them; `prepareFronts` already clears footprints there.',
    'stop-far-from-line': 'Use a pole within a few metres of the line, or move the line onto the pole’s street.',
}


def report(path, cities, gpkg_rel, qgz_rel, gpkg_kb):
    out = [f'# LIFE city audit · Tel Aviv and Athens ({date.today().isoformat()})', '',
           'The street, building and entrance layers of both pilot cities, opened together as the game holds them (after `cityLevel`: centred on the ground’s door, pavements fitted, footprints cleared from doors and shelters), checked against the game’s own walkable mask (`openGround`, half a metre a cell).',
           '', f'- Script: `scripts/life/city/gis-audit.py` (layers from `scripts/life/city/gis-layers.ts`). GDAL {pyogrio.__gdal_version_string__} through pyogrio, shapely {shapely.__version__}. QGIS is not installed on the build machine: the GeoPackage and project open in QGIS 3.x unchanged.',
           f'- Open in QGIS: `{qgz_rel}` (committed). It reads `{gpkg_rel}` beside it ({gpkg_kb} KB, WGS84, over OpenStreetMap tiles), which is not committed (a binary that changes on every run, gitignored): run the script once and it appears there. Tel Aviv is drawn at 0.55 scale in the game, so its layers are stretched back to real positions: streets land on the basemap, and buildings sit a little small round their real middles.',
           '- Every finding carries its game coordinates (`game_x`, `game_z`, the level frame) to find it in `/qa/life-world` (`window.__hood.sim`).',
           '- The confirmed findings are held in `tests/life-city-district.test.ts` (the GIS audit ratchet): nothing new may appear, and an entry is struck off when its fix lands.',
           '- The geometry is not changed here. The city is being fixed on `claude/life-owner-reports-dec19`; the fixes it needs are listed at the end.', '']
    for c in cities:
        fd = c['findings']
        out += [f'## {c["city"]} ({c["club"]})', '', f'{len(c["L"]["streets"])} streets, {len(c["L"]["buildings"])} buildings, {len(c["L"]["rooms"])} rooms, {len(c["L"]["doors"])} interaction points, {len(c["stops"])} bus stops; the walkable network that holds the start covers {c["mask"].area(c["main"]):,} m².', '']
        out += ['| kind | count | high |', '|---|---|---|']
        for k in KIND_TITLE:
            n = [x for x in fd if x['kind'] == k]
            if n:
                out.append(f'| {KIND_TITLE[k]} | {len(n)} | {sum(1 for x in n if x["severity"] == "high")} |')
        out.append('')
        for k, title in KIND_TITLE.items():
            n = [x for x in fd if x['kind'] == k]
            if not n:
                continue
            out += [f'### {title}', '']
            n.sort(key=lambda x: ({'high': 0, 'medium': 1, 'low': 2}[x['severity']], x['z']))
            shown = n if len(n) <= 25 else [x for x in n if x['severity'] != 'low'][:25]
            for x in shown:
                out.append(f'- **{x["severity"]}** · ({x["x"]}, {x["z"]}) · {x["detail"]}')
            if len(shown) < len(n):
                out.append(f'- … {len(n) - len(shown)} more (low severity, mostly street ends at the district edge) in the `{c["tag"]}_findings` layer.')
            out.append('')
        out += ['### Bus stops', '', '| # | stop | OSM | real pole | shelter | walkable | on the road |', '|---|---|---|---|---|---|---|']
        for s in c['stops']:
            out.append(f'| {s["k"]} | {s["name"]} | {s["osm"] or "—"} | {s["realSide"]} ({s["realOff"]} m) | {s["shelterSide"]} | {"yes" if s["shelterOpen"] else "**no**"} | {"**yes**" if s["shelterOnRoad"] else "no"} |')
        out.append('')
    kinds = sorted({x['kind'] for c in cities for x in c['findings'] if x['severity'] != 'low'}, key=list(KIND_TITLE).index)
    out += ['## Fixes the city branch needs', '']
    for k in kinds:
        out.append(f'- **{KIND_TITLE[k]}.** {FIX[k]}')
    out += ['', '## How this was checked', '',
            '- A door is “on the road” when the game’s own `onRoad(district, x, z, 0)` says so: inside a carriageway, kerb to kerb. The GIS layer `*_carriageway` draws the same strips.',
            '- A passage is “blocked” when, at a station along a street, no point across its whole width (both pavements and the carriageway) is walkable in the game’s mask for at least 2 m. A cut within 3 m of a street’s end is listed as low: it is usually the district’s edge.',
            '- A shelter’s side is the sign of the cross product of the line’s direction and the offset, in the game frame (x east, z south, turned by a proper rotation, so left and right are the real ones). A pole closer than 1.5 m to the line is listed as “on the road line” and not compared.',
            '- What is not checked: solids drawn only at render time (`addSolids`: lamps, benches, parked cars), and the wide city past the district, which is scenery and cannot be walked.', '']
    with open(path, 'w') as fh:
        fh.write('\n'.join(out))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--layers', help='a dump from gis-layers.ts (default: run it now)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'docs/life/gis'))
    ap.add_argument('--report', default=os.path.join(ROOT, 'docs/life/gis-audit.md'))
    ap.add_argument('--json', help='also write the findings as JSON here')
    a = ap.parse_args()
    layers = a.layers
    if not layers:
        layers = os.path.join(tempfile.mkdtemp(), 'layers.json')
        subprocess.run(['node', '--import', 'tsx', 'scripts/life/city/gis-layers.ts', layers], cwd=ROOT, check=True)
    data = json.load(open(layers))
    cities = [audit_city(club, data[club]) for club in CITY]
    os.makedirs(a.out, exist_ok=True)
    gpkg = os.path.join(a.out, 'life-city-audit.gpkg')
    lay = write_gpkg(gpkg, cities)
    t = cities[0]
    xs = [t['f'](q['x'], q['z']) for s, _ in t['lines'] for q in s['p']]
    ext = (min(p[0] for p in xs), min(p[1] for p in xs), max(p[0] for p in xs), max(p[1] for p in xs))
    write_qgz(os.path.join(a.out, 'life-city-audit.qgz'), 'life-city-audit.gpkg', lay, ext)
    kb = os.path.getsize(gpkg) // 1024
    report(a.report, cities, *(os.path.relpath(f, os.path.dirname(os.path.abspath(a.report))) for f in (gpkg, os.path.join(a.out, 'life-city-audit.qgz'))), kb)
    if a.json:
        json.dump({c['club']: {'findings': c['findings'], 'stops': c['stops']} for c in cities}, open(a.json, 'w'), ensure_ascii=False, indent=1)
    for c in cities:
        by = {}
        for x in c['findings']:
            by[x['kind']] = by.get(x['kind'], 0) + 1
        print(c['club'], by)
    print('gpkg', gpkg, kb, 'KB')


if __name__ == '__main__':
    sys.exit(main())
