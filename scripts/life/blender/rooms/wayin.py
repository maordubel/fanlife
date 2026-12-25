"""LIFE · the way in to the stand: the gate's inside, a turnstile, a flight of stairs UP and the mouth the ground opens in.

  blender -b --factory-startup --python scripts/life/blender/rooms/wayin.py -- --style old --lod 0 --px 1024 --samples 160 --out DIR

The owner, 25.12.2026: "there has to be a certain experience of climbing the stairs to the stand, of the stand being
revealed, of passing through the gate". The numbers are the game's (`lib/life/hood/places/stand.ts → WAY`): the ground's
outer wall is z = 0, the way goes -z for 11 m; 4.2 m of low, dark concourse at the street's height, a turnstile 3 to 3.9 m
in, fifteen steps of 16 cm, and a landing 2.4 m up that ends in the mouth. Three grounds' ways:

  old   the terraces of before the rebuilds: board-marked concrete under raking beams, a dark painted foot, a caged bulb,
        iron bars either side of the turnstile, the wide low arch between two leaning piers (the owner's own picture of
        Bloomfield in 1986 is the target), paper on the floor
  leo   Leoforos and its kind: whitewashed walls over a dado in the club's colour, a square mouth, tubes on the soffit
  new   the grounds built since 2000: smooth pale concrete, a line of light along both walls, steel and flat cabinets

`base.*` is the building, `ultras.*` the stickers of the end's own gate. No words anywhere.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Builder, surface  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

o = kit.args()
STYLE, LOD = o.get('style', 'old'), o['lod']
DETAIL = LOD == 0
kit.reset()
OLD, LEO, NEW = STYLE == 'old', STYLE == 'leo', STYLE == 'new'
W, L = 3.0, 11.0                       # half-width, length
LIFT, STEPS, TREAD, FOOT = 2.4, 15, 0.3, 4.2   # the climb (stand.ts WAY)
R = LIFT / STEPS
TOP = FOOT + (STEPS - 1) * TREAD        # where the landing begins
LOW, HIGH = (3.05, 5.5) if OLD else (2.95, 5.35)   # the soffit over the concourse and over the landing

surface('concrete', (0.42, 0.4, 0.37), 0.92)
surface('wall', (0.8, 0.79, 0.75), 0.85)
surface('foot', (0.3, 0.29, 0.28), 0.6)
surface('clubp', (0.6, 0.15, 0.15), 0.6)
surface('clubs', (0.9, 0.9, 0.9), 0.6)
surface('steel', (0.56, 0.57, 0.58), 0.5, 1.0)
surface('iron', (0.16, 0.15, 0.15), 0.6)
surface('lamp', (0.95, 0.96, 0.97), 0.3)
surface('black', (0.05, 0.05, 0.05), 0.6)
surface('paper', (0.9, 0.88, 0.82), 0.8)
kit.SOLID.add('iron')
b = Builder(detail=DETAIL)
rnd = random.Random(11)


def prism(points, a0, a1, mat, along='z'):
    """a flat outline pushed along an axis: `points` are (x, y) for along='z', (z, y) for along='x'"""
    P = (lambda p, a: kit.B(p[0], a, p[1])) if along == 'z' else (lambda p, a: kit.B(a, p[0], p[1]))
    lo, hi = [b.bm.verts.new(P(p, a0)) for p in points], [b.bm.verts.new(P(p, a1)) for p in points]
    n = len(points)
    fs = [b.bm.faces.new(lo), b.bm.faces.new(list(reversed(hi)))]
    fs += [b.bm.faces.new((lo[i], hi[i], hi[(i + 1) % n], lo[(i + 1) % n])) for i in range(n)]
    b._finish(lo + hi, mat, 0)


def rod(p, q, r, mat, seg=10):
    """a round bar between two plan points (x, z, y)"""
    a, c = kit.B(*p), kit.B(*q)
    d = c - a
    g = kit.bmesh.ops.create_cone(b.bm, cap_ends=True, cap_tris=False, segments=seg if DETAIL else 5, radius1=r, radius2=r,
                                  depth=d.length, matrix=Matrix.Translation((a + c) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    b._finish(g['verts'], mat, 0)


def slope(y):
    """the line of the climb, `y` metres over the floor under it"""
    return [(0, y), (-FOOT + 0.1, y), (-TOP, LIFT + y), (-L, LIFT + y)]


def floor_y(d):
    return 0.0 if d < FOOT else min(STEPS, int((d - FOOT) / TREAD + 1e-6) + 1) * R


# ── the floor, the flight, the landing
b.box(-W, W, -FOOT, 0.6, -0.08, 0.0, 'base.concrete')
for i in range(STEPS):
    z0 = -FOOT - i * TREAD
    z1 = -L if i == STEPS - 1 else z0 - TREAD - 0.02
    y = (i + 1) * R
    b.box(-W, W, z1, z0, y - R - 0.05, y, 'base.concrete', 0.012 if OLD else 0.006)
    if not OLD:  # the painted edge a hurrying foot looks for
        b.box(-W + 0.12, W - 0.12, z0 - 0.055, z0 - 0.004, y, y + 0.003, 'base.clubs' if NEW else 'base.clubp')
if OLD:  # three worn hollows' worth of dark down the middle of the steps is the bake's; an iron edge on the first and last
    for i in (0, STEPS - 1):
        b.box(-W + 0.1, W - 0.1, -FOOT - i * TREAD - 0.05, -FOOT - i * TREAD + 0.004, (i + 1) * R - 0.03, (i + 1) * R + 0.004, 'base.iron')

# ── the walls, their painted foot along the climb, the band over it
MAIN = 'base.concrete' if OLD else 'base.wall'
for sd in (-1, 1):
    xa, xb = sd * W, sd * (W + 0.2)
    prism([(0, 0), (-L, 0), (-L, HIGH), (-TOP + 0.2, HIGH), (-FOOT - 1.0, LOW), (0, LOW)], min(xa, xb), max(xa, xb), MAIN, 'x')
    h = 1.32 if OLD else 1.12
    lo, hi = slope(-0.02), slope(h)
    skin = sorted((xa, xa - sd * 0.012))
    prism(lo + hi[::-1], *skin, 'base.foot' if OLD else 'base.clubp', 'x')
    if not OLD:
        prism(slope(h) + slope(h + 0.1)[::-1], *skin, 'base.clubs', 'x')
    # the rail he pulls himself up by, on its brackets
    xr, pts = sd * (W - 0.085), slope(0.93)
    for p, q in zip(pts, pts[1:]):
        rod((xr, p[0], p[1]), (xr, q[0], q[1]), 0.024, 'base.iron' if OLD else 'base.steel')
        if NEW:
            rod((xr, p[0], p[1] - 0.22), (xr, q[0], q[1] - 0.22), 0.017, 'base.steel')
    for k in range(7):
        d = 0.5 + k * 1.65
        y = (0 if d < FOOT else LIFT if d > TOP else (d - FOOT + 0.1) / (TOP - FOOT + 0.1) * LIFT) + 0.9
        b.box(min(xr, xa), max(xr, xa), -d - 0.014, -d + 0.014, y - 0.02, y + 0.012, 'base.iron' if OLD else 'base.steel')
    if NEW:  # the line of light over the band, all the way up
        pl, ph = slope(2.2), slope(2.27)
        prism(pl + ph[::-1], *sorted((xa, xa - sd * 0.03)), 'base.lamp', 'x')

# ── the soffit: low over the concourse, lifting with the stairs
top = [(0, LOW), (-FOOT - 1.0, LOW), (-TOP + 0.2, HIGH), (-L, HIGH)]
prism(top + [(p[0], p[1] + 0.3) for p in reversed(top)], -W - 0.2, W + 0.2, 'base.concrete', 'x')
if OLD and DETAIL:  # the marks of the boards it was poured on
    for i in range(1, 20):
        x = -W + i * 0.3 + rnd.uniform(-0.02, 0.02)
        for p, q in zip(top, top[1:]):
            prism([p, q, (q[0], q[1] - 0.012), (p[0], p[1] - 0.012)], x, x + 0.012, 'base.concrete', 'x')
beams = (0.9, 2.55, 4.4) if OLD else (1.4, 4.6)
for d in beams:
    b.box(-W, W, -d - 0.16, -d + 0.16, LOW - 0.3, LOW + 0.02, 'base.concrete', 0.012)
    if OLD:  # the raking piers that carry them
        for sd in (-1, 1):
            prism([(sd * W, 0), (sd * (W - 0.2), 0), (sd * (W - 0.62), LOW - 0.28), (sd * W, LOW - 0.28)], -d - 0.13, -d + 0.13, 'base.concrete')
            prism([(sd * (W + .001), 0), (sd * (W - 0.212), 0), (sd * (W - 0.41), 1.32), (sd * W, 1.32)], -d - 0.142, -d + 0.142, 'base.foot')
b.box(-W, W, -TOP - 0.1, -TOP + 0.22, HIGH - 0.34, HIGH + 0.02, 'base.concrete', 0.012)

# ── the light: a caged bulb, tubes, or the lines on the walls
bulbs = []
if OLD:
    for d, y in ((1.75, LOW), (3.45, LOW), (9.35, HIGH)):
        b.cyl((0, -d, y - 0.1), 0.12, 0.1, 'base.iron', seg=14)
        b.cyl((0, -d, y - 0.26), 0.085, 0.16, 'base.lamp', seg=12)
        for k in range(6):
            a = k * math.pi / 3
            rod((0.1 * math.cos(a), -d + 0.1 * math.sin(a), y - 0.1), (0.1 * math.cos(a), -d + 0.1 * math.sin(a), y - 0.28), 0.006, 'base.iron', 6)
        bulbs.append((d, y - 0.3))
elif LEO:
    for d, y in ((0.7, LOW), (3.0, LOW), (9.6, HIGH)):
        b.box(-0.62, 0.62, -d - 0.08, -d + 0.08, y - 0.07, y, 'base.steel')
        b.box(-0.6, 0.6, -d - 0.05, -d + 0.05, y - 0.1, y - 0.07, 'base.lamp')
        bulbs.append((d, y - 0.12))
    rod((W - 0.3, 0, LOW - 0.05), (W - 0.3, -FOOT - 1, LOW - 0.05), 0.03, 'base.steel')

# ── the turnstile: its two cabinets, and what closes the rest of the width (the arms turn: look/turnstile.ts)
T0, T1 = -3.0, -3.9
for sd in (-1, 1):
    xi, xo = sd * 0.5, sd * 0.84
    b.box(xi, xo, T1, T0, 0, 0.98, 'base.foot' if OLD else 'base.steel', 0.03)
    b.box(xi - sd * 0.015, xo + sd * 0.015, T1 - 0.015, T0 + 0.015, 0.98, 1.02, 'base.iron' if OLD else 'base.black', 0.01)
    if not OLD:
        b.box(xi - sd * 0.004, xi, T1 + 0.2, T0 - 0.2, 0.2, 0.8, 'base.clubp')
    if OLD or LEO:  # a fence of iron bars to the wall, and over his head
        tall = 2.25 if OLD else 1.35
        zm = (T0 + T1) / 2
        for y in ((0.12, 1.1, tall) if OLD else (0.12, tall)):
            b.box(xo, sd * W, zm - 0.02, zm + 0.02, y - 0.025, y + 0.025, 'base.iron')
        n = 15 if DETAIL else 9
        for k in range(n):
            x = xo + (sd * W - xo) * (k + 0.5) / n
            if DETAIL:
                b.cyl((x, zm, 0.1), 0.012, tall - 0.1, 'base.iron', seg=6)
            else:
                b.box(x - 0.012, x + 0.012, zm - 0.012, zm + 0.012, 0.1, tall, 'base.iron')
        if OLD:
            b.box(xo - sd * 0.03, xo + sd * 0.03, zm - 0.03, zm + 0.03, 0, LOW - 0.02, 'base.iron')
    else:  # two more lanes, their cabinets and their barred arms
        for x in (1.72, ):
            b.box(sd * x, sd * (x + 0.3), T1, T0, 0, 0.98, 'base.steel', 0.03)
            b.box(sd * x - 0.015, sd * (x + 0.3) + 0.015, T1 - 0.015, T0 + 0.015, 0.98, 1.02, 'base.black', 0.01)
        rod((sd * 0.84, -3.45, 0.86), (sd * 1.72, -3.45, 0.86), 0.02, 'base.steel')
        b.box(sd * 2.02, sd * W, -3.47, -3.43, 0.08, 1.1, 'base.steel')
if OLD:
    b.box(-0.84, 0.84, -3.48, -3.42, 2.2, 2.3, 'base.iron')

# ── the mouth: where the ground opens
M0, M1 = -L, -L + 0.42
if OLD:  # two leaning piers and the wide arch between them
    for sd in (-1, 1):
        prism([(sd * W, LIFT), (sd * 2.62, LIFT), (sd * 1.98, LIFT + 2.5), (sd * 2.1, HIGH), (sd * W, HIGH)], M0, M1, 'base.concrete')
        prism([(sd * W, LIFT), (sd * 2.605, LIFT), (sd * 2.33, LIFT + 1.12), (sd * W, LIFT + 1.12)], M0 - 0.012, M1 + 0.012, 'base.foot')
    n = 14 if DETAIL else 8
    arch = [(-2.1 + 4.2 * i / n, LIFT + 2.2 + 0.74 * math.sin(math.pi * i / n) ** 0.8) for i in range(n + 1)]
    for p, q in zip(arch, arch[1:]):
        prism([p, q, (q[0], HIGH), (p[0], HIGH)], M0, M1, 'base.concrete')
else:
    hw, hy = (2.66, LIFT + 2.5) if LEO else (2.7, LIFT + 2.62)
    trim = 'base.clubp' if LEO else 'base.steel'
    for sd in (-1, 1):
        b.box(sd * hw, sd * W, M0, M1, LIFT, HIGH, 'base.wall')
        b.box(sd * (hw - 0.03), sd * (hw + 0.12), M0 - 0.03, M0 + 0.12, LIFT, hy, trim)
    b.box(-W, W, M0, M1, hy, HIGH, 'base.wall')
    b.box(-hw - 0.12, hw + 0.12, M0 - 0.03, M0 + 0.12, hy - 0.03, hy + 0.12, trim)
# the face the stand sees when he looks back
for sd in (-1, 1):
    b.box(sd * W, sd * 3.95, -L - 0.04, -L + 0.2, LIFT, HIGH + 0.75, 'base.concrete' if OLD else 'base.wall')
b.box(-W, W, -L - 0.04, -L + 0.2, HIGH, HIGH + 0.75, 'base.concrete' if OLD else 'base.wall')
b.box(-4.05, 4.05, -L - 0.12, -L + 0.3, HIGH + 0.75, HIGH + 0.9, 'base.concrete', 0.01)

# ── what a season leaves: torn stubs and programme pages, thickest at the turnstile and the foot of the stairs
if not NEW:
    for i in range((70 if OLD else 34) if DETAIL else (34 if OLD else 16)):
        d = rnd.choice((rnd.gauss(4.0, 1.1), rnd.uniform(0.3, 10.7)))
        d = min(10.7, max(0.2, d))
        x = rnd.uniform(-2.7, 2.7)
        s = rnd.uniform(0.05, 0.16)
        b.boxm((s, s * rnd.uniform(0.6, 1.4), 0.002), (x, -d, floor_y(d) + 0.005), Matrix.Rotation(rnd.uniform(0, 3.1), 3, 'Z'), 'base.paper')

# ── the end's stickers: thick by the turnstile and round the mouth
for i in range(110 if DETAIL else 44):
    sd = -1 if rnd.random() < 0.6 else 1
    d = rnd.choice((0.3 + rnd.random() ** 1.5 * 4, 8.4 + rnd.random() * 2))
    y = floor_y(d) + 1.42 + rnd.random() * 0.85
    w, h = 0.07 + rnd.random() * 0.08, 0.05 + rnd.random() * 0.07
    mat = ('ultras.clubp', 'ultras.clubs', 'ultras.paper')[rnd.randrange(3)]
    b.boxm((0.003, w, h), (sd * (W - 0.004), -d, y), Matrix.Rotation(math.radians(rnd.uniform(-12, 12)), 3, 'X'), mat)
way = b.object('wayin')

oc = Builder(detail=False)
for x0, x1, z0, z1, y0, y1 in ((-W - 1, W + 1, -L + 0.45, 0, HIGH + 0.32, HIGH + 0.6), (-W - 4, -W - 0.2, -L, 0, 0, 8), (W + 0.2, W + 4, -L, 0, 0, 8),
                               (-W - 4, -W, 0, 0.8, 0, 6), (W, W + 4, 0, 0.8, 0, 6), (-W, W, 0.0, 0.5, LOW, 6)):
    oc.box(x0, x1, z0, z1, y0, y1, 'occ.wall')
occ = oc.object('occluders', uv=False)

kit.world_hdri(o['hdri'], 0.5)
kit.light_area((0, 1.2, 1.7), (5.4, 3), (0, -1, -0.15), 130)              # the street behind him
kit.light_area((0, -L - 0.7, LIFT + 2.0), (6.4, 3.6), (0, 1, -0.42), 2100)  # the sky over the ground, falling down the stairs
for d, y in bulbs:
    kit.light_point((0, -d, y - 0.06), 7, (1.0, 0.95, 0.9), 0.08)
if NEW:
    for sd in (-1, 1):
        for d in (1.4, 4.2, 9.6):
            kit.light_area((sd * (W - 0.06), -d, (0 if d < 5 else LIFT) + 2.24), (2.6, 0.1), (-sd, 0, -0.2), 14)

kit.lightmap_uv(way)
tag = f'way-{STYLE}-lod{LOD}'
stat = kit.bake(way, o['px'], o['samples'], os.path.join(o['out'], f'{tag}-light.png'), target=0.4 if NEW else 0.3, lift=0.07, power=1.05)
kit.bpy.data.objects.remove(occ)
ex = kit.split_export(way, os.path.join(o['out'], f'{tag}.glb'))
json.dump({'asset': tag, 'lod': LOD, 'px': o['px'], 'samples': o['samples'], **ex, 'bake': stat},
          open(os.path.join(o['out'], f'{tag}.json'), 'w'), indent=1)
print('DONE', tag, ex['triangles'], 'tris', len(ex['parts']), 'parts', stat)
