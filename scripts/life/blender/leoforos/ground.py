"""LIFE · Leoforos: the ground's geometry (README.md). Plain numpy on old Bloomfield's kit (../bloomfield/bowl.py: Mesh, the
trim sheet, the GLB writer), so both grounds share one sheet of pictures. Every stand is lofted between two measured lines,
its first row and its rim, with a stair at every measured knot. Measures: lib/life/hood/leoforos/plan.json.
LIFE_GROUND names another measured ground (../rivals/README.md): its own plan.json, paint and seats, the same kit."""
import json, math, os, pathlib, sys
import numpy as np
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent / 'bloomfield'))
from bowl import Mesh, v3, norm, foot, glb   # noqa: E402  (old Bloomfield's kit)
GROUND = os.environ.get('LIFE_GROUND', 'leoforos'); ROOT = HERE.parents[3]; PLAN = json.loads((ROOT / f'lib/life/hood/{GROUND}/plan.json').read_text()); OWN = json.loads((ROOT / 'lib/life/hood/away/plan.json').read_text())['own']; GRASS = PLAN['own']['y']
CON, OLD, PALE, WHITE, DARK = (.68, .665, .63), (.56, .54, .50), (.86, .85, .82), (.90, .90, .88), (.05, .05, .055)
GREEN, DEEP, LIME, MINT, POST, STEEL = (.035, .26, .115), (.022, .15, .075), (.24, .56, .15), (.58, .76, .52), (.030, .21, .105), (.50, .52, .53)
SHEET, SKY = (.80, .79, .70), (.38, .66, .80); UP = v3((0, 1, 0)); PARA = .9
PAINT = {k: tuple(v) for k, v in PLAN.get('paint', {}).items()}; globals().update({k: v for k, v in PAINT.items() if k.isupper()}); STRIP = PAINT.get('strip', (.42, .41, .38)); RAILED = PLAN.get('railed', ['west', 'east', 'sw', 'se', 'ne'])


class Stand:
    def __init__(self, s):
        [setattr(self, k, s[k]) for k in ('id', 'y0', 'rs', 'dp', 'aisle', 'voms')]; self.F, self.B = np.array(s['f'], float), np.array(s['b'], float); self.k = len(self.F) - 1; self.n = s.get('rows'); self.rs2 = s.get('rs2', self.rs); self.joined = s.get('joined', False); self.base = s.get('base', 0)
        self.aw = 1.2 if s['aisle'] else 0
    def _c(self, A, t):
        i = min(int(t), self.k - 1); f = t - i; g = lambda j: A[j] if 0 <= j <= self.k else (2 * A[0] - A[1] if j < 0 else 2 * A[-1] - A[-2]); p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
        return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
    def at(self, t): f, b = self._c(self.F, t), self._c(self.B, t); D = np.hypot(*(b - f)); return f, (b - f) / D, D
    def rows(self, t): D = self.at(t)[2] - self.aw; return self.n or int(D / self.dp + .25)
    def d(self, t, r):
        """metres back from the first row's front to the front of row r"""
        dp = (self.at(t)[2] - self.aw) / self.n if self.n else self.dp; return r * dp + (self.aw if self.aisle and r > self.aisle else 0)
    def y(self, r): return self.y0 + r * self.rs + max(0, r - self.aisle) * (self.rs2 - self.rs)
    def pt(self, t, d, y): f, n, _ = self.at(t); return v3((f[0] + n[0] * d, y, f[1] + n[1] * d))
    def rim(self, t): r = self.rows(t); return self.d(t, r), self.y(r - 1)
    def width(self, a, b, r=0): return float(np.linalg.norm(self.pt(a, self.d(a, r), 0) - self.pt(b, self.d(b, r), 0)))
    def cells(self, step=4.2):
        """(from, to, a stair?, the block) along the stand"""
        cut = [(0, 0)]; L = lambda i: np.hypot(*(self.F[i + 1] - self.F[i])); hw = .55
        for i in range(self.k + 1): e0 = hw / L(max(i - 1, 0)), hw / L(min(i, self.k - 1)); cut.append((max(0, i - e0[0]), min(self.k, i + e0[1])))
        out = []; x = 0
        for i, (a, b) in enumerate(cut[1:]):
            if a > x:
                k = max(1, math.ceil(self.width(x, a, 12) / step)); out += [(x + (a - x) * j / k, x + (a - x) * (j + 1) / k, False, i - 1) for j in range(k)]
            out.append((a, b, True, i)); x = b
        return out


STANDS = {s['id']: Stand(s) for s in PLAN['stands']}
def edges(which):
    """where his own end cuts the stand it belongs to: the two places its first row passes the end's half width"""
    o = PLAN['own'][which]; S = STANDS[o['stand']]; ax = 0 if which == 'family' else 1; ts = np.linspace(0, S.k, 4001); v = np.array([S.at(t)[0][ax] for t in ts]); return sorted(float(ts[np.abs(v - s * PLAN['own']['half']).argmin()]) for s in (-1, 1))
ENDS = {w: PLAN['own'][w]['stand'] for w in ('family', 'ultras', 'visitors') if w in PLAN['own']}; EDGE = {w: edges(w) for w in ENDS}       # `visitors`: his own end again, turned round, on an away night (../rivals)

