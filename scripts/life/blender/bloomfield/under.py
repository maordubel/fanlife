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
GREY = (.205, .206, .205); PIER = (.66, .575, .455); SHADE = (.52, .475, .405)
soffit = lambda d: K['y'] - TH + d * SL
wall_d = lambda D: max(3.6, D - U['wall'])


def face(y):
    """how far out from the rim's line a pier's street face stands at a height"""
    return -U['foot'] - U['lean'] * y + (U['wide'][0] + (U['wide'][1] - U['wide'][0]) * min(1, y / 7)) / 2


def stations(l):
    n = round(l.L / U['every']); s0 = l.near(68, U['every'] / 2); return [(s0 + l.L * i / n) % l.L for i in range(n)]


def pier(M, l, s, tint, far=False):
    x, z, nx, nz, D, F = l.at(s); o, u = v3((nx, 0, nz)), v3((-nz, 0, nx)); up = v3((0, 1, 0)); base = v3((x, 0, z)); h = U['thick'] / 2; dw = wall_d(D); foot = D - U['foot']; lean = U['lean']; tip = D + .18; B = .055
    p = lambda d, y, e: base + o * d + u * h * e + up * y; col = tint(PIER, .08); c2 = tuple(k * .92 for k in col)
    wf, wt = U['wide']; H = (K['y'] - TH - .80 + SL * foot) / (1 + SL * lean)                              # the shaft's width at foot and head; where its middle meets the arm
    mid = lambda y: foot - lean * y; wide = lambda y: (wf + (wt - wf) * min(1, y / H)) / 2; dout, din = mid(H) + wt / 2, mid(H) - wt / 2; r, r1 = max(.8, D - .75 - dout), 1.5
    def low(d, side):                                                                                    # the arm's underside: a rounded haunch either side of the shaft
        if side > 0: t = min(1, max(0, d - dout) / r); return soffit(d) - (.40 + 1.75 * (1 - math.sqrt(max(0, 1 - (1 - t) ** 2))))
        t = min(1, max(0, din - d) / r1); return soffit(d) - (.72 + .95 * (1 - math.sqrt(max(0, 1 - (1 - t) ** 2))))
    ks = [1 - math.cos(q * math.pi / 2 / 9) for q in range(10)]
    for side, ds in ((1, [dout + r * k for k in ks] + [tip]), (-1, [din - r1 * k for k in ks] + ([dw] if din - r1 > dw + .05 else []))):
        ds = [min(tip, max(dw, d)) for d in ds]; g = lambda d: norm(o * ((low(d + .02, side) - low(d - .02, side)) / .04) - up) if (dout + .03 < d < tip if side > 0 else d < din - .03) else o * side * .97 - up * .25
        for d0, d1 in zip(ds, ds[1:]):
            if abs(d1 - d0) < 1e-4: continue
            y0, y1 = low(d0, side), low(d1, side); n0, n1 = g(d0), g(d1)
            for e in (-1, 1): M.quad(p(d0, y0, e) + n0 * -B, p(d1, y1, e) + n1 * -B, p(d1, soffit(d1) + .1, e), p(d0, soffit(d0) + .1, e), 'wall', col, u * e, v=(.45, 1), u0=(d0 + s) % 8); k = u * e * B; M.quad(p(d0, y0, e) - k, p(d1, y1, e) - k, p(d1, y1, e) - n1 * B, p(d0, y0, e) - n0 * B, 'paint', col, u * e + n0, nor=[norm(u * e + n0), norm(u * e + n1), norm(u * e + n1), norm(u * e + n0)])
            k = u * B; M.quad(p(d0, y0, -1) + k, p(d0, y0, 1) - k, p(d1, y1, 1) - k, p(d1, y1, -1) + k, 'wall', c2, n0 + n1, v=(.2, .75), u0=d0 % 8, nor=[n0, n0, n1, n1])
    for e in (-1, 1): M.quad(p(din, low(din, -1), e), p(dout, low(dout, 1), e), p(dout, soffit(dout) + .1, e), p(din, soffit(din) + .1, e), 'wall', col, u * e, v=(.35, 1), u0=(din + s) % 8)
    M.quad(p(tip, low(tip, 1), -1), p(tip, low(tip, 1), 1), p(tip, soffit(tip) + .1, 1), p(tip, soffit(tip) + .1, -1), 'wall', col, o, v=(.5, .8))
    yo, yi = low(dout, 1), low(din, -1); ys = [0, U['painted'], None]; turn = (s * 3.7) % .5                                                    # the shaft: its picture runs up it, foot to arm
    for y0, y1 in zip(ys, ys[1:]):
        a = lambda y, s_: mid(y) + s_ * wide(y); po, pi = (a(y1, 1), a(y1, -1)) if y1 else (dout, din); to, ti = (y1, y1) if y1 else (yo, yi); q0o, q0i = a(y0, 1), a(y0, -1); f = 1 / math.cos(math.atan(lean))
        def face(A0, A1, B1, B0, n, v, cc):                                                              # A up one edge, B up the other; u is the height of each corner
            uv = []; fo, hh = bowl.BAND['pier']
            for q_, vv in ((A0, v[0]), (A1, v[0]), (B1, v[1]), (B0, v[1])): uv.append(((q_[1] * 7.8 / max(yo, 6.6) if q_[1] > 2.46 else q_[1] + .02) / bowl.TS, (fo + .012 + (hh - .024) * vv) / bowl.TT))
            M.quad(A0, A1, B1, B0, 'pier', cc, n, uv=uv)
        for e in (-1, 1): k = o * B; face(p(q0i, y0, e) + k, p(pi, ti, e) + k, p(po, to, e) - k, p(q0o, y0, e) - k, u * e, (0, .9) if e > 0 else (1, .1), col)
        for sd, q0, q1, t in ((1, q0o, po, to), (-1, q0i, pi, ti)):
            k, m = u * B, o * sd * B; face(p(q0, y0, -1) + k, p(q1, t, -1) + k, p(q1, t, 1) - k, p(q0, y0, 1) - k, o * sd, (turn, turn + .42), col if sd > 0 else c2)
            for e in (-1, 1): face(p(q0, y0, e) - u * e * B, p(q1, t, e) - u * e * B, p(q1, t, e) - m, p(q0, y0, e) - m, u * e + o * sd, (.02, .07), col)
    return base, o, u, D, mid, wide


