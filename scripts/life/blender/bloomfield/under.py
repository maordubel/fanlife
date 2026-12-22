"""LIFE · old Bloomfield, what stands under and behind the terraces: massive board-marked piers whose foot stands out on the
pavement and whose shaft leans back in toward the pitch, square to the rake above, turning through a rounded haunch into a
cantilever that carries the rim; beams between them; a wall with wide metal doors in heavy concrete frames; tubular rails;
the paving. The rebuilt ground's slim upright columns are never here (docs/rules/life-bloomfield-before-the-rebuild.md).
Pier spacing (6.6 to 7.0 m) is measured on the photograph from the east; the profile follows the owner's street pictures."""
import math
import numpy as np
import bowl
from bowl import v3, norm, K, CON, OLD, PALE, RED, STEEL, SLATE, WHITE, rim_y, PLAN
U = PLAN['under']; TH = .55; SL = K['riser'] / K['depth']
GREY = (.172, .174, .175); PIER = (.60, .545, .455); SHADE = (.40, .365, .31)
soffit = lambda d: K['y'] - TH + d * SL
wall_d = lambda D: max(3.6, D - U['wall'])


def stations(l):
    n = round(l.L / U['every']); s0 = l.near(68, U['every'] / 2); return [(s0 + l.L * i / n) % l.L for i in range(n)]


def pier(M, l, s, tint, far=False):
    x, z, nx, nz, D, F = l.at(s); o, u = v3((nx, 0, nz)), v3((-nz, 0, nx)); base = v3((x, 0, z)); h = U['thick'] / 2; dw = wall_d(D); foot = D - U['foot']; lean = U['lean']; tip = D + .18
    p = lambda d, y, e: base + o * d + u * h * e + v3((0, y, 0)); col = tint(PIER, .10); c2 = tuple(k * .9 for k in col)
    top = lambda d: soffit(d) - .80; wf, wt = U['wide']                                                 # the shaft's width at the foot, at the head
    H = (K['y'] - TH - .80 + SL * foot) / (1 + SL * lean)                                               # where its middle meets the beam's underside
    mid = lambda y: foot - lean * y; wide = lambda y: (wf + (wt - wf) * min(1, y / H)) / 2; dout, din = mid(H) + wt / 2, mid(H) - wt / 2; r = max(.8, D - .75 - dout)
    def low(d):                                                                                          # the underside of the arm: a rounded haunch either side of the shaft
        if d > dout: t = min(1, (d - dout) / r); return soffit(d) - (.42 + 1.95 * (1 - math.sqrt(max(0, 1 - (1 - t) ** 2))))
        if d < din: t = min(1, (din - d) / 1.3); return soffit(d) - (.80 + .75 * (1 - math.sqrt(max(0, 1 - (1 - t) ** 2))))
        return soffit(d) - .80
    ds = [dw, (dw + din - 1.3) / 2, *(din - 1.3 * k for k in (1, .55, .25, .08, 0)), *(dout + r * k for k in (0, .05, .15, .32, .6, 1)), tip]; ds = sorted({round(max(dw, d), 3) for d in ds})
    for d0, d1 in zip(ds, ds[1:]):
        for e in (-1, 1): M.quad(p(d0, low(d0), e), p(d1, low(d1), e), p(d1, soffit(d1) + .1, e), p(d0, soffit(d0) + .1, e), 'wall', col, u * e, v=(0, .55), u0=d0)
        if not (d0 >= din - .01 and d1 <= dout + .01): M.quad(p(d0, low(d0), -1), p(d0, low(d0), 1), p(d1, low(d1), 1), p(d1, low(d1), -1), 'wall', c2, (0, -1, 0) if d1 <= din or d0 > dout + r * .5 else o - v3((0, .4, 0)), v=(.1, .5), u0=d0)
    M.quad(p(tip, low(tip), -1), p(tip, low(tip), 1), p(tip, soffit(tip) + .1, 1), p(tip, soffit(tip) + .1, -1), 'wall', col, o, v=(0, .3))
    yt_o, yt_i = min(H + .5, low(dout) + .02), low(din) + .02; pay = U['painted']; ys = [0, pay, (pay + H) / 2, None]
    for y0, y1 in zip(ys, ys[1:]):
        g = tint(GREY, .1) if y0 == 0 else col; a = lambda y, s_: mid(y) + s_ * wide(y); yo, yi = (y1, y1) if y1 else (low(dout), low(din)); oo, ii = (a(y1, 1), a(y1, -1)) if y1 else (dout, din)
        for e in (-1, 1): M.quad(p(a(y0, -1), y0, e), p(ii, yi, e), p(oo, yo, e), p(a(y0, 1), y0, e), 'wall', g, u * e, v=(.02, .98), u0=(s * 3 + y0) % 8)                 # the boards run up the shaft
        M.quad(p(a(y0, 1), y0, -1), p(oo, yo, -1), p(oo, yo, 1), p(a(y0, 1), y0, 1), 'wall', g, o, u0=(s * 5 + y0) % 8, v=(.25, .75)); M.quad(p(a(y0, -1), y0, -1), p(ii, yi, -1), p(ii, yi, 1), p(a(y0, -1), y0, 1), 'wall', tuple(k * .9 for k in g), -o, u0=(s * 2 + y0) % 8, v=(.2, .7))
    return base, o, u, D, mid, wide


