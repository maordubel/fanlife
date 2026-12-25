"""LIFE · Ussishkin — the building, from plan.json only. Every element names its reference in a comment; the same
references, with VERIFIED / INFERRED / UNKNOWN, are tabled in docs/life/ussishkin/evidence.md.

Atlases (one object and one exported material each):
  envelope  interior walls, floor slab, corridor          (colour x AO + normal)
  roof      interior roof underside and purlins           (colour x AO + normal)
  stands    concrete terraces and stairs                  (colour x AO)
  steel     every red member, parapets, red cloths, rails (white x AO: tinted by the skin at run time)
  fixtures  lamps, doors, speakers, boxes, white frames   (colour x AO)
  exterior  the street and river fronts, lean-to, roof    (colour x AO + normal)
  glass     backboards, S2's screens, S1's partition      (no texture, transparent)
  window    the bright strips seen from inside            (no texture, lit by the hour)
  billboard the front's billboard face                    (no texture, the skin's picture at run time)
"""
import math
from common import Acc, SH, ST, FX, HALL, PLAN

ATLASES = ['envelope', 'roof', 'stands', 'steel', 'fixtures', 'exterior', 'glass', 'window', 'billboard']
G, E2, E1 = SH['gable'], SH['endE2'], SH['endE1']
VO, VO2, VU = SH['outerV'], SH['outerV2'], SH['upperV']
UPPER, RIDGE, RU = SH['upper'], SH['ridge'], SH['ridgeU']
WHITE, WHITE2, CTOP = SH['white'], SH['whiteE2'], SH['corridorTop']
CUT, STRIP = SH['cut'], SH['strip']
C0, C1 = (CUT['u0'], CUT['v0']), (CUT['u1'], CUT['v1'])
IN, OUT = [tuple(p) for p in SH['e2In']], [tuple(p) for p in SH['e2Out']]
MID = (0, 0)
DV = HALL['doorV']
# the street door's lintel (its leaves are 2.1 high, look/thresholds.ts) and the ceiling of the ways in under E2
LINTEL, WAY = 2.14, 1.95
LOB = PLAN['lobby']


def roof_y(u):
    """the roof's underside along the hall: a very low pitch, its ridge crossing the court near halfway (A 03:27, D 0:28)"""
    span = (E1 - RU) if u > RU else (RU - E2)
    return UPPER + (RIDGE - UPPER) * max(0, 1 - abs(u - RU) / span)


def wall_at(line, v):
    for (ua, va), (ub, vb) in zip(line, line[1:]):
        if v >= vb or (ub, vb) == line[-1]:
            return ua + (ub - ua) * max(0, min(1, (va - v) / (va - vb)))


def row_height(s, r):
    return s.get('base', 0) + (r + 1) * s['rise']


def row_depth(s, r):
    """depth of row r's far edge from the lip"""
    return (r + 1) * s['tread']


def bank_span(s, t):
    a, b = (s['v0'], s['v1']) if s['face'] == 'x0' else (s['u0'], s['u1'])
    sl = s.get('slant', (0, 0)); c = s.get('cut')
    return a + sl[0] * t, min(b + sl[1] * t, c['u'] - c['k'] * t if c else 1e9)


def aisle_rows(s, m):
    n, g = 0, HALL['aisle']
    while n < s['rows']:
        a, b = bank_span(s, row_depth(s, n))
        if m + g > b + .01 or m - g < a - .06:
            break
        n += 1
    return n


def stand_top(s):
    return row_height(s, s['rows'] - 1)


def lamp_at(u, v):
    return FX['lamps']['y']


def build(acc):
    env, roof, stands, steel, fx, ext, glass, win, bill = (acc[k] for k in ATLASES)
    far, end, near = ST
    outline = [(E1, VU), C0, C1, (IN[-1][0], -VU), IN[2], IN[1], (E2, VU)]
    # ---------------- floor and roof follow the hall's true, not rectangular, outline ----------------
    env.quad_to([(u, 0, v) for u, v in outline], (0, 1, 0), 'floor-slab')
    left = [p for p in outline if p[0] <= RU]; right = [p for p in outline if p[0] >= RU]
    roof.quad_to([(u, roof_y(u), v) for u, v in [(RU, VU)] + right + [(RU, -VU)]], (0, -1, 0), 'roof-under')
    roof.quad_to([(u, roof_y(u), v) for u, v in [(RU, -VU)] + left + [(RU, VU)]], (0, -1, 0), 'roof-under')

    def v_range(u):
        """the walls' v at a given u (the oblique corners shorten the purlins)"""
        lo = -VU
        if u > C1[0]:
            lo = C0[1] + (C1[1] - C0[1]) * (C0[0] - u) / (C0[0] - C1[0])
        if u < IN[-1][0]:
            for (ua, va), (ub, vb) in zip(IN, IN[1:]):
                if ub > ua and ua <= u <= ub:
                    lo = va + (vb - va) * (u - ua) / (ub - ua)
        return lo, VU
    n = 25
    for k in range(1, n):   # dark red purlins across the hall, every 1.5 m (D 0:28, A 03:29)
        u = E2 + (E1 - E2) * k / n
        lo, hi = v_range(u)
        roof.box(u - .05, u + .05, roof_y(u) - .24, roof_y(u) - .02, lo, hi, 'purlin', skip=('-v', '+v', '+y'))

    walls(env, win, steel, fx)
    corridor(env, fx, steel, end)
    lobby(env, fx, steel, stands)
    frames(steel)
    for s in ST:
        terraces(s, stands, steel)
    s2_front(steel, glass, fx, far)
    s1_front(steel, glass, fx, near)
    baskets(steel, glass, fx)
    hung(steel, fx)
    e1_wall(fx, steel, env)
    exterior(ext, bill)


