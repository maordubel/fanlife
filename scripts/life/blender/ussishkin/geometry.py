"""LIFE · Ussishkin — the graybox, from plan.json only. Every element names its reference in a comment; the same
references, with VERIFIED / INFERRED / UNKNOWN, are tabled in docs/life/ussishkin/evidence.md.

Atlases (one object and one exported material each):
  envelope  interior walls, floor slab, corridor          (colour x AO + normal)
  roof      interior roof underside and purlins           (colour x AO + normal)
  stands    concrete terraces, aisles, stand end walls    (colour x AO)
  steel     every red-steel member, rails, front walls    (white x AO: tinted by the skin at run time)
  fixtures  lamps, boards' boxes, doors, speakers         (colour x AO)
  exterior  pale walls, green skirt, upper walls, roof, gables, doors, sign and billboard frames (colour x AO + normal)
  glass     backboards, S2's screen, S1's partition       (no texture, transparent)
  window    the clerestory strip seen from inside         (no texture, lit by the hour)
  billboard the gable's billboard face                    (no texture, the skin's picture at run time)
"""
import math
from common import Acc, SH, ST, FX, HALL

ATLASES = ['envelope', 'roof', 'stands', 'steel', 'fixtures', 'exterior', 'glass', 'window', 'billboard']
G, E2, E1 = SH['gable'], SH['endE2'], SH['endE1']
VO, VU = SH['outerV'], SH['upperV']
PALE, SKIRT, UPPER, RIDGE = SH['pale'], SH['skirt'], SH['upper'], SH['ridge']
CL0, CL1 = SH['clerestory']
WHITE, CTOP = SH['white'], SH['corridorTop']
T = 0.22  # wall thickness


def roof_y(v):
    """the roof's underside height across the hall: the upper walls' top to the ridge (A 03:27-03:57: a low pitch)"""
    return UPPER + (RIDGE - UPPER) * (1 - abs(v) / VU)


def row_height(s, r):
    L = s.get('landing')
    if L and r >= L['after']:
        return L['after'] * s['rise'] + (r + 1 - L['after']) * L['rise']
    return (r + 1) * s['rise']


def row_depth(s, r):
    """depth of row r's far edge from the lip"""
    L = s.get('landing')
    return (r + 1) * s['tread'] + (L['depth'] if L and r >= L['after'] else 0)


def stand_top(s):
    return row_height(s, s['rows'] - 1)