def decal(M, c, r, up, w, h, cell, f, col=(1, 1, 1)):
    x, y, a, b = cell; q = [c - r * w / 2 - up * h / 2, c + r * w / 2 - up * h / 2, c + r * w / 2 + up * h / 2, c - r * w / 2 + up * h / 2]; M.quad(*q, 'cut', col, f, uv=[(x, y), (x + a, y), (x + a, y + b), (x, y + b)])


DEC = {'poster': [(.5 + i * .125, .75, .125, .25) for i in range(4)], 'wall': (.5, .25, .25, .5), '7': (.75, .5, .125, .25), '5': (.875, .5, .125, .25), 'plate': (.75, .375, .25, .125), 'emblem': (.75, .25, .125, .125)}


def rail(M, a, b, tint, mesh=False):
    """one barrier of tube, a to b on the ground: two hoops, a foot rail, uprights"""
    a, b = v3(a), v3(b); y = lambda k: v3((0, k, 0)); d = norm(b - a); n = max(3, round(np.linalg.norm(b - a) / .22)); W = (.92, .92, .92)
    for p, q in ((a + y(1.1), b + y(1.1)), (a + y(.2), b + y(.2)), (a, a + y(1.1)), (b, b + y(1.1))): M.bar(p, q, .055, W)
    for i in range(1, n): p = a + (b - a) * i / n; M.bar(p + y(.2), p + y(1.1), .024, W)
    s = v3((-d[2], 0, d[0]))
    for p in (a, b): M.bar(p - s * .22 + y(.02), p + s * .22 + y(.02), .05, W)


def door(M, c, r, o, w, h, tint, sign=None, open_=False):
    """a doorway in the wall: heavy jambs and lintel, wide metal leaves, the worn plate over it, a caged lamp"""
    up = v3((0, 1, 0)); keep = M.layer; pr = .32; j = .42
    for e in (-1, 1): M.box(c + r * e * (w / 2 + j / 2) + up * (h / 2) + o * pr / 2, (j / 2, h / 2, pr / 2), (r, up, o), 'wall', tint(CON), skip=(3, 5))
    M.box(c + up * (h + .27) + o * (pr / 2 + .04), (w / 2 + j + .14, .27, pr / 2 + .04), (r, up, o), 'wall', tint(CON), skip=(5,))
    if not open_:
        M.layer = keep.rsplit('.', 1)[0] + '.doors'; n = 4 if w > 3 else 2; lw = w / n
        for i in range(n):
            q = c + r * (-w / 2 + lw * (i + .5)) + o * .07; g = .97 - .1 * (i % 2)
            for y0, y1 in ((.05, h * .5 - .02), (h * .5 + .02, h - .03)): M.quad(q - r * (lw / 2 - .025) + up * y0, q + r * (lw / 2 - .025) + up * y0, q + r * (lw / 2 - .025) + up * y1, q - r * (lw / 2 - .025) + up * y1, 'panel', (g, g, g), o, v=(.1, .9), u0=i * .7)
            M.bar(q - r * (lw / 2 - .03) + up * .05 + o * .02, q - r * (lw / 2 - .03) + up * (h - .03) + o * .02, .05, (.8, .8, .8), 'paint')
        M.layer = keep; M.quad(c - r * w / 2 + o * .03, c + r * w / 2 + o * .03, c + r * w / 2 + up * h + o * .03, c - r * w / 2 + up * h + o * .03, 'paint', (.03, .03, .032), o)
    else: M.quad(c - r * w / 2 + o * .03, c + r * w / 2 + o * .03, c + r * w / 2 + up * h + o * .03, c - r * w / 2 + up * h + o * .03, 'paint', (.012, .012, .014), o)
    t = c + up * (h + 1.12) + o * .1
    if sign: M.box(t, (1.75, .36, .05), (r, up, o), 'panel', (.72, .70, .64), skip=(5,)); decal(M, t - r * 1.38 * (-1 if np.dot(np.cross(r, up), o) < 0 else 1) + o * .062, r if np.dot(np.cross(r, up), o) > 0 else -r, up, .66, .66, DEC[sign], o)
    else: M.box(t, (1.5, .3, .05), (r, up, o), 'panel', (.42, .40, .36), skip=(5,))


