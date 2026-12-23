"""LIFE · the three away grounds: the builder's shared tools (README.md). A face accumulator with its own tiling UVs,
its own light-map packing and its own GLB writer; Blender is used for what only it can do: the light (Cycles)."""
import json, math, pathlib, random, struct
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
PLAN = json.loads((HERE.parents[3] / 'lib/life/hood/away/plan.json').read_text())
OWN = PLAN['own']
# metres one repeat of a surface covers
TILE = {'concrete': 2.1, 'concrete-old': 2.0, 'plaster': 2.4, 'corrugated': 1.6, 'asphalt': 2.0, 'paving': 2.0, 'grass': 2.6, 'shutter': 1.0,
        'metal': 2.0, 'brick': 1.9, 'roof': 2.2, 'mesh': 1.0}
UNBAKED = {'lamp', 'glass', 'glow', 'mesh', 'pane', 'band', 'ours', 'theirs'}


def v3(a): return np.array(a, dtype=float)
def norm(a):
    n = np.linalg.norm(a); return a / n if n > 1e-9 else a


class Acc:
    """quads by zone ('near' the visitors' end, 'far' the rest of the ground, 'way' the approach)"""
    def __init__(self, seed=7):
        self.q, self.zone, self.dens, self.rnd = [], 'near', 1.0, random.Random(seed)
        self.spots = {}  # where the game stands its own pieces (an air-conditioner on its wall): id -> [x, floor, z, turn, width, height, depth]

    def spot(self, what, x, y, z, turn, w, h, d): self.spots.setdefault(self.zone, {}).setdefault(what, []).append([round(float(v), 3) for v in (x, y, z, turn, w, h, d)])

    def quad(self, a, b, c, d, mat, col=(1, 1, 1), face=None, flat=False, detail=False, dens=None, uv=None, ghost=False):
        p = [v3(a), v3(b), v3(c), v3(d)]
        n = np.cross(p[1] - p[0], p[3] - p[0]) + np.cross(p[3] - p[2], p[1] - p[2])
        if np.linalg.norm(n) < 1e-9: return
        n = norm(n)
        if face is not None and float(np.dot(n, v3(face))) < 0:
            p = [p[0], p[3], p[2], p[1]]; n = -n
            if uv: uv = [uv[0], uv[3], uv[2], uv[1]]
        self.q.append({'p': p, 'n': n, 'mat': mat, 'col': col, 'zone': self.zone, 'flat': flat or mat in UNBAKED, 'detail': detail, 'dens': (dens or 1.0) * self.dens, 'uv': uv, 'ghost': ghost})

    def box(self, x0, x1, y0, y1, z0, z1, mat, col=(1, 1, 1), skip='', **k):
        if 'y+' not in skip: self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), mat, col, (0, 1, 0), **k)
        if 'y-' not in skip: self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), mat, col, (0, -1, 0), **k)
        if 'z+' not in skip: self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), mat, col, (0, 0, 1), **k)
        if 'z-' not in skip: self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), mat, col, (0, 0, -1), **k)
        if 'x+' not in skip: self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), mat, col, (1, 0, 0), **k)
        if 'x-' not in skip: self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), mat, col, (-1, 0, 0), **k)

    def cast(self, x0, x1, y0, y1, z0, z1):
        """the shadow of a thing the game itself stands there: seen by the light, never by him"""
        n = len(self.q); self.box(x0, x1, y0, y1, z0, z1, 'concrete', flat=True)
        for q in self.q[n:]: q['cast'] = True

    def piece(self, what, x, y, z, turn, w, h, d, lift=.0):
        """one of the matchday pieces (pieces.py) or trees: its place for the game, its shadow for the light"""
        self.spot('@' + what, x, y, z, turn, w, h, d); a, b = (d, w) if abs(math.sin(turn)) > .7 else (w, d); self.cast(x - a * .46, x + a * .46, y + lift, y + h * .9, z - b * .46, z + b * .46)

    def cloth(self, a, b, c, d, side, k=0):
        """a cloth in one side's colours, which the game paints: a is its top left, then round"""
        v0, v1 = k / 3 + .01, (k + 1) / 3 - .01; self.quad(a, b, c, d, side, (.92, .92, .92), None, uv=[(0, v1), (0, v0), (1, v0), (1, v1)])

    def beam(self, a, b, w, mat='metal', col=(.5, .5, .52), flat=True, detail=False, sides=4):
        a, b = v3(a), v3(b); ax = norm(b - a)
        up = v3((0, 1, 0)) if abs(ax[1]) < .9 else v3((1, 0, 0))
        s = norm(np.cross(ax, up)); u = norm(np.cross(s, ax)); r = w / 2 * (1.0 if sides > 4 else 1.414)
        off = [s * math.cos(t) * r + u * math.sin(t) * r for t in [(i + .5) * 2 * math.pi / sides for i in range(sides)]]
        for i in range(sides):
            o, o2 = off[i], off[(i + 1) % sides]
            self.quad(a + o, a + o2, b + o2, b + o, mat, col, o + o2, flat=flat, detail=detail)

    def tint(self, k=.06, base=(1, 1, 1)):
        g = 1 + (self.rnd.random() * 2 - 1) * k; return tuple(min(1.0, c * g) for c in base)

    # ---- light-map: every baked quad its own chart, shelves, one density found so that the zone fits ----
    def pack(self, zone, size, pad=3):
        qs = [q for q in self.q if q['zone'] == zone and not q['flat']]
        for q in qs:
            p = q['p']; q['w'] = max(np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[3])); q['h'] = max(np.linalg.norm(p[3] - p[0]), np.linalg.norm(p[2] - p[1]))
        lo, hi, best = .2, 400.0, None
        for _ in range(24):
            k = math.sqrt(lo * hi); r = self._try(qs, k, size, pad)
            if r is None: hi = k
            else: lo, best = k, (k, r)
        k, rects = best
        for q, (x, y, w, h, rot) in zip(qs, rects):
            u0, v0, u1, v1 = (x + .5) / size, (y + .5) / size, (x + w - .5) / size, (y + h - .5) / size
            q['lm'] = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)] if rot else [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for q in self.q:
            if q['zone'] == zone and q['flat']: q['lm'] = [(4 / size, 4 / size)] * 4
        return k

    def _try(self, qs, k, size, pad):
        it = []
        for i, q in enumerate(qs):
            s = k * q['dens']; w, h = max(2, int(math.ceil(q['w'] * s)) + 1), max(2, int(math.ceil(q['h'] * s)) + 1); rot = h > w
            if rot: w, h = h, w
            w = min(w, size - pad); h = min(h, size // 2)
            it.append((h, w, i, rot))
        it.sort(reverse=True); x, y, sh, out = 0, 12, 0, [None] * len(qs)
        for h, w, i, rot in it:
            if x + w + pad > size: x = 0; y += sh; sh = 0
            if sh == 0: sh = h + pad
            if y + h + pad > size: return None
            out[i] = (x + 1, y + 1, w, h, rot); x += w + pad
        return out

    def uv0(self, q):
        if q['uv']: return q['uv']
        t, n, k = norm(q['p'][1] - q['p'][0]), q['n'], TILE.get(q['mat'], 1)
        b = np.cross(n, t); return [(float(np.dot(p, t)) / k, float(np.dot(p, b)) / k) for p in q['p']]

    def shade(self, q):
        """what is not baked carries a plain shade of its own from the way it faces"""
        if not q['flat'] or q['mat'] in UNBAKED: return 1.0
        return .62 + .3 * float(q['n'][1]) + .1 * float(q['n'][0]) + .06 * float(q['n'][2])

    def glb(self, path, detail=True):
        groups = {}
        for q in self.q:
            if q.get('cast') or (q['detail'] and not detail): continue
            groups.setdefault((q['zone'], q['mat']), []).append(q)
        bin_, views, acc, meshes, nodes, mats, tris = bytearray(), [], [], [], [], [], {}
        def put(arr, target, typ, comp, mm=False, normed=False):
            while len(bin_) % 4: bin_.append(0)
            views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': arr.nbytes, 'target': target}); bin_.extend(arr.tobytes())
            a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
            if mm: a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
            if normed: a['normalized'] = True
            acc.append(a); return len(acc) - 1
        names = sorted({m for _, m in groups})
        for n in names: mats.append({'name': n, 'doubleSided': True})
        for (z, m), qs in sorted(groups.items()):
            P, U, L, C, I = [], [], [], [], []
            for q in qs:
                i = len(P); s = self.shade(q); uv = self.uv0(q)
                for j in range(4):
                    P.append(q['p'][j]); U.append(uv[j]); L.append((q['lm'][j][0], 1 - q['lm'][j][1])); C.append([int(max(0, min(1, c * s)) * 255) for c in (q['col'][j] if isinstance(q['col'], list) else q['col'])] + [255])
                I += [i, i + 1, i + 2, i, i + 2, i + 3]
            pr = {'attributes': {'POSITION': put(np.array(P, 'f4'), 34962, 'VEC3', 5126, True), 'TEXCOORD_0': put(np.array(U, 'f4'), 34962, 'VEC2', 5126),
                                 'TEXCOORD_1': put(np.array(L, 'f4'), 34962, 'VEC2', 5126), 'COLOR_0': put(np.array(C, 'u1'), 34962, 'VEC4', 5121, normed=True)},
                  'indices': put(np.array(I, 'u4'), 34963, 'SCALAR', 5125), 'material': names.index(m)}
            meshes.append({'name': f'{z}.{m}', 'primitives': [pr]}); nodes.append({'name': f'{z}.{m}', 'mesh': len(meshes) - 1}); tris[f'{z}.{m}'] = len(I) // 3
        while len(bin_) % 4: bin_.append(0)
        doc = {'asset': {'version': '2.0', 'generator': 'LIFE three away grounds'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
        j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
        pathlib.Path(path).write_bytes(out); return tris


# ───────────── shared parts ─────────────
STEEL = (.62, .64, .67)


def rail(A, a, b, h=(1.08, .58), step=2.2, col=STEEL, w=.05):
    a, b = v3(a), v3(b); L = np.linalg.norm(b - a); n = max(1, round(L / step))
    for k in h: A.beam(a + v3((0, k, 0)), b + v3((0, k, 0)), w, col=col, sides=6)
    for i in range(n + 1): p = a + (b - a) * i / n; A.beam(p, p + v3((0, h[0], 0)), w, col=col, sides=4)


def fence(A, a, b, h=2.4, step=2.6, col=(.45, .47, .5)):
    """posts, a top rail and woven wire"""
    a, b = v3(a), v3(b); L = np.linalg.norm(b - a); n = max(1, round(L / step)); up = v3((0, h, 0))
    for i in range(n + 1): p = a + (b - a) * i / n; A.beam(p, p + up, .06, col=col)
    A.beam(a + up, b + up, .05, col=col)
    A.quad(a, b, b + up, a + up, 'mesh', col, uv=[(0, 0), (L, 0), (L, h), (0, h)])


def mast(A, x, z, y0, h, w0=2.6, w1=1.2, bays=9, face=(0, 0), head=(7, 4), col=(.42, .44, .48), leg=.2):
    """a lattice floodlight mast: four legs, a cross on every face of every bay, a rack of lamps looking at `face`"""
    pts = lambda k: [v3((x + sx * (w0 + (w1 - w0) * k) / 2, y0 + h * k, z + sz * (w0 + (w1 - w0) * k) / 2)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4): A.beam(pts(0)[i], pts(1)[i], leg, col=col)
    for b in range(bays):
        p, q = pts(b / bays), pts((b + 1) / bays)
        for i in range(4):
            j = (i + 1) % 4; A.beam(p[i], q[j], leg * .45, col=col); A.beam(p[j], q[i], leg * .45, col=col, detail=True); A.beam(q[i], q[j], leg * .5, col=col)
    d = norm(v3((face[0] - x, 0, face[1] - z))); s = v3((-d[2], 0, d[0])); top = v3((x, y0 + h, z)); nx, ny = head
    W, H = nx * 1.05, ny * 1.0; tilt = d * .25; c = top + v3((0, .4, 0)) + d * .7
    for j in range(ny + 1): A.beam(c - s * W / 2 + v3((0, j, 0)) - tilt * j, c + s * W / 2 + v3((0, j, 0)) - tilt * j, .1, col=col)
    for i in (0, nx // 2, nx): A.beam(c + s * (i / nx - .5) * W, c + s * (i / nx - .5) * W + v3((0, H, 0)) - tilt * ny, .12, col=col)
    up = norm(v3((0, 1, 0)) - tilt)
    for j in range(ny):
        for i in range(nx):
            o = c + s * ((i + .5) / nx - .5) * W + v3((0, j + .5, 0)) - tilt * (j + .5) + d * .22; r = .36
            oc = [o + s * math.cos(t) * r + up * math.sin(t) * r for t in [(m + .5) * math.pi / 4 for m in range(8)]]
            for f in ((0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)): A.quad(*[oc[m] for m in f], 'lamp', (1, 1, 1), d)
    return top + v3((0, H / 2, 0)) + d


def own_end(A, y_pitch, mat='concrete', base=(1, 1, 1), barriers=True, line=None, back=4.2, sidewall=1.2):
    """the visitors' end every ground shares in plan: walkway, rail, 18 steps with chipped edges, aisles, the leader's platform"""
    o = OWN; X, n, D, R = o['x'], o['rows'], o['depth'], o['riser']; A.zone = 'near'; A.dens = 1.0
    edges = sorted({-X, X, *[s * o['aisle'] + t * o['aisleHalf'] for s in (-1, 1) for t in (-1, 1)], -20.4, -17, -13.6, 13.6, 17, 20.4, -4.1, 0, 4.1})
    aisle = lambda a, b: any(abs((a + b) / 2 - s * o['aisle']) < o['aisleHalf'] for s in (-1, 1))
    sc = lambda k, c=base: tuple(min(1, x * k) for x in c)
    for i in range(n):
        y, z0, z1 = -(i + 1) * R, -i * D, -(i + 1) * D
        for a, b in zip(edges, edges[1:]):
            al = aisle(a, b); t = A.tint(.05, sc(1.0 if al else .93)); nose = sc(1.12, t)
            A.quad((a, y, z0), (b, y, z0), (b, y, z1 + .1), (a, y, z1 + .1), mat, t, (0, 1, 0))
            A.quad((a, y, z1 + .1), (b, y, z1 + .1), (b, y, z1 + .025), (a, y, z1 + .025), mat, line if al and line else nose, (0, 1, 0), dens=1.6)
            A.quad((a, y, z1 + .025), (b, y, z1 + .025), (b, y - .025, z1), (a, y - .025, z1), mat, nose, (0, 1, -1), dens=2)
            bot = y - R if i < n - 1 else y_pitch
            A.quad((a, y - .025, z1), (b, y - .025, z1), (b, bot, z1), (a, bot, z1), mat, sc(.78, t), (0, 0, -1), dens=1.3 if i < n - 1 else .7)
    A.quad((-X, 0, 0), (X, 0, 0), (X, -R, 0), (-X, -R, 0), mat, base, (0, 0, -1))
    for a, b in zip(edges, edges[1:]):
        for k in range(3): A.quad((a, 0, k * 3), (b, 0, k * 3), (b, 0, k * 3 + 3), (a, 0, k * 3 + 3), mat, A.tint(.05, sc(.9)), (0, 1, 0), dens=.8)
    g = o['aisle'], o['aisleHalf']
    for a, b in ((-X, -g[0] - g[1]), (-g[0] + g[1], g[0] - g[1]), (g[0] + g[1], X)): rail(A, (a, 0, -.12), (b, 0, -.12), w=.06)
    # a hand rail down each aisle, and the crush barriers between them
    for s in (-1, 1):
        for i in range(1, n - 1, 5):
            x = s * (g[0] + g[1] + .06); a, b = v3((x, -(i + 1) * R, -i - .5)), v3((x, -min(n, i + 4) * R, -min(n - 1, i + 3) - .5)); u = v3((0, 1, 0))
            A.beam(a + u, b + u, .05, col=STEEL, sides=6)
            for p in (a, b): A.beam(p, p + u, .05, col=STEEL)
    if barriers:
        for i in (4, 9, 14):
            for x in ((-20.5, -15.5), (-14, -11), (-6.2, -1.6), (1.6, 6.2), (11, 14), (15.5, 20.5)):
                rail(A, (x[0], -(i + 1) * R, -i - .9), (x[1], -(i + 1) * R, -i - .9), h=(1.05, .7), step=1.6, w=.06)
    # the front: a low wall, a rail with room for the cloths, and the platform the stand is led from
    yf = -n * R; zf = -n * D
    A.box(-X, X, y_pitch, yf + .35, zf - .22, zf, mat, sc(.95), skip='y-')
    for a, b in ((-X, -1.7), (1.7, X)): rail(A, (a, yf + .35, zf - .11), (b, yf + .35, zf - .11), h=(.85, .45), step=1.9, w=.055)
    py = yf + .62; A.box(-1.6, 1.6, py - .14, py, zf - 1.75, zf - .1, mat, sc(1.05), dens=1.6)
    for x in (-1.5, 1.5):
        A.beam((x, y_pitch, zf - 1.6), (x, py - .1, zf - 1.6), .1, col=(.45, .47, .5)); A.beam((x, y_pitch, zf - 1.6), (x, py - .1, zf - .2), .06, col=(.45, .47, .5))
    rail(A, (-1.55, py, zf - 1.7), (1.55, py, zf - 1.7), h=(.95, .5), step=1.5, w=.05)
    for s in (-1, 1):
        x = s * X; xa, xb = min(x, x + s * .3), max(x, x + s * .3)
        for i in range(n): A.box(xa, xb, y_pitch, -(i + 1) * R + sidewall, -(i + 1) * D, -i * D, mat, A.tint(.04, sc(.92)), skip='y-')
        A.box(xa, xb, y_pitch, sidewall, 0, o['walk'], mat, sc(.92), skip='y-')
    # the back wall of the walkway and the way in through it
    T, W, G = o['walk'], o['wall'], o['gateHalf']; hh = 3.1
    for s in (-1, 1):
        for a, b in ((G, 8), (8, 15.5), (15.5, X)):
            A.quad((s * a, 0, T), (s * b, 0, T), (s * b, back, T), (s * a, back, T), mat, A.tint(.05, sc(.9)), (0, 0, -1))
        A.quad((s * G, 0, T), (s * G, 0, W + 2), (s * G, hh, W + 2), (s * G, hh, T), mat, sc(.8), (-s, 0, 0))
    A.quad((-G, hh, T), (G, hh, T), (G, back, T), (-G, back, T), mat, base, (0, 0, -1))
    A.quad((-G, hh, T), (G, hh, T), (G, hh, W + 2), (-G, hh, W + 2), mat, sc(.7), (0, -1, 0))
    A.quad((-G, 0, T), (G, 0, T), (G, 0, W + 2), (-G, 0, W + 2), mat, sc(.75), (0, 1, 0))
    for z in (11, 14.5, 18): A.box(-.6, .6, hh - .1, hh - .03, z - .09, z + .09, 'lamp', (1, .96, .9))
    A.quad((-X, back, T), (X, back, T), (X, back, W + 2), (-X, back, W + 2), mat, sc(.85), (0, 1, 0), dens=.4)


def pitch_ground(A, field, x, z0, z1, mat, col=(1, 1, 1), y=-.12, cells=6, cx=0, grass=(.6, .78, .46), worn=.0):
    """the ground round the pitch, and the pitch: mown bands, its lines, two goals with their nets"""
    Y = -5.38 + field[1] + y; xs = np.linspace(cx - x, cx + x, cells + 1); zs = np.linspace(z0, z1, cells + 1)
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]): A.quad((a, Y, c), (b, Y, c), (b, Y, d), (a, Y, d), mat, A.tint(.03, col), (0, 1, 0), dens=.35)
    px, zt, zb, Y = field[0], -21 + field[2], -125 + field[2], Y + .09; n = 18
    for i in range(n):
        a, b = zt + (zb - zt) * i / n, zt + (zb - zt) * (i + 1) / n; k = 1.0 if i % 2 else .84
        for j in range(4):
            u, w = px - 36 + 18 * j, px - 18 + 18 * j; near = worn * (1 if j in (1, 2) else .3) * (1 if i in (0, 1, 8, 9, 16, 17) else .35); c = tuple(g * k * (1 - near) + m * near for g, m in zip(grass, (.62, .5, .36)))
            A.quad((u, Y, a), (w, Y, a), (w, Y, b), (u, Y, b), 'grass', A.tint(.04, c), (0, 1, 0), dens=.6)
    W = (.93, .94, .92); y1 = Y + .02
    def ln(x0, z0, x1, z1, w=.16):
        d = norm(v3((x1 - x0, 0, z1 - z0))); s = v3((-d[2], 0, d[0])) * w / 2; p, q = v3((x0, y1, z0)), v3((x1, y1, z1)); A.quad(p - s, q - s, q + s, p + s, 'metal', W, (0, 1, 0), flat=True, ghost=True)
    zm = (zt + zb) / 2; ln(px - 34, zt, px + 34, zt); ln(px - 34, zb, px + 34, zb); ln(px - 34, zt, px - 34, zb); ln(px + 34, zt, px + 34, zb); ln(px - 34, zm, px + 34, zm)
    arc = lambda cx, cz, r, t0, t1, k=24: [ln(cx + math.cos(t0 + (t1 - t0) * i / k) * r, cz + math.sin(t0 + (t1 - t0) * i / k) * r, cx + math.cos(t0 + (t1 - t0) * (i + 1) / k) * r, cz + math.sin(t0 + (t1 - t0) * (i + 1) / k) * r) for i in range(k)]
    arc(px, zm, 9.15, 0, 2 * math.pi, 32)
    for g, s in ((zt, -1), (zb, 1)):
        for hw, d in ((20.16, 16.5), (9.16, 5.5)): ln(px - hw, g, px - hw, g + s * d); ln(px + hw, g, px + hw, g + s * d); ln(px - hw, g + s * d, px + hw, g + s * d)
        arc(px, g + s * 11, 9.15, s * .925, s * (math.pi - .925), 12)
        for x0 in (-3.66, 3.66): A.beam((px + x0, Y, g), (px + x0, Y + 2.44, g), .12, col=(.95, .95, .95)); A.beam((px + x0, Y, g - s * 2), (px + x0, Y + 2.3, g - s * .9), .05, col=(.7, .7, .72))
        A.beam((px - 3.72, Y + 2.44, g), (px + 3.72, Y + 2.44, g), .12, col=(.95, .95, .95)); net = (.86, .87, .88)
        A.quad((px - 3.66, Y, g - s * 2), (px + 3.66, Y, g - s * 2), (px + 3.66, Y + 2.3, g - s * .9), (px - 3.66, Y + 2.3, g - s * .9), 'mesh', net, uv=[(0, 0), (7.3, 0), (7.3, 2.4), (0, 2.4)])
        for x0 in (-3.66, 3.66): A.quad((px + x0, Y, g), (px + x0, Y, g - s * 2), (px + x0, Y + 2.3, g - s * .9), (px + x0, Y + 2.44, g), 'mesh', net, uv=[(0, 0), (2, 0), (.9, 2.3), (0, 2.4)])
        A.quad((px - 3.66, Y + 2.44, g), (px + 3.66, Y + 2.44, g), (px + 3.66, Y + 2.3, g - s * .9), (px - 3.66, Y + 2.3, g - s * .9), 'mesh', net, uv=[(0, 0), (7.3, 0), (7.3, .9), (0, .9)])


def ring(R, breaks=(), nseg=7, step=9.0):
    """the closed line of a stand round the pitch: f(d) = its points d metres out from the front (the game's slots.ts walks the same line)"""
    cx, cz, hx, hz, r = R['cx'], R['cz'], R['hx'], R['hz'], R['r']; L = []; X, Z = hx - r, hz - r
    def straight(a, b, n, br=()):
        k = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / step)); ts = {i / k for i in range(k)}
        ts |= {t for w in br for t in [(w - a[0]) / ((b[0] - a[0]) or 1)] if 0 < t < 1}
        for t in sorted(ts): L.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, n))
    def arc(x, z, t0):
        for i in range(nseg): t = t0 - i / nseg * math.pi / 2; L.append((x, z, r, (math.cos(t), math.sin(t))))
    straight((cx - X, cz + hz), (cx + X, cz + hz), (0, 1), breaks); arc(cx + X, cz + Z, math.pi / 2)
    straight((cx + hx, cz + Z), (cx + hx, cz - Z), (1, 0)); arc(cx + X, cz - Z, 0)
    straight((cx + X, cz - hz), (cx - X, cz - hz), (0, -1)); arc(cx - X, cz - Z, -math.pi / 2)
    straight((cx - hx, cz - Z), (cx - hx, cz + Z), (-1, 0)); arc(cx - X, cz + Z, math.pi)
    return lambda d: [(x + n[0] * (q + d), z + n[1] * (q + d)) for x, z, q, n in L]