def build(acc):
    env, roof, stands, steel, fx, ext, glass, win, bill = (acc[k] for k in ATLASES)
    far, end, near = ST

    # ---------------- floor slab and the corridor behind E2 (owner, 17.12.2026) ----------------
    env.quad((E2, 0, VU), (E1, 0, VU), (E1, 0, -VU), (E2, 0, -VU), 'floor-slab')            # faces up (+y)
    env.quad((G + T, 0, VU), (E2, 0, VU), (E2, 0, -VU), (G + T, 0, -VU), 'corridor')        # corridor floor
    env.quad((G + T, CTOP, -VU), (E2, CTOP, -VU), (E2, CTOP, VU), (G + T, CTOP, VU), 'corridor')  # its ceiling, faces down
    # E2's interior end wall above the corridor, its back to the gable: white to WHITE, green ribs above (B 00:00: white with boards)
    tun = end['tunnel']
    def endwall(u, face, y0):
        sgn = 1 if face > 0 else -1  # face +1: looks toward +u
        def q(v0, v1, a, b, paint):
            if sgn > 0:
                env.quad((u, a, v1), (u, a, v0), (u, b, v0), (u, b, v1), paint)
            else:
                env.quad((u, a, v0), (u, a, v1), (u, b, v1), (u, b, v0), paint)
        q(-VU, VU, y0, WHITE, 'white-wall'); q(-VU, VU, WHITE, CL0, 'green-rib'); q(-VU, VU, CL1, roof_y(0) - 0.01, 'green-rib')
        # clerestory: small panes with mullions (A 03:37: small high openings on E1)
        n = 18
        for i in range(n):
            v0 = -VU + (2 * VU) * i / n; v1 = -VU + (2 * VU) * (i + 1) / n
            q(v0, v0 + 0.2, CL0, CL1, 'green-rib')
            if sgn > 0:
                win.quad((u + 0.03, CL0 + .05, v1 - .04), (u + 0.03, CL0 + .05, v0 + .2), (u + 0.03, CL1 - .05, v0 + .2), (u + 0.03, CL1 - .05, v1 - .04), 'window')
            else:
                win.quad((u - 0.03, CL0 + .05, v0 + .2), (u - 0.03, CL0 + .05, v1 - .04), (u - 0.03, CL1 - .05, v1 - .04), (u - 0.03, CL1 - .05, v0 + .2), 'window')
        # the gable triangle above the upper walls' top
        if sgn > 0:
            env.poly([(u, UPPER, VU), (u, UPPER, -VU), (u, RIDGE - .01, 0)], 'green-rib')
        else:
            env.poly([(u, UPPER, -VU), (u, UPPER, VU), (u, RIDGE - .01, 0)], 'green-rib')
    endwall(E2, +1, CTOP)   # E2's end wall, seen from the court (+u side)
    endwall(E1, -1, 0)      # E1, the solid wall without a stand (A 03:37-03:41)
    # the corridor's wall facing the court under E2's top row, open at the way in (owner, 17.12.2026)
    for a, b in ((-VU, -tun), (tun, VU)):
        env.quad((E2, 0, b), (E2, 0, a), (E2, CTOP, a), (E2, CTOP, b), 'corridor')
    # E1's white wall: horizontal joints and two white doors (A 03:37-03:41)
    for v in (-10.6, 10.2):
        fx.box(E1 - 0.06, E1, 0, 2.35, v - 0.9, v + 0.9, 'door-white', skip=('-y', '+u'))
    fx.box(E1 - 0.12, E1, 2.4, 2.5, -10.6 - 1.0, -10.6 + 1.0, 'fixture-grey', skip=('+u',))

    # ---------------- the long upper walls (green ribs) standing on the banks' backs ----------------
    for s, sgn in ((far, -1), (near, +1)):
        v = sgn * VU
        def lq(u0, u1, a, b, paint):
            if sgn < 0:   # S2 wall (−v), looks toward +v
                env.quad((u0, a, v), (u1, a, v), (u1, b, v), (u0, b, v), paint)
            else:
                env.quad((u1, a, v), (u0, a, v), (u0, b, v), (u1, b, v), paint)
        lq(E2, E1, 0, CL0, 'green-rib')
        lq(E2, E1, CL1, UPPER, 'green-rib')
        bays = 26
        for i in range(bays):
            u0 = E2 + (E1 - E2) * i / bays; u1 = E2 + (E1 - E2) * (i + 1) / bays
            if sgn < 0:
                win.quad((u0 + .2, CL0 + .05, v + .03), (u1 - .04, CL0 + .05, v + .03), (u1 - .04, CL1 - .05, v + .03), (u0 + .2, CL1 - .05, v + .03), 'window')
            else:
                win.quad((u1 - .04, CL0 + .05, v - .03), (u0 + .2, CL0 + .05, v - .03), (u0 + .2, CL1 - .05, v - .03), (u1 - .04, CL1 - .05, v - .03), 'window')
            lq(u0, u0 + 0.2, CL0, CL1, 'green-rib')
    # S2 (−v) stops short of E1: the corner beyond it is white wall to WHITE, green above (A 03:33-03:37)
    u0 = far['u1']
    env.quad((u0, 0, -VU + 0.01), (E1, 0, -VU + 0.01), (E1, WHITE, -VU + 0.01), (u0, WHITE, -VU + 0.01), 'white-wall')

    # ---------------- the roof's underside: pale panels on purlins, both slopes (A 00:45, 03:27-03:57) ----------------
    for sgn in (-1, 1):
        a, b = sgn * VU, 0
        if sgn < 0:
            roof.quad((E2, roof_y(a), a), (E2, roof_y(b), b), (E1, roof_y(b), b), (E1, roof_y(a), a), 'roof-under')
        else:
            roof.quad((E1, roof_y(a), a), (E1, roof_y(b), b), (E2, roof_y(b), b), (E2, roof_y(a), a), 'roof-under')
        for k in range(1, 12):
            v = sgn * VU * k / 12
            roof.box(E2, E1, roof_y(v) - 0.2, roof_y(v) - 0.02, v - 0.05, v + 0.05, 'purlin', skip=('-u', '+u', '+y'))
    # the corridor's slab edge and the kiosk/toilet partitions are drawn by the game (skin-free props)

    # ---------------- red steel: portal frames, end columns, rafters (A 03:27-03:57; C 20:30) ----------------
    for u in SH['frames']:
        for sgn in (-1, 1):
            vc = sgn * (VU - 0.18)
            steel.box(u - 0.14, u + 0.14, 0, UPPER - 0.3, vc - 0.16, vc + 0.16, 'steel', skip=('-y',))
            # the rafter: an I-beam's depth from the wall's top to the ridge, under the roof
            steel.beam((u, UPPER - 0.55, vc), (u, RIDGE - 0.55, 0), 0.22, 0.62, 'steel')
            # the haunch where the rafter meets the column
            steel.beam((u, UPPER - 1.6, vc), (u, UPPER - 0.4, sgn * (VU - 2.0)), 0.18, 0.22, 'steel')
    for v in (-VU + .2, -6.0, 6.0, VU - .2):   # E1's posts (A 03:37-03:41), E2's (B 00:00)
        steel.box(E1 - 0.36, E1 - 0.08, 0, UPPER, v - 0.14, v + 0.14, 'steel', skip=('-y', '+u'))
        steel.box(E2 + 0.08, E2 + 0.36, CTOP, UPPER, v - 0.14, v + 0.14, 'steel', skip=('-y', '-u'))
    # the bands along the upper walls under the clerestory (the darker horizontal line in A 00:45)
    for sgn in (-1, 1):
        steel.box(E2, E1, CL0 - 0.24, CL0 - 0.02, sgn * (VU - 0.12) - 0.08, sgn * (VU - 0.12) + 0.08, 'steel', skip=('-u', '+u'))

    # ---------------- the banks: concrete terraces with their own pitch (A 03:27-03:57, A 00:45) ----------------
    for s in ST:
        terraces(s, stands, steel)

    # ---------------- courtside: S1's boards' frame, E2's boards' frame, S2's divided transparent screen ----------------
    b = FX['boardsS1']
    steel.box(b['u0'], b['u1'], 0, b['h'], b['v'] - 0.06, b['v'] + 0.02, 'steel', skip=('-y', '-u', '+u'))
    b = FX['boardsE2']
    for a, c in ((b['v0'], -tun), (tun, b['v1'])):
        steel.box(b['u'] - 0.02, b['u'] + 0.06, 0, b['h'], a, c, 'steel', skip=('-y',))
    sc = FX['screenS2']
    n = int(round((sc['u1'] - sc['u0']) / sc['panel']))
    for i in range(n + 1):
        u = sc['u0'] + (sc['u1'] - sc['u0']) * i / n
        steel.box(u - 0.03, u + 0.03, 0, sc['h'] + .05, sc['v'] - 0.03, sc['v'] + 0.03, 'steel', skip=('-y',))
    steel.box(sc['u0'], sc['u1'], sc['h'], sc['h'] + 0.06, sc['v'] - 0.04, sc['v'] + 0.04, 'steel', skip=('-u', '+u'))
    steel.box(sc['u0'], sc['u1'], 0.0, 0.12, sc['v'] - 0.04, sc['v'] + 0.04, 'steel', skip=('-y', '-u', '+u'))
    for sgn in (1, -1):  # the screen, both faces
        if sgn > 0:
            glass.quad((sc['u0'], .12, sc['v']), (sc['u1'], .12, sc['v']), (sc['u1'], sc['h'], sc['v']), (sc['u0'], sc['h'], sc['v']), 'glass')
        else:
            glass.quad((sc['u1'], .12, sc['v']), (sc['u0'], .12, sc['v']), (sc['u0'], sc['h'], sc['v']), (sc['u1'], sc['h'], sc['v']), 'glass')
    # S1's glass partition up the bank near E2 (A 03:49-03:53), double-sided
    up = -12.6
    glass.poly([(up, 0.05, near['v0']), (up, stand_top(near) + 0.05, near['v1'] - 0.4), (up, stand_top(near) + 1.1, near['v1'] - 0.4), (up, 1.0, near['v0'])], 'glass')

    # ---------------- the baskets, traced separately (A 03:37-03:41 E1; C 06:30, 12:30 E2) ----------------
    baskets(steel, glass, fx)

    # ---------------- lamps under the roof (A 02:00, C 20:30) and the boards' boxes ----------------
    L = FX['lamps']
    for u in L['u']:
        for v in L['v']:
            y = roof_y(v) - L['drop']
            steel.box(u - 0.02, u + 0.02, y + 0.3, roof_y(v) - 0.15, v - 0.02, v + 0.02, 'steel', skip=('-y', '+y'))
            fx.box(u - 0.38, u + 0.38, y, y + 0.32, v - 0.38, v + 0.38, 'fixture-grey')
    c = FX['clock']
    fx.box(c['u'] - c['w'] / 2, c['u'] + c['w'] / 2, c['y'] - c['h'] / 2, c['y'] + c['h'] / 2, c['v'] - c['w'] / 2, c['v'] + c['w'] / 2, 'fixture-dark')
    for du in (-1.52, 1.52):
        steel.box(c['u'] + du - 0.03, c['u'] + du + 0.03, c['y'] + c['h'] / 2, roof_y(0) - 0.2, -0.03, 0.03, 'steel', skip=('-y', '+y'))
    bS1 = FX['boardB']
    fx.box(bS1['u'] - bS1['w'] / 2, bS1['u'] + bS1['w'] / 2, bS1['y'] - bS1['h'] / 2, bS1['y'] + bS1['h'] / 2, bS1['v'] - 0.35, bS1['v'] + 0.05, 'fixture-dark')
    for du in (-1.6, 1.6):
        steel.box(bS1['u'] + du - .03, bS1['u'] + du + .03, bS1['y'] + bS1['h'] / 2, roof_y(bS1['v']) - .2, bS1['v'] - .18, bS1['v'] - .12, 'steel', skip=('-y', '+y'))
    bE1 = FX['boardE1']
    fx.box(bE1['u'] - 0.2, E1, bE1['y'] - bE1['h'] / 2, bE1['y'] + bE1['h'] / 2, bE1['v'] - bE1['w'] / 2, bE1['v'] + bE1['w'] / 2, 'fixture-dark', skip=('+u',))
    for v in (-9.5, 9.5):  # speakers on the E1 wall (A 03:39)
        fx.box(E1 - 0.45, E1, 2.6, 3.2, v - 0.22, v + 0.22, 'fixture-dark', skip=('+u',))

    exterior(ext, bill)


