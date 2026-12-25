"""LIFE · Leoforos: what stands over its rims. The blocks are the mapped footprints (town.json, OpenStreetMap, ODbL) turned to
the pitch; their floors are a guess where the map has none (Athens's own five to seven), only what clears the rim is made and
only the faces that look at the ground. The court (Areios Pagos) and the police headquarters on the avenue, the Athens Tower
of 1971, Hymettus in the east and Lycabettus in the south-west are set by their bearing in the owner's pictures."""
import json, math
import numpy as np
from ground import HERE, UP, norm, v3
WALLS = ((.80, .78, .73), (.74, .71, .65), (.83, .80, .76), (.70, .68, .64), (.80, .72, .62), (.76, .75, .74)); GLASS = (.13, .16, .19); AWN = ((.10, .33, .22), (.16, .30, .46), (.52, .33, .20), (.60, .57, .50))


def block(M, p, h, rng, base=7.5, floor=3.05, wall=None, awn=True):
    c = np.mean(p, axis=0); wall = wall or WALLS[int(rng.random() * len(WALLS))]; n = max(1, int(h / floor)); k0 = max(0, int(base / floor)); d = math.hypot(*c); far = d > 190
    haze = lambda col: tuple(np.array(col) * (1 - (q := min(.45, max(0, (d - 130) / 700)))) + np.array((.62, .68, .74)) * q)
    M.quad(*[(q[0], h, q[1]) for q in (p if len(p) == 4 else [(min(x[0] for x in p), min(x[1] for x in p)), (max(x[0] for x in p), min(x[1] for x in p)), (max(x[0] for x in p), max(x[1] for x in p)), (min(x[0] for x in p), max(x[1] for x in p))])], 'paint', haze(tuple(v * .8 for v in wall)), UP) if len(p) == 4 else None
    for a, b in zip(p, p[1:] + p[:1]):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); m = (a + b) / 2; o = np.array([(b - a)[1], -(b - a)[0]]) / max(L, 1e-6); o = o if o @ (m - c) > 0 else -o
        if L < 3 or o @ (-m) / max(1, np.linalg.norm(m)) < .12: continue
        A, B = v3((a[0], 0, a[1])), v3((b[0], 0, b[1])); face = v3((o[0], 0, o[1])); q = lambda s, t, y0, y1, off, col, band='paint': M.quad(A + (B - A) * s + face * off + UP * y0, A + (B - A) * t + face * off + UP * y0, A + (B - A) * t + face * off + UP * y1, A + (B - A) * s + face * off + UP * y1, band, haze(col), face)
        q(0, 1, k0 * floor, h + .9, 0, wall, 'wall')
        for k in range(k0, n):                                                                       # a floor: a dark band of doors under the balcony's pale lip, an awning here and there
            y = k * floor; q(.05, .95, y + .95, y + 2.45, .04, GLASS)
            if not far:
                q(.04, .96, y + 2.62, y + 3.55, .9, tuple(min(1, v * 1.08) for v in wall))
                if awn and rng.random() < .55: s = .06 + rng.random() * .5; q(s, s + .22 + rng.random() * .2, y + 1.75, y + 2.6, .85, AWN[int(rng.random() * 4)])
    if not far and h > 14:                                                                           # the tank and the stair's head on the roof
        M.box((c[0], h + 1.4, c[1]), (2.2, 1.4, 1.8), ((1, 0, 0), UP, (0, 0, 1)), 'paint', haze(tuple(v * .9 for v in wall)))
        if rng.random() < .6: M.bar((c[0] + 3, h, c[1]), (c[0] + 3, h + 4.2, c[1]), .07, (.3, .3, .31)); M.bar((c[0] + 2.2, h + 3.9, c[1]), (c[0] + 3.8, h + 3.9, c[1]), .05, (.3, .3, .31))


def ridge(M, eye, R, yaws, heights, low, high, seed):
    """a mountain as a sheet of facets: its foot in haze, its folds shaded"""
    rng = np.random.default_rng(seed); n = 48; ys = np.interp(np.linspace(0, 1, n + 1), np.linspace(0, 1, len(heights)), heights); a = np.linspace(*yaws, n + 1); pt = lambda i, k: v3((eye[0] + math.sin(a[i]) * (R - 60 * k), 2 + ys[i] * k * (1 + .03 * math.sin(i * 1.7)), eye[1] - math.cos(a[i]) * (R - 60 * k)))
    sh = [.86 + .28 * rng.random() for _ in range(n + 1)]; ks = (0, .34, .68, 1); col = lambda i, k: tuple(np.clip((np.array(low) * (1 - k) + np.array(high) * k) * (sh[i] if 0 < k < 1 else 1), 0, 1))
    for i in range(n):
        for k0, k1 in zip(ks, ks[1:]): M.quad(pt(i, k0), pt(i + 1, k0), pt(i + 1, k1), pt(i, k1), 'paint', (col(i, k0), col(i + 1, k0), col(i + 1, k1), col(i, k1)), -pt(i, 0) + v3((eye[0], 0, eye[1])))


def town(M):
    M.layer = 'far.steel'; rng = np.random.default_rng(1908)
    for b in json.loads((HERE / 'town.json').read_text()):
        p = b['p']; c = np.mean(p, axis=0); d = math.hypot(*c)
        if b.get('id') == 'court': block(M, p[:4], 21, rng, wall=(.84, .83, .80), awn=False, floor=5.2); continue
        if b.get('id') == 'police': continue
        area = .5 * abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p))))
        if area < 60 or d > 330 or len(p) > 10: continue
        h = b['n'] * 3.05 + .6 if 'n' in b else (3.05 * (3 if -140 < c[1] < -88 and abs(c[0]) < 60 or c[1] < -190 and abs(c[0]) < 40 else 5 + int(rng.random() * 3)) + .6 if d > 96 else 10); block(M, p, h + (5 if c[0] < -96 else 0), rng)   # the streets climb to the west
    block(M, [(150, -96), (182, -96), (182, -128), (150, -128)], 40, rng, wall=(.60, .60, .60), awn=False, floor=3.4)
    block(M, [(326, -68), (352, -68), (352, -42), (326, -42)], 70, rng, wall=(.42, .36, .33), awn=False, floor=3.3)
    ridge(M, (0, 0), 470, (.62, 2.75), (10, 22, 32, 40, 47, 52, 50, 46, 42, 36, 30, 22, 12), (.60, .66, .72), (.33, .40, .47), 3)
    ridge(M, (0, 0), 330, (3.72, 4.62), (8, 26, 46, 62, 58, 44, 24, 8), (.40, .46, .42), (.17, .24, .19), 5)
