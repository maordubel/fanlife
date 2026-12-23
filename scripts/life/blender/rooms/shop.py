"""LIFE · the shop's room (both the club shop and the FAN LIFE store), at real scale, baked. It is the pilot room of the
visual target (rule life-visual-target §4; target pictures 03, 04, 05): every wall does something, a real ceiling,
pools of warm light from the track spots, a contact shadow under every piece, the sun in through the glass onto a floor
with a soft sheen.

  blender -b --factory-startup --python scripts/life/blender/rooms/shop.py -- --lod 0 --px 1024 --samples 96 --out DIR

The frame is the shop's own (`lib/life/hood/places/shop.ts → shopPlan`): u along the front from the lot's near edge
(0 … 13), v in from the front wall (0 … 15), height from the shop's floor. Here plan x = u and plan z = v; the game puts
the room at (lot.x0, y, frontZ). It is built only where the plan has a wall or a free stretch of wall: the shirt wall,
the centre table, the scarf rail, the cap shelf, the cases, the counter and the booth stay the game's (they are blocks he
walks round, and the shirts take the real kit drawings), and this adds round them what a shop's walls carry — shelves of
folded shirts by the door, rows of scarves high on three walls, a ball shelf, a wall case of old things and big framed
photographs in the heritage corner, the shelf behind the till — and the ceiling: tiles, a duct, LED tubes and the spots'
rails. The club's colours are the game's (`clubp`, `clubs`); the walls are plaster or brick by the shop (`wall`). The
two shelf units are blocks in the plan too (`piles-l`, `piles-r`, `balls`), so nothing here stands where he walks.
"""
import json
import math
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import B, Builder, surface  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

o = kit.args()
LOD = o['lod']
DETAIL = LOD == 0
kit.reset()
W, D, T, CEIL = 13.0, 15.0, 0.16, 3.4
IL, IR, IB = T + 0.006, W - T - 0.006, D - T - 0.006  # 6 mm in from the inner faces of the left, right and back walls

surface('pfloor', (0.55, 0.54, 0.52), 0.35)     # polished concrete (pbr-values: concrete 0.5; sealed, rough 0.3-0.4)
surface('wall', (0.85, 0.84, 0.8), 0.9)        # plaster, or brick in the FAN LIFE store (the game's set)
surface('ceil', (0.88, 0.88, 0.86), 0.9)       # ceiling tiles (the game tints them dark in the FAN LIFE store)
surface('grid', (0.75, 0.75, 0.73), 0.6)       # the tiles' T-bar grid
surface('black', (0.04, 0.04, 0.045), 0.5)
surface('steel', (0.6, 0.61, 0.62), 0.45, 1.0)  # galvanised duct (pbr-values: steel 0.56-0.6)
surface('wood', (0.5, 0.36, 0.24), 0.7)        # shelf boards (the game's wood set)
surface('lamp', (0.95, 0.96, 0.97), 0.3)       # LED tubes (the game makes them glow)
surface('clubp', (0.6, 0.12, 0.14), 0.85)      # cotton in the club's first colour (the game sets it)
surface('clubs', (0.92, 0.92, 0.9), 0.85)
surface('paper', (0.86, 0.84, 0.78), 0.85)     # white stock, photo mounts, leather of the old balls
surface('photo', (0.45, 0.4, 0.33), 0.5)       # the photographs (sepia, behind glass)
surface('glass', (0.85, 0.9, 0.92), 0.05, 0.0, 'glass')

b = Builder(detail=DETAIL)
sh = Builder(detail=DETAIL)  # the shell (floor, walls, ceiling) is baked on a map of its own: the big surfaces get the pixels
SEP = 1 if DETAIL else 2  # the phone's build: every other scarf, fewer piles


def sphere(at, r, mat):
    g = bmesh.ops.create_uvsphere(b.bm, u_segments=12 if DETAIL else 7, v_segments=8 if DETAIL else 5, radius=r,
                                  matrix=Matrix.Translation(B(*at)))
    b._finish(g['verts'], mat, 0)


