"""LIFE · Har-Tov, precision machining, HaTehiya 14 (rule life-hartov-front).

The front of the works opposite Bloomfield, and the room its open door shows, measured off the works' own photograph of its
entrance (400 px to the metre): the board, the two leaves in their blue frame, the barred windows, the painted concrete.
x runs along the wall from its left end as the street sees it, y into the building, z up. Two bays of the city kit: 6.65 m by 3.5 m.

  python -I build.py --out DIR [--px 1024] [--samples 64] [--look]
Writes front.png / inside.png (baked), glass.png, hartov.glb without pictures; pack.py makes what the game loads.
"""
import bpy, bmesh, math, random, sys, argparse
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--px', type=int, default=1024); ap.add_argument('--samples', type=int, default=64); ap.add_argument('--look', action='store_true')
A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
bpy.ops.wm.read_factory_settings(use_empty=True); rnd = random.Random(14)
W, H = 6.654, 3.5
S = 2.0                                   # where the board starts along the wall
SIGN = (S, S + 2.46, 2.25, 3.03)
DOOR = (S + .39, S + 2.46); WL = (.78, S + .39); WR = (S + 2.86, 6.28); SILL = .75

def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)) + (1,)
def mat(name, a, b=None, scale=3., grime=0., glow=0., streak=False, rows=None):
    """a paint: its colour, the colour it has gone to, and the dirt from the ground up"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; p.inputs['Roughness'].default_value = .8
    p.inputs['Specular IOR Level'].default_value = 0
    if glow: p.inputs['Emission Color'].default_value = srgb(a); p.inputs['Emission Strength'].default_value = glow; p.inputs['Base Color'].default_value = srgb(a); return m
    g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .16 if streak else 1); l.new(g.outputs['Position'], mp.inputs['Vector'])
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .66; l.new(mp.outputs['Vector'], t.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = srgb(a); r.color_ramp.elements[1].color = srgb(b or a); l.new(t.outputs['Fac'], r.inputs['Fac']); out = r.outputs['Color']
    if rows:   # boards or tiles: a dark joint every so many metres along x and y
        for axis, step, wide in rows:
            sp = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], sp.inputs[0]); w = n.new('ShaderNodeMath'); w.operation = 'PINGPONG'; w.inputs[1].default_value = step / 2; l.new(sp.outputs[axis], w.inputs[0])
            c = n.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = wide; l.new(w.outputs[0], c.inputs[0]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = srgb('#2c2925'); l.new(c.outputs[0], mx.inputs[0]); l.new(out, mx.inputs[6]); out = mx.outputs[2]
    if grime:
        sp = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], sp.inputs[0]); q = n.new('ShaderNodeMapRange'); q.inputs[1].default_value = 0; q.inputs[2].default_value = 1.1; q.inputs[3].default_value = grime; q.inputs[4].default_value = 0; l.new(sp.outputs[2], q.inputs[0])
        k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(q.outputs[0], k.inputs[0]); l.new(t.outputs['Fac'], k.inputs[1]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = srgb('#3f3a33'); l.new(k.outputs[0], mx.inputs[0]); l.new(out, mx.inputs[6]); out = mx.outputs[2]
    l.new(out, p.inputs['Base Color']); return m
M = {k: mat(k, *a, **kw) for k, a, kw in [
    ('paint', ('#566b7a', '#46596a'), dict(scale=2.2, grime=1.1, streak=True)), ('lintel', ('#8b959d', '#727e88'), dict(scale=2.5, streak=True)),
    ('blue', ('#2f6ba6', '#25568a'), dict(scale=6, grime=.8)), ('deep', ('#2a4a6b', '#223c58'), dict(scale=6, grime=.8)), ('bar', ('#8fa3b4', '#74889a'), dict(scale=9)),
    ('white', ('#dedfda', '#c9cac3'), dict(scale=4, grime=.5)), ('cream', ('#d9dccb', '#c6cab8'), dict(scale=3, grime=.8)), ('navy', ('#26406e', '#1d3258'), dict(scale=4, grime=.6)),
    ('alu', ('#b9bec1', '#8f979c'), dict(scale=7)), ('steel', ('#7c8286', '#565c60'), dict(scale=12)), ('dark', ('#24272a', '#34383b'), dict(scale=9)), ('maroon', ('#6b2326', '#53191d'), dict(scale=7)),
    ('wood', ('#7a5638', '#4e3625'), dict(scale=8)), ('ceil', ('#4a3528', '#35271f'), dict(scale=3, rows=[(0, .12, .012)])), ('floor', ('#a79f90', '#857d70'), dict(scale=2.4, rows=[(0, .3, .005), (1, .3, .005)])),
    ('wall', ('#d8d5ca', '#bdb8aa'), dict(scale=1.8, grime=.9)), ('red', ('#c22f27', '#a3241f'), dict(scale=8)), ('crate', ('#2f6fb0', '#255c95'), dict(scale=8)), ('tube', ('#eef6ff',), dict(glow=5.)), ('screen', ('#4f86b8',), dict(glow=.7)),
    ('beacon', ('#e0701c',), dict(glow=.9)), ('pane', ('#dfe9ee',), dict(glow=.8)), ('frost', ('#a3aba8', '#8b9491'), dict(scale=30, grime=.4)), ('leaf', ('#4f8a36', '#33662a'), dict(scale=14)), ('rust', ('#8a5237', '#6b3d2a'), dict(scale=16)), ('step', ('#8f8a80', '#6e6a62'), dict(scale=5, grime=.6))]}
parts = {'front': [], 'inside': []}; BIN = 'front'
def add(bm, m, name, keep=1.):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(M[m]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o['tex'] = keep; parts[BIN].append(o); return o
def box(m, x0, x1, y0, y1, z0, z1, bev=0., tex=1., drop='', turn=None):
    """`drop`: the faces nobody can see (x X y Y z Z), left out"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)))
    bm.normal_update(); d = {'x': (-1, 0, 0), 'X': (1, 0, 0), 'y': (0, -1, 0), 'Y': (0, 1, 0), 'z': (0, 0, -1), 'Z': (0, 0, 1)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(f.normal.dot(Vector(d[c])) > .9 for c in drop)], context='FACES')
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2], offset=bev, segments=1, affect='EDGES')
    if turn: bmesh.ops.transform(bm, matrix=Matrix.Translation(turn[0]) @ Matrix.Rotation(turn[1], 4, turn[2] if len(turn) > 2 else 'Z') @ Matrix.Translation(-Vector(turn[0])), verts=bm.verts)
    return add(bm, m, m, tex)
