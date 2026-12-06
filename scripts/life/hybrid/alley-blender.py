"""
LIFE · the alley, built as a real scene (round 2 of the hybrid trial, docs/life/hybrid-trial.md).

    python3 scripts/life/hybrid/alley-blender.py <textures dir from alley-tex.py> <out dir> [--preview-only] [--samples N]

Blender (bpy) as a library, no window. It models the alley after the owner's reference (refs2/3cbf55d1): a small paved
square closed by two worn house fronts, the alley 5.6 m wide between them running 48 m to a cross street with a low row
and a palm; stairs, balconies, shutters, air conditioners, pipes, cables, washing strung across, crates, the small
goal, pots, two trees over the square and bougainvillea on the mouth's wall. Cycles bakes a warm low sun and a cool
sky fill (light only, no colour) into one lightmap on a second UV set; the real-time view multiplies it into its tiling
materials (rush-render/look/alley.ts). Output: alley.glb (geometry, two UV sets, vertex colours, material names),
alley-lm.png (the light, stored at half its value), preview.png (the reference's own eye, for the side by side).

Frame: Blender x = -a (a: forward into the alley, west in the game), y = s (to the right, north), z up. glTF turns it
to three's (x, y, z) = (-a, z, -s): the game puts the object at the alley's origin and nothing turns.
"""
import sys, math, random
from pathlib import Path
import numpy as np
import bpy, bmesh
from mathutils import Vector

TEX, OUT = Path(sys.argv[1]), Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
PREVIEW_ONLY = '--preview-only' in sys.argv
SAMPLES = int(sys.argv[sys.argv.index('--samples') + 1]) if '--samples' in sys.argv else 96
R = random.Random(1985)

W, SQ, AF, AE, AX = 2.8, 7.0, 8.0, 56.0, 72.0   # alley half width, square half width, fronts, alley end, far row

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- geometry buffers, one per material ----------
MATS = ['plaster', 'ground', 'wood', 'paint', 'cloth', 'leaves', 'bouga']
buf = {m: {'v': [], 'f': [], 'uv': [], 'col': []} for m in MATS}
TILE = {'plaster': 4.0, 'ground': 3.0, 'wood': 1.0, 'paint': 1.0}

def P(a, s, z):
    return (-a, s, z)

def face(mat, pts, uvs=None, col=(1, 1, 1)):
    """pts in alley frame (a, s, z); uvs per corner or None for a box projection in metres"""
    b = buf[mat]; i0 = len(b['v'])
    vs = [P(*p) for p in pts]
    b['v'] += vs; b['f'].append(tuple(range(i0, i0 + len(vs))))
    if uvs is None:
        n = (Vector(vs[1]) - Vector(vs[0])).cross(Vector(vs[2]) - Vector(vs[0]))
        t = TILE.get(mat, 1.0); ax = max(range(3), key=lambda k: abs(n[k]))
        uvs = [((v[1] if ax == 0 else v[0]) / t, (v[1] if ax == 2 else v[2]) / t) for v in vs]
    b['uv'].append(uvs); b['col'].append(col)

def box(mat, a0, a1, s0, s1, z0, z1, col=(1, 1, 1), skip=()):
    c = {k: (a, s, z) for k, (a, s, z) in {
        0: (a0, s0, z0), 1: (a1, s0, z0), 2: (a1, s1, z0), 3: (a0, s1, z0), 4: (a0, s0, z1), 5: (a1, s0, z1), 6: (a1, s1, z1), 7: (a0, s1, z1)}.items()}
    for name, q in [('bottom', (0, 3, 2, 1)), ('top', (4, 5, 6, 7)), ('s0', (0, 1, 5, 4)), ('a1', (1, 2, 6, 5)), ('s1', (2, 3, 7, 6)), ('a0', (3, 0, 4, 7))]:
        if name in skip: continue
        face(mat, [c[k] for k in q], None, col)

