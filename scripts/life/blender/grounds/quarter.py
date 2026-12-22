"""The quarter's ground: small, low and tight among the houses. Low sun, long shadows, windows coming on."""
from kit import *

CREAM, SAND, GREY, WARM, PALE = (.93, .89, .82), (.86, .78, .68), (.78, .78, .77), (.9, .82, .76), (.95, .94, .9)
COLS = (CREAM, SAND, GREY, WARM, PALE)
MOOD = {'sun': (5.2, (1, .66, .42), (62, 0, 118)), 'sky': (.95, (.50, .60, .84)), 'way_sun': (4.0, (1, .66, .42), (66, 0, 205)), 'flat': (.86, .74, .66), 'scale': 1.6}


def build(A):
    P = PLAN['quarter']; Y = -5.38; R = A.rnd
    own_end(A, Y - .1, 'concrete-old', (.93, .91, .88), line=(.95, .95, .92), back=4.2)
    # above the walkway's back wall: a tin roof on posts over the back of the end, and the painted band under it
    A.box(-23, 23, 4.2, 4.5, 8.9, 9.3, 'concrete-old', (.7, .7, .7))
    # our corner posts of wire: the visitors are fenced off on both sides, all the way down
    for s in (-1, 1):
        fence(A, (s * 23.2, 1.2, 9), (s * 23.2, 1.2, 0), 2.2)
        for i in range(0, 18, 6): fence(A, (s * 23.2, -(i + 1) * .26 + 1.1, -i), (s * 23.2, -(i + 6) * .26 + 1.1, -i - 6), 2.2)
    A.zone, A.dens = 'far', 1.0
    pitch_ground(A, P['field'], 38, -130, -18, 'asphalt', (.82, .74, .66), cells=8, grass=(.66, .74, .46), worn=.55)
    # the perimeter wire in front of us and round the pitch
    fence(A, (-37, Y, -19.9), (37, Y, -19.9), 2.9)
    for s in (-1, 1): fence(A, (s * 37, Y, -19.9), (s * 37, Y, -128.5), 2.3)
    fence(A, (-37, Y, -128.5), (37, Y, -128.5), 2.3)
    for s in P['stands']:
        bank(A, s, 'concrete-old', (.88, .86, .83)); d = s['rows'] * s['depth']; top = s['y'] + s['rows'] * s['riser']; sg = 1 if s['face'][1] == '+' else -1
        # its back wall
        b = s['at'] - sg * d
        if s['face'][0] == 'x':
            for z in np.arange(s['from'], s['to'], 10): A.box(min(b, b - sg * .3), max(b, b - sg * .3), Y, top + 1.3, z, z + 10, 'plaster', A.tint(.06, (.8, .8, .78)), skip='y-', dens=.5)
        else: A.box(s['from'], s['to'], Y, top + 1.3, b - .3, b, 'plaster', (.82, .8, .77), skip='y-', dens=.5)
    # the covered side: posts and a corrugated roof, its fascia, seats' rows are the bank's own steps
    L = P['stands'][0]; b = L['at'] - L['rows'] * L['depth']; y1 = L['y'] + L['rows'] * L['riser']
    n = 11; zs = np.linspace(-112, -36, n)
    for z0, z1 in zip(zs, zs[1:]):
        A.quad((b - 1, y1 + 3.4, z0), (b - 1, y1 + 3.4, z1), (L['at'] + .6, y1 + 4.5, z1), (L['at'] + .6, y1 + 4.5, z0), 'corrugated', A.tint(.08, (.78, .8, .82)), (0, 1, 0), dens=.4)
        A.quad((b - 1, y1 + 3.3, z0), (b - 1, y1 + 3.3, z1), (L['at'] + .6, y1 + 4.4, z1), (L['at'] + .6, y1 + 4.4, z0), 'corrugated', (.6, .62, .64), (0, -1, 0), dens=.4)
        A.box(L['at'] + .55, L['at'] + .7, y1 + 4.0, y1 + 4.6, z0, z1, 'metal', (.86, .86, .86), dens=.6)
    for z in zs:
        A.beam((L['at'] - 1.4, L['y'], z), (L['at'] - 1.4, y1 + 4.2, z), .16, col=(.5, .52, .55)); A.beam((b - .4, y1, z), (b - .4, y1 + 3.4, z), .16, col=(.5, .52, .55))
        A.beam((b - .4, y1 + 3.3, z), (L['at'] + .5, y1 + 4.3, z), .12, col=(.45, .47, .5))
    # the dugouts and a scoreboard with nothing on it
    for z in (-60, -86): A.box(35.2, 36.8, Y, Y + 2.1, z - 3, z + 3, 'corrugated', (.6, .64, .7), dens=.6)
    A.box(-9, 9, -.4, 4.2, -141.4, -140.9, 'metal', (.13, .14, .16), dens=.6)
    for x in (-8, 8): A.beam((x, Y, -141.6), (x, 0, -141.6), .3, col=(.4, .4, .42))
    # four thin floodlight masts
    for x, z in ((-52, -24), (52, -30), (-52, -124), (52, -124)): mast(A, x, z, Y, 24, 1.5, .8, 9, (0, -73), (4, 3), leg=.12)
    # the quarter, right up against the walls on every side
    y0 = Y + .1
    z = -126.0
    while z < -14:
        d = R.uniform(9, 14); f = R.choice((3, 3, 4, 4, 5)); g = R.uniform(.4, 2.2)
        house(A, 47.5 + R.uniform(0, 1.5), 60, z, z + d, y0, f, R.choice(COLS), ('x-', 'z+'), balcony=.45, lit=.4, dens=.42, deep=True); z += d + g
    z = -124.0
    while z < -16:
        d = R.uniform(10, 15); f = R.choice((3, 4, 4, 5)); house(A, -72, -57 + R.uniform(-1.5, 0), z, z + d, y0, f, R.choice(COLS), ('x+', 'z+'), balcony=.35, lit=.4, dens=.38, deep=True); z += d + R.uniform(.5, 2.5)
    x = -58.0
    while x < 58:
        w = R.uniform(9, 15); f = R.choice((3, 4, 4, 5, 6)); house(A, x, x + w, -162, -149 + R.uniform(-1.5, .8), y0, f, R.choice(COLS), ('z+',), balcony=.35, lit=.45, dens=.38); x += w + R.uniform(.4, 2.5)
    # a second line of roofs behind, higher and plain
    for i in range(12): x = -90 + i * 16; house(A, x, x + 12, -190, -178, y0, R.choice((6, 7, 8)), R.choice(COLS), ('z+',), balcony=0, lit=.3, dens=.2, roofstuff=False)
    for i in range(8):
        zz = -150 + i * 18; house(A, 70, 82, zz, zz + 13, y0, R.choice((5, 6, 7)), R.choice(COLS), ('x-',), balcony=0, lit=.3, dens=.2, roofstuff=False)
    # the houses behind our own end, over the back wall, and at its two shoulders
    x = -44.0
    while x < 44:
        w = R.uniform(9, 13); f = R.choice((2, 3, 3)); house(A, x, x + w, 25, 36, 0, f, R.choice(COLS), ('z-',), balcony=.5, lit=.5, dens=.45, deep=True); x += w + R.uniform(.4, 1.6)
    for s in (-1, 1):
        house(A, *sorted((s * 27, s * 38)), -13, 3, Y, 4, R.choice(COLS), ('x-' if s > 0 else 'x+', 'z-'), balcony=.5, lit=.45, dens=.5, deep=True)
        house(A, *sorted((s * 27.5, s * 39)), 6, 19, 0, 3, R.choice(COLS), ('x-' if s > 0 else 'x+', 'z-'), balcony=.5, lit=.45, dens=.45, deep=True)
    A.box(-110, 110, Y - .5, Y - .25, -200, 45, 'asphalt', (.6, .58, .56), skip='y-x+x-z+z-', dens=.1)
    # wires across, from roof to roof
    for a, b in (((-30, 9, 2), (31, 8.4, -6)), ((-52, 13, -24), (52, 12, -30)), ((48, 9, -40), (48, 9, -120))): cable(A, a, b, 1.6, 10, .035)
    way(A, P['approach'])


