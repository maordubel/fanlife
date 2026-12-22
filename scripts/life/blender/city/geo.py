"""
LIFE · the city kit's pieces, as plain geometry (no Blender needed): bays of a front (one window wide, one storey high), what
hangs on them, what stands on the roofs, the street's trees. Every piece in two levels: 0 near, 1 down the street.

What stood on these streets, looked up before it was laid (22.12.2026), and what it became here:
- closing the balcony in began in Israel in the late fifties and swept the sixties and seventies (from the book "Balconies: Past,
  Present, Future", ynet.co.il/architecture/article/byldwdtpd; glass or plastic slats: jpost.com, "The balcony"): t_enc, t_roll
- one house in twenty had a sun boiler in 1967, the law of 1980 put one on every new house (en.wikipedia.org/wiki/Solar_power_in_Israel;
  solarthermalworld.org/news/israel-front-runner-solar-building-code-strong-impact-market): r_solar, by the year (cityFronts.ts)
- Jerusalem Boulevard, laid in 1915, was the cafes' and cinemas' street of Jaffa (calcalist.co.il/local/articles/0,7340,L-3660268,00.html;
  timeout.co.il, "a hundred years of culture"): shops under the flats, cinema bills on the walls (d_bills)
- Athens: concrete flats with stepped balconies, built for a share of the flats from the fifties to the late seventies, shops on the
  ground floor (bloomberg.com/news/features/2020-07-15/the-design-history-of-athens-iconic-apartments; goethe.de/ins/gr/en/kul/kue/apa.html;
  tanea.gr, 27.7.2020): a_*, s_kafeneio, s_fournos
No source was found for the colours of the awnings or the marble of the doors: those are drawn from the reference pictures.

Frame of a piece: x along the wall (centred), y up from its floor, z out to the street, the wall's face at z = 0. Metres.
A vertex carries: position, normal, uv, and what it is made of (`kind`):
  0 wall   the plaster; uv is metres on the wall, the shader lays the two plaster maps (tiles.py) and the peeling between them
  1 trim   the trim atlas; `paint` = how much of the building's paint colours it (times the atlas's own paint mask)
  2 glass  the trim atlas, lit from inside in the evening
  3 leaf   the cut-out atlas (a second material: alpha, both sides)
"""
import math, random
import regions as R

H, W, WW = 3.1, 3.4, 6.8
V = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def nrm(a, b, c):
    u = [b[i] - a[i] for i in range(3)]; v = [c[i] - a[i] for i in range(3)]
    n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); l = math.sqrt(sum(k * k for k in n)) or 1
    return tuple(k / l for k in n)


