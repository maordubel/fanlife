"""LIFE · Nikos Goumas (Nea Filadelfeia), what stands there besides the banks: the Skepasti's deck, soffit, struts and flags, the
small yellow roof over the west with the glazed gallery behind it, the cinder track, the wire, the park and the blocks."""
import json, math
import numpy as np
import ground as g
from ground import DARK, OLD, PALE, PLAN, STANDS, STEEL, UP, WHITE, norm, v3
YEL, CONC, PALEY = (.86, .60, .03), (.60, .59, .565), (.90, .74, .20); CINDER = g.STRIP


def skepasti(M, rng):
    """the lower deck's ceiling, which is the upper one; its parapet in panels between fins; what holds the nets"""
    D, L = STANDS['deck'], STANDS['west']; xf, xb = -82.0, -96.2; yf, yb = 7.35, D.y(D.rows(1) - 1) - .75; n = 18
    M.layer = 'deck.con'
    for i in range(n):
        z0, z1 = -33 + 66 * i / n, -33 + 66 * (i + 1) / n; t = .92 + .12 * rng.random()
        for a, b in ((0, .5), (.5, 1)): M.quad((xf + (xb - xf) * a, yf + (yb - yf) * a, z0), (xf + (xb - xf) * a, yf + (yb - yf) * a, z1), (xf + (xb - xf) * b, yf + (yb - yf) * b, z1), (xf + (xb - xf) * b, yf + (yb - yf) * b, z0), 'soffit', tuple(c * t for c in CONC), -UP, nor=((.7, .7, 0),) * 4)        # lit off the grass, not from under
        M.quad((xb, yb, z0), (xb, yb, z1), (-101, yb, z1), (-101, yb, z0), 'soffit', tuple(c * t * .9 for c in CONC), -UP, nor=((.7, .7, 0),) * 4); M.quad((-101, 1.6, z0), (-101, 1.6, z1), (-101, yb, z1), (-101, yb, z0), 'wall', tuple(c * t * .8 for c in CONC), (1, 0, 0))
        if i % 3 == 0:                                                                              # the raking beam under every sixth panel, and its column at the back
            M.bar((xf + .4, yf - .25, z0), (xb, yb - .35, z0), .55, tuple(c * .8 for c in CONC), 'soffit', .6); M.bar((-93.5, 5.8, z0), (-93.5, yb - .5, z0), .6, tuple(c * .7 for c in CONC), 'paint', .6)
    ax = ((0, 0, 1), UP, (1, 0, 0))
    for i in range(n + 1): z = -33 + 66 * i / n; M.box((xf + .14, 8.55, z), (.09, 1.2, .16), ax, 'wall', tuple(c * 1.06 for c in CONC))
    M.quad((xf + .02, 9.82, -33), (xf + .02, 9.82, 33), (xf - .3, 9.82, 33), (xf - .3, 9.82, -33), 'paint', PALE, UP)
    M.layer = 'deck.fence'
    for i in range(9):                                                                               # the yellow struts that carried the netting down over the lower tier
        z = -30 + 60 * i / 8; M.bar((xf + .3, 7.6, z), (-73.4, 3.6, z), .14, YEL); M.bar((-73.4, 1.4, z), (-73.4, 3.6, z), .12, YEL)
    for i in range(8): z0, z1 = -30 + 7.5 * i, -22.5 + 7.5 * i; M.layer = 'deck.mesh'; M.quad((xf + .3, 7.6, z0), (xf + .3, 7.6, z1), (-73.4, 3.6, z1), (-73.4, 3.6, z0), 'mesh', (.30, .30, .28), UP); M.layer = 'deck.fence'
    x, y = -95.8, D.y(D.rows(1) - 1) + g.PARA
    for i in range(9):                                                                               # the flagpoles on its rim, a plain flag of the club's two colours on each
        z = -30 + 60 * i / 8; M.bar((x, y, z), (x, y + 5.4, z), .07, STEEL); c = (YEL, DARK)[i % 2]; w = 1.9
        for k in range(3): a, b = w * k / 3, w * (k + 1) / 3; f = lambda s: .22 * math.sin(s * 2.4 + i); [M.quad((x + f(a), y + 4.1 - a * .2, z + a), (x + f(b), y + 4.1 - b * .2, z + b), (x + f(b), y + 5.3 - b * .2, z + b), (x + f(a), y + 5.3 - a * .2, z + a), 'paint', c, ff) for ff in ((1, 0, 0), (-1, 0, 0))]


