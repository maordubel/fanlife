"""LIFE · Karaiskakis of 2004, what stands there besides the bowl: the white ribbed skin all round, the ring truss with its lamps,
the fourteen red trusses over it, the red wall behind the last row, the boxes in the west, the glass at the grass."""
import math
import numpy as np
import ground as g
from ground import DARK, PALE, PLAN, STANDS, STEEL, UP, WHITE, norm, v3
RED, SKIN, IRON = (.72, .045, .05), (.93, .93, .91), (.30, .31, .33); O = PLAN['ring']; RF = PLAN['roof']


def seven(S, t, r, k):
    """the black 7 in the red seats behind Gate 7's goal"""
    if S.id != 'west' or not 6 <= r < 38: return k
    z = S.pt(t, 0, 0)[2]; u = -z; v = (r - 6) / 32; return 'K' if (v > .82 and abs(u) < 9.5) or (v <= .82 and abs(u - (-3.5 + v * 12.5)) < 2.1) else k      # read from the grass


g.SEATING = seven


def ring(d, step):
    """points round the ground `d` metres out from the first row, with the way out: every bay of about `step` metres at the roof's middle"""
    X, Z, R = O['x'] - O['r'], O['z'] - O['r'], O['r']; out = []
    def line(a, b, n, o): out.extend((v3((a[0] + (b[0] - a[0]) * i / n, 0, a[1] + (b[1] - a[1]) * i / n)) + v3(o) * d, v3(o)) for i in range(n))
    def arc(cx, cz, a0, n):
        for i in range(n): a = math.radians(a0 + 90 * i / n); o = v3((math.cos(a), 0, math.sin(a))); out.append((v3((cx, 0, cz)) + o * (R + d), o))
    nl, nw, nc = round(2 * X / step), round(2 * Z / step), round((R + 20) * math.pi / 2 / step)
    line((X, Z + R), (-X, Z + R), nl, (0, 0, 1)); arc(-X, Z, 90, nc); line((-X - R, Z), (-X - R, -Z), nw, (-1, 0, 0)); arc(-X, -Z, 180, nc); line((-X, -Z - R), (X, -Z - R), nl, (0, 0, -1)); arc(X, -Z, 270, nc); line((X + R, -Z), (X + R, Z), nw, (1, 0, 0)); arc(X, Z, 0, nc)
    return out