def sweep(A, f, d0, y0, d1, y1, mat, col, face, skip=None, tint=.04, **k):
    """one band between two offsets; face 'up' | 'in' | 'down' | 'out'"""
    a, b = f(d0), f(d1); n = len(a); m = f((d0 + d1) / 2); inn = f(-5)
    for i in range(n):
        j = (i + 1) % n
        if skip and skip((m[i][0] + m[j][0]) / 2, (m[i][1] + m[j][1]) / 2): continue
        o = v3((inn[i][0] - m[i][0], 0, inn[i][1] - m[i][1])); h = {'up': (0, 1, 0), 'down': (0, -1, 0), 'in': o, 'out': -o}[face]
        A.quad((a[i][0], y0, a[i][1]), (a[j][0], y0, a[j][1]), (b[j][0], y1, b[j][1]), (b[i][0], y1, b[i][1]), mat, A.tint(tint, col(i) if callable(col) else col), h, **k)


def tier(A, f, t, mat, col, skip=None, rise=None, dens=1.0, stairs=4):
    """one bank of steps all round, a paler stair every few bays"""
    cf = lambda i: tuple(min(1, c * (1.12 if i % stairs == 0 else 1)) for c in col)
    for r in range(t['rows']):
        d, y = t['d'] + r * t['depth'], t['y'] + r * t['riser']
        sweep(A, f, d, y, d + t['depth'], y, mat, cf, 'up', skip, dens=dens)
        sweep(A, f, d + t['depth'], y, d + t['depth'], y + t['riser'], rise or mat, tuple(c * .86 for c in col), 'in', skip, dens=dens)


