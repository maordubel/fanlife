"""LIFE · the Olympic Stadium of Athens, what stands there besides the two tiers: the shelter between them, the red track with its
lanes, the screens in the two open corners; until 2002 the four lamp masts that lean away from the bowl, from 2004 the white roof:
two arches of 304 metres, the torsion tubes under them, the ribs hung on cables, the skin (Pollalis, Harvard, 2006)."""
import math
import numpy as np
import ground as g
from ground import DARK, OLD, PALE, PLAN, STANDS, STEEL, UP, WHITE, norm, v3
O, RF, AR, TT = PLAN['oval'], PLAN['roof'], PLAN['arch'], PLAN['torsion']; L, R = O['half'], O['r']; BONE, SHADE, HALF = (.92, .93, .93), (.40, .395, .38), PLAN['own']['half']


def oval(r, step):
    """points round the ground `r` metres from its long axis, with the way out"""
    n, m = max(2, round(2 * L / step)), max(4, round(r * math.pi / step)); out = [(v3((L - 2 * L * i / n, 0, r)), v3((0, 0, 1))) for i in range(n)]
    for i in range(m): a = math.pi / 2 + math.pi * i / m; o = v3((math.cos(a), 0, math.sin(a))); out.append((v3((-L, 0, 0)) + o * r, o))
    out += [(v3((-L + 2 * L * i / n, 0, -r)), v3((0, 0, -1))) for i in range(n)]
    for i in range(m): a = -math.pi / 2 + math.pi * i / m; o = v3((math.cos(a), 0, math.sin(a))); out.append((v3((L, 0, 0)) + o * r, o))
    return out


def mine(p, more=.6):
    """the zone of a place between the tiers: his own end's walkway runs through it there, so it goes with that stand"""
    return 'south' if p[2] > 60 and abs(p[0]) < HALF + more else ('west' if p[0] < 0 else 'east') if abs(p[0]) > 90 and abs(p[2]) < HALF + more else 'bowl'


def between(M):
    """the walkway behind the lower tier, in the shade of the upper: its floor, its back wall, the sloping ceiling and the frames that carry it"""
    P = oval(R, 4.5); n = len(P); open_ = gap; y0, yf, yb = STANDS['west'].y(16), 8.45, 15.4
    for i in range(n):
        (a, o), (b, w) = P[i], P[(i + 1) % n]; q = lambda d, y: (a + o * d + UP * y, b + w * d + UP * y); m = (a + b) / 2 + o * 18; M.layer = f'{mine(m)}.con'; f, k = q(13.6, y0), q(27.6, y0); M.quad(*f, k[1], k[0], 'pave', OLD, UP)
        if open_(m): continue
        t = q(27.6, yb); M.quad(*k, t[1], t[0], 'wall', SHADE, -o); M.layer = f'{mine(m, 6)}.con'; c = q(13.4, yf); e = q(27.6, yb); M.quad(*c, e[1], e[0], 'soffit', tuple(min(1, v * 1.25) for v in PALE), -UP, nor=(tuple(-o * .5 + UP * .8),) * 4)
        # (over his own end the ceiling goes with that stand: seen from the rail it hung across the whole far side, 31.12.2026)
        if i % 2 == 0 and mine(m, 6) == 'bowl': M.bar(c[0] + o * .5 - UP * .35, e[0] - UP * .35, .75, tuple(v * .86 for v in PALE), 'soffit', .8)
        if i % 2 == 0 and mine(m) == 'bowl': M.bar(a + o * 21 + UP * y0, a + o * 21 + UP * 11.9, .7, tuple(v * .8 for v in PALE), 'paint', .7)
    for i in range(n):                                                                              # the rail on the upper tier's front
        (a, o), (b, w) = P[i], P[(i + 1) % n]; m = (a + b) / 2 + o * 18
        if open_(m): continue
        M.layer = f'{mine(m, 6)}.fence'
        a, b = a + o * 13.45, b + w * 13.45; [M.bar(a + UP * y, b + UP * y, .06, STEEL) for y in (10.0, 10.45)]; M.bar(a + UP * 9.5, a + UP * 10.45, .06, STEEL)


