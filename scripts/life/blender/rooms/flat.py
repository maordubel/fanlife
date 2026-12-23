"""LIFE · the family's flat, modelled at real scale in Blender (headless) and baked.

  blender -b --factory-startup --python scripts/life/blender/rooms/flat.py -- --town il --lod 0 --px 1024 --samples 96 \
      --out /tmp/life-rooms --hdri <poly haven sky .hdr>

The frame is the flat's own: the front door's sill at (0, 0, 0), the facade along x = 0, the rooms toward −x, exactly the
plan `lib/life/hood/places/home.ts → homePlan` lays (HOME.deep 9.5, hall 2.8, ceiling 2.9). The game puts the file at
(wallX, y, door.z). It models what the code drew as boxes, and only where the plan already has it, so nothing he walks
into moves: the floors and their terrazzo skirting, the kitchen run (Formica doors, the aluminium edge, the sink under the
window, the enamel cooker, the wall cupboard), the breakfast counter, the teak television cabinet, the windows (aluminium
sliders with the roll-down `trisol` behind the glass in Israel, louvred wooden leaves in Athens, a marble sill), the door
frames, and his football corner on the wall over his desk (the club's two colours are laid by the game).

Town `il` (Tel Aviv, Haifa, Petah Tikva) and `gr` (Athens). `--lod 1` is the phone's build: no bevels, fewer slats.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Builder, surface  # noqa: E402
from mathutils import Matrix  # noqa: E402

o = kit.args()
TOWN, LOD = o['town'], o['lod']
DETAIL = LOD == 0
kit.reset()

# the plan (lib/life/hood/places/home.ts), relative to the door: X0 = 0, X1 = −9.5, xh = −2.8, ceiling 2.9
X0, X1, XH, CEIL, T = 0.0, -9.5, -2.8, 2.9, 0.14
R = {'hall': (XH, X0, -1.1, 1.1), 'living': (X1, XH, -3.0, 3.2), 'kitchen': (X1, XH, 3.2, 6.6), 'room': (X1, XH, -6.6, -3.0)}
TH = {  # the plan's things: x0, x1, z0, z1, h
    'wall-a': (X1, XH - 2.3, -3.1, -2.9, CEIL), 'wall-b': (XH - 1.1, XH, -3.1, -2.9, CEIL),
    'counter': (X1 + 0.9, XH - 1.6, 3.05, 3.55, 0.95), 'table': (X1 + 2.6, X1 + 4.2, -0.6, 0.5, 0.74),
    'sofa': (X1 + 0.15, X1 + 1.05, -2.2, 0.4, 0.8), 'sideboard': (X1 + 0.15, X1 + 0.7, 1.2, 2.6, 0.9),
    'kitchen-table': (X1 + 2.2, X1 + 3.5, 4.5, 5.5, 0.74), 'stove': (X1 + 0.15, X1 + 0.8, 4.0, 6.3, 0.9),
    'tv': (X1 + 1.5, X1 + 2.4, -2.9, -2.4, 0.62), 'fridge': (XH - 0.78, XH - 0.12, 5.85, 6.5, 1.65),
    'bed': (X1 + 0.15, X1 + 2.15, -6.45, -5.45, 0.5), 'cupboard': (XH - 2.0, XH - 0.5, -6.5, -5.95, 2.0),
    'desk': (X1 + 0.15, X1 + 0.75, -4.6, -3.5, 0.74),
}
WIN = {k: ((R[k][2] + R[k][3]) / 2) for k in ('living', 'kitchen', 'room')}  # each window's centre z on the back wall
WY0, WY1, WHALF = 1.0, 2.1, 0.7

# the surfaces (sRGB albedo by realistic-style/references/pbr-values.md; the game lays the CC0 maps over them)
surface('floor', (0.62, 0.6, 0.56), 0.45)          # terrazzo (balatot / mosaiko): the CC0 set tints it
surface('formica', (0.62, 0.77, 0.72), 0.35)       # the kitchen's laminate: the game sets the decade's colour
surface('top', (0.86, 0.85, 0.8), 0.3)             # the worktop's laminate
surface('alu', (0.91, 0.92, 0.925), 0.38, 1.0)     # aluminium (pbr-values: 0.913, 0.921, 0.925; rough 0.4)
surface('steel', (0.8, 0.8, 0.8), 0.25, 1.0)       # the sink and the tap
surface('enamel', (0.86, 0.85, 0.82), 0.3)         # the cooker
surface('black', (0.04, 0.04, 0.04), 0.5)          # the hob, the plinth, rubber
surface('wood', (0.45, 0.29, 0.17), 0.55)          # the teak veneer of the television cabinet
surface('paint', (0.88, 0.86, 0.8), 0.45)          # oil-painted wood: the frames, the roller box
surface('marble', (0.86, 0.85, 0.82), 0.25)        # the window sill
surface('glass', (0.9, 0.93, 0.95), 0.05, 0.0, 'glass')
surface('sky', (0.92, 0.94, 0.96), 0.9)            # the daylight behind the slats (the game makes it glow by the hour)
surface('shutter', (0.66, 0.63, 0.57) if TOWN == 'il' else (0.3, 0.42, 0.34), 0.6)  # the trisol's slats / the green louvres
surface('tile', (0.9, 0.9, 0.88), 0.2)             # the white square tiles behind the worktop
surface('cork', (0.55, 0.4, 0.27), 0.9)
surface('clubp', (0.6, 0.15, 0.15), 0.85)          # the club's first colour (the game sets it, through the colour policy)
surface('clubs', (0.9, 0.9, 0.9), 0.85)            # the club's second colour
surface('paper', (0.92, 0.9, 0.84), 0.9)

b = Builder(detail=DETAIL)
BV = 0.006  # the bevel on what the hand touches (LOD0 only)

# ---- the floors: one slab per room and the threshold out to the pavement; the kitchen shares the rooms' terrazzo
for k, (x0, x1, z0, z1) in R.items():
    b.box(x0, x1, z0, z1, -0.06, 0.0, 'base.floor')
b.box(X0 - 0.2, X0 + 0.9, -0.6, 0.6, -0.06, 0.005, 'base.floor')
b.box(XH - 0.04, XH + 0.04, -1.1, 1.1, -0.06, 0.003, 'base.floor')  # the hall's step-line into the living room

# ---- the skirting: the terrazzo strip at the foot of every wall (7 cm high, 1.2 cm proud)
SK, SKT = 0.075, 0.012
def skirt_x(x, z0, z1, side):  # a wall face at x, the room on `side` (+1: the room is at larger x)
    b.box(x, x + side * SKT, z0, z1, 0, SK, 'base.floor', BV / 3)
def skirt_z(z, x0, x1, side):
    b.box(x0, x1, z, z + side * SKT, 0, SK, 'base.floor', BV / 3)
skirt_x(X1, -6.6, 6.6, 1)
skirt_z(-6.6, X1, XH, 1); skirt_z(6.6, X1, XH - 0.1, -1)
skirt_x(XH, -6.6, -1.1, -1); skirt_x(XH, 1.1, 6.6, -1)
skirt_z(-1.1, XH, X0, 1); skirt_z(1.1, XH, X0, -1)
skirt_x(X0, -1.1, -0.6, -1); skirt_x(X0, 0.6, 1.1, -1)
for (x0, x1) in ((X1, XH - 2.3), (XH - 1.1, XH)):  # both faces of the wall with his doorway
    skirt_z(-3.1, x0, x1, -1); skirt_z(-2.9, x0, x1, 1)

# ---- the kitchen run along the back wall, inside the plan's `stove` (x −9.35..−8.7, z 4.0..6.3, 0.9 high)
sx0, sx1, sz0, sz1, sh = TH['stove']
plinth = 0.1
b.box(sx0 + 0.04, sx1 - 0.06, sz0, sz1, 0, plinth, 'base.black')                      # the kick plinth, set back
b.box(sx0, sx1 - 0.03, sz0, sz1 - 0.62, plinth, sh - 0.035, 'base.formica', BV)       # the carcass under the sink
# the doors: 2 under the sink, a drawer stack at the end; 3 mm gaps, an aluminium handle strip on each
doors = [(sz0 + 0.003, sz0 + 0.497), (sz0 + 0.503, sz0 + 0.997), (sz0 + 1.003, sz1 - 0.623)]
for (a, c) in doors:
    b.box(sx1 - 0.03, sx1 - 0.012, a, c, plinth + 0.004, sh - 0.04, 'base.formica', BV)
    b.box(sx1 - 0.012, sx1 + 0.004, a + 0.04, c - 0.04, sh - 0.08, sh - 0.06, 'base.alu')
# the worktop: Formica on a 3 cm board, the aluminium nosing along its front (the Israeli and Greek kitchens of the 70s-90s)
b.box(sx0, sx1 + 0.01, sz0, sz1 - 0.6, sh - 0.035, sh, 'base.top', BV)
b.box(sx1 + 0.01, sx1 + 0.018, sz0, sz1 - 0.6, sh - 0.035, sh + 0.002, 'base.alu')
# the stainless sink under the window: a bowl, a drainer, the swan-neck tap
cz = WIN['kitchen'] - 0.15
b.box(sx0 + 0.07, sx1 - 0.07, cz - 0.42, cz + 0.42, sh, sh + 0.004, 'base.steel')
b.box(sx0 + 0.12, sx1 - 0.12, cz - 0.38, cz + 0.02, sh - 0.17, sh - 0.165, 'base.steel')    # the bowl's floor
for (a, c, x0_, x1_) in ((cz - 0.38, cz - 0.375, sx0 + 0.12, sx1 - 0.12), (cz + 0.015, cz + 0.02, sx0 + 0.12, sx1 - 0.12)):
    b.box(x0_, x1_, a, c, sh - 0.17, sh, 'base.steel')
for xx in (sx0 + 0.12, sx1 - 0.12):
    b.box(xx - 0.004, xx, cz - 0.38, cz + 0.02, sh - 0.17, sh, 'base.steel')
if DETAIL:
    for i in range(9):  # the drainer's ribs
        z = cz + 0.06 + i * 0.035
        b.box(sx0 + 0.12, sx1 - 0.12, z, z + 0.012, sh + 0.004, sh + 0.008, 'base.steel')
b.cyl((sx0 + 0.09, cz - 0.18, sh), 0.022, 0.26, 'base.steel', seg=12)
b.cyl((sx0 + 0.09, cz - 0.18, sh + 0.25), 0.012, 0.2, 'base.steel', axis='x', seg=10)
for dz in (-0.07, 0.07):
    b.cyl((sx0 + 0.07, cz - 0.18 + dz, sh + 0.06), 0.018, 0.04, 'base.steel', axis='x', seg=8)
# the free-standing enamel cooker at the run's end (60 cm), four rings on a black hob, the oven door's glass and handle
kz0, kz1 = sz1 - 0.6, sz1
b.box(sx0, sx1, kz0 + 0.005, kz1 - 0.005, 0.04, sh - 0.01, 'base.enamel', BV * 1.5)
b.box(sx0 + 0.01, sx1 - 0.01, kz0 + 0.02, kz1 - 0.02, sh - 0.01, sh, 'base.black')
for (dx, dz, r) in ((0.16, 0.15, 0.09), (0.16, 0.44, 0.07), (0.45, 0.15, 0.07), (0.45, 0.44, 0.09)):
    b.cyl((sx0 + dx, kz0 + dz, sh), r, 0.012, 'base.black', seg=20)
    b.cyl((sx0 + dx, kz0 + dz, sh + 0.012), r * 0.55, 0.008, 'base.steel', seg=16)
b.box(sx1, sx1 + 0.006, kz0 + 0.06, kz1 - 0.06, 0.18, 0.62, 'base.black')               # the oven door's window
b.box(sx1 + 0.006, sx1 + 0.03, kz0 + 0.08, kz1 - 0.08, 0.67, 0.69, 'base.steel')        # its handle
for i in range(4):
    b.cyl((sx1, kz0 + 0.1 + i * 0.13, 0.78), 0.018, 0.025, 'base.black', axis='x', seg=10)
b.box(sx0, sx0 + 0.02, kz0 - 0.05, kz1 + 0.05, sh, sh + 0.12, 'base.enamel')            # the splash-back lip
# the wall cupboard over the cooker, and the white square tiles behind the run (they hang on the back wall)
b.box(X1, X1 + 0.34, kz0 - 0.1, kz1 + 0.0, 1.55, 2.25, 'hang.formica', BV)
b.box(X1 + 0.34, X1 + 0.35, kz0 - 0.08, kz1 - 0.02, 1.57, 2.23, 'hang.formica', BV)
b.box(X1 + 0.35, X1 + 0.365, kz0 + 0.02, kz0 + 0.12, 1.6, 1.62, 'hang.alu')
b.box(X1, X1 + 0.008, sz0, sz1, sh, 1.55, 'hang.tile')

# ---- the breakfast counter between the living room and the kitchen (the plan's `counter`, x −8.6..−4.4)
cx0, cx1, cz0, cz1, ch = TH['counter']
b.box(cx0 + 0.02, cx1 - 0.02, cz0 + 0.1, cz1 - 0.02, 0, plinth, 'base.black')
b.box(cx0, cx1, cz0 + 0.04, cz1 - 0.06, plinth, ch - 0.035, 'base.formica', BV)
n = max(2, round((cx1 - cx0) / 0.5))
w = (cx1 - cx0) / n
for i in range(n):  # the doors on the kitchen side, and their handles
    a, c = cx0 + i * w + 0.003, cx0 + (i + 1) * w - 0.003
    b.box(a, c, cz1 - 0.06, cz1 - 0.042, plinth + 0.004, ch - 0.04, 'base.formica', BV)
    b.box(a + 0.04, c - 0.04, cz1 - 0.042, cz1 - 0.026, ch - 0.09, ch - 0.07, 'base.alu')
b.box(cx0 - 0.02, cx1 + 0.02, cz0 - 0.03, cz1 + 0.02, ch - 0.035, ch, 'base.top', BV)
b.box(cx0 - 0.02, cx1 + 0.02, cz0 - 0.038, cz0 - 0.03, ch - 0.035, ch + 0.002, 'base.alu')

# ---- the teak television cabinet of the 70s-80s on its splayed legs (the plan's `tv`, 0.9 x 0.5 x 0.62)
tx0, tx1, tz0, tz1, thh = TH['tv']
leg = 0.16
for (lx, lz) in ((tx0 + 0.05, tz0 + 0.05), (tx1 - 0.05, tz0 + 0.05), (tx0 + 0.05, tz1 - 0.05), (tx1 - 0.05, tz1 - 0.05)):
    b.cyl((lx, lz, 0), 0.018, leg, 'base.wood', seg=8, r2=0.024)
b.box(tx0, tx1, tz0, tz1 - 0.015, leg, thh - 0.02, 'base.wood', BV)
b.box(tx0 - 0.01, tx1 + 0.01, tz0 - 0.005, tz1 + 0.005, thh - 0.02, thh, 'base.wood', BV)
for (a, c) in ((tx0 + 0.02, (tx0 + tx1) / 2 + 0.01), ((tx0 + tx1) / 2 - 0.01, tx1 - 0.02)):  # two sliding doors
    b.box(a, c, tz1 - 0.015, tz1 - 0.003, leg + 0.03, thh - 0.05, 'base.wood', BV)
    b.box(a + 0.03, a + 0.05, tz1 - 0.003, tz1, leg + 0.18, leg + 0.28, 'base.black')   # the finger pull

# ---- the windows on the back wall: on the room's face of the wall (the code's wall is a solid slab)
for k, zc in WIN.items():
    z0, z1 = zc - WHALF, zc + WHALF
    xw = X1  # the wall's room face
    b.box(xw, xw + 0.004, z0, z1, WY0, WY1, 'hang.sky')  # the day behind
    if TOWN == 'il':
        # the trisol behind the glass: 4.4 cm slats, let down to where the game had them
        down = 0.55 if k == 'room' else 0.38
        yb = WY1 - (WY1 - WY0) * down
        step = 0.052 if DETAIL else 0.104
        y = WY1 - 0.005
        while y - step * 0.85 > yb - 0.001:
            b.boxm((0.012, z1 - z0, step * 0.82), (xw + 0.012, zc, y - step * 0.41), Matrix.Rotation(math.radians(-8), 3, 'Y'),
                   'hang.shutter')
            y -= step
        b.box(xw + 0.004, xw + 0.03, z0 - 0.02, z0, WY0, WY1, 'hang.alu')  # the guide rails
        b.box(xw + 0.004, xw + 0.03, z1, z1 + 0.02, WY0, WY1, 'hang.alu')
        # the aluminium slider: an outer frame, two sashes meeting in the middle, the glass
        f = 0.045
        b.box(xw + 0.03, xw + 0.075, z0 - 0.03, z1 + 0.03, WY0 - 0.03, WY0 + f - 0.03, 'hang.alu', BV / 2)
        b.box(xw + 0.03, xw + 0.075, z0 - 0.03, z1 + 0.03, WY1 + 0.03 - f, WY1 + 0.03, 'hang.alu', BV / 2)
        for zz in (z0 - 0.03, z1 + 0.03 - f):
            b.box(xw + 0.03, xw + 0.075, zz, zz + f, WY0 - 0.03, WY1 + 0.03, 'hang.alu', BV / 2)
        for (sxx, a, c) in ((xw + 0.04, z0, zc + 0.02), (xw + 0.06, zc - 0.02, z1)):
            b.box(sxx, sxx + 0.018, a, a + 0.035, WY0 + 0.015, WY1 - 0.015, 'hang.alu')
            b.box(sxx, sxx + 0.018, c - 0.035, c, WY0 + 0.015, WY1 - 0.015, 'hang.alu')
            b.box(sxx, sxx + 0.018, a, c, WY0 + 0.015, WY0 + 0.05, 'hang.alu')
            b.box(sxx, sxx + 0.018, a, c, WY1 - 0.05, WY1 - 0.015, 'hang.alu')
            b.box(sxx + 0.007, sxx + 0.011, a + 0.035, c - 0.035, WY0 + 0.05, WY1 - 0.05, 'hang.glass')
        # the roller box over the window, painted wood, and the strap down the wall to its winder
        b.box(xw, xw + 0.2, z0 - 0.12, z1 + 0.12, WY1 + 0.04, WY1 + 0.28, 'hang.paint', BV)
        b.box(xw + 0.004, xw + 0.012, z1 + 0.16, z1 + 0.2, WY0 - 0.1, WY1 + 0.04, 'hang.black')
        b.box(xw, xw + 0.03, z1 + 0.13, z1 + 0.23, WY0 - 0.25, WY0 - 0.05, 'hang.alu', BV / 2)
    else:
        # Athens: a timber casement in two leaves with a glazing bar, the louvred leaves outside it, closed half
        for (a, c) in ((z0, z0 + WHALF * 0.55), (z1 - WHALF * 0.55, z1)):
            step = 0.06 if DETAIL else 0.12
            y = WY0 + 0.03
            while y < WY1 - 0.03:
                b.boxm((0.012, c - a, step * 0.7), (xw + 0.012, (a + c) / 2, y + step * 0.35), Matrix.Rotation(math.radians(35), 3, 'Y'),
                       'hang.shutter')
                y += step
        f = 0.055
        b.box(xw + 0.02, xw + 0.08, z0 - 0.04, z1 + 0.04, WY0 - 0.04, WY0 + f - 0.04, 'hang.paint', BV)
        b.box(xw + 0.02, xw + 0.08, z0 - 0.04, z1 + 0.04, WY1 + 0.04 - f, WY1 + 0.04, 'hang.paint', BV)
        for zz in (z0 - 0.04, zc - f / 2, z1 + 0.04 - f):
            b.box(xw + 0.02, xw + 0.08, zz, zz + f, WY0 - 0.04, WY1 + 0.04, 'hang.paint', BV)
        for (a, c) in ((z0 + 0.015, zc - f / 2), (zc + f / 2, z1 - 0.015)):
            b.box(xw + 0.045, xw + 0.05, a, c, WY0 + 0.015, WY1 - 0.015, 'hang.glass')
            b.box(xw + 0.04, xw + 0.06, a, c, (WY0 + WY1) / 2 - 0.015, (WY0 + WY1) / 2 + 0.015, 'hang.paint')
            if DETAIL:
                b.cyl((xw + 0.08, (a + c) / 2 + (0.18 if a < zc else -0.18), (WY0 + WY1) / 2 - 0.05), 0.008, 0.1, 'hang.alu', seg=8)
    # the marble sill, a hand proud of the wall
    b.box(xw, xw + 0.11, z0 - 0.08, z1 + 0.08, WY0 - 0.06, WY0 - 0.03, 'hang.marble', BV)

# ---- the door frames: his room's doorway, the opening from the hall, the front door's inner frame (painted wood)
def frame_z(x0, x1, zw0, zw1, top):  # an opening in a wall that runs along x, the wall z0..z1 thick
    a = 0.07
    for zz in (zw0 - 0.012, zw1):
        b.box(x0 - a, x0, zz, zz + 0.012, 0, top + a, 'hang.paint', BV / 2)
        b.box(x1, x1 + a, zz, zz + 0.012, 0, top + a, 'hang.paint', BV / 2)
        b.box(x0, x1, zz, zz + 0.012, top, top + a, 'hang.paint', BV / 2)
    b.box(x0, x0 + 0.02, zw0, zw1, 0, top, 'hang.paint'); b.box(x1 - 0.02, x1, zw0, zw1, 0, top, 'hang.paint')
    b.box(x0, x1, zw0, zw1, top - 0.02, top, 'hang.paint')
def frame_x(xw0, xw1, z0, z1, top):  # an opening in a wall that runs along z
    a = 0.07
    for xx in (xw0 - 0.012, xw1):
        b.box(xx, xx + 0.012, z0 - a, z0, 0, top + a, 'hang.paint', BV / 2)
        b.box(xx, xx + 0.012, z1, z1 + a, 0, top + a, 'hang.paint', BV / 2)
        b.box(xx, xx + 0.012, z0, z1, top, top + a, 'hang.paint', BV / 2)
frame_z(XH - 2.3, XH - 1.1, -3.1, -2.9, 2.05)
frame_x(XH - T, XH, -1.1, 1.1, 2.4)
frame_x(X0 - T - 0.012, X0 - T, -0.6, 0.6, 2.15)

# ---- the electrics of the decade: the round switches by each doorway and a socket in each room
for (x, z, face) in ((XH - 1.0, -2.88, 'z+'), (XH - 0.35, 1.12, 'z+'), (X0 - T - 0.01, 0.75, 'x-'), (X1 + 0.01, -1.6, 'x+')):
    if face == 'z+':
        b.box(x - 0.04, x + 0.04, z, z + 0.012, 1.08, 1.16, 'hang.paint', BV / 3)
    elif face == 'x-':
        b.box(x - 0.012, x, z - 0.04, z + 0.04, 1.08, 1.16, 'hang.paint', BV / 3)
    else:
        b.box(x, x + 0.012, z - 0.04, z + 0.04, 0.28, 0.36, 'base.paint', BV / 3)

# ---- his football corner: the wall over his desk (the room's face of the doorway wall, z = −3.1, facing −z)
FZ = -3.1
def poster(x0, x1, y0, y1, kind):
    b.box(x0, x1, FZ - 0.01, FZ, y0, y1, 'hang.black')  # the thin black frame
    b.box(x0 + 0.015, x1 - 0.015, FZ - 0.014, FZ - 0.01, y0 + 0.015, y1 - 0.015, 'hang.paper')
    ix0, ix1, iy0, iy1 = x0 + 0.04, x1 - 0.04, y0 + 0.07, y1 - 0.04
    b.box(ix0, ix1, FZ - 0.017, FZ - 0.014, iy0, iy1, 'hang.clubp')
    if kind == 'stripes':  # the shirt's stripes
        n = 5
        w = (ix1 - ix0) / (2 * n + 1)
        for i in range(n):
            a = ix0 + (2 * i + 1) * w
            b.box(a, a + w, FZ - 0.019, FZ - 0.017, iy0, iy1, 'hang.clubs')
    elif kind == 'band':  # a sash across
        b.boxm((min(ix1 - ix0, iy1 - iy0) * 1.15, 0.003, 0.07), ((ix0 + ix1) / 2, FZ - 0.018, (iy0 + iy1) / 2),
               Matrix.Rotation(math.radians(-55), 3, 'Y'), 'hang.clubs')
    else:  # the team: two rows of small figures as blocks of the second colour (no faces), the pitch's line under them
        for row, yy in enumerate((iy0 + 0.06, iy0 + 0.2)):
            for i in range(6 - row):
                x = ix0 + 0.05 + i * (ix1 - ix0 - 0.1) / (5 - row) if (5 - row) else (ix0 + ix1) / 2
                b.box(x - 0.022, x + 0.022, FZ - 0.019, FZ - 0.017, yy, yy + 0.1, 'hang.clubs')
                b.box(x - 0.014, x + 0.014, FZ - 0.019, FZ - 0.017, yy + 0.105, yy + 0.135, 'hang.paper')
dx0 = TH['desk'][0]
b.box(dx0 + 0.25, dx0 + 1.05, FZ - 0.02, FZ, 1.2, 1.75, 'hang.cork', BV)                 # the cork board
b.box(dx0 + 0.23, dx0 + 1.07, FZ - 0.024, FZ - 0.0, 1.18, 1.2, 'hang.wood')
b.box(dx0 + 0.23, dx0 + 1.07, FZ - 0.024, FZ - 0.0, 1.75, 1.77, 'hang.wood')
for i, (x, y, rz) in enumerate(((0.33, 1.58, 4), (0.55, 1.6, -3), (0.77, 1.57, 6), (0.4, 1.36, -5), (0.66, 1.34, 2), (0.9, 1.4, -2))):
    c = (dx0 + x, FZ - 0.021, y)
    rot = Matrix.Rotation(math.radians(rz), 3, 'Y')
    b.boxm((0.15, 0.003, 0.075), c, rot, 'hang.paper')                                      # the stubs he pinned
    b.boxm((0.15, 0.004, 0.018), (c[0], c[1] - 0.001, c[2] + 0.022), rot, 'hang.clubp')
poster(dx0 + 1.2, dx0 + 1.72, 1.15, 1.9, 'stripes')
poster(dx0 + 1.85, dx0 + 2.65, 1.3, 1.85, 'team')
poster(dx0 + 2.8, dx0 + 3.25, 1.15, 1.85, 'band')
# the scarf, hung from two nails over the posters: bars of the two colours, sagging, its fringe at both ends
sa, sb_, sy = dx0 + 1.15, dx0 + 3.35, 2.08
nseg = 22 if DETAIL else 11
for i in range(nseg):
    t0, t1 = i / nseg, (i + 1) / nseg
    xa, xb = sa + (sb_ - sa) * t0, sa + (sb_ - sa) * t1
    ya, yb = sy - 0.09 * math.sin(math.pi * t0), sy - 0.09 * math.sin(math.pi * t1)
    ang = math.atan2(yb - ya, xb - xa)
    b.boxm((math.hypot(xb - xa, yb - ya) + 0.004, 0.012, 0.18), ((xa + xb) / 2, FZ - 0.012, (ya + yb) / 2),
           Matrix.Rotation(-ang, 3, 'Y'), 'hang.clubp' if (i // 2) % 2 == 0 else 'hang.clubs')
for xe in (sa, sb_):
    b.box(xe - 0.09, xe + 0.09, FZ - 0.018, FZ - 0.006, sy - 0.62, sy - 0.08, 'hang.clubp')
    for k2, yy in enumerate((sy - 0.5, sy - 0.3)):
        b.box(xe - 0.092, xe + 0.092, FZ - 0.02, FZ - 0.004, yy, yy + 0.08, 'hang.clubs')
    for f in range(6 if DETAIL else 3):
        xf = xe - 0.075 + f * (0.15 / ((6 if DETAIL else 3) - 1))
        b.box(xf - 0.006, xf + 0.006, FZ - 0.014, FZ - 0.01, sy - 0.72, sy - 0.62, 'hang.clubp')
# the pennant beside the cork board
b.boxm((0.012, 0.004, 0.012), (dx0 + 0.15, FZ - 0.01, 1.92), Matrix(), 'hang.alu')
for i in range(8 if DETAIL else 4):
    t = i / (8 if DETAIL else 4)
    h = 0.34 * (1 - t)
    b.box(dx0 + 0.02 + t * 0.26 - 0.002, dx0 + 0.02 + (t + 1 / (8 if DETAIL else 4)) * 0.26, FZ - 0.016, FZ - 0.012,
          1.9 - h / 2, 1.9 + h / 2, 'hang.clubp' if i else 'hang.clubs')

room = b.object('flat')

# ---- bake-only: the walls with their openings, the ceiling, and the plan's furniture as the light sees it
oc = Builder(detail=False)
def wall_x(x0, x1, z0, z1, holes=()):  # a wall along z, with openings (z0, z1, y0, y1)
    cuts = sorted(holes)
    z = z0
    for (a, c, y0, y1) in cuts:
        oc.box(x0, x1, z, a, 0, CEIL, 'occ.wall')
        oc.box(x0, x1, a, c, 0, y0, 'occ.wall'); oc.box(x0, x1, a, c, y1, CEIL, 'occ.wall')
        z = c
    oc.box(x0, x1, z, z1, 0, CEIL, 'occ.wall')
def wall_z(x0, x1, z0, z1, holes=()):
    x = x0
    for (a, c, y0, y1) in sorted(holes):
        oc.box(x, a, z0, z1, 0, CEIL, 'occ.wall')
        oc.box(a, c, z0, z1, 0, y0, 'occ.wall'); oc.box(a, c, z0, z1, y1, CEIL, 'occ.wall')
        x = c
    oc.box(x, x1, z0, z1, 0, CEIL, 'occ.wall')
wall_x(X1 - T, X1 - 0.004, -6.6 - T, 6.6 + T, [(z - WHALF, z + WHALF, WY0, WY1) for z in WIN.values()])
wall_z(X1, XH, -6.6 - T, -6.6); wall_z(X1, XH, 6.6, 6.6 + T)
wall_x(XH, XH + T, -6.6, 6.6, [(-1.1, 1.1, 0, 2.4)])
wall_z(XH, X0, -1.1 - T, -1.1); wall_z(XH, X0, 1.1, 1.1 + T)
wall_x(X0 - T, X0, -1.1, 1.1, [(-0.6, 0.6, 0, 2.15)])
wall_z(X1, XH, -3.1, -2.9, [(XH - 2.3, XH - 1.1, 0, 2.05)])
oc.box(X1 - T, X0, -6.6 - T, 6.6 + T, CEIL, CEIL + 0.1, 'occ.wall')
for k2 in ('sofa', 'sideboard', 'fridge', 'bed', 'cupboard'):
    x0, x1, z0, z1, h = TH[k2]
    oc.box(x0, x1, z0, z1, 0.05, h, 'occ.furniture')
for k2 in ('table', 'kitchen-table', 'desk'):
    x0, x1, z0, z1, h = TH[k2]
    oc.box(x0, x1, z0, z1, h - 0.04, h, 'occ.furniture')
    for (lx, lz) in ((x0, z0), (x1 - 0.05, z0), (x0, z1 - 0.05), (x1 - 0.05, z1 - 0.05)):
        oc.box(lx, lx + 0.05, lz, lz + 0.05, 0, h, 'occ.furniture')
surface('wall', (0.82, 0.8, 0.74), 0.9)
surface('furniture', (0.4, 0.3, 0.22), 0.6)
occ = oc.object('occluders', uv=False)

# ---- the light: the sky through each window and the front door, the game's own lamps at their places, an HDRI sky
kit.world_hdri(o['hdri'], 0.9)
for k, zc in WIN.items():
    kit.light_area((X1 - 0.3, zc, (WY0 + WY1) / 2), (2 * WHALF, WY1 - WY0), (1, 0, -0.25), 260)
kit.light_area((X0 + 0.4, 0, 1.1), (1.2, 2.1), (-1, 0, -0.1), 140)
for k in ('living', 'kitchen', 'room'):
    x0, x1, z0, z1 = R[k]
    kit.light_point(((x0 + x1) / 2, (z0 + z1) / 2, CEIL - 0.5), 60 if k == 'living' else 40)
kit.light_point(((R['hall'][0] + R['hall'][1]) / 2, 0, CEIL - 0.5), 25)

kit.lightmap_uv(room)
tag = f'flat-{TOWN}-lod{LOD}'
stat = kit.bake(room, o['px'], o['samples'], os.path.join(o['out'], f'{tag}-light.png'))
kit.bpy.data.objects.remove(occ)
ex = kit.split_export(room, os.path.join(o['out'], f'{tag}.glb'))
json.dump({'asset': tag, 'town': TOWN, 'lod': LOD, 'px': o['px'], 'samples': o['samples'], **ex, 'bake': stat},
          open(os.path.join(o['out'], f'{tag}.json'), 'w'), indent=1)
print('DONE', tag, ex['triangles'], 'tris', len(ex['parts']), 'parts', stat)
