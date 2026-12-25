"""LIFE · Leoforos's advertising boards, for the game (the poster) and Blender (its back): python3 boards.py ->
lib/life/hood/leoforos/boards.json. A board hangs where the aerial still and the eye-level pictures show one: the green ribbon
round both curves' rims, the low boards at the grass, the screen, the long cloth over the avenue. What is on them is ours."""
import json, math
import numpy as np
import ground as g
P = g.PLAN
from boards_kit import NEW, OLD, facing


def along(S, t0, t1, w, d, y, h, ads, ref, k0=0, skip=lambda z: False):
    """boards of `w` metres one after another on a stand, `d` metres back from the first row"""
    ts = np.linspace(t0, t1, 1200); pts = np.array([S.pt(t, d(t), 0)[[0, 2]] for t in ts]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; n = max(1, int(round(s[-1] / w))); out = []
    for i in range(n):
        a, b = (s[-1] * (i + e) / n for e in (.045, .955)); f = lambda x: (np.interp(x, s, pts[:, 0]), np.interp(x, s, pts[:, 1])); z = g.zone_of(S, float(np.interp((a + b) / 2, s, ts)))
        if not skip(z): out.append(facing(f(a), f(b), y, y + h, (0, 0), ads[(k0 + i * 5) % len(ads)], z, ref))
    return out


def boards(era):
    ads = NEW if era == 'seats' else OLD; S = g.STANDS; out = []; sfx = '' if era == 'seats' else '-old'
    for i, k in enumerate(('west', 'sw', 'se', 'east', 'ne')):                                       # the ribbon on the rims
        s = S[k]; top = s.y(s.rows(s.k / 2) - 1) + g.PARA + .05; out += along(s, .05, s.k - .05, 6.3, lambda t: s.rim(t)[0] - .02, top, 1.3, ads, 'aerial', i * 3)
    for i, k in enumerate(('south', 'north')): s = S[k]; out += along(s, .06, s.k - .06, 5.8, lambda t: -.5, .1, 1.0, ads, 'aerial', 2 + i * 4, lambda z: False)
    f = g.path(P['fence']['west'], 5.9)
    for i, (a, b) in enumerate(zip(f, f[1:])): u = (b - a) * .03; z = 'west' if abs((a + b)[2] / 2) < P['own']['half'] and a[0] < 0 else 'bowl'; o = np.array([.12, 0, 0]); out.append(facing((a + u + o)[[0, 2]], (b - u + o)[[0, 2]], .12, 1.12, (0, 0), ads[(i * 3 + 1) % len(ads)], z, 'eye level'))
    e = S['east']; out += along(e, .1, e.k - .1, 5.9, lambda t: -.22, .15, 1.0, ads, 'eye level', 6)
    # his own ends: the foot of his rows, and the rim over his head
    o, A = g.OWN, P['own']['ultras']['at']; x = A[0] + o['rows'] + .62
    for i in range(8): z = -23.4 + i * 5.85; out.append(facing((x, z + .1), (x, z + 5.75), .12, 1.12, (0, 0), ads[(i * 5 + 3) % len(ads)], 'own-ultras', 'moved with his rows'))
    w = S['west']; top = w.y(w.rows(5) - 1) + g.PARA + .05; x = A[0] - o['walk'] - 9 * .8 + .03
    for i in range(9): z = -28.4 + i * 6.31; out.append(facing((x, z + .1), (x, z + 6.2), top, top + 1.3, (0, 0), ads[(i * 3 + 2) % len(ads)], 'own-ultras', 'aerial'))
    z = P['own']['family']['at'][1] - o['rows'] - .12
    for i in range(8): x = -23.4 + i * 5.85; out.append(facing((x + .1, z), (x + 5.75, z), .1, 1.1, (0, 0), ads[(i * 5 + 1) % len(ads)], 'own-family', 'moved with his rows'))
    if era == 'seats': s = P['scoreboard']; X = s['x'] - .02; out += [facing((X, s['z0'] + .3), (X, s['z1'] - .3), s['y0'] + .35, s['y1'] - .35, (0, 0), 'roof-fan', 'board', 'aerial')]
    return out


if __name__ == '__main__':
    out = {'seats': boards('seats'), 'terrace': boards('terrace')}
    f = g.ROOT / 'lib/life/hood/leoforos/boards.json'; f.write_text('{\n "note": "written by scripts/life/blender/leoforos/boards.py; corners in real metres (x along the pitch, y up, z across): bottom left, bottom right, top right, top left as read from the grass",\n' + ',\n'.join(f' "{k}": [\n  ' + ',\n  '.join(json.dumps(b) for b in v) + '\n ]' for k, v in out.items()) + '\n}\n'); print({k: len(v) for k, v in out.items()})