class Piece:
    def __init__(s, name, lod, w=W, h=H, stack=False, side=False):
        s.name, s.lod, s.w, s.h, s.stack, s.side = name, lod, w, h, stack, side   # stack: the same piece stands above and below it; side: beside it
        s.v = {'kit': [], 'leaf': []}; s.f = {'kit': [], 'leaf': []}; s.T = None

    # --- transforms: a stack of one is enough (a shutter's swing, a fallen branch)
    def at(s, fn): s.T = fn; return s

    def vert(s, m, p, n, uv, kind, paint):
        s.v[m].append((p, n, uv, kind, paint)); return len(s.v[m]) - 1

    def poly(s, pts, uvs, kind, paint=0.0, ns=None):
        if s.T: pts = [s.T(p) for p in pts]
        m = 'leaf' if kind == 3 else 'kit'; n = nrm(*pts[:3]); i = [s.vert(m, p, ns[k] if ns else n, uvs[k], kind, paint) for k, p in enumerate(pts)]
        for k in range(1, len(pts) - 1): s.f[m].append((i[0], i[k], i[k + 1]))

    # --- atlas addresses
    @staticmethod
    def reg(name, crop=(0, 0, 1, 1), leaf=False):
        x, y, w, h = (R.RL if leaf else R.RT)[name]; S = R.LEAF if leaf else R.SIZE
        return ((x + w * crop[0]) / S, (y + h * crop[1]) / S, (x + w * crop[2]) / S, (y + h * crop[3]) / S)

    def crop(s, name, a, b):
        """a piece of a region as big as the face (or all of it, stretched, when the face is bigger), at a place of its own"""
        _, _, w, h = R.RT[name]; fa, fb = min(1, a / w), min(1, b / h); r = random.Random(len(s.v['kit']) * 7 + 3); u, v = r.random() * (1 - fa), r.random() * (1 - fb)
        return s.reg(name, (u, v, u + fa, v + fb))

    def quad(s, a, b, c, d, tex, paint=0.0, kind=None, crop=None, leaf=False, ns=None):
        """a, b, c, d anticlockwise seen from the front, a at the picture's bottom left. tex None: the wall"""
        la, lb = math.dist(a, b), math.dist(b, c)
        if tex is None:
            # metres on the wall, continuous with the front: along x (or z on a return) and up
            ax = 0 if abs(b[0] - a[0]) >= abs(b[2] - a[2]) else 2; f = lambda p: (p[ax] if ax == 0 else p[0] + p[2], p[1] if abs(nrm(a, b, c)[1]) < .7 else p[2]); return s.poly([a, b, c, d], [f(p) for p in (a, b, c, d)], 0, 1.0, ns)
        q = s.reg(tex, crop or (0, 0, 1, 1), leaf) if (crop or leaf or tex in PICTURE) else s.crop(tex, la, lb)
        s.poly([a, b, c, d], [(q[0], q[1]), (q[2], q[1]), (q[2], q[3]), (q[0], q[3])], 3 if leaf else (1 if kind is None else kind), paint, ns)

    def box(s, x0, x1, y0, y1, z0, z1, tex, paint=0.0, skip='b', ch=0.0):
        """skip: faces left out (f b l r t u); ch: the front's edges cut so they catch the light"""
        F = lambda *p, **k: s.quad(*p, tex, paint, **k)
        if ch and s.lod == 0:
            zf, ya, yb = z1 - ch, y0 + ch, y1 - ch
            F((x0, ya, z1), (x1, ya, z1), (x1, yb, z1), (x0, yb, z1)); F((x0, yb, z1), (x1, yb, z1), (x1, y1, zf), (x0, y1, zf)); F((x0, y0, zf), (x1, y0, zf), (x1, ya, z1), (x0, ya, z1)); z1_ = zf
        else:
            z1_ = z1
            if 'f' not in skip: F((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))
        if 'b' not in skip: F((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0))
        if 'l' not in skip: F((x0, y0, z0), (x0, y0, z1_), (x0, y1, z1_), (x0, y1, z0))
        if 'r' not in skip: F((x1, y0, z1_), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1_))
        if 't' not in skip: F((x0, y1, z1_), (x1, y1, z1_), (x1, y1, z0), (x0, y1, z0))
        if 'u' not in skip: F((x0, y0, z0), (x1, y0, z0), (x1, y0, z1_), (x0, y0, z1_))

    def tube(s, pts, r, tex, sides=6, paint=1.0, r1=None, leaf=False, vlen=None, caps=False):
        """a round bar along points; its picture runs up it"""
        n = len(pts); q = s.reg(tex, leaf=leaf); kind = 3 if leaf else 1; m = 'leaf' if leaf else 'kit'; rings = []; run = 0
        L = sum(math.dist(pts[i], pts[i + 1]) for i in range(n - 1)) or 1; ref = None
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]; d = [b[k] - a[k] for k in range(3)]; l = math.sqrt(sum(k * k for k in d)) or 1; d = [k / l for k in d]
            up = ref or ((0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); x = (up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]); l = math.sqrt(sum(k * k for k in x)) or 1; x = [k / l for k in x]
            y = (d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]); ref = y if False else ref
            if i: run += math.dist(pts[i - 1], p)
            rr = r + ((r1 if r1 is not None else r) - r) * run / L; ring = []; v = q[1] + (q[3] - q[1]) * ((run / vlen) % 1.0001 if vlen else run / L)
            for k in range(sides + 1):
                t = 2 * math.pi * k / sides; nn = tuple(math.cos(t) * x[j] + math.sin(t) * y[j] for j in range(3)); ring.append(s.vert(m, tuple(p[j] + nn[j] * rr for j in range(3)), nn, (q[0] + (q[2] - q[0]) * k / sides, v), kind, paint))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for k in range(sides): s.f[m] += [(a[k], a[k + 1], b[k + 1]), (a[k], b[k + 1], b[k])]
        if caps:
            for ring in (rings[0][::-1], rings[-1]):
                for k in range(1, sides - 1): s.f[m].append((ring[0], ring[k], ring[k + 1]))

    # --- a wall with holes, and what is in them
    def wall(s, holes=(), w=None, y0=0.0, y1=None, z=0.0, x0=None, x1=None):
        w = w or s.w; y1 = s.h if y1 is None else y1; x0 = -w / 2 if x0 is None else x0; x1 = w / 2 if x1 is None else x1
        xs = sorted({x0, x1, *[v for h in holes for v in (h[0], h[1])]}); ys = sorted({y0, y1, *[v for h in holes for v in (h[2], h[3])]})
        xs = [v for v in xs if x0 <= v <= x1]; ys = [v for v in ys if y0 <= v <= y1]
        inh = lambda x, y: any(h[0] < x < h[1] and h[2] < y < h[3] for h in holes)
        # columns merged up where nothing cuts them
        for a, b in zip(xs, xs[1:]):
            run = None
            for c, d in zip(ys, ys[1:]):
                if inh((a + b) / 2, (c + d) / 2):
                    if run: s.quad((a, run[0], z), (b, run[0], z), (b, run[1], z), (a, run[1], z), None); run = None
                else: run = (run[0], d) if run else (c, d)
            if run: s.quad((a, run[0], z), (b, run[0], z), (b, run[1], z), (a, run[1], z), None)

    def reveal(s, h, d, skip=''):
        x0, x1, y0, y1 = h
        if 'l' not in skip: s.quad((x0, y0, 0), (x0, y0, -d), (x0, y1, -d), (x0, y1, 0), None)
        if 'r' not in skip: s.quad((x1, y0, -d), (x1, y0, 0), (x1, y1, 0), (x1, y1, -d), None)
        if 't' not in skip: s.quad((x0, y1, -d), (x1, y1, -d), (x1, y1, 0), (x0, y1, 0), None)
        if 'u' not in skip: s.quad((x0, y0, 0), (x1, y0, 0), (x1, y0, -d), (x0, y0, -d), None)

    def pane(s, h, d, tex, frame=.05, mull=True, crop=None):
        x0, x1, y0, y1 = h; s.quad((x0, y0, -d), (x1, y0, -d), (x1, y1, -d), (x0, y1, -d), tex, 1.0, 2, crop)
        if s.lod or not frame: return
        z0, z1 = -d, -d + .055
        for b in ((x0, x0 + frame, y0, y1), (x1 - frame, x1, y0, y1), (x0 + frame, x1 - frame, y1 - frame, y1), (x0 + frame, x1 - frame, y0, y0 + frame)): s.box(*b, z0, z1, 'woodP', 1.0, 'b')
        if mull: s.box((x0 + x1) / 2 - .035, (x0 + x1) / 2 + .035, y0 + frame, y1 - frame, z0, z1 + .008, 'woodP', 1.0, 'btu')

    def sill(s, h, out=.08, tex='stone'):
        s.box(h[0] - .07, h[1] + .07, h[2] - .055, h[2], -.02, out, tex, 0, 'b', .012)
        if s.lod == 0: s.quad((h[0], h[2] + .002, -.02), (h[1], h[2] + .002, -.02), (h[1], h[2] + .002, -.2), (h[0], h[2] + .002, -.2), tex)

    def leaf(s, x, y0, y1, w, side, ang, tex, z=.05):
        """one louvred leaf on its hinge at x: side -1 the left leaf, +1 the right; ang 0 shut, 180 flat on the wall"""
        a = math.radians(ang); c, k = math.cos(a), math.sin(a)
        # local: u from the hinge across, y up, d toward the street when shut
        def T(p): u, y, d = p; return (x - side * u * c + side * d * k, y, z + u * k + d * c)
        s.at(T); d = .035; f = -1 if side > 0 else 1
        def face(u0, u1, a0, a1, dd, tx, crop=None, front=True):
            q = [(u0, a0, dd), (u1, a0, dd), (u1, a1, dd), (u0, a1, dd)]
            if (f < 0) == front: q = [q[1], q[0], q[3], q[2]]
            # wound by the outcome, not by the case: the mirrored leaf turns the other way
            s.quad(*q, tx, 1.0, None, crop)
        def solid(u0, u1, a0, a1, d0, d1):
            for fr, dd in ((True, d1), (False, d0)): face(u0, u1, a0, a1, dd, 'woodP', None, fr)
            for q in (((u0, a0, d0), (u0, a0, d1), (u0, a1, d1), (u0, a1, d0)), ((u1, a0, d1), (u1, a0, d0), (u1, a1, d0), (u1, a1, d1)), ((u0, a1, d1), (u1, a1, d1), (u1, a1, d0), (u0, a1, d0)), ((u0, a0, d0), (u1, a0, d0), (u1, a0, d1), (u0, a0, d1))):
                s.quad(*(q if f > 0 else (q[1], q[0], q[3], q[2])), 'woodP', 1.0)
        if s.lod:
            face(0, w, y0, y1, d, tex, (0, 0, 1, 1), True); face(0, w, y0, y1, 0, tex, (0, 0, 1, 1), False)
        else:
            st = .055; h = y1 - y0; mid = [y0 + h * .5] if h < 1.7 else [y0 + h * .36, y0 + h * .7]
            for b in ((0, st, y0, y1), (w - st, w, y0, y1), (st, w - st, y0, y0 + .085), (st, w - st, y1 - .07, y1), *[(st, w - st, m - .035, m + .035) for m in mid]): solid(*b, 0, d)
            edges = [y0 + .085, *[v for m in mid for v in (m - .035, m + .035)], y1 - .07]
            for a0, a1 in zip(edges[::2], edges[1::2]):
                n = max(1, round((a1 - a0) / .055)); p = (a1 - a0) / n
                for i in range(n):
                    lo, hi = a0 + p * i - .008, a0 + p * (i + 1)
                    q = [(st, lo, d * .92), (w - st, lo, d * .92), (w - st, hi, .006), (st, hi, .006)]
                    if f < 0: q = [q[1], q[0], q[3], q[2]]
                    s.quad(*q, 'woodP', 1.0); s.quad(q[1], q[0], q[3], q[2], 'woodP', .8)
        s.at(None)

    def shutters(s, h, a, b, tex='leafA'):
        w = (h[1] - h[0]) / 2 - .004
        if a is not None: s.leaf(h[0], h[2] + .01, h[3] - .01, w, -1, a, tex)
        if b is not None: s.leaf(h[1], h[2] + .01, h[3] - .01, w, 1, b, tex)

    def rail(s, x0, x1, z, h=.95, ends=(True, True), depth=None, y=0.0, pitch=.115, tex='metalD'):
        """an iron balcony rail along x at z, with its returns to the wall"""
        runs = [((x0, z), (x1, z))]
        if depth:
            if ends[0]: runs.append(((x0, z - depth), (x0, z)))
            if ends[1]: runs.append(((x1, z), (x1, z - depth)))
        for (ax, az), (bx, bz) in runs:
            L = math.dist((ax, az), (bx, bz)); dx, dz = (bx - ax) / L, (bz - az) / L; P = lambda t, yy: (ax + dx * t, y + yy, az + dz * t)
            if s.lod:
                n = max(1, round(L)); 
                for i in range(n): a, b = L * i / n, L * (i + 1) / n; s.quad(P(a, .06), P(b, .06), P(b, h), P(a, h), 'rail', leaf=True)
                continue
            n = max(2, round(L / pitch))
            for i in range(n + 1): r = .012 if i in (0, n) else .0075; s.tube([P(L * i / n, .0 if i in (0, n) else .09), P(L * i / n, h)], r, tex, 4)
            for yy, r in ((.09, .012), (h, .02)): s.tube([P(-.012, yy), P(L + .012, yy)], r, tex, 6 if r > .015 else 4)

    def slab(s, x0, x1, d, t=.16, edge='conc'):
        """a balcony's floor: terrazzo on top, its edge worn, plaster below"""
        s.quad((x0, 0, d), (x1, 0, d), (x1, 0, 0), (x0, 0, 0), 'floor', 0); s.quad((x0, -t, 0), (x1, -t, 0), (x1, -t, d - .05), (x0, -t, d - .05), None)
        c = .02
        s.quad((x0, -t, d), (x1, -t, d), (x1, -c, d), (x0, -c, d), edge); s.quad((x0, -c, d), (x1, -c, d), (x1, 0, d - c), (x0, 0, d - c), edge); s.quad((x0, -t, d - .05), (x1, -t, d - .05), (x1, -t, d), (x0, -t, d), edge)
        s.quad((x0, -t, 0), (x0, -t, d), (x0, 0, d), (x0, 0, 0), edge); s.quad((x1, -t, d), (x1, -t, 0), (x1, 0, 0), (x1, 0, d), edge)

    # --- green and cloth
    def card(s, c, w, h, yaw, tex, tilt=0.0, up=.35, sphere=None, crop=None, shade=1.0):
        """a leaf card standing on c, its light taken from a ball round `sphere` so a crown shades as one mass"""
        ca, sa = math.cos(yaw), math.sin(yaw); ct, st = math.cos(tilt), math.sin(tilt)
        P = lambda u, v: (c[0] + ca * u + sa * st * v, c[1] + ct * v, c[2] - sa * u + ca * st * v)
        pts = [P(-w / 2, 0), P(w / 2, 0), P(w / 2, h), P(-w / 2, h)]
        def N(p):
            if sphere: d = [p[i] - sphere[i] for i in range(3)]
            else: d = [sa * .6, up * 1.6, ca * .6 + .3]
            l = math.sqrt(sum(k * k for k in d)) or 1; return tuple(k / l for k in d)
        s.quad(*pts, tex, shade, leaf=True, crop=crop, ns=[N(p) for p in pts])

    def bush(s, c, r, h, tex, n=3, seed=0):
        q = random.Random(seed)
        for i in range(n if s.lod == 0 else max(2, n - 1)): s.card((c[0], c[1], c[2]), 2 * r * q.uniform(.85, 1.1), h * q.uniform(.88, 1.08), math.pi * i / n + q.uniform(-.2, .2), tex, q.uniform(-.08, .08), sphere=(c[0], c[1] + h * .35, c[2]))

    def pot(s, x, y, z, r, h, tex='terra', n=9):
        n = n if s.lod == 0 else 6; q = s.reg(tex); ring = lambda rr, yy: [(x + rr * math.cos(2 * math.pi * k / n), yy, z + rr * math.sin(2 * math.pi * k / n)) for k in range(n)]
        prof = [(r * .72, y), (r * .95, y + h * .82), (r * 1.08, y + h * .83), (r * 1.08, y + h), (r * .9, y + h), (r * .88, y + h * .9)] if s.lod == 0 else [(r * .72, y), (r, y + h)]
        rs = [ring(*p) for p in prof]
        for a, b in zip(rs, rs[1:]):
            for k in range(n): j = (k + 1) % n; s.quad(a[j], a[k], b[k], b[j], tex)
        s.poly(rs[-1][::-1], [((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)] * n if False else [(s.reg('soil')[0] + .002, s.reg('soil')[1] + .002)] * n, 1)

    def cloth(s, x0, x1, y1, h, z, tex, wave=.03, seed=0, both=True, shape=None):
        """a wet thing on a line: hangs from y1, folds down it"""
        nx, ny = (6, 3) if s.lod == 0 else (2, 1); q = s.reg(tex); r = random.Random(seed); p1, p2 = r.uniform(0, 6), r.uniform(5, 9)
        def P(i, j): u, v = i / nx, j / ny; k = 1 - .06 * v; xx = (x0 + x1) / 2 + (u - .5) * (x1 - x0) * k * (shape(v) if shape else 1); return (xx, y1 - h * v + .015 * math.cos(u * 2 * math.pi) * (1 - v), z + wave * (.35 + v) * math.sin(u * p2 + p1 + v))
        for j in range(ny):
            for i in range(nx):
                a, b, c, d = P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j); uv = lambda i, j: (q[0] + (q[2] - q[0]) * i / nx, q[3] - (q[3] - q[1]) * j / ny); U = [uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j), uv(i, j)]
                s.poly([a, b, c, d], U, 1); both and s.poly([b, a, d, c], [U[1], U[0], U[3], U[2]], 1)