# ---- the shell: the floor, the three walls' inner faces (the front is the game's glass), skirting, the ceiling
sh.box(IL, IR, 0.0, IB, -0.03, 0.0, 'shell.pfloor')
# a skin 6 mm proud of the game's own walls, so the two never fight for the same depth
sh.box(T, IL, T, D - T, 0, CEIL, 'shell.wall')
sh.box(IR, W - T, T, D - T, 0, CEIL, 'shell.wall')
sh.box(T, W - T, IB, D - T, 0, CEIL, 'shell.wall')
for (x0, x1, z0, z1) in ((IL, IL + 0.015, T, IB), (IR - 0.015, IR, T, IB), (IL, IR, IB - 0.015, IB)):
    b.box(x0, x1, z0, z1, 0, 0.1, 'base.black')
sh.box(IL, IR, T, IB, CEIL, CEIL + 0.04, 'shell.ceil')
if DETAIL:  # the T-bar grid every 60 cm
    u = IL + 0.6
    while u < IR:
        b.box(u - 0.012, u + 0.012, T, IB, CEIL - 0.012, CEIL, 'base.grid'); u += 0.6
    v = T + 0.6
    while v < IB:
        b.box(IL, IR, v - 0.012, v + 0.012, CEIL - 0.012, CEIL, 'base.grid'); v += 0.6
# the duct down the middle on its straps (flat, 20 cm deep: the one lens rides at 3.06 m and passes under it), and the LED
# tubes across the floor
b.box(6.2, 6.8, 0.4, D - 0.4, CEIL - 0.2, CEIL - 0.02, 'base.steel', bevel=0.01)
for v in range(1, 15, 2):
    b.box(6.18, 6.82, v, v + 0.04, CEIL - 0.215, CEIL - 0.2, 'base.steel')
TUBES = [(2.0, 3.0), (2.0, 7.0), (2.0, 10.5), (9.6, 3.0), (9.6, 7.0)]
for (u0, v0) in TUBES:
    b.box(u0, u0 + 1.5, v0 - 0.06, v0 + 0.06, CEIL - 0.06, CEIL, 'base.black')
    b.box(u0 + 0.03, u0 + 1.47, v0 - 0.045, v0 + 0.045, CEIL - 0.075, CEIL - 0.06, 'base.lamp')
# the spots' rails (the game's own come down when this arrives) and a head every 1.1 m, aimed at the walls
SPOTS = []
for u, aim in ((3.5, -1), (9.5, 1)):
    b.box(u - 0.025, u + 0.025, 1.0, 14.0, CEIL - 0.05, CEIL, 'base.black')
    v = 1.5
    while v < 14.0:
        b.box(u - 0.01, u + 0.01, v - 0.01, v + 0.01, CEIL - 0.16, CEIL - 0.05, 'base.black')
        c = B(u, v, CEIL - 0.2)
        tilt = 0.45 if len(SPOTS) % 2 == 0 else 0.08  # every other head down at the floor: pools on the floor and the walls
        d = Vector((aim * tilt, 0, -1)).normalized()
        rot = d.to_track_quat('Z', 'Y').to_matrix()
        g = bmesh.ops.create_cone(b.bm, cap_ends=True, cap_tris=False, segments=12 if DETAIL else 6, radius1=0.045,
                                  radius2=0.04, depth=0.16, matrix=Matrix.Translation(c) @ rot.to_4x4())
        b._finish(g['verts'], 'base.black', 0)
        SPOTS.append((u, v, aim * tilt))
        v += 1.1