def bank(A, s, mat, col, dens=.5):
    """a straight home stand of the plan (quarter): `face` is the way its people look"""
    ax, sg = s['face'][0], 1 if s['face'][1] == '+' else -1; n = max(1, round((s['to'] - s['from']) / 7)); us = np.linspace(s['from'], s['to'], n + 1)
    P = (lambda u, y, w: (w, y, u)) if ax == 'x' else (lambda u, y, w: (u, y, w)); F = (sg, 0, 0) if ax == 'x' else (0, 0, sg)
    for r in range(s['rows']):
        w0, w1, y = s['at'] - sg * r * s['depth'], s['at'] - sg * (r + 1) * s['depth'], s['y'] + r * s['riser']
        for a, b in zip(us, us[1:]):
            t = A.tint(.05, col)
            A.quad(P(a, y, w0), P(b, y, w0), P(b, y, w1), P(a, y, w1), mat, t, (0, 1, 0), dens=dens)
            A.quad(P(a, y - (s['riser'] if r else 1.0), w0), P(b, y - (s['riser'] if r else 1.0), w0), P(b, y, w0), P(a, y, w0), mat, tuple(c * .85 for c in t), F, dens=dens)
    return s['at'] - sg * s['rows'] * s['depth'], s['y'] + s['rows'] * s['riser']