def build(M, G, tint, zone=None, rng=np.random.default_rng(77), pave=True, skip=lambda x, z: False, gates=True):
    l = G.l; P = l.pt; st = sorted(stations(l)); up = v3((0, 1, 0)); zone = zone or (lambda s: 'under')
    want = {k: v3((*v,)) for k, v in U['gates'].items()}
    for i, s in enumerate(st):
        s1 = st[(i + 1) % len(st)] + (l.L if i == len(st) - 1 else 0); z = zone(s); M.layer = f'{z}.con'; base, o, u, D, mid, wide = pier(M, l, s, tint)
        for e in (-1, 1):                                                                              # stickers and torn posters at eye height, on some
            if rng.random() < .55: k = DEC['poster'][rng.integers(0, 4)]; y = 1.7 + rng.random() * .7; r = o * -e; r = r - up * U['lean'] * (np.dot(r, o)); M.layer = f'{z}.cut'; decal(M, base + o * (mid(y) + (rng.random() - .5) * .3) + u * e * (U['thick'] / 2 + .012) + up * y, norm(-o * e), norm(up - o * U['lean']), .46, .64, k, u * e, (.9, .88, .84)); M.layer = f'{z}.con'
        # the bay from this pier to the next: the slab's underside, the beams along it, the wall
        D0, D1 = l.at(s)[4], l.at(s1)[4]; w0, w1 = wall_d(D0), wall_d(D1); n = 2; sm = [s + (s1 - s) * k / n for k in range(n + 1)]; Ds = [l.at(x)[4] for x in sm]; W = [wall_d(d) for d in Ds]; L = (s1 - s) / n
        for k in range(n):
            a, b, da, db, wa, wb = sm[k], sm[k + 1], Ds[k], Ds[k + 1], W[k], W[k + 1]; on = -v3((l.at(a)[2], 0, l.at(a)[3]))
            q = [P(a, wa - .1, soffit(wa)), P(b, wb - .1, soffit(wb)), P(b, db + .3, soffit(db)), P(a, da + .3, soffit(da))]; m0, m1 = (q[0] + q[3]) / 2, (q[1] + q[2]) / 2; M.quad(q[0], q[1], m1, m0, 'soffit', SHADE, (0, -1, 0), u=L, u0=k * 3); M.quad(m0, m1, q[2], q[3], 'soffit', SHADE, (0, -1, 0), u=L, u0=k * 3 + 1)
            m = max(2, round((min(Ds) - max(W)) / 1.35))
            for j in range(m):
                f = (j + .6) / m; d0, d1 = wa + (da - wa) * f, wb + (db - wb) * f; e = .15; h = .46; A = lambda x, d, y: P(x, d, soffit(d) - y)
                M.quad(A(a, d0 - e, h), A(b, d1 - e, h), A(b, d1 - e, 0), A(a, d0 - e, 0), 'wall', SHADE, on, v=(0, .3), u=L); M.quad(A(a, d0 + e, h), A(b, d1 + e, h), A(b, d1 + e, 0), A(a, d0 + e, 0), 'wall', tint(PIER, .1), -on, v=(0, .3), u=L); M.quad(A(a, d0 - e, h), A(b, d1 - e, h), A(b, d1 + e, h), A(a, d0 + e, h), 'wall', SHADE, (0, -1, 0), v=(.2, .4), u=L)
            for y0, y1, c, v in ((0, 2.35, tuple(k_ * 1.25 for k_ in GREY), (0, 1)), (2.35, None, OLD, (.2, 1))): ya, yb = (y1, y1) if y1 else (soffit(wa), soffit(wb)); M.quad(P(a, wa, y0), P(b, wb, y0), P(b, wb, yb), P(a, wa, ya), 'wall', c, -on, u=L, u0=(k * 3.4 + i) % 8, v=v)
        c = P((s + s1) / 2, wall_d(l.at((s + s1) / 2)[4]), 0); x, zz, nx, nz, D, F = l.at((s + s1) / 2); o = v3((nx, 0, nz)); r = v3((-nz, 0, nx)); g = next((k for k, v in want.items() if np.hypot(c[0] - v[0], c[2] - v[1]) < U['every'] * .55), None) if gates else None
        M.box(P(s, w0 + .16, soffit(w0) / 2), (.16, soffit(w0) / 2, .55), (v3((l.at(s)[2], 0, l.at(s)[3])), up, v3((-l.at(s)[3], 0, l.at(s)[2]))), 'wall', tint(OLD), skip=(1, 2, 3))
        if rng.random() < .6: q = v3((l.at(s)[2], 0, l.at(s)[3])); M.layer = f'{z}.cut'; decal(M, P(s, w0 + .335, 1.65), norm(np.cross(up, q)), up, 1.0, 1.95, DEC['wall'], q, (.85, .82, .78)); M.layer = f'{z}.con'
        if not skip(c[0], c[2]) and (g or i % 4 != 3): door(M, c, r, o, 3.6 if g or i % 2 else 3.0, 2.95, tint, g)
        # the queue: rails out from the wall to the piers, a line of them along the pavement
        M.layer = f'{z}.rails'; w = wall_d(D); near = min((np.hypot(c[0] - v[0], c[2] - v[1]) for v in want.values()), default=99)
        if near < 34 and not skip(c[0], c[2]):
            for t in ((-2.1, 2.1) if g else (-2.2, 0, 2.2)):
                for d in (w + .7, w + 3.0): 
                    if d + 2.1 < D + .2: rail(M, c + o * (d - w) + r * t, c + o * (d - w + 2.1) + r * t, tint)
        if near < 60 and not g: rail(M, c + o * (D - w - .5) - r * 1.15, c + o * (D - w - .5) + r * 1.15, tint)
        if near < 60: q = P(s, l.at(s)[4] + .1, 0); nr = v3((-l.at(s)[3], 0, l.at(s)[2])); rail(M, q - nr * 1.1, q + nr * 1.1, tint)
        if pave:
            M.layer = f'{z}.pave'
            for k in range(n):
                a, b = sm[k], sm[k + 1]; e0, e1 = W[k] - .1, W[k + 1] - .1; f0, f1 = Ds[k] + U['walk'], Ds[k + 1] + U['walk']; m = 8
                for j in range(m): A = lambda s_, e, f, t: P(s_, e + (f - e) * t, .02); M.quad(A(a, e0, f0, j / m), A(b, e1, f1, j / m), A(b, e1, f1, (j + 1) / m), A(a, e0, f0, (j + 1) / m), 'step', tint((.86, .79, .68), .07), up, u=L, u0=j * .9)
                M.quad(P(a, f0, .02), P(b, f1, .02), P(b, f1 + .3, .02), P(a, f0 + .3, .02), 'paint', (.62, .58, .52), up); M.quad(P(a, f0 + .3, -.14), P(b, f1 + .3, -.14), P(b, f1 + .3, .02), P(a, f0 + .3, .02), 'paint', (.5, .47, .42), v3((l.at(a)[2], 0, l.at(a)[3])))