def west_roof(M):
    """a thin, nearly flat yellow-edged roof on a few tall posts over the middle of the west, the long glazed gallery behind the last row"""
    R = PLAN['roof']; x0, x1 = R['x']; zi, zo = R['z']; yi, yo = R['y']; n = 20; M.layer = 'roof.con'
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; M.quad((a, yi, zi), (b, yi, zi), (b, yo, zo), (a, yo, zo), 'roof', PALE, UP); M.quad((a, yi - .2, zi), (b, yi - .2, zi), (b, yo - .2, zo), (a, yo - .2, zo), 'roof', tuple(c * .7 for c in PALE), -UP)
    for z, y, f in ((zi, yi, 1), (zo, yo, -1)): M.quad((x0, y - .55, z), (x1, y - .55, z), (x1, y + .12, z), (x0, y + .12, z), 'paint', YEL, (0, 0, f))
    for x, f in ((x0, -1), (x1, 1)): M.quad((x, yi - .55, zi), (x, yo - .55, zo), (x, yo + .12, zo), (x, yi + .12, zi), 'paint', YEL, (f, 0, 0))
    M.layer = 'roof.steel'
    for x in R['posts']: M.bar((x, 1.4, -51.2), (x, yi - .3, -51.2), .34, YEL); M.bar((x, 10.8, -51.2), (x, yi - .4, zi + 1.2), .16, YEL); M.bar((x, yi - .35, zi + .3), (x, yo - .3, zo), .26, YEL); M.bar((x, 9, -70.2), (x, yo - .3, -65.4), .2, YEL)
    M.layer = 'gallery.con'; a, b = R['box']; z = -70.9; y0 = STANDS['north'].rim(3)[1] + .9; k = 32
    for i in range(k):
        p, q = a + (b - a) * i / k, a + (b - a) * (i + 1) / k; M.quad((p, y0, z), (q, y0, z), (q, y0 + 1.0, z), (p, y0 + 1.0, z), 'paint', YEL, (0, 0, 1)); M.quad((p, y0 + 1.0, z), (q, y0 + 1.0, z), (q, y0 + 2.7, z), (p, y0 + 2.7, z), 'paint', (.10, .13, .15), (0, 0, 1)); M.bar((p, y0 + 1, z + .05), (p, y0 + 2.7, z + .05), .09, WHITE)
    M.quad((a, y0 + 2.7, z + .5), (b, y0 + 2.7, z + .5), (b, y0 + 2.9, z - 3), (a, y0 + 2.9, z - 3), 'paint', PALE, UP); M.quad((a, y0 + 2.5, z + .5), (b, y0 + 2.5, z + .5), (b, y0 + 2.9, z + .5), (a, y0 + 2.9, z + .5), 'paint', WHITE, (0, 0, 1))


def track(M):
    """cinder: the lanes' pale lines round the north curve and down both sides, the pale fan behind the goal"""
    M.layer = 'bowl.strip'; W_ = (.78, .72, .64); c = (32, -3.5)
    for k in range(5):
        rx, rz = 38.5 + 1.25 * k * 1.25, 38.2 + 1.05 * k; o = [v3((c[0] + rx * math.cos(a), .03, c[1] + rz * math.sin(a))) for a in np.linspace(-math.pi / 2, math.pi / 2, 25)]
        for a, b in zip(o, o[1:]): d = norm(v3((a[0] - c[0], 0, a[2] - c[1]))) * .07; M.quad(a - d, b - d, b + d, a + d, 'paint', W_, UP)
    M.quad((57, .024, -9), (57, .024, 9), (68.5, .024, 4), (68.5, .024, -4), 'wall', (.62, .50, .36), UP, v=(.1, .9))


def fences(M):
    h = PLAN['fence']; mid = lambda w: (lambda p: 'west' if w == 'u' and abs(p[2]) < 24 else 'south' if w == 'f' and abs(p[0]) < 24 else 'east' if w == 'e' and p[0] > 60 and abs(p[2]) < 24 else 'bowl')
    for sid in ('sw', 'south', 'east', 'north', 'nw'): S = STANDS[sid]; g.cage(M, [S.pt(t, -.5, 0)[[0, 2]].tolist() for t in np.linspace(0, S.k, 14)], h, mid('f' if sid == 'south' else 'e' if sid == 'east' else ''))
    M.layer = 'west.fence'; z = np.linspace(-31.5, 31.5, 85)
    for a, b in zip(z, z[1:]): M.bar((-72.4, 0, a), (-72.4, 2.0, a), .05, YEL); M.bar((-72.4, 2.0, a), (-72.1, 2.35, a), .05, YEL)
    for y in (.4, 1.9): M.bar((-72.4, y, -31.5), (-72.4, y, 31.5), .06, YEL)
    x, zf = -72.45, 41.5
    M.layer = 'own-ultras.fence'
    for a in np.linspace(-23.3, 23.3, 63): M.bar((x, 0, a), (x, 2.0, a), .05, YEL); M.bar((x, 2.0, a), (x + .3, 2.35, a), .05, YEL)
    [M.bar((x, y, -23.3), (x, y, 23.3), .06, YEL) for y in (.4, 1.9)]
    g.cage(M, [[-23.3, zf], [23.3, zf]], h, lambda p: 'own-family')


def town(M):
    """the blocks of Nea Filadelfeia on the south and west, the trees of the park on the north and east (OpenStreetMap, ODbL)"""
    import town as T
    rng = np.random.default_rng(1924); M.layer = 'far.steel'
    for p in json.loads((g.HERE.parent / 'rivals/goumas-town.json').read_text()): T.block(M, p['p'], (p.get('n') or 3 + int(rng.random() * 3)) * 3.05 + .6, rng, base=9)
    T.ridge(M, (0, 0), 235, (.55, 2.6), (13, 16, 14, 17, 15, 18, 15, 17, 14, 16, 13), (.16, .22, .13), (.10, .17, .08), 7); T.ridge(M, (0, 0), 1500, (.3, 2.9), (60, 120, 150, 190, 170, 210, 160, 120, 80), (.62, .68, .74), (.46, .53, .60), 9)


def build(M, era, rng):
    for S in STANDS.values(): g.bank(M, S, era, rng)
    g.apron(M); M.layer = 'bowl.strip'; M.quad((-73, .012, -49), (-73, .012, 42), (-46, .012, 42), (-46, .012, -49), 'wall', CINDER, UP, v=(.1, .9))
    skepasti(M, rng); west_roof(M); track(M); fences(M); g.masts(M); g.dugouts(M); town(M)
    for w in ('family', 'ultras'): g.own_end(M, w, era, rng)
    for sg in (-1, 1): [M.quad((-73, 0, sg * 31.6), (-101, 0, sg * 33), (-101, 13.4, sg * 33), (-73, 3.4, sg * 31.6), 'wall', CONC, (0, 0, f)) for f in (-1, 1)]