def cyl(mat, p0, p1, r, seg=6, col=(1, 1, 1)):
    A, B = Vector(P(*p0)), Vector(P(*p1)); d = (B - A); L = d.length
    if L < 1e-6: return
    d.normalize(); u = d.orthogonal().normalized(); v = d.cross(u)
    ring = lambda C: [C + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
    ra, rb = ring(A), ring(B)
    b = buf[mat]
    for k in range(seg):
        i0 = len(b['v']); q = [ra[k], ra[(k + 1) % seg], rb[(k + 1) % seg], rb[k]]
        b['v'] += [tuple(x) for x in q]; b['f'].append((i0, i0 + 1, i0 + 2, i0 + 3)); b['uv'].append([(k / seg, 0), ((k + 1) / seg, 0), ((k + 1) / seg, L), (k / seg, L)]); b['col'].append(col)

def card(mat, centre, w, h, yaw, uv=((0, 0), (1, 0), (1, 1), (0, 1)), tilt=0.0, col=(1, 1, 1)):
    """a vertical card centred at (a, s, z), turned by yaw (0: facing along a)"""
    a, s, z = centre; ca, sa = math.cos(yaw), math.sin(yaw)
    du, dv = (-sa * w / 2, ca * w / 2), h / 2
    off = math.sin(tilt) * h / 2
    pts = [(a - du[0] - off * ca, s - du[1] - off * sa, z - dv), (a + du[0] - off * ca, s + du[1] - off * sa, z - dv), (a + du[0] + off * ca, s + du[1] + off * sa, z + dv), (a - du[0] + off * ca, s - du[1] + off * sa, z + dv)]
    face(mat, pts, list(uv), col)

def bush(mat, centre, r, n=3):
    for k in range(n):
        card(mat, centre, r * 2, r * 2, k * math.pi / n + R.uniform(-0.2, 0.2))
    a, s, z = centre; face(mat, [(a - r, s - r, z), (a + r, s - r, z), (a + r, s + r, z), (a - r, s + r, z)], [(0, 0), (1, 0), (1, 1), (0, 1)])

def sag(mat, p0, p1, drop, r=0.012, col=(0.08, 0.08, 0.08), n=8):
    pts = [(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - drop * 4 * t * (1 - t)) for t in [k / n for k in range(n + 1)]]
    for q0, q1 in zip(pts, pts[1:]): cyl(mat, q0, q1, r, 4, col)
    return pts

# props atlas (alley-props.webp, 1024 x 512): crate 0..256, cloths 256..768 (two rows of four, 128 px), railing 768..1024
def atlas(x0, y0, x1, y1): return [(x0 / 1024, 1 - y1 / 512), (x1 / 1024, 1 - y1 / 512), (x1 / 1024, 1 - y0 / 512), (x0 / 1024, 1 - y0 / 512)]
def cloth_uv(k): x, y = 256 + (k % 4) * 128, (k // 4) * 128; return atlas(x + 4, y + 4, x + 124, y + 124)
RAIL = atlas(768, 0, 1024, 256); CRATE = atlas(4, 4, 252, 252)
TERRACOTTA, RUST, GREY, DARK, WHITE, BLUE = (0.55, 0.28, 0.18), (0.32, 0.16, 0.11), (0.62, 0.62, 0.6), (0.035, 0.035, 0.04), (0.82, 0.8, 0.76), (0.16, 0.25, 0.38)

# ---------- the ground ----------
face('ground', [(-3, -SQ, 0), (AF, -SQ, 0), (AF, SQ, 0), (-3, SQ, 0)])
face('ground', [(AF, -W, 0), (AE, -W, 0), (AE, W, 0), (AF, W, 0)])
face('ground', [(AE, -16, 0), (AX, -16, 0), (AX, 16, 0), (AE, 16, 0)])
for (a, s) in [(5.2, -0.6), (6.6, 1.4), (14, 0.2), (30, -0.4)]:
    face('paint', [(a - 0.3, s - 0.45, 0.012), (a + 0.3, s - 0.45, 0.012), (a + 0.3, s + 0.45, 0.012), (a - 0.3, s + 0.45, 0.012)], None, (0.05, 0.05, 0.05))
    for k in range(5): face('paint', [(a - 0.26, s - 0.4 + k * 0.18, 0.016), (a + 0.26, s - 0.4 + k * 0.18, 0.016), (a + 0.26, s - 0.36 + k * 0.18, 0.016), (a - 0.26, s - 0.36 + k * 0.18, 0.016)], None, (0.22, 0.2, 0.19))

# ---------- the houses ----------
def windows(a0, a1, side, s_face, h, every=2.6, ground=False):
    """windows on a wall facing the alley (side -1: the left wall, its face at s_face looking +s)"""
    n = max(1, int((a1 - a0 - 0.8) // every))
    for k in range(n):
        ac = a0 + (a1 - a0) * (k + 0.5) / n
        for z in ([1.1] if ground else []) + [4.1, 7.3, 10.5]:
            if z + 1.7 > h - 0.6: continue
            sf = s_face - side * 0.012; sh = R.random()
            # the dark of the window, its sill, the frame, the shutters (open flat on the wall or closed over it)
            face('paint', [(ac - 0.55, sf, z), (ac + 0.55, sf, z), (ac + 0.55, sf, z + 1.45), (ac - 0.55, sf, z + 1.45)][::(1 if side > 0 else -1)], None, DARK)
            box('plaster', ac - 0.68, ac + 0.68, *(sorted([s_face, s_face - side * 0.12])), z - 0.12, z)
            if sh < 0.45:
                face('wood', [(ac - 0.56, sf - side * 0.02, z), (ac + 0.56, sf - side * 0.02, z), (ac + 0.56, sf - side * 0.02, z + 1.45), (ac - 0.56, sf - side * 0.02, z + 1.45)][::(1 if side > 0 else -1)], [(0, 0), (0.5, 0), (0.5, 1), (0, 1)][::(1 if side > 0 else -1)])
            elif sh < 0.8:
                for d in (-1, 1):
                    x0 = ac + d * 0.58; x1 = ac + d * 1.12
                    face('wood', [(min(x0, x1), sf - side * 0.02, z), (max(x0, x1), sf - side * 0.02, z), (max(x0, x1), sf - side * 0.02, z + 1.45), (min(x0, x1), sf - side * 0.02, z + 1.45)][::(1 if side > 0 else -1)], [(0, 0), (0.24, 0), (0.24, 1), (0, 1)][::(1 if side > 0 else -1)])
            else:
                # a roller shutter half down, grey
                face('wood', [(ac - 0.56, sf - side * 0.02, z + 0.7), (ac + 0.56, sf - side * 0.02, z + 0.7), (ac + 0.56, sf - side * 0.02, z + 1.45), (ac - 0.56, sf - side * 0.02, z + 1.45)][::(1 if side > 0 else -1)], [(0, 0), (0.5, 0), (0.5, 0.5), (0, 0.5)][::(1 if side > 0 else -1)], (0.75, 0.78, 0.8))
            if R.random() < 0.35:   # pots on the sill
                for j in range(3): cyl('paint', (ac - 0.4 + j * 0.4, s_face - side * 0.06, z), (ac - 0.4 + j * 0.4, s_face - side * 0.06, z + 0.16), 0.07, 6, TERRACOTTA); bush('leaves', (ac - 0.4 + j * 0.4, s_face - side * 0.06, z + 0.3), 0.16, 2)

def balcony(a0, a1, side, s_face, z):
    d = 0.95; s0, s1 = sorted([s_face, s_face - side * d])
    box('plaster', a0, a1, s0, s1, z - 0.16, z, (0.92, 0.92, 0.92))
    se = s_face - side * d
    face('cloth', [(a0, se, z), (a1, se, z), (a1, se, z + 1.0), (a0, se, z + 1.0)], [(u * (a1 - a0) / 1.6, v) for (u, v) in [(0, 0), (1, 0), (1, 1), (0, 1)]] and [(768 / 1024 + 0.25 * min(1, (a1 - a0) / 3) * x, y) for (x, y) in [(0, 0.5), (1, 0.5), (1, 1), (0, 1)]])
    for a in (a0, a1): face('cloth', [(a, s_face, z), (a, se, z), (a, se, z + 1.0), (a, s_face, z + 1.0)], [(768 / 1024, 0.5), (0.85, 0.5), (0.85, 1), (768 / 1024, 1)])
    cyl('paint', (a0, se, z + 1.0), (a1, se, z + 1.0), 0.025, 5, (0.12, 0.12, 0.13))
    # washing on the rail and a pot or two
    for k in range(R.randint(1, 3)): card('cloth', (a0 + 0.5 + k * 0.7, se + side * 0.02, z + 0.75), 0.55, 0.7, math.pi / 2, cloth_uv(R.randrange(8)))
    if R.random() < 0.7: cyl('paint', (a1 - 0.4, se + side * 0.25, z), (a1 - 0.4, se + side * 0.25, z + 0.35), 0.16, 8, TERRACOTTA); bush('leaves', (a1 - 0.4, se + side * 0.25, z + 0.7), 0.4, 3)

def ac_unit(a, side, s_face, z):
    s0, s1 = sorted([s_face, s_face - side * 0.32])
    box('paint', a - 0.42, a + 0.42, s0, s1, z, z + 0.52, (0.7, 0.7, 0.68))
    sf = s_face - side * 0.325
    face('paint', [(a - 0.3, sf, z + 0.08), (a + 0.3, sf, z + 0.08), (a + 0.3, sf, z + 0.44), (a - 0.3, sf, z + 0.44)][::(1 if side > 0 else -1)], None, (0.12, 0.12, 0.12))

def door(a0, a1, side, s_face, steps=0, frame=(0.17, 0.3, 0.24)):
    sf = s_face - side * 0.012
    face('paint', [(a0, sf, 0), (a1, sf, 0), (a1, sf, 2.3), (a0, sf, 2.3)][::(1 if side > 0 else -1)], None, (0.02, 0.02, 0.022))
    for a in (a0 - 0.08, a1): box('paint', a, a + 0.08, *sorted([s_face, s_face - side * 0.05]), 0, 2.38, frame)
    box('paint', a0 - 0.08, a1 + 0.08, *sorted([s_face, s_face - side * 0.05]), 2.3, 2.38, frame)
    for k in range(steps):
        box('ground', a0 - 0.25, a1 + 0.25, *sorted([s_face, s_face - side * (0.35 * (steps - k))]), 0.18 * k, 0.18 * (k + 1))

def house(a0, a1, side, h, depth=6.0, setback=0.0, kind=0):
    s_face = side * (W + setback)
    s0, s1 = sorted([s_face, s_face + side * depth])
    box('plaster', a0, a1, s0, s1, 0, h, skip=('bottom',))
    box('paint', a0, a1, *sorted([s_face, s_face - side * 0.06]), h - 0.04, h + 0.12, (0.45, 0.43, 0.4))   # the coping
    box('plaster', a0, a1, *sorted([s_face, s_face - side * 0.04]), 0, 0.5, (0.72, 0.7, 0.68))             # the plinth, grimed
    windows(a0, a1, side, s_face, h, ground=kind % 3 == 1)
    if kind % 2 == 0 and a1 - a0 > 5: door(a0 + 1.0, a0 + 2.0, side, s_face, steps=R.choice([0, 1, 2]))
    if h > 6.5 and R.random() < 0.75: balcony(a0 + 1.2, min(a1 - 0.6, a0 + 1.2 + R.uniform(2.4, 3.6)), side, s_face, 3.2 + 3.2 * R.randint(0, 1))
    if R.random() < 0.6: ac_unit(R.uniform(a0 + 0.8, a1 - 0.8), side, s_face, R.choice([2.5, 5.7]))
    for k in range(R.randint(1, 2)):
        a = R.uniform(a0 + 0.3, a1 - 0.3); cyl('paint', (a, s_face - side * 0.06, 0), (a, s_face - side * 0.06, h), 0.045, 6, (0.34, 0.33, 0.32))
    # a cable along the wall under the first floor, looping between hooks
    sag('paint', (a0, s_face - side * 0.05, 3.0), (a1, s_face - side * 0.05, 3.0), 0.25)

# the square's sides (the houses the side street runs between) and the two fronts facing the viewer
box('plaster', -3, AF, -SQ - 5, -SQ, 0, 6.6, skip=('bottom',)); box('plaster', -3, AF, SQ, SQ + 5, 0, 10.4, skip=('bottom',))
windows(-3, AF, -1, -SQ, 6.6); windows(-3, AF, 1, SQ, 10.4)
FRONT_L, FRONT_R = (-SQ - 5, -W), (W, SQ + 5)
# left front (the ref's left house): a door with its stair, the breeze-block vent, a balcony with washing, a meter box
box('plaster', AF, AF + 9, -SQ - 5, -W, 0, 9.8, skip=('bottom',))
box('paint', AF - 0.06, AF, -SQ, -W, 9.76, 9.92, (0.45, 0.43, 0.4))
face('paint', [(AF - 0.012, -4.6, 0), (AF - 0.012, -3.6, 0), (AF - 0.012, -3.6, 2.4), (AF - 0.012, -4.6, 2.4)], None, (0.02, 0.02, 0.022))
for k in range(7): box('ground', AF - 0.02 - 0.02, AF + 0.02, -4.55, -3.65, 0.17 * k, 0.17 * (k + 1)) if k == 0 else None
for s0 in (-4.68, -3.6): box('paint', AF - 0.05, AF, s0, s0 + 0.08, 0, 2.48, (0.17, 0.3, 0.24))
for i in range(4):
    for j in range(5): face('paint', [(AF - 0.012, -6.4 + j * 0.24, 1.6 + i * 0.24), (AF - 0.012, -6.24 + j * 0.24, 1.6 + i * 0.24), (AF - 0.012, -6.24 + j * 0.24, 1.76 + i * 0.24), (AF - 0.012, -6.4 + j * 0.24, 1.76 + i * 0.24)], None, (0.06, 0.055, 0.05))
box('paint', AF - 0.08, AF, -3.2, -3.05, 1.5, 1.8, (0.3, 0.3, 0.32))
# the balcony across the left front (facing the viewer: its face is at a = AF, so it is laid along s)
box('plaster', AF - 1.0, AF, -6.6, -3.2, 3.05, 3.22, (0.92, 0.92, 0.92))
for s0, s1 in [(-6.6, -3.2)]:
    face('cloth', [(AF - 1.0, s1, 3.22), (AF - 1.0, s0, 3.22), (AF - 1.0, s0, 4.22), (AF - 1.0, s1, 4.22)], [(0.75, 0.5), (1, 0.5), (1, 1), (0.75, 1)])
for k, s in enumerate([-6.1, -5.4, -4.7, -4.0]): card('cloth', (AF - 1.02, s, 3.95), 0.6, 0.85, 0.0, cloth_uv([0, 1, 4, 2][k]))
for s in (-6.3, -3.6): cyl('paint', (AF - 0.5, s, 3.22), (AF - 0.5, s, 3.55), 0.17, 8, TERRACOTTA); bush('leaves', (AF - 0.5, s, 3.9), 0.42, 3)
for z in (4.4, 7.6):
    face('paint', [(AF - 0.012, -5.9, z), (AF - 0.012, -4.7, z), (AF - 0.012, -4.7, z + 1.5), (AF - 0.012, -5.9, z + 1.5)], None, DARK)
    face('wood', [(AF - 0.03, -5.92, z), (AF - 0.03, -4.68, z), (AF - 0.03, -4.68, z + 1.5), (AF - 0.03, -5.92, z + 1.5)], [(0, 0), (0.5, 0), (0.5, 1), (0, 1)])
# right front (the ref's right house): a door up three steps with pots on them, a window with pots, the mouth's garden wall
box('plaster', AF, AF + 8, W, SQ + 5, 0, 8.6, skip=('bottom',))
box('paint', AF - 0.06, AF, W, SQ, 8.56, 8.72, (0.45, 0.43, 0.4))
face('paint', [(AF - 0.012, 5.6, 0.54), (AF - 0.012, 4.6, 0.54), (AF - 0.012, 4.6, 2.9), (AF - 0.012, 5.6, 2.9)], None, (0.02, 0.02, 0.022))
for k in range(3): box('ground', AF - 0.3 * (3 - k) - 0.02, AF, 4.35, 5.85, 0.18 * k, 0.18 * (k + 1))
for k, s in enumerate([4.45, 5.75]): cyl('paint', (AF - 0.65 + k * 0.3, s, 0.36), (AF - 0.65 + k * 0.3, s, 0.6), 0.12, 8, TERRACOTTA); bush('leaves', (AF - 0.65 + k * 0.3, s, 0.85), 0.3, 3)
face('paint', [(AF - 0.012, 3.95, 1.4), (AF - 0.012, 2.95, 1.4), (AF - 0.012, 2.95, 2.5), (AF - 0.012, 3.95, 2.5)], None, DARK)
face('wood', [(AF - 0.03, 3.95, 1.95), (AF - 0.03, 2.95, 1.95), (AF - 0.03, 2.95, 2.5), (AF - 0.03, 3.95, 2.5)], [(0, 0), (0.5, 0), (0.5, 0.5), (0, 0.5)], (0.8, 0.82, 0.85))
box('plaster', AF - 0.15, AF, 2.9, 4.0, 1.28, 1.4)
for j in range(4): cyl('paint', (AF - 0.1, 3.05 + j * 0.27, 1.4), (AF - 0.1, 3.05 + j * 0.27, 1.55), 0.06, 6, TERRACOTTA); bush('leaves', (AF - 0.1, 3.05 + j * 0.27, 1.7), 0.13, 2)
box('paint', AF - 0.1, AF, 6.3, 6.6, 1.6, 2.0, (0.3, 0.22, 0.18))
box('plaster', AF - 0.9, AF, 4.0, 6.8, 3.05, 3.22, (0.92, 0.92, 0.92))
face('cloth', [(AF - 0.9, 4.0, 3.22), (AF - 0.9, 6.8, 3.22), (AF - 0.9, 6.8, 4.22), (AF - 0.9, 4.0, 4.22)], [(0.75, 0.5), (1, 0.5), (1, 1), (0.75, 1)])
for k, s in enumerate([4.5, 5.3, 6.1]): card('cloth', (AF - 0.92, s, 3.95), 0.6, 0.95, 0.0, cloth_uv([3, 5, 6][k]))
box('plaster', AF - 0.5, AF + 1.5, W, W + 0.5, 0, 2.5, (0.85, 0.84, 0.82))      # the garden wall at the mouth
bush('bouga', (AF - 0.3, W + 0.5, 2.3), 0.9, 3); bush('bouga', (AF - 0.1, W + 1.6, 3.6), 1.0, 3); bush('bouga', (AF - 0.05, W + 0.9, 1.2), 0.7, 2)
for z in (4.6, 7.0):
    for s in (4.2, 6.0):
        face('paint', [(AF - 0.012, s + 0.55, z), (AF - 0.012, s - 0.55, z), (AF - 0.012, s - 0.55, z + 1.4), (AF - 0.012, s + 0.55, z + 1.4)], None, DARK)
        if R.random() < 0.6: face('wood', [(AF - 0.03, s + 0.56, z), (AF - 0.03, s - 0.56, z), (AF - 0.03, s - 0.56, z + 1.4), (AF - 0.03, s + 0.56, z + 1.4)], [(0, 0), (0.5, 0), (0.5, 1), (0, 1)])

# the alley's two rows: houses of different heights and setbacks, as the reference steps its balconies
a = AF + 9
for k in range(6):
    L = R.uniform(6, 9.5); house(a, min(AE, a + L), -1, R.choice([7.0, 9.6, 9.6, 12.8]), setback=R.choice([0, 0, 0.35]), kind=k); a += L
    if a >= AE: break
a = AF + 8
for k in range(6):
    L = R.uniform(6, 9.5); house(a, min(AE, a + L), 1, R.choice([7.0, 9.6, 12.8, 9.6]), setback=R.choice([0, 0.3, 0]), kind=k + 1); a += L
    if a >= AE: break
# where the alley comes out: the cross street's low row, a taller block behind, a palm over them
box('plaster', AX, AX + 6, -20, 20, 0, 7.6, (0.95, 0.93, 0.9), skip=('bottom',))
box('plaster', AX + 6, AX + 14, -20, -3, 0, 14, (0.9, 0.9, 0.9), skip=('bottom',))
for s in [-12, -8, -4, 0, 4, 8, 12]:
    for z in (1.0, 4.2):
        face('paint', [(AX - 0.012, s + 0.6, z), (AX - 0.012, s - 0.6, z), (AX - 0.012, s - 0.6, z + 1.5), (AX - 0.012, s + 0.6, z + 1.5)], None, DARK)
for k in range(5): box('plaster', AE, AX - 0.5, -16 - 5, -16, 0, 6.5 + k * 0) if k == 0 else None
box('plaster', AE, AX, -21, -16, 0, 6.5, skip=('bottom',)); box('plaster', AE, AX, 16, 21, 0, 8.2, skip=('bottom',))
pa, ps = 64.0, 1.5
for k in range(8): cyl('paint', (pa, ps + k * 0.04, k * 1.5), (pa, ps + (k + 1) * 0.04, (k + 1) * 1.5), 0.2 - k * 0.012, 7, (0.36, 0.3, 0.25))
for k in range(9):
    yaw = k * 2 * math.pi / 9; card('leaves', (pa + math.cos(yaw) * 1.3, ps + 0.3 + math.sin(yaw) * 1.3, 11.8), 3.0, 1.2, yaw + math.pi / 2, tilt=0.6)

# washing strung across the alley, cables over it
for (a, z) in [(11.5, 4.6), (15.5, 5.4), (21.0, 4.4), (27.5, 6.0), (35.0, 4.9), (44.0, 5.6)]:
    pts = sag('paint', (a, -W, z), (a + R.uniform(-0.6, 0.6), W, z), 0.35, 0.01, (0.15, 0.15, 0.15), 10)
    for t in range(1, 10):
        if R.random() < 0.72:
            q = pts[t]; card('cloth', (q[0], q[1], q[2] - 0.38), R.uniform(0.45, 0.75), R.uniform(0.55, 0.9), math.pi / 2 + R.uniform(-0.15, 0.15), cloth_uv(R.randrange(8)))
for (a0, a1, z) in [(9.5, 13, 7.2), (18, 24, 8.0), (30, 33, 6.8), (40, 47, 7.5)]:
    sag('paint', (a0, -W, z), (a1, W, z - 0.4), 0.6)

# the square's own things: the goal and its ball, the crates, the olive and its barrel, crates at the mouth
ga0, ga1, gs0, gs1, gh = 7.3, 7.95, -6.6, -4.4, 1.15
for s in (gs0, gs1):
    cyl('paint', (ga0, s, 0), (ga0, s, gh), 0.035, 6, RUST); cyl('paint', (ga0, s, gh), (ga1, s, 0.35), 0.03, 6, RUST); cyl('paint', (ga1, s, 0.35), (ga1, s, 0), 0.03, 6, RUST)
cyl('paint', (ga0, gs0, gh), (ga0, gs1, gh), 0.035, 6, RUST); cyl('paint', (ga1, gs0, 0.02), (ga1, gs1, 0.02), 0.03, 6, RUST)
NET = atlas(768, 0, 1024, 128)
face('cloth', [(ga1, gs0, 0), (ga1, gs1, 0), (ga1, gs1, 0.35), (ga1, gs0, 0.35)], [(u, v) for u, v in [(0.75, 0.75), (1, 0.75), (1, 1), (0.75, 1)]])
face('cloth', [(ga0, gs0, gh), (ga0, gs1, gh), (ga1, gs1, 0.35), (ga1, gs0, 0.35)], [(u, v) for u, v in [(0.75, 0.75), (1, 0.75), (1, 1), (0.75, 1)]])
for s in (gs0, gs1): face('cloth', [(ga0, s, 0), (ga1, s, 0), (ga1, s, 0.35), (ga0, s, gh)], [(0.75, 0.75), (0.85, 0.75), (0.85, 0.85), (0.75, 1)])
sp = bpy.data.meshes.new('ball')
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.11)
for f in bm.faces: face('paint', [(-(v.co.x) + 0 + 6.9 - 0, v.co.y - 6.0, v.co.z + 0.12) for v in f.verts][::-1], None, (0.85, 0.83, 0.8))
bm.free()
for k in range(3): box('cloth', 7.4, 7.95, -7.6 + (0.02 if k % 2 else 0), -7.0, 0.3 * k, 0.3 * k + 0.29)
for (a, s, k) in [(8.3, -2.5, 0), (8.3, -1.9, 1), (8.35, -2.45, 2)]:
    z = 0.4 if k == 2 else 0; box('cloth', a, a + 0.55, s, s + 0.55, z, z + 0.38)
box('paint', 8.4, 8.8, -1.25, -0.85, 0, 0.36, BLUE)
cyl('paint', (7.2, -7.9, 0), (7.2, -7.9, 0.62), 0.32, 10, TERRACOTTA)
cyl('paint', (7.6, -8.6 + 0.4, 0), (7.6, -8.6 + 0.4, 0.66), 0.24, 10, (0.38, 0.36, 0.34))
cyl('paint', (7.2, -7.9, 0.62), (7.2, -7.85, 1.4), 0.04, 5, (0.3, 0.24, 0.18))
bush('leaves', (7.2, -7.8, 1.6), 0.6, 3); bush('leaves', (7.0, -7.4, 2.0), 0.45, 3)
# pots along the alley's feet
for (a, side) in [(15, -1), (19, 1), (24, -1), (33, 1), (38, -1), (47, 1), (51, -1)]:
    s = side * (W - 0.35); cyl('paint', (a, s, 0), (a, s, 0.45), 0.22, 8, TERRACOTTA); bush('leaves', (a, s, 0.85), 0.45, 3)
# two trees over the square (their shade is the dapple on its paving) and a third in the alley's depth
for (ta, ts, lean) in [(-2.2, -6.4, 0.9), (-1.6, 6.5, -0.8), (-3.0, -1.0, 0.3), (31, -2.2, 0.2)]:
    cyl('paint', (ta, ts, 0), (ta + 0.4, ts + lean * 0.3, 2.6), 0.16, 7, (0.3, 0.25, 0.2)); cyl('paint', (ta + 0.4, ts + lean * 0.3, 2.6), (ta + 1.2, ts + lean, 4.4), 0.12, 6, (0.3, 0.25, 0.2))
    for k in range(7):
        c = (ta + 1.2 + R.uniform(-1.6, 2.2), ts + lean + R.uniform(-1.8, 1.8) - math.copysign(0.8, ts), R.uniform(4.2, 6.6)); bush('leaves', c, R.uniform(0.9, 1.5), 3)

# ---------- objects, materials ----------
def image(name, path):
    img = bpy.data.images.load(str(path)); img.name = name; return img

imgs = {'plaster': image('plaster', TEX / 'plaster.png'), 'ground': image('ground', TEX / 'ground.png'), 'wood': image('wood', TEX / 'wood.png'),
        'cloth': image('cloth', TEX / 'alley-props.png'), 'leaves': image('leaves', TEX / 'leaves.png'), 'bouga': image('bouga', TEX / 'bouga.png')}

def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.92
    attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
    if name in imgs:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = imgs[name]
        uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'uv'; nt.links.new(uvn.outputs['UV'], tx.inputs['Vector'])
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        nt.links.new(tx.outputs['Color'], mix.inputs[6]); nt.links.new(attr.outputs['Color'], mix.inputs[7]); nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        if name in ('cloth', 'leaves', 'bouga'): nt.links.new(tx.outputs['Alpha'], bsdf.inputs['Alpha'])
    else:
        nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    return m

obj_list = []
for name in MATS:
    b = buf[name]
    if not b['f']: continue
    me = bpy.data.meshes.new(name); me.from_pydata(b['v'], [], b['f']); me.update()
    uv = me.uv_layers.new(name='uv'); col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    li = 0
    for pi, poly in enumerate(me.polygons):
        for j, l in enumerate(poly.loop_indices):
            uv.data[l].uv = b['uv'][pi][j]; c = b['col'][pi]; col.data[l].color = (c[0], c[1], c[2], 1)
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); ob.data.materials.append(material(name)); obj_list.append(ob)

tris = sum(len(b['f']) * 2 for b in buf.values())
print('faces', {k: len(v['f']) for k, v in buf.items()}, 'tris ~', tris)

# the light: a warm sun low behind the viewer's left shoulder, a cool sky
sun_d = bpy.data.lights.new('sun', 'SUN'); sun_d.energy = 6.0; sun_d.color = (1.0, 0.9, 0.8); sun_d.angle = math.radians(0.8)
sun = bpy.data.objects.new('sun', sun_d); scene.collection.objects.link(sun)
EL, AZ = math.radians(47), math.radians(32)   # the reference's sun: high enough to clear the square's left houses, from behind the viewer's left
d = Vector((-math.cos(EL) * math.cos(AZ), math.cos(EL) * math.sin(AZ), -math.sin(EL)))
# (pointing: forward into the alley (−x), toward the right (+y), down) — it comes from behind-left
sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = d.to_track_quat('-Z', 'Y')
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.42, 0.56, 0.82, 1); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.32
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = SAMPLES
scene.view_settings.view_transform = 'AgX' if 'AgX' in [v.identifier for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'

# the reference's own eye (preview): 0.8 m up at the square's back, looking down the alley, a 39 degree vertical view
cam_d = bpy.data.cameras.new('eye'); cam_d.sensor_fit = 'VERTICAL'; cam_d.angle = math.radians(39)
cam = bpy.data.objects.new('eye', cam_d); scene.collection.objects.link(cam); scene.camera = cam
cam.location = Vector(P(-1.6, 0.1, 0.8)); cam.rotation_mode = 'XYZ'; cam.rotation_euler = (math.radians(90), 0, math.radians(90))
cam_d.shift_y = 0.044
scene.render.resolution_x, scene.render.resolution_y = 1004, 392
scene.render.filepath = str(OUT / 'preview.png'); scene.cycles.samples = min(SAMPLES, 48)
bpy.ops.render.render(write_still=True)
print('preview written')
if PREVIEW_ONLY: sys.exit(0)

# ---------- the bake: one object, a lightmap UV, light only ----------
for ob in obj_list: ob.select_set(True)
bpy.context.view_layer.objects.active = obj_list[0]
bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = 'alley'
lm = ob.data.uv_layers.new(name='lm'); ob.data.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.0015)
bpy.ops.object.mode_set(mode='OBJECT')
LM = 2048
img = bpy.data.images.new('lm', LM, LM, float_buffer=True)
for m in ob.data.materials:
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; n.select = True; nt.nodes.active = n
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'lm'; nt.links.new(uvn.outputs['UV'], n.inputs['Vector'])
scene.cycles.samples = SAMPLES
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True, uv_layer='lm')
px = np.array(img.pixels[:], np.float32).reshape(LM, LM, 4)[::-1, :, :3]
np.save(OUT / 'lm.npy', px)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'alley.blend'))
# export: geometry, both UV sets, the vertex colours, material names only (the game brings its own textures)
ob.data.uv_layers.active = ob.data.uv_layers['uv']; ob.data.uv_layers['uv'].active_render = True
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT / 'alley.glb'), export_format='GLB', use_selection=True, export_texcoords=True, export_normals=False,
                          export_materials='EXPORT', export_image_format='NONE', export_vertex_color='ACTIVE', export_yup=True, export_apply=True)
print('exported', OUT / 'alley.glb')