# whole pictures, never cropped
PICTURE = {*[f'poster{i}' for i in range(4)], 'shop1', 'shop2', 'shop3', 'rollg', 'gdoor', 'wdoor', 'glassD', 'leafD', 'solar', 'rollw', 'leafA', 'leafB', 'glassA', 'glassB', 'glassC', 'panelP', 'stair', 'ac', 'acs', 'meter', 'bell', 'lamp', *[f'num{i}' for i in range(6)], *[f'sign{i}' for i in range(8)]}
KIT = {}
def piece(w=W, h=H, **k):
    def deco(fn):
        KIT[fn.__name__] = (fn, w, h, k); return fn
    return deco


def make(name, lod):
    fn, w, h, k = KIT[name]; p = Piece(name, lod, w, h, **k); fn(p); return p


WIN = (-.6, .6, .95, 2.35); DOOR = (-.6, .6, .03, 2.18)


def plinth(p, x0=None, x1=None, h=.42):
    p.box(p.w / -2 if x0 is None else x0, p.w / 2 if x1 is None else x1, 0, h, 0, .035, 'conc', 0, 'blr' if x0 is None and x1 is None else 'b', .015)


def window(p, h=WIN, glass='glassA', a=165, b=160, leaf='leafA', d=.2):
    p.reveal(h, d, 'u' if p.lod else ''); p.pane(h, d - .03, glass); p.sill(h); p.shutters(h, a, b, leaf)


def pipe(p, x, z=.075, r=.05, tex='metalG', y0=0, y1=H):
    p.tube([(x, y0, z), (x, y1, z)], r, tex, 7 if p.lod == 0 else 4)
    if p.lod == 0:
        for y in (.35, 2.2): p.tube([(x, y, z), (x, y + .07, z)], r * 1.28, tex, 7); p.box(x - .09, x + .09, y + .02, y + .05, 0, z, tex)


# ------------------------------------------------------------ Tel Aviv and Jaffa: the storeys above
def roll(p, y):
    """the seventies' window: a wide pane, a plastic shutter in its box, let down to `y`: every flat its own height"""
    h = (-.85, .85, 1.0, 2.35); p.wall([h]); p.reveal(h, .18, 'u' if p.lod else ''); p.pane(h, .15, 'glassA'); p.sill(h, .06, 'conc')
    for a, b in ((-.85, 0), (0, .85)): p.quad((a, y, -.06), (b, y, -.06), (b, 2.35, -.06), (a, 2.35, -.06), 'rollw', 1.0, None, (0, 0, .75, (2.35 - y) / 1.3))
    p.box(-.85, .85, y - .03, y + .01, -.08, -.045, 'white', 0, 'blr')
@piece(stack=True, side=True)
def t_open(p): p.wall([WIN]); window(p, a=168, b=152)

@piece(stack=True, side=True)
def t_half(p): p.wall([WIN]); window(p, glass='glassB', a=118, b=4, leaf='leafB')

@piece(stack=True, side=True)
def t_shut(p): p.wall([WIN]); window(p, glass='glassB', a=2, b=9, leaf='leafB')

@piece(stack=True, side=True)
def t_roll(p): roll(p, 1.72)
@piece(stack=True, side=True)
def t_roll2(p): roll(p, 1.2)
@piece(stack=True, side=True)
def t_roll3(p): roll(p, 2.12)

@piece(stack=True, side=True)
def t_small(p):
    h = (-.35, .35, 1.45, 2.35); p.wall([h]); p.reveal(h, .16, 'u' if p.lod else ''); p.pane(h, .13, 'glassC', .04, False); p.sill(h, .05); pipe(p, 1.05); pipe(p, 1.24, .06, .035, 'white')
    if p.lod == 0: p.tube([(1.05, 1.0, .075), (.72, 1.12, .06), (.7, 1.13, 0)], .035, 'metalG', 6)

@piece(stack=True, side=True)
def t_blank(p): p.wall([])

@piece(stack=True, side=True)
def t_stair(p):
    """the stairwell's tall window, floor to floor, between two fins"""
    h = (-.45, .45, 0, H); p.wall([h]); p.reveal(h, .12, 'tu')
    for y in (0, H / 2): p.quad((-.45, y, -.1), (.45, y, -.1), (.45, y + H / 2, -.1), (-.45, y + H / 2, -.1), 'stair', 0, 2)
    for x in (-.52, .52): p.box(x - .07, x + .07, 0, H, 0, .24, None, 0, 'btu')

def french(p, x=0, glass='glassD', a=158, b=165, shut=True):
    h = (DOOR[0] + x, DOOR[1] + x, DOOR[2], DOOR[3]); p.reveal(h, .2, 'u'); p.pane(h, .17, glass); p.box(h[0] - .04, h[1] + .04, 0, .03, -.2, .05, 'stone', 0, 'bu')
    if shut: p.shutters(h, a, b, 'leafD')
    return h

@piece(stack=True)
def t_bal(p):
    """a slab with an iron rail in front of a french window"""
    p.wall([DOOR]); french(p); p.slab(-1.55, 1.55, 1.05); p.rail(-1.5, 1.5, 1.0, depth=1.0)

@piece(w=WW, stack=True)
def t_bal2(p):
    """the long iron balcony: a french window and a window"""
    d = (-2.3, -1.1, .03, 2.18); w = (.9, 2.1, .95, 2.35); p.wall([d, w]); french(p, -1.7, a=150, b=166); window(p, w, 'glassB', 172, 95)
    p.slab(-3.1, 3.1, 1.15); p.rail(-3.05, 3.05, 1.1, depth=1.1)

def parapet(p, path, h=.88, t=.12, rail=True):
    """a plastered balcony wall along a path (x, z), its coping and the pipe over it"""
    n = len(path); run = [0]
    for a, b in zip(path, path[1:]): run.append(run[-1] + math.dist(a, b))
    seg = [(lambda d, l: (-d[1] / l, 0, d[0] / l))((b[0] - a[0], b[1] - a[1]), math.dist(a, b)) for a, b in zip(path, path[1:])]   # each length's outward side
    nn, sharp = [], []
    for i in range(n):
        a, b = seg[max(0, i - 1)], seg[min(n - 2, i)]; k = a[0] * b[0] + a[2] * b[2]; m = (a[0] + b[0], 0, a[2] + b[2]); l = math.hypot(m[0], m[2]); c = l / 2; nn.append((m[0] / l / c, 0, m[2] / l / c)); sharp.append(k < .6)
    out = lambda i, o, y: (path[i][0] + nn[i][0] * o, y, path[i][1] + nn[i][2] * o)
    unit = lambda i, g: seg[g] if sharp[i] or i in (0, n - 1) else (lambda l: tuple(v / l for v in nn[i]))(math.hypot(nn[i][0], nn[i][2]))
    b0 = -.16; x0 = path[0][0]
    for i in range(n - 1):
        j = i + 1; N = [unit(i, i), unit(j, i), unit(j, i), unit(i, i)]; M = [tuple(-k for k in v) for v in N]; U = [(x0 + run[i], b0), (x0 + run[j], b0), (x0 + run[j], h), (x0 + run[i], h)]
        p.poly([out(i, 0, b0), out(j, 0, b0), out(j, 0, h), out(i, 0, h)], U, 0, 1.0, N)
        p.poly([out(j, -t, 0), out(i, -t, 0), out(i, -t, h), out(j, -t, h)], [(U[1][0], 0), (U[0][0], 0), (U[0][0], h), (U[1][0], h)], 0, 1.0, [M[1], M[0], M[0], M[1]])
        c = .025; p.poly([out(i, c, h), out(j, c, h), out(j, c, h + .05), out(i, c, h + .05)], q4(p, 'conc', i), 1, 0, N); p.poly([out(i, c, h + .05), out(j, c, h + .05), out(j, -t - c, h + .05), out(i, -t - c, h + .05)], q4(p, 'conc', i), 1); p.poly([out(j, c, h), out(i, c, h), out(i, 0, h), out(j, 0, h)], q4(p, 'conc', i), 1)
        p.poly([out(j, 0, b0), out(i, 0, b0), (path[i][0], b0, 0), (path[j][0], b0, 0)], [(path[j][0], path[j][1]), (path[i][0], path[i][1]), (path[i][0], 0), (path[j][0], 0)], 0, 1.0)
        p.poly([out(i, -t, 0), out(j, -t, 0), (path[j][0], 0, 0), (path[i][0], 0, 0)], q4(p, 'floor', i), 1)
    if rail:
        p.tube([out(i, -t / 2, h + .24) for i in range(n)], .022, 'metalG' if p.lod == 0 else 'metalG', 6 if p.lod == 0 else 3)
        if p.lod == 0:
            k = 0
            while k <= run[-1]:
                i = max(j for j in range(n) if run[j] <= k + 1e-6); i = min(i, n - 2); t_ = (k - run[i]) / (run[i + 1] - run[i]); a, b = out(i, -t / 2, h + .05), out(i + 1, -t / 2, h + .05); q = V(a, b, t_); p.tube([q, (q[0], h + .24, q[2])], .014, 'metalG', 5); k += .9