def windows(A, x0, x1, y0, z, floors, fh, face, col, lit=.35, wide=1.15, tall=1.35, gap=2.3, shutters=True, balcony=0.0, axis='x', detail=True):
    """rows of windows on a wall at `z` (axis x) looking `face` (+1/-1); some lit, some shuttered, some with a balcony"""
    R = A.rnd; n = max(1, int((x1 - x0) / gap)); g = (x1 - x0) / n
    P = (lambda u, y, w: (u, y, w)) if axis == 'x' else (lambda u, y, w: (w, y, u)); F = (0, 0, face) if axis == 'x' else (face, 0, 0)
    def slab(u0, u1, ya, yb, o0, o1, mat, c, **k):
        a, b = sorted((z + face * o0, z + face * o1))
        if axis == 'x': A.box(u0, u1, ya, yb, a, b, mat, c, **k)
        else: A.box(a, b, ya, yb, u0, u1, mat, c, **k)
    for fl in range(floors):
        for i in range(n):
            c = x0 + (i + .5) * g; ya = y0 + fl * fh + 1.0; yb = ya + tall; on = R.random() < lit; w = wide / 2
            bal = R.random() < balcony and fl > 0
            if bal: ya -= .95
            q = [P(c - w, ya, z + face * .02), P(c + w, ya, z + face * .02), P(c + w, yb, z + face * .02), P(c - w, yb, z + face * .02)]
            # a lit room is never one flat colour: brighter low down by the lamp, a curtain's shade to one side, some rooms dimmer or cooler
            k = R.uniform(.5, 1.0); warm = R.choice(((1, .80, .56), (1, .86, .68), (.96, .92, .84), (1, .76, .52))); e = R.uniform(.55, 1); lo = lambda m: tuple(min(1, v * k * m) for v in warm)
            A.quad(*q, 'glow' if on else 'glass', [lo(e), lo(1), lo(.62), lo(.62 * e)] if on else [(.10, .13, .17), (.12, .15, .2), (.24, .27, .33), (.2, .23, .28)], F if on else None)
            slab(c - w - .08, c + w + .08, yb, yb + .1, 0, .09, 'plaster', col, flat=True, detail=detail)
            slab(c - w - .08, c + w + .08, ya - .1, ya, 0, .14, 'plaster', (.8, .78, .74), flat=True, detail=detail)
            slab(c - .03, c + .03, ya, yb, .02, .05, 'metal', (.75, .74, .7), flat=True, detail=detail)
            if shutters and R.random() < .6:
                h = R.choice((.3, .55, .8)) * tall; slab(c - w, c + w, yb - h, yb, .03, .07, 'corrugated', R.choice(((.72, .7, .64), (.5, .56, .52), (.62, .54, .46))), flat=True)
            if bal:
                slab(c - w - .5, c + w + .5, ya - .16, ya, 0, 1.15, 'plaster', tuple(k * .95 for k in col))
                a, b = c - w - .45, c + w + .45; o = 1.1; ir = (.3, .31, .33)
                for k in (1.0, .1): A.beam(P(a, ya + k, z + face * o), P(b, ya + k, z + face * o), .04, col=ir)
                for m in range(int((b - a) / .22) + 1): u = a + m * .22; A.beam(P(u, ya, z + face * o), P(u, ya + 1, z + face * o), .02, col=ir, detail=True)
                for u in (a, b): A.beam(P(u, ya + 1, z), P(u, ya + 1, z + face * o), .04, col=ir)
                if R.random() < .55:
                    for m in range(R.randint(3, 6)):
                        u = a + .15 + m * .3; hh = .5 + R.random() * .35; cc = R.choice(((.86, .85, .82), (.4, .48, .62), (.62, .6, .58), (.75, .74, .78), (.35, .36, .4))); w1 = z + face * (o + .05)
                        A.quad(P(u, ya + 1.0 - hh, w1), P(u + .27, ya + 1.0 - hh, w1), P(u + .27, ya + 1.02, w1), P(u, ya + 1.02, w1), 'plaster', cc, F, flat=True)
            elif R.random() < .3: slab(c + w - .1, c + w + .75, ya - .75, ya - .25, 0, .34, 'metal', (.8, .8, .78), flat=True)