def track(M):
    """the red ground from the grass out, in three rings so the shade at the rows stays at the rows; the lanes; the grey strip"""
    M.layer = 'bowl.strip'; r0, r1 = O['track']; p = oval(r1 + 1.6, 5); c = lambda q: v3((np.clip(q[0], -54.6, 54.6), 0, np.clip(q[2], -35.6, 35.6)))
    for (a, _), (b, _) in zip(p, p[1:] + p[:1]):
        for s, t in ((0, .4), (.4, .8), (.8, 1)): M.quad(*[c(q) + (q - c(q)) * k + UP * .015 for q, k in ((a, s), (b, s), (b, t), (a, t))], 'paint', g.STRIP, UP)
    for k in range(9):
        p = oval(r0 + (r1 - r0) * k / 8, 6.5)
        for (a, o), (b, w) in zip(p, p[1:] + p[:1]): M.quad(a - o * .05 + UP * .03, b - w * .05 + UP * .03, b + w * .05 + UP * .03, a + o * .05 + UP * .03, 'paint', (.86, .84, .80), UP)
    for (a, o), (b, w) in zip(p, p[1:] + p[:1]): M.quad(a + UP * .026, b + UP * .026, b + w * 5.4 + UP * .026, a + o * 5.4 + UP * .026, 'wall', (.44, .45, .43), UP, v=(.1, .9))      # the grey strip along the first row


def edge(M):
    """a rail in front of the first row"""
    P = oval(R - .6, 3.4); n = len(P)
    for i in range(n):
        a, b = P[i][0], P[(i + 1) % n][0]; m = (a + b) / 2; z = 'south' if m[2] > 50 and abs(m[0]) < HALF else ('west' if m[0] < 0 else 'east') if abs(m[0]) > 88 and abs(m[2]) < HALF else 'bowl'; M.layer = f'{z}.fence'; M.bar(a, a + UP * 1.5, .07, STEEL); M.bar(a + UP * 1.5, b + UP * 1.5, .06, STEEL); M.bar(a + UP * .8, b + UP * .8, .04, STEEL)
    for layer, at in (('own-ultras', lambda e: (-(L + R) + 4.4, 0, e)), ('own-family', lambda e: (e, 0, R - 4.4))):
        M.layer = f'{layer}.fence'; e = np.linspace(-HALF, HALF, 15); [M.bar(at(k), v3(at(k)) + UP * 1.5, .07, STEEL) for k in e]; [M.bar(v3(at(e[0])) + UP * y, v3(at(e[-1])) + UP * y, w, STEEL) for y, w in ((1.5, .06), (.8, .04))]


def screens(M):
    """one in each of the two corners where the upper tier is open"""
    for sx, sz in ((-1, 1), (1, -1)):
        s = math.sqrt(.5); c = v3((sx * (L + (R + 30) * s), 17.4, sz * (R + 30) * s)); o = norm(v3((-sx, -.1, -sz))); u = norm(np.cross(UP, o)); vv = np.cross(o, u); M.layer = 'screens.con'; M.box(c, (8.6, 4.5, .5), (u, vv, o), 'paint', DARK); M.layer = 'screens.steel'; [M.bar(v3((c[0], 6.5, c[2])) + u * e - o * .8, c + u * e - o * .8 + UP * 4.2, .5, STEEL) for e in (-6, 6)]