def q4(p, tex, i):
    q = p.reg(tex, ((i * .13) % .7, .1, (i * .13) % .7 + .25, .35)); return [(q[0], q[1]), (q[2], q[1]), (q[2], q[3]), (q[0], q[3])]

def curve(x0, x1, d, r, n):
    """from the wall at x0, straight out, along the street and round the end back to the wall"""
    pts = [(x0, 0), (x0, d)]; pts.append((x1 - r, d)); return pts + [(x1 - r + r * math.sin(math.pi / 2 * k / n), d - r + r * math.cos(math.pi / 2 * k / n)) for k in range(1, n + 1)] + ([(x1, 0)] if d > r + .01 else [])

@piece(w=WW, stack=True)
def t_round(p):
    """the White City's balcony: a plastered wall that turns its corner"""
    d = (-2.4, -1.2, .03, 2.18); w = (.55, 1.75, .95, 2.35); p.wall([d, w]); french(p, -1.8, a=160, b=164); window(p, w, 'glassA', 168, 150)
    parapet(p, curve(-3.15, 3.2, 1.25, 1.15, 8 if p.lod == 0 else 3))

@piece(stack=True)
def t_box(p):
    """a short plastered balcony"""
    p.wall([DOOR]); french(p, a=120, b=166); parapet(p, [(-1.5, 0), (-1.5, 1.05), (1.5, 1.05), (1.5, 0)], .95, .1, False)

@piece(stack=True)
def t_enc(p):
    """the balcony closed in with sliding trissim: the city's most seen window"""
    d = 1.0; a, b = -1.6, 1.6; p.wall([]) if p.lod else p.wall([(-1.5, 1.5, .1, 2.6)])
    p.box(a, b, -.16, .86, 0, d, None, 0, 'bt'); p.box(a - .02, b + .02, .86, .91, 0, d + .03, 'conc', 0, 'b', .01)
    for i in range(2): p.quad((a + 1.6 * i, .91, d - .05), (a + 1.6 * (i + 1), .91, d - .05), (a + 1.6 * (i + 1), 2.2, d - .05), (a + 1.6 * i, 2.2, d - .05), 'panelP', 1.0)
    p.quad((a, .91, 0), (a, .91, d - .05), (a, 2.2, d - .05), (a, 2.2, 0), 'panelP', 1.0, None, (0, 0, .66, 1)); p.quad((b, .91, d - .05), (b, .91, 0), (b, 2.2, 0), (b, 2.2, d - .05), 'panelP', 1.0, None, (0, 0, .66, 1))
    p.box(a, b, 2.2, 2.42, 0, d, None, 0, 'b')

# ------------------------------------------------------------ the ground floor
def bars(p, h, n=9):
    if p.lod: p.quad((h[0], h[2], .03), (h[1], h[2], .03), (h[1], h[3], .03), (h[0], h[3], .03), 'grille', leaf=True); return
    for i in range(n): x = h[0] + (h[1] - h[0]) * (i + .5) / n; p.tube([(x, h[2] + .02, .03), (x, h[3] - .02, .03)], .0075, 'metalD', 4)
    for y in (h[2] + .12, (h[2] + h[3]) / 2, h[3] - .12): p.box(h[0] - .03, h[1] + .03, y - .012, y + .012, .02, .034, 'metalD', 0, '')

@piece(side=True)
def g_win(p): h = (-.6, .6, 1.1, 2.4); p.wall([h]); window(p, h, 'glassB', 166, 158); plinth(p); bars(p, h) if False else None

@piece(side=True)
def g_bars(p):
    h = (-.6, .6, 1.1, 2.4); p.wall([h]); p.reveal(h, .2, 'u' if p.lod else ''); p.pane(h, .17, 'glassB'); p.sill(h); bars(p, h); plinth(p); p.box(1.0, 1.55, .75, 1.5, 0, .16, 'white', 0, 'bf'); p.quad((1.0, .75, .16), (1.55, .75, .16), (1.55, 1.5, .16), (1.0, 1.5, .16), 'meter')
    if p.lod == 0: p.tube([(1.2, 1.5, .05), (1.2, 3.1, .05)], .018, 'metalG', 5); p.tube([(1.32, 1.5, .05), (1.32, 3.1, .05)], .018, 'white', 5)

def doorway(p, trim='stone', dtex='gdoor', num=0, w=.72, top=2.72, canopy=True):
    """the house's door: two steps, a frame of stone, the door set half a metre in, bells, number, a lamp"""
    y0 = .3; h = (-w, w, y0, top); p.wall([(-w, w, 0, top)]); plinth(p, -W / 2, -w - .2); plinth(p, w + .2, W / 2); d = .36
    x0, x1 = h[0], h[1]
    p.quad((x0, y0, 0), (x0, y0, -d), (x0, top, -d), (x0, top, 0), trim); p.quad((x1, y0, -d), (x1, y0, 0), (x1, top, 0), (x1, top, -d), trim); p.quad((x0, top, -d), (x1, top, -d), (x1, top, 0), (x0, top, 0), None)
    p.quad((x0, y0, -d), (x1, y0, -d), (x1, top, -d), (x0, top, -d), dtex, 1.0, 2); p.quad((x0, y0, .02), (x1, y0, .02), (x1, y0, -d), (x0, y0, -d), trim)
    p.box(x0 - .2, x1 + .2, .15, .3, -.0, .04, trim, 0, 'b', .015); p.box(x0 - .28, x1 + .28, 0, .15, 0, .38, trim, 0, 'bu', .015)
    for s in (-1, 1): a, b = sorted((s * w, s * (w + .2))); p.box(a, b, .3, top, 0, .06, trim, 0, 'bu', .015)
    p.box(x0 - .24, x1 + .24, top, top + .2, 0, .09, trim, 0, 'b', .02)
    p.quad((w + .06, 1.35, .062), (w + .17, 1.35, .062), (w + .17, 1.62, .062), (w + .06, 1.62, .062), 'bell'); p.box(-w - .55, -w - .35, 2.05, 2.25, 0, .015, 'white', 0, 'bf'); p.quad((-w - .55, 2.05, .016), (-w - .35, 2.05, .016), (-w - .35, 2.25, .016), (-w - .55, 2.25, .016), f'num{num}')
    if canopy: p.box(x0 - .4, x1 + .4, top + .2, top + .32, 0, .85, None, 0, 'b'); p.quad((-.12, top + .195, .3), (.12, top + .195, .3), (.12, top + .195, .54), (-.12, top + .195, .54), 'lamp', 0, 2)

@piece(side=True)
def g_door(p): doorway(p)
@piece(side=True)
def g_door2(p): doorway(p, 'conc', 'gdoor', 2, canopy=False)
@piece(side=True)
def g_home(p):
    """his own door: the hole the flat's real door stands in, a stone frame, bells, a number, a lamp under the canopy"""
    w, top, d, t = .69, 2.42, .24, 'marble'; p.wall([(-w, w, 0, top)]); plinth(p, -W / 2, -w - .16); plinth(p, w + .16, W / 2)
    p.quad((-w, 0, 0), (-w, 0, -d), (-w, top, -d), (-w, top, 0), t); p.quad((w, 0, -d), (w, 0, 0), (w, top, 0), (w, top, -d), t); p.quad((-w, top, -d), (w, top, -d), (w, top, 0), (-w, top, 0), t)
    for s in (-1, 1): a, b = sorted((s * w, s * (w + .16))); p.box(a, b, 0, top, 0, .05, t, 0, 'bu', .012)
    p.box(-w - .2, w + .2, top, top + .16, 0, .08, t, 0, 'b', .015); p.box(-w - .4, w + .4, top + .2, top + .31, 0, .8, None, 0, 'b')
    p.quad((-.12, top + .195, .3), (.12, top + .195, .3), (.12, top + .195, .54), (-.12, top + .195, .54), 'lamp', 0, 2)
    p.quad((w + .03, 1.35, .052), (w + .13, 1.35, .052), (w + .13, 1.62, .052), (w + .03, 1.62, .052), 'bell'); p.box(-w - .45, -w - .25, 1.95, 2.15, 0, .015, 'white', 0, 'bf'); p.quad((-w - .45, 1.95, .016), (-w - .25, 1.95, .016), (-w - .25, 2.15, .016), (-w - .45, 2.15, .016), 'num1')