DOORS = ((.20, .30, .27), (.33, .17, .13), (.17, .22, .34), (.30, .25, .20))
SLATS = ((.80, .78, .72), (.38, .50, .42), (.36, .46, .56), (.66, .60, .52), (.86, .86, .84))


def facade(A, x0, x1, y0, z, floors, fh, face, col, lit=.35, wide=1.15, tall=1.35, gap=2.35, balcony=0.0, axis='x', dens=1.0, door=False, deep=.2, top=.3, street=False, shutters=.72, plinth=True):
    """a wall with real openings: piers, reveals, a sill that sticks out, a frame, a slatted shutter part of the way down, balconies, one door at street height"""
    R = A.rnd; u0, u1 = x0 + .35, x1 - .35; n = max(1, int((u1 - u0) / gap)); g = (u1 - u0) / n; dcol = R.randrange(n) if door else -1; slat = R.choice(SLATS)
    P = (lambda u, y, o: (u, y, z + face * o)) if axis == 'x' else (lambda u, y, o: (z + face * o, y, u)); F = (0, 0, face) if axis == 'x' else (face, 0, 0); U = (1, 0, 0) if axis == 'x' else (0, 0, 1); neg = lambda v: tuple(-c for c in v)
    turn = {(0, 0, 1): 0, (0, 0, -1): math.pi, (1, 0, 0): math.pi / 2, (-1, 0, 0): -math.pi / 2}[F]
    def wall(a, b, ya, yb, foot=False):
        """a piece of the wall; at the foot of the house the plinth's darker paint stops at 70 cm"""
        if b - a < .01 or yb - ya < .01: return
        for lo, hi, k in (((ya, min(yb, y0 + .7), .74), (max(ya, y0 + .7), yb, 1.0)) if foot else ((ya, yb, 1.0),)):
            if hi - lo > .01: A.quad(P(a, lo, 0), P(b, lo, 0), P(b, hi, 0), P(a, hi, 0), 'plaster', A.tint(.025, tuple(c * k for c in col)), F, dens=dens)
    def slab(a, b, ya, yb, o0, o1, mat, c, **k):
        p, q = P(a, ya, o0), P(b, yb, o1); A.box(min(p[0], q[0]), max(p[0], q[0]), ya, yb, min(p[2], q[2]), max(p[2], q[2]), mat, c, **k)
    wall(x0, x1, y0 + floors * fh, y0 + floors * fh + top)
    for fl in range(floors):
        yf = y0 + fl * fh; at = x0
        for i in range(n):
            c = u0 + (i + .5) * g; w = wide / 2; isdoor = fl == 0 and i == dcol; bal = not isdoor and fl > 0 and R.random() < balcony; small = not isdoor and not bal and plinth and R.random() < .14
            if isdoor: w = .5; ya, yb = yf + .14, yf + 2.25
            elif small: w = .34; ya, yb = yf + 1.45, yf + 2.2
            else: ya, yb = yf + (.05 if bal else 1.0), yf + 1.0 + tall
            a, b = c - w, c + w; foot = plinth and fl == 0; wall(at, a, yf, yf + fh, foot); wall(a, b, yf, ya, foot); wall(a, b, yb, yf + fh); at = b
            sh = tuple(v * .92 for v in col)
            A.quad(P(a, ya, 0), P(a, ya, -deep), P(a, yb, -deep), P(a, yb, 0), 'plaster', sh, U, dens=dens); A.quad(P(b, ya, 0), P(b, ya, -deep), P(b, yb, -deep), P(b, yb, 0), 'plaster', sh, neg(U), dens=dens)
            A.quad(P(a, yb, 0), P(b, yb, 0), P(b, yb, -deep), P(a, yb, -deep), 'plaster', sh, (0, -1, 0), dens=dens); A.quad(P(a, ya, 0), P(b, ya, 0), P(b, ya, -deep), P(a, ya, -deep), 'concrete', (.8, .78, .75), (0, 1, 0), dens=dens)
            if isdoor:
                dc = R.choice(DOORS); A.quad(P(a, ya, -deep + .02), P(b, ya, -deep + .02), P(b, yb, -deep + .02), P(a, yb, -deep + .02), 'metal', dc, F, dens=dens)
                for lo, hi in ((.18, .95), (1.1, 1.95)):
                    for s0, s1 in ((-.4, -.05), (.05, .4)): slab(c + s0, c + s1, ya + lo, ya + hi, -deep + .02, -deep + .045, 'metal', tuple(v * 1.25 for v in dc), flat=True, detail=True)
                slab(c + .36, c + .42, ya + .98, ya + 1.12, -deep + .03, -deep + .1, 'metal', (.8, .78, .7), flat=True); slab(a - .12, b + .12, yf, yf + .14, 0, .42, 'concrete', (.82, .8, .77), dens=dens, skip='y-')
                slab(a - .3, b + .3, yb + .12, yb + .22, 0, .62, 'concrete', (.8, .78, .75), dens=dens)
                if street: A.spot('utility-box', *P(a - .38, yf + 1.15, .1), turn, .42, .55, .2)
                continue
            on = R.random() < lit; k = R.uniform(.5, 1.0); warm = R.choice(((1, .80, .56), (1, .86, .68), (.96, .92, .84), (1, .76, .52))); e = R.uniform(.55, 1); lo = lambda m: tuple(min(1, v * k * m) for v in warm)
            A.quad(P(a, ya, -deep), P(b, ya, -deep), P(b, yb, -deep), P(a, yb, -deep), 'glow' if on else 'glass', [lo(e), lo(1), lo(.62), lo(.62 * e)] if on else [(.10, .13, .17), (.12, .15, .2), (.24, .27, .33), (.2, .23, .28)], None if on else F)
            fr = (.84, .83, .8) if R.random() < .6 else (.5, .36, .26)
            for s0, s1 in (((a, a + .055), (c - .035, c + .035), (b - .055, b)) if not small else ((a, a + .05), (b - .05, b))): slab(s0, s1, ya, yb, -deep, -deep + .06, 'metal', fr, flat=True, skip='y-y+', detail=not street)
            slab(a, b, ya, ya + .06, -deep, -deep + .06, 'metal', fr, flat=True, detail=True)
            if not bal: slab(a - .07, b + .07, ya - .07, ya, -.02, .09, 'concrete', (.84, .82, .78), flat=True, detail=not street)
            if not small and R.random() < shutters:
                h = R.choice((.22, .4, .62, .85, 1.0)) * (yb - ya); sc = slat if R.random() < .75 else R.choice(SLATS); A.quad(P(a, yb - h, -.09), P(b, yb - h, -.09), P(b, yb, -.09), P(a, yb, -.09), 'shutter', sc, F, dens=dens); slab(a, b, yb - h - .05, yb - h, -.11, -.07, 'metal', tuple(v * .8 for v in sc), flat=True, detail=not street, skip='z+' if face < 0 else 'z-')
            if plinth and small and fl == 0 or (fl == 0 and street and R.random() < .5):
                for m in range(int((b - a) / .13) + 1): A.beam(P(a + .03 + m * .13, ya, -.03), P(a + .03 + m * .13, yb, -.03), .02, col=(.2, .21, .22), detail=not street)  # bars on the ground floor
            if bal:
                solid = R.random() < .4; slab(a - .55, b + .55, yf - .12, yf + .04, 0, 1.15, 'concrete', tuple(v * .92 for v in col), dens=dens); p, q = a - .5, b + .5; o = 1.09; ir = R.choice(((.24, .26, .28), (.2, .3, .28), (.7, .69, .66)))
                if solid: slab(p, q, yf + .04, yf + .85, o - .06, o + .04, 'plaster', col, dens=dens, skip='y-'); A.beam(P(p, yf + 1.02, o), P(q, yf + 1.02, o), .04, col=ir)
                else:
                    for kk in (1.0, .1): A.beam(P(p, yf + kk, o), P(q, yf + kk, o), .04, col=ir)
                    for m in range(int((q - p) / .16) + 1): u = p + m * .16; A.beam(P(u, yf + .04, o), P(u, yf + 1, o), .018, col=ir, detail=not street)
                for u in (p, q): A.beam(P(u, yf + 1, 0), P(u, yf + 1, o), .04, col=ir, detail=not street); A.beam(P(u, yf + .04, o), P(u, yf + 1.02, o), .035, col=ir)
                if R.random() < .6:
                    for m in range(R.randint(3, 6)):
                        u = p + .12 + m * .32; hh = .5 + R.random() * .4; cc = R.choice(((.86, .85, .82), (.36, .46, .62), (.62, .6, .58), (.70, .30, .30), (.30, .32, .38), (.80, .80, .84))); ws = R.uniform(.22, .3)
                        A.quad(P(u, yf + 1.03 - hh, o + .06), P(u + ws, yf + 1.03 - hh - .03, o + .09), P(u + ws, yf + 1.03, o + .03), P(u, yf + 1.03, o + .03), 'plaster', cc, F, dens=dens)
                if street and R.random() < .3: A.spot('~theirs', *P(c, yf + .04, .62), turn, 1, 1, 1)
                if street and R.random() < .6: A.spot('potted-plant-2', *P(R.choice((p + .3, q - .3)), yf + .04, .85), turn + R.uniform(-1, 1), .45, .6, .45)
            elif plinth and not small and R.random() < .34:
                ax = c + g / 2
                if street: A.spot('aircon', *P(ax, ya - .55, .2), turn, .82, .58, .36)
                else: slab(ax - .4, ax + .4, ya - .55, ya, 0, .34, 'metal', (.8, .8, .78), flat=True)
                A.beam(P(ax + .3, ya - .5, .05), P(ax + .3, yf, .05), .03, col=(.72, .72, .7), detail=True)
        wall(at, x1, yf, yf + fh, plinth and fl == 0)
    A.beam(P(x1 - .16, y0, .06), P(x1 - .16, y0 + floors * fh + .2, .06), .1, col=(.62, .6, .57), sides=6, detail=not street)
    for fl in range(floors): slab(x1 - .23, x1 - .09, y0 + fl * fh + 1.6, y0 + fl * fh + 1.65, 0, .13, 'metal', (.4, .4, .4), flat=True, detail=True)