def masts(M):
    """1982: four tall lattice masts outside the corners, leaning away from the bowl, a rack of lamps on each"""
    m = PLAN['mast']
    for x, z in PLAN['masts']:
        o = norm(v3((x - math.copysign(L, x), 0, z))); u = v3((-o[2], 0, o[0])); f = v3((x, PLAN['plaza'], z)); t = f + o * m['lean'] + UP * (m['top'] - PLAN['plaza']); ax = norm(t - f); w = np.cross(ax, u); M.layer = 'masts.steel'; n = 9; c = lambda k, a, b: f + (t - f) * k / n + (u * a + w * b) * (1.35 - .55 * k / n)
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): M.bar(c(0, a, b), c(n, a, b), .30, BONE)
        for k in range(n):
            q = [c(k + (j % 2), a, b) for j, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)))]; [M.bar(p, r, .15, BONE) for p, r in zip(q, q[1:])]
        d = norm(-o * .85 - UP * .5); vv = np.cross(u, d); vv = vv if vv[1] > 0 else -vv; W, T = m['wide'], m['tall']; c0 = t + d * .9; [M.bar(c0 - u * W / 2 + vv * e * T, c0 + u * W / 2 + vv * e * T, .14, STEEL) for e in (-.5, -.17, .17, .5)]; [M.bar(c0 + u * e * W - vv * T / 2, c0 + u * e * W + vv * T / 2, .14, STEEL) for e in (-.5, 0, .5)]
        for j in range(5):
            for i in range(8): p = c0 + d * .3 + u * W * ((i + .5) / 8 - .5) + vv * T * ((j + .5) / 5 - .5); M.layer = 'masts.lamps'; M.quad(p - u * .3 - vv * .36, p + u * .3 - vv * .36, p + u * .3 + vv * .36, p - u * .3 + vv * .36, 'lamp', WHITE, d); M.layer = 'masts.steel'; M.quad(p - u * .34 - vv * .4 - d * .1, p + u * .34 - vv * .4 - d * .1, p + u * .34 + vv * .4 - d * .1, p - u * .34 + vv * .4 - d * .1, 'steel', (.36, .38, .39), -d)


def edges(x, side):
    """the roof across its width at `x`: (z, y) of its inner edge, of the torsion tube, of its outer edge"""
    t = (x - RF['mid']) / 130; z = lambda k: float(np.interp(x, *zip(*RF[k]))); return ((side * z('inner'), 41 - 25.3 * t * t + 26.3 * t ** 4), (side * (TT['z'][0] + (TT['z'][1] - TT['z'][0]) * t * t), 37 - 17 * t * t), (side * z('outer'), 39 - 16 * t * t))


def skin(x, side, v):
    """a place on the roof: v = 0 its inner edge, 1 the torsion tube, 2 its outer edge; it hangs in a shallow dish between the three"""
    (z0, y0), (z1, y1), (z2, y2) = edges(x, side); k = v if v < 1 else v - 1; a, b = ((z0, y0), (z1, y1)) if v < 1 else ((z1, y1), (z2, y2)); return v3((x, a[1] + (b[1] - a[1]) * k - math.sin(math.pi * k) * 1.1, a[0] + (b[0] - a[0]) * k))


def arch(x, side):
    a, b = AR['feet']; t = (x - (a + b) / 2) / ((b - a) / 2); return v3((x, PLAN['plaza'] + AR['rise'] * (1 - t * t), side * AR['z']))


