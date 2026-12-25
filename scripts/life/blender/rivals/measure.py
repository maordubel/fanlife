"""python3 measure.py: writes lib/life/hood/{goumas,karaiskakis}/plan.json, the measures the build and the game both read.
A ground's frame: metres, y up, x along the pitch with his own end (the ultras') at -x, z across with the family stand at +z.
Stand names are sides of that frame, never of the compass: `west` is always the end he stands in, `south` the family stand.
What is measured, sourced or a guess: docs/life/athens-rivals-reference.md."""
import json, math, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[4]
r2 = lambda ps: [[round(x, 2), round(z, 2)] for x, z in ps]
def line(a, b, n): return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
def arc(cx, cz, rx, rz, a0, a1, n): return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def stand(i, f, b, **k): return {'id': i, 'y0': 1.4, 'rs': .32, 'dp': .8, 'aisle': 0, 'voms': [], **k, 'f': r2(f), 'b': r2(b)}


def goumas():
    """Nea Filadelfeia as it stood from the Skepasti of 1979 to 2003: -x is the south end (Fokon street and the church), +z the
    east. Read off one night picture from the back of the north curve, its camera solved on the pitch's own lines"""
    S = [
        stand('west', line((-73, -31.5), (-73, 31.5), 9), line((-91.4, -33), (-91.4, 33), 9), rows=23, y0=1.6, rs=.27),
        stand('deck', line((-82, -33), (-82, 33), 9), line((-95.6, -33), (-95.6, 33), 9), rows=17, y0=8.9, rs=.33, base=7.35),
        stand('sw', arc(-34, 5, 37.2, 37, 146, 91, 5), arc(-34, 8, 57, 56, 143, 91, 5), rows=22, joined=True),
        stand('south', line((-34, 42), (32, 42), 6), line((-34, 63.6), (32, 63.6), 6), rows=26, joined=True),
        stand('east', arc(32, -3.5, 48, 45.5, 90, -90, 13), arc(32, -3.5, 78, 67.1, 90, -90, 13), rows=36, rs=.29, aisle=17, joined=True),
        stand('north', line((32, -49), (-34, -49), 6), line((32, -70.6), (-34, -70.6), 6), rows=26, joined=True),
        stand('nw', arc(-34, -9, 37.2, 40, -91, -146, 5), arc(-34, -13, 57, 57.6, -91, -143, 5), rows=22, joined=True),
    ]
    S[0]['voms'] = [[4, 5, 0, 9]]
    return {'note': 'LIFE, Nikos Goumas (Nea Filadelfeia), 1979 to 2003. Written by scripts/life/blender/rivals/measure.py; do not edit. x along the pitch with the Skepasti (the south end) at -x, z across with the east stand at +z.',
            'club': 'aek-athens', 'stands': S,
            'own': {'half': 23.35, 'y': 6.2, 'family': {'turn': 0, 'at': [0, 60.0], 'stand': 'south', 'back': 10.6}, 'ultras': {'turn': 90, 'at': [-91.0, 0], 'stand': 'west', 'upper': 0},
                    # where visitors stood is not known: the middle of the north curve is the game's choice
                    'visitors': {'turn': 270, 'at': [91.0, 0], 'stand': 'east'}},
            'masts': [[-79, -53.5], [-79, 49.5], [92, 56], [92, -62]], 'mast': {'top': 34.5, 'wide': 3.4, 'tall': 2.6},
            'roof': {'x': [-46, 33], 'z': [-46.5, -66], 'y': [14.6, 13.6], 'posts': [-40, -20, 0, 20], 'box': [-52, 44]},
            'fence': 2.9, 'railed': [], 'ways': [], 'dugouts': [[-22, -41.5], [20, -41.5]],
            'seats': {'mix': {'west': 'YYKYYYYKY', 'deck': 'PPPYKYPPP', 'sw': 'YYKYY', 'south': 'YKYYKY', 'east': 'YYKYYKYYKYYKY', 'north': 'KYKKYK', 'nw': 'YYKYY'}},
            'tint': {'Y': [.88, .62, .03], 'K': [.05, .05, .055], 'P': [.86, .80, .58]},
            'paint': {'GREEN': [.80, .57, .03], 'DEEP': [.62, .43, .02], 'POST': [.76, .53, .03], 'CON': [.60, .59, .565], 'OLD': [.51, .50, .475], 'PALE': [.66, .65, .62], 'strip': [.46, .24, .15]}}


