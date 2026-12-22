"""The big open concrete bowl: a track between the stands and the grass, a sky over it, four masts. Deep dusk, the lights just on."""
from kit import *
CON, OLD = (.9, .89, .87), (.8, .79, .77)
MOOD = {'sun': None, 'sky': (.34, (.34, .46, .86)), 'flood': 1.0, 'way_lamps': True, 'flat': (.5, .56, .72), 'scale': 1.5}


def build(A):
    P = PLAN['bowl']; Y = -5.38 + P['field'][1]; Rg = P['ring']; f = ring(Rg, (-Rg['skip'], Rg['skip'])); t0, t1 = Rg['tiers']
    own_end(A, Y - .1, 'concrete', CON, line=(.95, .95, .94), back=3.9)
    # above our walkway the bowl goes on up behind us, the same bank as everywhere
    own = lambda x, z: abs(x) < Rg['skip'] - .1 and z > -30
    top = t1['y'] + t1['rows'] * t1['riser']
    n = 24
    for r in range(n):
        y, z = 3.9 + r * .42, 9 + r * .95
        for a, b in ((-23, -9.8), (-9.8, -8.2), (-8.2, 0), (0, 8.2), (8.2, 9.8), (9.8, 23)):
            A.quad((a, y, z), (b, y, z), (b, y, z + .95), (a, y, z + .95), 'concrete', A.tint(.05, CON if b - a < 2 else tuple(c * .92 for c in CON)), (0, 1, 0), dens=.7)
            A.quad((a, y - .42, z), (b, y - .42, z), (b, y, z), (a, y, z), 'concrete', tuple(c * .85 for c in CON), (0, 0, -1), dens=.7)
    for a, b in ((-23, -3), (-3, 3), (3, 23)): A.quad((a, 2.95, 8.94), (b, 2.95, 8.94), (b, 3.9, 8.94), (a, 3.9, 8.94), 'concrete', OLD, (0, 0, -1), dens=.9)
    yt = 3.9 + (n - 1) * .42; zt = 9 + n * .95
    A.box(-23.4, 23.4, yt - 1, yt + 1.3, zt, zt + .5, 'concrete', OLD, skip='y-', dens=.7); rail(A, (-23, yt + 1.3, zt + .25), (23, yt + 1.3, zt + .25), h=(.5,), step=2.6)
    rail(A, (-23, 3.9, 9.1), (-3.2, 3.9, 9.1), w=.06); rail(A, (3.2, 3.9, 9.1), (23, 3.9, 9.1), w=.06); rail(A, (-3.2, 3.9, 9.1), (3.2, 3.9, 9.1), w=.06)
    # wire and an empty strip on both sides: the two halves do not touch
    for s in (-1, 1):
        for i in range(0, 18, 6): fence(A, (s * 23.3, -(i + 1) * .26 + 1.1, -i), (s * 23.3, -(i + 6) * .26 + 1.1, -i - 6), 2.4)
        fence(A, (s * 23.3, 1.2, 9), (s * 23.3, 1.2, 0), 2.4)
        for r in range(0, n, 6): fence(A, (s * 23.3, 3.9 + r * .42, 9 + r * .95), (s * 23.3, 3.9 + (r + 6) * .42, 9 + (r + 6) * .95), 2.4)
    A.zone, A.dens = 'far', 1.0
    tier(A, f, t0, 'concrete', OLD, own, dens=1); d = t0['d'] + t0['rows'] * t0['depth']; y = t0['y'] + t0['rows'] * t0['riser']
    sweep(A, f, 0, Y - .1, 0, t0['y'], 'concrete', OLD, 'in', own)
    sweep(A, f, d, y, t1['d'], y, 'concrete', CON, 'up', own); sweep(A, f, t1['d'], y, t1['d'], t1['y'], 'concrete', tuple(c * .72 for c in OLD), 'in', own)
    tier(A, f, t1, 'concrete', CON, own, dens=1); D = t1['d'] + t1['rows'] * t1['depth']
    sweep(A, f, D, top - 1, D, top + 1.4, 'concrete', OLD, 'in', own); sweep(A, f, D, top + 1.4, D + .6, top + 1.4, 'concrete', CON, 'up', own); sweep(A, f, D + .6, Y, D + .6, top + 1.4, 'concrete', tuple(c * .8 for c in OLD), 'out', own, dens=.3)
    # mouths of the stairs in the upper bank, rails, ribs on the rim
    mid, rim, fr = f(t1['d'] - .02), f(D + .3), f(.1)
    for i in range(len(mid)):
        x, z = mid[i]
        if own(x, z): continue
        j = (i + 1) % len(mid)
        if not own(*mid[j]):
            rail(A, (fr[i][0], t0['y'], fr[i][1]), (fr[j][0], t0['y'], fr[j][1]), h=(1.0,), step=3)
            rail(A, (rim[i][0], top + 1.4, rim[i][1]), (rim[j][0], top + 1.4, rim[j][1]), h=(.6,), step=3)
        if i % 3 == 0:
            a, b = v3((mid[i][0], y, mid[i][1])), v3((mid[j][0], y, mid[j][1])); u = norm(b - a); c = (a + b) / 2; inn = v3((f(-5)[i][0] - mid[i][0], 0, f(-5)[i][1] - mid[i][1])); inn = norm(inn) * .04
            A.quad(c - u * 1.3 + inn, c + u * 1.3 + inn, c + u * 1.3 + inn + v3((0, 2.2, 0)), c - u * 1.3 + inn + v3((0, 2.2, 0)), 'glow', (.5, .44, .36), inn)
    # the main stand's roof, on the long side: a deep concrete shelf on raking ribs
    x0 = Rg['cx'] - Rg['hx'] - t1['d'] - 21; zs = np.linspace(-150, -64, 13)
    for a, b in zip(zs, zs[1:]):
        A.quad((x0, 17.5, a), (x0, 17.5, b), (x0 + 24, 19.2, b), (x0 + 24, 19.2, a), 'concrete', A.tint(.04, OLD), (0, -1, 0), dens=.6)
        A.quad((x0, 18.6, a), (x0, 18.6, b), (x0 + 24, 19.9, b), (x0 + 24, 19.9, a), 'concrete', CON, (0, 1, 0), dens=.4)
        A.quad((x0 + 24, 19.2, a), (x0 + 24, 19.2, b), (x0 + 24, 19.9, b), (x0 + 24, 19.9, a), 'concrete', CON, (1, 0, 0), dens=.8)
        A.quad((x0 + .4, top, a), (x0 + .4, top, b), (x0 + .4, 17.5, b), (x0 + .4, 17.5, a), 'glass', (.12, .15, .2), (1, 0, 0))
        A.box(x0 + 8, x0 + 8.3, 18.0, 18.06, a + 2, b - 2, 'lamp', (.95, .95, 1))
    for z in zs:
        for p, q in (((x0, 17.2, z), (x0 + 23, 18.9, z)), ((x0 + 1, top, z), (x0 + 1, 17.4, z)), ((x0 + 1, top + 1, z), (x0 + 12, 18, z))): A.beam(p, q, .5, 'concrete', tuple(c * .7 for c in OLD))
    # the track, the infield's edge, the board
    pitch_ground(A, P['field'], 52, -197, -17, 'asphalt', (.74, .36, .28), cells=10)
    tr = ring({'cx': 0, 'cz': -107, 'hx': 46, 'hz': 84, 'r': 45})
    for k in range(9): sweep(A, tr, -k * 1.15 - .05, Y - .1, -k * 1.15, Y - .1, 'metal', (.9, .88, .86), 'up', tint=0, flat=True)
    Yt = Y - .1; xs = np.linspace(-36, 36, 7); zs2 = np.linspace(-180, -34, 11)
    for a, b in zip(xs, xs[1:]):
        for c, e in zip(zs2, zs2[1:]): A.quad((a, Yt, c), (b, Yt, c), (b, Yt, e), (a, Yt, e), 'grass', A.tint(.05, (.5, .65, .385)), (0, 1, 0), dens=.6)
    A.box(-13, 13, top + 3, top + 11.5, -239.6, -238.6, 'metal', (.11, .12, .14), dens=.4)
    for x in (-11, -4, 4, 11): A.beam((x, Y, -239.8), (x, top + 3, -239.8), .5, col=(.4, .41, .44))
    A.quad((-11.8, top + 4, -238.5), (11.8, top + 4, -238.5), (11.8, top + 10.5, -238.5), (-11.8, top + 10.5, -238.5), 'glow', (.05, .06, .08), (0, 0, 1))
    # four great masts
    for x, z in ((-66, -8), (66, -8), (-92, -196), (92, -196)): mast(A, x, z, Y, 52, 5.0, 2.2, 12, (0, -107), (9, 5), leg=.34)
    # beyond the rim: the trees and blocks of a city, dark
    R = A.rnd
    for i in range(34):
        a = i / 34 * 2 * math.pi; r = R.uniform(215, 260); x, z = math.cos(a) * r, -107 + math.sin(a) * r; w = R.uniform(9, 18); house(A, x - w, x + w, z - 8, z + 8, Y, R.choice((6, 8, 9, 11)), (.5, .52, .58), (('z+' if z < -107 else 'z-') if abs(z + 107) > abs(x) else ('x-' if x > 0 else 'x+'),), roofstuff=False, balcony=0, lit=.35, dens=.06)
    # the hills behind the city, a few windows lit on them, and the flags all round the rim: one half ours, one half theirs
    HR, seg = 345, 96; hy = lambda a: Y + 30 + 26 * math.sin(a * 2 + 1.1) ** 2 + 14 * math.sin(a * 5 + .4) + 5 * math.sin(a * 13)
    for i in range(seg):
        a0, a1 = [k / seg * 2 * math.pi for k in (i, i + 1)]; p, q = [(math.cos(a) * HR, math.sin(a) * HR - 107) for a in (a0, a1)]
        A.quad((p[0], Y, p[1]), (q[0], Y, q[1]), (q[0], hy(a1), q[1]), (p[0], hy(a0), p[1]), 'glass', [(.085, .115, .23), (.085, .115, .23), (.045, .066, .15), (.045, .066, .15)], (-p[0], 0, -107 - p[1]))
        for _ in range(3):
            t = R.random(); x, z = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t; y = Y + (hy(a0) - Y) * R.uniform(.45, .93); u = norm(v3((q[0] - p[0], 0, q[1] - p[1]))) * .5; e = R.uniform(.4, .9)
            c = v3((x * .985, y, (z + 107) * .985 - 107)); A.quad(c - u, c + u, c + u + v3((0, .8, 0)), c - u + v3((0, .8, 0)), 'glow', (.95 * e, .78 * e, .5 * e), None, detail=_ > 0)
    for i in range(0, len(rim), 2):
        if not own(*rim[i]): A.spot('!ours' if rim[i][1] > -107 else '!theirs', rim[i][0], top + 1.2, rim[i][1], 0, 2.6, 1, 1)
    A.zone = 'near'; litter(A, on_steps(A), 90); A.zone = 'far'
    A.box(-280, 280, Y - .6, Y - .4, -390, 170, 'asphalt', (.35, .36, .38), skip='y-x+x-z+z-', dens=.05)
    way(A, P['approach'])


