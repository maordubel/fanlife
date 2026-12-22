"""The modern ground abroad: two tiers and a roof all round, everything white under the lamps; the visitors' block is a corner of the upper tier."""
from kit import *
CON, SEAT, SEAT2, WHITE = (.8, .81, .83), (.3, .33, .4), (.24, .27, .33), (.9, .91, .93)
MOOD = {'sun': None, 'sky': (.05, (.3, .42, .8)), 'roof': 1.0, 'way_lamps': True, 'flat': (.86, .9, 1.0), 'scale': 1.7}


def seat_row(A, f, d, y, skip, col):
    """a row of tip-up seats from afar: a low back and a pan, all the way round"""
    sweep(A, f, d + .12, y + .42, d + .5, y + .40, 'metal', col, 'up', skip, tint=.1, dens=.5); sweep(A, f, d + .5, y + .40, d + .56, y + .82, 'metal', col, 'in', skip, tint=.1, dens=.5)


def build(A):
    P = PLAN['europe']; Y = -5.38 + P['field'][1]; Rg = P['ring']; f = ring(Rg, (-Rg['skip'], Rg['skip']), nseg=6, step=10); t0, t1 = Rg['tiers']; o = OWN
    own_end(A, -6.4, 'concrete', CON, barriers=False, line=(.9, .9, .88), back=3.4, sidewall=.9)
    # our block's seats: tip-up shells on every step but the aisles, the two front rows left clear round him
    for i in range(1, o['rows']):
        y, z = -(i + 1) * o['riser'], -i - .28
        for a, b in ((-22.6, -9.9), (-8.1, 8.1), (9.9, 22.6)):
            n = int((b - a) / .56); g = (b - a) / n
            for k in range(n):
                x = a + (k + .5) * g; c = A.tint(.1, SEAT)
                A.quad((x - .22, y + .42, z + .02), (x + .22, y + .42, z + .02), (x + .2, y + .80, z + .10), (x - .2, y + .80, z + .10), 'metal', c, (0, .3, -1), flat=True)
                A.quad((x - .22, y + .42, z), (x + .22, y + .42, z), (x + .2, y + .74, z - .06), (x - .2, y + .74, z - .06), 'metal', tuple(q * .7 for q in c), (0, .3, -1), flat=True, detail=True)
    # the glass that keeps the block apart, and the concourse behind the walkway: a lit glass wall up to the roof
    for s in (-1, 1):
        for i in range(0, 18, 3):
            a, b = v3((s * 23.15, -(i + 1) * .26 + .9, -i)), v3((s * 23.15, -(i + 3) * .26 + .9, -i - 3)); u = v3((0, 1.5, 0)); A.quad(a, b, b + u, a + u, 'pane', (.7, .8, .86), (-s, 0, 0)); A.beam(a, a + u, .05, col=STEEL); A.beam(a + u, b + u, .05, col=STEEL)
        fence(A, (s * 23.15, .9, 9), (s * 23.15, .9, 0), 2.0)
    for a in np.arange(-23, 23, 4.6):
        A.quad((a + .1, 3.6, 9.1), (a + 4.5, 3.6, 9.1), (a + 4.5, 9.4, 9.1), (a + .1, 9.4, 9.1), 'glow', [(.2, .24, .31), (.2, .24, .31), (.46, .52, .62), (.46, .52, .62)]); A.beam((a, 3.4, 9), (a, 13, 9), .22, col=(.78, .8, .84))
        for y in (5.4, 7.4): A.beam((a, y, 9), (a + 4.6, y, 9), .08, col=(.7, .72, .76))
    A.box(-23, 23, 3.4, 3.65, 8.6, 9.2, 'metal', WHITE, dens=.8); A.box(-23, 23, 9.4, 10.0, 8.8, 9.4, 'metal', WHITE, dens=.6)
    for s in (-1, 1): A.box(*sorted((s * 3.3, s * 7.9)), 2.45, 3.1, 8.88, 8.97, 'glow', (.1, .13, .2))
    # the net over our front rail, from post to post: nothing leaves this block
    for i in range(10):
        a, b = -23 + i * 4.6, -18.4 + i * 4.6; A.quad((a, -3.3, -18.35), (b, -3.3, -18.35), (b, 1.9, -18.35), (a, 1.9, -18.35), 'mesh', (.42, .45, .5), (0, 0, 1), uv=[(0, 0), (9.2, 0), (9.2, 10.4), (0, 10.4)]); A.beam((a, -4.6, -18.35), (a, 1.95, -18.35), .07, col=(.5, .53, .58))
    A.beam((23, -4.6, -18.35), (23, 1.95, -18.35), .07, col=(.5, .53, .58)); A.beam((-23, 1.92, -18.35), (23, 1.92, -18.35), .05, col=(.5, .53, .58)); litter(A, on_steps(A), 60)
    A.zone, A.dens = 'far', 1.0
    own = lambda x, z: abs(x) < Rg['skip'] - .1 and z > -30
    pitch_ground(A, P['field'], 41.5, -141, -21, 'grass', (.5, .62, .42), cells=8, cx=-10)
    tier(A, f, t0, 'concrete', CON, None, dens=.8)
    sweep(A, f, 0, Y - .1, 0, t0['y'], 'metal', WHITE, 'in')
    for r in range(t0['rows']): seat_row(A, f, t0['d'] + r * t0['depth'], t0['y'] + r * t0['riser'], None, SEAT if r % 9 else SEAT2)
    # the boxes between the tiers and the band of light on the upper one's edge
    d = t0['d'] + t0['rows'] * t0['depth']; y = t0['y'] + t0['rows'] * t0['riser']; e = t1['d']
    sweep(A, f, e + 2.4, t1['y'] - 1.8, e, t1['y'] - 1.8, 'metal', (.5, .52, .56), 'down', own, dens=.4)
    sweep(A, f, e + 2.4, y - 1.5, e + 2.4, t1['y'] - 1.8, 'glow', lambda i: (.62, .58, .5) if i % 3 else (.2, .22, .27), 'in', own)
    sweep(A, f, e - .02, t1['y'] - 1.8, e - .02, t1['y'] + .1, 'metal', (.16, .18, .22), 'in', own, dens=.5)
    sweep(A, f, e - .06, t1['y'] - 1.35, e - .06, t1['y'] - .45, 'band', (.5, .56, .66), 'in', own, tint=0)
    tier(A, f, t1, 'concrete', CON, own, dens=.8)
    for r in range(t1['rows']): seat_row(A, f, t1['d'] + r * t1['depth'], t1['y'] + r * t1['riser'], own, SEAT if r % 7 else SEAT2)
    D = t1['d'] + t1['rows'] * t1['depth']; top = t1['y'] + t1['rows'] * t1['riser']
    sweep(A, f, D, top - .5, D, top + 3.2, 'glow', lambda i: (.34, .38, .46) if i % 4 else (.1, .12, .15), 'in', own)
    # our tier's own fascia over the lower stand
    A.box(-23, 23, -6.4, -5.0, -18.5, -18.28, 'metal', (.16, .18, .22), dens=.7); A.quad((-22.8, -6.1, -18.53), (22.8, -6.1, -18.53), (22.8, -5.25, -18.53), (-22.8, -5.25, -18.53), 'band', (.5, .56, .66), (0, 0, -1))
    # the roof: a white leading edge with its lamps, panels under it, a truss at every bay; it runs on over us
    r0, y0, r1, y1 = 3.0, 17.0, D + 5, 13.6
    sweep(A, f, r0, y0, r1, y1, 'corrugated', (.8, .82, .86), 'down', dens=.35); sweep(A, f, r0, y0 + 1.6, r1, y1 + 1.6, 'corrugated', (.5, .52, .56), 'up', dens=.12)
    sweep(A, f, r0, y0 - .3, r0, y0 + 1.7, 'metal', WHITE, 'in', dens=.6); sweep(A, f, r1, top - 1, r1, y1 + 1.6, 'metal', (.5, .53, .58), 'in', lambda x, z: z > -20 and abs(x) < 26, dens=.2)
    a, b, n = f(r0 + .6), f(r1), len(f(0))
    for i in range(n):
        p, q = v3((a[i][0], y0 - .1, a[i][1])), v3((b[i][0], y1 - .1, b[i][1])); dn = v3((0, -1.5, 0)); m = [p + (q - p) * t for t in (0, .25, .5, .75, 1)]
        A.beam(p + dn * .6, q + dn, .22, col=(.82, .84, .88))
        for k in range(4): A.beam(m[k] + dn * (.6 + .1 * k), m[k + 1], .12, col=(.75, .77, .8), detail=k % 2 == 1); A.beam(m[k + 1], m[k + 1] + dn, .1, col=(.75, .77, .8), detail=True)
        j = (i + 1) % n; e0, e1 = v3((a[i][0], y0 - .75, a[i][1])), v3((a[j][0], y0 - .75, a[j][1])); L = np.linalg.norm(e1 - e0); u = norm(e1 - e0)
        A.beam(e0, e1, .16, col=(.6, .62, .66)); A.beam(m[2] + dn, v3((f((r0 + .6 + r1) / 2)[j][0], m[2][1] - 1.5, f((r0 + .6 + r1) / 2)[j][1])), .12, col=(.7, .72, .76))
        for k in range(max(1, int(L / 2.2))):
            c = e0 + u * (k + .5) * L / max(1, int(L / 2.2)); s = v3((u[2], 0, -u[0])); s = s if np.dot(s, v3((-10, 0, -81)) - v3((c[0], 0, c[2]))) > 0 else -s
            A.quad(c - u * .7 + v3((0, .28, 0)) + s * .16, c + u * .7 + v3((0, .28, 0)) + s * .16, c + u * .7 + v3((0, -.3, 0)) + s * .34, c - u * .7 + v3((0, -.3, 0)) + s * .34, 'lamp', (1, 1, 1), s)
    # two hanging screens with nothing on them
    for z, s in ((-143, 1),): A.box(-20, 0, 6.5, 12.5, z - .4, z, 'metal', (.1, .11, .13), dens=.4); A.quad((-19.5, 7, z + .05), (-.5, 7, z + .05), (-.5, 12, z + .05), (-19.5, 12, z + .05), 'glow', (.16, .2, .28), (0, 0, s))
    way(A, P['approach'])