def cyl(m, at, r, L, axis='Z', seg=12, r2=None, tex=1., ends=True):
    bm = bmesh.new(); rot = {'Z': Matrix(), 'X': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'Y': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
    bmesh.ops.create_cone(bm, cap_ends=ends, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=L, matrix=Matrix.Translation(at) @ rot); 
    for f in bm.faces: f.smooth = len(f.verts) == 4 and seg > 8
    return add(bm, m, m, tex)
def wire(m, pts, r, seg=4):
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); v = b - a; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r, radius2=r, depth=v.length, matrix=Matrix.Translation((a + b) / 2) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4()); add(bm, m, m, .15)
def text(m, s, at, size, turn, flat=.004):
    c = bpy.data.curves.new(s, 'FONT'); c.body = s; c.size = size; c.extrude = flat; c.resolution_u = 2; o = bpy.data.objects.new(s, c); o.matrix_world = Matrix.Translation(at) @ turn; bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M[m]); q = bpy.data.objects.new(s, me); bpy.context.scene.collection.objects.link(q); q['tex'] = .5; parts[BIN].append(q)

# ─────────── the front: painted concrete with its pilasters, the lintel over everything
T = .22                                   # how thick the wall is; its face is the kit's own wall plane, y = 0
box('paint', 0, .37, -.09, T, 0, H, drop='Yz'); box('paint', S + 2.475, S + 2.85, -.09, T, 0, H, drop='Yz'); box('paint', 6.40, W, -.05, T, 0, H, drop='Yz')
box('lintel', .37, S + 2.475, -.0, T, 2.25, H, drop='YxX'); box('lintel', S + 2.85, 6.40, 0, T, 2.25, H, drop='YxX')
box('lintel', .37, S + .39, 0, T, 0, SILL, drop='Yxz'); box('lintel', S + 2.85, 6.40, 0, T, 0, SILL, drop='Yxz')
box('paint', .37, WL[0], 0, T, SILL, 2.25, drop='YxzZ'); box('paint', WR[1], 6.40, 0, T, SILL, 2.25, drop='YXzZ')
box('paint', 0, W, -.12, 0, 3.32, H, drop='YxX')
for x, z in [(S + 2.55, 2.74), (S + 2.78, 2.74), (S + 2.55, 2.46), (S + 2.78, 2.46)]: cyl('rust', (x, -.095, z), .012, .02, 'Y', 6, tex=.3)   # where an older board was bolted
for a, b in (WL, WR): box('step', a - .05, b + .05, -.06, .02, SILL - .06, SILL, drop='Yz')                                              # the sills
# the board: its box; its face is its own picture
box('alu', SIGN[0], SIGN[1], -.075, 0, SIGN[2], SIGN[3], tex=.4, drop='Yy'); 
for x in (.5, 1.96): box('steel', S + x - .015, S + x + .015, -.05, 0, 3.03, 3.12, tex=.2, drop='Y')
# the left window: the grey-blue grille, four strips and two rails, in front of the net
def grille(a, b, m, n, y):
    for x in (a, b - .03): box(m, x, x + .03, y, y + .03, SILL + .03, 2.2, tex=.35, drop='Y')
    for z in (SILL + .03, 1.48, 2.17): box(m, a, b, y, y + .025, z, z + .03, tex=.35, drop='Y')
    for i in range(1, n): x = a + (b - a) * i / n; box(m, x - .009, x + .009, y - .006, y + .012, SILL + .03, 2.2, tex=.3, drop='YzZ')
