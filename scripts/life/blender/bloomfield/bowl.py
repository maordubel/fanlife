"""LIFE · Bloomfield before the 2016 rebuild: the ground's geometry (README.md). Plain numpy, no bpy, so it can be tested
and measured on its own. Every face takes its picture from one trim sheet (trim.py), named by band; a tint goes in the
vertex colour. Real frame: metres, x east, y up, z south, y = 0 the grass. Measures: lib/life/hood/bloomfield/plan.json."""
import json, math, pathlib, struct
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
PLAN = json.loads((HERE.parents[3] / 'lib/life/hood/bloomfield/plan.json').read_text())
T = PLAN['trim']; TS = T['size']; TT = T['tall']; BAND = T['bands']; K = PLAN['bank']; GRASS = PLAN['own']['y']
CON, OLD, PALE = (.62, .565, .475), (.49, .445, .37), (.80, .77, .71)                          # weathered grey-beige; PALE is the worn edge of a stair
SEAT, ROYAL, PURPLE = (.40, .435, .475), (.03, .11, .46), (.050, .036, .17)     # overcast grey (the walk round the grass, c. 2010), the west block: blue below, violet above
OCHRE = (.74,.42,.17)                                                                     # the painted edge of the seats' stairs: seen orange to yellow; kept on the orange side (no yellow on this club's ground)
STRIP, RED, WHITE, BLUE, STEEL, SLATE, CREAM, BRICK = (.40, .17, .15), (.52, .05, .055), (.90, .90, .88), (.08, .27, .50), (.50, .52, .53), (.10, .115, .135), (.90, .83, .69), (.47, .060, .042)


def v3(a): return np.array(a, dtype=float)
def norm(a):
    n = np.linalg.norm(a); return a / n if n > 1e-9 else a


class Mesh:
    """quads by layer; a layer is one node of the GLB, `zone.what`"""
    def __init__(self): self.q, self.layer, self.rails = {}, 'bowl.con', []
    def quad(self, a, b, c, d, band, col=PALE, face=None, u=None, v=(0, 1), u0=0.0, uv=None, nor=None):
        """a→b runs along the band (u), a→d across it (v); `u` metres along (else measured); `v` the part of the band used"""
        p = [v3(a), v3(b), v3(c), v3(d)]; n = np.cross(p[1] - p[0], p[3] - p[0]) + np.cross(p[3] - p[2], p[1] - p[2])
        if np.linalg.norm(n) < 1e-7: return
        given = uv; L = u if u is not None else max(np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[3]))
        if band in BAND:
            f, h = BAND[band]; e = .012; lo, hi = f + e, f + h - e; va, vb = lo + (hi - lo) * v[0], lo + (hi - lo) * v[1]
            uv = [(u0 / TS, va / TT), ((u0 + L) / TS, va / TT), ((u0 + L) / TS, vb / TT), (u0 / TS, vb / TT)]
        else: H = np.linalg.norm(p[3] - p[0]); uv = [(u0, 0), (u0 + L, 0), (u0 + L, H), (u0, H)]
        uv = given or uv
        if face is not None and float(np.dot(n, v3(face))) < 0:
            p = [p[0], p[3], p[2], p[1]]; uv = [uv[0], uv[3], uv[2], uv[1]]
            if len(col) == 4: col = (col[0], col[3], col[2], col[1])
            if nor is not None: nor = (nor[0], nor[3], nor[2], nor[1])
        self.q.setdefault((self.layer, 'trim' if band in BAND else band), []).append((p, uv, col, nor))
    def box(self, c, half, axes, band='steel', col=STEEL, skip=()):
        """a box round `c`: half sizes along three axes"""
        X, Y, Z = (norm(v3(a)) * h for a, h in zip(axes, half)); c = v3(c)
        for i, (n, s, t) in enumerate(((X, Z, Y), (-X, Z, Y), (Y, X, Z), (-Y, X, Z), (Z, X, Y), (-Z, X, Y))):
            if i in skip: continue
            self.quad(c + n - s - t, c + n + s - t, c + n + s + t, c + n - s + t, band, col, n)
    def bar(self, a, b, w, col=STEEL, band='steel', d=None):
        """a square bar between two points"""
        a, b = v3(a), v3(b); ax = b - a; up = v3((0, 1, 0)) if abs(norm(ax)[1]) < .95 else v3((1, 0, 0)); s = norm(np.cross(ax, up)); t = norm(np.cross(s, ax))
        for n, m, h, k in ((s, t, w, d or w), (-s, t, w, d or w), (t, s, d or w, w), (-t, s, d or w, w)):
            self.quad(a + n * h / 2 - m * k / 2, b + n * h / 2 - m * k / 2, b + n * h / 2 + m * k / 2, a + n * h / 2 + m * k / 2, band, col, n)
    def tris(self): return {f'{l}|{m}': len(q) * 2 for (l, m), q in sorted(self.q.items())}
    def arrays(self, key):
        """merged arrays of one layer: positions, uv, colour, index (flat faces: every quad keeps its own corners)"""
        qs = self.q[key]; P = np.array([p for q in qs for p in q[0]], 'f4'); U = np.array([u for q in qs for u in q[1]], 'f4')
        C = np.array([q[2] if len(q[2]) == 4 else [q[2]] * 4 for q in qs], 'f4').reshape(-1, 3); n = len(qs); I = (np.arange(n)[:, None] * 4 + np.array([0, 1, 2, 0, 2, 3])).ravel()
        N = np.array([np.cross(q[0][1] - q[0][0], q[0][3] - q[0][0]) + np.cross(q[0][3] - q[0][2], q[0][1] - q[0][2]) if q[3] is None else (0, 0, 0) for q in qs]); N = np.repeat(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9), 4, axis=0)
        for i, q in enumerate(qs):
            if q[3] is not None: N[i * 4:i * 4 + 4] = q[3]
        return P, U, C, I, N.astype('f4')


# ───────────── the line of the bank ─────────────
def foot(c, k):
    """a riser's tint: dark where it meets the tread below (what holds a step's line from across the ground)"""
    c = tuple(c); d = tuple(x * k for x in c); return (d, d, c, c)


def smooth(a, k, wrap=True):
    w = np.exp(-.5 * (np.arange(-3 * k, 3 * k + 1) / k) ** 2); w /= w.sum(); n = len(w) // 2
    return np.convolve(np.r_[a[-n:], a, a[:n]], w, 'valid')


class Line:
    """the closed line of the bank's front, by metres along it: a point, the way out, the depths. `warp` lets the street's
    own outline take its place (street.py) with the same stands on it."""
    def __init__(self, pts, step=.25, soft=4.0):
        a = np.array(pts, float); n = len(a); t = np.arange(n * 12) / 12
        def cat(c):
            i = np.floor(t).astype(int); f = t - i; g = lambda k: c[(i + k) % n]
            return .5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3)
        c = np.stack([cat(a[:, k]) for k in range(a.shape[1])], 1); seg = np.r_[0, np.cumsum(np.hypot(*(np.roll(c[:, :2], -1, 0) - c[:, :2]).T))]; self.L = seg[-1]
        m = int(self.L / step); s = np.arange(m) * self.L / m; self.s, self.step = s, self.L / m
        self.c = np.stack([np.interp(s, seg, np.r_[c[:, k], c[0, k]]) for k in range(c.shape[1])], 1)
        tx, tz = (np.roll(self.c[:, 0], -2) - np.roll(self.c[:, 0], 2)), (np.roll(self.c[:, 1], -2) - np.roll(self.c[:, 1], 2))
        nx, nz = smooth(tz, int(soft / step)), smooth(-tx, int(soft / step)); sg = np.sign((nx * self.c[:, 0] + nz * self.c[:, 1]).sum()); h = np.hypot(nx, nz) * sg; self.n = np.stack([nx / h, nz / h], 1)
    def at(self, s):
        """x, z, nx, nz, depth to the rim, depth to the front wall"""
        f = (s % self.L) / self.step; i = int(f) % len(self.s); j = (i + 1) % len(self.s); f -= int(f)
        p = self.c[i] * (1 - f) + self.c[j] * f; n = self.n[i] * (1 - f) + self.n[j] * f; n = n / np.hypot(*n)
        return (*p[:2], *n, p[2], p[3])
    def near(self, x, z):
        """the place on the line whose way out passes closest to a point"""
        d = np.array([x, z]) - self.c[:, :2]; off = np.abs(d[:, 0] * self.n[:, 1] - d[:, 1] * self.n[:, 0]) + .15 * np.hypot(*d.T); return float(self.s[off.argmin()])
    def pt(self, s, d, y): x, z, nx, nz, *_ = self.at(s); return v3((x + nx * d, y, z + nz * d))


class Ground:
    """the stations round the bowl, with what stands at each: a stair, a mouth, the notch, the players' tunnel"""
    def __init__(self, line=None, step=4.2, era='seats'):
        self.l = l = line or Line(PLAN['line']['pts']); self.sc = 1.0
        S = lambda p: l.near(*p)
        self.stairs = [(S(p), .52) for p in PLAN['stairs']]
        self.voms = [(S(v['at']), v['w'] / 2, v.get('through', False)) for v in PLAN['vomitories']]
        n = PLAN['notch']; self.notch = (S(n['at']), n['w'] / 2); t = PLAN['tunnel']; self.tun = (S(t['at']), t['w'] / 2)
        if era == 'terrace': self.voms.append((*self.notch, True)); self.notch = (self.notch[0], -1)      # before the notch: the players' way out under the press box
        cuts = {0.0}
        for s, h in self.stairs + [self.notch, self.tun]: cuts |= {s - h, s + h} if h > 0 else set()
        for s, h, _ in self.voms: cuts |= {s - h, s + h, s - h - .16, s + h + .16}
        h = PLAN['own']['half']; self.edge = {}                                                     # the two sides of each of his own ends
        for i in range(len(l.s)):
            for z, k, e in (('east', 1, l.c[i][0] > 20), ('north', 0, l.c[i][1] < -20)):
                a, b = l.c[i][k], l.c[(i + 1) % len(l.s)][k]
                for g in (-h, h):
                    if e and (a - g) * (b - g) <= 0 and a != b: self.edge[(z, int(np.sign(g)))] = l.s[i] + l.step * (g - a) / (b - a)
        cuts |= set(self.edge.values()); cuts = sorted(c % l.L for c in cuts); st = [cuts[0]]
        for c in cuts[1:] + [cuts[0] + l.L]:
            a = st[-1]
            if c - a < .02: continue
            k = max(1, math.ceil((c - a) / step)); st += [a + (c - a) * i / k for i in range(1, k + 1)]
        self.st = st                                                                              # last = first + L
    def gap(self, s): return abs((s + self.l.L / 2) % self.l.L - self.l.L / 2)
    def on(self, s, spans): return next((x for x in spans if self.gap(s - x[0]) < x[1] - .01), None)
    def side(self, s):
        x, z, nx, nz, *_ = self.l.at(s); return ('east' if nx > 0 else 'west') if abs(nx) > .72 else ('south' if nz > 0 else 'north')
    def own(self, s):
        """the stretches his own end takes the place of (the family stand's on the east, the lads' behind the north goal)"""
        for z in ('east', 'north'):
            p, q = self.edge[(z, -1)], self.edge[(z, 1)]; mid = self.l.near(*((49, 0) if z == 'east' else (0, -60))); h = lambda e: (e - mid + self.l.L / 2) % self.l.L - self.l.L / 2
            if min(h(p), h(q)) < h(s) < max(h(p), h(q)): return z
        return 'bowl'
    def segs(self):
        for a, b in zip(self.st, self.st[1:]): m = (a + b) / 2; yield a, b, m