def way(A, P):
    """the escort: a chute of high barriers through a foreign avenue, tram wires over it, the glass drum of the ground at its end"""
    A.zone, A.dens = 'way', 1.0; h, L, R = P['half'], P['length'], A.rnd
    for a, b, m, y in ((-16, -11, 'paving', .12), (-11, -h, 'asphalt', 0), (-h, 0, 'asphalt', 0), (0, h, 'asphalt', 0), (h, 11, 'asphalt', 0), (11, 16, 'paving', .12)):
        for k in range(int(L / 6) + 3):
            z = -6 + k * 6; A.quad((a, y, z), (b, y, z), (b, y, z + 6), (a, y, z + 6), m, A.tint(.05, (.62, .64, .68) if m == 'asphalt' else (.8, .8, .82)), (0, 1, 0), dens=1.1 if abs(a + b) < 12 else .6)
    for s in (-1, 1): A.box(*sorted((s * 11, s * 11.25)), 0, .13, -4, L + 8, 'concrete', (.85, .85, .86), skip='y-')
    for x in (-7.9, -6.5, 6.5, 7.9): A.box(x - .04, x + .04, 0, .012, -4, L + 8, 'metal', (.7, .72, .76), skip='y-', flat=True)
    # the chute: tall mesh barriers on both sides
    for s in (-1, 1):
        for k in range(int(L / 3)):
            z = 1.6 + k * 3; x = s * h; g = (.5, .53, .58); A.quad((x, .1, z), (x, .1, z + 2.9), (x, 2.0, z + 2.9), (x, 2.0, z), 'mesh', (.62, .65, .7), (-s, 0, 0), uv=[(0, 0), (2.9, 0), (2.9, 1.9), (0, 1.9)])
            for zz in (z, z + 2.9): A.beam((x, 0, zz), (x, 2.05, zz), .06, col=g)
            A.beam((x, 2.02, z), (x, 2.02, z + 2.9), .05, col=g); A.beam((x, .1, z), (x, .1, z + 2.9), .05, col=g); A.beam((x, 1.6, z + 1.4), (x + s * .9, .02, z + 1.4), .045, col=g)
    # what others left on the way in before us: stickers on every post, in every colour, ours among them
    for s in (-1, 1):
        for k in range(int(L / 3)):
            for _ in range(R.choice((0, 1, 2, 3))):
                y, z, w, t = R.uniform(.6, 1.75), 1.6 + k * 3 + R.choice((-.05, .0)), R.uniform(.035, .05), R.uniform(-.012, .012); x = s * (h - .046); c = R.choice(((.86, .86, .84), (.2, .36, .3), (.24, .3, .5), (.6, .6, .62), (.16, .17, .2)))
                A.quad((x, y, z - w + .02), (x, y, z + w + .02), (x, y + w * 2.6 + t, z + w + .02), (x, y + w * 2.6, z - w + .02), 'ours' if _ == 0 and k % 3 == 0 else 'metal', (.9, .9, .9) if _ == 0 and k % 3 == 0 else c, (-s, 0, 0), flat=True, uv=[(.02, .1), (.1, .1), (.1, .2), (.02, .2)] if _ == 0 and k % 3 == 0 else None)
    # the line that walks us in, a man every few metres, their vans behind them; the tram that waits, the stall that does not
    for s in (-1, 1):
        for k in range(11): A.spot('~guard', s * 6.35, 0, 4 + k * 4.9 + (2.4 if s > 0 else 0), -math.pi / 2 * s, 1, 1, 1)
    A.piece('tram', 7.6, 0, 33, 0, 3.29, 5.28, 13.58)
    A.piece('foodvan', -8.6, 0, 22, 0, 2.17, 2.38, 4.5); A.piece('umbrella', -8.4, 0, 27, 0, 2.9, 2.72, 2.9, lift=2.2)
    A.box(-7.5, -7.44, 1.15, 1.95, 21.0, 23.2, 'glow', (1, .80, .54)); A.quad((-7.44, 2.0, 20.8), (-7.44, 2.0, 23.4), (-6.5, 2.35, 23.4), (-6.5, 2.35, 20.8), 'corrugated', (.8, .78, .74), (0, 1, 0), dens=.6); A.box(-7.45, -7.05, 1.05, 1.1, 20.9, 23.3, 'metal', (.75, .76, .78)); A.box(-7.4, -6.6, 1.98, 2.02, 21.2, 23, 'lamp', (1, .82, .56))
    for z in (26.6, 27.6): A.beam((-8.4, 0, z + .6), (-8.4, 1.05, z + .6), .06, col=(.5, .5, .52)); A.box(-8.75, -8.05, 1.05, 1.1, z + .25, z + .95, 'metal', (.72, .7, .66))
    for z in (21.5, 26.9, 28.2): A.spot('~theirs', -6.9 if z < 25 else -9.3, 0, z, -math.pi / 2 if z < 25 else .6, 1, 1, 1)
    for z, x in ((8, -8.6), (13.4, -8.7), (12, 8.7)): A.piece('van', x, 0, z, 0, 1.84, 1.88, 4.6)
    for x, t in ((-7.2, 0), (6.2, 0)): A.piece('coach', x, 0, L + 5.5, math.pi / 2, 2.87, 2.88, 11.76)
    for s in (-1, 1):
        for k in range(5): A.spot('@tree-b', s * 13.4, .12, 9 + k * 12, R.uniform(0, 3), 7.2, 7.2, 7.2)
    for s in (-1, 1): # flags of the house on the way, high on the lamp posts
        for k in range(5): x = s * 11.7; z = 6 + k * 13; A.cloth((x, 6.6, z + .12), (x, 4.6, z + .12), (x, 4.6, z + .92), (x, 6.6, z + .92), 'theirs', k % 3)
    litter(A, lambda: (R.uniform(-4.4, 4.4), .003, R.uniform(1, 54)), 34, .15)
    # stone fronts of the avenue: tall windows, a cornice, shops shut under them
    ST = ((.72, .71, .7), (.66, .68, .72), (.76, .72, .7), (.6, .61, .64))
    for s in (-1, 1):
        z = 14.0
        while z < L + 10:
            d = R.uniform(12, 17); fl = R.choice((4, 5, 5)); c = R.choice(ST); x = s * 16; xa, xb = sorted((x, s * 27)); H = 4.6 + fl * 3.5
            A.box(xa, xb, 0, H, z, z + d, 'plaster', c, skip='y-' + ('x-' if s > 0 else 'x+'), dens=.55)
            facade(A, z, z + d, 4.2, x, fl, 3.5, -s, c, .4, wide=1.15, tall=2.0, gap=2.5, balcony=.12, axis='z', dens=.7, shutters=.12, plinth=False, deep=.24, top=.4)
            for y, w, t in ((4.4, .35, .3), (H - .5, .6, .5), (4.4 + 3.5, .15, .16)): A.box(*sorted((x, x - s * w)), y, y + t, z, z + d, 'plaster', tuple(min(1, k * 1.08) for k in c), dens=.7)
            n = int(d / 3.4)
            for k in range(n):
                a = z + (k + .5) * d / n; q = x + s * .38; g = d / n / 2; pier = tuple(v * .86 for v in c)
                # a shop set in between two piers: its shutter down, or a lit window over a stall riser
                for u0, u1 in ((a - g, a - 1.25), (a + 1.25, a + g)): A.box(*sorted((x, q)), 0, 3.4, u0, u1, 'concrete', pier, skip='y-' + ('x+' if s > 0 else 'x-'), dens=.8)
                A.box(*sorted((x, q)), 3.4, 4.2, a - g, a + g, 'concrete', pier, skip='x+' if s > 0 else 'x-', dens=.8)
                if R.random() < .55: A.quad((q, 0, a - 1.25), (q, 0, a + 1.25), (q, 3.4, a + 1.25), (q, 3.4, a - 1.25), 'shutter', R.choice(((.5, .53, .58), (.36, .42, .46), (.6, .58, .55))), (-s, 0, 0), dens=.8)
                else:
                    A.box(*sorted((q, q - s * .1)), 0, .6, a - 1.25, a + 1.25, 'concrete', (.42, .42, .45), dens=.8); A.quad((q, .6, a - 1.25), (q, .6, a + 1.25), (q, 3.4, a + 1.25), (q, 3.4, a - 1.25), 'glow', [(.84, .70, .5), (.84, .70, .5), (.6, .5, .38), (.6, .5, .38)], (-s, 0, 0))
                    for u in (a - 1.22, a, a + 1.22): A.box(*sorted((q, q - s * .07)), .6, 3.4, u - .03, u + .03, 'metal', (.2, .22, .25), flat=True)
                    A.box(*sorted((q, q - s * .07)), 2.6, 2.68, a - 1.25, a + 1.25, 'metal', (.2, .22, .25), flat=True)
            if R.random() < .7: # a mansard
                A.quad((x, H, z), (x, H, z + d), (x + s * 2, H + 3, z + d), (x + s * 2, H + 3, z), 'roof', (.42, .44, .5), (-s, 1, 0), dens=.5); A.quad((x + s * 2, H + 3, z), (x + s * 2, H + 3, z + d), (xb if s > 0 else xa, H + 3, z + d), (xb if s > 0 else xa, H + 3, z), 'roof', (.4, .42, .46), (0, 1, 0), dens=.2)
            z += d
        for k in range(5): # street lamps and the wires between them
            z = 6 + k * 13; x = s * 11.7; A.beam((x, 0, z), (x, 7.4, z), .15, col=(.2, .22, .25)); A.beam((x, 7.4, z), (x - s * 1.9, 7.9, z), .08, col=(.2, .22, .25)); A.box(*sorted((x - s * 1.5, x - s * 2.3)), 7.78, 7.88, z - .16, z + .16, 'lamp', (1, .86, .68))
            if s > 0: cable(A, (-11.7, 6.9, z), (11.7, 6.9, z), .5, 8, .03)
    for x in (-7.2, 7.2): cable(A, (x, 6.4, -3), (x, 6.4, L + 8), .2, 6, .03)
    # the ground: a drum of glass and white fins on a plinth, the visitors' gate cut in the plinth
    n = 17; xs = np.linspace(-56, 56, n); zz = lambda x: -1.2 - (x / 56) ** 2 * 14
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        za, zb = zz(a), zz(b); mid = abs(a + b) / 2 < 3.6
        Q = lambda y0, y1, o0, o1, m, c, fc=(0, 0, 1), **k: A.quad((a, y0, za + o0), (b, y0, zb + o0), (b, y1, zb + o1), (a, y1, za + o1), m, c, fc, **k)
        if not mid: Q(0, 4.6, 0, 0, 'concrete', A.tint(.03, (.7, .72, .75)), dens=.9)
        else: Q(3.3, 4.6, 0, 0, 'concrete', (.7, .72, .75), dens=.9)
        if mid:
            u, w = (a, -3.5) if b < .1 else (3.5, b)
            A.quad((u, 0, -1.2), (w, 0, -1.2), (w, 3.3, -1.2), (u, 3.3, -1.2), 'concrete', (.7, .72, .75), (0, 0, 1), dens=.9)
        Q(4.6, 4.6, 0, -2, 'concrete', (.7, .7, .72), (0, 1, 0)); Q(4.9, 9.6, -1.8, -1.8, 'glow', [(.40, .46, .55), (.40, .46, .55), (.70, .77, .88), (.70, .77, .88)] if i % 3 else [(.24, .28, .35), (.24, .28, .35), (.46, .52, .62), (.46, .52, .62)], None); Q(9.6, 10.3, -1.4, -1.4, 'metal', WHITE); Q(10.3, 15.5, -1.8, -1.2, 'glow', [(.26, .32, .42), (.26, .32, .42), (.56, .64, .76), (.56, .64, .76)] if i % 2 else [(.2, .24, .32), (.2, .24, .32), (.42, .48, .58), (.42, .48, .58)], None); Q(15.5, 17.6, -.4, .6, 'metal', WHITE, dens=.6); Q(17.6, 19.6, .6, -7, 'metal', (.7, .72, .76), (0, 1, .3), dens=.3)
        for k in range(4):
            x = a + (b - a) * k / 4; z = zz(x); A.beam((x, 4.6, z - .7), (x, 15.6, z - .2), .16 if k else .34, col=(.85, .87, .9), detail=k in (1, 3)); 
        A.quad((a, 15.4, za + .1), (b, 15.4, zb + .1), (b, 15.55, zb + .1), (a, 15.55, za + .1), 'lamp', (.8, .88, 1), (0, 0, 1))
    G = 3.5
    for s in (-1, 1): A.quad((s * G, 0, -10), (s * G, 0, -1.2), (s * G, 3.3, -1.2), (s * G, 3.3, -10), 'concrete', (.7, .72, .75), (-s, 0, 0))
    # behind the gate the stairs go up, flight after flight
    for i in range(16): A.box(-G, G, 0, .19 * (i + 1), -3 - (i + 1) * .42, -3 - i * .42, 'concrete', A.tint(.03, (.75, .76, .78)), skip='y-x+x-z-', dens=1)
    A.quad((-G, 3.3, -10), (G, 3.3, -10), (G, 3.3, -1.2), (-G, 3.3, -1.2), 'metal', (.8, .8, .82), (0, -1, 0)); A.quad((-G, 0, -9.8), (G, 0, -9.8), (G, 3.3, -9.8), (-G, 3.3, -9.8), 'glow', (.7, .74, .8), (0, 0, 1))
    for z in (-3, -6): A.box(-2.4, 2.4, 3.2, 3.28, z - .1, z + .1, 'lamp', (.95, .97, 1))
    for x in (-2.4, -1.2, 0, 1.2, 2.4): A.box(x - .08, x + .08, 0, 1.05, -1.1, .1, 'metal', (.72, .74, .78), skip='y-', dens=1)
    A.box(-2.6, 2.6, 3.55, 4.35, -1.16, -1.08, 'metal', (.88, .89, .9), dens=1); A.box(-3.2, 3.2, 3.36, 3.44, -1.2, -.9, 'lamp', (.95, .97, 1))