@piece(side=True)
def g_wood(p):
    """an old Jaffa house door, wood, with its fanlight"""
    h = (-.52, .52, .16, 2.35); p.wall([(-.52, .52, 0, 2.35)]); p.reveal((h[0], h[1], .16, 2.35), .28, 'u'); p.quad((-.52, .16, -.26), (.52, .16, -.26), (.52, 2.35, -.26), (-.52, 2.35, -.26), 'wdoor'); p.box(-.7, .7, 0, .16, -.28, .3, 'stone', 0, 'bu', .015); plinth(p, -W / 2, -.7); plinth(p, .7, W / 2)
    for s in (-1, 1): a, b = sorted((s * .52, s * .68)); p.box(a, b, .16, 2.35, 0, .035, 'stone', 0, 'bu', .01)
    p.box(-.68, .68, 2.35, 2.5, 0, .05, 'stone', 0, 'b', .012)

def shop(p, pic, sign, awn=None, half=False):
    """a shop: riser, a window with its goods, the door, the shutter's box, a sign, an awning"""
    h = (-1.5, 1.5, 0, 2.5); d = .28; p.wall([h]); p.reveal(h, d, 'u'); y0 = .5; xm = .55
    p.quad((-1.5, 0.02, 0), (1.5, 0.02, 0), (1.5, .02, -d - .3), (-1.5, .02, -d), 'stone')
    # the room behind the glass, two metres deep: its shelves on the far wall and down the side, a lamp, the floor
    z0, z1 = -d - .02, -2.3; top = 2.45; f = .06
    p.quad((-1.5, y0 - .1, z1), (1.5, y0 - .1, z1), (1.5, top, z1), (-1.5, top, z1), pic, 0, 2); p.quad((-1.5, 0, z1 + .01), (1.5, 0, z1 + .01), (1.5, y0 - .1, z1 + .01), (-1.5, y0 - .1, z1 + .01), 'wood')
    p.quad((-1.5, .3, z0), (-1.5, .3, z1), (-1.5, top, z1), (-1.5, top, z0), pic, 0, 2, (0, 0, .7, 1)); p.quad((1.5, .02, z1), (1.5, .02, z0), (1.5, top, z0), (1.5, top, z1), pic, 0, 2, (.3, 0, 1, 1))
    p.quad((-1.5, .02, z0), (1.5, .02, z0), (1.5, .02, z1), (-1.5, .02, z1), 'floor', 0, None, (0, 0, 1, 1)); p.quad((-1.5, top, z1), (1.5, top, z1), (1.5, top, z0), (-1.5, top, z0), 'white', 0, 2)
    p.box(-1.44, xm - .1, .35, .62, -1.0, -.3, 'wood', 0, 'bu'); p.quad((-1.4, .62, -.42), (xm - .15, .62, -.42), (xm - .15, 1.35, -.85), (-1.4, 1.35, -.85), pic, 0, 2, (0, .5, .75, 1) if pic != 'shop3' else (0, 0, .8, .5))
    if p.lod == 0: p.tube([(-.4, top, -1.2), (-.4, 2.05, -1.2)], .006, 'dark', 3); p.tube([(-.4, 2.05, -1.2), (-.4, 1.93, -1.2)], .03, 'white', 8, r1=.15)
    p.box(-1.5, xm, .02, y0, -.24, -.06, 'woodP', 1.0, 'b', .02)
    for b in ((-1.5, -1.5 + f, y0, 2.32), (xm - f, xm + f, .02, 2.32), (1.5 - f, 1.5, .02, 2.32), (-1.5, 1.5, 2.26, 2.32), (-.52, -.48, y0, 2.32), (-1.5, xm, y0, y0 + f)): p.box(*b, -.14, -.07, 'woodP', 1.0, 'b' if p.lod == 0 else 'btu')
    if p.lod == 0:
        for b in ((xm + f, 1.5 - f, .06, .85), ): p.box(*b, -.12, -.09, 'woodP', 1.0, 'b')
        p.tube([(xm + .16, .95, -.06), (xm + .16, 1.35, -.06)], .014, 'metalG', 6)
        # the pane itself: a strip of sky on the glass is the shader's; a taped card and a bell are the shop's
    p.box(-1.5, 1.5, 2.32, 2.5, -.28, -.02, 'metalG', 0, 'b')
    p.box(-1.55, 1.55, 2.56, 3.0, 0, .1, 'conc', 0, 'bf'); p.quad((-1.55, 2.56, .101), (1.55, 2.56, .101), (1.55, 3.0, .101), (-1.55, 3.0, .101), f'sign{sign}')
    for s in (-1, 1): a, b = sorted((s * 1.5, s * 1.7)); p.box(a, b, 0, 2.5, 0, .03, 'stone', 0, 'bu', .01)
    if awn: awning(p, awn)

def awning(p, tex, y=2.52, w=3.2, d=1.25, drop=.62):
    n = 1 if p.lod else 4; a = -w / 2
    for i in range(n):
        x0, x1 = a + w * i / n, a + w * (i + 1) / n; u0, u1 = i / n, (i + 1) / n; sag = 0 if n == 1 else .0
        A, B, C, D = (x0, y - drop, d), (x1, y - drop, d), (x1, y, .06), (x0, y, .06); p.quad(A, B, C, D, tex, 0, None, (u0, .2, u1, 1)); p.quad(B, A, D, C, tex, 0, None, (u0, .2, u1, 1))
        lo = y - drop - .2; p.quad((x0, lo, d + .005), (x1, lo, d + .005), B, A, tex, 0, None, (u0, 0, u1, .18)); p.quad((x1, lo, d), (x0, lo, d), A, B, tex, 0, None, (u0, 0, u1, .18))
    for s in (-1, 1):
        x = s * w / 2; t = [(x, y - drop, d), (x, y - drop, .06), (x, y, .06)]; 
        p.tube([(x * .985, y - drop + .01, d), (x * .985, y - drop - .25, .02)], .012, 'metalG', 4)
    p.tube([(-w / 2, y - drop, d), (w / 2, y - drop, d)], .016, 'metalG', 4)

@piece(side=True)
def s_records(p): shop(p, 'shop1', 0)
@piece(side=True)
def s_cafe(p): shop(p, 'shop3', 1, 'awnR')
@piece(side=True)
def s_grocer(p): shop(p, 'shop2', 2, 'awnG')
@piece(side=True)
def s_barber(p): shop(p, 'shop3', 3)
@piece(side=True)
def s_kafeneio(p): shop(p, 'shop3', 4, 'awnG')
@piece(side=True)
def s_fournos(p): shop(p, 'shop2', 5)
@piece(side=True)
def s_books(p): shop(p, 'shop1', 6)
@piece(side=True)
def s_panto(p): shop(p, 'shop2', 7, 'awnR')
@piece(side=True)
def g_shutter(p):
    h = (-1.4, 1.4, 0, 2.5); p.wall([h]); p.reveal(h, .16, 'u')
    for a, b, c in ((-1.4, 0, (0, 0, 1, 1)), (0, 1.4, (1, 0, 0, 1))): p.quad((a, .03, -.14), (b, .03, -.14), (b, 2.25, -.14), (a, 2.25, -.14), 'rollg', 0, None, c)
    p.box(-1.4, 1.4, 2.22, 2.5, -.14, .06, 'metalG', 0, 'b', .02); p.box(-1.4, 1.4, 0, .05, -.14, -.08, 'metalD', 0, 'b'); plinth(p, -W / 2, -1.4, .3); plinth(p, 1.4, W / 2, .3)
    if p.lod == 0: p.box(-.12, .12, .1, .2, -.14, -.06, 'metalD')

@piece(side=True)
def g_pil(p):
    """pilotis: the house on its columns, shade and the letter boxes behind"""
    d = 2.4; w = W / 2; p.box(-w, w, 2.62, H, -.35, 0, None, 0, 'blrt'); p.quad((-w, 2.8, -d), (w, 2.8, -d), (w, 2.8, -.35), (-w, 2.8, -.35), None); p.quad((-w, .03, 0), (w, .03, 0), (w, .03, -d), (-w, .03, -d), 'floor', 0, None, (0, 0, 1, 1))
    p.quad((-w, 0, -d), (w, 0, -d), (w, 2.8, -d), (-w, 2.8, -d), None); p.box(-.2, .2, 0, 2.62, -.42, -.02, None, 0, 'tu'); p.quad((.6, 1.1, -d + .02), (1.2, 1.1, -d + .02), (1.2, 1.9, -d + .02), (.6, 1.9, -d + .02), 'meter'); p.box(-w, w, 0, .03, -.1, 0, 'conc', 0, 'blru')