def terraces(s, stands, steel):
    """one bank: risers and treads row by row, aisle steps darker, its two end walls with the red diagonal edge on top"""
    face = s['face']
    rows = s['rows']
    tunnel = s.get('tunnel')
    gap = HALL['aisle']
    # local frame: a along the bank (u for long banks, v for E2), d from the lip toward the back
    if face == 'z':
        lip, back, a0, a1 = s['v1'], s['v0'], s['u0'], s['u1']
        W = lambda a, y, d: (a, y, lip - d)
    elif face == 'near':
        lip, back, a0, a1 = s['v0'], s['v1'], s['u0'], s['u1']
        W = lambda a, y, d: (a, y, lip + d)
    else:
        lip, back, a0, a1 = s['u1'], s['u0'], s['v0'], s['v1']
        W = lambda a, y, d: (lip - d, y, a)
    flip = face in ('near',)  # winding: which way is 'outward' along a for the riser faces

    def q(p0, p1, p2, p3, paint):
        # give four corners in (a, y, d); winding chosen so risers look toward the lip and treads up
        pts = [W(*p) for p in (p0, p1, p2, p3)]
        if face == 'near' or face == 'x0':
            pts = pts[::-1]
        stands.quad(*pts, paint)

    spans = [(a0, a1)]
    if tunnel:
        m = s['aisles'][0]
        spans = [(a0, m - tunnel), (m + tunnel, a1)]
    aisles = [] if tunnel else sorted(s['aisles'])
    prev_h, prev_d = 0.0, 0.0
    for r in range(rows):
        h, d = row_height(s, r), row_depth(s, r)
        d_start = d - s['tread']
        L = s.get('landing')
        if L and r == L['after']:
            # the cross-aisle landing: a flat strip at the lower flight's top, with a red rail (A 01:35 foreground rail)
            for (b0, b1) in spans:
                q((b0, prev_h, prev_d), (b1, prev_h, prev_d), (b1, prev_h, d_start), (b0, prev_h, d_start), 'concrete-tread')
                steel.beam(W(b0, prev_h + 0.95, prev_d + 0.05), W(b1, prev_h + 0.95, prev_d + 0.05), 0.05, 0.05, 'steel')
                for k in range(int((b1 - b0) / 2.4) + 1):
                    a = b0 + k * 2.4
                    steel.beam(W(a, prev_h, prev_d + 0.05), W(a, prev_h + 0.95, prev_d + 0.05), 0.04, 0.04, 'steel')
            prev_d = d_start
        for (b0, b1) in spans:
            q((b0, prev_h, prev_d), (b1, prev_h, prev_d), (b1, h, prev_d), (b0, h, prev_d), 'concrete-riser')   # riser
            q((b0, h, prev_d), (b1, h, prev_d), (b1, h, d), (b0, h, d), 'concrete-tread')                       # tread
            q((b0, h + 0.002, prev_d), (b1, h + 0.002, prev_d), (b1, h + 0.002, prev_d + 0.06), (b0, h + 0.002, prev_d + 0.06), 'nosing')
        for m in aisles:  # the dark stair runner and its half step (A 03:45-03:51: dark stair aisle)
            q((m - gap, h + 0.004, prev_d), (m + gap, h + 0.004, prev_d), (m + gap, h + 0.004, d), (m - gap, h + 0.004, d), 'aisle-tread')
            hh = prev_h + (h - prev_h) / 2
            mid = prev_d - s['tread'] / 2 if r > 0 else prev_d
            if r > 0:
                q((m - gap, hh, mid), (m + gap, hh, mid), (m + gap, hh, prev_d), (m - gap, hh, prev_d), 'aisle-tread')
            for sd in (-1, 1):  # the aisle's handrail posts (A 00:45: red rails)
                if r % 2 == 0:
                    steel.beam(W(m + sd * (gap + 0.03), h, prev_d + s['tread'] / 2), W(m + sd * (gap + 0.03), h + 0.85, prev_d + s['tread'] / 2), 0.035, 0.035, 'steel')
        prev_h, prev_d = h, d
    top, depth = prev_h, prev_d
    for m in aisles:
        for sd in (-1, 1):
            steel.beam(W(m + sd * (gap + 0.03), row_height(s, 0) + 0.85, 0.3), W(m + sd * (gap + 0.03), top + 0.85, depth - 0.3), 0.04, 0.04, 'steel')
    # the back of the top row up to the upper wall is the wall itself; the front lip's low wall (A 03:29: red low wall on S2)
    if s['id'] == 'far':
        steel.box(a0, a1, 0, 0.9, lip - 0.12, lip, 'steel', skip=('-y', '-u', '+u'))
    # the two end walls of the bank: the step profile, and the broad red diagonal on top (A 03:27, 03:41, 03:51)
    for a, out in ((a0, -1), (a1, +1)):
        prof = [(0, 0)]
        ph = 0.0
        for r in range(rows):
            h, d = row_height(s, r), row_depth(s, r)
            prof += [(ph, d - s['tread'] if not (s.get('landing') and r == s['landing']['after']) else d - s['tread']), (h, d - s['tread'])]
            ph = h
        prof += [(top, depth), (0, depth)]
        pts = [W(a, y, d) for (y, d) in prof]
        # orient the end wall outward (toward `out` along a)
        pts_use = pts if (out > 0) != (face in ('near',)) else pts[::-1]
        if face == 'x0':
            pts_use = pts[::-1] if out > 0 else pts
        stands.poly(pts_use, 'stand-end')
        steel.beam(W(a, 0.55, 0.0), W(a, top + 0.55, depth), 0.32, 0.5, 'steel')
        steel.beam(W(a, top + 0.55, depth), W(a, top + 1.1, depth), 0.32, 0.32, 'steel')
    if tunnel:  # the way in's two side walls under E2 (concrete), and its lintel band in steel
        m = s['aisles'][0]
        for sd in (-1, 1):
            a = m + sd * tunnel
            pts = [W(a, 0, 0), W(a, 0, depth), W(a, top, depth), W(a, row_height(s, 0), 0)]
            stands.poly(pts if sd < 0 else pts[::-1], 'stand-end')


