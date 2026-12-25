"""LIFE · Leoforos from the street: outside(). The curves lean out over the pavement on raking ribs and pale piers with a green
foot, a pale band and a green rail along their rims (the aerial still); under them the club's green steel and the concrete
wall. On the avenue the long cloth hangs between the round pylons under the roof (Gate 3's picture, 2008). Fourteen gates
stand in the order of the ground's own plan; the sixth is the one he walks in by, so it stands on his way (district door) and is wider. The game's signs hang on `shell.json`, which this writes too."""
import json, math
import numpy as np
import ground as g
from ground import CON, OLD, PALE, WHITE, DARK, GREEN, DEEP, POST, STEEL, UP, norm, tube, v3
FOOT = [[-46, -52.4], [50, -52.4], [64, -48.6], [70.5, -43], [74.8, -32.4], [76.6, -27.6], [78.9, -14.6], [79.6, -8], [79.8, 1], [79.4, 11.6], [78.2, 21.4], [76.4, 29.6], [73, 38], [68.4, 45.4], [60, 50.6], [47, 52.6], [-47, 52.6], [-64, 51], [-71, 47], [-76.6, 41],
        [-80.6, 34], [-82.8, 26.6], [-84.2, 19.6], [-85, 12], [-85.2, 4], [-85.2, -5], [-85.2, -15], [-84.6, -23.6], [-82.8, -31.6], [-80, -39.2], [-74, -47.4], [-66, -52], [-58, -52.4]]
BEIGE, PAINTED = (.74, .69, .60), (.30, .55, .38); SEATC = {'G': (.05, .33, .165), 'L': (.27, .60, .18), 'M': (.44, .74, .38), 'W': (.86, .86, .85), 'K': (.10, .11, .12)}


def foot_at(p):
    """the nearest place on the foot, its way out, and metres along the whole"""
    p = np.array(p, float); best = None; s = 0.0
    for a, b in zip(FOOT, FOOT[1:] + FOOT[:1]):
        a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); t = min(1, max(0, (p - a) @ d / L ** 2)); q = a + d * t; e = np.linalg.norm(p - q)
        if best is None or e < best[0]: best = (e, q, np.array([d[1], -d[0]]) / L, s + t * L, d / L)
        s += L
    return best


def under(q):
    """how high the stand's own underside comes down over a place on the foot"""
    best = (1e9, 6.0)
    for S in g.STANDS.values():
        for t in np.linspace(0, S.k, 24):
            d, y = S.rim(t); p = S.pt(t, d, 0)[[0, 2]]; e = math.dist(p, q)
            if e < best[0]: best = (e, max(4.2, y - 1.15 - .62 * e))
    return best[1]


def gates(): return {int(k): foot_at(v[:2]) for k, v in g.PLAN['gates'].items() if k != 'note'}