def decal(M, c, r, up, w, h, cell, f, col=(1, 1, 1)):
    x, y, a, b = cell; q = [c - r * w / 2 - up * h / 2, c + r * w / 2 - up * h / 2, c + r * w / 2 + up * h / 2, c - r * w / 2 + up * h / 2]; M.quad(*q, 'cut', col, f, uv=[(x, y), (x + a, y), (x + a, y + b), (x, y + b)])


DEC = {'wall': [(.5, .5, .25, .5), (.75, .5, .25, .5)], '7': (.5, .25, .125, .25), '5': (.625, .25, .125, .25), 'manhole': (.75, .25, .25, .25), 'gate': (.375, .5, .125, .25), **{n: (i % 4 * .125, .75 - i // 4 * .25, .125, .25) for i, n in enumerate(('1', '2', '4', '8', '10', '11', '13'))}, 'sticker': [(.5 + i * .125, 0, .125, .1875) for i in range(4)]}


def rail(M, a, b, tint):
    """one barrier's place, from a to b on the ground; the thing itself is one model, drawn many times (rail_model)"""
    M.rails.append((v3(a), v3(b)))


def rail_model(M, kind='red', lite=False, at=(v3((-1.1, 0, 0)), v3((1.1, 0, 0)))):
    """a queue barrier, 2.2 m, near-white (the year paints it). 'red': a hoop of tube with upright bars and flat feet (the
    street pictures). 'white': heavier pipe, two cross pipes and square wire on it, bolted plates, the paint chipped to rust (gate 7's)"""
    a, b = at; d = norm(b - a); up = v3((0, 1, 0)); L = np.linalg.norm(b - a); W = (.92, .92, .92); R = .12; sd = 5 if lite else 7; n = 9 if lite else 13; pt = lambda x, y: a + d * x + up * y; arc = (0, .5, 1) if lite else (0, .25, .5, .75, 1); side = np.cross(d, up); q0 = math.pi / 2
    hoop = [pt(0, .02)] + [pt(R - R * math.cos(t * q0), 1.1 - R + R * math.sin(t * q0)) for t in arc] + [pt(L - R + R * math.sin(t * q0), 1.1 - R + R * math.cos(t * q0)) for t in arc] + [pt(L, .02)]
    def tube(ps, r, k, u0=0.):
        rings = []; run = [u0]
        for i, q in enumerate(ps):
            t = norm(ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]); m = norm(np.cross(t, side)); w = [side * math.cos(2 * math.pi * j / k) + m * math.sin(2 * math.pi * j / k) for j in range(k)]; rings.append([(q + e * r, e) for e in w]); run.append(run[-1] + (np.linalg.norm(ps[i + 1] - q) if i + 1 < len(ps) else 0))
        for i, (A, B) in enumerate(zip(rings, rings[1:])):
            fo, hh = bowl.BAND['chip']; ua, ub = run[i] / bowl.TS, run[i + 1] / bowl.TS
            for j in range(k): g = (j + 1) % k; va, vb = ((fo + .008 + (hh - .016) * x / k) / bowl.TT for x in (j, j + 1)); M.quad(A[j][0], A[g][0], B[g][0], B[j][0], 'chip', W, A[j][1] + A[g][1], nor=[A[j][1], A[g][1], B[g][1], B[j][1]], uv=[(ua, va), (ua, vb), (ub, vb), (ub, va)])
    if kind == 'red':
        tube(hoop, .022, sd); tube([pt(0, .2), pt(L, .2)], .017, sd, 2)
        for i in range(1, n): x = L * i / n; tube([pt(x, .2), pt(x, 1.09)], .009, 3 if lite else 4, i * .37)
        for x in (.0, L): M.box(pt(x, .012), (.03, .012, .27), (d, up, side), 'chip', W, skip=(3,))
    else:
        tube(hoop, .031, sd)
        for i, y in enumerate((.42, .78)): tube([pt(.02, y), pt(L - .02, y)], .023, sd, 1 + i * 2)
        for i in range(1, 15 if not lite else 8): x = L * i / (15 if not lite else 8); tube([pt(x, .1), pt(x, 1.07)], .0042, 3, i * .4)
        for i in range(5 if not lite else 3): y = .1 + i * (.17 if not lite else .3); tube([pt(.03, y), pt(L - .03, y)], .0042, 3, i)
        for x in (.0, L): M.box(pt(x, .008), (.075, .008, .075), (d, up, side), 'chip', W, skip=(3,))


def door(M, c, r, o, w, h, tint, sign=None, open_=False):
    """a doorway in the wall: heavy jambs and lintel, wide metal leaves, the worn plate over it, a caged lamp"""
    up = v3((0, 1, 0)); keep = M.layer; pr = .32; j = .42
    for e in (-1, 1): M.box(c + r * e * (w / 2 + j / 2) + up * (h / 2) + o * pr / 2, (j / 2, h / 2, pr / 2), (r, up, o), 'wall', tint(CON), skip=(3, 5))
    M.box(c + up * (h + .27) + o * (pr / 2 + .04), (w / 2 + j + .14, .27, pr / 2 + .04), (r, up, o), 'wall', tint(CON), skip=(5,))
    if not open_:
        M.layer = keep.rsplit('.', 1)[0] + '.doors'; n = 4 if w > 3 else 2; lw = w / n
        for i in range(n):
            q = c + r * (-w / 2 + lw * (i + .5)) + o * .07; g = .97 - .1 * (i % 2)
            A0, B0 = q - r * (lw / 2 - .012), q + r * (lw / 2 - .012); fo, hh = bowl.BAND['door']; u_ = ((i + int(c[0])) % 2) * 4 / bowl.TS; uv = [((u_ + yy / bowl.TS), (fo + .012 + (hh - .024) * vv) / bowl.TT) for yy, vv in ((.02, 0), (2.93, 0), (2.93, 1), (.02, 1))]
            M.quad(A0 + up * .04, A0 + up * (h - .03), B0 + up * (h - .03), B0 + up * .04, 'door', (g, g, g), o, uv=uv)
        # each leaf is sheet iron in an angle frame: stiles, three rails, a brace across the lower panel, strap hinges, a kick plate
        for i in range(n):
            q = c + r * (-w / 2 + lw * (i + .5)) + o * .10; hw = lw / 2 - .014; e = 1 if i % 2 else -1; FR = (.74, .74, .74)
            for x in (-hw + .03, hw - .03): M.box(q + r * x + up * (h / 2), (.03, h / 2 - .05, .03), (r, up, o), 'paint', FR, skip=(5,))
            for y in (.10, 1.30, h - .10): M.box(q + up * y, (hw - .06, .03, .024), (r, up, o), 'paint', FR, skip=(5,))
            d_ = r * e * (hw * 2 - .16) + up * 1.10; L_ = np.linalg.norm(d_); d_ = d_ / L_; M.box(q + up * .70 - o * .004, (L_ / 2, .022, .018), (d_, norm(np.cross(o, d_)), o), 'paint', FR, skip=(5,))
            M.box(q + up * .21 - o * .012, (hw - .07, .08, .010), (r, up, o), 'steel', (.24, .23, .22), skip=(5,))
            for y in (.42, h - .42): M.box(q + r * e * -(hw - .20) + up * y + o * .034, (.19, .024, .008), (r, up, o), 'steel', (.10, .10, .11), skip=(5,))
        if n == 4:                                                                                        # the small door cut in the second leaf, for the man with the keys
            q = c + r * (-w / 2 + lw * 2.5) + o * .085
            for x in (-.33, .33): M.box(q + r * x + up * 1.0, (.012, .92, .012), (r, up, o), 'steel', (.10, .09, .09), skip=(5,))
            M.box(q + up * 1.93, (.34, .012, .012), (r, up, o), 'steel', (.10, .09, .09), skip=(5,))
        M.layer = keep; M.box(c + r * .10 + up * 1.12 + o * .10, (.028, .12, .02), (r, up, o), 'steel', (.06, .06, .065), skip=(5,)); M.box(c + r * .16 + up * 1.15 + o * .135, (.085, .013, .013), (r, up, o), 'steel', (.06, .06, .065)); M.quad(c - r * w / 2 + o * .03, c + r * w / 2 + o * .03, c + r * w / 2 + up * h + o * .03, c - r * w / 2 + up * h + o * .03, 'paint', (.03, .03, .032), o)
    else: M.quad(c - r * w / 2 + o * .03, c + r * w / 2 + o * .03, c + r * w / 2 + up * h + o * .03, c - r * w / 2 + up * h + o * .03, 'paint', (.012, .012, .014), o)
    t = c + up * (h + 1.12) + o * .1
    if sign:
        side = -1 if np.dot(np.cross(r, up), o) < 0 else 1; M.box(t, (1.75, .36, .05), (r, up, o), 'panel', (.72, .70, .64), skip=(5,))
        decal(M, t - r * 1.38 * side + o * .062, r * side, up, .66, .66, DEC[sign], o); decal(M, t - r * .36 * side + o * .062, r * side, up, 1.24, .62, DEC['gate'], o)
    else: M.box(t - up * .30 + o * .02, (.30, .07, .09), (r, up, o), 'panel', (.86, .84, .78), skip=(5,)); M.box(t - up * .21 + o * .02, (.33, .025, .11), (r, up, o), 'steel', (.10, .10, .11), skip=(5,))   # a door with no known number carries no plate: a bulkhead lamp


def build(M, G, tint, zone=None, rng=np.random.default_rng(77), pave=True, skip=lambda x, z: False, gates=True):
    l = G.l; P = l.pt; st = sorted(stations(l)); up = v3((0, 1, 0)); zone = zone or (lambda s: 'under')
    want = {k: v3((*v,)) for k, v in U['gates'].items()}; signs = {k: min(range(len(st)), key=lambda j: np.hypot(*(P((st[j] + (st[j + 1] if j + 1 < len(st) else st[0] + l.L)) / 2, 0, 0)[[0, 2]] - np.array(v)))) for k, v in U.get('signs', {}).items()} if gates else {}   # the other gates: a plate and a clear way, each on the bay nearest its place
    for i, s in enumerate(st):
        s1 = st[(i + 1) % len(st)] + (l.L if i == len(st) - 1 else 0); z = zone(s); M.layer = f'{z}.con'; base, o, u, D, mid, wide = pier(M, l, s, tint)
        near = min((np.hypot(base[0] + o[0] * D - v[0], base[2] + o[2] * D - v[1]) for v in want.values()), default=99)
        if near < 26:                                                                                  # stickers at eye height on the piers about the two gates (gate 7's picture)
            lean = norm(up - o * U['lean']); M.layer = f'{z}.cut'
            for e in (-1, 1):
                for k in range(rng.integers(1, 4)):
                    y = 1.45 + .62 * k + rng.random() * .2; r = o * -e; r = norm(r - lean * np.dot(r, lean)); decal(M, base + o * (mid(y) + rng.uniform(-.22, .22)) + up * y + u * e * (U['thick'] / 2 + .006), r, lean, .34, .5, DEC['sticker'][rng.integers(0, 4)], u * e)
            M.layer = f'{z}.con'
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
        q = v3((l.at(s)[2], 0, l.at(s)[3])); M.layer = f'{z}.cut'; decal(M, P(s, w0 + .335, 1.62), norm(np.cross(up, q)), up, 1.08, 2.5, DEC['wall'][i % 2], q, (.85, .82, .78)); M.layer = f'{z}.con'
        g = g or next((k for k, j in signs.items() if j == i), None)
        if not skip(c[0], c[2]) and (g or i % 9 != 5): door(M, c, r, o, 3.7, 2.95, tint, g)                         # a door in nearly every bay
        # the queue: rails out from the wall to the piers, a line of them along the pavement
        w = wall_d(D); near = min((np.hypot(c[0] - v[0], c[2] - v[1]) for v in want.values()), default=99); D_ = l.at(s)[4]; nr = v3((-l.at(s)[3], 0, l.at(s)[2])); clear = lambda q: not any(np.hypot(q[0] - v[0], q[2] - v[1]) < 2.6 + 9 * (k_ == 'x') for k_, v in want.items())
        for d in (D + .35, D - 2.15, D - 4.3):                                                         # three lines of them along the pavement, the way in at each numbered gate left open
            for t in (-1.13, 1.13):
                q = P(s + (s1 - s) * (.5 + t / (s1 - s)), min(D_, D) - D + d, 0)
                if d - w > .9 and not g: rail(M, q - r * 1.1, q + r * 1.1, tint)
            q = P(s, D_ - D + d + (0 if d > D - 2 else .4), 0)
            if d - w > .9 and d > D - 2: rail(M, q - nr * 1.1, q + nr * 1.1, tint)
        if near < 24 and not skip(c[0], c[2]):                                                          # the pens in front of the doors
            for t in ((-2.3, 2.3) if g else (0,)):
                if w + 3 < D + .2: rail(M, c + o * .8 + r * t, c + o * 3.0 + r * t, tint)
        if pave:
            M.layer = f'{z}.pave'
            for k in range(n):
                a, b = sm[k], sm[k + 1]; e0, e1 = W[k] - .1, W[k + 1] - .1; f0, f1 = Ds[k] + U['walk'], Ds[k + 1] + U['walk']; m = max(4, round((f0 - e0) / 1.34))
                for j in range(m): A = lambda s_, e, f, t: P(s_, e + (f - e) * t, .02); M.quad(A(a, e0, f0, j / m), A(b, e1, f1, j / m), A(b, e1, f1, (j + 1) / m), A(a, e0, f0, (j + 1) / m), 'pave', tint((.92, .87, .79), .06), up, u=L, u0=(j * 1.9 + i * 3.4 * n + k * 3.4) % 8)
                M.quad(P(a, f0, .02), P(b, f1, .02), P(b, f1 + .3, .02), P(a, f0 + .3, .02), 'paint', (.62, .58, .52), up); M.quad(P(a, f0 + .3, -.14), P(b, f1 + .3, -.14), P(b, f1 + .3, .02), P(a, f0 + .3, .02), 'paint', (.5, .47, .42), v3((l.at(a)[2], 0, l.at(a)[3])))


def manholes(M, G, every=5):
    l = G.l
    for i, s in enumerate(sorted(stations(l))):
        if i % every == 2: D = l.at(s)[4]; q = l.pt(s + 2.0, D + U['walk'] * .55, .034); decal(M, q, v3((1, 0, 0)), v3((0, 0, -1)), .72, .72, DEC['manhole'], v3((0, 1, 0)), (.8, .78, .74))


def house(M, G, tint):
    """the low plastered service house at the bend, half under the rim"""
    M.layer = 'house.cut'; manholes(M, G); l = G.l; s = l.near(*U['house']); x, z, nx, nz, D, F = l.at(s); o, u, up = v3((nx, 0, nz)), v3((-nz, 0, nx)), v3((0, 1, 0)); M.layer = 'house.con'; c = l.pt(s, D + 1.1, 0); PL = (.66, .57, .44); w, d, h = 2.6, 2.6, 4.7
    M.box(c + up * h / 2, (w, h / 2, d), (u, up, o), 'wall', PL, skip=(2, 3)); M.box(c + up * (h + .1), (w + .55, .1, d + .55), (u, up, o), 'wall', tint(CON)); M.box(c + up * (h + .75), (w - .1, .55, d - .1), (u, up, o), 'wall', tint(OLD))
    for f, r, hh, ww in ((o, u, 2.7, 1.3), (u, o, 2.5, 1.0), (-u, o, 2.5, 1.0)):
        q = c + f * ((d if f is o else w) + .02); M.quad(q - r * ww, q + r * ww, q + r * ww + up * hh, q - r * ww + up * hh, 'roof', (.33, .35, .36), f, v=(.1, .9)); M.box(q + up * 3.55 + r * .6, (.42, .22, .03), (r, up, f), 'paint', (.05, .055, .06), skip=(5,))