# ---- the folded stock: a shelf unit by the door on each side (the plan's `piles-l`, `piles-r`)
def shelf_unit(x0, x1, z0, z1, side, seed):
    """uprights and five boards, a pile of folded shirts every 45 cm, the colours turning per board"""
    wall = x0 if side < 0 else x1
    front = x1 if side < 0 else x0
    for z in (z0, z1 - 0.03, (z0 + z1) / 2):
        b.box(min(wall, front), max(wall, front), z, z + 0.03, 0, 2.2, 'base.black')
    boards = (0.12, 0.55, 0.98, 1.41, 1.84)
    for k, h in enumerate(boards):
        b.box(min(wall, front), max(wall, front), z0, z1, h, h + 0.025, 'base.wood', bevel=0.004)
        if h > 1.8:
            continue
        cols = ['base.clubp', 'base.clubs', 'base.paper', 'base.black', 'base.clubp'][(k + seed) % 5:] + \
               ['base.clubp', 'base.clubs', 'base.paper', 'base.black', 'base.clubp'][:(k + seed) % 5]
        z = z0 + 0.08
        i = 0
        while z + 0.36 < z1 - 0.04:
            if DETAIL or i % 2 == 0:
                n = 4 + (i * 7 + k * 3 + seed) % 4
                mat = cols[i % len(cols)]
                xc = (wall + front) / 2 + side * 0.01
                for j in range(n):
                    yy = h + 0.025 + j * 0.042
                    jitter = ((j * 13 + i * 5) % 5 - 2) * 0.006
                    b.box(xc - 0.15 + jitter, xc + 0.15 + jitter, z, z + 0.36, yy, yy + 0.04, mat)
                    if DETAIL and j == n - 1:  # the collar of the top shirt, in the other colour
                        b.box(xc - 0.03, xc + 0.03, z + 0.12, z + 0.24, yy + 0.04, yy + 0.046,
                              'base.clubs' if mat == 'base.clubp' else 'base.clubp')
            z += 0.45
            i += 1


shelf_unit(IL, IL + 0.38, 1.3, 3.9, -1, 0)
shelf_unit(IR - 0.38, IR, 1.3, 4.2, 1, 2)


# ---- scarves hung flat in a row high on the wall: the club's two colours in bands, a fringe at the foot
def scarf_row(axis, at, a0, a1, y0=2.38, y1=3.22, face=1):
    """`axis` 'z': along a side wall at u = `at`; 'x': along the back wall at v = `at`; `face` the way into the room"""
    w, gap = 0.17, 0.045
    n = int((a1 - a0 + gap) / (w + gap))
    for i in range(0, n, SEP):
        s = a0 + i * (w + gap)
        e = s + w
        swap = i % 3 == 2  # every third the other way round
        p, q = ('base.clubs', 'base.clubp') if swap else ('base.clubp', 'base.clubs')
        dy = 0.015 * ((i * 7) % 3)
        bands = [(y0 + dy, y0 + 0.16 + dy, p), (y0 + 0.16 + dy, y0 + 0.24 + dy, q), (y0 + 0.24 + dy, y1 - 0.24, p),
                 (y1 - 0.24, y1 - 0.16, q), (y1 - 0.16, y1, p)] if DETAIL else \
                [(y0 + dy, y1, p), (y1 - 0.24, y1 - 0.16, q)]
        for (ya, yb, m) in bands:
            d0, d1 = (0.0, 0.012) if DETAIL or m == p else (0.012, 0.016)
            if axis == 'z':
                b.box(at + face * d0, at + face * d1, s, e, ya, yb, m)
            else:
                b.box(s, e, at - d1, at - d0, ya, yb, m)
        if DETAIL:  # the fringe
            for f in range(6):
                fs = s + 0.01 + f * 0.027
                if axis == 'z':
                    b.box(at, at + face * 0.006, fs, fs + 0.012, y0 - 0.07 + dy, y0 + dy, p)
                else:
                    b.box(fs, fs + 0.012, at - 0.006, at, y0 - 0.07 + dy, y0 + dy, p)
    # the rail they hang from
    if axis == 'z':
        b.box(at + face * 0.01, at + face * 0.035, a0 - 0.05, a1 + 0.05, y1 + 0.01, y1 + 0.035, 'base.steel')
    else:
        b.box(a0 - 0.05, a1 + 0.05, at - 0.035, at - 0.01, y1 + 0.01, y1 + 0.035, 'base.steel')


scarf_row('z', IL, 1.3, 10.6, face=1)
scarf_row('z', IR, 1.3, 11.4, face=-1)
scarf_row('x', IB, 10.25, 12.7)