def outside():
    M = g.Mesh(); rng = np.random.default_rng(1908); G = gates(); W3 = lambda q, y: v3((q[0], y, q[1])); per = sum(math.dist(a, b) for a, b in zip(FOOT, FOOT[1:] + FOOT[:1]))
    # what stands over the foot: rib, soffit, band, rail, deck
    for S in g.STANDS.values():
        if S.id.startswith('own'): continue
        curve = S.id not in ('south', 'north'); n = max(2, int(round(S.width(0, S.k) * 1.25 / 3.4))); ts = np.linspace(0, S.k, n + 1)
        def rim(t):
            d, y = S.rim(t); p = S.pt(t, d, 0); return (v3((p[0], 0, -54.7)) if S.id == 'north' else p), y      # the avenue's rim is drawn back behind its cloth
        for i, (a, b) in enumerate(zip(ts, ts[1:])):
            (p, y), (q, z) = rim(a), rim(b); y = z = min(y, z); f, h = foot_at(p[[0, 2]])[1], foot_at(q[[0, 2]])[1]; o = norm(np.cross(q - p, UP)); o = o if o @ p > 0 else -o; tone = .94 + .1 * rng.random()
            drop = .62 * (np.linalg.norm(p[[0, 2]] - f) + np.linalg.norm(q[[0, 2]] - h)) / 2; lo = max(4.2, y - 1.15 - drop)
            M.layer = 'shell.con'; M.quad(p + UP * (y - 1.15), q + UP * (z - 1.15), q + UP * (z + g.PARA), p + UP * (y + g.PARA), 'paint', tuple(c * tone for c in PALE), o)
            M.quad(p + UP * (y + g.PARA), q + UP * (z + g.PARA), q + UP * (z + g.PARA) - o * .3, p + UP * (y + g.PARA) - o * .3, 'paint', GREEN, UP); M.quad(p + UP * (y + g.PARA - .34) + o * .02, q + UP * (z + g.PARA - .34) + o * .02, q + UP * (z + g.PARA) + o * .02, p + UP * (y + g.PARA) + o * .02, 'paint', GREEN, o)
            M.quad(W3(f, lo), W3(h, lo), q + UP * (z - 1.15), p + UP * (y - 1.15), 'soffit', tuple(c * tone for c in PALE), o - UP)
            if curve:                                                                                # the raking rib under every third step of the rim, and its pier at the kerb
                r = p - o * .35 + UP * (y - 1.5); M.bar(W3(f, lo - .75) + o * .1, r, .42, CON, 'soffit', .8)
                if i % 2 == 0:
                    # (a pier never stands in a gate's mouth: it steps along the rim until the mouth is clear)
                    blocks = lambda c: any(math.dist((c[0], c[2]), v[1]) < 12 and abs((c[0] - v[1][0]) * v[4][0] + (c[2] - v[1][1]) * v[4][1]) < {6: 3.7, 13: 3.4, 14: 3.4}.get(k, 2.1) + .75 for k, v in G.items())
                    c = next((c for d in np.linspace(0, .06 * S.k, 40) for sg in (1, -1) for c in [rim(min(S.k, max(0, a + sg * d)))[0] - o * .75] if not blocks(c)), None)
                    if c is None: continue
                    M.bar(c, c + UP * (y - 1.6), .62, PALE, 'paint', .62); M.bar(c, c + UP * 1.25, .68, GREEN, 'paint', .68); M.bar(c + UP * (y - 3.6), W3(f, lo - 1.7), .3, CON, 'soffit', .4)
            fr, m_, D = S.at(a); fq = S.at(b)[0]; bl = lambda name: name[S.id][min(len(name[S.id]) - 1, int((a + b) / 2 / S.k * len(name[S.id])))]
            for la, col in (('terrace', CON), ('mix', SEATC[bl(g.MIX)]), ('late', SEATC[bl(g.LATE)])): M.layer = f'deck-{la}.con'; M.quad(W3(fr, S.y0), W3(fq, S.y0), q + UP * z, p + UP * y, 'step', tuple(c * tone for c in col), UP + v3((-p[0], 0, -p[2])) * .004)
    # the wall at the foot: concrete, the club's green to the hip, worn; sheet-steel panels between the gates
    M.layer = 'shell.con'; s = 0.0; free = []
    for a, b in zip(FOOT, FOOT[1:] + FOOT[:1]):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(1, int(round(L / 3.6))); o = v3(((b - a)[1] / L, 0, -(b - a)[0] / L)); north = a[1] < -50 and b[1] < -50 and L > 80
        for i in range(n):
            p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; m = s + L * (i + .5) / n; near = min((min(abs(m - v[3]), per - abs(m - v[3])), k) for k, v in G.items()); hp, hq = under(p) + .55, under(q) + .55; t = .93 + .12 * rng.random(); body = BEIGE if north else CON; A, B = W3(p, 0), W3(q, 0)
            M.quad(A + UP * 1.2, B + UP * 1.2, B + UP * hq, A + UP * hp, 'wall', tuple(min(1, c * t * 1.18) for c in body), o); M.quad(A + o * .02, B + o * .02, B + UP * 1.2 + o * .02, A + UP * 1.2 + o * .02, 'wall', tuple(c * t for c in PAINTED), o)
            if near[0] > 5.2 and rng.random() < .42:                                                 # a sheet-steel bay
                u = (B - A) / 3.6; x, y = A + u * .3 + o * .07, B - u * .3 + o * .07; M.quad(x + UP * .1, y + UP * .1, y + UP * 2.9, x + UP * 2.9, 'panel', tuple(c * t for c in DEEP), o); M.bar(x + UP * 2.95, y + UP * 2.95, .12, GREEN)
            elif near[0] > 5.2 and rng.random() < .4: c = (A + B) / 2 + UP * 3.0 + o * .02; u = norm(B - A); M.quad(c - u * .7 - UP * .35, c + u * .7 - UP * .35, c + u * .7 + UP * .35, c - u * .7 + UP * .35, 'paint', DARK, o)
            elif near[0] > 5.2: c = (A + B) / 2; free.append([round(float(c[0]), 2), round(float(c[2]), 2), round(float(o[0]), 4), round(float(o[2]), 4)])
        s += L
    out = {'foot': FOOT, 'gates': [], 'free': free}
    for k, (_, q, o2, _s, along) in sorted(G.items()):                                              # a gate: a green steel portal standing out of the wall, two sliding leaves, a lamp
        o, u = v3((o2[0], 0, o2[1])), v3((along[0], 0, along[1])); w, h = {6: (3.7, 3.75), 13: (3.4, 3.5), 14: (3.4, 3.5)}.get(k, (2.1, 3.0)); c = W3(q, 0) + o * .5; M.layer = 'shell.steel'
        for sg in (-1, 1): M.bar(c + u * sg * w, c + u * sg * w + UP * h, .24, GREEN, 'paint', .24); M.quad(c + u * sg * .02 - o * .1, c + u * sg * w - o * .1, c + u * sg * w + UP * h - o * .1, c + u * sg * .02 + UP * h - o * .1, 'panel', DEEP, o); M.quad(c + u * sg * w, c + u * sg * w - o * .5, c + u * sg * w + UP * h - o * .5, c + u * sg * w + UP * h, 'paint', GREEN, u * sg)
        M.bar(c - u * (w + .1) + UP * h, c + u * (w + .1) + UP * h, .3, GREEN, 'paint', .3); M.quad(c - u * w + UP * (h + .15), c + u * w + UP * (h + .15), c + u * w + UP * (h + .15) - o * .5, c - u * w + UP * (h + .15) - o * .5, 'paint', GREEN, UP); M.bar(c - u * w + UP * .1, c + u * w + UP * .1, .14, GREEN)
        M.layer = 'shell.lamps'; M.box(c + UP * (h + .42) + o * .1, (.22, .07, .12), (u, UP, o), 'lamp', WHITE); M.layer = 'shell.steel'
        for sg in (-1, 1):                                                                           # the short rails that make the queue
            if k in (2, 3, 4): x = c + u * sg * (w + 1.1); [M.bar(x + UP * y, x + UP * y + u * sg * 5.2, .05, (.10, .16, .42)) for y in (.55, 1.05)]; [M.bar(x + u * sg * j * 1.3, x + u * sg * j * 1.3 + UP * 1.05, .05, (.10, .16, .42)) for j in range(5)]
            else: x = c + u * sg * (w + .3); [M.bar(x + UP * y, x + UP * y + o * 2.4, .05, GREEN) for y in (.6, 1.1)]; M.bar(x + o * 2.4, x + o * 2.4 + UP * 1.1, .06, GREEN)
        out['gates'].append({'n': k, 'x': round(float(c[0]), 2), 'z': round(float(c[2]), 2), 'out': [round(float(o2[0]), 4), round(float(o2[1]), 4)], 'w': w, 'h': h})
    roofs(M, out); g.masts(M)
    (g.ROOT / 'lib/life/hood/leoforos/shell.json').write_text(json.dumps({'note': 'written by scripts/life/blender/leoforos/outside.py: the foot of the outer wall, the gates\' mouths (out = the way out of the ground), the bays of bare wall (x, z, and the way out) and the frames of the avenue\'s cloth, real metres in the ground\'s own frame (plan.json)', **out}, separators=(', ', ': ')) + '\n')
    return M


