"""LIFE · Bloomfield before the 2016 rebuild: the ground's geometry (README.md). Plain numpy, no bpy, so it can be tested
and measured on its own. Every face takes its picture from one trim sheet (trim.py), named by band; a tint goes in the
vertex colour. Real frame: metres, x east, y up, z south, y = 0 the grass. Measures: lib/life/hood/bloomfield/plan.json."""
import json, math, pathlib, struct
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
PLAN = json.loads((HERE.parents[3] / 'lib/life/hood/bloomfield/plan.json').read_text())
T = PLAN['trim']; TS = T['size']; BAND = T['bands']; K = PLAN['bank']; GRASS = PLAN['own']['y']
CON, OLD, PALE = (.93, .92, .9), (.8, .79, .77), (1, 1, 1)
SEAT, NAVY, ROYAL = (.47, .56, .68), (.10, .17, .34), (.05, .15, .62)     # grey-blue, the east front's dark band, the west block
STRIP, RED, WHITE, BLUE, STEEL = (.42, .2, .19), (.62, .08, .09), (.95, .95, .94), (.16, .42, .66), (.72, .74, .76)


def v3(a): return np.array(a, dtype=float)
def norm(a):
    n = np.linalg.norm(a); return a / n if n > 1e-9 else a


class Mesh:
    """quads by layer; a layer is one node of the GLB, `zone.what`"""
    def __init__(self): self.q, self.layer = {}, 'bowl.con'
    def quad(self, a, b, c, d, band, col=PALE, face=None, u=None, v=(0, 1), u0=0.0):
        """a→b runs along the band (u), a→d across it (v); `u` metres along (else measured); `v` the part of the band used"""
        p = [v3(a), v3(b), v3(c), v3(d)]; n = np.cross(p[1] - p[0], p[3] - p[0]) + np.cross(p[3] - p[2], p[1] - p[2])
        if np.linalg.norm(n) < 1e-7: return
        L = u if u is not None else max(np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[3]))
        if band in BAND:
            f, h = BAND[band]; e = .012; lo, hi = f + e, f + h - e; va, vb = lo + (hi - lo) * v[0], lo + (hi - lo) * v[1]
            uv = [(u0 / TS, va / TS), ((u0 + L) / TS, va / TS), ((u0 + L) / TS, vb / TS), (u0 / TS, vb / TS)]
        else: H = np.linalg.norm(p[3] - p[0]); uv = [(u0, 0), (u0 + L, 0), (u0 + L, H), (u0, H)]
        if face is not None and float(np.dot(n, v3(face))) < 0: p = [p[0], p[3], p[2], p[1]]; uv = [uv[0], uv[3], uv[2], uv[1]]
        self.q.setdefault((self.layer, 'trim' if band in BAND else band), []).append((p, uv, col))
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
        C = np.repeat(np.array([q[2] for q in qs], 'f4'), 4, axis=0); n = len(qs); I = (np.arange(n)[:, None] * 4 + np.array([0, 1, 2, 0, 2, 3])).ravel()
        return P, U, C, I


# ───────────── the line of the bank ─────────────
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
    def __init__(self, line=None, step=4.2):
        self.l = l = line or Line(PLAN['line']['pts']); self.sc = 1.0
        S = lambda p: l.near(*p)
        self.stairs = [(S(p), .62) for p in PLAN['stairs']]
        self.voms = [(S(v['at']), v['w'] / 2, v.get('through', False)) for v in PLAN['vomitories']]
        n = PLAN['notch']; self.notch = (S(n['at']), n['w'] / 2); t = PLAN['tunnel']; self.tun = (S(t['at']), t['w'] / 2)
        cuts = {0.0}
        for s, h in self.stairs + [self.notch, self.tun]: cuts |= {s - h, s + h}
        for s, h, _ in self.voms: cuts |= {s - h, s + h, s - h - .16, s + h + .16}
        cuts = sorted(c % l.L for c in cuts); st = [cuts[0]]
        for c in cuts[1:] + [cuts[0] + l.L]:
            a = st[-1]
            if c - a < .1: continue
            k = max(1, math.ceil((c - a) / step)); st += [a + (c - a) * i / k for i in range(1, k + 1)]
        self.st = st                                                                              # last = first + L
    def gap(self, s): return abs((s + self.l.L / 2) % self.l.L - self.l.L / 2)
    def on(self, s, spans): return next((x for x in spans if self.gap(s - x[0]) < x[1] - .01), None)
    def side(self, s):
        x, z, nx, nz, *_ = self.l.at(s); return ('east' if nx > 0 else 'west') if abs(nx) > .72 else ('south' if nz > 0 else 'north')
    def own(self, s):
        """the stretches his own end takes the place of (the family stand's on the east, the lads' behind the north goal)"""
        x, z, *_ = self.l.at(s); h = PLAN['own']['half']
        return 'east' if x > 20 and abs(z) < h else 'north' if z < -20 and abs(x) < h else 'bowl'
    def segs(self):
        for a, b in zip(self.st, self.st[1:]): m = (a + b) / 2; yield a, b, m