grille(WL[0] + .02, WL[1] - .02, 'bar', 11, -.03)
for x in (WL[0], (WL[0] + WL[1]) / 2 - .03, WL[1] - .06): box('white', x, x + .06, .11, .16, SILL, 2.25, tex=.6, drop='Y')
for z in (SILL, 1.75, 2.19): box('white', *WL, .114, .156, z, z + .06, tex=.6, drop='Y')
# the right window: white frame, the net, a shelf of light behind
for x in (WR[0], WR[1] - .06, (WR[0] + WR[1]) / 2 - .03): box('white', x, x + .06, .03, .08, SILL, 2.25, tex=.6, drop='Y')
for z in (SILL, 1.5, 2.19): box('white', *WR, .034, .076, z, z + .06, tex=.6, drop='Y')
# the door: the blue frame, the leaf that is shut, its strips behind the glass, the riveted plate
D0, D1 = DOOR; MID = S + 1.46
box('blue', D0, D0 + .10, -.03, T, 0, 2.25, drop='Yz'); box('blue', D1 - .02, D1 + .015, -.02, T, 0, 2.25, drop='Yz'); box('blue', D0 + .1, D1 - .02, -.026, T, 2.17, 2.25, tex=.8, drop='YxX')
L0, L1 = MID, D1 - .02
box('blue', L0, L0 + .075, .0, .05, .05, 2.17, drop='z'); box('blue', L1 - .06, L1, .0, .05, .05, 2.17, drop='z')
for z0, z1 in ((.05, .20), (.70, .76), (.90, .965), (2.10, 2.17)): box('blue', L0, L1, .002, .045, z0, z1, tex=.8)
box('alu', L0 + .012, L1 - .005, -.012, .004, .745, .935, bev=.004, tex=1.4, drop='Y')
for i in range(8):
    for z in (.765, .915): cyl('steel', (L0 + .05 + i * (L1 - L0 - .1) / 7, -.014, z), .007, .008, 'Y', 6, tex=.2)