def walls(env, win, steel, fx):
    """white below, green ribs above, a bright strip of small panes under the roof (A 03:27-03:57, D 0:28)"""
    def face(a, b, y0, white, strip, pane, frame=False, lit=((0, 1),), rib='green-rib'):
        """`lit`: which stretches of the strip (0..1 from a to b) let the day in; the other panes are grey, some boarded"""
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        if white > y0:
            env.wall(a, b, y0, white, 'white-wall', MID)
        env.wall(a, b, max(y0, white), strip[0], rib, MID)
        top = lambda p: roof_y(p[0]) - .01
        pts = [a, b]
        if (a[0] - RU) * (b[0] - RU) < 0:   # the wall crosses the ridge: its head bends there
            t = (RU - a[0]) / (b[0] - a[0]); m = (RU, a[1] + (b[1] - a[1]) * t); pts = [a, m, b]
        for p, q in zip(pts, pts[1:]):
            env.wall(p, q, strip[1], (top(p), top(q)), rib, MID)
        n = max(1, int(round(ln / pane)))
        P = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        env.wall(a, b, strip[0], strip[1], 'pane-lit' if frame else 'green-rib', MID)
        for t0, t1 in lit:
            win.wall(P(t0), P(t1), strip[0], strip[1], 'window', MID, .02)
        for i in range(n + 1 if lit or frame else 0):   # the mullions; E1's panes have white frames (A 03:37)
            t = min(1 - .06 / ln, max(.06 / ln, i / n)); h = (.07 if frame else .05) / ln
            (fx if frame else env).wall(P(t - h), P(t + h), strip[0], strip[1], 'pad-white' if frame else 'green-rib', MID, .05)
        if frame:
            for y in (strip[0], strip[1]):
                fx.wall(a, b, y - .04, y + .04, 'pad-white', MID, .05)
    S = STRIP
    face((E1, VU), C0, 0, WHITE, S['e1'], 1.15, True, ((0, .6),))
    face(C0, C1, 0, WHITE, S['s2'], 1.5, True, ((.46, 1),))
    face(C1, (IN[-1][0], -VU), 0, 0, S['s2'], 1.5, False, ())   # no light behind the pale bank (A 03:29-03:31)
    face((IN[-1][0], -VU), IN[2], WHITE2, WHITE2, S['e2'], 1.5, rib='green-dark')
    lk = LOB['link']   # its white foot, open where the corridor comes through into the lobby (owner, 25.12.2026)
    for va, vb, y in ((-VU, lk['v0'], 0), (lk['v0'], lk['v1'], WAY), (lk['v1'], IN[2][1], 0)):
        env.wall((wall_at(IN, va), va), (wall_at(IN, vb), vb), y, WHITE2, 'white-wall', MID)
    face(IN[2], IN[1], CTOP, WHITE2, S['e2'], 1.5, rib='green-dark')
    face(IN[1], (E2, VU), CTOP, WHITE2, S['e2'], 1.5, rib='green-dark')
    face((E2, VU), (E1, VU), 0, 0, S['s1'], 1.55)
    # red and dark cloths over E2's strip (A 03:27, 03:55): the building's own red, painted with the steel
    P = lambda v: (wall_at(IN, v), v)
    steel.wall(P(-.3), P(-9.9), 9.2, 9.66, 'steel', MID, .07)
    steel.wall(P(-10.1), P(-16.4), 9.2, 9.66, 'steel', MID, .07)
    fx.wall(P(-17), P(-21), 7.95, 9.1, 'cloth-green', MID, .07)
    fx.wall(P(8.9), P(6.05), 8.95, 9.5, 'fixture-dark', MID, .07)
    fx.wall(P(5.95), P(.3), 8.95, 9.5, 'fixture-dark', MID, .07)
    # the ledge of pale brackets along E2's ribs, and the long board at the top of the white (A 03:55)
    for k in range(9):
        v = 12.5 - k * 2.6
        fx.slab(P(v), P(v - 1.1), 8.05, 8.13, .16, 'pad-white', MID)
    bw = FX['boardWall']
    fx.wall((E2, 13.5), IN[1], bw['y0'], bw['y1'], 'notice', MID, .05)
    fx.wall(IN[1], IN[2], bw['y0'], bw['y1'], 'notice', MID, .05)
    # the pink-red returns where the light comes round S1's back corners (D 0:28, A 03:43): red cloths on both end walls
    steel.wall((E1, VU - .1), (E1, 17.6), 5.6, 9.4, 'steel', MID, .06)
    steel.wall((-15.6, VU - .05), (-15.6, 18.6), 6.4, 9.4, 'steel', (0, 18), .0)
    steel.wall((-15.6, VU - .05), (-15.6, 18.6), 6.4, 9.4, 'steel', (-20, 18), .0)


def corridor(env, fx, steel, end):
    """the passage behind and under E2 (owner, 17.12.2026; D 0:21-0:26: white plaster, dark skirting, glossy red floor)"""
    t = .3; ce = LOB['corridor']
    outer = [(OUT[0][0] + t, 17.4), (OUT[1][0] + t, OUT[1][1]), (wall_at(OUT, ce) + t, ce)]
    inner = [(E2, 17.4), IN[1], IN[2], (wall_at(IN, ce), ce)]
    ring = outer + inner[::-1]
    env.quad_to([(u, .004, v) for u, v in ring], (0, 1, 0), 'corridor-floor')
    env.quad_to([(u, CTOP, v) for u, v in ring], (0, -1, 0), 'corridor')
    ways = sorted(end['aisles']); tun = end['tunnel']
    c = (-22.6, 3)
    doorway = (DV - HALL['door'] / 2, DV + HALL['door'] / 2)
    def run(line, gaps, toward, h):
        cuts = sorted({p[1] for p in line} | {g for gap in gaps for g in gap}, reverse=True)
        at = lambda v: wall_at(line, v)
        for a, b in zip(cuts, cuts[1:]):
            m = (a + b) / 2
            y0 = h if any(g[0] < m < g[1] for g in gaps) else 0
            if y0 < CTOP:
                env.wall((at(a), a), (at(b), b), y0, CTOP, 'corridor', toward)
            if y0 == 0:
                fx.wall((at(a), a), (at(b), b), 0, .16, 'corridor-skirt', toward, .015)
    run(outer, [doorway], c, LINTEL)
    gaps = [(m - tun, m + tun) for m in ways] + [(LOB['link']['v0'], LOB['link']['v1'])]
    run(inner, gaps, c, WAY)
    for q, w in ((outer, inner),):
        env.wall(q[0], w[0], 0, CTOP, 'corridor', c)
        env.wall(q[-1], w[-1], 0, CTOP, 'corridor', c)
    # the ways in under the seats: two plaster walls, a red floor and a ceiling each, red frames round their mouths
    lip = end['u1']
    for m in ways:
        a = wall_at(IN, m)
        for sd in (-1, 1):
            env.wall((wall_at(IN, m + sd * tun), m + sd * tun), (lip, m + sd * tun), 0, WAY, 'corridor', ((a + lip) / 2, m))
            steel.box(lip - .06, lip + .05, 0, 2.0, m + sd * tun - .06, m + sd * tun + .06, 'steel', skip=('-y',))
        a0, a1 = wall_at(IN, m - tun), wall_at(IN, m + tun)   # flush with the corridor: no slit over the mouth, no second floor
        env.quad_to([(a0, WAY, m - tun), (lip, WAY, m - tun), (lip, WAY, m + tun), (a1, WAY, m + tun)], (0, -1, 0), 'corridor')
        env.quad_to([(a0, .004, m - tun), (lip + .05, .004, m - tun), (lip + .05, .004, m + tun), (a1, .004, m + tun)], (0, 1, 0), 'corridor-floor')
        steel.box(lip - .06, lip + .05, 1.93, 2.05, m - tun - .06, m + tun + .06, 'steel')
    # an iron grille and red doors along the corridor (D 0:22, 0:24), the tubes on its ceiling
    for v in (8.2, 4.4, -.6):
        u = wall_at(OUT, v) + t
        fx.wall((u, v + .55), (wall_at(OUT, v - .55) + t, v - .55), 0, 2.1, 'door-red', c, .03)
    for v in (14.8, 7.4, 3.6, -.4, -4.6, -8.2, -12.4):
        u = (wall_at(OUT, v) + wall_at(IN, v)) / 2 + .1
        fx.box(u - .05, u + .05, CTOP - .09, CTOP - .02, v - .62, v + .62, 'tube', skip=('+y',))