def house(A, x0, x1, z0, z1, y0, floors, col, faces=('z-',), fh=3.0, roofstuff=True, lit=.35, balcony=.3, mat='plaster', dens=.5, skip='y-', deep=False, door=False, street=False):
    """a plain walk-up of the quarter: render, windows, balconies, a flat roof with its tanks and aerials"""
    R = A.rnd; h = floors * fh + .3; y1 = y0 + h; p = .22
    A.box(x0, x1, y0, y1, z0, z1, mat, col, skip=skip + (''.join(faces) if deep else ''), dens=dens)
    for a in ((x0, x1, z0, z0 + p), (x0, x1, z1 - p, z1), (x0, x0 + p, z0 + p, z1 - p), (x1 - p, x1, z0 + p, z1 - p)): A.box(a[0], a[1], y1, y1 + .75, a[2], a[3], mat, tuple(c * .95 for c in col), skip='y-', dens=dens * .7)
    if not deep: A.box(x0 - .03, x1 + .03, y0, y0 + .7, z0 - .03, z1 + .03, mat, tuple(c * .72 for c in col), skip='y-y+', dens=dens)
    for f in faces:
        s = 1 if f[1] == '+' else -1
        if deep:
            z = f[0] == 'z'; facade(A, x0 if z else z0, x1 if z else z1, y0, (z1 if s > 0 else z0) if z else (x1 if s > 0 else x0), floors, fh, s, col, lit, balcony=balcony, axis='x' if z else 'z', dens=dens, door=door and f == faces[0], street=street); continue
        if f[0] == 'z': windows(A, x0 + .4, x1 - .4, y0, z1 if s > 0 else z0, floors, fh, s, col, lit, balcony=balcony)
        else: windows(A, z0 + .4, z1 - .4, y0, x1 if s > 0 else x0, floors, fh, s, col, lit, balcony=balcony, axis='z')
    if roofstuff:
        for _ in range(max(1, int((x1 - x0) * (z1 - z0) / 34))):
            x, z = R.uniform(x0 + 1, x1 - 1), R.uniform(z0 + 1, z1 - 1); A.box(x - .5, x + .5, y1 + .9, y1 + 1.9, z - .35, z + .35, 'metal', (.88, .88, .86), flat=True, skip='y-')
            for sx in (-.4, .4): A.beam((x + sx, y1, z), (x + sx, y1 + .9, z), .06, col=(.4, .4, .42), detail=not street)
        for _ in range(2):
            x, z = R.uniform(x0 + .6, x1 - .6), R.uniform(z0 + .6, z1 - .6); A.beam((x, y1, z), (x, y1 + 3, z), .045, col=(.35, .36, .38))
            for k in (2.2, 2.6, 2.95): A.beam((x - .55, y1 + k, z), (x + .55, y1 + k, z), .025, col=(.35, .36, .38), detail=True)