for i in range(1, 7): x = L0 + .075 + (L1 - L0 - .135) * i / 7; box('bar', x - .014, x + .014, .07, .08, .96, 2.10, tex=.3, drop='Y')
box('frost', L0 + .07, L1 - .06, .03, .034, .20, .70, tex=1.2, drop='Y')                                                                     # the patterned pane under it
box('steel', L0 - .035, L0 + .03, -.03, .0, 1.30, 1.40, bev=.006, tex=.5); cyl('steel', (L0 + .02, -.055, 1.33), .012, .06, 'Y', 8, tex=.3); box('steel', L0 + .008, L0 + .032, -.075, -.06, 1.27, 1.39, tex=.3)
for z in (.45, 1.55): cyl('blue', (L1 + .012, -.012, z), .014, .12, 'Z', 8, tex=.3)
# the leaf that is open, folded into the room; the inner white door behind it
hx, hy = D0 + .10, .05; op = ((hx, hy, 0), math.radians(84))
for x0, x1, z0, z1 in ((0, .06, .05, 2.17), (.90, .96, .05, 2.17), (0, .96, .05, .2), (0, .96, .75, .95), (0, .96, 2.08, 2.17)): box('deep', hx + x0, hx + x1, hy, hy + .045, z0, z1, tex=.8, turn=op)
box('steel', hx + .87, hx + .97, hy - .02, hy + .06, 1.28, 1.42, tex=.4, turn=op)
op2 = ((hx + .10, .34, 0), math.radians(77))
for x0, x1, z0, z1 in ((0, .1, .05, 2.05), (.72, .82, .05, 2.05), (0, .82, .05, 1.0), (0, .82, 1.93, 2.05)): box('white', hx + .1 + x0, hx + .1 + x1, .34, .375, z0, z1, tex=.8, turn=op2)
cyl('steel', (hx + .32, 1.09, 1.02), .022, .09, 'X', 8, tex=.3)
box('step', D0, D1, -.10, T, 0, .05, drop='Yz')
# the creeper that comes round the right window, and the wire that hangs beside it
wire('dark', [(S + 2.93, -.02, 3.32), (S + 2.96, -.05, 2.9), (S + 2.92, -.05, 2.6), (S + 2.98, -.05, 2.3), (S + 2.95, -.03, 2.12)], .005)
wire('dark', [(0, -.13, 3.30), (1.6, -.12, 3.17), (3.4, -.12, 3.14), (S + 2.9, -.13, 3.22), (W, -.13, 3.30)], .006)
stem = [(6.36, -.06, 0), (6.30, -.07, .7), (6.16, -.08, 1.2), (5.86, -.08, 1.42), (5.45, -.07, 1.46), (5.08, -.07, 1.38), (4.90, -.08, 1.24)]; wire('wood', stem, .008)
def leaf(p, s, a):
    bm = bmesh.new(); pts = [(0, 0), (.42, .12), (.5, .5), (.26, .82), (0, 1), (-.26, .82), (-.5, .5), (-.42, .12)]; vs = [bm.verts.new((x * s, -.03 * (1 - abs(x) * 2) * s * 6, -y * s)) for x, y in pts]; c = bm.verts.new((0, -.05 * s, -.45 * s))
    for i in range(8): bm.faces.new((c, vs[(i + 1) % 8], vs[i]))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(p) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'Z'), verts=bm.verts); add(bm, 'leaf', 'leaf', .5)
for i in range(26):
    k = rnd.random() ** .8 * (len(stem) - 1.01); a, b = Vector(stem[int(k)]), Vector(stem[int(k) + 1]); leaf(a.lerp(b, k % 1) + Vector((rnd.uniform(-.1, .1), rnd.uniform(-.06, -.02), rnd.uniform(-.04, .12))), rnd.uniform(.07, .125), rnd.uniform(-1, 1))

# ─────────── inside: the machine at the door, the one behind it, the bench, the tubes, the slatted ceiling
BIN = 'inside'; RD, RH = 6.4, 3.2
box('floor', 0.05, W - .05, T, RD, -.02, .02, tex=.7, drop='xXyYz'); box('ceil', .05, W - .05, T, RD, RH, RH + .02, tex=.6, drop='xXyYZ')
box('wall', .03, .05, T, RD, 0, RH, tex=.6, drop='xyYzZ'); box('wall', W - .05, W - .03, T, RD, 0, RH, tex=.6, drop='XyYzZ'); box('wall', .05, W - .05, RD, RD + .02, 0, RH, tex=.7, drop='xXYzZ')
box('pane', .7, 2.6, RD - .02, RD, 1.9, 2.7, tex=.4, drop='Y'); box('pane', 4.6, 6.0, RD - .02, RD, 1.9, 2.7, tex=.4, drop='Y')
for a, b in ((.7, 2.6), (4.6, 6.0)):
    for i in range(4): x = a + (b - a) * i / 3; box('steel', x - .02, x + .02, RD - .05, RD - .025, 1.9, 2.7, tex=.2, drop='Y')