def lobby(env, fx, steel, stands):
    """the room under the stand, between E2's end and S2's red flank (owner, 25.12.2026): the corridor's own plaster,
    skirting and red floor, a wide doorway to the court, the counter and its kitchen across the far end"""
    top, roof, fr, side, stub, back = LOB['top'], LOB['roof'], LOB['front'], LOB['side'], LOB['stub'], LOB['back']
    east = lambda v: LOB['seats'] - LOB['flank'] + LOB['slant'] * (LOB['lip'] - v)
    west = lambda v: wall_at(IN, v)
    c = ((west(-15) + east(-15)) / 2, -15)
    ring = [(side, fr), (east(fr), fr), (east(back), back), (west(back), back), (west(stub), stub), (side, stub)]
    env.quad_to([(u, .006, v) for u, v in ring], (0, 1, 0), 'corridor-floor')
    env.quad_to([(u, top, v) for u, v in ring], (0, -1, 0), 'corridor')
    stands.quad_to([(u, roof, v) for u, v in ring], (0, 1, 0), 'concrete-tread')
    d = LOB['door']; tc = LOB['counter']; lk = LOB['link']
    # inside: S2's flank, the back, the turned wall (the hall's own white there: plastered over up to the ceiling), E2's end
    env.wall((east(fr), fr), (east(back), back), 0, top, 'corridor', c)
    env.wall((east(back), back), (west(back), back), 0, top, 'door-white', c)
    env.wall((west(stub), stub), (side, stub), 0, top, 'corridor', c)
    env.wall((side, stub), (side, fr), 0, top, 'corridor', c)
    for a, b in (((east(fr), fr), (east(tc[1]), tc[1])), ((west(tc[1]), tc[1]), (west(lk['v0']), lk['v0'])), ((west(lk['v1']), lk['v1']), (west(stub), stub)), ((west(stub), stub), (side, stub)), ((side, stub), (side, fr))):
        fx.wall(a, b, 0, .16, 'corridor-skirt', c, .015)
        steel.wall(a, b, 1.06, 1.13, 'steel', c, .012)   # the painted line at a child's height, as in the corridor
    # the wall to the court, 14 cm thick, its doorway and the red frame round it
    for v, seen, paint in ((fr, MID, 'white-wall'), (fr - .14, c, 'corridor')):
        hi = roof if seen is MID else top
        env.wall((side, v), (d['u0'], v), 0, hi, paint, seen); env.wall((d['u1'], v), (east(fr), v), 0, hi, paint, seen)
        env.wall((d['u0'], v), (d['u1'], v), d['h'], hi, paint, seen)
    steel.box(d['u0'] - .09, d['u0'] + .05, 0, d['h'], fr - .2, fr + .06, 'steel', skip=('-y',)); steel.box(d['u1'] - .05, d['u1'] + .09, 0, d['h'], fr - .2, fr + .06, 'steel', skip=('-y',))
    steel.box(d['u0'] - .09, d['u1'] + .09, d['h'] - .05, d['h'] + .09, fr - .2, fr + .06, 'steel')
    fx.wall((side, fr), (d['u0'] - .09, fr), 0, .2, 'corridor-skirt', MID, .015); fx.wall((d['u1'] + .09, fr), (east(fr), fr), 0, .2, 'corridor-skirt', MID, .015)
    # its head: a red band, and the rail round the roof over it
    steel.box(side, east(fr) + .02, roof - .22, roof + .03, fr - .02, fr + .05, 'steel')
    for y in (roof + .42, roof + .8):
        steel.beam((side, y, fr - .05), (east(fr), y, fr - .05), .05, .05, 'steel')
    for k in range(5):
        u = side + (east(fr) - side) * k / 4
        steel.beam((u, roof, fr - .05), (u, roof + .8, fr - .05), .045, .045, 'steel')
    # the way through the turned wall, framed both sides
    for v in (lk['v0'], lk['v1']):
        s = 1 if v == lk['v1'] else -1
        for seen in (MID, (-23, -14)):
            steel.slab((west(v), v), (west(v + s * .12), v + s * .12), 0, WAY + .1, .05, 'steel', seen)
    for seen in (MID, (-23, -14)):
        steel.slab((west(lk['v0']), lk['v0']), (west(lk['v1']), lk['v1']), WAY, WAY + .1, .05, 'steel', seen)
    # the tubes, the pipe along S2's flank
    for v in (-12.2, -15, -19.6):
        u = (west(min(v, stub)) + east(v)) / 2 + (.5 if v > stub else 0)
        fx.box(u - .62, u + .62, top - .1, top - .02, v - .05, v + .05, 'tube', skip=('+y',))
    fx.beam((east(fr) - .12, top - .16, fr - .2), (east(back) - .12, top - .16, back), .09, .09, 'fixture-grey')
    kiosk(fx, steel, west, east, tc, back, top)


def kiosk(fx, steel, west, east, tc, back, top):
    """the hamburger counter: a red front with a steel shelf, the hatch over it, the griddle under its hood, the fryer, the
    fridge with its glass door, the shelf of cups. Everything is ours: no maker's name"""
    f, b = tc; a0, a1 = west(f) + .06, east(b) - .05; c = ((a0 + a1) / 2, -14)
    steel.box(a0, a1, .12, .98, b + .06, f, 'steel', skip=('-y', '+y')); fx.box(a0 + .02, a1 - .02, 0, .12, b + .1, f - .05, 'fixture-dark', skip=('-y', '+y'))
    fx.box(a0 - .02, a1, .98, 1.03, b, f + .1, 'fixture-grey')
    n = 7
    for k in range(n):   # white slats on the front
        u = a0 + (a1 - a0) * (k + .5) / n
        fx.box(u - .15, u + .15, .26, .84, f, f + .02, 'pad-white', skip=('-v',))
    # the hatch: its head with room for the board, two posts
    fx.box(a0, a1, 2.18, top, f - .1, f, 'fixture-dark', skip=('+y',)); steel.box(a0, a1, 2.12, 2.18, f - .14, f + .06, 'steel')
    for u in (a0 + .05, a1 - .05):
        steel.box(u - .04, u + .04, 1.03, 2.12, f - .1, f - .02, 'steel', skip=('-y', '+y'))
    # the kitchen along the back wall
    w0, w1 = west(back + .7) + .1, east(back) - .06; q = back + .02
    fx.box(w0, w0 + 1.02, 0, .9, q, q + .62, 'fixture-grey', skip=('-y', '-v')); fx.box(w0 + .04, w0 + .98, .9, .94, q + .06, q + .58, 'fixture-dark')   # the griddle
    for i in range(3):
        for j in range(2):
            fx.cone(w0 + .22 + i * .28, q + .2 + j * .22, .94, .965, .075, .07, 'patty', 8, (False, True))
    fx.box(w0 - .02, w0 + 1.06, 1.72, 2.1, q, q + .66, 'fixture-grey'); fx.box(w0 + .34, w0 + .7, 2.1, top, q, q + .34, 'fixture-grey', skip=('+y', '-y'))   # its hood
    fx.box(w0 + 1.08, w0 + 1.62, 0, .92, q, q + .6, 'pad-white', skip=('-y', '-v')); fx.box(w0 + 1.14, w0 + 1.56, .92, .98, q + .1, q + .5, 'fixture-dark')   # the fryer
    fx.box(w1 - .74, w1, 0, 1.92, q, q + .62, 'pad-white', skip=('-y', '-v')); fx.box(w1 - .67, w1 - .07, .3, 1.62, q + .62, q + .635, 'glass-dark', skip=('-v',)); steel.box(w1 - .74, w1, 1.68, 1.92, q + .62, q + .65, 'steel', skip=('-v',))
    for k, y in enumerate((.55, .9, 1.25)):   # the bottles behind its glass
        for i in range(5):
            fx.box(w1 - .62 + i * .115, w1 - .55 + i * .115, y, y + .2, q + .636, q + .65, ('steel-dull', 'pad-white')[(i + k) % 2], skip=('-v',))
    # on the counter: three trays of hamburgers, the till, a tower of cups
    y = 1.03; v = (f + b) / 2 + .1
    for i in range(3):
        u = a0 + .95 + i * .3
        if i == 0:
            fx.box(u - .16, u + .76, y, y + .02, v - .15, v + .17, 'fixture-dark', skip=('-y',))
        fx.cone(u, v, y + .02, y + .05, .068, .075, 'bun', 10); fx.cone(u, v, y + .05, y + .075, .08, .08, 'patty', 10); fx.cone(u, v, y + .075, y + .088, .09, .086, 'lettuce', 10, (True, True))
        fx.cone(u, v, y + .088, y + .115, .08, .072, 'bun', 10); fx.cone(u, v, y + .115, y + .142, .072, .03, 'bun', 10, (False, True))
    fx.box(a1 - .62, a1 - .28, y, y + .18, v - .16, v + .14, 'fixture-grey', skip=('-y',)); fx.box(a1 - .58, a1 - .32, y + .18, y + .32, v - .02, v + .02, 'fixture-dark')
    for k in range(5):
        fx.cone(a0 + .3, v, y + k * .05, y + k * .05 + .1, .036, .045, 'pad-white', 8, (False, True))


