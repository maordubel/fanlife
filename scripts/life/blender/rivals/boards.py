"""LIFE_GROUND=<goumas|karaiskakis|oaka> python3 boards.py: lib/life/hood/<ground>/boards.json, the places that carried advertising
there and what of ours hangs on each. Goumas: the panels of the Skepasti's parapet and the boards at the grass. Karaiskakis:
the boards at the grass, the second row on the wall before the seats, the two screens."""
import json, os, pathlib, sys
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / 'leoforos')]
import numpy as np
import ground as g
from boards_kit import NEW, OLD, facing
P = g.PLAN


def side(ads, x, z, y, h, w, ref, k0=0):
    """boards round the grass, all four sides, read from it"""
    out = []; k = k0
    for a, b in (((-x, z), (x, z)), ((x, z), (x, -z)), ((x, -z), (-x, -z)), ((-x, -z), (-x, z))):
        a, b = np.array(a, float), np.array(b, float); n = round(np.linalg.norm(b - a) / w)
        for i in range(n): p, q = a + (b - a) * (i + .02) / n, a + (b - a) * (i + .98) / n; out.append(facing(p, q, y, y + h, (0, 0), ads[k % len(ads)], 'bowl', ref)); k += 5
    return out


def goumas(era):
    ads = NEW if era == 'seats' else OLD; out = side(ads, 58.5, 39.0, .1, 1.0, 5.9, 'night picture')
    return out + [facing((-81.76, -33 + 66 * i / 18 + .3), (-81.76, -33 + 66 * (i + 1) / 18 - .3), 7.9, 9.3, (0, 0), ads[(i * 3 + 1) % len(ads)], 'deck', 'picture of 1989') for i in range(18)]


def karaiskakis(era):
    out = side(NEW, 58.6, 38.6, .08, .95, 5.9, 'match pictures')
    for i, (sid, S) in enumerate(g.STANDS.items()):
        n = max(1, round(S.width(0, S.k) / 6))
        for j in range(n):
            a, b = (S.k * (j + e) / n for e in (.02, .98)); z = g.zone_of(S, (a + b) / 2); d = -.6; f, h = S.pt(a, d, 0)[[0, 2]], S.pt(b, d, 0)[[0, 2]]
            if sid in ('sw', 'se', 'ne', 'nw') and np.linalg.norm(f - h) < 2: continue
            out.append(facing(f, h, .12, .9, (0, 0), NEW[(i * 4 + j * 3 + 2) % len(NEW)], z, 'match pictures'))
    for i in range(8): e = -23.3 + i * 5.825; out += [facing((-63.1, e + .1), (-63.1, e + 5.7), .12, .9, (0, 0), NEW[(i * 5 + 3) % len(NEW)], 'own-ultras', 'moved with his rows'), facing((e + .1, 43.6), (e + 5.7, 43.6), .12, .9, (0, 0), NEW[(i * 5 + 1) % len(NEW)], 'own-family', 'moved with his rows')]
    for (sx, sz), ad in (((-1, -1), 'roof-fan'), ((1, 1), 'roof-manager')):
        c = np.array((sx * 58, 19.6, sz * 38.)); o = g.norm(np.array((-sx, -.16, -sz), float)); u = g.norm(np.cross(g.UP, o)); v = np.cross(o, u); c = c + o * .33; q = [c - u * 4.4 - v * 2.5, c + u * 4.4 - v * 2.5, c + u * 4.4 + v * 2.5, c - u * 4.4 + v * 2.5]; out.append({'ad': ad, 'p': [[round(float(e), 3) for e in p] for p in q], 'zone': 'screens', 'ref': 'match pictures'})
    return out


def oaka(era):
    """between the grass and the track, where they stood on match days, and the two screens in the open corners"""
    out = side(NEW if era == 'seats' else OLD, 56.6, 37.4, .08, 1.0, 5.9, 'where they stand on match days')
    for (sx, sz), ad in (((-1, 1), 'roof-fan'), ((1, -1), 'roof-manager')):
        s = .5 ** .5; c = np.array((sx * (42 + 84 * s), 17.4, sz * 84 * s)); o = g.norm(np.array((-sx, -.1, -sz), float)); u = g.norm(np.cross(g.UP, o)); v = np.cross(o, u); c = c + o * .53; q = [c - u * 8.2 - v * 4.1, c + u * 8.2 - v * 4.1, c + u * 8.2 + v * 4.1, c - u * 8.2 + v * 4.1]
        out.append({'ad': ad, 'p': [[round(float(k), 3) for k in p] for p in q], 'zone': 'screens', 'ref': 'the open corners'})
    return out


if __name__ == '__main__':
    out = {e: globals()[g.GROUND](e) for e in (('seats', 'terrace') if g.GROUND != 'karaiskakis' else ('seats',))}
    (g.ROOT / f'lib/life/hood/{g.GROUND}/boards.json').write_text(f'{{\n "note": "written by scripts/life/blender/rivals/boards.py; corners in real metres (x along the pitch, y up, z across): bottom left, bottom right, top right, top left as read from the grass",\n' + ',\n'.join(f' "{k}": [\n  ' + ',\n  '.join(json.dumps(b) for b in v) + '\n ]' for k, v in out.items()) + '\n}\n'); print(g.GROUND, {k: len(v) for k, v in out.items()})