# ---- pennants along the back wall over the old shirts, points down
for i in range(0, 12, SEP):
    u = 0.45 + i * 0.36
    m = 'base.clubp' if i % 2 == 0 else 'base.clubs'
    for j in range(5):  # a pennant as five narrowing strips: wide at the top, a point at the foot
        w = 0.26 - j * 0.05
        b.box(u - w / 2, u + w / 2, IB - 0.012, IB, 3.18 - (j + 1) * 0.07, 3.18 - j * 0.07, m)
b.box(0.3, 4.75, IB - 0.02, IB - 0.005, 3.18, 3.2, 'base.steel')

# ---- the ball shelf on the right wall between the mirror and the booth (the plan's `balls`)
bx0, bx1, bz0, bz1 = IR - 0.32, IR, 9.95, 11.45
for z in (bz0, bz1 - 0.03):
    b.box(bx0, bx1, z, z + 0.03, 0, 2.2, 'base.black')
for k, h in enumerate((0.45, 0.95, 1.45, 1.95)):
    b.box(bx0, bx1, bz0, bz1, h, h + 0.025, 'base.wood', bevel=0.004)
    for i in range(3 if DETAIL or k % 2 == 0 else 1):
        z = bz0 + 0.27 + i * 0.47
        sphere(((bx0 + bx1) / 2, z, h + 0.025 + 0.11), 0.11, 'base.paper' if (i + k) % 2 else 'base.clubs')
        if DETAIL:  # the panels' seams in the club's colour
            b.box((bx0 + bx1) / 2 - 0.112, (bx0 + bx1) / 2 - 0.1, z - 0.03, z + 0.03, h + 0.1, h + 0.17, 'base.clubp')

# ---- the heritage corner: a wall case of old things under the game's frames, big framed photographs above them
cx0, cx1, cz0, cz1, cy0, cy1 = IL, IL + 0.3, 11.2, 14.4, 0.9, 1.36
b.box(cx0, cx1, cz0, cz1, cy0 - 0.06, cy0, 'base.wood', bevel=0.004)
b.box(cx0, cx1, cz0, cz1, cy1, cy1 + 0.04, 'base.wood', bevel=0.004)
for z in (cz0, cz1 - 0.03):
    b.box(cx0, cx1, z, z + 0.03, cy0, cy1, 'base.wood')
b.box(cx1 - 0.008, cx1, cz0 + 0.03, cz1 - 0.03, cy0, cy1, 'base.glass')
sphere((cx0 + 0.15, cz0 + 0.4, cy0 + 0.1), 0.1, 'base.paper')       # the old leather ball
sphere((cx0 + 0.15, cz1 - 0.5, cy0 + 0.1), 0.1, 'base.paper')
for i, z in enumerate((cz0 + 0.9, cz0 + 1.45, cz0 + 2.0)):           # pennants, a ticket book, a programme
    for j in range(4):
        w = 0.22 - j * 0.05
        b.box(cx0 + 0.005, cx0 + 0.012, z - w / 2, z + w / 2, cy1 - 0.05 - (j + 1) * 0.06, cy1 - 0.05 - j * 0.06,
              'base.clubp' if i != 1 else 'base.clubs')
    b.box(cx0 + 0.05, cx0 + 0.25, z - 0.12, z + 0.12, cy0, cy0 + 0.012, 'base.paper' if i != 2 else 'base.photo')
for i, (z0, z1) in enumerate(((11.3, 12.35), (12.55, 13.6))):        # two big photographs of the stand
    b.box(IL, IL + 0.035, z0, z1, 2.2, 3.1, 'base.black', bevel=0.004)
    b.box(IL + 0.035, IL + 0.04, z0 + 0.07, z1 - 0.07, 2.27, 3.03, 'base.paper')
    b.box(IL + 0.04, IL + 0.045, z0 + 0.12, z1 - 0.12, 2.32, 2.98, 'base.photo')