def frames(steel):
    """four red portal frames spanning the hall's LENGTH: tapered columns, deep rafters rising a little to the ridge
    (A 03:27-03:57 and D 0:28, planes and columns solved together)"""
    for f in SH['frames']:
        v, a, b = f['v'], f['u0'], f['u1']
        for u, s in ((a, 1), (b, -1)):
            top = roof_y(u) - .25
            tap = .42 if not (u == b and v != -16.8) else .12
            # the column widens toward the knee (A 03:31, the one standing in S2)
            pr = [(u - s * .2, 0), (u + s * .2, 0), (u + s * (.2 + tap), top - .75), (u + s * (.2 + tap), top), (u - s * .2, top)]
            prism(steel, pr, v, .15)
            steel.box(u - .26, u + .26, 0, .03, v - .26, v + .26, 'steel', skip=('-y',))
        ups = [(u, roof_y(u) - .2) for u in (a, RU, b)]
        knee = lambda u: roof_y(u) - 1.12
        lows = [(a, knee(a)), (RU, roof_y(RU) - .82), (b, knee(b))]
        for i in (0, 1):   # the web
            pr = [lows[i], lows[i + 1], ups[i + 1], ups[i]]
            prism(steel, pr, v, .05)
            steel.beam((lows[i][0], lows[i][1], v), (lows[i + 1][0], lows[i + 1][1], v), .3, .06, 'steel')
            steel.beam((ups[i][0], ups[i][1], v), (ups[i + 1][0], ups[i + 1][1], v), .3, .05, 'steel')
    # E1's lighter posts and the thin one on the oblique wall (A 03:35), the band behind S2's top row (A 03:31)
    steel.box(E1 - .3, E1 - .02, 0, UPPER - .1, 16.2, 16.45, 'steel', skip=('-y', '+u'))
    steel.box(13.46, 13.66, 0, 9.3, -10.02, -9.82, 'steel', skip=('-y',))
    steel.box(-11.4, .9, 7.02, 7.55, -21.0, -20.82, 'steel')


def prism(acc, pts, v, half):
    """a plate given by its (u, y) outline, `half` thick either side of the plane v"""
    c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    for s in (-1, 1):
        acc.quad_to([(u, y, v + s * half) for u, y in pts], (0, 0, s), 'steel')
    for (ua, ya), (ub, yb) in zip(pts, pts[1:] + pts[:1]):
        m = ((ua + ub) / 2 - c[0], (ya + yb) / 2 - c[1])
        n = (yb - ya, ua - ub)
        if n[0] * m[0] + n[1] * m[1] < 0:
            n = (-n[0], -n[1])
        acc.quad_to([(ua, ya, v - half), (ub, yb, v - half), (ub, yb, v + half), (ua, ya, v + half)], (n[0], n[1], 0), 'steel')


def terraces(s, stands, steel):
    """one bank, row by row to its own slanted ends; its stairs; the broad red parapets on the ends (A 03:27, 03:33, 03:51)"""
    face, rows, sid = s['face'], s['rows'], s['id']
    gap = HALL['aisle']
    if face == 'z':
        W = lambda a, y, d: (a, y, s['v1'] - d)
        fwd, side = (0, 0, 1), lambda k: (k, 0, 0)
    elif face == 'near':
        W = lambda a, y, d: (a, y, s['v0'] + d)
        fwd, side = (0, 0, -1), lambda k: (k, 0, 0)
    else:
        W = lambda a, y, d: (s['u1'] - d, y, a)
        fwd, side = (1, 0, 0), lambda k: (0, 0, k)
    q = lambda pts, n, paint: stands.quad_to([W(*p) for p in pts], n, paint)
    climb = {m: aisle_rows(s, m) for m in s['aisles']} if face != 'x0' else {}
    frm = s.get('from')
    ph, pd = 0.0, 0.0
    for r in range(rows):
        h, d = row_height(s, r), row_depth(s, r)
        d0 = d - s['tread']
        a0, a1 = bank_span(s, d)
        p0, p1 = bank_span(s, pd)
        if frm:
            a0 = p0 = frm[r]
        base = 0 if r == 0 and not s.get('base', 0) > 1 else ph
        if r == 0 and s.get('base', 0) > 1:   # E2's platform: a dark red front with the ways in through it (A 03:27)
            ways = sorted(s['aisles']); t = s['tunnel']
            edges = [s['v0']] + [x for m in ways for x in (m - t, m + t)] + [s['v1']]
            for i in range(0, len(edges), 2):
                a, b = edges[i], edges[i + 1]   # grey behind the boards, red where it shows beside them (A 03:28, B 00:00)
                for x0, x1, o, pp in ((a, min(b, -7.2), steel, 'steel'), (max(a, -7.2), b, stands, 'concrete-riser')):
                    if x1 - x0 > .01:
                        o.quad_to([W(x0, 0, 0), W(x1, 0, 0), W(x1, h, 0), W(x0, h, 0)], fwd, pp)
            for m in ways:
                steel.quad_to([W(m - t, 1.95, 0), W(m + t, 1.95, 0), W(m + t, h, 0), W(m - t, h, 0)], fwd, 'steel')
            steel.beam(W(s['v0'], h + .75, .05), W(s['v1'], h + .75, .05), .05, .05, 'steel')
            for k in range(14):
                x = s['v0'] + (s['v1'] - s['v0']) * k / 13
                steel.beam(W(x, h, .05), W(x, h + .75, .05), .04, .04, 'steel')
        else:
            q([(p0, base, pd), (p1, base, pd), (p1, h, pd), (p0, h, pd)], fwd, 'concrete-riser')
        q([(p0, h, pd), (p1, h, pd), (a1, h, d), (a0, h, d)], (0, 1, 0), 'concrete-tread')
        if frm and r + 1 < rows and frm[r + 1] > frm[r]:   # where a back row stops, the wall behind closes the step
            pass
        for m, n in climb.items():
            if r >= n:
                continue
            paint = 'aisle-light' if sid == 'far' else 'aisle-tread'
            q([(m - gap, h + .004, pd), (m + gap, h + .004, pd), (m + gap, h + .004, d), (m - gap, h + .004, d)], (0, 1, 0), paint)
            q([(m - gap, base, pd - .004), (m + gap, base, pd - .004), (m + gap, h, pd - .004), (m - gap, h, pd - .004)], fwd, paint)
            hh, half = ph + (h - ph) / 2, s['tread'] / 2
            if r > 0:   # the half step
                q([(m - gap, hh, pd - half), (m + gap, hh, pd - half), (m + gap, hh, pd), (m - gap, hh, pd)], (0, 1, 0), paint)
                q([(m - gap, ph, pd - half), (m + gap, ph, pd - half), (m + gap, hh, pd - half), (m - gap, hh, pd - half)], fwd, paint)
            if sid == 'far':   # S2's two red and white stairs: the half step's face red, the row's own pale (A 03:31, B 00:00)
                y0, dd = (ph, pd - half) if r > 0 else (base, pd)
                y1 = hh if r > 0 else h
                steel.quad_to([W(m - gap, y0, dd - .008), W(m + gap, y0, dd - .008), W(m + gap, y1, dd - .008), W(m - gap, y1, dd - .008)], fwd, 'steel')
        ph, pd = h, d
    top, depth = ph, pd
    if face == 'x0':
        a = s['v1']   # E2's end by S1: the platform's side, stepped, and its rail
        prof = [(0, 0)]
        pd = 0
        for r in range(rows):
            h, d = row_height(s, r), row_depth(s, r); prof += [(pd, h), (d, h)]; pd = d
        prof += [(pd, 0)]
        steel.quad_to([W(a, y, d) for d, y in prof], side(1), 'steel')
        steel.quad_to([W(s['v0'], y, d) for d, y in [(0, 0), (0, row_height(s, 0)), (row_depth(s, 0), row_height(s, 0)), (row_depth(s, 0), 0)]], side(-1), 'steel')
        for m in s.get('stairs', []):   # the pale stair among the seats (A 03:55)
            for r in range(rows):
                h, d1 = row_height(s, r), row_depth(s, r)
                stands.quad_to([W(m - .5, h + .005, d1 - s['tread']), W(m + .5, h + .005, d1 - s['tread']), W(m + .5, h + .005, d1), W(m - .5, h + .005, d1)], (0, 1, 0), 'aisle-light')
        return
    # the ends: a red side down to the floor and a broad sloped red parapet that follows the slant
    ts = [0]
    c = s.get('cut')
    if c:
        ts.append((c['u'] - s['u1']) / c['k'])
    ts.append(depth)
    y_at = lambda t: 1.0 + (top + .62 - 1.0) * t / depth
    for e, out in ((0, -1), (1, 1)):
        w = .8 if sid == 'far' else (.95 if e else .5)
        pts = ts if e else [0, depth]
        for t0, t1 in zip(pts, pts[1:]):
            a, b = bank_span(s, t0)[e], bank_span(s, t1)[e]
            y0, y1 = y_at(t0), y_at(t1)
            A = lambda x, y, t: W(x, y, t)
            steel.quad_to([A(a, y0, t0), A(b, y1, t1), A(b + out * w, y1, t1), A(a + out * w, y0, t0)], (0, 1, 0), 'steel')           # the broad top
            steel.quad_to([A(a + out * w, 0, t0), A(b + out * w, 0, t1), A(b + out * w, y1, t1), A(a + out * w, y0, t0)], side(out), 'steel')  # the outer side
            steel.quad_to([A(a, max(0, y0 - 1.6), t0), A(b, max(0, y1 - 1.6), t1), A(b, y1, t1), A(a, y0, t0)], side(-out), 'steel')   # the side to the seats
        a = bank_span(s, 0)[e]
        steel.quad_to([W(a, 0, 0), W(a + out * w, 0, 0), W(a + out * w, y_at(0), 0), W(a, y_at(0), 0)], fwd, 'steel')
        if sid == 'near' and e:   # the tube rail on E1's parapet (A 00:49, D 0:30)
            b = bank_span(s, depth)[1]
            steel.beam(W(a + .85, y_at(0) + .42, 0), W(b + .85, y_at(depth) + .42, depth), .05, .05, 'steel')
            for k in range(8):
                t = depth * k / 7; x = bank_span(s, t)[1] + .85
                steel.beam(W(x, y_at(t), t), W(x, y_at(t) + .42, t), .04, .04, 'steel')