def roof(M):
    x0, x1 = -131, 121; n = 42; xs = np.linspace(x0, x1, n + 1); vs = (0, .5, 1, 1.5, 2)
    for side in (-1, 1):
        for i in range(n):
            a, b = xs[i], xs[i + 1]; M.layer = 'roof.con'
            for v, w in zip(vs, vs[1:]):
                q = [skin(a, side, v), skin(b, side, v), skin(b, side, w), skin(a, side, w)]; nn = norm(np.cross(q[1] - q[0], q[3] - q[0])); nn = nn if nn[1] > 0 else -nn; c = .96 + .05 * ((i + int(v * 2)) % 2)
                M.quad(*q, 'paint', tuple(k * c for k in (.52, .64, .71)), UP, nor=(tuple(nn),) * 4); M.quad(*[p - UP * .12 for p in q], 'paint', tuple(k * c for k in (.66, .77, .83)), -UP, nor=((0, .9, .2),) * 4)      # the day comes through it, so its underside is lit from above
            M.layer = 'roof.steel'
            for v, w in zip(vs, vs[1:]): M.bar(skin(a, side, v) - UP * .55, skin(a, side, w) - UP * .55, .34, BONE, 'paint', .8)
        M.layer = 'roof.steel'
        for v, r in ((0, .5), (2, .5), (1, TT['r'])):
            p = [skin(x, side, v) - UP * (.5 if v != 1 else 1.9) for x in np.linspace(x0, x1, 31)]; [g.tube(M, a, b, r, BONE, 8 if v == 1 else 6) for a, b in zip(p, p[1:])]
        M.layer = 'trusses.steel'; a, b = AR['feet']; p = [arch(x, side) for x in np.linspace(a, b, 37)]; [g.tube(M, q, r, AR['r'], BONE, 9) for q, r in zip(p, p[1:])]
        for x in np.linspace(a + 24, b - 24, 30):                                                     # the cables: from the arch to the outer edge and to the inner
            xr = min(x1, max(x0, x)); [M.bar(arch(x, side), skin(xr, side, v), .13, (.80, .82, .83)) for v in (2, .12)]
        for e, xe in ((a, x0), (b, x1)):                                                             # the pier's head, the tubes from it to the two corners and to the middle, where the halves meet
            s = 1 if e > 0 else -1; h = arch(e - s * 5.5, side); tip = v3((xe + s * 3, 42, 0)); g.tube(M, h, tip, 1.05, BONE, 8); g.tube(M, h, skin(xe, side, 1) - UP * 1.9, TT['r'], BONE, 8); g.tube(M, h, skin(xe, side, 2) - UP * .5, .6, BONE, 6); M.bar(skin(xe, side, 2) - UP * .5, tip, .9, BONE, 'paint')
            f = v3((e, PLAN['plaza'], side * AR['z'])); u = v3((0, 0, 1)); w = v3((s, 0, 0)); q = [f + u * i * 5 + w * j * 8 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; t = [h + u * i * 1.8 + w * j * 1.6 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            for i, o in enumerate((-w, u, w, -u)): j = (i + 1) % 4; M.quad(q[i], q[j], t[j], t[i], 'paint', BONE, o)
    for i in range(1, n):                                                                            # the lamps under the inner edges
        for side in (-1, 1):
            p = skin(xs[i], side, 0) - UP * 1.5 - v3((0, 0, side * .4)); d = norm(v3((0, -.8, -side))); u = v3((1, 0, 0)); vv = np.cross(u, d)
            for e in (-1.5, 0, 1.5): M.layer = 'roof.lamps'; M.quad(*[p + u * (e + i_ * .42) + vv * j * .34 for i_, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 'lamp', WHITE, d); M.layer = 'roof.steel'; M.quad(*[p - d * .1 + u * (e + i_ * .48) + vv * j * .4 for i_, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 'steel', STEEL, -d)


def gap(m):
    """is a place in one of the two corners where the upper tier is open"""
    return abs(m[0]) > L and m[0] * m[2] < 0 and abs(math.degrees(math.atan2(abs(m[2]), abs(m[0]) - L)) - 45) < 11


def outside(M, era):
    """the ground from its plaza: concrete frames that lean out under the upper tier, a wall of glass and white bars behind them, the rim"""
    M.lift = .4; y0, P = PLAN['plaza'], oval(R, 9); n = len(P); top = STANDS['upper-a'].rim(4)[1] + g.PARA; rng = np.random.default_rng(82); FR = (.70, .69, .665)
    for i in range(n):
        (a, o), (b, w) = P[i], P[(i + 1) % n]; q = lambda d, y: (a + o * d + UP * y, b + w * d + UP * y); m = (a + b) / 2 + o * 18; M.layer = 'bowl.con'; f, k = q(41.4, y0), q(90, y0 - 1.2); M.quad(*f, k[1], k[0], 'paint', PALE, UP)
        if gap(m):                                                                                   # the open corner: the lower tier's back, a wall with a gate in it
            c, d = q(27.6, y0), q(27.6, 11.4); M.quad(*c, d[1], d[0], 'wall', PALE, o); f = q(27.6, y0); M.quad(*f, *q(41.4, y0)[::-1], 'paint', PALE, UP); continue
        c = q(27.6, y0); d = q(27.6, 16.2); M.quad(*c, d[1], d[0], 'paint', (.16, .21, .24), o); r = q(41.2, top - 2.6); M.quad(*d, r[1], r[0], 'paint', tuple(v * .8 for v in FR), o - UP, nor=(tuple(o * .8 + UP * .3),) * 4); M.quad(*c, *q(41.4, y0)[::-1], 'paint', OLD, UP)
        r0, r1 = q(41.2, top - 2.6), q(41.5, top); M.quad(*r0, r1[1], r1[0], 'wall', PALE, o, v=(.1, .7)); M.quad(*r1, *q(40.9, top)[::-1], 'paint', WHITE, UP)
        M.bar(a + o * 30.5 + UP * y0, a + o * 30.5 + UP * 15.2, 1.05, FR, 'wall', 1.5); M.bar(a + o * 30.4 + UP * 14.6, a + o * 41.0 + UP * (top - 2.2), 1.0, FR, 'wall', 1.5); M.bar(a + o * 27.4 + UP * 15.6, a + o * 31 + UP * 15.6, 1.0, FR, 'wall', 1.2)      # the frame: a post, the arm that leans out to the rim, the beam between
        M.layer = 'bowl.steel'; e = lambda t, y: (a + (b - a) * t) + norm(o * (1 - t) + w * t) * 27.9 + UP * y
        for y in (y0 + 3.4, y0 + 6.2): M.bar(e(0, y), e(1, y), .22, BONE)
        [M.bar(e(t, y0), e(t, 16.0), .12, BONE) for t in np.linspace(.1, .9, 7)]
        if i % 3 == 1: M.layer = 'bowl.con'; p = [e(t, y) + o * .1 for t, y in ((.22, y0), (.78, y0), (.78, y0 + 3.2), (.22, y0 + 3.2))]; M.quad(*p, 'paint', DARK, o)      # a way in
    M.layer = 'bowl.steel'; [M.bar(P[i][0] + P[i][1] * 41.2 + UP * top, P[i][0] + P[i][1] * 41.2 + UP * (top + 6), .1, BONE) for i in range(0, n, 2)]
    screens(M); roof(M) if era == 'seats' else masts(M)


def far(M):
    """what shows over the rim and through the open corners: the plaza and the mountains round the basin (heights a guess)"""
    import town as T
    P = oval(R + 27.6, 12); M.layer = 'bowl.con'; [M.quad(a + UP * 7.2, b + UP * 7.2, b + w * 60 + UP * PLAN['plaza'], a + o * 60 + UP * PLAN['plaza'], 'paint', PALE, UP) for (a, o), (b, w) in zip(P, P[1:] + P[:1])]
    M.layer = 'far.steel'; T.ridge(M, (0, 0), 260, (0, 2 * math.pi), (13, 15, 13, 16, 14, 17, 15, 13, 15, 14, 13), (.20, .25, .17), (.15, .20, .12), 5); T.ridge(M, (0, 0), 1500, (.2, 3.4), (90, 150, 230, 260, 220, 160, 110, 90), (.62, .68, .74), (.46, .53, .60), 9); T.ridge(M, (0, 0), 1520, (3.8, 6.1), (60, 110, 190, 250, 210, 140, 70), (.62, .68, .74), (.46, .53, .60), 11)


def build(M, era, rng):
    M.lift = .4 if era == 'seats' else getattr(M, 'lift', 0)
    for S in STANDS.values(): g.bank(M, S, era, rng)
    between(M); track(M); edge(M); screens(M); g.dugouts(M); far(M)
    roof(M) if era == 'seats' else masts(M)
    for w in ('family', 'ultras'): g.own_end(M, w, era, rng)