def cable(A, a, b, sag=.8, n=7, w=.03, col=(.1, .1, .12)):
    a, b = v3(a), v3(b); pts = [a + (b - a) * t - v3((0, sag * 4 * t * (1 - t), 0)) for t in [i / n for i in range(n + 1)]]
    for p, q in zip(pts, pts[1:]): A.beam(p, q, w, col=col)


def bunting(A, a, b, side, sag=.7, n=22, size=.3):
    """small flags on a line from wall to wall"""
    a, b = v3(a), v3(b); at = lambda t: a + (b - a) * t - v3((0, 4 * sag * t * (1 - t), 0)); cable(A, a, b, sag, 7, .018)
    u = norm(v3(((b - a)[0], 0, (b - a)[2])))
    for i in range(n):
        p = at((i + .5) / n); q = p + u * size * .8; dn = v3((0, -size, 0)); k = i % 2; e = .02 if k else .52
        A.quad(p, p + dn + u * size * .12, q + dn - u * size * .12, q, side, (.9, .9, .9), None, uv=[(e, .3), (e, .2), (e + .02, .2), (e + .02, .3)] if 0 else [(.13 * k + .04, .5), (.13 * k + .04, .42), (.13 * k + .08, .42), (.13 * k + .08, .5)])


def scarf_table(A, x, z, face, side):
    """a seller's table: a cloth over it, folded goods, a rail of scarves over his head (face: the way it looks along x)"""
    A.box(x - .42, x + .42, .7, .76, z - 1.1, z + 1.1, 'metal', (.7, .68, .64)); X = x + face * .43
    A.cloth((X, .75, z - 1.12), (X, .12, z - 1.12), (X, .12, z + 1.12), (X, .75, z + 1.12), side, 0)
    for zz in (z - 1.12, z + 1.12): A.beam((x - face * .4, 0, zz), (x - face * .4, 2.25, zz), .05, col=(.45, .46, .48))
    A.beam((x - face * .4, 2.22, z - 1.15), (x - face * .4, 2.22, z + 1.15), .04, col=(.45, .46, .48)); X = x - face * .38
    for i in range(9):
        zz = z - 1.02 + i * .235; h = .95 + A.rnd.random() * .15; A.cloth((X, 2.24, zz), (X, 2.24 - h, zz), (X + face * .01, 2.24 - h, zz + .17), (X, 2.24, zz + .17), side, (0, 2, 0, 1)[i % 4])
    for i in range(7): zz = z - .95 + i * .29; A.cloth((x - .1, .80, zz), (x + .28, .80, zz), (x + .28, .80, zz + .22), (x - .1, .80, zz + .22), side, i % 3)
    for i in range(3): A.box(x - .34, x - .04, .76, .84 + .05 * i, z - .9 + i * .62, z - .5 + i * .62, 'metal', ((.86, .85, .82), (.3, .32, .38), (.6, .6, .62))[i], flat=True)
    A.cast(x - .4, x + .4, 0, .76, z - 1.1, z + 1.1); A.spot('!solid', x, 0, z, 0, 1.25, 1, 1)
    A.spot('~' + side, x - face * .95, 0, z + .2, math.pi / 2 * face, 1, 1, 1)