def s2_front(steel, glass, fx, far):
    """the one leaning perspex screen that shields the players' bench, open at the two stairs (owner, 25.12.2026; A 01:37,
    A 03:28-03:35); the scorers' red desk with its side table and box; the red legs of the long boards on either hand"""
    sc = FX['screenS2']; gap = HALL['aisle']; v, hw, hm = sc['v'], sc['wall'], sc['mid']; hi = sc['high']
    lean = lambda y: v - .045 + sc['lean'] * (y - hm)
    edges = [sc['u0']] + [x for m in sorted(far['aisles']) for x in (m - gap, m + gap)] + [sc['u1']]
    for i in range(0, len(edges), 2):
        a, b = edges[i], edges[i + 1]
        steel.box(a, b, 0, hw, v - .08, v, 'steel', skip=('-y',))
        steel.box(a, b, hw, hw + .035, v - .1, v + .02, 'steel')
        n = max(1, int(round((b - a) / sc['pane'])))
        for k in range(n + 1):
            u = a + (b - a) * k / n
            steel.box(u - .014, u + .014, hw, hm, v - .06, v - .03, 'steel', skip=('-y',))
        steel.box(a, b, hm, hm + .04, v - .07, v - .02, 'steel')
        glass.quad_to([(a, hw, v - .045), (b, hw, v - .045), (b, hm, v - .045), (a, hm, v - .045)], (0, 0, 1), 'glass')
        cuts = [a] + [x for x in (hi['u0'], hi['u1']) if a < x < b] + [b]   # the leaning tier, taller in the middle
        for p, q in zip(cuts, cuts[1:]):
            tall = hi['u0'] <= (p + q) / 2 <= hi['u1']; top = hi['top'] if tall else sc['top']
            glass.quad_to([(p, hm, lean(hm)), (q, hm, lean(hm)), (q, top, lean(top)), (p, top, lean(top))], (0, .4, 1), 'glass')
            steel.beam((p, top, lean(top)), (q, top, lean(top)), .045, .045, 'steel')
            n = max(1, int(round((q - p) / sc['upper'])))
            for k in range(n + 1):
                u = p + (q - p) * k / n
                steel.beam((u, hm, lean(hm)), (u, top, lean(top)), .035, .035, 'steel')
            if tall:   # its first pane keeps the lower tier's rail
                steel.beam((p, sc['top'], lean(sc['top'])), (p + (q - p) / n, sc['top'], lean(sc['top'])), .03, .03, 'steel')
    e = sc['end']
    steel.box(e['u0'], e['u1'], 0, e['h'], v - .02, v + .06, 'steel', skip=('-y',))
    # the desk (A 03:31): a red box off the floor on black feet, its top a hand wider; the low table; the tall red box
    d = FX['desk']; v0, v1 = d['v0'], d['v1']
    for t in (d, FX['side']):
        steel.box(t['u0'], t['u1'], .12, t['h'], v0 + .06, v1, 'steel')
        steel.box(t['u0'] - .02, t['u1'] + .02, t['h'], t['h'] + .04, v0, v1 + .05, 'steel')
        for u in (t['u0'] + .08, t['u1'] - .08):
            for w in (v0 + .12, v1 - .08):
                fx.box(u - .03, u + .03, 0, .12, w - .03, w + .03, 'fixture-dark', skip=('-y',))
    t = FX['redBox']
    steel.box(t['u0'], t['u1'], .03, t['h'], v0 + .04, v1, 'steel')
    for b in PLAN['s2Boards']:   # the long boards' red legs and rails; their faces are the skin's
        w = b['v'] - .03
        steel.box(b['u0'] - .03, b['u1'] + .03, b['y0'] - .06, b['y0'], w - .04, w + .04, 'steel')
        steel.box(b['u0'] - .03, b['u1'] + .03, b['y1'], b['y1'] + .035, w - .03, w + .03, 'steel')
        fx.box(b['u0'], b['u1'], b['y0'], b['y1'], w - .01, w + .01, 'pad-white')
        for k in range(5):
            u = b['u0'] + (b['u1'] - b['u0']) * k / 4
            steel.beam((u, 0, w - .02), (u, b['y1'], w - .02), .05, .05, 'steel'); steel.beam((u, .02, w - .3), (u, b['y0'], w - .02), .04, .04, 'steel')
    fx.cone(11.3, -9.0, 0, .62, .2, .25, 'fixture-dark', 12, (False, True))   # a black bin (A 03:33)