# the seats by block, dark green / lime / white: `late` as the aerial still shows them, `mix` the patchwork of the years before
LATE = {'west': 'WWWWGGGWWWW', 'sw': 'GGG', 'south': 'GGGWWWWGG', 'se': 'MM', 'east': 'WWWGGGWWW', 'ne': 'MM', 'north': 'GKKKGWGWGG', 'nw': 'MMM'}
MIX = {'west': 'GLGWGLGGWGL', 'sw': 'LGL', 'south': 'GLGWWLGLG', 'se': 'LG', 'east': 'GLWGGLGWG', 'ne': 'LL', 'north': 'LGGKKWGLGG', 'nw': 'LLG'}
TINT = {'G': (.05, .33, .165), 'L': (.27, .60, .18), 'M': (.44, .74, .38), 'W': (.97, .97, .96), 'K': (.10, .11, .12)}
PALETTES = tuple((v, k) for k, v in PLAN['seats'].items()) if 'seats' in PLAN else ((MIX, 'mix'), (LATE, 'late')); TINT.update({k: tuple(v) for k, v in PLAN.get('tint', {}).items()})
SEATING = None                                                                                       # a ground's own hand over a seat: f(stand, t, row, colour) -> colour
def patch(sid, bl, up): return (sum(map(ord, sid)) * 7 + bl * 13 + (5 if up else 0)) % 6              # which blocks of the patchwork are of another green than their neighbours


def zone_of(S, t):
    for w, z in ENDS.items():
        if S.id == z and EDGE[w][0] < t < EDGE[w][1]: return z
    return 'bowl'