# ---- behind the till: a shelf of boxed stock and folded shirts at a clerk's height
for h in (1.05, 1.5, 1.95):
    b.box(5.7, 9.3, IB - 0.3, IB, h, h + 0.025, 'base.wood', bevel=0.004)
    for i in range(0, 7, SEP):
        u = 5.85 + i * 0.5
        if h < 1.9:
            n = 3 + (i * 3 + int(h * 10)) % 3
            for j in range(n):
                b.box(u, u + 0.36, IB - 0.28, IB - 0.02, h + 0.025 + j * 0.042, h + 0.065 + j * 0.042,
                      ['base.clubp', 'base.clubs', 'base.black'][(i + j // 2) % 3])
        else:  # shoe boxes on the top board
            b.box(u, u + 0.34, IB - 0.25, IB - 0.03, h + 0.025, h + 0.15, 'base.paper' if i % 2 else 'base.black')
for u in (5.7, 9.27):
    b.box(u, u + 0.03, IB - 0.3, IB, 0.9, 2.2, 'base.black')
room = b.object('shop')
shell = sh.object('shell')

# ---- bake-only occluders: the front wall with its glass and door, the roof, and every block of the game's (plan things)
oc = Builder(detail=False)
surface('occ', (0.6, 0.6, 0.58), 0.8)
for (u0, u1) in ((0.0, 0.5), (4.23, 4.35), (6.15, 6.27), (12.5, 13.0)):
    oc.box(u0, u1, -0.16, 0.0, 0, CEIL, 'occ.occ')
oc.box(0, 13, -0.16, 0.0, 2.9, CEIL, 'occ.occ')
for (u0, u1) in ((0.5, 4.23), (6.27, 12.5)):
    oc.box(u0, u1, -0.16, 0.0, 0, 0.45, 'occ.occ')
oc.box(0, 13, -0.2, 15.2, CEIL + 0.04, CEIL + 0.3, 'occ.occ')
E, F = 4.0, 7.0
island = 5.25
THINGS = [  # (u0, u1, v0, v1, h, solid?) from shopPlan('club'): solid blocks fill to h, tables keep a top and legs
    (1.2, 2.4, 0.35, 1.1, 1.7, 'stand'), (10.6, 11.8, 0.35, 1.1, 1.7, 'stand'), (3.6, 4.4, 2.2, 3.0, 1.6, 'stand'),
    (9.2, 11.6, 2.6, 3.1, 0.45, 'table'),
    (0.2, 0.75, E + 0.4, E + F - 0.4, 2.2, 'rack'), (island - 1.4, island + 1.4, E + 2.2, E + 3.6, 0.85, 'table'),
    (8.6, 9.0, E + 1.0, E + 4.6, 1.8, 'rack'), (W - 0.65, W - 0.2, E + 0.6, E + 3.6, 1.9, 'block'),
    (2.2, 3.6, E + 4.6, E + 6.2, 1.1, 'block'), (0.6, 3.2, D - 1.0, D - 0.3, 1.05, 'block'),
    (3.4, 4.6, E + F + 1.2, E + F + 2.4, 0.9, 'block'), (5.6, 9.4, E + F + 1.3, E + F + 2.1, 1.05, 'block'),
    (10.0, 10.15, E + F + 0.6, D - 0.2, 2.2, 'block'), (10.0, W - 0.2, D - 0.35, D - 0.2, 2.2, 'block'),
    (12.0, 12.6, 11.8, 13.0, 0.47, 'block'),
]
for (u0, u1, v0, v1, h, k) in THINGS:
    if k == 'block':
        oc.box(u0, u1, v0, v1, 0.0, h, 'occ.occ')
    elif k == 'table':
        oc.box(u0, u1, v0, v1, h - 0.05, h, 'occ.occ')
        for (lu, lv) in ((u0, v0), (u1 - 0.06, v0), (u0, v1 - 0.06), (u1 - 0.06, v1 - 0.06)):
            oc.box(lu, lu + 0.06, lv, lv + 0.06, 0, h, 'occ.occ')
        oc.box(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, h, h + 0.2, 'occ.occ')  # the folded stacks on it
    elif k == 'rack':  # a rail of shirts: cloth from 0.3 m to the rail
        oc.box(u0, u1, v0, v1, 0.3, h, 'occ.occ')
    else:  # a torso on a pole on a plinth
        cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
        oc.box(cu - 0.36, cu + 0.36, cv - 0.28, cv + 0.28, 0, 0.19, 'occ.occ')
        oc.box(cu - 0.03, cu + 0.03, cv - 0.03, cv + 0.03, 0.19, 1.05, 'occ.occ')
        oc.box(cu - 0.22, cu + 0.22, cv - 0.12, cv + 0.12, 1.05, 1.68, 'occ.occ')
occ = oc.object('occluders', uv=False)

# ---- the light: low sun in through the glass from the street, the sky, the spots' warm pools, the tubes
kit.world_hdri(o['hdri'], 0.7)
sun = kit.bpy.data.lights.new('sun', 'SUN')
sun.energy, sun.angle, sun.color = 4.5, math.radians(1.5), (1.0, 0.88, 0.72)
so = kit.bpy.data.objects.new('LGT_Sun', sun)
# from the street side (−v), 28° up, a little from the left: long patches of sun across the floor from the windows
dirv = Vector((0.35, -1.0, -0.53)).normalized()
so.rotation_euler = (-dirv).to_track_quat('Z', 'Y').to_euler()
kit.bpy.context.scene.collection.objects.link(so)
kit.light_area((W / 2, 0.15, 1.6), (12.0, 2.4), (0, 1, -0.15), 500)  # the street's bright sky in the glass
for (u, v, aim) in SPOTS:
    s = kit.bpy.data.lights.new('spot', 'SPOT')
    s.energy, s.color, s.spot_size, s.spot_blend, s.shadow_soft_size = 140, (1.0, 0.8, 0.6), math.radians(48), 0.35, 0.04
    lo = kit.bpy.data.objects.new('LGT_Spot', s)
    lo.location = B(u + aim * 0.12, v, CEIL - 0.25)
    d = Vector((aim, 0, -1)).normalized()
    lo.rotation_euler = (-d).to_track_quat('Z', 'Y').to_euler()
    kit.bpy.context.scene.collection.objects.link(lo)
for (u0, v0) in TUBES:
    kit.light_area((u0 + 0.75, v0, CEIL - 0.09), (1.4, 0.1), (0, 0, -1), 70, (0.95, 0.97, 1.0))

if o.get('shot'):  # a look at the room with its own lights (no bake, no export): `--shot out.png --cam u,v,h --look u,v,h`
    sc = kit.bpy.context.scene
    sc.cycles.samples, sc.cycles.use_denoising = int(o['samples']), True
    sc.render.resolution_x, sc.render.resolution_y = 1366, 768
    sc.view_settings.view_transform, sc.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    cam = kit.bpy.data.objects.new('cam', kit.bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = float(o.get('lens', 18))
    pc, pl = (B(*map(float, o[k].split(','))) for k in ('cam', 'look'))
    cam.location = pc; cam.rotation_euler = (pl - pc).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = o['shot']
    kit.bpy.ops.render.render(write_still=True)
    print('SHOT', o['shot'])
    raise SystemExit(0)
kit.lightmap_uv(room)
kit.lightmap_uv(shell, margin=0.01)
tag = f'shop-lod{LOD}'
# the fittings' map; then the shell's, darker at its median so the spots' pools and the sun stand out of it
stat = kit.bake(room, o['px'], o['samples'], os.path.join(o['out'], f'{tag}-light.png'), target=0.78, lift=0.22)
stat_shell = kit.bake(shell, o['px'], o['samples'], os.path.join(o['out'], f'{tag}-shell-light.png'), target=0.58, lift=0.12)
kit.bpy.data.objects.remove(occ)
ex = kit.split_export([room, shell], os.path.join(o['out'], f'{tag}.glb'))
json.dump({'asset': tag, 'lod': LOD, 'px': o['px'], 'samples': o['samples'], **ex, 'bake': stat, 'bakeShell': stat_shell, 'extraLights': ['shell']},
          open(os.path.join(o['out'], f'{tag}.json'), 'w'), indent=1)
print('DONE', tag, ex['triangles'], 'tris', len(ex['parts']), 'parts', stat)