def roof(M):
    (di, yi), (do, yo) = RF['tip'], RF['back']; ds = [di + (do - di) * k / 4 for k in range(5)]; ys = [yi + (yo - yi) * k / 4 for k in range(5)]; R = [ring(d, RF['bays']) for d in ds]; n = len(R[0]); seg = 4; H = 1.25; M.layer = 'roof.con'
    for i in range(n):                                                                               # a vault of white cloth a bay, pulled over a hoop every eight metres
        j = (i + 1) % n
        for k in range(4):
            for s in range(seg):
                a, b = s / seg, (s + 1) / seg; ha, hb = H * math.sin(math.pi * a), H * math.sin(math.pi * b); p = lambda q, u, h: R[q][i][0] * (1 - u) + R[q][j][0] * u + UP * (ys[q] + h); lat = norm(R[k][j][0] - R[k][i][0]); na, nb = (norm(UP - lat * math.cos(math.pi * u) * .5) for u in (a, b)); c = tuple(v * (.95 + .05 * (k % 2)) for v in SKIN)
                q = [p(k, a, ha), p(k, b, hb), p(k + 1, b, hb), p(k + 1, a, ha)]; M.quad(*q, 'paint', c, UP, nor=(na, nb, nb, na)); M.quad(*[v - UP * .32 for v in q], 'paint', tuple(v * .80 for v in c), -UP, nor=(na, nb, nb, na))        # the day comes through the cloth, so its underside is lit from above
    M.layer = 'roof.steel'
    for i in range(n):                                                                               # the rafters between the vaults, dark from below; the twin columns behind the last row
        a, b = R[0][i][0] + UP * (yi - .35), R[4][i][0] + UP * (yo - .35); M.bar(a, b, .34, IRON, 'paint', .7); c = R[4][i][0]; M.bar(c + UP * 15, c + UP * (yo - .4), .37, (.80, .80, .79), 'paint')
        j = (i + 1) % n; p, q = R[4][i][0] - R[4][i][1] * 1.2, R[4][j][0] - R[4][j][1] * 1.2; o = -R[4][i][1]; M.layer = 'roof.con'; M.quad(p + UP * 17.6, q + UP * 17.6, q + UP * 21.0, p + UP * 21.0, 'paint', (.50, .035, .045), o); M.layer = 'roof.steel'
    T = ring(di + .6, 3.9); m = len(T)                                                               # the ring that carries the lamps: a truss of three tubes, its apex up
    for i in range(m):
        (a, o), (b, w) = T[i], T[(i + 1) % m]; up, lo = UP * (yi - .15), UP * (yi - 2.15); A = [a + up, a + lo - o * 1.05, a + lo + o * 1.05]; B = [b + up, b + lo - w * 1.05, b + lo + w * 1.05]; [M.bar(x, y, .2, (.62, .63, .64)) for x, y in zip(A, B)]; h = [(x + y) / 2 for x, y in zip(A, B)]
        M.bar(A[1], h[0], .11, (.62, .63, .64)); M.bar(h[0], B[1], .11, (.62, .63, .64)); M.bar(A[2], h[0], .11, (.62, .63, .64)); M.bar(h[0], B[2], .11, (.62, .63, .64)); M.bar(A[1], A[2], .1, (.62, .63, .64))
        if i % 2 == 0:
            for e in (.25, .5, .75):
                M.layer = 'roof.lamps'; c = a + (b - a) * e + lo - o * 1.3 - UP * .1; d = norm(-o - UP * .75); u = norm(b - a); vv = np.cross(u, d); M.box(c, (.34, .3, .1), (u, vv, d), 'lamp', WHITE, skip=(5,)); M.layer = 'roof.steel'; M.box(c - d * .2, (.36, .32, .12), (u, vv, d), 'steel', IRON, skip=(4,))
    trusses(M, yi)


def trusses(M, yi):
    """fourteen: three on each long side, two at each end, one in every corner; a mast at the back, an arm to the ring, tied down behind"""
    X, Z, R = O['x'], O['z'], O['r']; c = R * (1 - math.sqrt(.5)); s = math.sqrt(.5); at = [((x, 0, sz * Z), (0, 0, sz)) for sz in (-1, 1) for x in (-38, 0, 38)] + [((sx * X, 0, z), (sx, 0, 0)) for sx in (-1, 1) for z in (-17, 17)] + [((sx * (X - c), 0, sz * (Z - c)), (sx * s, 0, sz * s)) for sx in (-1, 1) for sz in (-1, 1)]
    M.layer = 'trusses.steel'; deep, rear = RF['truss']['deep'], RF['truss']['rear']
    for p, o in at:
        p, o = v3(p), v3(o); u = v3((-o[2], 0, o[0])); q = lambda d, y, w=0: p + o * d + UP * y + u * w; tip, apex, back = (1.6, yi + .4), (34.0, yi + deep + .6), (rear, 24.6)
        for w in (-1.5, 1.5):
            g.tube(M, q(*tip, w * .25), q(*apex, w * .5), .3, RED, 8); g.tube(M, q(*tip, w * .25), q(33.6, 26.4, w), .3, RED, 8); g.tube(M, q(*apex, w * .5), q(33.6, 25.8, w), .3, RED, 8); g.tube(M, q(*apex, w * .5), q(*back, w), .28, RED, 8); g.tube(M, q(33.6, 25.8, w), q(*back, w), .24, RED, 6); g.tube(M, q(*back, w), q(rear - 1.2, 0, w), .28, RED, 6)
            for k in range(1, 6): t = k / 6; a = lambda e, t: q(tip[0] + (e[0] - tip[0]) * t, tip[1] + (e[1] - tip[1]) * t, w * (.25 + .5 * t)); lo = (33.6, 26.4); M.bar(a(apex, t), a(lo, t), .15, RED); M.bar(a(apex, t), a(lo, min(1, t + 1 / 6)), .14, RED)
        for t in (.3, .6, .95): M.bar(q(tip[0] + (apex[0] - tip[0]) * t, tip[1] + (apex[1] - tip[1]) * t, -.8 * t - .3), q(tip[0] + (apex[0] - tip[0]) * t, tip[1] + (apex[1] - tip[1]) * t, .8 * t + .3), .15, RED)