def s1_front(steel, glass, fx, near):
    """S1's low board, the glass partition up its middle stair, and the players' corner by E1 (A 03:43-03:51, D 0:30)"""
    b = FX['boardsS1']
    fx.box(b['u0'], b['u1'], .02, b['h'], b['v'] - .02, b['v'] + .08, 'fixture-grey', skip=('-y',))
    k = 0
    while b['u0'] + k * 2.32 < b['u1']:   # its props
        u = b['u0'] + .2 + k * 2.32
        steel.beam((u, .02, b['v'] + .6), (u, b['h'] - .1, b['v'] + .1), .04, .04, 'steel'); k += 1
    # red tube rail on the front row's foot (A 00:49)
    for a, c in ((-13.9, -6.5), (-5.2, 2.15), (3.45, 11.1), (12.4, 13.6)):
        steel.beam((a, 1.35, near['v0'] - .04), (c, 1.35, near['v0'] - .04), .055, .055, 'steel')
        n = max(1, int((c - a) / 1.8))
        for i in range(n + 1):
            u = a + (c - a) * i / n
            steel.beam((u, 0, near['v0'] - .04), (u, 1.35, near['v0'] - .04), .045, .045, 'steel')
    up = -5.19   # the glass partition beside the middle stair (A 03:49-03:53)
    v0, v1 = near['v0'] - .3, 18.3
    y = lambda v: .66 + .455 * max(0, (v - near['v0']) / near['tread'])
    glass.quad_to([(up, .3, v0), (up, y(v1), v1), (up, y(v1) + 2.0, v1), (up, 1.95, v0)], (-1, 0, 0), 'glass')
    n = 6
    for i in range(n + 1):
        v = v0 + (v1 - v0) * i / n
        lo, hi = .3 + (y(v1) - .3) * i / n, 1.95 + (y(v1) + 2.0 - 1.95) * i / n
        fx.box(up - .02, up + .02, lo, hi, v - .02, v + .02, 'fixture-grey')
    fx.beam((up, 1.95, v0), (up, y(v1) + 2.0, v1), .04, .04, 'fixture-grey')
    # the players' way in at E1's corner: a doorway behind a white curtain, a dark board above it, the pale cloth that
    # hangs from the parapet, red handrails, a white chair and the blue bin (A 03:41-03:43, D 0:30)
    fx.box(E1 - .06, E1, 0, 2.55, 10.05, 11.6, 'fixture-dark', skip=('+u', '-y'))
    for a, c in ((9.85, 10.2), (11.42, 11.75)):
        for i in range(3):
            w = (c - a) / 3
            fx.box(E1 - .16 - .05 * (i % 2), E1 - .07, .05, 2.6, a + i * w, a + (i + 1) * w, 'curtain', skip=('+u', '-y'))
    fx.box(E1 - .2, E1 - .06, 2.35, 2.75, 9.85, 11.75, 'curtain', skip=('+u',))
    fx.box(E1 - .3, E1 - .2, 2.85, 4.35, 9.95, 11.5, 'fixture-dark')
    cloth = [(13.95 + .26 * t + .5, .35 + 2.55 * (i / 6) ** 1.6, 11.2 + t) for i, t in enumerate([k * 1.1 for k in range(7)])]
    for (u0, y0, v0_), (u1, y1, v1_) in zip(cloth, cloth[1:]):
        fx.quad_to([(u0, y0, v0_), (u1, y1, v1_), (u1 + .1, y1 + 2.0, v1_), (u0 + .1, y0 + 1.35, v0_)], (1, 0, -.3), 'curtain')
    for y0 in (.55, 1.0):
        steel.beam((13.6, y0, 9.35), (13.6, y0, 10.85), .05, .05, 'steel')
        steel.beam((13.6, y0, 9.35), (14.9, y0, 9.35), .05, .05, 'steel')
    for u, v in ((13.6, 9.35), (13.6, 10.1), (14.25, 9.35), (14.9, 9.35)):
        steel.beam((u, 0, v), (u, 1.0, v), .05, .05, 'steel')
    fx.cone(12.9, 9.9, 0, .78, .24, .29, 'bin-blue', 14, (False, False)); fx.cone(12.9, 9.9, .78, 1.02, .31, .12, 'bin-blue', 14, (True, True))
    chair(fx, 16.6, 9.75)


def chair(fx, u, v):
    """a white plastic garden chair with its back to E1 (D 0:30)"""
    p = 'pad-white'
    fx.box(u - .22, u + .2, .41, .45, v - .22, v + .22, p)
    for du in (-.2, .17):
        for dv in (-.2, .2):
            fx.beam((u + du * 1.15, 0, v + dv * 1.15), (u + du, .42, v + dv), .045, .045, p)
    for k in range(5):
        dv = -.17 + k * .085
        fx.beam((u + .2, .45, v + dv), (u + .3, .84, v + dv), .045, .02, p)
    fx.beam((u + .305, .85, v - .22), (u + .305, .85, v + .22), .05, .06, p)
    for s in (-1, 1):
        fx.beam((u - .2, .62, v + s * .24), (u + .24, .64, v + s * .24), .05, .03, p)
        fx.beam((u - .2, .42, v + s * .23), (u - .2, .62, v + s * .24), .04, .04, p)


def baskets(steel, glass, fx):
    """E1: off its column on red arms, the column's foot in a white pad (A 03:39-03:41). E2: off the frame's column on white
    arms (A 01:37, 03:55, B 00:00), a red brace below (C 06:30). Traced separately, not mirrored."""
    bd = FX['board']
    for rim in FX['rims']:
        s = 1 if rim['u'] > 0 else -1
        x = rim['u'] + s * .375
        y0, y1, w = bd['bottom'], bd['bottom'] + bd['h'], bd['w'] / 2
        glass.quad_to([(x, y0, -w), (x, y0, w), (x, y1, w), (x, y1, -w)], (-s, 0, 0), 'glass')
        for v in (-w, w):
            fx.box(x - .03, x + .03, y0, y1, v - .035, v + .035, 'pad-white')
        for y in (y0, y1):
            fx.box(x - .03, x + .03, y - .035, y + .035, -w, w, 'pad-white')
        fx.box(x - s * .02 - .04, x - s * .02 + .04, y0 - .06, y0 + .1, -w, w, 'bin-blue')   # the pad on the lower edge
        fx.box(x - .03, x + .03, y1 + .2, y1 + .26, -.62, .62, 'pad-white')   # the light frame above it (A 03:55)
        for v in (-.62, .62):
            fx.box(x - .02, x + .02, y1, y1 + .24, v - .02, v + .02, 'pad-white')
        if rim['mount'] == 'wall':
            post = E1 - .3
            fx.box(post - .32, post + .1, 0, 2.3, -.3, .3, 'pad-white', skip=('-y',))
            fx.box(post - .26, post, 2.3, 2.75, -.2, .2, 'fixture-dark')
            a = steel
        else:
            post = SH['frames'][2]['u0'] + .15
            a = fx
            for v in (-.5, .5):
                steel.beam((post, 1.9, v * .3), (x - .1, y0 + .05, v), .07, .07, 'steel')
        paint = 'steel' if a is steel else 'pad-white'
        for v in (-.55, .55):
            a.beam((post, 3.15, v * .4), (x + s * .04, 3.15, v), .08, .1, paint)
            a.beam((post, 4.5, v * .4), (x + s * .04, 3.8, v), .08, .1, paint)
            a.beam((post, 3.15, v * .4), (x + s * .04, 3.8, v), .05, .06, paint)
        a.beam((x + s * .06, 3.15, -.55), (x + s * .06, 3.15, .55), .07, .07, paint)
        a.beam((x + s * .06, 3.8, -.55), (x + s * .06, 3.8, .55), .07, .07, paint)
        a.beam((x + s * 1.6, 3.15, -.42), (x + s * 1.6, 3.15, .42), .06, .06, paint)


def hung(steel, fx):
    """what hangs from the roof: bell lamps on rods, the loudspeakers (D 0:28, A 02:00, B 00:00)"""
    L = FX['lamps']; y = L['y']
    for u in L['u']:
        for v in L['v']:
            if v < -9 and (u < -11 or u > 9.5):
                continue
            fx.beam((u, y + .62, v), (u, roof_y(u) - .1, v), .03, .03, 'fixture-dark')
            fx.cone(u, v, y + .36, y + .62, .1, .07, 'fixture-grey', 8, (False, True))
            fx.cone(u, v, y, y + .36, .25, .1, 'fixture-grey', 12)
    for u, v, t in ((.3, -5.9, .5), (-6.1, -.55, .3), (-9.2, 8.75, .2), (4.9, 8.75, -.2)):
        yy = roof_y(u) - 1.95
        fx.box(u - .28, u + .28, yy, yy + .75, v - .25, v + .25, 'fixture-dark')
        fx.box(u - .02, u + .02, yy + .75, roof_y(u) - .2, v - .02, v + .02, 'fixture-dark', skip=('-y', '+y'))
    for f in SH['frames'][1:]:   # speakers and a floodlight at the columns' heads (A 03:39, 03:55)
        for u, s in ((f['u0'], 1), (f['u1'], -1)):
            fx.box(u + s * .2 - .16, u + s * .2 + .16, 7.05, 7.5, f['v'] - .3, f['v'] + .3, 'fixture-dark')
            fx.box(u + s * .2 - .14, u + s * .2 + .14, 6.2, 6.55, f['v'] - .2, f['v'] + .2, 'fixture-dark')