def rim_y(D): return K['y'] + D / K['depth'] * K['riser']


def build(G, coarse=1, outside=True, rng=np.random.default_rng(5)):
    M = Mesh(); l = G.l; P = l.pt; dp, rs, y0 = K['depth'], K['riser'], K['y']
    tint = lambda c, k=.05: tuple(np.clip(np.array(c) * (1 + (rng.random() * 2 - 1) * k), 0, 1))
    for a, b, m in G.segs():
        zone = G.own(m); side = G.side(m); x, z, nx, nz, D, F = l.at(m); Da, Db = l.at(a)[4], l.at(b)[4]; Fa, Fb = l.at(a)[5], l.at(b)[5]; w = b - a
        inn, up = v3((-nx, 0, -nz)), v3((0, 1, 0)); stair = G.on(m, G.stairs); vom = G.on(m, G.voms); notch = G.on(m, [G.notch]); tun = G.on(m, [G.tun])
        vip = side == 'west' and PLAN['west']['vip'][0] < z < PLAN['west']['vip'][1]
        jamb = not vom and next((v for v in G.voms if G.gap(m - v[0]) < v[1] + .17), None)          # the mouth's side walls
        u0 = round(rng.random() * 16) * .5; put = lambda k: setattr(M, 'layer', f'{zone}.{k}')
        q = lambda d0, y_0, d1, y_1, band, col, f, da=None, **kw: M.quad(P(a, d0, y_0), P(b, d0, y_0), P(b, d1, y_1), P(a, d1, y_1), band, col, f, u=w, u0=u0, **kw)
        if notch: continue
        # the bank: a tread and a riser a row, cut by the rim's own line
        n = math.ceil(max(Da, Db) / dp - .02); seat = ROYAL if vip else SEAT
        r = 0
        while r < n:
            c = min(coarse, n - r); d0, d1, y = r * dp, (r + c) * dp, y0 + r * rs; ia, ib, oa, ob = min(d0, Da), min(d0, Db), min(d1, Da), min(d1, Db); depth = d0 + dp / 2
            open_ = (vom or jamb) and d0 < PLAN['vom']['depth'] - .01
            if not open_:
                put('con'); t = tint(CON if stair else OLD, .06)
                if coarse == 1:
                    M.quad(P(a, ia, y), P(b, ib, y), P(b, ob, y), P(a, oa, y), 'step', t, up, u=w, u0=u0)
                    if d1 < max(Da, Db): M.quad(P(a, oa, y), P(b, ob, y), P(b, ob, y + rs), P(a, oa, y + rs), 'riser', tuple(k * .92 for k in t), inn, u=w, u0=u0)
                else: M.quad(P(a, ia, y), P(b, ib, y), P(b, ob, y + (ob - ib) / dp * rs), P(a, oa, y + (oa - ia) / dp * rs), 'step', t, up, u=w, u0=u0)
                if stair and coarse == 1 and min(Da, Db) > d1:                                   # the half step, its edge pale
                    M.quad(P(a, d1 - .4, y + rs / 2), P(b, d1 - .4, y + rs / 2), P(b, d1, y + rs / 2), P(a, d1, y + rs / 2), 'step', PALE, up, u=w, v=(0, .5)); M.quad(P(a, d1 - .4, y), P(b, d1 - .4, y), P(b, d1 - .4, y + rs / 2), P(a, d1 - .4, y + rs / 2), 'riser', CON, inn, u=w, v=(0, .5))
                if not stair and min(Da, Db) > d0 + dp * .8 and coarse == 1:                      # the row of seats: the pan, then the back, unrolled
                    put('seats'); g = .04; e = tint(seat, .1); s0, s1, s2 = d1 - .46, d1 - .10, d1 - .04
                    ga, gb = a + g, b - g; k = lambda s, d, yy: P(s, d, y + yy)
                    M.quad(k(ga, s0, .42), k(gb, s0, .42), k(gb, s1, .38), k(ga, s1, .38), 'seat', e, up, u=w - 2 * g, u0=u0, v=(0, .46))
                    M.quad(k(ga, s1, .38), k(gb, s1, .38), k(gb, s2, .80), k(ga, s2, .80), 'seat', e, inn, u=w - 2 * g, u0=u0, v=(.46, 1))
                    M.quad(k(ga, s2, .80), k(gb, s2, .80), k(gb, s1 + .05, .36), k(ga, s1 + .05, .36), 'seatback', e, -inn, u=w - 2 * g, u0=u0)
                if not stair and r % 5 == 3 and coarse == 1 and min(Da, Db) > d1 and w > 2.2:      # a crush barrier on the open terraces
                    put('barriers'); e, f = a + .5, b - .5; h = lambda s, yy: P(s, d0 + .2, y + yy)
                    for yy in (1.08, .62): M.bar(h(e, yy), h(f, yy), .06, STEEL)
                    for s in (e, (e + f) / 2, f): M.bar(h(s, 0), h(s, 1.08), .06, STEEL)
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
        if not through: q(-ai, y0, 0, y0, 'step', tint(OLD), up)
        front = NAVY if side == 'east' else ROYAL if side == 'west' else SEAT; dug = side == 'west' and any(p[0] < z < p[1] for p in PLAN['west']['dugouts'])
        if dug: nr = min(nr, 1)
        for r in range(nr):
            e0 = -ai - r * dp; y = y0 - (r + 1) * rs; last = r == nr - 1; e1a, e1b = (-Fa + fw, -Fb + fw) if last else (e0 - dp, e0 - dp)
            q(e0, y, e0, y + rs, 'riser', tint(OLD), inn); M.quad(P(a, e1a, y), P(b, e1b, y), P(b, e0, y), P(a, e0, y), 'step', tint(OLD), up, u=w, u0=u0)
            if not stair:
                put('seats'); k = lambda s, d, yy: P(s, e0 + d, y + yy); ga, gb = a + .04, b - .04; e = tint(front, .1)
                M.quad(k(ga, -.46, .42), k(gb, -.46, .42), k(gb, -.10, .38), k(ga, -.10, .38), 'seat', e, up, u=w, u0=u0, v=(0, .46)); M.quad(k(ga, -.10, .38), k(gb, -.10, .38), k(gb, -.04, .80), k(ga, -.04, .80), 'seat', e, inn, u=w, u0=u0, v=(.46, 1)); put('con')
        yf = y0 - nr * rs
        if not through:
            if nr == 0: M.quad(P(a, -Fa + fw, y0), P(b, -Fb + fw, y0), P(b, -ai, y0), P(a, -ai, y0), 'step', tint(OLD), up, u=w)
            wt = yf + (.75 if nr else .95); wc = WHITE if side in ('north', 'west') else CON
            M.quad(P(a, -Fa, 0), P(b, -Fb, 0), P(b, -Fb, wt), P(a, -Fa, wt), 'wall', wc, inn, u=w, u0=u0); M.quad(P(a, -Fa, wt), P(b, -Fb, wt), P(b, -Fb + fw, wt), P(a, -Fa + fw, wt), 'paint', wc, up); M.quad(P(a, -Fa + fw, yf), P(b, -Fb + fw, yf), P(b, -Fb + fw, wt), P(a, -Fa + fw, wt), 'wall', wc, -inn, v=(0, .5))
            if nr and not stair: q(-ai, y0, -ai, y0 + .55, 'wall', WHITE if side == 'east' else CON, inn, v=(.5, .85)); q(-ai + .12, y0, -ai + .12, y0 + .55, 'wall', CON, -inn, v=(.5, .85)); q(-ai, y0 + .55, -ai + .12, y0 + .55, 'paint', CON, up)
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
        put('con'); ya, yb = rim_y(Da), rim_y(Db); h = .95
        M.quad(P(a, Da, ya - rs), P(b, Db, yb - rs), P(b, Db, yb + h), P(a, Da, ya + h), 'wall', CON, inn, u=w, u0=u0); M.quad(P(a, Da, ya + h), P(b, Db, yb + h), P(b, Db + .3, yb + h), P(a, Da + .3, ya + h), 'paint', WHITE, up)
        put('rim'); M.quad(P(a, Da + .3, ya - 1.1), P(b, Db + .3, yb - 1.1), P(b, Db + .3, yb + h), P(a, Da + .3, ya + h), 'wall', CON, -inn, u=w, u0=u0)
        cor = (side == 'south' and x < -36) or (side == 'west' and z > 0)
        roofed = side == 'west' and -52 < z < 52
        if not roofed: fence(M, G, zone, a, b, Da + .15, Db + .15, ya + h, yb + h, side, x, cor, tint)
        if outside: under(M, G, zone, a, b, m, side)
    notch_(M, G); west(M, G, tint); masts(M); board(M)
    return M