@piece(side=True)
def g_arch(p):
    """a passage through the house to its yard: a plaster arch, a lamp, green at the end"""
    r, y, d = .8, 1.75, 4.0; n = 12 if p.lod == 0 else 6; w = W / 2
    A = [(-r, 0), (-r, y)] + [(-r * math.cos(math.pi * k / n), y + r * math.sin(math.pi * k / n)) for k in range(1, n)] + [(r, y), (r, 0)]
    p.wall([], x0=-w, x1=-r); p.wall([], x0=r, x1=w)
    top = A[1:-1]
    for a, b in zip(top, top[1:]): p.quad((a[0], a[1], 0), (b[0], b[1], 0), (b[0], H, 0), (a[0], H, 0), None)
    for a, b in zip(A, A[1:]): p.quad((a[0], a[1], 0), (a[0], a[1], -d), (b[0], b[1], -d), (b[0], b[1], 0), None)
    p.quad((-r, .02, .0), (r, .02, .0), (r, .02, -d), (-r, .02, -d), 'floor', 0, None, (0, 0, 1, 1)); p.quad((-r, 0, -d), (r, 0, -d), (r, y + r, -d), (-r, y + r, -d), 'stone')
    for x, s in ((-.5, .9), (.45, 1.1)): p.pot(x, .02, -d + .5, .2, .35); p.bush((x, .35, -d + .5), .5 * s, 1.3 * s, 'shrubA', 2, int(s * 10))
    p.box(-r - .16, -r, 0, y, 0, .04, 'stone', 0, 'bu'); p.box(r, r + .16, 0, y, 0, .04, 'stone', 0, 'bu')

# ------------------------------------------------------------ Athens
def polyk(p, door=True):
    """the polykatoikia's bay: a balcony the whole way along, marble at its edge, sliding glass, a plastic shutter"""
    h = (-1.2, 1.2, .03, 2.25) if door else (-.75, .75, .95, 2.25); p.wall([h]); p.reveal(h, .16, 'u'); m = (h[0] + h[1]) / 2; g = 'glassD' if door else 'glassA'
    for a, b in ((h[0], m), (m, h[1])): p.quad((a, h[2], -.13), (b, h[2], -.13), (b, h[3], -.13), (a, h[3], -.13), g, 0, 2)
    if p.lod == 0:
        for b in ((h[0], h[0] + .05, h[2], h[3]), (h[1] - .05, h[1], h[2], h[3]), (m - .04, m + .04, h[2], h[3]), (h[0], h[1], h[2], h[2] + .05)): p.box(*b, -.13, -.075, 'white', 0, 'b')
    lo = 1.55 if door else 1.7
    for a, b in ((h[0], m), (m, h[1])): p.quad((a, lo, -.05), (b, lo, -.05), (b, h[3], -.05), (a, h[3], -.05), 'rollw', 1.0, None, (0, 0, 1, .5))
    if not door: p.sill(h, .06, 'marble')
    p.slab(-W / 2, W / 2, 1.4, .15, 'marble'); p.rail(-W / 2, W / 2, 1.35, .98, pitch=.13)

@piece(stack=True, side=True)
def a_bal(p): polyk(p)
@piece(stack=True, side=True)
def a_balw(p): polyk(p, False)
@piece(w=.1, stack=True)
def a_ret(p):
    """where a balcony ends: the return of the rail"""
    if p.lod: p.quad((0, .06, 0), (0, .06, 1.35), (0, .98, 1.35), (0, .98, 0), 'rail', leaf=True); return
    for i in range(10): z = 1.35 * (i + .5) / 10; p.tube([(0, .09, z), (0, .98, z)], .0075, 'metalD', 4)
    for y, r in ((.09, .012), (.98, .02)): p.tube([(0, y, 0), (0, y, 1.35)], r, 'metalD', 5)
@piece(stack=True, side=True)
def a_win(p):
    h = (-.7, .7, .95, 2.3); p.wall([h]); p.reveal(h, .16, 'u' if p.lod else ''); p.pane(h, .13, 'glassA'); p.sill(h, .07, 'marble'); p.quad((-.7, 1.55, -.05), (.7, 1.55, -.05), (.7, 2.3, -.05), (-.7, 2.3, -.05), 'rollw', 1.0, None, (0, 0, 1, .55))
def tente(p, tex, k):
    """the tenta: canvas rolled down from the slab above, over the rail"""
    n = 5 if p.lod == 0 else 1; w = 3.2
    for i in range(n):
        x0, x1 = -w / 2 + w * i / n, -w / 2 + w * (i + 1) / n; A, B = (x0, H - .2 - k, 1.72), (x1, H - .2 - k, 1.72); C, D = (x1, H - .18, 1.38), (x0, H - .18, 1.38); c = (i / n, 0, (i + 1) / n, 1); p.quad(A, B, C, D, tex, 0, None, c); p.quad(B, A, D, C, tex, 0, None, c)
    p.tube([(-w / 2, H - .2 - k, 1.72), (w / 2, H - .2 - k, 1.72)], .02, 'metalG', 5)
    for s in (-1, 1): p.tube([(s * w / 2, H - .2 - k, 1.72), (s * w / 2, .98, 1.35)], .01, 'metalG', 4)
@piece(stack=True)
def a_tentG(p): tente(p, 'awnG', 1.2)
@piece(stack=True)
def a_tentR(p): tente(p, 'cloth3', .8)
@piece(side=True)
def a_door(p): doorway(p, 'marble', 'gdoor', 4, .85, 2.7)

# ------------------------------------------------------------ the roof's edge and what stands on it
@piece(h=.8, side=True)
def r_par(p): p.wall([], y1=.7); p.quad((W / 2, 0, -.15), (-W / 2, 0, -.15), (-W / 2, .7, -.15), (W / 2, .7, -.15), None); p.box(-W / 2, W / 2, .7, .77, -.2, .06, 'conc', 0, 'lr', .015)
@piece(h=1.1, side=True)
def r_rail(p): p.wall([], y1=.35); p.quad((W / 2, 0, -.15), (-W / 2, 0, -.15), (-W / 2, .35, -.15), (W / 2, .35, -.15), None); p.box(-W / 2, W / 2, .35, .41, -.2, .05, 'conc', 0, 'lr', .015); p.rail(-W / 2, W / 2, -.08, 1.0, y=.1, pitch=.14)
@piece(h=.8, side=True)
def r_corn(p):
    p.wall([], y1=.8); p.box(-W / 2, W / 2, -.02, .1, 0, .16, 'stone', 0, 'blr', .02); p.box(-W / 2, W / 2, .1, .2, 0, .26, 'stone', 0, 'blr', .03); p.quad((W / 2, 0, -.15), (-W / 2, 0, -.15), (-W / 2, .8, -.15), (W / 2, .8, -.15), None); p.box(-W / 2, W / 2, .8, .86, -.2, .05, 'conc', 0, 'lr', .01)
@piece(w=2.4, h=2)
def r_solar(p):
    """the sun boiler: a white drum on its frame, the panel leaning to the south"""
    p.tube([(-.75, 1.35, -.5), (.75, 1.35, -.5)], .27, 'white', 14 if p.lod == 0 else 7, caps=True)
    a, b = (.0, .12, .75), (.0, 1.15, -.35)
    for x in (-.5, .5): p.quad((x - .47, .12, .75), (x + .47, .12, .75), (x + .47, 1.1, -.3), (x - .47, 1.1, -.3), 'solar'); 
    p.quad((.97, .1, .75), (-.97, .1, .75), (-.97, 1.06, -.32), (.97, 1.06, -.32), 'metalG')
    for x in (-.8, .8):
        for q in (((x, 0, -.6), (x, 1.2, -.6)), ((x, 0, .72), (x, .14, .72)), ((x, 0, -.4), (x, 1.1, -.35))): p.tube(q, .018, 'metalG', 4)
@piece(w=1.6, h=2.2)
def r_tank(p):
    p.tube([(0, .75, 0), (0, 1.9, 0)], .55, 'white', 16 if p.lod == 0 else 8, caps=True)
    for x, z in ((-.4, -.4), (.4, -.4), (-.4, .4), (.4, .4)): p.box(x - .04, x + .04, 0, .75, z - .04, z + .04, 'metalD', 0, 'tu')
    p.box(-.55, .55, .7, .76, -.55, .55, 'metalD', 0, '')
@piece(w=1.4, h=3)
def r_aerial(p):
    p.tube([(0, 0, 0), (0, 2.0, 0)], .02, 'metalG', 5 if p.lod == 0 else 3); p.quad((-.65, 1.7, 0), (.65, 1.7, 0), (.65, 2.7, 0), (-.65, 2.7, 0), 'aerial', leaf=True)
@piece(w=5, h=2.2)
def r_wash(p):
    """the roof's washing: two posts, two lines, a week of it"""
    for x in (-2.3, 2.3): p.tube([(x, 0, 0), (x, 1.9, 0)], .03, 'metalG', 5 if p.lod == 0 else 3); p.box(x - .025, x + .025, 1.84, 1.9, -.45, .45, 'metalG', 0, '')
    q = random.Random(3)
    for z in (-.4, .4):
        p.tube([(-2.3, 1.88, z), (0, 1.82, z), (2.3, 1.88, z)], .004, 'metalD', 3); x = -2.1
        while x < 1.7: w = q.uniform(.4, 1.1); p.cloth(x, x + w, 1.84, q.uniform(.6, 1.15), z, f'cloth{q.randrange(5)}', .05, int(x * 10)); x += w + q.uniform(.03, .2)