def roofs(M, out):
    """both long roofs as the street sees them: the vaults, the green edge truss, the pylons and their tubes; the cloth's frame"""
    out['cloth'] = []
    for side in ('south', 'north'):
        R = g.PLAN['roofs'][side]; x0, x1 = R['x']; (zi, yi), (zo, yo) = R['inner'], R['outer']; W = g.PLAN['roofs']['waves']; sg = 1 if zo > 0 else -1; seg = 4; M.layer = 'roof.con'; at = lambda u, v, up=0: v3((x0 + (x1 - x0) * u, yi + (yo - yi) * v + up, zi + (zo - zi) * v))
        for i in range(W):
            for k in range(seg):
                a, b = k / seg, (k + 1) / seg; ha, hb = .62 * math.sin(math.pi * a), .62 * math.sin(math.pi * b); ua, ub = (i + a) / W, (i + b) / W; na, nb = (norm(v3((-math.cos(math.pi * q) * .75, 1, 0))) for q in (a, b)); p = [at(ua, 0, ha), at(ub, 0, hb), at(ub, 1, hb), at(ua, 1, ha)]
                M.quad(*p, 'roof', g.SHEET, UP, nor=(na, nb, nb, na)); M.quad(*[q - UP * .06 for q in p], 'roof', tuple(c * .85 for c in g.SHEET), -UP, nor=(-na, -nb, -nb, -na))
        M.layer = 'roof.steel'
        for v in (1, .78, .55): M.bar(at(0, v, -.06), at(1, v, -.06), .13, POST); M.bar(at(0, v, -1.1), at(1, v, -1.1), .11, POST)
        for i in range(W + 1):
            u = i / W
            if i < W: M.bar(at(u, 1, -.06), at(u + .5 / W, 1, -1.1), .07, POST); M.bar(at(u + .5 / W, 1, -1.1), at(u + 1 / W, 1, -.06), .07, POST)
            if i % 2 == 0: M.bar(at(u, 1, -.06), at(u, .3, -.06), .1, POST); M.bar(at(u, 1, -.2), at(u, .78, -1.1), .06, POST); M.bar(at(u, .78, -1.1), at(u, .55, -.1), .06, POST)
        z = 53.2 if sg > 0 else -54.4; top, r = R['top'], R['r']; ps = R['pylons']
        for x in ps:
            tube(M, (x, 0, z), (x, top, z), r, GREEN, 14); M.quad((x - r, top, z - r), (x + r, top, z - r), (x + r, top, z + r), (x - r, top, z + r), 'paint', GREEN, UP)
            for s in (-1, 1): e = at(min(.99, max(.01, (x + s * 7.4 - x0) / (x1 - x0))), .34, .35); tube(M, (x, top - .7, z), e, .16, GREEN, 6); tube(M, (x, top - 2.0, z), at(min(.99, max(.01, (x + s * 3.6 - x0) / (x1 - x0))), .9, .1), .13, GREEN, 6)
            M.bar((x, top, z), (x, top + 3.4, z), .06, STEEL)
        if sg < 0:                                                                                  # the avenue's cloth: a frame between every two pylons
            for a, b in zip(ps, ps[1:]):
                p, q = a + r + .1, b - r - .1; M.quad((q, 3.3, z - .75), (p, 3.3, z - .75), (p, 7.7, z - .75), (q, 7.7, z - .75), 'paint', WHITE, (0, 0, -1)); M.quad((p, 3.3, z - .69), (q, 3.3, z - .69), (q, 7.7, z - .69), (p, 7.7, z - .69), 'paint', DARK, (0, 0, 1)); out['cloth'].append([round(p, 2), round(q, 2), round(z - .78, 2), 3.3, 7.7])
                for y in (3.24, 7.76): M.bar((p, y, z - .75), (q, y, z - .75), .12, POST)
                M.quad((q, 3.3, z - .73), (p, 3.3, z - .73), (p, 3.6, -52.4), (q, 3.6, -52.4), 'soffit', OLD, -UP)