def e1_wall(fx, steel, env):
    """E1, the solid wall, thing by thing as A 03:37-03:43 passes it; no sponsor's mark, only the planes"""
    c = (0, 0)
    def w(v0, v1, y0, y1, d, paint, a=fx):
        a.box(E1 - d, E1 - .001, y0, y1, v0, v1, paint, skip=('+u',))
    w(-4.1, -1.4, 0, 2.75, .05, 'door-white'); w(-2.78, -2.72, 0, 2.75, .07, 'fixture-grey')
    w(-4.2, -1.3, 2.75, 2.83, .09, 'pad-white')
    w(-3.04, -1.76, 2.92, 3.0, .12, 'tube')
    w(6.5, 8.8, 0, 2.5, .05, 'door-blue'); w(7.62, 7.68, 0, 2.5, .08, 'pad-white')
    for a, b in ((6.7, 7.5), (7.8, 8.6)):
        w(a, b, 1.02, 1.08, .14, 'pad-white')
        for v in (a, b):
            w(v - .03, v + .03, .92, 1.16, .15, 'pad-white')
    w(7.1, 8.7, 2.67, 2.75, .12, 'tube')
    w(6.25, 6.85, 2.3, 3.0, .42, 'fixture-dark')
    w(1.3, 3.5, 2.7, 4.26, .04, 'fixture-dark')            # the dark panel over the red one
    w(-6.6, 9.2, 2.7, 2.73, .06, 'fixture-grey')           # the conduit
    b = FX['boardE1']                                      # E1's own board's box; its face is the skin's
    fx.box(b['u'] - .16, E1, b['y'] - b['h'] / 2, b['y'] + b['h'] / 2, b['v'] - b['w'] / 2, b['v'] + b['w'] / 2, 'fixture-dark', skip=('+u',))
    w(-3.6, -2.95, 3.2, 4.25, .03, 'notice'); w(-2.75, -1.85, 3.35, 4.2, .03, 'notice')
    for v in (-5.92, -5.5):                                # the red ladder and the cabinet by the corner
        steel.beam((E1 - .12, .05, v), (E1 - .12, 2.15, v), .05, .05, 'steel')
    for k in range(6):
        steel.beam((E1 - .12, .35 + k * .33, -5.92), (E1 - .12, .35 + k * .33, -5.5), .04, .04, 'steel')
    steel.box(E1 - .4, E1, .1, 1.1, -6.45, -6.05, 'steel', skip=('+u',))
    # the round fan and the shield-shaped nets on the columns by the banks (A 03:43, 03:55)
    for u, v, s in ((E1 - .5, 9.3, -1), (SH['frames'][3]['u0'] + .3, 9.3, 1)):
        for r0, r1 in ((.38, .42), (.2, .22)):
            n = 18
            for k in range(n):
                a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
                P = lambda r, t: (u, 5.35 + r * math.sin(t), v + r * math.cos(t))
                fx.quad_to([P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1)], (s, 0, 0), 'pad-white')
        for k in range(6):
            t = math.pi * k / 6
            fx.beam((u, 5.35 - .4 * math.sin(t), v - .4 * math.cos(t)), (u, 5.35 + .4 * math.sin(t), v + .4 * math.cos(t)), .012, .02, 'pad-white')
        fx.box(u - .1, u + .1, 5.25, 5.45, v - .1, v + .1, 'fixture-dark')
    # the oblique wall (A 03:35): a pale notice high on the ribs, a small red one below, two rows of boards at its foot
    P = lambda t: (C0[0] + (C1[0] - C0[0]) * t, C0[1] + (C1[1] - C0[1]) * t)
    fx.wall(P(.335), P(.467), 5.05, 7.85, 'notice', c, .05)
    fx.wall(P(.27), P(.335), 5.05, 7.85, 'pad-white', c, .05)
    fx.wall(P(.335), P(.467), 5.05, 5.3, 'corridor-floor', c, .06)
    steel.wall(P(.37), P(.48), 3.3, 4.0, 'steel', c, .05)
    fx.wall(P(.03), P(.2), 3.5, 4.3, 'notice', c, .05)
    for y in (.08, .52):
        fx.wall(P(.03), P(.235), y, y + .4, 'pad-white', c, .3); fx.wall(P(.025), P(.24), y - .05, y, 'fixture-dark', c, .29)