def baskets(steel, glass, fx):
    """E1: the backboard off the end wall on a red post with arms and a diagonal brace (A 03:37-03:41).
    E2: the backboard on a red frame hung from the roof steel and braced back to the boards (C 06:30, 12:30). INFERRED."""
    bd = FX['board']
    for rim in FX['rims']:
        s = 1 if rim['u'] > 0 else -1
        x = rim['u'] + s * 0.375             # the board's face
        y0, y1 = bd['bottom'], bd['bottom'] + bd['h']
        glass.quad((x, y0, -bd['w'] / 2), (x, y0, bd['w'] / 2), (x, y1, bd['w'] / 2), (x, y1, -bd['w'] / 2), 'glass')  # drawn double-sided
        # the board's frame (fixture grey) and the rim's mount
        for v in (-bd['w'] / 2, bd['w'] / 2):
            fx.box(x - .03, x + .03, y0, y1, v - .03, v + .03, 'fixture-grey')
        for y in (y0, y1):
            fx.box(x - .03, x + .03, y - .03, y + .03, -bd['w'] / 2, bd['w'] / 2, 'fixture-grey')
        if rim['mount'] == 'wall':
            post = E1 - 0.55
            steel.box(post - .14, post + .14, 0, 4.7, -0.16, 0.16, 'steel', skip=('-y',))
            for v in (-0.5, 0.5):
                steel.beam((post, 3.1, v), (x + .05, 3.1, v), 0.08, 0.1, 'steel')
                steel.beam((post, 4.55, v), (x + .05, 3.75, v), 0.08, 0.1, 'steel')
            fx.box(post - 0.55, post - 0.15, 0, 2.0, -0.45, 0.45, 'fixture-grey')  # the post's padding
        else:
            top = roof_y(0) - 0.6
            for v in (-0.55, 0.55):
                steel.beam((x - .05, y1 + .2, v), (x - 1.9, top, v), 0.1, 0.12, 'steel')
                steel.beam((x - .05, y0 + .1, v), (x - 1.9, top, v), 0.08, 0.1, 'steel')
                steel.beam((x - .05, y0 + .1, v), (FX['boardsE2']['u'] - .3, 0.0, v * 2.2), 0.08, 0.1, 'steel')
            steel.beam((x - 1.9, top, -0.55), (x - 1.9, top, 0.55), 0.1, 0.12, 'steel')