def bank(M, S, era, rng):
    """one stand: treads, risers, stairs, seats, the cross aisle, mouths, the front wall and the rim"""
    bare = era == 'terrace'; tint = lambda c, k=.05: tuple(np.clip(np.array(c) * (1 + (rng.random() * 2 - 1) * k), 0, 1)); cells = S.cells(PLAN.get('cell', 4.2))
    split = next((sorted(EDGE[w]) for w, z in ENDS.items() if z == S.id), [])
    def cutcells():
        for a, b, st, bl in cells:
            xs = [a] + [e for e in split if a + 1e-4 < e < b - 1e-4] + [b]
            for p, q in zip(xs, xs[1:]): yield p, q, st, bl
    for a, b, stair, bl in cutcells():
        m = (a + b) / 2; z = zone_of(S, m); f, n, _ = S.at(m); inn = v3((-n[0], 0, -n[1])); lay = lambda k: setattr(M, 'layer', f'{z}.{k}'); u0 = round(rng.random() * 16) * .5; P = S.pt; N = min(S.rows(a), S.rows(b)); vom = next((v for v in S.voms if not stair and bl == v[0] and .24 < m - bl < .76), None)
        w = S.width(a, b, N // 2)
        for r in range(N):
            if vom and vom[2] <= r < vom[3]: continue
            y = S.y(r); da, db = S.d(a, r), S.d(b, r); ea, eb = S.d(a, r + 1) - (S.aw if r == S.aisle and S.aisle else 0), S.d(b, r + 1) - (S.aw if r == S.aisle and S.aisle else 0); w = S.width(a, b, r); lay('con')
            t = tint(PALE if stair else CON if not bare else OLD, .07); ri = tint(GREEN, .1) if bare and r % 6 == 0 and not stair else tuple(x * .9 for x in t)
            if S.aisle and r == S.aisle: ea += S.aw; eb += S.aw
            M.quad(P(a, da, y), P(b, db, y), P(b, eb, y), P(a, ea, y), 'step', t, UP, u=w, u0=u0)
            if r < N - 1: M.quad(P(a, ea, y), P(b, eb, y), P(b, eb, S.y(r + 1)), P(a, ea, S.y(r + 1)), 'riser', foot(ri, .55), inn, u=w, u0=u0)
            if stair and r < N - 1: M.quad(P(a, ea - .4, y + S.rs / 2), P(b, eb - .4, y + S.rs / 2), P(b, eb, y + S.rs / 2), P(a, ea, y + S.rs / 2), 'step', PALE, UP, u=w, v=(0, .5)); M.quad(P(a, ea - .4, y), P(b, eb - .4, y), P(b, eb - .4, y + S.rs / 2), P(a, ea - .4, y + S.rs / 2), 'riser', WHITE, inn, u=w, v=(0, .5))
            if not bare and not stair:
                for pal, name in PALETTES:
                    k = pal[S.id][min(bl, len(pal[S.id]) - 1)]; lay(f'seats-{name}')
                    if GROUND == 'leoforos' and S.id == 'north' and k == 'K' and r > 7: k = 'W'
                    if GROUND == 'leoforos' and name == 'mix' and patch(S.id, bl, S.aisle and r > S.aisle) == 0: k = 'LGW'['GLW'.find(k)] if k in 'GLW' else k
                    if SEATING: k = SEATING(S, m, r, k)
                    e = tint(TINT[k], .08); q = lambda s, d, yy: P(s, d, y + yy); L = w - .08; ga, gb = a + .04 / max(w, .1) * (b - a), b - .04 / max(w, .1) * (b - a)
                    M.quad(q(ga, ea - .46, .42), q(gb, eb - .46, .42), q(gb, eb - .10, .38), q(ga, ea - .10, .38), 'seat', e, UP, u=L, u0=u0, v=(0, .46)); M.quad(q(ga, ea - .10, .38), q(gb, eb - .10, .38), q(gb, eb - .04, .80), q(ga, ea - .04, .80), 'seat', e, inn, u=L, u0=u0, v=(.46, 1))
                    M.quad(q(ga, ea - .04, .80), q(gb, eb - .04, .80), q(gb, eb - .05, .36), q(ga, ea - .05, .36), 'seatback', e, -inn, u=L, u0=u0)
        lay('con'); da, ya = S.rim(a); db, yb = S.rim(b); yr = S.y(N - 1); h = PARA
        # the front wall, a coping; the parapet at the rim and its outer face
        M.quad(P(a, 0, S.base), P(b, 0, S.base), P(b, 0, S.y0), P(a, 0, S.y0), 'wall', tint(PALE if S.id in ('west', 'sw') else CON), inn, u=w, u0=u0)
        ribbon = GREEN if S.id in RAILED else WHITE
        for off, face, c in ((0, inn, ribbon), (.22, -inn, WHITE)): M.quad(P(a, da + off, yr - (.4 if not off else 1.0)), P(b, db + off, yr - (.4 if not off else 1.0)), P(b, db + off, yr + h), P(a, da + off, yr + h), 'wall', tint(c, .04), face, u=w, u0=u0, v=(.2, .8))
        M.quad(P(a, da, yr + h), P(b, db, yr + h), P(b, db + .22, yr + h), P(a, da + .22, yr + h), 'paint', WHITE, UP)
        if S.id in RAILED:                                               # the green rail over it, that carries the boards
            lay('fence'); [M.bar(P(a, da + .1, yr + y), P(b, db + .1, yr + y), .06, POST) for y in (1.5, 2.3)]; M.bar(P(a, da + .1, yr + h), P(a, da + .1, yr + 2.35), .08, POST)
        if vom:
            lay('con'); r0, r1 = vom[2], vom[3]; y0 = S.y(r0); d0a, d0b, d1a, d1b = S.d(a, r0), S.d(b, r0), S.d(a, r1), S.d(b, r1); top = S.y(r1) + .85
            M.quad(P(a, d0a, y0), P(b, d0b, y0), P(b, d1b, y0), P(a, d1a, y0), 'step', OLD, UP); M.quad(P(a, d1a, y0), P(b, d1b, y0), P(b, d1b, y0 + 2.15), P(a, d1a, y0 + 2.15), 'paint', DARK, inn)
            M.quad(P(a, d1a, y0 + 2.15), P(b, d1b, y0 + 2.15), P(b, d1b, top + .5), P(a, d1a, top + .5), 'paint', GREEN, inn); M.quad(P(a, d1a, top + .5), P(b, d1b, top + .5), P(b, d1b + .2, top + .5), P(a, d1a + .2, top + .5), 'paint', GREEN, UP)
            for s, o in ((a, -1), (b, 1)):                                                         # its side walls, only at the mouth's own two ends
                near = [c for c in cells if not c[2] and c[3] == bl and .24 < (c[0] + c[1]) / 2 - bl < .76]
                if (o < 0 and abs(near[0][0] - s) < 1e-6) or (o > 0 and abs(near[-1][1] - s) < 1e-6):
                    dd = (P(b, 0, 0) - P(a, 0, 0)) * o; dA, dB = S.d(s, r0), S.d(s, r1)
                    for ff in (dd, -dd): M.quad(P(s, dA, y0), P(s, dB, y0), P(s, dB, top + .5), P(s, dA, y0 + .95), 'paint', GREEN, ff)
    # the stand's two ends: a stepped cheek down to the grass
    for t, sgn in ((0, -1), (S.k, 1)) if not S.joined else ():
        M.layer = 'bowl.con'; d_ = S.pt(S.k, 0, 0) - S.pt(0, 0, 0) if S.k else UP; t2 = t - sgn * .05; dd = S.pt(t, 0, 0) - S.pt(t2, 0, 0); N = S.rows(t)
        for r in range(0, N, 3): r1 = min(N, r + 3); [M.quad(S.pt(t, S.d(t, r), 0), S.pt(t, S.d(t, r1), 0), S.pt(t, S.d(t, r1), S.y(r1 - 1) + .9), S.pt(t, S.d(t, r), S.y(r) + .9), 'wall', PALE, ff) for ff in (dd, -dd)]


def tube(M, a, b, r, col, n=10, band='paint'):
    a, b = v3(a), v3(b); ax = norm(b - a); s = norm(np.cross(ax, (0, 1, 0) if abs(ax[1]) < .9 else (1, 0, 0))); t = np.cross(ax, s); o = [s * math.cos(k * 2 * math.pi / n) + t * math.sin(k * 2 * math.pi / n) for k in range(n + 1)]
    for k in range(n): M.quad(a + o[k] * r, a + o[k + 1] * r, b + o[k + 1] * r, b + o[k] * r, band, col, o[k] + o[k + 1], nor=(o[k], o[k + 1], o[k + 1], o[k]))


def roof(M, side, own=False):
    """vaulted sheet, a vault a bay, on a green space frame; hung by two tubes from each round pylon at the street edge. In his
    own stand the pylons that stand in his walkway step back to the wall behind him"""
    R = PLAN['roofs'][side]; x0, x1 = R['x']; zi, yi = R['inner']; zo, yo = R['outer']; W = PLAN['roofs']['waves']; w = (x1 - x0) / W; out = 1 if zo > 0 else -1; M.layer = f'roof-{side}.con'; rng = np.random.default_rng(4)
    at = lambda u, v, up=0: v3((x0 + (x1 - x0) * u, yi + (yo - yi) * v + up, zi + (zo - zi) * v)); H = .62; seg = 6; bays = 6
    for i in range(W):
        for j in range(bays):
            c = np.array(SHEET) * (.93 + .1 * rng.random()) * (.96 if j % 2 else 1); v0, v1 = j / bays, (j + 1) / bays - .004
            for k in range(seg):
                a, b = k / seg, (k + 1) / seg; ha, hb = H * math.sin(math.pi * a), H * math.sin(math.pi * b); ua, ub = (i + a) / W, (i + b) / W; na, nb = (norm(v3((-math.cos(math.pi * q) * .75, 1, 0))) for q in (a, b)); p = [at(ua, v0, ha), at(ub, v0, hb), at(ub, v1, hb), at(ua, v1, ha)]
                M.quad(*p, 'roof', tuple(c), UP, nor=(na, nb, nb, na)); M.quad(*[q - v3((0, .05, 0)) for q in p], 'roof', tuple(c * .85), -UP, nor=(-na, -nb, -nb, -na))
        for v, f in ((0, -out), (1, out)):                                                           # the vault's open mouth: a thin lip
            for k in range(seg): a, b = k / seg, (k + 1) / seg; q0, q1 = at((i + a) / W, v, H * math.sin(math.pi * a)), at((i + b) / W, v, H * math.sin(math.pi * b)); M.quad(q0 - v3((0, .12, 0)), q1 - v3((0, .12, 0)), q1, q0, 'paint', WHITE, (0, 0, f))
    M.layer = f'roof-{side}.steel'; n = W; dn = 1.35; E = lambda v: math.sin(math.pi * min(1, max(0, v)))
    for i in range(0, n + 1):                                                                        # the frame: a green truss under every valley, laced across
        u = i / n; k = 7
        for j in range(k):
            v0, v1 = j / k, (j + 1) / k; a, b = at(u, v0, -.06), at(u, v1, -.06); M.bar(a, b, .10, POST); m = at(u, (v0 + v1) / 2, -dn * (.55 + .45 * E((v0 + v1) / 2)))
            M.bar(a, m, .06, POST); M.bar(m, b, .06, POST)
            if j < k - 1: M.bar(m, at(u, (v0 + v1) / 2 + 1 / k, -dn * (.55 + .45 * E((v0 + v1) / 2 + 1 / k))), .09, POST)
            if i < n and i % 2 == j % 2: M.bar(m, at(u + 1 / n, v0, -.06), .05, POST); M.bar(m, at(u + 1 / n, v1, -.06), .05, POST)
    for j in range(8):
        for i in range(0, n, 2): M.bar(at(i / n, j / 7, -.06), at((i + 2) / n, j / 7, -.06), .09, POST)
    for i in range(0, n, 2): M.bar(at(i / n, .5 / 7, -dn * .65), at((i + 2) / n, .5 / 7, -dn * .65), .10, POST)
    M.layer = f'roof-{side}.lamps'
    for i in range(1, n, 2): c = at((i + .5) / n, .02, -.95); M.box(c, (.34, .12, .2), ((1, 0, 0), UP, (0, 0, 1)), 'lamp', WHITE)
    M.layer = f'roof-{side}.con'
    for x in R['pylons']:
        z = R['z']; top, r = R['top'], R['r']; ex = -2.6 if (own and abs(x) < 24) else 0
        if own and abs(x) < 24: z = PLAN['own'][own]['at'][1] + OWN['walk'] - .2
        tube(M, (x, 0, z), (x, top, z), r, GREEN, 12); [M.quad((x - r, top, z - r), (x + r, top, z - r), (x + r, top, z + r), (x - r, top, z + r), 'paint', GREEN, UP)]
        for s in (-1, 1): e = at(min(.99, max(.01, (x + s * 7.4 - x0) / (x1 - x0))), .34, .35); tube(M, (x, top - .7, z), e, .16, GREEN, 6); tube(M, (x, top - 2.0, z), at(min(.99, max(.01, (x + s * 3.6 - x0) / (x1 - x0))), .9, .1), .13, GREEN, 6)


def canopy(M):
    """before 2001: nothing records the long roofs, so only a short flat cover stands over the officials on the avenue (a guess)"""
    M.layer = 'roof-old.con'; a, b = -22, 24; y0, y1 = 10.0, 10.8
    for i in range(12):
        p, q = a + (b - a) * i / 12, a + (b - a) * (i + 1) / 12; M.quad((p, y1, -46), (q, y1, -46), (q, y0, -57), (p, y0, -57), 'roof', PALE, UP); M.quad((p, y1 - .16, -46), (q, y1 - .16, -46), (q, y0 - .16, -57), (p, y0 - .16, -57), 'roof', (.32, .33, .33), -UP); M.quad((p, y1 - .5, -46), (q, y1 - .5, -46), (q, y1 + .05, -46), (p, y1 + .05, -46), 'paint', GREEN, (0, 0, 1))
        if i % 2 == 0: M.bar((p, 5, -52), (p, y0 + .3, -52), .2, POST); M.bar((p, y0 - .1, -57), (p, y1 - .3, -46), .16, POST); M.bar((p, 7.6, -52), (p, y1 - .4, -47), .1, POST)


def masts(M):
    """four round pale shafts outside the corners, a rack of lamps on each"""
    m = PLAN['mast']; H, W, T = m['top'], m['wide'], m['tall']
    for x, z in PLAN['masts']:
        o = norm(v3((-x, 0, -z))); u = v3((-o[2], 0, o[0])); c = v3((x, 0, z)); M.layer = 'masts.con'; n = 5
        for i in range(n): a, b = i / n, (i + 1) / n; tube(M, c + UP * (H - .5) * a, c + UP * (H - .5) * b, .52 - .24 * (a + b) / 2, PALE, 10)
        M.layer = 'masts.steel'; y0 = H - T
        for k in range(5): y = y0 + T * k / 4; M.bar(c + o * .45 - u * W / 2 + UP * y, c + o * .45 + u * W / 2 + UP * y, .10, STEEL)
        for s in (-1, -.33, .33, 1): M.bar(c + o * .45 + u * W / 2 * s + UP * y0, c + o * .45 + u * W / 2 * s + UP * H, .10, STEEL)
        for s in (-1, 1): M.bar(c + UP * (y0 - 1), c + o * .45 + u * W / 2 * s + UP * y0, .09, STEEL)
        d = norm(o - UP * .42); vv = norm(np.cross(d, u)); vv = vv if vv[1] > 0 else -vv
        for j in range(5):
            for i in range(7):
                p = c + o * .75 + u * W * ((i + .5) / 7 - .5) + UP * (y0 + T * (j + .5) / 5); q = [p + u * math.cos((k + .5) * math.pi / 4) * .29 + vv * math.sin((k + .5) * math.pi / 4) * .29 for k in range(8)]; M.layer = 'masts.lamps'
                for f in ((0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)): M.quad(*[q[k] for k in f], 'lamp', WHITE, d)
                M.layer = 'masts.steel'; M.box(p - d * .15, (.13, .25, .25), (d, vv, u), 'steel', (.36, .38, .39), skip=(0,))


def board(M):
    s = PLAN['scoreboard']; M.layer = 'board.con'; zc, hz = (s['z0'] + s['z1']) / 2, (s['z1'] - s['z0']) / 2; yc, hy = (s['y0'] + s['y1']) / 2, (s['y1'] - s['y0']) / 2; ax = ((1, 0, 0), UP, (0, 0, 1))
    M.box((s['x'] + .5, yc, zc), (.45, hy, hz), ax, 'paint', (.035, .037, .04)); [M.box((s['x'] + .6, s['y0'] / 2, zc + e * hz * .62), (.24, s['y0'] / 2, .24), ax, 'paint', (.06, .07, .07)) for e in (-1, 1)]


def path(pts, step):
    a = np.array(pts, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(a, axis=0).T))]; k = max(1, round(s[-1] / step)); q = np.linspace(0, s[-1], k + 1); return [v3((np.interp(x, s, a[:, 0]), 0, np.interp(x, s, a[:, 1]))) for x in q]