def way(A, P):
    """the long walk to the bowl: both crowds on one wide road, barriers down the middle of it, the raking ribs ahead"""
    A.zone, A.dens = 'way', 1.0; h, L, R = P['half'], P['length'], A.rnd; W = 34
    xs = (-90, -W, -22, -h, -3, 3, h, 22, W, 90)
    for a, b in zip(xs, xs[1:]):
        for k in range(int(L / 6) + 3): A.quad((a, 0, -4 + k * 6), (b, 0, -4 + k * 6), (b, 0, 2 + k * 6), (a, 0, 2 + k * 6), 'asphalt' if abs(a + b) / 2 < 22 else 'paving', A.tint(.05, (.78, .77, .76)), (0, 1, 0), dens=.8 if abs(a + b) / 2 < h else .35 if abs(a + b) / 2 < W else .12)
    # crowd barriers: our lane down the middle, theirs outside
    for s in (-1, 1):
        for k in range(int(L / 2.5)):
            z = 2 + k * 2.5; x = s * (h + .15); g = (.68, .7, .73)
            for y in (1.08, .22): A.beam((x, y, z), (x, y, z + 2.3), .045, col=g)
            for m in range(9): A.beam((x, .22, z + m * 2.3 / 8), (x, 1.08, z + m * 2.3 / 8), .02 if 0 < m < 8 else .045, col=g, detail=0 < m < 8)
            for zz in (z + .4, z + 1.9): A.beam((x - .3, .03, zz), (x + .3, .03, zz), .05, col=g)
    # the outside of the bowl: great raking ribs, the ring beam, the stairs between them, the visitors' gate in the wall
    n = 12; rx = np.linspace(-60, 60, n)
    for i, x in enumerate(rx):
        w = .55
        p = [(-9, 15.5), (2.5, 17), (2.5, 15.8), (-1.5, 0), (-3.4, 0), (-9, 12)]
        for s in (-1, 1):
            q = [(x + s * w, y, z) for z, y in p]; A.quad(q[0], q[1], q[2], q[5], 'concrete', CON, (s, 0, 0), dens=.7); A.quad(q[5], q[2], q[3], q[4], 'concrete', CON, (s, 0, 0), dens=.7)
        for a, b, fc in ((p[1], p[2], (0, 0, 1)), (p[2], p[3], (0, -.2, 1)), (p[0], p[1], (0, 1, 0)), (p[4], p[5], (0, 0, -1))): A.quad((x - w, a[1], a[0]), (x + w, a[1], a[0]), (x + w, b[1], b[0]), (x - w, b[1], b[0]), 'concrete', tuple(c * .97 for c in CON), fc, dens=.8)
    for a, b in zip(rx, rx[1:]):
        A.box(a, b, 14.2, 18.4, 2.0, 2.6, 'concrete', A.tint(.04, CON), dens=.7)                      # the rim's beam
        A.quad((a, 8, -9), (b, 8, -9), (b, 14.6, 2), (a, 14.6, 2), 'concrete', tuple(c * .62 for c in CON), (0, -1, .6), dens=.5)  # the bank's underside
        A.box(a, b, 7.2, 8.0, -4.6, -1.2, 'concrete', tuple(c * .85 for c in CON), dens=.6)            # the gallery
        rail(A, (a, 8.0, -1.3), (b, 8.0, -1.3), h=(1.05, .55), step=2.2)
        gate = abs(a + b) / 2 < 6
        if not gate: A.quad((a, 0, -4.6), (b, 0, -4.6), (b, 7.2, -4.6), (a, 7.2, -4.6), 'concrete-old', A.tint(.05, (.8, .79, .77)), (0, 0, 1), dens=.6)
        A.box((a + b) / 2 - 1.4, (a + b) / 2 + 1.4, 6.9, 6.98, -3, -2.7, 'lamp', (1, .97, .92))
    # the gate wall between the two middle ribs
    a, b = -5.2, 5.2
    A.quad((a, 4.4, -4.6), (b, 4.4, -4.6), (b, 7.2, -4.6), (a, 7.2, -4.6), 'concrete-old', (.7, .69, .67), (0, 0, 1), dens=.6); A.quad((a, 4.4, -4.6), (b, 4.4, -4.6), (b, 4.4, -.6), (a, 4.4, -.6), 'concrete', OLD, (0, 1, 0), dens=.6)
    for x0, x1 in ((a, -3), (3, b)): A.box(x0, x1, 0, 4.4, -.6, -.1, 'concrete', CON, skip='y-', dens=1.1)
    A.box(-3, 3, 3.1, 4.4, -.6, -.1, 'concrete', CON, dens=1.1); A.box(-2.3, 2.3, 3.4, 4.1, -.1, -.02, 'metal', (.87, .87, .87), dens=1)
    for s in (-1, 1): A.quad((s * 3, .02, -9), (s * 3, .02, -.6), (s * 3, 3.1, -.6), (s * 3, 3.1, -9), 'concrete', (.7, .7, .7), (-s, 0, 0))
    A.quad((-3, .02, -9), (3, .02, -9), (3, .02, -.1), (-3, .02, -.1), 'concrete', (.68, .68, .68), (0, 1, 0)); A.quad((-3, 3.08, -9), (3, 3.08, -9), (3, 3.08, -.6), (-3, 3.08, -.6), 'concrete', (.6, .6, .6), (0, -1, 0))
    for i in range(9): A.box(-3, 3, 0, .19 * (i + 1), -5 - (i + 1) * .42, -5 - i * .42, 'concrete', A.tint(.04, CON), skip='y-x+x-z-', dens=1)
    A.quad((-3, 1.5, -8.9), (3, 1.5, -8.9), (3, 3.1, -8.9), (-3, 3.1, -8.9), 'glow', [(.42, .5, .72), (.42, .5, .72), (.12, .18, .36), (.12, .18, .36)])
    for x in (-1.5, 0, 1.5): A.box(x - .09, x + .09, 0, 1.05, -.05, .9, 'metal', (.6, .62, .65), skip='y-', dens=1)
    A.box(-2.4, 2.4, 2.92, 3.0, -.1, .25, 'lamp', (1, .97, .92))
    for x, z in ((-30, -26), (30, -26)): mast(A, x, z, 0, 50, 5.0, 2.2, 12, (0, -110), (9, 5), leg=.34)
    for s in (-1, 1):
        for k in range(4):
            z = 8 + k * 15; x = s * 14; A.beam((x, 0, z), (x, 8.2, z), .16, col=(.3, .31, .34)); A.beam((x, 8.2, z), (x - s * 1.8, 8.6, z), .1, col=(.3, .31, .34)); A.box(*sorted((x - s * 1.4, x - s * 2.3)), 8.5, 8.6, z - .15, z + .15, 'lamp', (1, .82, .6))
        for k in range(4): flagpole(A, s * 11.6, 7 + k * 12.5, 0, 9.5, 'ours' if s < 0 else 'theirs', k % 3)
        for k in range(3): A.piece('coach', s * (29.5 + k * .2), 0, 9 + k * 15.5, .28 * s, 2.87, 2.88, 11.76)
        for k in range(12): A.spot('@tree-' + 'ab'[k % 2], s * R.uniform(37, 62), 0, -6 + k * 6 + R.uniform(-2, 2), R.uniform(0, 3), *([R.uniform(7.5, 11)] * 3))
        # both crowds on the one road, each on its own side of the barriers
        for k in range(44): A.spot('~ours' if s < 0 else '~theirs', s * R.uniform(11.4, 21.5), 0, 4 + R.random() * 48, math.pi + R.uniform(-.5, .5), 1, 1, 1)
        for k in range(6):  # low planters and trunks along the edge
            z = 4 + k * 10; x = s * 24; A.box(x - 1, x + 1, 0, .6, z - 1, z + 1, 'concrete', OLD, skip='y-', dens=.7); A.spot('@tree-b', x, .5, z, R.uniform(0, 3), 6.4, 6.4, 6.4)
    # the sellers: a table for each colour, a cart, a van with its hatch up, umbrellas over them
    scarf_table(A, -7.7, 22, 1, 'ours'); scarf_table(A, 7.7, 34, -1, 'theirs')
    for x, z in ((-7.9, 22.2), (7.9, 34.2), (7.6, 16)): A.piece('umbrella', x, 0, z, 0, 2.9, 2.72, 2.9, lift=2.2)
    A.piece('cart', 7.4, 0, 16.2, -math.pi / 2, 1.38, 2.3, 1.83); A.spot('!solid', 7.4, 0, 16.2, 0, 1.3, 1, 1); A.spot('~theirs', 8.2, 0, 17.8, -math.pi / 2, 1, 1, 1)
    A.piece('foodvan', -14.6, 0, 27, 0, 2.17, 2.38, 4.5)
    for x, z in ((-8.3, 9), (8.3, 9), (-8.3, 40), (8.3, 44)): A.spot('trash-can', x, 0, z, 0, .5, .95, .5)
    for s, z in ((-1, 14), (1, 26), (-1, 44)):  # programmes and drinks on folded crates
        for k in range(3): A.spot('crate', s * 8.35, .32 * k, z, .1 * k, .5, .32, .36)
        A.spot('!solid', s * 8.35, 0, z, 0, .6, 1, 1); A.spot('monobloc', s * 8.3, 0, z + 1.1, -math.pi / 2 * s, .55, .85, .55)
    litter(A, lambda: (R.uniform(-8.4, 8.4), .003, R.uniform(1, 50)), 60, .3)
    for i in range(12): x = -110 + i * 20; house(A, x, x + 14, L + 34, L + 46, 0, R.choice((5, 7, 8)), (.6, .62, .66), ('z-',), roofstuff=False, balcony=0, lit=.4, dens=.12)