def exterior(ext, bill):
    """A 00:14-00:18 (the +v flank and the E2 gable: pale lower wall, green sloped skirt, green ribbed upper wall with
    the row of small high windows, the low roof), A 00:08 (a long flank with large advertising panels: assigned to the −v flank behind S2,
    UNKNOWN). The E1 elevation and the roof plan are not in any reference: neutral provisional geometry."""
    o = 0.25
    gx0, gx1 = G, E1 + o
    # the gable outline (both ends): pale wall, skirt, upper wall, roof
    prof = [(-VO, 0), (VO, 0), (VO, PALE), (VU, SKIRT), (VU, UPPER), (0, RIDGE + .25), (-VU, UPPER), (-VU, SKIRT), (-VO, PALE)]
    # E2 gable faces -u (toward the street) with its white lower face and the door zone (A 00:14-00:17)
    ext.poly([(gx0, y, v) for (v, y) in prof][::-1], 'gable-white')
    ext.poly([(gx1, y, v) for (v, y) in prof], 'pale-render')
    for sgn in (-1, 1):
        v = sgn * VO
        # the pale lower wall (A 00:16-00:18)
        if sgn > 0:
            ext.quad((gx1, 0, v), (gx0, 0, v), (gx0, PALE, v), (gx1, PALE, v), 'pale-render')
        else:
            ext.quad((gx0, 0, v), (gx1, 0, v), (gx1, PALE, v), (gx0, PALE, v), 'pale-render')
        # the green sloped skirt, overhanging the pale wall a little
        vo, vi = sgn * (VO + 0.45), sgn * VU
        if sgn > 0:
            ext.quad((gx1, PALE - 0.2, vo), (gx0 - .3, PALE - 0.2, vo), (gx0 - .3, SKIRT, vi), (gx1, SKIRT, vi), 'green-roof-ext')
            ext.quad((gx0 - .3, PALE - .2, vo), (gx1, PALE - .2, vo), (gx1, PALE, sgn * VO), (gx0 - .3, PALE, sgn * VO), 'green-roof-ext')
        else:
            ext.quad((gx0 - .3, PALE - 0.2, vo), (gx1, PALE - 0.2, vo), (gx1, SKIRT, vi), (gx0 - .3, SKIRT, vi), 'green-roof-ext')
            ext.quad((gx1, PALE - .2, vo), (gx0 - .3, PALE - .2, vo), (gx0 - .3, PALE, sgn * VO), (gx1, PALE, sgn * VO), 'green-roof-ext')
        # the green ribbed upper wall with the row of small high windows (A 00:17)
        vv = sgn * (VU + 0.02)
        def uq(a0, a1, y0, y1, paint):
            if sgn > 0:
                ext.quad((a1, y0, vv), (a0, y0, vv), (a0, y1, vv), (a1, y1, vv), paint)
            else:
                ext.quad((a0, y0, vv), (a1, y0, vv), (a1, y1, vv), (a0, y1, vv), paint)
        uq(gx0, gx1, SKIRT, CL0, 'green-rib-ext'); uq(gx0, gx1, CL1, UPPER, 'green-rib-ext')
        n = 34
        for i in range(n):
            a0 = gx0 + (gx1 - gx0) * i / n; a1 = gx0 + (gx1 - gx0) * (i + 1) / n
            uq(a0, a0 + 0.35, CL0, CL1, 'green-rib-ext'); uq(a0 + 0.35, a1, CL0, CL1, 'glass-dark')
        # the roof: low-pitched green sheet to the ridge, a little over the walls
        if sgn > 0:
            ext.quad((gx1 + .2, UPPER, VU + .4), (gx0 - .2, UPPER, VU + .4), (gx0 - .2, RIDGE + .25, 0), (gx1 + .2, RIDGE + .25, 0), 'green-roof-ext')
        else:
            ext.quad((gx0 - .2, UPPER, -VU - .4), (gx1 + .2, UPPER, -VU - .4), (gx1 + .2, RIDGE + .25, 0), (gx0 - .2, RIDGE + .25, 0), 'green-roof-ext')
    # the gable's door zone: red double doors under a blue sign (A 00:14), the sign's face left blank (no slogan, no brand)
    for (v0, v1) in ((-3.6, -1.05), (1.05, 3.6)):  # the red panels either side of the open doorway (the doorway itself is the game's way in)
        ext.quad((gx0 - .02, 0, v1), (gx0 - .02, 0, v0), (gx0 - .02, 2.75, v0), (gx0 - .02, 2.75, v1), 'door-red')
    ext.box(gx0 - .5, gx0, 2.85, 3.75, -3.9, 3.9, 'sign-blue')
    # the billboard over the entrance on its frame (A 00:15-00:17): frame in grey, face = skin picture at run time
    bw, bh, by = 17.0, 6.2, 5.3
    ext.box(gx0 - 1.3, gx0 - 1.1, by - 0.35, by - 0.15, -bw / 2 - .2, bw / 2 + .2, 'billboard-frame')
    for v in (-bw / 2, -bw / 6, bw / 6, bw / 2):
        ext.beam((gx0 - 1.2, by - 0.3, v), (gx0 - 0.05, by + bh * 0.6, v), 0.12, 0.12, 'billboard-frame')
        ext.beam((gx0 - 1.2, by - 0.3, v), (gx0 - 0.05, by - 1.4, v), 0.1, 0.1, 'billboard-frame')
    ext.box(gx0 - 1.32, gx0 - 1.18, by - 0.15, by + bh + .1, -bw / 2 - .1, bw / 2 + .1, 'billboard-frame', skip=('-u',))
    bill.quad((gx0 - 1.33, by, bw / 2), (gx0 - 1.33, by, -bw / 2), (gx0 - 1.33, by + bh, -bw / 2), (gx0 - 1.33, by + bh, bw / 2), 'skin-billboard')
    # the +v flank, behind S1 (A 00:15-00:18): red secondary doors and small poster frames along the pale wall
    v = VO + 0.02
    for u in (-14.0, 2.0, 12.0):
        ext.quad((u + 1.0, 0, v), (u - 1.0, 0, v), (u - 1.0, 2.6, v), (u + 1.0, 2.6, v), 'door-red')
    for k in range(4):
        u = -19.5 + k * 1.35
        ext.box(u - 0.6, u + 0.6, 1.2, 3.0, VO, VO + 0.06, 'poster-frame', skip=('-v',))
    # the -v flank, behind S2 (A 00:08, side UNKNOWN): the large advertising panels across the upper wall: frames only
    for k in range(5):
        u = -19 + k * 7.6
        ext.box(u - 3.4, u + 3.4, 5.2, 7.4, -VO - 0.7, -VO - 0.5, 'billboard-frame')