def cage(M, pts, h, zone, gates=()):
    """the fence round the grass: dark green posts, a rail at head and foot, wire between; white frames where it opens"""
    p = path(pts, 2.6)
    for i, (a, b) in enumerate(zip(p, p[1:])):
        z = zone((a + b) / 2); M.layer = f'{z}.fence'; M.bar(a, a + UP * h, .09, DEEP); f = i in gates
        for y in (.12, h * .5, h): M.bar(a + UP * y, b + UP * y, .045, DEEP)
        if f: M.bar(a + UP * .1, a + UP * 2.4, .11, WHITE); M.bar(b + UP * .1, b + UP * 2.4, .11, WHITE); M.bar(a + UP * 2.4, b + UP * 2.4, .11, WHITE)
        M.layer = f'{z}.mesh'; n = np.cross(b - a, UP); M.quad(a + UP * .1, b + UP * .1, b + UP * h, a + UP * h, 'mesh', (.05, .16, .09), n)
    M.layer = f'{zone(p[-1])}.fence'; M.bar(p[-1], p[-1] + UP * h, .09, DEEP)


def net(M, pts, y0, y1, zone):
    p = path(pts, 9.5)
    for a, b in zip(p, p[1:]):
        z = zone((a + b) / 2); M.layer = f'{z}.fence'; M.bar(a, a + UP * (y1 + .5), .16, DEEP); M.bar(a + UP * y1, b + UP * y1 , .05, DEEP); M.layer = f'{z}.net'; M.quad(a + UP * y0, b + UP * y0, b + UP * (y1 - .15), a + UP * (y1 - .15), 'mesh', (.02, .20, .10), np.cross(b - a, UP))
    M.layer = f'{zone(p[-1])}.fence'; M.bar(p[-1], p[-1] + UP * (y1 + .5), .16, DEEP)