PARA = .55
def rim_y(D): return K['y'] + D / K['depth'] * K['riser']


def build(G, era='seats', outside=True, coarse=1, pave=True):
    """`era`: 'terrace' the open concrete before the seats, 'seats' the ground of the photographs"""
    rng = np.random.default_rng(5); bare = era == 'terrace'; TR = PLAN['terrace']
    M = Mesh(); M.era = era; l = G.l; P = l.pt; dp, rs, y0 = K['depth'], K['riser'], K['y']
    tint = lambda c, k=.05: tuple(np.clip(np.array(c) * (1 + (rng.random() * 2 - 1) * k), 0, 1))
    CS, CT = (CREAM, CREAM) if bare else (CON, OLD)
    for a, b, m in G.segs():
        zone = G.own(m); side = G.side(m); x, z, nx, nz, D, F = l.at(m); Da, Db = l.at(a)[4], l.at(b)[4]; Fa, Fb = l.at(a)[5], l.at(b)[5]; w = b - a
        inn, up = v3((-nx, 0, -nz)), v3((0, 1, 0)); stair = G.on(m, G.stairs); vom = G.on(m, G.voms); notch = G.on(m, [G.notch]); tun = G.on(m, [G.tun])
        vip = side == 'west' and PLAN['west']['vip'][0] < z < PLAN['west']['vip'][1]
        jamb = not vom and next((v for v in G.voms if G.gap(m - v[0]) < v[1] + .17), None)          # the mouth's side walls
        bands = TR['bands'][side] if bare else (); u0 = round(rng.random() * 16) * .5; put = lambda k: setattr(M, 'layer', f'{zone}.{k}')
        q = lambda d0, y_0, d1, y_1, band, col, f, da=None, **kw: M.quad(P(a, d0, y_0), P(b, d0, y_0), P(b, d1, y_1), P(a, d1, y_1), band, col, f, u=w, u0=u0, **kw)
        if notch: continue
        # the bank: a tread and a riser a row, cut by the rim's own line
        n = math.ceil(max(Da, Db) / dp - .02); seat = ROYAL if vip else SEAT; n = min(n, round(BOX / dp)) if vip and not bare else n
        r = 0
        while r < n:
            c = min(coarse, n - r); d0, d1, y = r * dp, (r + c) * dp, y0 + r * rs; ia, ib, oa, ob = min(d0, Da), min(d0, Db), min(d1, Da), min(d1, Db); depth = d0 + dp / 2
            open_ = (vom or jamb) and d0 < PLAN['vom']['depth'] - .01
            if not open_:
                put('con'); t = tint(BRICK if bare and stair else tuple(o * .62 + c_ * .38 for o, c_ in zip(OCHRE, CS)) if stair else CT, .06); ri = tint(BRICK, .12) if bare and (stair or r in bands) else tuple(k * .92 for k in t)
                if coarse == 1:
                    M.quad(P(a, ia, y), P(b, ib, y), P(b, ob, y), P(a, oa, y), 'step', t, up, u=w, u0=u0)
                    if d1 < max(Da, Db): M.quad(P(a, oa, y), P(b, ob, y), P(b, ob, y + rs), P(a, oa, y + rs), 'riser', foot(ri, .5 if bare else .7), inn, u=w, u0=u0)
                else: M.quad(P(a, ia, y), P(b, ib, y), P(b, ob, y + (ob - ib) / dp * rs), P(a, oa, y + (oa - ia) / dp * rs), 'step', t, up, u=w, u0=u0)
                if stair and coarse == 1 and min(Da, Db) > d1:                                   # the half step, its edge pale
                    M.quad(P(a, d1 - .4, y + rs / 2), P(b, d1 - .4, y + rs / 2), P(b, d1, y + rs / 2), P(a, d1, y + rs / 2), 'step', BRICK if bare else OCHRE, up, u=w, v=(0, .5)); M.quad(P(a, d1 - .4, y), P(b, d1 - .4, y), P(b, d1 - .4, y + rs / 2), P(a, d1 - .4, y + rs / 2), 'riser', BRICK if bare else tuple(k * .8 for k in OCHRE), inn, u=w, v=(0, .5))
                if not bare and not stair and min(Da, Db) > d0 + dp * .8 and coarse == 1:                      # the row of seats: the pan, then the back, unrolled
                    put('seats'); g = .04; e = tint(PURPLE if vip and r >= 6 else seat, .1); s0, s1, s2 = d1 - .46, d1 - .10, d1 - .04
                    ga, gb = a + g, b - g; k = lambda s, d, yy: P(s, d, y + yy)
                    M.quad(k(ga, s0, .42), k(gb, s0, .42), k(gb, s1, .38), k(ga, s1, .38), 'seat', e, up, u=w - 2 * g, u0=u0, v=(0, .46))
                    M.quad(k(ga, s1, .38), k(gb, s1, .38), k(gb, s2, .80), k(ga, s2, .80), 'seat', e, inn, u=w - 2 * g, u0=u0, v=(.46, 1))
                    M.quad(k(ga, s2, .80), k(gb, s2, .80), k(gb, s1 + .05, .36), k(ga, s1 + .05, .36), 'seatback', e, -inn, u=w - 2 * g, u0=u0)
            r += c
        put('con')
        if vom:                                                                                     # the open mouth: a flat floor, a dark door, walls round it
            dv, wall = PLAN['vom']['depth'], y0 + PLAN['vom']['depth'] / dp * rs
            q(0, y0, dv, y0, 'wall', tuple(k * .8 for k in OLD), up)
            big = vom[2]; h = 2.3
            q(dv, y0 + h, dv, wall + .75, 'wall', CON, inn, v=(.5, 1)); q(dv, y0, dv, y0 + h, 'paint', (.05, .05, .055), inn)
            q(dv, wall + .75, dv + .16, wall + .75, 'paint', CON, up); q(dv + .16, wall - .1, dv + .16, wall + .75, 'wall', CON, -inn, v=(.4, .9))
        if jamb:
            dv = PLAN['vom']['depth']
            for s, f in ((a, -1), (b, 1)):
                f3 = (P(b, 0, 0) - P(a, 0, 0)) * f
                M.quad(P(s, 0, y0), P(s, dv, y0), P(s, dv, y0 + dv / dp * rs + .75), P(s, 0, y0 + .95), 'wall', CON, f3)
            M.quad(P(a, 0, y0 + .95), P(b, 0, y0 + .95), P(b, dv, y0 + dv / dp * rs + .75), P(a, dv, y0 + dv / dp * rs + .75), 'paint', CON, up); q(0, y0, 0, y0 + .95, 'wall', CON, inn, v=(0, .6))
        # the cross aisle and the rows in front of it
        through = tun or (vom and vom[2])
        ai = K['aisle']; fw = .3; ra, rb = max(0, Fa - ai - fw), max(0, Fb - ai - fw); nr = 0 if through else int(round(min(ra, rb) / dp + .2))
        if not through: q(-ai, y0, 0, y0, 'step', tint(CT), up)
        front = ROYAL if side == 'west' else SEAT; dug = side == 'west' and any(p[0] < z < p[1] for p in PLAN['west']['dugouts'])
        if dug: nr = min(nr, 1)
        for r in range(nr):
            e0 = -ai - r * dp; y = y0 - (r + 1) * rs; last = r == nr - 1; e1a, e1b = (-Fa + fw, -Fb + fw) if last else (e0 - dp, e0 - dp)
            q(e0, y, e0, y + rs, 'riser', tint(BRICK if bare and (stair or r % 2) else CT), inn); M.quad(P(a, e1a, y), P(b, e1b, y), P(b, e0, y), P(a, e0, y), 'step', tint(BRICK if bare and stair else CT), up, u=w, u0=u0)
            if not stair and not bare:
                put('seats'); k = lambda s, d, yy: P(s, e0 + d, y + yy); ga, gb = a + .04, b - .04; e = tint(front, .1)
                M.quad(k(ga, -.46, .42), k(gb, -.46, .42), k(gb, -.10, .38), k(ga, -.10, .38), 'seat', e, up, u=w, u0=u0, v=(0, .46)); M.quad(k(ga, -.10, .38), k(gb, -.10, .38), k(gb, -.04, .80), k(ga, -.04, .80), 'seat', e, inn, u=w, u0=u0, v=(.46, 1)); put('con')
        yf = y0 - nr * rs
        if not through:
            if nr == 0: M.quad(P(a, -Fa + fw, y0), P(b, -Fb + fw, y0), P(b, -ai, y0), P(a, -ai, y0), 'step', tint(OLD), up, u=w)
            wt = yf + (.75 if nr else .95); wc = CREAM if bare else tuple(k * 1.35 for k in CON) if side in ('north', 'west') else CON
            M.quad(P(a, -Fa, 0), P(b, -Fb, 0), P(b, -Fb, wt), P(a, -Fa, wt), 'wall', wc, inn, u=w, u0=u0); M.quad(P(a, -Fa, wt), P(b, -Fb, wt), P(b, -Fb + fw, wt), P(a, -Fa + fw, wt), 'paint', wc, up); M.quad(P(a, -Fa + fw, yf), P(b, -Fb + fw, yf), P(b, -Fb + fw, wt), P(a, -Fa + fw, wt), 'wall', wc, -inn, v=(0, .5))
            if nr and not stair: q(-ai, y0, -ai, y0 + .55, 'wall', BRICK if bare else CON, inn, v=(.5, .85)); q(-ai + .12, y0, -ai + .12, y0 + .55, 'wall', CON, -inn, v=(.5, .85)); q(-ai, y0 + .55, -ai + .12, y0 + .55, 'paint', CON, up)
        else:                                                                                      # a way through at the grass: floor, cheeks, a dark door under the aisle
            M.quad(P(a, -Fa, .02), P(b, -Fb, .02), P(b, 0, .02), P(a, 0, .02), 'wall', STRIP if tun else OLD, up); q(-.4, .02, -.4, y0 - .3, 'paint', (.05, .05, .055), inn)
            q(-ai, y0 - .3, 0, y0 - .3, 'wall', OLD, -up); q(-ai, y0 - .3, -ai, y0 + .8, 'wall', CON, inn, v=(0, .7)); q(-ai, y0, 0, y0, 'step', OLD, up)
        for s, f in ((a, 1), (b, -1)):                                                             # its cheeks
            o = m + (a - m if s == a else b - m) * 1.02; me = through; ot = G.on(o, [G.tun]) or ((lambda v: v and v[2])(G.on(o, G.voms)))
            if me and not ot: Fs = l.at(s)[5]; M.quad(P(s, -Fs, 0), P(s, 0, 0), P(s, 0, y0 + .75), P(s, -Fs, y0 - .5), 'wall', CON, (P(b, 0, 0) - P(a, 0, 0)) * f)
        # the ground between the front wall and the grass: the red-brown strip
        def gx(s):                                                                                 # how far in the grass's edge is
            x_, z_, n1, n2, d_, f_ = l.at(s); return min(max([(abs(c_) - e_) / abs(n_) for c_, e_, n_ in ((x_, 38.0, n1), (z_, 56.4, n2)) if abs(n_) > .12]), 15)
        ga, gb = max(Fa, gx(a)), max(Fb, gx(b)); put('strip')
        M.quad(P(a, -ga, .015), P(b, -gb, .015), P(b, -Fb, .015), P(a, -Fa, .015), 'wall', STRIP, up, u=w, u0=u0, v=(.1, .9))
        # the rim: parapet, coping, the fence on it with its boards
        put('con'); ya, yb = rim_y(Da), rim_y(Db); h = PARA
        M.quad(P(a, Da, ya - rs), P(b, Db, yb - rs), P(b, Db, yb + h), P(a, Da, ya + h), 'wall', BRICK if bare else CON, inn, u=w, u0=u0); M.quad(P(a, Da, ya + h), P(b, Db, yb + h), P(b, Db + .3, yb + h), P(a, Da + .3, ya + h), 'paint', BRICK if bare else CON, up)
        put('rim'); M.quad(P(a, Da + .3, ya - 1.1), P(b, Db + .3, yb - 1.1), P(b, Db + .3, yb + h), P(a, Da + .3, ya + h), 'wall', CON, -inn, u=w, u0=u0)
        cor = (side == 'south' and x < -36) or (side == 'west' and z > 0)
        roofed = not bare and side == 'west' and -52 < z < 52                                      # (from 1993 the roof's own back stands here; the terrace GLB keeps its fence)
        if not roofed: (meshed if bare else fence)(M, G, zone, a, b, Da + .15, Db + .15, ya + h, yb + h, side, x, cor or not outside, tint)
        if bare and not through: pitch_fence(M, G, zone, a, b, Fa, Fb)
    if outside:
        import under; under.build(M, G, tint, zone=lambda s: G.own(s) + '-u', pave=pave); under.house(M, G, tint)
    if bare: press(M, G, tint); roof(M, tint); masts(M, old=True)
    else: notch_(M, G); awning(M); roof(M, tint); boxes(M, G); benches(M); masts(M)
    board(M, bare)
    for w in ('family', 'ultras'): own_end(M, G, w, tint, bare)
    if not outside: hung(M, era, tint); police(M, tint); jaffa(M)
    trees(M, 1.7 if bare else 1)
    return M