def karaiskakis():
    """The ground of 2004: -x is the north end, Gate 7's, +z the west side with the boxes. Outline and grass from the map; the
    section from the engineers' own paper (Majowiecki and Zoulas, 2004 and 2005), about half a metre either way"""
    X, Z, R, D = 63.7, 44.2, 13.0, 33.6; cor = lambda sx, sz, a0, a1, d, n=4: arc(sx * (X - R), sz * (Z - R), R + d, R + d, a0, a1, n)
    lx, lz = X - R, Z - R; k = dict(joined=True, y0=1.5, rs=.31, rs2=.43, aisle=15, rows=41); long = [[i, i + 1, 17, 21] for i in range(8)]; end = [[i, i + 1, 17, 21] for i in range(5)]
    S = [
        stand('west', line((-X, -lz), (-X, lz), 5), line((-X - D, -lz), (-X - D, lz), 5), **k, voms=end),
        stand('sw', cor(-1, 1, 180, 90, 0), cor(-1, 1, 180, 90, D), **k, voms=[[1, 2, 17, 21], [2, 3, 17, 21]]),
        stand('south', line((-lx, Z), (lx, Z), 8), line((-lx, Z + 22.4), (lx, Z + 22.4), 8), **{**k, 'rows': 27}, voms=long),
        stand('se', cor(1, 1, 90, 0, 0), cor(1, 1, 90, 0, D), **k, voms=[[1, 2, 17, 21], [2, 3, 17, 21]]),
        stand('east', line((X, lz), (X, -lz), 5), line((X + D, lz), (X + D, -lz), 5), **k, voms=end),
        stand('ne', cor(1, -1, 0, -90, 0), cor(1, -1, 0, -90, D), **k, voms=[[1, 2, 17, 21], [2, 3, 17, 21]]),
        stand('north', line((lx, -Z), (-lx, -Z), 8), line((lx, -Z - D), (-lx, -Z - D), 8), **k, voms=long),
        stand('nw', cor(-1, -1, -90, -180, 0), cor(-1, -1, -90, -180, D), **k, voms=[[1, 2, 17, 21], [2, 3, 17, 21]]),
    ]
    return {'note': 'LIFE, Karaiskakis as rebuilt in 2004. Written by scripts/life/blender/rivals/measure.py; do not edit. x along the pitch with Gate 7 (the north end) at -x, z across with the west stand and its boxes at +z.',
            'club': 'olympiacos', 'stands': S,
            'own': {'half': 23.35, 'y': 6.18, 'family': {'turn': 0, 'at': [0, 62.2], 'stand': 'south', 'back': 23.0}, 'ultras': {'turn': 90, 'at': [-81.7, 0], 'stand': 'west', 'upper': 14}, 'visitors': {'turn': 270, 'at': [81.7, 0], 'stand': 'east'}},
            'ring': {'x': X, 'z': Z, 'r': R}, 'roof': {'tip': [2.0, 25.6], 'back': [38.6, 24.0], 'bays': 7.8, 'truss': {'deep': 10.4, 'rear': 41.8}},
            'boxes': {'d': 22.4, 'floors': [12.2, 15.8, 19.4]}, 'fence': 2.2, 'railed': [], 'ways': [], 'dugouts': [[-20, 40.6], [20, 40.6]],
            'seats': {'mix': {'west': 'RRRRR', 'sw': 'RRRR', 'south': 'RRRWWRRR', 'se': 'RRRR', 'east': 'RRRRR', 'ne': 'RRRR', 'north': 'RRRRRRRR', 'nw': 'RRRR'}},
            'tint': {'R': [.70, .035, .05], 'W': [.93, .93, .92], 'K': [.05, .05, .055]},
            'paint': {'GREEN': [.62, .03, .045], 'DEEP': [.30, .31, .32], 'POST': [.62, .03, .045], 'CON': [.64, .635, .62], 'OLD': [.55, .55, .54], 'strip': [.50, .17, .14]}}


if __name__ == '__main__':
    for name, f in (('goumas', goumas), ('karaiskakis', karaiskakis)):
        P = f(); out = ROOT / f'lib/life/hood/{name}/plan.json'; body = [f' {json.dumps(k)}: ' + ('[\n  ' + ',\n  '.join(json.dumps(s) for s in v) + '\n ]' if k == 'stands' else json.dumps(v)) for k, v in P.items()]
        out.write_text('{\n' + ',\n'.join(body) + '\n}\n'); print(name, len(P['stands']))