def dugouts(M):
    """two long benches on the avenue's side, a frame of green steel with pale blue sheets, seats in them"""
    for x, z in PLAN['dugouts']:
        M.layer = 'bowl.fence'; h = 3.6
        for i in range(5): X = x - h + 2 * h * i / 4; M.bar((X, 0, z - 1.1), (X, 2.05, z - 1.1), .07, POST); M.bar((X, 2.05, z - 1.1), (X, 1.75, z + .55), .07, POST)
        M.layer = 'bowl.con'; M.quad((x - h, 2.08, z - 1.12), (x + h, 2.08, z - 1.12), (x + h, 1.78, z + .6), (x - h, 1.78, z + .6), 'paint', SKY, UP); M.quad((x - h, 2.05, z - 1.12), (x + h, 2.05, z - 1.12), (x + h, 1.75, z + .6), (x - h, 1.75, z + .6), 'paint', tuple(c * .7 for c in SKY), -UP); M.quad((x - h, .1, z - 1.14), (x + h, .1, z - 1.14), (x + h, 2.05, z - 1.14), (x - h, 2.05, z - 1.14), 'paint', SKY, (0, 0, 1))
        for s in (-1, 1): [M.quad((x + s * h, .1, z - 1.1), (x + s * h, .1, z + .5), (x + s * h, 1.78, z + .55), (x + s * h, 2.05, z - 1.1), 'paint', SKY, f) for f in ((1, 0, 0), (-1, 0, 0))]
        M.quad((x - h + .2, .46, z - .55), (x + h - .2, .46, z - .55), (x + h - .2, .42, z - .95), (x - h + .2, .42, z - .95), 'seat', GREEN, UP, v=(0, .46)); M.quad((x - h + .2, .42, z - .95), (x + h - .2, .42, z - .95), (x + h - .2, .92, z - 1.02), (x - h + .2, .92, z - 1.02), 'seat', GREEN, (0, 0, 1), v=(.46, 1))