def fence(M, G, zone, a, b, da, db, ya, yb, side, x, bare, tint):
    P = G.l.pt; f = PLAN['fence']; H = f['h'] - PARA; x_, z_, nx, nz, *_ = G.l.at((a + b) / 2); inn = v3((-nx, 0, -nz)); M.layer = f'{zone}.fence'; k = max(1, round((b - a) / 2.5))
    for i in range(k + 1):
        t = i / k; s = a + (b - a) * t; d = da + (db - da) * t; y = ya + (yb - ya) * t
        if i < k: M.bar(P(s, d, y - .5), P(s, d, y + H), .09 if i % 2 == 0 else .05, STEEL)
    for y in (.35, .8, H): M.bar(P(a, da, ya + y), P(b, db, yb + y), .05, STEEL)
    if bare: return
    M.layer = f'{zone}.boards'; p0, p1 = f['panel'][0] - PARA, f['panel'][1] - PARA; i = int(a // 9)
    col = SLATE if side == 'south' or i % 5 in (1, 3) else RED                                              # plain cloth, no names (the photographs have adverts there)
    M.quad(P(a, da - .06, ya + p0), P(b, db - .06, yb + p0), P(b, db - .06, yb + p1), P(a, da - .06, ya + p1), 'panel', tint(col, .04), inn); M.quad(P(a, da + .06, ya + p0), P(b, db + .06, yb + p0), P(b, db + .06, yb + p1), P(a, da + .06, ya + p1), 'panel', tint(SLATE if side in ('south', 'north') else BLUE, .08), -inn)


def meshed(M, G, zone, a, b, da, db, ya, yb, side, x, bare, tint):
    """the old rim's fence: red posts, rust-red mesh, here and there a plain white board along its top"""
    P = G.l.pt; H = 2.45; x_, z_, nx, nz, *_ = G.l.at((a + b) / 2); inn = v3((-nx, 0, -nz)); M.layer = f'{zone}.fence'; k = max(1, round((b - a) / 2.4)); C = (.42, .07, .045)
    for i in range(k + 1):
        t = i / k; s = a + (b - a) * t; d = da + (db - da) * t; y = ya + (yb - ya) * t
        if i < k: M.bar(P(s, d, y - .3), P(s, d, y + H), .085, C)
    for y in (.06, H - .04): M.bar(P(a, da, ya + y), P(b, db, yb + y), .05, C)
    M.layer = f'{zone}.mesh'; M.quad(P(a, da, ya), P(b, db, yb), P(b, db, yb + H), P(a, da, ya + H), 'mesh', (.30, .05, .03), inn)
    if bare is not True and int(a // 13) % 3 == 1: M.layer = f'{zone}.boards'; [M.quad(P(a, da + e, ya + 1.45), P(b, db + e, yb + 1.45), P(b, db + e, yb + 2.4), P(a, da + e, ya + 2.4), 'panel', tint((.80, .78, .72), .05), f) for e, f in ((-.07, inn), (.07, -inn))]


def pitch_fence(M, G, zone, a, b, Fa, Fb):
    """the white mesh round the pitch, its posts bent back over the stand at the top (gone by 2000-2002)"""
    P = G.l.pt; M.layer = f'{zone}.fence'; k = max(1, round((b - a) / 2.6)); C = (.80, .80, .77); x_, z_, nx, nz, *_ = G.l.at((a + b) / 2)
    for i in range(k): t = i / k; s = a + (b - a) * t; d = -(Fa + (Fb - Fa) * t) - .35; M.bar(P(s, d, 0), P(s, d, 2.5), .075, C); M.bar(P(s, d, 2.5), P(s, d + .35, 2.95), .06, C)
    for y in (.1, 1.3, 2.5): M.bar(P(a, -Fa - .35, y), P(b, -Fb - .35, y), .04, C)
    M.layer = f'{zone}.mesh'; M.quad(P(a, -Fa - .35, .1), P(b, -Fb - .35, .1), P(b, -Fb - .35, 2.5), P(a, -Fa - .35, 2.5), 'mesh', C, v3((-nx, 0, -nz)))


def press(M, G, tint):
    """before the seats: the small white press box on the rim at the halfway line, the red shelter in the corner, the red
    double gate behind the north goal"""
    t = PLAN['terrace']; l = G.l; p = t['press']; s = l.near(*p['at']); x, z, nx, nz, D, F = l.at(s); o, u, up = v3((nx, 0, nz)), v3((-nz, 0, nx)), v3((0, 1, 0)); y = rim_y(D) - 1.2; c = l.pt(s, D - p['d'] / 2 + .2, y); M.layer = 'press.con'; W = (.80, .77, .70); h = p['h']
    M.box(c + up * h / 2, (p['w'] / 2, h / 2, p['d'] / 2), (u, up, o), 'wall', W, skip=(2, 3)); M.box(c + up * (h + .22), (p['w'] / 2 + .4, .22, p['d'] / 2 + .4), (u, up, o), 'panel', W)
    for i in range(4):
        q = c - o * (p['d'] / 2 + .03) + u * ((i - 1.5) * p['w'] / 4.3) + up * 2.15; M.quad(q - u * .5 - up * .5, q + u * .5 - up * .5, q + u * .5 + up * .5, q - u * .5 + up * .5, 'paint', (.07, .10, .115), -o); M.bar(q - u * .56 - up * .55 - o * .02, q + u * .56 - up * .55 - o * .02, .08, W)
    q = c - o * (p['d'] / 2 + .04) + u * 1.9 + up * .9; M.quad(q - u * .55 - up * .85, q + u * .55 - up * .85, q + u * .55 + up * .4, q - u * .55 + up * .4, 'panel', BRICK, -o)
    x, z = t['shelter']; s = l.near(x * 1.05, z * 1.05); x_, z_, nx, nz, D, F = l.at(s); o, u = v3((nx, 0, nz)), v3((-nz, 0, nx)); c = l.pt(s, -F - 1.9, 0); q = lambda a_, y_, d_: c + u * a_ + o * d_ + up * y_                                  # the shelter
    M.quad(q(-2.3, 2.15, -1.0), q(2.3, 2.15, -1.0), q(2.3, 2.75, 1.3), q(-2.3, 2.75, 1.3), 'roof', (.85, .85, .83), up); M.quad(q(-2.3, 2.1, -1.0), q(2.3, 2.1, -1.0), q(2.3, 2.7, 1.3), q(-2.3, 2.7, 1.3), 'roof', (.4, .1, .08), -up); M.quad(q(-2.2, 0, 1.1), q(2.2, 0, 1.1), q(2.2, 2.6, 1.1), q(-2.2, 2.6, 1.1), 'panel', BRICK, -o)
    for e in (-1, 1): [M.quad(q(2.2 * e, 0, -.8), q(2.2 * e, 0, 1.1), q(2.2 * e, 2.6, 1.1), q(2.2 * e, 2.15, -.8), 'panel', BRICK, f) for f in (u, -u)]; M.bar(q(2.2 * e, 0, -.9), q(2.2 * e, 2.15, -.9), .09, WHITE)
    M.box(q(0, .45, .6), (2.0, .04, .22), (u, up, o), 'panel', (.7, .68, .62))
    s, h = G.tun; x_, z_, nx, nz, D, F = l.at(s); o, u = v3((nx, 0, nz)), v3((-nz, 0, nx)); c = l.pt(s, -F + .12, 0)                                                                       # the gate
    for e in (-1, 1): a, b = c + u * e * .04, c + u * e * h; M.quad(a, b, b + up * 2.5, a + up * 2.5, 'panel', BRICK, -o); M.bar(a - o * .06 + up * .15, b - o * .06 + up * 2.35, .09, WHITE); [M.bar(k - o * .05, k - o * .05 + up * 2.6, .10, WHITE) for k in (b,)]


def notch_(M, G):
    """the break at the halfway line of the east stand: a ramp from the grass, a deck, a small white canopy"""
    P = G.l.pt; s0, h = G.notch; l = G.l; a, b = s0 - h, s0 + h; x, z, nx, nz, D, F = l.at(s0); r = PLAN['notch']['ramp']; y0 = K['y']; M.layer = 'east.con'; up = (0, 1, 0); inn = v3((-nx, 0, -nz)); L = b - a; d = r - F
    M.quad(P(a, -F - 6, .015), P(b, -F - 6, .015), P(b, -F, .015), P(a, -F, .015), 'wall', STRIP, up, u=L)
    M.quad(P(a, -F, .02), P(b, -F, .02), P(b, d, .35), P(a, d, .35), 'wall', STRIP, up, u=L); M.quad(P(a, d, .35), P(b, d, .35), P(b, d, y0 + .1), P(a, d, y0 + .1), 'wall', CON, inn)
    M.quad(P(a, d, y0 + .1), P(b, d, y0 + .1), P(b, D, y0 + .1), P(a, D, y0 + .1), 'step', CON, up, u=L); M.quad(P(a, D, y0 + .1), P(b, D, y0 + .1), P(b, D, rim_y(D) + .95), P(a, D, rim_y(D) + .95), 'wall', OLD, inn)
    for s, f in ((a, 1), (b, -1)):
        o = (P(b, 0, 0) - P(a, 0, 0)) * f; n = 8
        for i in range(n):
            d0, d1 = -F + (D + F) * i / n, -F + (D + F) * (i + 1) / n; t = lambda d_: y0 + max(0, d_) / 2 + .7 if d_ > -1.9 else y0 + (d_ + 1.9) / 2 + .7
            e = 0 if d1 < 12 else y0 - .5; [M.quad(P(s, d0, e), P(s, d1, e), P(s, d1, t(d1)), P(s, d0, t(d0)), 'wall', CON, k) for k in (o, -o)]
        M.layer = 'east.fence'; M.bar(P(s, 0, y0 + 1.6), P(s, D, rim_y(D) + 1.6), .05)
        for i in range(8): e = D * i / 7; M.bar(P(s, e, y0 + e / 2 + .6), P(s, e, y0 + e / 2 + 1.6), .05)
        M.layer = 'east.con'


BOX = 10.8


def awning(M):
    """the players' way out: a blue awning on hoops from the grass to the wall, its edge in scallops with a white hem, white
    sheets down its sides, the wall at its end with the boards on it (the walk round the grass, c. 2010)"""
    A = PLAN['tunnelTop']['awning']; z0, h, y0, up_ = A['z'], A['half'], A['eaves'], A['rise']; n = 8; BLU, HEM, SHEET = (.022, .055, .22), (.85, .85, .82), (.74, .71, .62); M.layer = 'canopy.con'
    arc = lambda k, r=1.0: (z0 - h * r * math.cos(math.pi * k / n), y0 + A['side'] + (up_ - A['side']) * r * math.sin(math.pi * k / n)); bays = np.linspace(A['x0'], A['x1'], 5)
    for i, (a, b) in enumerate(zip(bays, bays[1:])):
        for k in range(n):
            (p, q), (r, t) = arc(k), arc(k + 1); o = v3((0, (q + t) / 2 - y0 + .3, (p + r) / 2 - z0)); c = tuple(v * (1.12 if i % 2 else .92) for v in BLU); d = .05 * math.sin(math.pi * (k + .5) / n)
            M.quad((a, q, p), (b, q - d, p), (b, t - d, r), (a, t, r), 'paint', c, o); M.quad((a, q - .02, p), (b, q - d - .02, p), (b, t - d - .02, r), (a, t - .02, r), 'paint', tuple(v * .5 for v in BLU), -o)
        for sg in (-1, 1):
            z = z0 + sg * h; m = 5; [M.quad((a, y0, z), (b, y0, z), (b, y0 + A['side'], z), (a, y0 + A['side'], z), 'paint', tuple(v * (1.12 if i % 2 else .92) for v in BLU), (0, 0, f)) for f in (1, -1)]
            for j in range(m):                                                                      # the scallops: two slopes to each, a white hem under
                x_ = [a + (b - a) * (j + f) / m for f in (0, .28, .72, 1)]; y_ = [y0 - .10, y0 - .30, y0 - .30, y0 - .10]
                for f in (1, -1):
                    for u in range(3): M.quad((x_[u], y_[u], z), (x_[u + 1], y_[u + 1], z), (x_[u + 1], y0 + .02, z), (x_[u], y0 + .02, z), 'paint', BLU, (0, 0, f)); M.quad((x_[u], y_[u] - .045, z + sg * .006 * f), (x_[u + 1], y_[u + 1] - .045, z + sg * .006 * f), (x_[u + 1], y_[u + 1] + .01, z + sg * .006 * f), (x_[u], y_[u] + .01, z + sg * .006 * f), 'paint', HEM, (0, 0, f))
            if i: [M.quad((a + .05, .15, z - sg * .04), (b - .05, .22, z - sg * .04), (b - .05, y0 - .02, z - sg * .04), (a + .05, y0 - .02, z - sg * .04), 'panel', SHEET, (0, 0, f)) for f in (1, -1)]
            else: M.bar((a, 1.0, z), (b, 1.0, z), .05); M.bar((a, .5, z), (b, .5, z), .04)
    for x in bays:                                                                                  # the hoops
        for sg in (-1, 1): M.bar((x, 0, z0 + sg * h), (x, y0, z0 + sg * h), .07)
        for k in range(n): (p, q), (r, t) = arc(k, .965), arc(k + 1, .965); M.bar((x + .05, q - .04, p), (x + .05, t - .04, r), .06)
    x = A['x0'] - .01                                                                               # the front: cloth to the top of the hoop, the scallops under it
    for k in range(n): (p, q), (r, t) = arc(k), arc(k + 1); M.quad((x, y0 - .02, p), (x, y0 - .02, r), (x, t, r), (x, q, p), 'paint', BLU, (-1, 0, 0))
    for k in range(6): a, b = z0 - h + 2 * h * k / 6, z0 - h + 2 * h * (k + 1) / 6; m = (a + b) / 2; M.quad((x, y0 - .12, a), (x, y0 - .32, m - .1), (x, y0 - .32, m + .1), (x, y0 - .12, b), 'paint', BLU, (-1, 0, 0)); M.quad((x, y0 - .12, a), (x, y0 - .12, b), (x, y0, b), (x, y0, a), 'paint', BLU, (-1, 0, 0)); M.bar((x - .01, y0 - .33, m - .1), (x - .01, y0 - .33, m + .1), .03, HEM); M.bar((x - .01, y0 - .12, a), (x - .01, y0 - .33, m - .1), .03, HEM); M.bar((x - .01, y0 - .33, m + .1), (x - .01, y0 - .12, b), .03, HEM)
    t = PLAN['tunnelTop']; z = t['z']; bx = t['board'][0] + .08                                       # the wall at its end: white sheets, a dark way through
    for a, b in ((z[0], z0 - h), (z0 + h, z[1])): M.quad((bx, .2, a), (bx, .2, b), (bx, t['board'][1], b), (bx, t['board'][1], a), 'panel', SHEET, (-1, 0, 0))
    M.quad((bx, .2, z0 - h), (bx, .2, z0 + h), (bx, t['board'][1], z0 + h), (bx, t['board'][1], z0 - h), 'paint', (.03, .03, .035), (-1, 0, 0))
    c, fw, u, v = v3((bx - .35, 3.0, z[0] - .15)), norm(v3((-1, .55, -.35))), v3((0, 0, 0)), None; u = norm(np.cross(fw, (0, 1, 0))); v = np.cross(u, fw); ring = [c + (u * math.cos(k * math.pi / 5) + v * math.sin(k * math.pi / 5)) * .42 for k in range(10)]   # the dish of the television crew
    for k in range(10): [M.quad(c - fw * .1, ring[k], ring[(k + 1) % 10], c - fw * .1 + v * .001, 'paint', (.70, .71, .72), f) for f in (fw, -fw)]
    M.bar(c - fw * .1, c + fw * .35, .03); M.bar(c - fw * .1, (bx, 2.4, z[0] - .1), .06)


def boxes(M, G):
    """the glazed boxes across the top of the west block: two dark bands of glass between white ones, under the roof"""
    l = G.l; z0, z1 = PLAN['west']['vip']; zs = np.linspace(z0 + .2, z1 - .2, 9); P = lambda z, d, y: (lambda q: v3((q[0], y, z)))(l.pt(l.near(-49.6, z), d, 0)); inn, up = (1, 0, 0), (0, 1, 0); M.layer = 'west.con'
    y0 = K['y'] + BOX / K['depth'] * K['riser']; rows = ((y0 - .1, y0 + .9, 0), (y0 + .9, y0 + 2.3, 1), (y0 + 2.3, y0 + 2.75, 0), (y0 + 2.75, y0 + 4.15, 1), (y0 + 4.15, y0 + 4.7, 0))
    for a, b in zip(zs, zs[1:]):
        for lo, hi, glass in rows:
            d = BOX + (.22 if glass else 0); M.quad(P(a, d, lo), P(b, d, lo), P(b, d, hi), P(a, d, hi), 'paint' if glass else 'panel', (.030, .036, .045) if glass else (.74, .75, .75), inn)
            if glass: M.bar(P(a, BOX + .1, lo), P(a, BOX + .1, hi), .1, (.66, .67, .68))
        M.quad(P(a, BOX, rows[-1][1]), P(b, BOX, rows[-1][1]), P(b, 15.4, rows[-1][1]), P(a, 15.4, rows[-1][1]), 'panel', (.5, .5, .5), up)
    for z, f in ((zs[0], -1), (zs[-1], 1)): M.quad(P(z, BOX, y0 - .1), P(z, 15.4, y0 + 1.5), P(z, 15.4, rows[-1][1]), P(z, BOX, rows[-1][1]), 'panel', (.62, .63, .63), (0, 0, f))


def hung(M, era, tint):
    """the boards' own bodies: a sheet and its back, an edge of steel, legs where nothing else holds them. The poster on the
    face is the game's (boards.json, look/outdoorPrint.ts), three centimetres in front"""
    for b in json.loads((HERE.parents[3] / 'lib/life/hood/bloomfield/boards.json').read_text())[era]:
        if b['ad'] == 'awning': continue
        p = [v3(q) for q in b['p']]; n = norm(np.cross(p[1] - p[0], p[3] - p[0])); n = n if np.dot(n, (-p[0][0], 0, -p[0][2])) > 0 else -n; M.layer = {'board': 'board.steel'}.get(b['zone'], b['zone'] + '.boards'); q = [x - n * .03 for x in p]
        M.quad(*q, 'panel', tint((.62, .61, .58), .04), n); M.quad(*[x - n * .05 for x in q], 'panel', tint((.34, .35, .36), .06), -n)
        for i in range(4): M.bar(q[i] - n * .025, q[(i + 1) % 4] - n * .025, .07, (.42, .43, .44))
        if b['ad'] in ('tunnel', 'oval', 'name'):
            for t in np.linspace(.06, .94, 5): f = p[0] + (p[1] - p[0]) * t - n * .14; g = p[3] + (p[2] - p[3]) * t - n * .14; M.bar(f - v3((0, 1.6, 0)), g, .08); M.bar(f - v3((0, .3, 0)) - n * 1.1, g - v3((0, .3, 0)), .05)


def police(M, tint):
    """over the north rim, east of the halfway line: the long pale building with a square tower and a red and white lattice mast
    (the walk round the grass, frames 55 to 62: by bearing, its distance a judgement)"""
    M.layer = 'trees.con'; W = (.66, .56, .42); X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1); z = -118; M.box((41, 7.6, z - 7), (21, 7.6, 7), (X, Y, Z), 'wall', W, skip=(3,)); M.box((41, 15.4, z - 7), (21.3, .35, 7.3), (X, Y, Z), 'paint', PALE); M.box((40.5, 19.5, z - 6), (3.4, 4.6, 3.4), (X, Y, Z), 'wall', W, skip=(3,)); M.box((40.5, 24.3, z - 6), (3.8, .3, 3.8), (X, Y, Z), 'paint', PALE)
    for y in (6.2, 9.4, 12.6):
        for i in range(17): x = 21.8 + i * 2.4; M.quad((x - .55, y - .8, z + .03), (x + .55, y - .8, z + .03), (x + .55, y + .8, z + .03), (x - .55, y + .8, z + .03), 'paint', (.06, .065, .075), Z)
    for y in (18.6, 21.8): [M.quad((x - .6, y - .9, z - 2.57), (x + .6, y - .9, z - 2.57), (x + .6, y + .9, z - 2.57), (x - .6, y + .9, z - 2.57), 'paint', (.06, .065, .075), Z) for x in (39.2, 41.8)]
    n = 10; r = lambda k: 1.5 - 1.1 * k / n; c = lambda k, a: v3((40.5 + r(k) * [-1, 1, 1, -1][a % 4], 24.5 + 2.1 * k, z - 6 + r(k) * [-1, -1, 1, 1][a % 4]))
    for k in range(n):
        C = (.52, .06, .05) if k % 4 < 2 else (.80, .79, .77)
        for a in range(4): M.bar(c(k, a), c(k + 1, a), .16, C); M.bar(c(k, a), c(k + 1, a + 1), .09, C); M.bar(c(k + 1, a), c(k + 1, a + 1), .09, C)


def jaffa(M):
    """beyond the south-west corner: a pale block of seven floors, a long ochre house with a cream end, a round dark tower
    (the walk round the grass, frames 22 to 32: bearings measured from the corner's mast, the distances a judgement)"""
    M.layer = 'trees.con'; eye = (38.0, -1.9); at = lambda th, D: (eye[0] + D * math.sin(th), eye[1] - D * math.cos(th)); PANE = (.05, .055, .065)
    def wall(p, q, top, col, cols, rows, y0=3.0, tall=1.5, wide=.5):
        p, q = np.array(p), np.array(q); d = (q - p) / np.hypot(*(q - p)); n = np.array([-d[1], d[0]]); n = n if np.dot(n, np.array(eye) - p) > 0 else -n; W = lambda t, y, o=0.0: (*(lambda v: (v[0], y, v[1]))(p + (q - p) * t + n * o),); f = (n[0], 0, n[1])
        M.quad(W(0, 0), W(1, 0), W(1, top), W(0, top), 'wall', col, f, u=float(np.hypot(*(q - p))) / 3); M.quad(W(0, top - .5, .15), W(1, top - .5, .15), W(1, top + .3, .15), W(0, top + .3, .15), 'paint', tuple(v * .8 for v in col), f)
        for i in range(cols):
            for j in range(rows): t = (i + .5) / cols; h = wide * .5 / cols; y = y0 + (top - y0 - 1) * j / rows + .6; M.quad(W(t - h, y, .05), W(t + h, y, .05), W(t + h, y + tall, .05), W(t - h, y + tall, .05), 'paint', PANE, f)
    PALEW, OCH, CRM = (.60, .52, .43), (.62, .40, .24), (.66, .56, .42)
    a, m, b = at(3.762, 178), at(3.825, 170), at(3.905, 176); wall(a, m, 25.8, PALEW, 6, 7, tall=1.2); wall(m, b, 26.6, PALEW, 6, 7, tall=1.2); M.bar((m[0], 26, m[1]), (m[0], 35, m[1]), .5, (.3, .3, .32))
    a, b, c = at(3.847, 168), at(3.958, 140), at(4.012, 146); wall(a, b, 19.6, OCH, 12, 5, wide=.42); wall(b, c, 20.5, CRM, 3, 4, wide=.3)
    x, z = at(4.017, 158); n = 14; P = lambda k, y: (x + 4.5 * math.cos(2 * math.pi * k / n), y, z + 4.5 * math.sin(2 * math.pi * k / n))
    for k in range(n): o = (math.cos(2 * math.pi * (k + .5) / n), 0, math.sin(2 * math.pi * (k + .5) / n)); M.quad(P(k, 0), P(k + 1, 0), P(k + 1, 24), P(k, 24), 'paint', (.12, .13, .145), o); M.quad(P(k, 23.3), P(k + 1, 23.3), P(k + 1, 24.4), P(k, 24.4), 'paint', (.20, .21, .23), o)


def roof(M, tint):
    """the long white roof over the west stand, from 1993: its front edge dark blue, small lamps along it"""
    M.layer = 'roof.con'; R = PLAN['roof']; n = 24
    def curve(pts, t):
        p = np.array(pts, float)[:, [0, 2, 1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s /= s[-1]; f = lambda x: v3([np.interp(x, s, p[:, k]) for k in range(3)])
        return (f(max(0, t - .04)) + f(t) * 2 + f(min(1, t + .04))) / 4 if 0 < t < 1 else f(t)
    f, b = [curve(R['front'], i / n) for i in range(n + 1)], [curve(R['back'], i / n) for i in range(n + 1)]; up, dn = (0, 1, 0), (0, -1, 0)
    lift = v3((0, .28, 0))
    for i in range(n):
        m0, m1 = (f[i] + b[i]) / 2, (f[i + 1] + b[i + 1]) / 2; w = np.linalg.norm(f[i + 1] - f[i])
        for a, c, d, e in ((f[i], f[i + 1], m1, m0), (m0, m1, b[i + 1], b[i])):                      # the ribs run from front to back
            M.quad(a, e, d, c, 'roof', tint(PALE, .02), up, v=(0, 1) if i % 2 else (1, 0)); M.quad(a - lift, e - lift, d - lift, c - lift, 'roof', (.105, .11, .135), dn)
        o = v3((1, 0, 0)); M.quad(f[i] - lift * 2.6, f[i + 1] - lift * 2.6, f[i + 1] + lift * .3, f[i] + lift * .3, 'paint', (.045, .09, .23), o); M.quad(f[i] - lift * 2.6, f[i + 1] - lift * 2.6, f[i + 1] + lift * .3, f[i] + lift * .3, 'paint', (.10, .11, .14), -o); M.quad(b[i] - lift * 1.6, b[i + 1] - lift * 1.6, b[i + 1], b[i], 'paint', WHITE, -o)
    for e, s in ((0, -1), (n, 1)): M.quad(f[e] - lift, b[e] - lift, b[e], f[e], 'paint', WHITE, (0, 0, s))
    DIM = (.24, .25, .27)                                                                          # from the grass the roof is one dark sheet, its lattice hardly paler
    M.layer = 'roof.steel'
    for i in range(0, n + 1, 2):                                                                   # a cantilever truss a bay: two chords, the web, a column at the back
        A, B = f[i] - v3((0, .45, 0)), b[i] - v3((0, .4, 0)); d = B - A; C, E = A + d * .06, B - v3((0, 2.3, 0))
        M.bar(A, B, .14, DIM); M.bar(C, E, .14, DIM); k = 7
        for j in range(k): p, q = A + d * (.06 + .94 * j / k), C + (E - C) * (j + 1) / k; M.bar(p, q, .08, DIM); M.bar(q, A + d * (.06 + .94 * (j + 1) / k), .08, DIM)
        M.bar((B[0] + .4, 6, B[2]), B, .34, DIM); s = B * .28 + A * .72
    for i in range(n):                                                                             # the lattice girder along the front edge, small lamps on it
        A, B = f[i] - v3((.3, .5, 0)), f[i + 1] - v3((.3, .5, 0)); dn1 = v3((0, 1.05, 0)); h = (A + B) / 2 - dn1
        M.bar(A, B, .11, DIM); M.bar(A - dn1, B - dn1, .11, DIM); M.bar(A, h, .06, DIM); M.bar(h, B, .06, DIM); M.bar(A, A - dn1, .07, DIM)
        M.box(f[i] + v3((.15, .28, 0)), (.12, .13, .2), ((1, 0, 0), (0, 1, 0), (0, 0, 1)), 'paint', (.06, .06, .065))


def benches(M):
    dn, up = (0, -1, 0), (0, 1, 0)
    for z0, z1 in PLAN['west']['dugouts']:                                                            # the benches: a clear-backed shelter at the grass
        zs = np.linspace(z0 + .6, z1 - .6, 5); x = -43.4; M.layer = 'west.con'
        for a, c in zip(zs, zs[1:]):
            M.quad((x + 2.1, 2.1, a), (x + 2.1, 2.1, c), (x + .2, 2.35, c), (x + .2, 2.35, a), 'panel', WHITE, up); M.quad((x + 2.1, 2.08, a), (x + 2.1, 2.08, c), (x + .2, 2.33, c), (x + .2, 2.33, a), 'panel', OLD, dn); M.quad((x, .3, a), (x, .3, c), (x + .2, 2.35, c), (x + .2, 2.35, a), 'panel', (.55, .66, .75), (1, 0, 0))
            M.quad((x + .9, .45, a), (x + .9, .45, c), (x + .5, .45, c), (x + .5, .45, a), 'seat', ROYAL, up, v=(0, .46)); M.quad((x + .5, .42, a), (x + .5, .42, c), (x + .42, .95, c), (x + .42, .95, a), 'seat', ROYAL, (1, 0, 0), v=(.46, 1))
        for z in zs: M.bar((x + 2.1, 0, z), (x + 2.1, 2.1, z), .07, WHITE)


def masts(M, old=False):
    """four tall plain shafts outside the corners (upright: the lens is what makes them lean in the photographs), a braced
    platform at the top opening toward the pitch, the lamps on its front"""
    m = PLAN['mast']; H, top, W = m['shaft'], m['top'], m['wide']
    for x, z in PLAN['masts']:
        if old: old_mast(M, x, z); continue
        M.layer = 'masts.con'; o = norm(v3((-x, 0, -z))); u = v3((-o[2], 0, o[0])); c = v3((x, 0, z)); n = 5
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; w0, w1 = 1.15 - .45 * t0, 1.15 - .45 * t1; y_0, y_1 = v3((0, (top - 1) * t0, 0)), v3((0, (top - 1) * t1, 0))
            for f, g in ((o, u), (-o, u), (u, o), (-u, o)): M.quad(c + f * w0 - g * w0 + y_0, c + f * w0 + g * w0 + y_0, c + f * w1 + g * w1 + y_1, c + f * w1 - g * w1 + y_1, 'wall', CON, f)
        M.box(c + v3((0, .3, 0)), (1.7, .3, 1.7), (o, (0, 1, 0), u), 'wall', CON, skip=(3,))
        M.layer = 'masts.steel'; reach = 3.4; rows = 5; hh = top - H; tilt = .28; F = lambda s, k, e=0: c + o * (reach - hh * k * tilt + hh * tilt * .5 - e) + u * s * W / 2 + v3((0, H + hh * k, 0)); GAL = (.62, .63, .63)
        for e in (0, 1.1):                                                                          # a box girder: two faces a metre apart
            for k in (0, .5, 1): M.bar(F(-1, k, e), F(1, k, e), .15, GAL)
            for s in (-1, -.5, 0, .5, 1): M.bar(F(s, 0, e), F(s, 1, e), .11, GAL)
            for s in (-1, -.5, 0, .5): M.bar(F(s, 0, e), F(s + .5, .5, e), .07, GAL); M.bar(F(s + .5, .5, e), F(s, 1, e), .07, GAL)
        for s in (-1, -.5, 0, .5, 1):
            for k in (0, .5, 1): M.bar(F(s, k), F(s, k, 1.1), .08, GAL)
            M.bar(F(s, 0), F(s, .5, 1.1), .06, GAL)
        P0, P1 = c + v3((0, H + .4, 0)), c + v3((0, top - .8, 0))
        for s in (-1, 1):                                                                           # the arms from the shaft out to its ends
            for A, B, w in ((P0 - v3((0, 1.9, 0)), F(s, 0, 1.1), .17), (P0, F(s, 0, 1.1), .13), (P1, F(s, 1, 1.1), .15), (P0 + (P1 - P0) * .5, F(s, .5, 1.1), .12), (P0, F(s, .5, 1.1), .08), (P0 + (P1 - P0) * .5, F(s, 1, 1.1), .08), (P0 + (P1 - P0) * .5, F(s, 0, 1.1), .08)): M.bar(A, B, w, GAL)
        for k in (0, .5):                                                                           # two decks of grating with a rail, plates behind the lamps
            up_ = v3((0, .10, 0)); q = [F(-1, k, .1) + up_, F(1, k, .1) + up_, c + u * .75 + v3((0, H + hh * k + .1, 0)), c - u * .75 + v3((0, H + hh * k + .1, 0))]
            M.quad(*q, 'panel', GAL, (0, 1, 0)); M.quad(*[p - v3((0, .07, 0)) for p in q], 'panel', tuple(x * .5 for x in GAL), (0, -1, 0))
            for s in (-1, 1): r0, r1 = F(s, k, 1.1) + v3((0, 1.05, 0)), c + u * s * .75 + v3((0, H + hh * k + 1.05, 0)); M.bar(r0, r1, .05, GAL)
        for i in range(4):
            s0, s1 = -1 + i * .5 + .02, -1 + (i + 1) * .5 - .02
            for k0, k1 in ((.02, .3), (.52, .8)): pq = [F(s0, k0, .3), F(s1, k0, .3), F(s1, k1, .3), F(s0, k1, .3)]; M.quad(*pq, 'panel', GAL, -o); M.quad(*[p + o * .05 for p in pq], 'panel', GAL, o)
        M.layer = 'masts.lamps'; fw = norm(F(0, .5) - c - v3((0, (H + top) / 2, 0))); fw = norm(fw - v3((0, .3, 0))); vv = norm(np.cross(fw, u)); vv = vv if vv[1] > 0 else -vv
        for j in range(rows):
            for i in range(9):
                p = F(-1 + (i + .5) * 2 / 9, (j + .5) / rows) + fw * .22; r = .37; oc = [p + u * math.cos(t) * r + vv * math.sin(t) * r for t in [(k + .5) * math.pi / 4 for k in range(8)]]
                for f in ((0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)): M.quad(*[oc[k] for k in f], 'lamp', WHITE, fw)
                M.layer = 'masts.steel'; M.box(p - fw * .16, (.14, .3, .3), (fw, vv, u), 'steel', (.42, .43, .45), skip=(0,)); M.layer = 'masts.lamps'


def old_mast(M, x, z):
    """the mast of the owner's street pictures: a tall round concrete pole, ringed, a plain rack of lamps on its head"""
    top = PLAN['mast']['top']; c = v3((x, 0, z)); o = norm(v3((-x, 0, -z))); u = v3((-o[2], 0, o[0])); H = top - 3.4; n = 10; M.layer = 'masts.con'; R_ = lambda y: .82 - .47 * y / H; ys = [0, .5, .5, *np.linspace(1.2, H, 9)]; rr = [1.15, 1.15, .9, *[R_(y) for y in np.linspace(1.2, H, 9)]]; C = (.74, .72, .67)
    ring = lambda y, r: [c + (o * math.cos(k * 2 * math.pi / n) + u * math.sin(k * 2 * math.pi / n)) * r + v3((0, y, 0)) for k in range(n)]
    for y0, y1, r0, r1 in zip(ys, ys[1:], rr, rr[1:]):
        A, B = ring(y0, r0), ring(y1, r1); f = [norm(p - c - v3((0, y0, 0))) for p in A]
        for k in range(n): j = (k + 1) % n; M.quad(A[k], A[j], B[j], B[k], 'wall', C, f[k] + f[j] + (v3((0, .1, 0)) if y0 == y1 else 0), u0=k * .5, nor=None if y0 == y1 else [f[k], f[j], f[j], f[k]])
    M.layer = 'masts.steel'; w, rows, cols = 2.5, 5, 6; F = lambda i, j: c + o * .75 + u * (i / cols * 2 - 1) * w + v3((0, H - .3 + j / rows * 3.9, 0)) + o * (.5 - j / rows * .5)
    for j in range(rows + 1): M.bar(F(0, j), F(cols, j), .09, STEEL); M.bar(F(cols / 2, j), c + v3((0, H - .4 + j / rows * 3.4, 0)), .08, STEEL)
    for i in range(0, cols + 1, 2): M.bar(F(i, 0), F(i, rows), .09, STEEL)
    M.bar(c + v3((0, H - .2, 0)), c + v3((0, top + .3, 0)), .3, STEEL); fw = norm(o - v3((0, .25, 0))); vv = norm(np.cross(fw, u)); vv = vv if vv[1] > 0 else -vv
    for j in range(rows):
        for i in range(cols):
            p = (F(i, j) + F(i + 1, j + 1)) / 2 + fw * .2; r = .31; oc = [p + u * math.cos(t) * r + vv * math.sin(t) * r for t in [(k + .5) * math.pi / 4 for k in range(8)]]; M.layer = 'masts.lamps'
            for f in ((0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)): M.quad(*[oc[k] for k in f], 'lamp', WHITE, fw)
            M.layer = 'masts.steel'; M.box(p - fw * .15, (.13, .27, .27), (fw, vv, u), 'steel', (.42, .43, .45), skip=(0,))


def board(M, bare=False):
    """the scoreboard: a steel lattice behind the rim, over the notch at the halfway line"""
    s = PLAN['scoreboard']; M.layer = 'board.steel'; x0, x1 = s['x'], s['x'] + s['deep']; zs = np.linspace(s['z0'], s['z1'], 6); ys = np.linspace(s['y0'], s['y1'], 5)
    for x in (x0, x1):
        for z in zs: M.bar((x, s['y0'] - 3, z), (x, s['y1'], z), .12, WHITE)
        for y in ys: M.bar((x, y, zs[0]), (x, y, zs[-1]), .09, WHITE)
    for y in ys:
        for z in zs: M.bar((x0, y, z), (x1, y, z), .07, WHITE)
        for a, b in zip(zs, zs[1:]): M.bar((x0, y, a), (x1, y, b), .05, WHITE)
    for a, b in zip(zs, zs[1:]):
        for c, d in zip(ys, ys[1:]): M.bar((x1, c, a), (x1, d, b), .06, WHITE)
    f = lambda x, a, b, lo, hi, col, band='panel', n=(-1, 0, 0): M.quad((x, lo, a), (x, lo, b), (x, hi, b), (x, hi, a), band, col, n); z0, z1, y0, y1, hd = s['z0'], s['z1'], s['y0'], s['y1'], s['head']; w = z1 - z0
    f(x0 - .06, z0, z1, y0, hd, (.030, .034, .042)); f(x0 + .06, z0, z1, y0, y1, (.30, .32, .34), n=(1, 0, 0))
    for a, b in (((z0, y0), (z1, y0)), ((z0, hd), (z1, hd)), ((z0, y1), (z1, y1)), ((z0, y0), (z0, y1)), ((z1, y0), (z1, y1))): M.bar((x0 - .12, a[1], a[0]), (x0 - .12, b[1], b[0]), .16, (.72, .70, .64))
    for a, b, lo, hi in ((.05, .45, .84, .93), (.55, .95, .84, .93), (.35, .66, .52, .70), (.35, .66, .10, .28)): f(x0 - .08, z0 + w * a, z0 + w * b, y0 + (hd - y0) * lo, y0 + (hd - y0) * hi, (.085, .018, .018), 'paint')     # its lamps, out: two names, a clock, a score
    if not bare:                                                                                      # the band of glass under it: the press
        a0, a1 = z0 + 1.3, z1 - 1.3; f(x0 + .1, a0, a1, y0 - 1.65, y0 - .1, (.028, .032, .040), 'paint'); [M.bar((x0 + .04, y0 - 1.7, z), (x0 + .04, y0, z), .1, (.30, .31, .32)) for z in np.linspace(a0, a1, 5)]; M.bar((x0 + .04, y0 - 1.7, a0), (x0 + .04, y0 - 1.7, a1), .14, (.66, .64, .58))


def own_end(M, G, which, tint, bare=False):
    """the end he stands in, to the game's own measures (away/plan.json `own`: rows, walkway, tunnel), set into the real
    bowl in place of its rows there: treads out to the real bowl's cut, cheek walls, the back wall with the tunnel's mouth"""
    o = json.loads((HERE.parents[3] / 'lib/life/hood/away/plan.json').read_text())['own']; w = PLAN['own'][which]; X0, Z0 = w['at']; zone = 'east' if which == 'family' else 'north'; l = G.l; rows, ris, X, ax, ah = o['rows'], o['riser'], o['x'], o['aisle'], o['aisleHalf']
    W = (lambda x, y, z: v3((X0 + z, GRASS + y, -x))) if which == 'family' else (lambda x, y, z: v3((-x, GRASS + y, Z0 - z)))
    L_ = (lambda p: (-p[2], p[0] - X0)) if which == 'family' else (lambda p: (-p[0], Z0 - p[2]))
    cuts = {}
    for sg in (-1, 1): a, b = L_(l.pt(G.edge[(zone, sg)], 0, 0)), L_(l.pt(G.edge[(zone, sg)], 10, 0)); cuts[np.sign(a[0])] = (a, b, G.edge[(zone, sg)])
    def side(sg, z): a, b, _ = cuts[sg]; t = (z - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t
    inn, up = W(0, 0, -1) - W(0, 0, 0), v3((0, 1, 0)); lay = lambda k: setattr(M, 'layer', f'own-{which}.{k}')
    def spans(z): return [(side(-1, z), -ax - ah, 0), (-ax - ah, -ax + ah, 1), (-ax + ah, -.8, 0), (-.8, .8, 1), (.8, ax - ah, 0), (ax - ah, ax + ah, 1), (ax + ah, side(1, z), 0)]
    def split(x0, x1, st=4.0): n = max(1, math.ceil((x1 - x0) / st)); return [(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n) for i in range(n)]
    seatc = SEAT; CS, CT = (BRICK, CREAM) if bare else (CON, OLD); bands = PLAN['terrace']['bands'][zone] if bare else ()
    for r in range(rows):
        z1, y = -r * o['depth'], -(r + 1) * ris; z0 = z1 - o['depth']
        for x0, x1, stair in spans((z0 + z1) / 2):
            for a, b in split(x0, x1, .4 if stair and bare else 2.0):
                worn = tint(tuple(k + (g - k) * (.62 if abs((a + b) / 2 - (x0 + x1) / 2) < .3 else .12) for k, g in zip(CS, CT)), .05) if stair and bare else None                 # paint walked off the middle of the stair
                t = worn or tint(CS if stair else CT, .07 if stair else .13); u0 = (a * 1.37) % 8; lay('con'); ri = tint(BRICK, .1) if bare and (stair or rows - 1 - r in bands) else tuple(k * .92 for k in t)
                M.quad(W(a, y, z0), W(b, y, z0), W(b, y, z1), W(a, y, z1), 'step', t, up, u=b - a, u0=u0); M.quad(W(a, y, z1), W(b, y, z1), W(b, y + ris, z1), W(a, y + ris, z1), 'riser', foot(ri, .5 if bare else .7), inn, u=b - a, u0=u0)
                if stair: M.quad(W(a, y + ris / 2, z1 - .42), W(b, y + ris / 2, z1 - .42), W(b, y + ris / 2, z1), W(a, y + ris / 2, z1), 'step', BRICK if bare else OCHRE, up, u=b - a, v=(0, .5)); M.quad(W(a, y, z1 - .42), W(b, y, z1 - .42), W(b, y + ris / 2, z1 - .42), W(a, y + ris / 2, z1 - .42), 'riser', CS, inn, u=b - a, v=(0, .5))
                elif b - a > .6 and not bare:
                    lay('seats'); e = tint(seatc, .1); q = lambda x, d, yy: W(x, y + yy, z1 - d); c0, c1 = a + .06, b - .06; L = c1 - c0
                    M.quad(q(c0, .48, .43), q(c1, .48, .43), q(c1, .10, .39), q(c0, .10, .39), 'seat', e, up, u=L, u0=u0, v=(0, .46)); M.quad(q(c0, .10, .39), q(c1, .10, .39), q(c1, .04, .81), q(c0, .04, .81), 'seat', e, inn, u=L, u0=u0, v=(.46, 1)); M.quad(q(c0, .04, .81), q(c1, .04, .81), q(c1, .06, .37), q(c0, .06, .37), 'seatback', e, -inn, u=L, u0=u0)
    lay('con'); zf, yf = -rows * o['depth'], -rows * ris
    for a, b in split(side(-1, zf), side(1, zf)): M.quad(W(a, -GRASS, zf), W(b, -GRASS, zf), W(b, yf, zf), W(a, yf, zf), 'wall', CON, inn, u=b - a); M.quad(W(a, yf + .02, zf + .01), W(b, yf + .02, zf + .01), W(b, yf + .02, zf + .16), W(a, yf + .02, zf + .16), 'paint', PALE, up)
    zb = o["walk"]; hw = 3.95; gh, gt = o['gateHalf'], 3.1                                            # the walkway and the wall behind it
    for a, b in split(-X - 1.4, X + 1.4): [M.quad(W(a, .02, zb * k / 7), W(b, .02, zb * k / 7), W(b, .02, zb * (k + 1) / 7), W(a, .02, zb * (k + 1) / 7), 'pave', tint(OLD, .06), up, u=b - a, u0=(a * 1.3 + k * 2.1) % 8) for k in range(7)]
    for a, b in split(-X - 1.4, -gh) + split(gh, X + 1.4): M.quad(W(a, 0, zb), W(b, 0, zb), W(b, hw, zb), W(a, hw, zb), 'wall', CON, inn, u=b - a)
    M.quad(W(-gh, gt, zb), W(gh, gt, zb), W(gh, hw, zb), W(-gh, hw, zb), 'wall', CON, inn, v=(0, .1))
    if which == 'family':                                                                            # rows go on above the walkway, up to the rim of the big stand
        n = 9; rr = (12.55 - GRASS - hw) / n
        for r in range(n):
            y, z = hw + r * rr, zb + r * .8
            for a, b in split(-X - 1.4, X + 1.4):
                M.quad(W(a, y, z), W(b, y, z), W(b, y, z + .8), W(a, y, z + .8), 'step', tint(CT), up, u=b - a); M.quad(W(a, y, z + .8), W(b, y, z + .8), W(b, y + rr, z + .8), W(a, y + rr, z + .8), 'riser', tint(CT), inn, u=b - a)
                if bare: continue
                lay('seats'); e = tint(seatc, .1); M.quad(W(a, y + .42, z + .32), W(b, y + .42, z + .32), W(b, y + .38, z + .7), W(a, y + .38, z + .7), 'seat', e, up, u=b - a, v=(0, .46)); M.quad(W(a, y + .38, z + .7), W(b, y + .38, z + .7), W(b, y + .8, z + .76), W(a, y + .8, z + .76), 'seat', e, inn, u=b - a, v=(.46, 1)); lay('con')
        yt, zt = hw + n * rr, zb + n * .8
    else: yt, zt = hw, zb
    for a, b in split(-X - 1.4, X + 1.4):
        M.quad(W(a, yt, zt), W(b, yt, zt), W(b, yt + PARA, zt), W(a, yt + PARA, zt), 'wall', BRICK if bare else CON, inn, v=(0, .3)); M.quad(W(a, yt + PARA, zt), W(b, yt + PARA, zt), W(b, yt + PARA, zt + .3), W(a, yt + PARA, zt + .3), 'paint', CON, up)
        lay('fence'); m = (a + b) / 2; [M.bar(W(x, yt, zt + .15), W(x, yt + 3, zt + .15), .08) for x in (a, m)]; [M.bar(W(a, yt + y, zt + .15), W(b, yt + y, zt + .15), .05) for y in (.95, 1.4, 3)]
        if bare: lay('mesh'); M.quad(W(a, yt + PARA, zt + .15), W(b, yt + PARA, zt + .15), W(b, yt + 3, zt + .15), W(a, yt + 3, zt + .15), 'mesh', (.30, .05, .03), inn); lay('con'); continue
        lay('con')
    for sg in (-1, 1):                                                                                # the cheeks: from the rows' foot to the rim, over both levels
        s = cuts[sg][2]; D, F = l.at(s)[4], l.at(s)[5]; ds = sorted({-F, *np.linspace(-F, D, 14), D}); z_of = lambda d: L_(l.pt(s, d, 0))[1]
        own = lambda z: (0 if z >= 0 else max(-rows * ris, z / o['depth'] * ris)) + GRASS; bank = lambda d: K['y'] + max(0, d) / K['depth'] * K['riser'] if d > -K['aisle'] else max(1.2, K['y'] + (d + K['aisle']) / 2)
        topy = lambda d: max(own(z_of(d)), bank(d)) + .85
        end = z_of(-F); a0 = l.pt(s, -F, 0); a1 = W(side(sg, zf), 0, zf); a1[1] = 0
        for d0, d1 in zip(ds, ds[1:]):
            p, q = l.pt(s, d0, 0), l.pt(s, d1, 0); f = W(-sg, 0, 0) - W(0, 0, 0)
            for off, ff in ((0, f), (.16, -f)): e = -norm(v3((f[0], 0, f[2]))) * off; M.quad(p + e, q + e, q + e + v3((0, topy(d1), 0)), p + e + v3((0, topy(d0), 0)), 'wall', CON, ff, v=(0, 1))
            e = -norm(v3((f[0], 0, f[2]))) * .16; M.quad(p + v3((0, topy(d0), 0)), q + v3((0, topy(d1), 0)), q + e + v3((0, topy(d1), 0)), p + e + v3((0, topy(d0), 0)), 'paint', PALE, up)
        if end > zf + .1:                                                                             # the game's rows go on toward the grass past the real front wall
            f = W(-sg, 0, 0) - W(0, 0, 0)
            for ff in (f, -f): M.quad(a1, a0, a0 + v3((0, topy(-F), 0)), a1 + v3((0, own(zf) + .55, 0)), 'wall', CON, ff)
        zd = z_of(D)
        if zd < zt:                                                                                   # and on to the back wall
            p, q = W(side(sg, zd), 0, zd), W(sg * (X + 1.2), 0, zt); p[1] = q[1] = 0
            for ff in (f, -f): M.quad(p, q, q + v3((0, GRASS + yt + PARA, 0)), p + v3((0, max(topy(D), rim_y(D) + PARA), 0)), 'wall', CON, ff)


def trees(M, tall=1):
    """the eucalyptus trees behind the east stand: a pale trunk that forks low, long bare limbs, the leaves in hanging clumps
    at their ends (cards of one drawn sprig, leaf.py; normals round each clump, so a crown shades like a crown)"""
    rng = np.random.default_rng(1936)
    for tx, tz, H in PLAN['trees']:
        H *= tall
        M.layer = 'trees.wood'; bark = tuple(np.array((.74, .66, .56)) * rng.uniform(.85, 1.1)); base = v3((tx, 0, tz)); fork = v3((tx + rng.uniform(-.6, .6), H * rng.uniform(.26, .36), tz + rng.uniform(-.6, .6)))
        def limb(a, b, w0, w1, n=7):
            ax = norm(b - a); s = norm(np.cross(ax, (0.3, .1, 1))); t = np.cross(s, ax); L = np.linalg.norm(b - a); kink = (s * rng.uniform(-1, 1) + t * rng.uniform(-1, 1)) * L * .07; at = lambda f: a + (b - a) * f + kink * math.sin(math.pi * f)
            e = [s * math.cos(k * 2 * math.pi / n) + t * math.sin(k * 2 * math.pi / n) for k in range(n + 1)]
            for f0, f1 in ((0, .5), (.5, 1)):                                                                 # a bent limb; its bark runs along it, stained and peeling (the piers' sheet)
                A, B = [at(f0) + x * (w0 + (w1 - w0) * f0) for x in e], [at(f1) + x * (w0 + (w1 - w0) * f1) for x in e]
                for k in range(n): M.quad(A[k], B[k], B[k + 1], A[k + 1], 'pier', bark, e[k] + e[k + 1], u=min(L * .5, 2.4), u0=2.75 + f0 * 4.8, v=(k / n, (k + 1) / n), nor=[e[k], e[k], e[k + 1], e[k + 1]])
        limb(base - v3((0, .2, 0)), fork, .034 * H, .024 * H); n = rng.integers(3, 5); tips = []; a0 = rng.uniform(0, 6.28)
        for i in range(n):
            an = a0 + i * 6.283 / n + rng.uniform(-.4, .4); r = H * rng.uniform(.13, .24); m = fork + v3((math.cos(an) * r * .5, H * rng.uniform(.18, .26), math.sin(an) * r * .5)); e = fork + v3((math.cos(an) * r, H * rng.uniform(.40, .58), math.sin(an) * r)); limb(fork, m, .017 * H, .012 * H); limb(m, e, .012 * H, .006 * H); tips.append((e, H * .17))
            an += rng.uniform(.6, 1.2); e2 = m + v3((math.cos(an) * r * .9, H * rng.uniform(.10, .24), math.sin(an) * r * .9)); limb(m, e2, .009 * H, .005 * H); tips.append((e2, H * .15))
        tips.append((fork + v3((0, H * .55, 0)), H * .17)); M.layer = 'trees.leaf'
        for c, R in tips:
            for k in range(26):                                                                                # each bunch hangs: upright, turned any way round, a little tilted
                d = norm(rng.normal(size=3)); p = c + d * R * v3((1, .72, 1)) * rng.uniform(.30, .92); w = R * rng.uniform(.52, .74); an = rng.uniform(0, 6.283); s = v3((math.cos(an), rng.uniform(-.22, .22), math.sin(an))); s = norm(s); t = norm(v3((0, 1, 0)) + rng.normal(size=3) * .22); h_ = w * 1.2; q = [p - s * w / 2 - t * h_ / 2, p + s * w / 2 - t * h_ / 2, p + s * w / 2 + t * h_ / 2, p - s * w / 2 + t * h_ / 2]
                g = rng.uniform(.75, 1.1); i = rng.integers(0, 4); u, v = (i % 2) * .5, (i // 2) * .5; no = [norm((x - c) + v3((0, R * .35, 0))) for x in q]; M.quad(*q, 'cut', (g, g, g * .96), uv=[(u / 2, v / 2), (u / 2 + .25, v / 2), (u / 2 + .25, v / 2 + .25), (u / 2, v / 2 + .25)], nor=no)


# ───────────── the GLB ─────────────
def glb(path, parts):
    """parts: [(node name, material name, P, UV, C (linear 0..1), I)]"""
    bin_, views, acc, meshes, nodes, mats = bytearray(), [], [], [], [], []
    def put(arr, target, typ, comp, mm=False, nrm=False):
        while len(bin_) % 4: bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': arr.nbytes, 'target': target}); bin_.extend(arr.tobytes()); a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
        if mm: a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
        if nrm: a['normalized'] = True
        acc.append(a); return len(acc) - 1
    for name, mat, P, U, C, I, N in parts:
        if mat not in mats: mats.append(mat)
        c8 = np.c_[np.clip(C, 0, 1) * 255, np.full(len(C), 255)].astype('u1')
        meshes.append({'name': name, 'primitives': [{'attributes': {'POSITION': put(P.astype('f4'), 34962, 'VEC3', 5126, True), 'NORMAL': put(N.astype('f4'), 34962, 'VEC3', 5126), 'TEXCOORD_0': put(np.c_[U[:, 0], 1 - U[:, 1]].astype('f4'), 34962, 'VEC2', 5126), 'COLOR_0': put(c8, 34962, 'VEC4', 5121, nrm=True)}, 'indices': put(I.astype('u4'), 34963, 'SCALAR', 5125), 'material': mats.index(mat)}]})
        nodes.append({'name': name, 'mesh': len(meshes) - 1})
    while len(bin_) % 4: bin_.append(0)
    doc = {'asset': {'version': '2.0', 'generator': 'LIFE old Bloomfield'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': m, 'doubleSided': m in ('cut', 'mesh')} for m in mats], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    pathlib.Path(path).write_bytes(struct.pack('<III', 0x46546C67, 2, 20 + len(j) + 8 + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))


if __name__ == '__main__':
    import sys
    for era in ('terrace', 'seats'):
        G = Ground(era=era); M = build(G, era); t = M.tris(); z = {}
        for k, n in t.items(): z[k.split('.')[0]] = z.get(k.split('.')[0], 0) + n
        print(era, 'triangles', sum(t.values()), json.dumps(z)); print(json.dumps({k: n for k, n in t.items() if n > 1500}))