def house(M, G, tint):
    """the low plastered service house at the bend, half under the rim"""
    l = G.l; s = l.near(*U['house']); x, z, nx, nz, D, F = l.at(s); o, u, up = v3((nx, 0, nz)), v3((-nz, 0, nx)), v3((0, 1, 0)); M.layer = 'house.con'; c = l.pt(s, D + 1.1, 0); PL = (.66, .57, .44); w, d, h = 2.6, 2.6, 4.7
    M.box(c + up * h / 2, (w, h / 2, d), (u, up, o), 'wall', PL, skip=(2, 3)); M.box(c + up * (h + .1), (w + .55, .1, d + .55), (u, up, o), 'wall', tint(CON)); M.box(c + up * (h + .75), (w - .1, .55, d - .1), (u, up, o), 'wall', tint(OLD))
    for f, r, hh, ww in ((o, u, 2.7, 1.3), (u, o, 2.5, 1.0), (-u, o, 2.5, 1.0)):
        q = c + f * ((d if f is o else w) + .02); M.quad(q - r * ww, q + r * ww, q + r * ww + up * hh, q - r * ww + up * hh, 'roof', (.33, .35, .36), f, v=(.1, .9)); M.box(q + up * 3.55 + r * .6, (.42, .22, .03), (r, up, f), 'paint', (.05, .055, .06), skip=(5,))