def apron(M):
    """the ground between the grass and the stands: grey concrete, wide in front of the west curve"""
    M.layer = 'bowl.strip'; C = STRIP
    for S in STANDS.values():
        for a, b, *_ in S.cells(5):
            pa, pb = S.pt(a, 0, .015), S.pt(b, 0, .015); ga, gb = (v3((np.clip(p[0], -54.6, 54.6), .015, np.clip(p[2], -35.6, 35.6))) for p in (pa, pb)); M.quad(ga, gb, pb, pa, 'wall', C, UP, v=(.1, .9))
    if 'ways' in PLAN: return
    for i, (p, q) in enumerate(((('west', 11), ('sw', 0)), (('sw', 3), ('south', 0)), (('south', 9), ('se', 0)), (('se', 2), ('east', 0)), (('east', 9), ('ne', 0)), (('ne', 2), ('north', 0)), (('north', 10), ('nw', 0)), (('nw', 3), ('west', 0)))):  # between two stands: the way through, and the wall that closes it
        a, b = STANDS[p[0]], STANDS[q[0]]; A, B = a.pt(p[1], 0, .015), b.pt(q[1], 0, .015); A1, B1 = a.pt(p[1], a.at(p[1])[2], .015), b.pt(q[1], b.at(q[1])[2], .015); c = lambda v: v3((np.clip(v[0], -54.6, 54.6), .015, np.clip(v[2], -35.6, 35.6)))
        M.layer = 'bowl.strip'; M.quad(c(A), c(B), B, A, 'wall', C, UP, v=(.1, .9)); M.quad(A, B, B1, A1, 'wall', C, UP, v=(.1, .9)); M.layer = 'bowl.con'; h = 5.2; M.quad(A1, B1, B1 + UP * h, A1 + UP * h, 'wall', PALE, -v3((A1[0], 0, A1[2])), v=(0, .9)); m = (A + B) / 2
        M.layer = 'bowl.fence'; [M.bar(A + UP * y, B + UP * y, .07, POST) for y in (.2, 1.2, 2.4)]; M.bar(A, A + UP * 2.4, .1, POST); M.bar(B, B + UP * 2.4, .1, POST)