@piece(w=3.2, h=2.6)
def r_hut(p):
    """the stair's head on the roof"""
    h = (-.45, .45, .1, 2.0); p.wall([h], y1=2.4, x0=-1.5, x1=1.5); p.quad((-.45, .1, -.08), (.45, .1, -.08), (.45, 2.0, -.08), (-.45, 2.0, -.08), 'wdoor'); d = -2.6
    p.quad((-1.5, 0, d), (-1.5, 0, 0), (-1.5, 2.4, 0), (-1.5, 2.4, d), None); p.quad((1.5, 0, 0), (1.5, 0, d), (1.5, 2.4, d), (1.5, 2.4, 0), None); p.quad((1.5, 0, d), (-1.5, 0, d), (-1.5, 2.4, d), (1.5, 2.4, d), None); p.box(-1.62, 1.62, 2.4, 2.52, d - .12, .12, 'conc', 0, '')

# ------------------------------------------------------------ what hangs and stands on a front
@piece(w=1.0, h=.8)
def d_ac(p):
    p.box(-.42, .42, 0, .58, .06, .36, 'white', 0, 'bfr'); p.quad((-.42, 0, .36), (.42, 0, .36), (.42, .58, .36), (-.42, .58, .36), 'ac'); p.quad((.42, 0, .36), (.42, 0, .06), (.42, .58, .06), (.42, .58, .36), 'acs')
    if p.lod == 0:
        for x in (-.28, .28): p.box(x - .015, x + .015, -.03, 0, 0, .4, 'metalG', 0, 'b'); p.tube([(x, -.02, .38), (x, -.28, .01)], .01, 'metalG', 4)
        p.tube([(.36, .1, .05), (.52, .0, .03), (.52, -1.2, .03)], .018, 'white', 5)
@piece(w=3.0, h=1.4)
def d_wash(p):
    """washing over the rail, on the line outside it"""
    q = random.Random(4); p.tube([(-1.35, .98, .16), (0, .95, .16), (1.35, .98, .16)], .004, 'metalD', 3); x = -1.3
    shirt = lambda v: 1.0 if v > .3 else 1.25
    for k, (w, h, c) in enumerate(((.5, .72, 0), (.46, .5, 1), (.62, .85, 4), (.42, .62, 0), (.5, .55, 2))): p.cloth(x, x + w, .97, h, .16, f'cloth{c}', .035, k, True, shirt if k in (0, 3, 4) else None); x += w + .03
@piece(w=3.0, h=1.4)
def d_sheets(p):
    p.tube([(-1.35, .98, .16), (1.35, .98, .16)], .004, 'metalD', 3)
    for k, (a, b, h, c) in enumerate(((-1.25, .05, 1.2, 0), (.1, .72, .8, 3), (.78, 1.3, .95, 0))): p.cloth(a, b, .97, h, .17, f'cloth{c}', .05, k + 5)
def chair(p, x, z, turn, tex='wood'):
    """a folding balcony chair: slatted seat and back on a bent iron frame"""
    c, s = math.cos(turn), math.sin(turn); at = lambda u, y, v: (x + c * u + s * v, y, z - s * u + c * v)
    def slab(u0, u1, a, b, t=.02):   # a board between the points a and b (y, v), t thick
        for k in (0, 1):
            q = [at(u0, a[0] - k * t, a[1]), at(u1, a[0] - k * t, a[1]), at(u1, b[0] - k * t, b[1]), at(u0, b[0] - k * t, b[1])]; p.quad(*(q if k else q[::-1]), tex, 0)
    for k in range(4 if p.lod == 0 else 1): v = -.2 + (.105 * k if p.lod == 0 else 0); slab(-.2, .2, (.44, v), (.44, v + (.09 if p.lod == 0 else .4)))
    for k in range(3 if p.lod == 0 else 1): y = .56 + .11 * k; slab(-.2, .2, (y, -.22 - k * .02), (y + (.085 if p.lod == 0 else .3), -.235 - k * .02))
    for u in (-.21, .21): p.tube([at(u, 0, .2), at(u, .44, -.02), at(u, .86, -.27)], .011, 'metalD', 4 if p.lod == 0 else 3); p.tube([at(u, 0, -.24), at(u, .43, .18)], .011, 'metalD', 4 if p.lod == 0 else 3)
@piece(w=1.6, h=1)
def d_chairs(p):
    """somebody sat here a minute ago: two chairs, a small table, a glass and a pot of basil"""
    chair(p, -.5, 0, .5); chair(p, .52, .02, -.6, 'woodP'); p.box(-.2, .2, .5, .525, -.2, .2, 'wood', 0, 'bu')
    for x in (-.16, .16): p.tube([(x, 0, -.15), (x, .5, .15)], .012, 'metalD', 3); p.tube([(x, 0, .15), (x, .5, -.15)], .012, 'metalD', 3)
    p.pot(.07, .525, -.04, .05, .1); p.bush((.07, .6, -.04), .17, .24, 'shrubB', 3, 8)
@piece(w=1.4, h=1.6)
def d_store(p):
    """what a balcony keeps: a crate, a broom against the wall, a bucket"""
    p.box(-.5, -.02, 0, .3, -.17, .17, 'wood', 0, 'u', .012); p.box(-.45, -.1, .3, .52, -.14, .12, 'conc', 0, 'u', .01); p.tube([(.12, .05, .1), (.2, 1.35, -.14)], .012, 'wood', 4); p.box(.0, .26, 0, .09, .05, .14, 'cloth1', 0, 'u')
    p.pot(.45, 0, .0, .13, .27)
@piece(w=2.4, h=1.1)
def d_bills(p): bills(p, (0, 1, 0))
@piece(w=2.4, h=1.1)
def d_billsG(p): bills(p, (2, 3, 2))
def bills(p, which):
    """bills pasted one over the other on a wall, never quite straight"""
    for k, i in enumerate(which):
        x, y, t = -.68 + k * .66, (.05, -.02, .09)[k], (.03, -.045, .02)[k]; c, s = math.cos(t), math.sin(t); z = .006 + .004 * k
        f = lambda u, v: (x + c * u - s * v, .5 + y + s * u + c * v, z); p.quad(f(-.3, -.42), f(.3, -.42), f(.3, .42), f(-.3, .42), f'poster{i}', 0)
@piece(w=1.4, h=.8)
def d_rug(p): p.cloth(-.6, .6, 1.0, .85, .06, 'cloth4', .012, 9); p.cloth(-.6, .6, 1.0, .4, -.03, 'cloth4', .012, 9)
@piece(w=1.4, h=.8)
def d_rug2(p): p.cloth(-.55, .55, 1.0, .6, .06, 'cloth1', .012, 8); p.cloth(-.55, .55, 1.0, .4, -.03, 'cloth1', .012, 8)
@piece(w=1, h=1.6)
def d_pot(p): p.pot(0, 0, 0, .17, .3); p.bush((0, .26, 0), .42, .8, 'shrubB', 3, 1)
@piece(w=1, h=1.4)
def d_pots(p): p.pot(-.28, 0, 0, .13, .23); p.bush((-.28, .2, 0), .3, .5, 'gerA', 3, 2); p.pot(.05, 0, .04, .11, .2); p.bush((.05, .18, .04), .28, .45, 'gerB', 3, 3); p.pot(.34, 0, -.02, .15, .27); p.bush((.34, .24, -.02), .36, .7, 'fernA', 3, 4)
@piece(w=1.2, h=.5)
def d_trough(p): p.box(-.5, .5, 0, .17, -.09, .09, 'terra', 0, 'u'); [p.card((-.3 + .3 * i, .13, .02), .62, .5, .15 * (i - 1), ('gerA', 'gerB', 'gerA')[i], .25, sphere=(-.3 + .3 * i, .1, -.2)) for i in range(3)]; [p.card((-.25 + .5 * i, .14, .08), .55, .42, .3, 'gerB', 1.0, sphere=(0, .1, -.3)) for i in range(2)]
@piece(w=1.6, h=1.6)
def d_vine(p):
    for i, (x, w, h) in enumerate(((-.45, .7, 1.2), (.1, .75, 1.45), (.55, .6, 1.0))): p.card((x, -h + .12, .05 + .03 * i), w, h, .1 * (i - 1), 'vine', sphere=(x, -h, -.5))
    p.card((0, -.02, .0), 1.3, .5, 0, 'shrubA', .5, sphere=(0, -.4, -.4))
@piece(w=2.6, h=4.2)
def d_boug(p):
    """bougainvillea up a corner and over the balcony"""
    q = random.Random(6); p.tube([(0, 0, .08), (.08, 1.0, .1), (-.05, 2.1, .09), (.12, 3.2, .1)], .03, 'bark', 5 if p.lod == 0 else 3, r1=.012, leaf=True, vlen=1.2)
    for i in range(18 if p.lod == 0 else 8): y = q.uniform(.9, 3.4); x = q.uniform(-.75, .75) * (.35 + y / 4.2); s = q.uniform(.75, 1.15) * (1 if p.lod == 0 else 1.45); p.card((x, y - .3, q.uniform(.1, .4)), s, s, q.uniform(-.6, .6), q.choice(('bougA', 'bougB', 'shrubA', 'ficusB')), q.uniform(-.1, .5), sphere=(x * .4, y - .3, -.7))