def flagpole(A, x, z, y, h, side, k=0, w=2.4):
    A.beam((x, y, z), (x, y + h, z), .09, col=(.78, .79, .8), sides=6); A.box(x - .25, x + .25, y, y + .3, z - .25, z + .25, 'concrete', (.8, .8, .78), skip='y-')
    A.cloth((x + .06, y + h - .1, z), (x + .06, y + h - w * .62, z), (x + w * .9, y + h - w * .74, z + .3), (x + w * .9, y + h - .25, z + .3), side, k)


def litter(A, spots, n, near=.25):
    """what is left on the ground: cups, a leaflet, the shells of sunflower seeds"""
    R = A.rnd
    for _ in range(n):
        x, y, z = spots(); t = R.random()
        if t < .72:  # shells, a small heap where somebody stood
            for _ in range(9):
                a, b = x + R.gauss(0, near), z + R.uniform(-.2, .2); r = R.uniform(0, 3); c, s = math.cos(r) * .012, math.sin(r) * .012; k = R.choice(((.16, .15, .14), (.72, .68, .6), (.5, .46, .4)))
                A.quad((a - c - s * .5, y + .006, b - s + c * .5), (a + c - s * .5, y + .006, b + s + c * .5), (a + c + s * .5, y + .006, b + s - c * .5), (a - c + s * .5, y + .006, b - s - c * .5), 'metal', k, (0, 1, 0), flat=True, ghost=True, detail=_ % 3 > 0)
        elif t < .88: A.beam((x, y + .035, z), (x + .09, y + .035, z + R.uniform(-.05, .05)), .06, col=(.9, .89, .86), sides=6)
        else: r = R.uniform(0, 3); c, s = math.cos(r) * .1, math.sin(r) * .1; A.quad((x - c, y + .008, z - s), (x - s, y + .008, z + c), (x + c, y + .012, z + s), (x + s, y + .008, z - c), 'metal', (.86, .85, .8), (0, 1, 0), flat=True, ghost=True)


def on_steps(A):
    """a place on our own steps or the walkway, off the aisles' middle"""
    def at():
        R = A.rnd; x = R.uniform(-22, 22)
        if R.random() < .3: return x, 0, R.uniform(.5, 8)
        r = R.randrange(18); return x, -(r + 1) * .26, -r - R.uniform(.15, .85)
    return at