def own_end(M, which, era, rng):
    """the end he stands in, to the game's own measures (away/plan.json `own`), set into the real stand in place of its rows"""
    o = OWN; w = PLAN['own'][which]; X0, Z0 = w['at']; S = STANDS[w['stand']]; bare = era == 'terrace'; ult = which == 'ultras'; tint = lambda c, k=.05: tuple(np.clip(np.array(c) * (1 + (rng.random() * 2 - 1) * k), 0, 1))
    W = (lambda x, y, z: v3((X0 - z, GRASS + y, x))) if ult else (lambda x, y, z: v3((x, GRASS + y, Z0 + z))); L_ = (lambda p: (p[2], X0 - p[0])) if ult else (lambda p: (p[0], p[2] - Z0))
    cuts = {}
    for t in EDGE[which]: a, b = L_(S.pt(t, 0, 0)), L_(S.pt(t, 10, 0)); cuts[int(np.sign(a[0]))] = (a, b, t)
    side = lambda sg, z: (lambda a, b: a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]))(*cuts[sg][:2]); inn = W(0, 0, -1) - W(0, 0, 0); lay = lambda k: setattr(M, 'layer', f'own-{which}.{k}'); ax, ah, rows, ris, dpt = o['aisle'], o['aisleHalf'], o['rows'], o['riser'], o['depth']
    spans = lambda z: [(side(-1, z), -ax - ah, 0), (-ax - ah, -ax + ah, 1), (-ax + ah, -.8, 0), (-.8, .8, 1), (.8, ax - ah, 0), (ax - ah, ax + ah, 1), (ax + ah, side(1, z), 0)]
    def split(x0, x1, st=4.0): n = max(1, math.ceil((x1 - x0) / st)); return [(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n) for i in range(n)]
    def seats(a, b, y, z1, r):
        for pal, name in PALETTES:
            k = pal[S.id][min(len(pal[S.id]) - 1, max(0, int(cuts[-1][2] + (cuts[1][2] - cuts[-1][2]) * ((a + b) / 2 + 23) / 46)))]; lay(f'seats-{name}')
            if GROUND == 'leoforos' and name == 'mix' and patch(S.id, int(((a + b) / 2 + 23) / 5), z1 > 0) == 0: k = 'LGW'['GLW'.find(k)] if k in 'GLW' else k
            e = tint(TINT[k], .08); q = lambda x, d, yy: W(x, y + yy, z1 - d); c0, c1 = a + .06, b - .06; L = c1 - c0; u0 = (a * 1.37) % 8
            M.quad(q(c0, .48, .43), q(c1, .48, .43), q(c1, .10, .39), q(c0, .10, .39), 'seat', e, UP, u=L, u0=u0, v=(0, .46)); M.quad(q(c0, .10, .39), q(c1, .10, .39), q(c1, .04, .81), q(c0, .04, .81), 'seat', e, inn, u=L, u0=u0, v=(.46, 1)); M.quad(q(c0, .04, .81), q(c1, .04, .81), q(c1, .06, .37), q(c0, .06, .37), 'seatback', e, -inn, u=L, u0=u0)
        lay('con')
    for r in range(rows):
        z1, y = -r * dpt, -(r + 1) * ris; z0 = z1 - dpt
        for x0, x1, stair in spans((z0 + z1) / 2):
            for a, b in split(x0, x1, 2.0):
                lay('con'); t = tint(PALE if stair else CON if not bare else OLD, .1); u0 = (a * 1.37) % 8; ri = tint(GREEN, .1) if bare and r % 6 == 5 and not stair else tuple(k * .9 for k in t)
                M.quad(W(a, y, z0), W(b, y, z0), W(b, y, z1), W(a, y, z1), 'step', t, UP, u=b - a, u0=u0); M.quad(W(a, y, z1), W(b, y, z1), W(b, y + ris, z1), W(a, y + ris, z1), 'riser', foot(ri, .6), inn, u=b - a, u0=u0)
                if stair: M.quad(W(a, y + ris / 2, z1 - .42), W(b, y + ris / 2, z1 - .42), W(b, y + ris / 2, z1), W(a, y + ris / 2, z1), 'step', PALE, UP, u=b - a, v=(0, .5)); M.quad(W(a, y, z1 - .42), W(b, y, z1 - .42), W(b, y + ris / 2, z1 - .42), W(a, y + ris / 2, z1 - .42), 'riser', WHITE, inn, u=b - a, v=(0, .5))
                elif not bare: seats(a, b, y, z1, r)
    lay('con'); zf, yf = -rows * dpt, -rows * ris; zb, hw, gh, gt = o['walk'], 3.95, o['gateHalf'], 3.1
    for a, b in split(side(-1, zf), side(1, zf)): M.quad(W(a, -GRASS, zf), W(b, -GRASS, zf), W(b, yf, zf), W(a, yf, zf), 'wall', PALE, inn, u=b - a)
    E = lambda sg, z: side(sg, z) + sg * .4
    for k in range(7):
        z0, z1 = zb * k / 7, zb * (k + 1) / 7
        for a, b in split(E(-1, z0), E(1, z0)): M.quad(W(a, .02, z0), W(b, .02, z0), W(b, .02, z1), W(a, .02, z1), 'pave', tint(OLD, .06), UP, u=b - a, u0=(a * 1.3 + k * 2.1) % 8)
    for a, b in split(E(-1, zb), -gh) + split(gh, E(1, zb)): M.quad(W(a, 0, zb), W(b, 0, zb), W(b, hw, zb), W(a, hw, zb), 'wall', PALE, inn, u=b - a); M.quad(W(a, 0, zb - .012), W(b, 0, zb - .012), W(b, 1.1, zb - .012), W(a, 1.1, zb - .012), 'paint', GREEN, inn)
    M.quad(W(-gh, gt, zb), W(gh, gt, zb), W(gh, hw, zb), W(-gh, hw, zb), 'wall', PALE, inn, v=(0, .1)); M.quad(W(-gh - .4, gt - .02, zb - .03), W(gh + .4, gt - .02, zb - .03), W(gh + .4, gt + .55, zb - .03), W(-gh - .4, gt + .55, zb - .03), 'paint', GREEN, inn)
    up = w.get('upper', 9); step = (S.y(S.rows(5 if S.k > 5 else S.k / 2) - 1) - GRASS - hw) / max(up, 1)
    if ult and up:                                                                                   # the west curve's upper rows go on above the walkway, up to its rim
        n, rr = up, step
        for r in range(n):
            y, z = hw + r * rr, zb + r * .8
            for a, b in split(E(-1, z), E(1, z)):
                lay('con'); M.quad(W(a, y, z), W(b, y, z), W(b, y, z + .8), W(a, y, z + .8), 'step', tint(CON), UP, u=b - a); M.quad(W(a, y, z + .8), W(b, y, z + .8), W(b, y + rr, z + .8), W(a, y + rr, z + .8), 'riser', tint(CON), inn, u=b - a)
                if not bare: seats(a, b, y - .02, z + .8, 0)
        yt, zt = hw + n * rr, zb + n * .8
        for a, b in split(E(-1, zt), E(1, zt)):
            lay('con'); M.quad(W(a, yt, zt), W(b, yt, zt), W(b, yt + PARA, zt), W(a, yt + PARA, zt), 'wall', GREEN, inn, v=(.2, .8)); M.quad(W(a, yt + PARA, zt), W(b, yt + PARA, zt), W(b, yt + PARA, zt + .22), W(a, yt + PARA, zt + .22), 'paint', WHITE, UP)
            lay('fence'); [M.bar(W(a, yt + y, zt + .1), W(b, yt + y, zt + .1), .06, POST) for y in (1.5, 2.3)]; M.bar(W(a, yt + PARA, zt + .1), W(a, yt + 2.35, zt + .1), .08, POST)
    elif ult: yt, zt = hw, zb                                                                        # a deck of its own hangs over this one: nothing above the wall
    else:                                                                                            # the long stand's back: a band of dark glass under the roof, between green posts
        yt, zt = hw, zb; yr = w.get('back', 13.0) - GRASS
        for a, b in split(E(-1, zb), E(1, zb), 3.2): M.quad(W(a, hw, zb), W(b, hw, zb), W(b, hw + 2.1, zb), W(a, hw + 2.1, zb), 'paint', (.055, .075, .085), inn); M.quad(W(a, hw + 2.1, zb), W(b, hw + 2.1, zb), W(b, yr, zb), W(a, yr, zb), 'wall', PALE, inn, v=(0, .6)); M.bar(W(a, hw, zb - .06), W(a, hw + 2.1, zb - .06), .12, GREEN); [M.bar(W(a, y, zb - .06), W(b, y, zb - .06), .1, GREEN) for y in (hw, hw + 2.1)]
    for sg in (-1, 1):                                                                               # the cheeks: down his end's two sides, from the grass to the rim, over both levels
        t = cuts[sg][2]; Dm = S.rim(t)[0]; ds = list(np.linspace(0, Dm, 13)); zof = lambda d: L_(S.pt(t, d, 0))[1]
        mine = lambda z: (0 if 0 <= z < zb else (hw + (z - zb) / .8 * step if ult and up else 0) if z >= zb else max(-rows * ris, z / dpt * ris)) + GRASS; real = lambda d: S.y0 + d / (Dm / S.rows(t)) * S.rs; top = lambda d: max(mine(zof(d)), real(d)) + .9
        lay('con'); f = W(-sg, 0, 0) - W(0, 0, 0)
        for d0, d1 in zip(ds, ds[1:]):
            p, q = S.pt(t, d0, 0), S.pt(t, d1, 0)
            for off, ff in ((0, f), (.16, -f)): e = -norm(v3(f)) * off; M.quad(p + e, q + e, q + e + UP * top(d1), p + e + UP * top(d0), 'wall', PALE, ff)
            e = -norm(v3(f)) * .16; M.quad(p + UP * top(d0), q + UP * top(d1), q + e + UP * top(d1), p + e + UP * top(d0), 'paint', GREEN, UP)
        a0 = S.pt(t, 0, 0); a1 = W(side(sg, zf), 0, zf); a1[1] = 0
        for ff in (f, -f): M.quad(a1, a0, a0 + UP * top(0), a1 + UP * (GRASS + yf + .9), 'wall', PALE, ff)
        if zof(Dm) < zb:                                                                             # and on to the back wall where the walkway is deeper than the stand
            p, q = S.pt(t, Dm, 0), W(E(sg, zb), 0, zb); q[1] = 0; [M.quad(p, q, q + UP * (GRASS + (yt if not ult else hw) + PARA), p + UP * top(Dm), 'wall', PALE, ff) for ff in (f, -f)]