@piece(w=1.2, h=2.4)
def d_planter(p): p.box(-.36, .36, 0, .5, -.3, .3, 'conc', 0, 'u', .02); p.quad((-.32, .47, .26), (.32, .47, .26), (.32, .47, -.26), (-.32, .47, -.26), 'soil'); p.bush((0, .42, 0), .62, 1.25, 'ficusA', 4, 5)
@piece(w=W, h=.6)
def d_cable(p):
    """the wires along a front, tacked and sagging"""
    for k, (y, sag, z) in enumerate(((.0, .10, .05), (.07, .05, .04), (-.05, .17, .06))): n = 7 if p.lod == 0 else 3; p.tube([(-W / 2 + W * i / n, y - sag * math.sin(math.pi * i / n), z) for i in range(n + 1)], .008, 'metalD', 3)
    if p.lod == 0: p.box(-.09, .09, -.12, .05, 0, .07, 'white')
@piece(h=H, stack=True)
def d_pipe(p): pipe(p, 0)
@piece(w=1, h=3.2)
def d_climb(p):
    p.tube([(0, 0, .05), (.05, 1.2, .06), (-.04, 2.4, .05)], .02, 'bark', 4, r1=.008, leaf=True, vlen=1.2)
    for i in range(7 if p.lod == 0 else 4): p.card((.25 * math.sin(i * 2.3), .1 + i * .36 * (1 if p.lod == 0 else 1.7), .07), .6, .7, .3 * math.sin(i), 'ficusB' if i % 2 else 'shrubA', .15, sphere=(0, i * .4, -.6))

@piece(w=W, h=1.3, side=True)
def y_wall(p):
    """the yard's wall: plaster over blocks, its top worn round"""
    h, t = 1.12, .11; p.wall([], y1=h, z=t); p.quad((W / 2, 0, -t), (-W / 2, 0, -t), (-W / 2, h, -t), (W / 2, h, -t), None)
    prof = [(t, h), (t * .8, h + .035), (0, h + .055), (-t * .8, h + .035), (-t, h)] if p.lod == 0 else [(t, h), (0, h + .05), (-t, h)]
    for (z0, a), (z1, b) in zip(prof, prof[1:]): p.quad((-W / 2, a, z0), (W / 2, a, z0), (W / 2, b, z1), (-W / 2, b, z1), 'conc')
@piece(w=.5, h=1.5)
def y_pier(p):
    p.box(-.21, .21, 0, 1.24, -.21, .21, None, 0, 'tu'); p.box(-.25, .25, 1.24, 1.32, -.25, .25, 'conc', 0, '', .02)
@piece(w=1.2, h=1.9)
def y_gate(p):
    for x in (-.5, .5): p.tube([(x, .05, 0), (x, 1.5, 0)], .018, 'metalD', 5)
    p.rail(-.5, .5, 0, 1.35, y=.08, pitch=.1)

def kerb(p, tex, paint):
    """two metres of kerb: two stones, their upper edge worn round"""
    for a, b, j in ((-1, .02, .0), (.03, 1, .004)):
        for z0, z1, s in ((-.085, .085, 1),):
            t, c = .105 + j, .022; p.quad((a, 0, z1), (b, 0, z1), (b, t - c, z1), (a, t - c, z1), tex, paint); p.quad((a, t - c, z1), (b, t - c, z1), (b, t, z1 - c), (a, t, z1 - c), tex, paint); p.quad((a, t, z1 - c), (b, t, z1 - c), (b, t, z0 + c), (a, t, z0 + c), tex, paint)
            p.quad((b, t - c, z0), (a, t - c, z0), (a, t, z0 + c), (b, t, z0 + c), tex, paint); p.quad((b, 0, z0), (a, 0, z0), (a, t - c, z0), (b, t - c, z0), tex, paint)
@piece(w=2, h=.2)
def k_kerb(p): kerb(p, 'stone', 0)
@piece(w=2, h=.2)
def k_kerbr(p): kerb(p, 'woodP', .8)

# ------------------------------------------------------------ trees
def crown(p, blobs, n0, n1, texs, size, seed):
    """cards on the skin of a few balls, facing out and drooping a little; lit as the balls they stand on"""
    q = random.Random(seed); tot = sum(b[3] ** 2 for b in blobs)
    for bx, by, bz, br in blobs:
        n = max(3, round((n0 if p.lod == 0 else n1) * br * br / tot)); s = size * (1 if p.lod == 0 else 1.75)
        for i in range(n):
            t = (i + .5) / n; ph = math.acos(1 - 1.72 * t); th = math.pi * (1 + 5 ** .5) * i + q.uniform(-.3, .3); d = (math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th)); k = q.uniform(.5, 1.12) * br
            c = (bx + d[0] * k, by + d[1] * k * .82 - s * .42, bz + d[2] * k); yaw = math.atan2(d[0], d[2]) + q.uniform(-.5, .5); p.card(c, s * q.uniform(.9, 1.2), s * q.uniform(.9, 1.2), yaw, q.choice(texs), q.uniform(-.2, .7) * (1 - .4 * d[1]), sphere=(bx, by - br * .35, bz), shade=max(.35, min(1, .42 + .62 * (k / br - .5) + .3 * d[1])))

def limb(p, pts, r0, r1, sides): p.tube(pts, r0, 'bark', sides if p.lod == 0 else 4, r1=r1, leaf=True, vlen=1.2)

@piece(w=6, h=8)
def tree_ficus(p):
    """the boulevard's ficus: a grey forked trunk, a wide dark crown"""
    limb(p, [(0, 0, 0), (.04, .8, .02), (-.03, 1.7, .0), (.05, 2.5, .03)], .20, .15, 9); limb(p, [(0, 0, 0), (0, .16, 0)], .3, .2, 9)
    for a, b in (((.05, 2.4, .03), (1.3, 4.2, .5)), ((.05, 2.4, .03), (-1.2, 4.1, .3)), ((.05, 2.45, .03), (.1, 4.6, -1.0)), ((.0, 2.1, .0), (-.4, 3.8, 1.2))): m = V(a, b, .5); limb(p, [a, (m[0], m[1] - .12, m[2]), b], .11, .045, 6)
    crown(p, [(1.35, 4.7, .5, 1.45), (-1.3, 4.6, .3, 1.5), (.1, 5.5, -.8, 1.55), (-.35, 4.5, 1.35, 1.25), (.4, 5.6, .6, 1.3)], 230, 46, ('ficusA', 'ficusA', 'ficusB'), 1.05, 1)
@piece(w=4, h=6)
def tree_young(p):
    limb(p, [(0, 0, 0), (.06, 1.2, .03), (-.04, 2.3, .0), (.06, 3.4, .05)], .085, .04, 7); limb(p, [(-.0, 2.2, 0), (.6, 3.3, .3)], .04, .02, 5); limb(p, [(-.0, 2.3, 0), (-.6, 3.2, -.2)], .04, .02, 5)
    crown(p, [(.1, 4.1, 0, 1.15), (.65, 3.5, .35, .8), (-.65, 3.5, -.2, .85)], 120, 26, ('ficusA', 'ficusB', 'shrubB'), .8, 2)
@piece(w=5, h=11)
def tree_palm(p):
    """Washingtonia: a tall ringed trunk, a skirt of dead fronds, a round head"""
    limb(p, [(0, 0, 0), (.05, 2.5, 0), (.02, 5, .06), (-.04, 7.6, .02), (0, 8.9, 0)], .24, .15, 9); q = random.Random(9)
    for i in range(34 if p.lod == 0 else 13):
        t = i / (34 if p.lod == 0 else 13); el = 1.35 - t * 2.75; th = i * 2.399; L = 1.9; w = .66 if p.lod == 0 else 1.0; ca, sa = math.cos(th), math.sin(th); prev = (0, 8.95, 0); seg = 3 if p.lod == 0 else 2
        side = (-sa, 0, ca); e = el
        for k in range(seg):
            nx = tuple(prev[j] + (math.cos(e) * ca, math.sin(e), math.cos(e) * sa)[j] * L / seg for j in range(3)); A, B, C, D = [tuple(c[j] + side[j] * w / 2 * s for j in range(3)) for c, s in ((prev, -1), (prev, 1), (nx, 1), (nx, -1))]; N = lambda v: (lambda d, l: tuple(z / l for z in d))((v[0] * .8, .5 + (v[1] - 8.6), v[2] * .8), math.sqrt((v[0] * .8) ** 2 + (.5 + v[1] - 8.6) ** 2 + (v[2] * .8) ** 2) or 1)
            p.quad(A, B, C, D, 'frond', leaf=True, crop=(0, k / seg, 1, (k + 1) / seg), ns=[N(v) for v in (A, B, C, D)]); prev = nx; e -= .34
@piece(w=2, h=9)
def tree_cypress(p):
    limb(p, [(0, 0, 0), (0, 1.0, 0)], .12, .1, 6); q = random.Random(12); n = 90 if p.lod == 0 else 20
    for i in range(n): t = i / n; y = .5 + 7.0 * t; r = .72 * math.sin(math.pi * (.16 + .82 * t)) ** .8; th = i * 2.399; s = 1.0 if p.lod == 0 else 1.9; p.card((math.sin(th) * r * .7, y, math.cos(th) * r * .7), .72 * s, 1.35 * s, th, 'cypress', .1, sphere=(0, y - .6, 0))


if __name__ == '__main__':
    tot = [0, 0]
    for n in KIT:
        c = [sum(len(f) for f in make(n, l).f.values()) for l in (0, 1)]; tot[0] += c[0]; tot[1] += c[1]; print(f'{n:12s} {c[0]:5d} {c[1]:4d}')
    print(len(KIT), tot)