def way(A, P):
    """the way in: one narrow street between the houses, the ground's wall across the end of it, a small iron gate"""
    A.zone, A.dens = 'way', 1.0; h, L, R = P['half'], P['length'], A.rnd
    for k in range(int(L / 4) + 3):
        z = -1 + k * 4
        A.quad((-h + .9, 0, z), (h - .9, 0, z), (h - .9, 0, z + 4), (-h + .9, 0, z + 4), 'asphalt', A.tint(.06, (.8, .78, .76)), (0, 1, 0), dens=1.2)
        for s in (-1, 1):
            # the pavement: cast slabs a metre long, a kerb stone in front of them
            for m in range(4):
                a, b = sorted((s * (h - .74), s * (h + .1))); A.quad((a, .13, z + m), (b, .13, z + m), (b, .13, z + m + .985), (a, .13, z + m + .985), 'concrete-old', A.tint(.09, (.93, .9, .86)), (0, 1, 0), dens=1.2)
            a, b = sorted((s * (h - .9), s * (h - .74))); c = A.tint(.05, (.98, .96, .92))
            A.quad((a, .13, z), (b, .13, z), (b, .13, z + 4), (a, .13, z + 4), 'concrete', c, (0, 1, 0), dens=1.2); x = s * (h - .9); A.quad((x, 0, z), (x, 0, z + 4), (x, .13, z + 4), (x, .13, z), 'concrete', tuple(v * .85 for v in c), (-s, 0, 0), dens=1.4)
    for s in (-1, 1):
        z = 1.2
        while z < L + 6:
            d = R.uniform(7, 10.5); f = R.choice((2, 3, 3, 4)); x = s * (h + .05); house(A, *sorted((x, s * (h + 9))), z, z + d, 0, f, R.choice(COLS), ('x-' if s > 0 else 'x+', 'z+'), balcony=.6, lit=.5, dens=1.15, deep=True, door=True, street=True)
            z += d + R.uniform(0, .5)
    # the wall of the ground, its gate, the bank and the masts behind it
    for a, b in ((-14, -5), (-5, -1.7), (1.7, 5), (5, 14)): A.box(a, b, 0, 4.0, -.9, -.4, 'concrete-old', A.tint(.05, (.92, .9, .87)), skip='y-', dens=1.2)
    A.box(-1.7, 1.7, 2.9, 4.0, -.9, -.4, 'concrete-old', (.9, .88, .85), dens=1.2)
    for a, b in ((-14, -1.7), (1.7, 14)): fence(A, (a, 4, -.65), (b, 4, -.65), 1.2)
    A.box(-1.7, 1.7, 0, .02, -8, -.4, 'concrete-old', (.7, .7, .7), dens=.8)
    for s in (-1, 1):
        A.quad((s * 1.7, 0, -8), (s * 1.7, 0, -.4), (s * 1.7, 2.9, -.4), (s * 1.7, 2.9, -8), 'concrete-old', (.75, .74, .72), (-s, 0, 0))
        A.box(*sorted((s * 1.68, s * 1.62)), .1, 2.7, -.35, 1.1, 'metal', (.3, .42, .38), dens=1)  # the gate's leaf, open
        A.beam((s * .55, 0, -.2), (s * .55, 1.05, -.2), .06, col=STEEL)
    A.quad((-1.7, 2.9, -8), (1.7, 2.9, -8), (1.7, 2.9, -.4), (-1.7, 2.9, -.4), 'concrete-old', (.6, .6, .6), (0, -1, 0))
    for i in range(7): A.box(-1.7, 1.7, 0, .2 * (i + 1), -5 - (i + 1) * .42, -5 - i * .42, 'concrete-old', A.tint(.04, (.85, .83, .8)), skip='y-x+x-z-', dens=1)
    A.quad((-1.7, 1.2, -8), (1.7, 1.2, -8), (1.7, 2.9, -8), (-1.7, 2.9, -8), 'glow', [(.86, .62, .52), (.86, .62, .52), (.56, .5, .62), (.56, .5, .62)])
    A.box(-.9, .9, 3.15, 3.75, -.4, -.32, 'metal', (.88, .88, .86), dens=1)
    A.box(-.16, .16, 2.7, 2.85, -.3, -.1, 'lamp', (1, .9, .74))
    for x, z in ((-9, -8), (9.5, -9)): mast(A, x, z, 0, 21, 1.4, .8, 8, (0, -60), (4, 3), leg=.12)
    for i in range(6): z = 5 + i * 8; cable(A, (-h, 6 + R.random() * 1.5, z), (h, 5.6 + R.random() * 1.5, z + R.uniform(-2, 2)), .5, 6, .03)
    # what people leave by their doors: the game stands its own pieces there
    for what, s, z, t, w, hh, d in (('gas-bottle', 1, 6.2, 0, .34, .95, .34), ('gas-bottle', 1, 6.62, .7, .34, .95, .34), ('gas-bottle', -1, 26.4, .3, .34, .95, .34), ('gas-bottle', -1, 26.8, 1, .34, .95, .34), ('trash-can', 1, 12.4, .2, .5, .95, .5), ('trash-can', -1, 18.2, .1, .5, .95, .5), ('trash-bag', 1, 13.05, .8, .5, .5, .5),
            ('monobloc', -1, 11.2, -1.2, .55, .85, .55), ('monobloc', -1, 12.1, -1.9, .55, .85, .55), ('monobloc', 1, 27.4, 1.4, .55, .85, .55), ('crate', -1, 11.65, .1, .5, .32, .36), ('planter', 1, 20.1, 0, .6, .5, .5), ('potted-plant-2', 1, 20.9, 0, .4, .6, .4), ('potted-plant-2', -1, 33.4, 1, .45, .7, .45), ('planter', -1, 34.2, 0, .6, .5, .5), ('crate', 1, 34.9, .4, .5, .32, .36)):
        A.spot(what, s * (h - .36), .13, z, (-math.pi / 2 if s > 0 else math.pi / 2) + t, w, hh, d)
    for z in (10, 27): A.spot('manhole', R.uniform(-.8, .8), .004, z, 0, .7, .03, .7)
    for s, z in ((-1, 8.5), (1, 24), (-1, 38)):  # a lamp on its arm from the wall
        A.beam((s * h, 4.6, z), (s * (h - .8), 4.9, z), .05, col=(.35, .36, .38)); A.box(*sorted((s * (h - .62), s * (h - 1.05))), 4.82, 4.92, z - .1, z + .1, 'metal', (.4, .41, .43), flat=True); A.box(*sorted((s * (h - .66), s * (h - 1.0))), 4.79, 4.82, z - .08, z + .08, 'lamp', (1, .84, .62))
    house(A, -12, 12, L + 5, L + 14, 0, 3, CREAM, ('z-',), balcony=.5, lit=.5, dens=.7, deep=True)