def build(era='seats'):
    rng = np.random.default_rng(13); M = Mesh(); bare = era == 'terrace'
    for S in STANDS.values(): bank(M, S, era, rng)
    apron(M); half = PLAN['own']['half']; mid = lambda p: 'west' if p[0] < 0 and abs(p[2]) < half else 'bowl'
    f = PLAN['fence']; cage(M, f['west'], f['h'], mid, (6, 17, 26)); E = [S.pt(t, -.05, 0)[[0, 2]].tolist() for S, ts in ((STANDS['se'], (0, 1, 2)), (STANDS['east'], range(10)), (STANDS['ne'], (0, 1, 2))) for t in ts]; cage(M, E, 3.4, lambda p: 'bowl', (9, 21, 33))
    own_fence(M, f)
    if not bare: net(M, f['net'], f['h'], f['netTop'], lambda p: 'bowl'); roof(M, 'south'); roof(M, 'north'); board(M)
    else: canopy(M)
    if not bare: M2 = M.layer; own_roof(M)
    masts(M); dugouts(M)
    for w in ('family', 'ultras'): own_end(M, w, era, rng)
    if not bare: goal_poles(M)
    import town; town.town(M)
    return M


def goal_poles(M):
    """the two tall poles behind the scoreboard's goal, their net let down"""
    M.layer = 'bowl.fence'; [tube(M, (57.4, 0, z), (57.4, 9.5, z), .09, DEEP, 6) for z in (-13, 13)]


def own_fence(M, f):
    """in his own view the rows run on past the real fence, so the cage stands at their foot instead"""
    z = PLAN['own']['half'] + .6; x = PLAN['own']['ultras']['at'][0] + OWN['rows'] + .45; cage(M, [[-59.6, -z], [x, -z], [x, z], [-59.6, z]], f['h'], lambda p: 'own-ultras', (4, 11, 17))


def own_roof(M):
    """the south roof once more with its pylons at the wall behind him: only the pylons differ, so only they are doubled"""
    A = Mesh(); roof(A, 'south', own='family')
    for (la, mat), qs in list(M.q.items()):
        if la == 'roof-south.con' and mat == 'trim': pyl = [q for q in qs if len(q[2]) == 3 and tuple(q[2]) == GREEN]; M.q[(la, mat)] = [q for q in qs if not (len(q[2]) == 3 and tuple(q[2]) == GREEN)]; M.q[('south.pylons', mat)] = pyl
    M.q[('own-family.pylons', 'trim')] = [q for q in A.q[('roof-south.con', 'trim')] if len(q[2]) == 3 and tuple(q[2]) == GREEN]


if __name__ == '__main__':
    for era in ('terrace', 'seats'):
        t = build(era).tris(); print(era, sum(t.values()), {k: n for k, n in t.items() if n > 900})