def fence(M, G, zone, a, b, da, db, ya, yb, side, x, bare, tint):
    P = G.l.pt; f = PLAN['fence']; H = f['h'] - .95; x_, z_, nx, nz, *_ = G.l.at((a + b) / 2); inn = v3((-nx, 0, -nz)); M.layer = f'{zone}.fence'; k = max(1, round((b - a) / 2.5))
    for i in range(k + 1):
        t = i / k; s = a + (b - a) * t; d = da + (db - da) * t; y = ya + (yb - ya) * t
        if i < k or b - a > 1.5: M.bar(P(s, d, y - .5), P(s, d, y + H), .09 if i % 2 == 0 else .05, STEEL)
    for y in (.08, .55, H): M.bar(P(a, da, ya + y), P(b, db, yb + y), .05, STEEL)
    if bare: return
    M.layer = f'{zone}.boards'; p0, p1 = f['panel'][0] - .95, f['panel'][1] - .95; i = int(a // 9)
    col = WHITE if side == 'south' or i % 4 == 1 else RED                                              # plain cloth, no names (the photographs have adverts there)
    M.quad(P(a, da - .06, ya + p0), P(b, db - .06, yb + p0), P(b, db - .06, yb + p1), P(a, da - .06, ya + p1), 'panel', tint(col, .04), inn); M.quad(P(a, da + .06, ya + p0), P(b, db + .06, yb + p0), P(b, db + .06, yb + p1), P(a, da + .06, ya + p1), 'panel', tint(WHITE if side in ('south', 'north') else BLUE, .05), -inn)


def under(M, G, zone, a, b, m, side):
    """what holds the bank up, open behind: raking beams on columns, the soffit in steps, the inner wall"""
    P = G.l.pt; x, z, nx, nz, D, F = G.l.at(m); Da, Db = G.l.at(a)[4], G.l.at(b)[4]; inn = v3((-nx, 0, -nz)); w = b - a; y0 = K['y']; M.layer = f'{zone}.under'; r = K['riser'] / K['depth']; th = .55
    M.quad(P(a, 0, y0 - th), P(b, 0, y0 - th), P(b, Db + .3, rim_y(Db) - th), P(a, Da + .3, rim_y(Da) - th), 'soffit', OLD, (0, -1, 0), u=w)
    di = min(Da, Db) * .42; yi = y0 - th + di * r; M.quad(P(a, di, 0), P(b, di, 0), P(b, di, yi), P(a, di, yi), 'wall', tuple(k * .9 for k in OLD), -inn)
    n = max(1, round(w / 6.0)) if w > 2.6 else 0
    for i in range(n):
        s = a + w * (i + .5) / n; xx, zz, nx, nz, D, F = G.l.at(s); o, u = v3((nx, 0, nz)), v3((-nz, 0, nx)); half = .3; q0, q1 = di, D - .2; ytop = lambda d: y0 - th + d * r
        for e in (-1, 1): M.quad(P(s, q0, ytop(q0) - .8) + u * half * e, P(s, q1, ytop(q1) - .7) + u * half * e, P(s, q1, ytop(q1)) + u * half * e, P(s, q0, ytop(q0)) + u * half * e, 'wall', CON, u * e, v=(0, .5))
        M.quad(P(s, q0, ytop(q0) - .8) - u * half, P(s, q0, ytop(q0) - .8) + u * half, P(s, q1, ytop(q1) - .7) + u * half, P(s, q1, ytop(q1) - .7) - u * half, 'wall', CON, (0, -1, 0), v=(0, .4))
        c = D - 1.1; hh = ytop(c) - .6                                                              # the outer column, a little wider at its head
        for f, g, wa, wb in ((o, u, .38, .38), (-o, u, .38, .38), (u, o, .3, .3), (-u, o, .3, .3)):
            e = .3 if f is o or f is -o or abs(np.dot(f, o)) > .5 else .38; ha = .38 if e == .3 else .3; b0 = P(s, c, 0) + f * (ha if abs(np.dot(f, o)) > .5 else .3); w2 = .3 if abs(np.dot(f, o)) > .5 else .38
            M.quad(b0 - g * w2, b0 + g * w2, b0 + g * w2 + v3((0, hh, 0)), b0 - g * w2 + v3((0, hh, 0)), 'wall', CON, f, v=(0, .45))


def notch_(M, G):
    """the break at the halfway line of the east stand: a ramp from the grass, a deck, a small white canopy"""
    P = G.l.pt; s0, h = G.notch; l = G.l; a, b = s0 - h, s0 + h; x, z, nx, nz, D, F = l.at(s0); r = PLAN['notch']['ramp']; y0 = K['y']; M.layer = 'east.con'; up = (0, 1, 0); inn = v3((-nx, 0, -nz)); L = b - a; d = r - F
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
    c = PLAN['notch']['canopy']; M.layer = 'canopy.con'; y = c['y']; C = [(c['x0'], c['z0']), (c['x0'], c['z1']), (c['x1'], c['z1']), (c['x1'], c['z0'])]; q = [v3((p[0], y + (.0 if i < 2 else .5), p[1])) for i, p in enumerate(C)]
    M.quad(*q, 'roof', WHITE, up); M.quad(*[p - v3((0, .08, 0)) for p in q], 'roof', OLD, (0, -1, 0)); M.quad(q[0], q[1], q[1] - v3((0, .45, 0)), q[0] - v3((0, .45, 0)), 'paint', ROYAL, (-1, 0, 0))
    for p in q: M.bar(p, (p[0], y0 + .1, p[2]), .12, WHITE)


def west(M, G, tint):
    """the long white roof, from 1993, and the two covered benches"""
    M.layer = 'roof.con'; R = PLAN['roof']; n = 24
    def curve(pts, t):
        p = np.array(pts, float)[:, [0, 2, 1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s /= s[-1]; f = lambda x: v3([np.interp(x, s, p[:, k]) for k in range(3)])
        return (f(max(0, t - .04)) + f(t) * 2 + f(min(1, t + .04))) / 4 if 0 < t < 1 else f(t)
    f, b = [curve(R['front'], i / n) for i in range(n + 1)], [curve(R['back'], i / n) for i in range(n + 1)]; up, dn = (0, 1, 0), (0, -1, 0)
    lift = v3((0, .28, 0))
    for i in range(n):
        m0, m1 = (f[i] + b[i]) / 2, (f[i + 1] + b[i + 1]) / 2; w = np.linalg.norm(f[i + 1] - f[i])
        for a, c, d, e in ((f[i], f[i + 1], m1, m0), (m0, m1, b[i + 1], b[i])):                      # the ribs run from front to back
            M.quad(a, e, d, c, 'roof', tint(PALE, .02), up, v=(0, 1) if i % 2 else (1, 0)); M.quad(a - lift, e - lift, d - lift, c - lift, 'roof', (.62, .63, .65), dn)
        o = v3((1, 0, 0)); M.quad(f[i] - lift * 1.6, f[i + 1] - lift * 1.6, f[i + 1], f[i], 'paint', WHITE, o); M.quad(b[i] - lift * 1.6, b[i + 1] - lift * 1.6, b[i + 1], b[i], 'paint', WHITE, -o)
    for e, s in ((0, -1), (n, 1)): M.quad(f[e] - lift, b[e] - lift, b[e], f[e], 'paint', WHITE, (0, 0, s))
    M.layer = 'roof.steel'
    for i in range(0, n + 1, 2):                                                                   # a cantilever truss a bay: two chords, the web, a column at the back
        A, B = f[i] - v3((0, .45, 0)), b[i] - v3((0, .4, 0)); d = B - A; C, E = A + d * .06, B - v3((0, 2.3, 0))
        M.bar(A, B, .14, WHITE); M.bar(C, E, .14, WHITE); k = 7
        for j in range(k): p, q = A + d * (.06 + .94 * j / k), C + (E - C) * (j + 1) / k; M.bar(p, q, .08, WHITE); M.bar(q, A + d * (.06 + .94 * (j + 1) / k), .08, WHITE)
        M.bar((B[0] + .4, 6, B[2]), B, .34, WHITE); s = B * .28 + A * .72
    M.bar(f[0] - v3((0, .6, 0)), f[0] - v3((0, .6, 0)), .1)
    for i in range(n): M.bar(f[i] - v3((.25, .55, 0)), f[i + 1] - v3((.25, .55, 0)), .12, WHITE)
    for z0, z1 in PLAN['west']['dugouts']:                                                            # the benches: a clear-backed shelter at the grass
        zs = np.linspace(z0 + .6, z1 - .6, 5); x = -43.4; M.layer = 'west.con'
        for a, c in zip(zs, zs[1:]):
            M.quad((x + 2.1, 2.1, a), (x + 2.1, 2.1, c), (x + .2, 2.35, c), (x + .2, 2.35, a), 'panel', WHITE, up); M.quad((x + 2.1, 2.08, a), (x + 2.1, 2.08, c), (x + .2, 2.33, c), (x + .2, 2.33, a), 'panel', OLD, dn); M.quad((x, .3, a), (x, .3, c), (x + .2, 2.35, c), (x + .2, 2.35, a), 'panel', (.55, .66, .75), (1, 0, 0))
            M.quad((x + .9, .45, a), (x + .9, .45, c), (x + .5, .45, c), (x + .5, .45, a), 'seat', ROYAL, up, v=(0, .46)); M.quad((x + .5, .42, a), (x + .5, .42, c), (x + .42, .95, c), (x + .42, .95, a), 'seat', ROYAL, (1, 0, 0), v=(.46, 1))
        for z in zs: M.bar((x + 2.1, 0, z), (x + 2.1, 2.1, z), .07, WHITE)


def masts(M):
    """four tall plain shafts outside the corners (upright: the lens is what makes them lean in the photographs), a braced
    platform at the top opening toward the pitch, the lamps on its front"""
    m = PLAN['mast']; H, top, W = m['shaft'], m['top'], m['wide']
    for x, z in PLAN['masts']:
        M.layer = 'masts.con'; o = norm(v3((-x, 0, -z))); u = v3((-o[2], 0, o[0])); c = v3((x, 0, z)); n = 5
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; w0, w1 = 1.15 - .45 * t0, 1.15 - .45 * t1; y_0, y_1 = v3((0, (top - 1) * t0, 0)), v3((0, (top - 1) * t1, 0))
            for f, g in ((o, u), (-o, u), (u, o), (-u, o)): M.quad(c + f * w0 - g * w0 + y_0, c + f * w0 + g * w0 + y_0, c + f * w1 + g * w1 + y_1, c + f * w1 - g * w1 + y_1, 'wall', CON, f)
        M.box(c + v3((0, .3, 0)), (1.7, .3, 1.7), (o, (0, 1, 0), u), 'wall', CON, skip=(3,))
        M.layer = 'masts.steel'; reach = 3.6; rows = 5; b0 = c + v3((0, H, 0)); tilt = .28; F = lambda s, k: c + o * (reach - (top - H) * k * tilt + (top - H) * tilt * .5) + u * s * W / 2 + v3((0, H + (top - H) * k, 0))
        for k in range(rows + 1): M.bar(F(-1, k / rows), F(1, k / rows), .13)
        for s in (-1, -.5, 0, .5, 1): M.bar(F(s, 0), F(s, 1), .12)
        for s in (-1, 0): M.bar(F(s, 0), F(s + 1, 1), .07); M.bar(F(s + 1, 0), F(s, 1), .07)
        for s in (-1, 1):
            M.bar(c + v3((0, H - 1.5, 0)), F(s, 0), .16); M.bar(c + v3((0, top - 1.2, 0)), F(s, 1), .14); M.bar(c + v3((0, H + 3, 0)), F(s, .5), .1); M.bar(F(s, 0), c + v3((0, H + 3, 0)), .08); M.bar(F(s, .5), c + v3((0, top - 1.2, 0)), .08)
        M.quad(F(-1, 0), F(1, 0), c + v3((0, H, 0)) + u * .7, c + v3((0, H, 0)) - u * .7, 'soffit', STEEL, (0, 1, 0)); M.quad(F(-1, 0), F(1, 0), c + v3((0, H, 0)) + u * .7, c + v3((0, H, 0)) - u * .7, 'soffit', OLD, (0, -1, 0))
        M.layer = 'masts.lamps'; fw = norm(F(0, .5) - c - v3((0, (H + top) / 2, 0))); fw = norm(fw - v3((0, .3, 0))); vv = norm(np.cross(fw, u)); vv = vv if vv[1] > 0 else -vv
        for j in range(rows):
            for i in range(9):
                p = F(-1 + (i + .5) * 2 / 9, (j + .5) / rows) + fw * .22; r = .37; oc = [p + u * math.cos(t) * r + vv * math.sin(t) * r for t in [(k + .5) * math.pi / 4 for k in range(8)]]
                for f in ((0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)): M.quad(*[oc[k] for k in f], 'lamp', WHITE, fw)
                M.layer = 'masts.steel'; M.box(p - fw * .16, (.14, .3, .3), (fw, vv, u), 'steel', (.42, .43, .45), skip=(0,)); M.layer = 'masts.lamps'


def board(M):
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
    M.quad((x0 - .06, s['y0'] + .2, zs[0]), (x0 - .06, s['y0'] + .2, zs[-1]), (x0 - .06, s['y1'], zs[-1]), (x0 - .06, s['y1'], zs[0]), 'panel', (.1, .11, .13), (-1, 0, 0)); M.quad((x0 + .06, s['y0'] + .2, zs[0]), (x0 + .06, s['y0'] + .2, zs[-1]), (x0 + .06, s['y1'], zs[-1]), (x0 + .06, s['y1'], zs[0]), 'panel', BLUE, (1, 0, 0))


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
    for name, mat, P, U, C, I in parts:
        if mat not in mats: mats.append(mat)
        T3 = P[I].reshape(-1, 3, 3); fn = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); N = np.zeros_like(P); [np.add.at(N, I.reshape(-1, 3)[:, k], fn) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        c8 = np.c_[np.clip(C, 0, 1) * 255, np.full(len(C), 255)].astype('u1')
        meshes.append({'name': name, 'primitives': [{'attributes': {'POSITION': put(P.astype('f4'), 34962, 'VEC3', 5126, True), 'NORMAL': put(N.astype('f4'), 34962, 'VEC3', 5126), 'TEXCOORD_0': put(np.c_[U[:, 0], 1 - U[:, 1]].astype('f4'), 34962, 'VEC2', 5126), 'COLOR_0': put(c8, 34962, 'VEC4', 5121, nrm=True)}, 'indices': put(I.astype('u4'), 34963, 'SCALAR', 5125), 'material': mats.index(mat)}]})
        nodes.append({'name': name, 'mesh': len(meshes) - 1})
    while len(bin_) % 4: bin_.append(0)
    doc = {'asset': {'version': '2.0', 'generator': 'LIFE old Bloomfield'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': m, 'doubleSided': False} for m in mats], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    pathlib.Path(path).write_bytes(struct.pack('<III', 0x46546C67, 2, 20 + len(j) + 8 + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))


if __name__ == '__main__':
    G = Ground(); M = build(G); t = M.tris(); print(json.dumps(t, indent=1)); print('stations', len(G.st), 'line', round(G.l.L, 1), 'm; triangles', sum(t.values()))
    seats = 0
    for a, b, m in G.segs():
        if G.on(m, G.stairs) or G.on(m, G.voms) or G.on(m, [G.notch]): continue
        x, z, nx, nz, D, F = G.l.at(m)
        for r in range(int(D / K['depth'] - .3)): q = lambda s: G.l.pt(s, (r + .5) * K['depth'], 0); seats += np.linalg.norm(q(b) - q(a)) / .5
        seats += (b - a) / .5 * max(0, round((F - 2.2) / .8))
    print('seats at half a metre', round(seats))