def exterior(ext, bill):
    """The street front and the long flank are D 0:19-0:20 and A 00:14-00:18: a green ribbed top, a recessed row of small
    panes, a pale lean-to roof stepping down to a green fascia and a beige wall in bays; the front's billboard on struts, a
    blue sign over the recessed red doors. The river front is A 00:07-00:10: an obtuse corner with two tiers of boards on
    both its faces. Unseen: E1's own outside (UNKNOWN, plain)."""
    X = SH['lean']; WALL, FAS, TOP, EAVE, RID = X['wall'], X['fascia'], X['top'], X['eaves'], X['ridge']
    q1, q2, q3 = OUT
    U1 = E1 + .3
    d0, d1 = (U1, C0[1] - .3), (C1[0] + .45, -VO2)
    away = lambda a, b: ((a[0] + b[0]) / 2 * 3, (a[1] + b[1]) / 2 * 3)
    ry = lambda u: EAVE + (RID - EAVE) * max(0, 1 - abs(u - RU) / ((U1 - RU) if u > RU else (RU - G)))
    vi = VU + .35
    # ---- the front on the street ----
    f = lambda v0, v1, y0, y1, paint, off=0.0: ext.wall((G, v0), (G, v1), y0, y1, paint, (G - 9, v0), off)
    dw = HALL['door'] / 2; r0, r1 = 9.05, 18.6
    f(q2[1], r0, 0, WALL, 'gable-white'); f(r1, VO, 0, WALL, 'gable-white'); f(r0, r1, 3.25, WALL, 'gable-white')
    ext.box(G + .02, G + .9, 0, 3.2, 14.2, r1 - .2, 'fixture-dark', skip=('-u',))   # the open bay under the sign (D 0:19)
    f(r0, DV - dw, 0, 3.25, 'door-red'); f(DV + dw, 14.2, 0, 3.25, 'door-red'); f(r1 - .2, r1, 0, 3.25, 'door-red'); f(DV - dw, DV + dw, LINTEL, 3.25, 'door-red')
    for s in (-1, 1):   # the doorway's own depth, from the street's face to the corridor's
        ext.quad_to([(G, 0, DV + s * dw), (G + .3, 0, DV + s * dw), (G + .3, LINTEL, DV + s * dw), (G, LINTEL, DV + s * dw)], (0, 0, -s), 'door-red')
    ext.quad_to([(G, LINTEL, DV - dw), (G + .3, LINTEL, DV - dw), (G + .3, LINTEL, DV + dw), (G, LINTEL, DV + dw)], (0, -1, 0), 'door-red')
    for v in (DV + dw + .1, 13.0, 14.2, r1 - .1):
        ext.box(G - .1, G, 0, 3.25, v - .07, v + .07, 'door-red', skip=('+u', '-y'))
    for v in (r0, r1):
        ext.box(G - .22, G, 0, 3.4, v - .16, v + .16, 'door-red', skip=('+u', '-y'))
    for v in (12.4, 13.6):
        ext.box(G - .06, G, 1.1, 1.3, v - .1, v + .1, 'fixture-dark', skip=('+u',))
    ext.box(G - .32, G, 3.3, 4.55, r0 - .3, r1 + .2, 'sign-blue', skip=('+u',))
    for a, b in ((6.55, 7.6), (7.75, 8.75)):
        f(a, b, .05, 2.7, 'shutter', .03)
    f(q2[1], vi, WALL, EAVE - 1.15, 'green-rib-ext'); f(q2[1], vi, EAVE - 1.15, EAVE, 'green-rib-ext', .06)
    f(q2[1] + .5, 14.4, 8.35, 9.4, 'ad-ink', .08); f(14.4, 16.2, 8.35, 9.4, 'ad-light', .1); f(16.2, vi - .4, 8.35, 9.4, 'ad-slate', .08)
    # the lean-to's end on the front: green cheek over the white wall
    ext.quad_to([(G, WALL, vi), (G, WALL, VO), (G, FAS, VO), (G, TOP, vi)], (-1, 0, 0), 'green-rib-ext')
    # the billboard on its struts over the doors, leaning a little off the wall, its catwalk and the long pale pipe (D 0:19)
    b0, b1, y0, y1 = 7.0, 19.9, 5.05, 9.55
    ext.box(G - 1.35, G - 1.2, y0 - .12, y1 + .12, b0 - .12, b1 + .12, 'billboard-frame')
    bill.quad_to([(G - 1.37, y0, b0), (G - 1.37, y0, b1), (G - 1.37, y1, b1), (G - 1.37, y1, b0)], (-1, 0, 0), 'skin-billboard')
    ext.box(G - 1.75, G, y0 - .3, y0 - .18, b0 - .3, b1 + .3, 'billboard-frame')
    n = 8
    for k in range(n + 1):
        v = b0 + (b1 - b0) * k / n
        ext.beam((G - 1.7, y0 - .2, v), (G - .02, y0 - 1.3, v), .07, .07, 'billboard-frame')
        ext.beam((G - 1.72, y0 - .2, v), (G - 1.72, y0 + .75, v), .04, .04, 'billboard-frame')
    ext.beam((G - 1.72, y0 + .75, b0 - .3), (G - 1.72, y0 + .75, b1 + .3), .04, .04, 'billboard-frame')
    ext.beam((G - 1.5, .05, 21.9), (G - 1.3, 6.3, 20.2), .16, .16, 'gable-white')
    ext.beam((G - .8, 3.2, q2[1] - .3), (G - .9, 10.6, q2[1] - .5), .2, .3, 'billboard-frame')   # the mast at its far end
    # ---- the long flank behind S1 ----
    g = lambda u0, u1, y0, y1, paint, off=0.0, v=VO: ext.wall((u0, v), (u1, v), y0, y1, paint, (u0, v + 9), off)
    g(G, U1, 0, WALL, 'pale-render')
    n = 8
    for k in range(n + 1):
        u = G + .15 + (U1 - G - .3) * k / n
        ext.box(u - .16, u + .16, 0, WALL, VO, VO + .09, 'pilaster', skip=('-v', '-y'))
        if k % 2:
            ext.box(u + .2, u + .3, 0, FAS - .1, VO + .02, VO + .12, 'billboard-frame', skip=('-v', '-y'))
    g(G, U1, WALL, FAS, 'green-rib-ext', .12)
    ext.quad_to([(G - .15, FAS, VO + .14), (U1, FAS, VO + .14), (U1, TOP, vi), (G - .15, TOP, vi)], (0, 1, .3), 'roof-pale-ext')
    s0, s1 = STRIP['s1']
    g(G, U1, TOP, s0, 'green-rib-ext', 0, vi)
    n = 30
    for k in range(n):   # the row of small panes, pale and dark in turn, behind green posts
        a, b = G + (U1 - G) * k / n, G + (U1 - G) * (k + 1) / n
        g(a, a + .28, s0, s1, 'green-rib-ext', 0, vi); g(a + .28, b, s0, s1, 'pane-grey' if k % 3 == 1 else 'glass-dark', -.1, vi)
    for a, b in ((G - .1, RU), (RU, U1)):   # the ribbed band above it bends at the ridge
        ext.quad_to([(a, s1, vi + .12), (b, s1, vi + .12), (b, ry(b), vi + .12), (a, ry(a), vi + .12)], (0, 0, 1), 'green-rib-ext')
        ext.quad_to([(a, s1, vi + .12), (b, s1, vi + .12), (b, s1, vi - .1), (a, s1, vi - .1)], (0, -1, 0), 'green-rib-ext')
    g(-20.9, -14.7, 3.45, 4.75, 'ad-light', .1)   # a white board over four dark posters, then the red doors (D 0:19)
    for k in range(4):
        g(-20.9 + k * 1.56, -20.9 + k * 1.56 + 1.48, 1.55, 3.4, 'poster-frame', .1)
    for u in (-12.6, 12.4):
        ext.box(u - .95, u + .95, 0, 2.7, VO, VO + .05, 'door-red', skip=('-v', '-y')); ext.box(u - .03, u + .03, 0, 2.7, VO, VO + .08, 'billboard-frame', skip=('-v', '-y'))
    ext.box(-2.6, -1.2, 2.3, 3.1, VO, VO + .08, 'sign-blue', skip=('-v',))
    # ---- the river side: two faces round an obtuse corner, two tiers of boards on both (A 00:07-00:10) ----
    def river(a, b, cols, tiers=True):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); o = away(a, b)
        ext.wall(a, b, 0, 4.3, 'pale-render', o); ext.wall(a, b, 4.3, (ry(a[0]), ry(b[0])), 'green-rib-ext', o)
        P = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        if not tiers:
            return
        for k, (lo, hi) in enumerate(cols):
            t0, t1 = k / len(cols) + .06 / L, (k + 1) / len(cols) - .06 / L
            ext.wall(P(t0), P(t1), 4.5, 7.6, lo, o, .22); ext.wall(P(t0), P(t1), 7.68, 9.75, hi, o, .22)
        ext.slab(P(0), P(1), 4.36, 4.46, .3, 'billboard-frame', o)
        for k in range(5):   # shuttered bays in the wall below
            ext.wall(P(.08 + k * .185), P(.08 + k * .185 + .1), 0, 2.7, 'shutter', o, .02)
    river(q2, q3, [('ad-slate', 'ad-light'), ('ad-light', 'ad-light'), ('ad-light', 'ad-ink')])
    river(q3, d1, [('ad-light', 'ad-ink'), ('ad-ink', 'ad-slate'), ('ad-slate', 'ad-light')])
    river(d1, d0, [], False)
    o = away(d1, d0)
    P = lambda t: (d1[0] + (d0[0] - d1[0]) * t, d1[1] + (d0[1] - d1[1]) * t)
    ext.wall(P(.04), P(.3), 5.2, 8.2, 'ad-light', o, .2); ext.wall(P(.31), P(.5), 5.4, 8.4, 'ad-slate', o, .2)
    # ---- E1's outside: plain ----
    ext.wall(d0, (U1, VO), 0, WALL, 'pale-render', (U1 + 9, 0)); ext.wall(d0, (U1, vi), WALL, EAVE, 'green-rib-ext', (U1 + 9, 0))
    ext.quad_to([(U1, WALL, vi), (U1, WALL, VO), (U1, FAS, VO), (U1, TOP, vi)], (1, 0, 0), 'green-rib-ext')
    # ---- the roof: two very low slopes, the ridge across the court ----
    e = .2
    ext.quad_to([(u, ry(u) + .03, v) for u, v in [(RU, vi + e), (G - e, vi + e), (q2[0] - e, q2[1]), (q3[0] - e, q3[1] - e), (RU, -VO2 - e)]], (0, 1, 0), 'green-roof-ext')
    ext.quad_to([(u, ry(u) + .03, v) for u, v in [(RU, -VO2 - e), (d1[0], d1[1] - e), (d0[0] + e, d0[1]), (U1 + e, vi + e), (RU, vi + e)]], (0, 1, 0), 'green-roof-ext')
    ext.box(G - .28, G - .05, EAVE - .02, EAVE + .1, q2[1] - .1, vi + .2, 'green-roof-ext')