for y in (1.9, 3.9): box('wall', .05, W - .05, y, y + .22, 2.86, RH, tex=.4, drop='xXZ')
for x, y in ((3.25, 1.15), (3.2, 2.35), (3.3, 3.4), (5.2, 1.5), (5.2, 3.2), (1.4, 2.9)):
    box('steel', x - .62, x + .62, y - .05, y + .05, 2.36, 2.43, tex=.4); cyl('tube', (x, y, 2.33), .021, 1.2, 'X', 8, tex=.3)
    for s in (-.5, .5): wire('dark', [(x + s, y, 2.43), (x + s, y, RH)], .005, 3)
# the big one: a cream column with its number up the side, the head, the round store of tools, the table and the swarf guard
mx, my = 2.90, 2.0
box('cream', mx, mx + .78, my, my + 1.5, .32, 1.78, bev=.03, tex=1.3); box('dark', mx - .05, mx + 1.9, my - .1, my + 1.5, .02, .3, tex=.6)
text('red', '42', (mx + .40, my - .006, .86), .30, Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'Z'))
box('cream', mx + .12, mx + 1.32, my - .35, my + .3, 1.82, 2.08, bev=.04, tex=1.2)                                                       # the arm across the head
for i in range(3): cyl('crate', (mx + .80 + i * .12, my - .353, 1.99), .042, .008, 'Y', 12, tex=.6)
box('dark', mx + 1.32, mx + 1.38, my - .33, my + .28, 1.80, 2.12, bev=.015, tex=.6)
box('cream', mx + .86, mx + 1.42, my - .05, my + .9, 1.45, 2.32, bev=.05); cyl('steel', (mx + 1.14, my - .22, 1.33), .11, .46, 'Z', 14); cyl('steel', (mx + 1.14, my - .22, 1.05), .05, .16, 'Z', 10, r2=.075); cyl('alu', (mx + 1.14, my - .22, .92), .014, .16, 'Z', 6, tex=.4)
cyl('cream', (mx + .98, my + .55, 2.42), .42, .3, 'X', 24)
for i in range(16): t = i / 16 * math.tau; cyl('steel', (mx + .80, my + .55 + .36 * math.cos(t), 2.42 + .36 * math.sin(t)), .03, .09, 'X', 6, tex=.3)
box('alu', mx + .82, mx + 1.75, my - .52, my + .5, .74, .84, bev=.012); box('steel', mx + 1.0, mx + 1.3, my - .42, my - .1, .84, .95, bev=.01); box('steel', mx + 1.32, mx + 1.4, my - .42, my - .1, .84, .97, tex=.5)
box('cream', mx + .72, mx + 2.1, my - .62, my - .56, .3, .74, bev=.02, tex=1.2); box('alu', mx + 1.62, mx + 2.2, my - .3, my + .6, .3, 1.05, tex=.7)
wire('dark', [(mx + .48, my - .02, 1.70), (mx + .44, my - .10, 1.45), (mx + .47, my - .12, 1.1), (mx + .5, my - .06, .95)], .012, 5); box('crate', mx + .40, mx + .52, my - .08, my - .02, 1.66, 1.71, tex=.5)
# its panel on an arm: a screen, keys, the red stop; and the lamp on top
px, py = 4.95, 1.25
box('navy', px, px + .62, py, py + .3, .98, 1.52, bev=.03); box('dark', px + .07, px + .36, py - .008, py + .01, 1.18, 1.44, tex=.6); box('screen', px + .09, px + .34, py - .012, py - .006, 1.20, 1.42, tex=.5)
for i in range(5):
    for j in range(4): box('white', px + .40 + i * .036, px + .425 + i * .036, py - .014, py, 1.22 + j * .05, 1.25 + j * .05, tex=.25, drop='Y')