def boxes(M):
    """three floors of boxes along the west, glass behind a white lip"""
    b = PLAN['boxes']; z = O['z'] + b['d'] + .6; M.layer = 'south.con'; x0, x1, n = -48, 48, 16
    for y in b['floors']:
        M.quad((x0, y - .5, z - 1.7), (x1, y - .5, z - 1.7), (x1, y + .9, z - 1.7), (x0, y + .9, z - 1.7), 'paint', WHITE, (0, 0, -1)); M.quad((x0, y, z - 1.7), (x1, y, z - 1.7), (x1, y, z), (x0, y, z), 'paint', PALE, UP); M.quad((x0, y - .5, z - 1.7), (x1, y - .5, z - 1.7), (x1, y - .5, z), (x0, y - .5, z), 'paint', tuple(v * .7 for v in PALE), -UP)
        for i in range(n): a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; M.quad((a, y, z), (c, y, z), (c, y + 3.1, z), (a, y + 3.1, z), 'paint', (.10, .13, .15), (0, 0, -1)); M.bar((a, y, z - .06), (a, y + 3.1, z - .06), .14, WHITE)
    M.quad((x0, 23.0, z), (x1, 23.0, z), (x1, 24.4, z), (x0, 24.4, z), 'paint', (.50, .035, .045), (0, 0, -1))


def edge(M):
    """glass on posts in front of the first row, the net behind both goals, two screens hung in the corners"""
    for sid, S in STANDS.items():
        p = [S.pt(t, -.55, 0) for t in np.linspace(0, S.k, max(2, round(S.width(0, S.k) / 3.2)))]
        for a, b in zip(p, p[1:]):
            z = g.zone_of(S, S.k / 2 if abs(((a + b) / 2)[2 if sid in ('west', 'east') else 0]) < 23.4 and sid in ('west', 'south', 'east') else 0); M.layer = f'{z}.fence'; M.bar(a, a + UP * 2.2, .07, STEEL); M.bar(a + UP * 2.2, b + UP * 2.2, .05, STEEL); M.quad(a, b, b + UP * .95, a + UP * .95, 'wall', PALE, (-v3((a[0], 0, a[2]))))
    for sx in (-1, 1): g.net(M, [[sx * 60.6, -26], [sx * 60.6, 26]], 2.3, 9.5, lambda p: 'bowl')
    for sx, sz in ((-1, -1), (1, 1)):
        c = v3((sx * 58, 19.6, sz * 38)); o = norm(v3((-sx, -.16, -sz))); u = norm(np.cross(UP, o)); vv = np.cross(o, u); M.layer = 'screens.con'; M.box(c, (4.6, 2.75, .3), (u, vv, o), 'paint', DARK); M.layer = 'screens.steel'; [M.bar(c + vv * 2.7 + u * e, c + UP * 4.6 + u * e, .1, IRON) for e in (-3, 3)]


def build(M, era, rng):
    M.lift = .4
    for S in STANDS.values(): g.bank(M, S, era, rng)
    g.apron(M); roof(M); boxes(M); edge(M); g.dugouts(M)
    for w in ('family', 'ultras'): g.own_end(M, w, era, rng)
    x = PLAN['own']['ultras']['at'][0] + 18.5; M.layer = 'own-ultras.fence'
    for a in np.linspace(-23.3, 23.3, 15): M.bar((x, 0, a), (x, 2.2, a), .07, STEEL)
    M.bar((x, 2.2, -23.3), (x, 2.2, 23.3), .05, STEEL); z = PLAN['own']['family']['at'][1] - 18.5; M.layer = 'own-family.fence'
    for a in np.linspace(-23.3, 23.3, 15): M.bar((a, 0, z), (a, 2.2, z), .07, STEEL)
    M.bar((-23.3, 2.2, z), (23.3, 2.2, z), .05, STEEL)