cyl('red', (px + .53, py - .025, 1.09), .028, .05, 'Y', 10, tex=.5); cyl('navy', (px + .31, py + .16, .5), .05, .96, 'Z', 8, tex=.5); box('navy', px + .05, px + .57, py - .04, py + .36, .02, .08, tex=.5)
box('cream', px + .02, px + .6, py - .2, py - .005, .95, .985, tex=.6, bev=.008)
# the one behind: cream with navy doors, its number on the brow
bx, by = 4.35, 3.6
box('cream', bx, bx + 1.9, by, by + 1.7, .3, 2.15, bev=.05); box('dark', bx + .05, bx + 1.85, by + .02, by + 1.7, .02, .3, tex=.5); box('navy', bx + .35, bx + 1.3, by - .02, by + .02, .6, 1.85, bev=.015); box('alu', bx + .45, bx + .78, by - .03, by, .95, 1.7, tex=.6); box('alu', bx + .87, bx + 1.2, by - .03, by, .95, 1.7, tex=.6)
text('red', '32', (bx + 1.38, by - .008, 1.88), .17, Matrix.Rotation(math.pi / 2, 4, 'X')); cyl('beacon', (bx + .15, by + .15, 2.24), .055, .14, 'Z', 10, tex=.5); cyl('cream', (bx + .9, by + .8, 2.4), .4, .34, 'X', 20, tex=.6)
# the bench with the board of tools: dark red legs, a top of planks, the holders in a row, a vice
def bench(x0, x1, y0, y1, h=.86):
    box('wood', x0, x1, y0, y1, h - .06, h, bev=.006); box('maroon', x0 + .02, x1 - .02, y0 + .03, y0 + .07, h - .16, h - .06, tex=.7)
    for x in (x0 + .03, x1 - .09):
        for y in (y0 + .03, y1 - .09): box('maroon', x, x + .06, y, y + .06, .02, h - .06, tex=.5)
    box('maroon', x0 + .03, x1 - .03, y0 + .05, y1 - .05, .22, .26, tex=.6)
bench(2.62, 3.42, .95, 1.62); bench(.12, .82, 1.6, 4.2); bench(1.2, 3.4, 5.6, 6.3)
box('steel', 2.92, 3.16, 1.05, 1.22, .86, .95, bev=.012); box('steel', 2.96, 3.0, 1.0, 1.28, .95, 1.02, tex=.5); cyl('crate', (2.74, 1.12, .93), .05, .14, 'Z', 10, tex=.5); cyl('crate', (2.74, 1.12, 1.03), .012, .08, 'Z', 6, tex=.3)
for i, (x, y) in enumerate([(3.05, 1.45), (3.18, 1.42), (3.31, 1.45), *[(.3 + .13 * (k % 2), 1.8 + k * .16) for k in range(9)], *[(1.4 + k * .17, 5.9) for k in range(8)]]): cyl('steel', (x, y, .90), .036, .08, 'Z', 8, r2=.022, tex=.4); cyl('alu', (x, y, .98), .012 + .006 * (i % 3), .09, 'Z', 6, tex=.3)
for x, y, m in ((.2, 3.5, 'red'), (.2, 3.85, 'crate'), (2.75, 1.1, 'red'), (3.02, 1.12, 'crate'), (1.5, 5.8, 'red'), (2.0, 5.8, 'crate'), (2.5, 5.8, 'red')): z = .26 if x > 1 else .86; box(m, x, x + .28, y, y + .3, z, z + .16, tex=.5)
box('navy', .055, .075, 1.8, 3.6, 1.15, 2.1, tex=.7); box('white', 1.2, 3.6, RD - .03, RD - .01, 1.1, 1.8, tex=.7)
for i in range(16): y = 1.9 + i * .105; box('alu', .075, .09, y, y + .03, 1.75 - .05 * (i % 4), 1.95, tex=.3); box('steel', .075, .09, y, y + .03, 1.3, 1.5 + .04 * (i % 3), tex=.3)
for i in range(18): x = 1.3 + i * .125; box(('steel', 'red', 'steel', 'crate')[i % 4], x, x + .025, RD - .045, RD - .03, 1.2 + .05 * (i % 3), 1.6, tex=.25)
for z, x0, x1 in ((2.6, .05, 6.6), (2.52, .05, 4.2)): wire('steel', [(x0, 4.6, z), (x1, 4.6, z)], .014)

# ─────────── join, unwrap, bake, write
def join(name):
    o = parts[name]; bpy.ops.object.select_all(action='DESELECT')
    for q in o: q.select_set(True); 
    bpy.context.view_layer.objects.active = o[0]
    for q in o:
        me = q.data; at = me.attributes.new('tex', 'FLOAT', 'FACE'); at.data.foreach_set('value', [q['tex']] * len(me.polygons))
    bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = name; return j
def unwrap(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False, correct_aspect=True); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; uv = me.uv_layers.active.data; k = me.attributes['tex'].data
    for p in me.polygons:
        for li in p.loop_indices: uv[li].uv = uv[li].uv * k[p.index].value
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0016, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
front, inside = join('front'), join('inside')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = A.samples; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 5; sc.cycles.use_adaptive_sampling = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .87, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .9
for x, y in ((3.25, 1.15), (3.2, 2.35), (3.3, 3.4), (5.2, 1.5), (5.2, 3.2), (1.4, 2.9)):
    L = bpy.data.lights.new('t', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y, L.energy, L.color = 1.2, .06, 10, (.93, .98, 1); q = bpy.data.objects.new('t', L); q.location = (x, y, 2.29); sc.collection.objects.link(q)
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (front, inside)})
if A.look:
    im = bpy.data.images.load(A.out + '/sign.png'); m = bpy.data.materials.new('s'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=((SIGN[0] + SIGN[1]) / 2, -.076, (SIGN[2] + SIGN[3]) / 2), rotation=(math.pi / 2, 0, 0), scale=(1, 1, 1)); p = bpy.context.object; p.scale = (SIGN[1] - SIGN[0], SIGN[3] - SIGN[2], 1); p.data.materials.append(m)
    c = bpy.data.cameras.new('c'); c.lens = 32; q = bpy.data.objects.new('c', c); q.location = (S + 1.5, -3.6, 1.65); q.rotation_euler = (math.radians(91), 0, 0); sc.collection.objects.link(q); sc.camera = q
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = .8; L.angle = .2; k = bpy.data.objects.new('sun', L); k.rotation_euler = (.9, .2, .3); sc.collection.objects.link(k)
    sc.render.resolution_x, sc.render.resolution_y = 1280, 960; sc.cycles.use_denoising = True; sc.render.filepath = A.out + '/look.png'; bpy.ops.render.render(write_still=True); sys.exit()
def bake(o, name, kind, samples, **kw):
    sc.cycles.samples = samples
    im = bpy.data.images.new(name, A.px, A.px, float_buffer=False); im.colorspace_settings.name = 'sRGB'
    for m in o.data.materials: n = m.node_tree.nodes; t = n.get('bake') or n.new('ShaderNodeTexImage'); t.name = 'bake'; t.image = im; n.active = t
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=kind, margin=3, **kw); im.filepath_raw = f'{A.out}/{name}.png'; im.file_format = 'PNG'; im.save(); tell(name)
import time; t0 = time.time(); tell = lambda w: print(w, round(time.time() - t0), 's', flush=True)
for o in (front, inside): unwrap(o); tell('unwrapped ' + o.name)
sc.world.light_settings.distance = 1.6
bake(front, 'front-colour', 'DIFFUSE', 4, pass_filter={'COLOR'}); bake(front, 'front-ao', 'AO', 48); bake(inside, 'inside', 'COMBINED', A.samples)
for o in (front, inside):
    keep = bpy.data.materials.new('hartov-' + o.name); keep.use_nodes = True; o.data.materials.clear(); o.data.materials.append(keep); o.data.attributes.remove(o.data.attributes['tex'])
    for p in o.data.polygons: p.material_index = 0
def quads(name, qs):
    me = bpy.data.meshes.new(name); v, f, uv = [], [], []
    for (a, b, c, d), (u0, v0, u1, v1) in qs: k = len(v); v += [a, b, c, d]; f.append((k, k + 1, k + 2, k + 3)); uv += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    me.from_pydata(v, [], f); l = me.uv_layers.new(name='UVMap'); 
    for i, t in enumerate(uv): l.data[i].uv = t
    m = bpy.data.materials.new('hartov-' + name); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def face(x0, x1, y, z0, z1): return ((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
quads('sign', [(face(SIGN[0], SIGN[1], -.076, SIGN[2], SIGN[3]), (0, 0, 1, 1))])
# glass.png: left half the pane of the shut leaf with its stickers; right half the net of the windows, 24 squares by 24
net = lambda a, b, y: (face(a, b, y, SILL + .03, 2.22), (.5, 0, 1, 1))
quads('glass', [(face(L0 + .07, L1 - .06, .024, .96, 2.10), (0, 0, .5, 1)), net(*WL, .045), net(*WR, -.004)])
bpy.ops.export_scene.gltf(filepath=A.out + '/hartov.glb', export_format='GLB', export_image_format='NONE', export_materials='EXPORT', export_yup=True, export_tangents=False)
