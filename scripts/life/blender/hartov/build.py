"""LIFE · the works on HaTehiya, number 14, and Har-Tov at the end of their court (rule life-hartov-front).

Measured by eye off five photographs the owner gave (29.12.2026): the street's block walls on a blue frame, the open ground floor
one drives in under, the court with its galleries on three sides, and Har-Tov's door at its end, with the office behind the window on its left.
x runs along the wall from the left as the street sees it, y into the building, z up. The court is 14 m by 15, the first 6.5 under
the front range; `street` is two bays of the wall that goes on to both sides.

  python -I build.py --out DIR [--px 2048] [--samples 40] [--look 1|2|3|4]
Writes court-colour/-ao.png, street-colour/-ao.png and hartov.glb without pictures; pack.py makes what the game loads.
"""
import bpy, bmesh, math, random, sys, argparse
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--px', type=int, default=2048); ap.add_argument('--samples', type=int, default=40); ap.add_argument('--look', type=int, default=0)
A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
bpy.ops.wm.read_factory_settings(use_empty=True); rnd = random.Random(14)
W, D, F, H, S = 14., 15., 6.5, 10.5, 3.5            # the court's width and depth, the front range, the building, a storey

def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)) + (1,)
def mat(name, a, b=None, scale=3., grime=0., glow=0., streak=False, rows=None, joint='#2c2925'):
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
            c = n.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = wide; l.new(w.outputs[0], c.inputs[0]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = srgb(joint); l.new(c.outputs[0], mx.inputs[0]); l.new(out, mx.inputs[6]); out = mx.outputs[2]
    if grime:
        sp = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], sp.inputs[0]); q = n.new('ShaderNodeMapRange'); q.inputs[1].default_value = 0; q.inputs[2].default_value = 1.1; q.inputs[3].default_value = grime; q.inputs[4].default_value = 0; l.new(sp.outputs[2], q.inputs[0])
        k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(q.outputs[0], k.inputs[0]); l.new(t.outputs['Fac'], k.inputs[1]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = srgb('#3f3a33'); l.new(k.outputs[0], mx.inputs[0]); l.new(out, mx.inputs[6]); out = mx.outputs[2]
    l.new(out, p.inputs['Base Color']); return m
M = {k: mat(k, *a, **kw) for k, a, kw in [
    ('block', ('#c6bba8', '#ada28f'), dict(scale=1.6, rows=[(2, .2, .007), (0, .4, .005)], joint='#8d8474')), ('band', ('#96928b', '#7a7670'), dict(scale=2.4, streak=True)),
    ('blue', ('#1d56c4', '#1a4cae'), dict(scale=5, grime=.7)), ('door', ('#1f6fb4', '#1b629f'), dict(scale=4, grime=.4)), ('rail', ('#2f66b0', '#285898'), dict(scale=8)),
    ('conc', ('#a9a7a2', '#83807a'), dict(scale=1.8, streak=True)), ('soffit', ('#77736b', '#59554f'), dict(scale=1.5, rows=[(1, .5, .008)])), ('column', ('#d8d6cd', '#bdbab0'), dict(scale=3, grime=1.1)),
    ('white', ('#e6e5e0', '#cfcdc6'), dict(scale=1.7, grime=.9, streak=True)), ('wblock', ('#dedcd5', '#c4c1b8'), dict(scale=1.7, grime=.9, rows=[(2, .2, .006), (1, .4, .005)], joint='#a19e95')),
    ('dark', ('#1d2023', '#2b2e31'), dict(scale=8)), ('bars', ('#23262a', '#33373b'), dict(scale=9)), ('glass', ('#2f3a40', '#46535a'), dict(scale=.9)), ('pale', ('#8fa3ad', '#6e828d'), dict(scale=.8)),
    ('frame', ('#cfd2d1', '#b3b6b5'), dict(scale=7)), ('ac', ('#dcdbd3', '#bcb9ae'), dict(scale=6, streak=True)), ('fan', ('#3a3d3f', '#55585a'), dict(scale=12)), ('steel', ('#8a8f92', '#686c6f'), dict(scale=9)),
    ('floor', ('#a29d93', '#7d786f'), dict(scale=.8, rows=[(0, 3.5, .012), (1, 3.5, .012)], joint='#5d5952')), ('tile', ('#b9b2a4', '#9d968a'), dict(scale=1.4, rows=[(0, .4, .006), (1, .4, .006)], joint='#7d776c')), ('line', ('#dcdad2', '#b5b2aa'), dict(scale=6)),
    ('roof', ('#8d9294', '#6d7274'), dict(scale=3, rows=[(0, .18, .03)])), ('roofy', ('#8d9294', '#6d7274'), dict(scale=3, rows=[(1, .18, .03)])), ('shut', ('#6f757a', '#565b5f'), dict(scale=3, grime=.8, rows=[(2, .1, .012)])),
    ('wood', ('#a87445', '#7f5530'), dict(scale=7)), ('soil', ('#4a3b2c', '#382c20'), dict(scale=9)), ('pipe', ('#b4532c', '#96421f'), dict(scale=6)), ('paper', ('#eceae4', '#dcd9d0'), dict(scale=5)), ('num', ('#f1f1ee',), {}), ('shade', ('#1b1f25', '#23272e'), dict(scale=5)), ('screen', ('#a9cdea',), dict(glow=2.2)), ('red', ('#b8302a', '#9b2621'), dict(scale=6))]}
parts = {'court': [], 'street': [], 'office': []}; BIN = 'court'; NOW = 0
def add(bm, m, name, keep=1.):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(M[m]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o['tex'] = keep; o['now'] = NOW; parts[BIN].append(o); return o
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


X90 = Matrix.Rotation(math.pi / 2, 4, 'X')
def ribbon(x0, x1, z0, z1, y, n, frame, pane, d=1):
    """a long window in a wall that faces -y (d=1) or +y (d=-1): its glass and its bars"""
    ys = (lambda a, b: (min(y + d * a, y + d * b), max(y + d * a, y + d * b))); k = 'Y' if d > 0 else 'y'
    if pane: box(pane, x0, x1, *ys(.0, .02), z0, z1, tex=.6, drop='xXzZ' + k)
    for z in (z0, (z0 + z1) / 2 if z1 - z0 > .9 else None, z1 - .05):
        if z is not None: box(frame, x0, x1, *ys(-.035, 0), z, z + .05, tex=.35, drop=k)
    for i in range(n + 1): x = x0 + (x1 - x0 - .05) * i / n; box(frame, x, x + .05, *ys(-.04, 0), z0, z1, tex=.35, drop=k + 'zZ')
def ac(x, y, z, turn=0):
    """a cooling unit on its bracket; turn: quarter turns from facing -y"""
    t = ((x, y, z), turn * math.pi / 2)
    box('ac', x - .42, x + .42, y - .34, y - .04, z, z + .58, bev=.015, tex=.9, turn=t); box('fan', x - .33, x + .13, y - .352, y - .338, z + .06, z + .52, tex=.6, drop='Y', turn=t); box('steel', x - .36, x + .36, y - .3, y, z - .05, z, tex=.4, turn=t)
def upper(x0, x1, n, units, y=0.):
    """the two upper storeys on the street: block between grey bands, a long window high on each; `n` bays"""
    for f in (1, 2): z = f * S; box('block', x0, x1, y, y + .2, z, z + S, drop='YzZxX', tex=1.1); box('band', x0, x1, y - .06, y, z + S - .55, z + S, drop='YxX', tex=.8)
    b = (x1 - x0) / n
    for i in range(n + 1): x = x0 + b * i; box('band', max(x0, x - .19), min(x1, x + .19), y - .09, y, S, H, drop='Yz', tex=.7)
    for i in range(n):
        a = x0 + b * i + .3; c = a + b - .6
        for f in (1, 2): k = units[i % len(units)]; ribbon(a, c, f * S + 1.55, f * S + 2.72, y - .012, 6, 'frame' if (k + f) % 2 else 'dark', 'pale' if (k + f) % 2 else 'glass')
        if units[i % len(units)] % 2: ac(a + 1.5, y - .02, S + .85); ac(a + 2.5, y - .02, S + .85)
    box('roof', x0, x1, y - .35, y + .8, H, H + .08, tex=.6, drop='xX')

# ─────────── the wall that goes on to both sides: two bays, shut on the ground, the blue frame round them
BIN = 'street'; B = 4.9
upper(0, 2 * B, 2, (0, 1)); box('blue', 0, 2 * B, -.14, .1, 2.95, S, drop='YxX', tex=.9)
for i in range(2):
    x = i * B; box('blue', x, x + .36, -.14, .1, 0, 2.95, drop='YzZ', tex=.9); box('conc', x + .36, x + .7, .02, .1, 0, 2.95, drop='YzZx', tex=.7); box('conc', x + B - .34, x + B, .02, .1, 0, 2.95, drop='YzZX', tex=.7)
    if i == 0: box('shut', .7, B - .34, .12, .16, 0, 2.95, drop='YxXzZ'); box('steel', .7, B - .34, .06, .14, 0, .08, tex=.5, drop='Y')
    else:
        box('white', x + .7, x + B - .34, .04, .1, 0, 1.1, drop='YxXz'); box('white', x + .7, x + B - .34, .04, .1, 2.45, 2.95, drop='YxXZ'); ribbon(x + .7, x + B - .34, 1.1, 2.45, .09, 5, 'bars', 'glass')
        for k in range(1, 26): q = x + .7 + (B - 1.04) * k / 26; box('bars', q - .008, q + .008, .02, .035, 1.1, 2.45, tex=.25, drop='YzZ')

# ─────────── the gate: three bays open, the blue frame, the number on its third post
BIN = 'court'
upper(0, W, 3, (0, 1, 0)); C = W / 3
box('blue', 0, W, -.14, .3, 2.95, S, drop='xX', tex=1.1); box('roof', 0, W, .8, F - .2, H, H + .02, tex=.5, drop='xXz')
for i in range(4): x = min(max(C * i, .18), W - .18); box('blue', x - .18, x + .18, -.14, .24, 0, 2.95, drop='zZ', tex=1.2)
text('num', '14', (2 * C - .13, -.145, 2.05), .24, X90)
# the range over it: its floor with the beams under it, its two storeys to the court behind their galleries
box('soffit', 0, W, .3, F, S - .06, S, drop='xXyYZ', tex=.9)
for y in (3.1, F - .35): box('conc', 0, W, y, y + .35, 2.95, S - .06, drop='xXZ')
for i in (1, 2): box('conc', C * i - .15, C * i + .15, .3, F, 3.02, S - .06, drop='yYZ', tex=.8)
for i in (1, 2):
    for y in (3.1, F - .37): box('column', C * i - .2, C * i + .2, y, y + .4, 0, 2.95, drop='zZ', tex=1.2)
def gallery(y, d, x0, x1, doors):
    """two storeys that face the court along x: `d` 1 looks to -y"""
    k = 'Y' if d > 0 else 'y'; lo = lambda a, b: (min(y + d * a, y + d * b), max(y + d * a, y + d * b))
    for f in (1, 2):
        z = f * S; box('white', x0, x1, *lo(0, .1), z, z + S, drop='zZxX' + k); ribbon(x0 + .4, x1 - .4, z + 2.35, z + 2.95, y - d * .012, 12, 'dark', 'glass', d)
        for x, w, n in doors[f - 1]:
            box('door', x, x + w, *lo(-.05, 0), z + .06, z + 2.2, tex=1.2, drop=k); box('dark', x + w / 2 - .01, x + w / 2 + .01, *lo(-.056, -.05), z + .06, z + 2.2, tex=.2, drop=k)
            if n and d > 0: text('num', n, (x + w * .5 - .1 * len(n), y - .056, z + 1.6 if f == 1 else z + 1.35), .22 if f == 1 else .5, X90)
        box('conc', x0, x1, *lo(-1.2, 0), z - .3, z, drop='xX' + k, tex=1.1)
        for i in range(4): x = x0 + (x1 - x0) * i / 3; box('conc', min(max(x - .14, x0), x1 - .28), min(max(x + .14, x0 + .28), x1), *lo(-1.3, 0), z - .52, z - .3, drop=k, tex=.6)
    box('roof', x0, x1, *lo(-1.4, .3), H, H + .08, tex=.6, drop='xX')
gallery(D, 1, 0, W, [[(2.6, 1.5, '125'), (6.2, 2.2, '124'), (10.6, 1.6, '123')], [(5.9, 2.4, '207'), (10.9, 1.2, '')]])
gallery(F - .3, -1, 0, W, [[(2.4, 1.6, ''), (8.2, 1.6, '')], [(4., 1.6, ''), (9.6, 1.6, '')]])
# the galleries along the two sides, their posts, the walls behind them
for s, x in ((1, 0.), (-1, W)):
    lo = lambda a, b: (min(x + s * a, x + s * b), max(x + s * a, x + s * b)); k = 'x' if s > 0 else 'X'
    for f in (1, 2):
        z = f * S; box('white', *lo(-.1, 0), F - .3, D, z, z + S, drop='zZyY' + k); box('glass', *lo(0, .015), F + .3, D - 1.6, z + 2.35, z + 2.95, drop='yYzZ' + k, tex=.6)
        for i in range(9): y = F + .3 + (D - F - 1.95) * i / 8; box('dark', *lo(0, .05), y, y + .05, z + 2.35, z + 2.95, tex=.3, drop='zZ' + k)
        box('door', *lo(0, .05), 9.2 + f * .5, 10.7 + f * .5, z + .06, z + 2.2, drop=k); box('conc', *lo(0, 1.2), F - .3, D - 1.2, z - .3, z, drop='yY' + k, tex=1.1)
        for y in (F + .8, 10.6): box('conc', *lo(0, 1.35), y - .15, y + .15, z - .55, z - .3, drop=k, tex=.7)
    box('roofy', *lo(-.3, 1.4), F, D, H, H + .08, tex=.6, drop='yY')
    # under the range and round the court, the ground floor: white block, high dark windows, a door with a grille
    box('wblock', *lo(-.1, 0), .24, D, 0, S, drop='zZyY' + k)
    for a, b in ((7.2, 10.2), (10.5, 13.6), (1., 2.9)): 
        box('glass', *lo(0, .015), a, b, 2.2, 2.85, drop='yYzZ' + k, tex=.6)
        for i in range(8): y = a + (b - a - .05) * i / 7; box('dark', *lo(0, .05), y, y + .05, 2.2, 2.85, tex=.3, drop='zZ' + k)
        for z in (2.2, 2.51, 2.82): box('dark', *lo(0, .045), a, b, z, z + .04, tex=.3, drop=k)
    ac(x + s * .02, 8.6, 1.4 + S * .0 + .1, 1 if s < 0 else 3); ac(x + s * .02, 11.8, S + 1.2, 1 if s < 0 else 3); ac(x + s * .02, 8.4, 2 * S + 1.3, 1 if s < 0 else 3)
box('blue', 0, .07, 4.2, 5.5, 0, 2.5, drop='xz', tex=1.); box('bars', .07, .08, 4.35, 5.35, .1, 1.95, drop='x')            # entrance B, by the first column
wire('pipe', [(.25, F, 3.05), (.25, D - 1.3, 3.05)], .055, 8); wire('steel', [(0, 5.9, 2.86), (W, 5.9, 2.86)], .06, 8); wire('steel', [(W - .3, F, 0), (W - .3, F, H)], .06, 8); wire('pipe', [(.3, D - 1.35, 0), (.3, D - 1.35, S * 2)], .055, 8)
for x in (1.25, W / 3, 2 * W / 3, W - 1.25):
    cyl('rail', (x, D - 1.22, (H + S) / 2), .035, H - S, 'Z', 6, tex=.35)
    if 2 < x < 12: cyl('rail', (x, F + .92, (H + S) / 2), .035, H - S, 'Z', 6, tex=.35)
for y in (F + .9, 10.6):
    for x in (1.22, W - 1.22): cyl('rail', (x, y, (H + S) / 2), .035, H - S, 'Z', 6, tex=.35)
# the end of the court: Har-Tov. White block and grey posts, a long dark window over all, bars to both sides, the black door
DX = 7.35; DW = 2.0; y = D
OA, OB = DX - 2.93, DX - .12                        # the office window: open behind its bars
box('white', 0, OA, y, y + .1, 0, S, drop='YzZx'); box('white', OB, W, y, y + .1, 0, S, drop='YzZX'); box('white', OA, OB, y, y + .1, 0, .8, drop='YzxX'); box('white', OA, OB, y, y + .1, 2., S, drop='YZxX')
for x in (.0, 3.4, DX - .62 - 2.75, DX + DW + .02, W - .4): box('conc', x, x + .38, y - .07, y, 0, S - .3, drop='Yz', tex=.9)
ribbon(3.8, W - .4, 2.62, 3.14, y - .012, 14, 'dark', 'glass'); box('dark', 3.8, W - .4, y - .05, y, 2.86, 2.89, tex=.3, drop='Y')
def barred(a, b, n, blind=True):
    if blind: box('paper', a, b, y - .03, y - .025, .85, 1.95, drop='YxXzZ', tex=.6)
    ribbon(a, b, .8, 2.0, y - .03, 3 if blind else 1, 'steel', 'paper' if blind else None)
    for z in (.8, 1.38, 1.97): box('bars', a, b, y - .12, y - .1, z, z + .035, tex=.35, drop='Y')
    for i in range(n + 1): x = a + (b - a) * i / n; box('bars', x - (.011 if blind else .008), x + (.011 if blind else .008), y - .13, y - .11, .8, 2.0, tex=.3, drop='YzZ')
barred(OA, OB, 18, False); barred(DX + DW + .5, DX + DW + 2.7, 19)
box('white', DX - 2.95, DX - .1, y - .06, y, 0, .8, drop='Yz', tex=1.); box('white', DX + DW + .4, W - .4, y - .06, y, 0, .8, drop='Yz')
box('glass', DX, DX + DW, y - .02, y, 0, 2.05, drop='YxXzZ', tex=1.2)
for x in (DX, DX + DW / 2 - .06, DX + DW - .08): box('dark', x, x + (.12 if x == DX + DW / 2 - .06 else .08), y - .08, y, 0, 2.05, tex=.8, drop='Yz')
for z0, z1, m in ((0, .2, 'dark'), (.82, .98, 'frame'), (1.97, 2.05, 'dark')): box(m, DX, DX + DW, y - .07 - .02 * (m == 'frame'), y, z0, z1, tex=.9, drop='YxX')
box('steel', DX + .1, DX + DW / 2 - .06, y - .035, y, .2, .82, drop='YxX', tex=.7); box('steel', DX + DW / 2 + .06, DX + DW - .08, y - .035, y, .2, .82, drop='YxX', tex=.7)
for x, z, w, h in ((DX + 1.12, 1.25, .2, .3), (DX + 1.42, 1.22, .22, .32), (DX + 1.55, 1.72, .3, .2), (DX + .7, 1.1, .18, .08)): box('paper', x, x + w, y - .034, y - .02, z, z + h, drop='Y', tex=.9)
cyl('steel', (DX + DW / 2 - .16, y - .12, .92), .035, .06, 'Y', 10, tex=.5)
box('steel', DX - .16, DX + DW + .16, y - .1, y, 2.06, 2.74, drop='YyxX', tex=.4)                                               # the board's box: its face is its own picture
for x in (5.2, 9.6, 11.): ac(x, y - .05, 2.9 - .02 if x == 5.2 else 2.85)
wire('frame', [(10.1, y - .08, 2.8), (10., y - .08, 1.9), (10.25, y - .14, 1.2), (10.0, y - .08, .1)], .012); wire('frame', [(7.4, y - .05, 2.75), (5.8, y - .08, 2.3), (4.9, y - .06, 2.7)], .01)
# the ground: worn concrete, tiles before the door, the painted places under the range
box('floor', 0, W, -.1, D - 2.2, -.02, .034, drop='xXzyY', tex=.8); box('tile', 0, W, D - 2.2, D, -.02, .046, drop='xXzY', tex=.9)
for x in (0.35, 2.55, 4.2): 
    if x < 4: box('line', x, x + .1, .6, 5.4, .034, .04, drop='zxXyY', tex=.4); box('line', W - x - .1, W - x, .6, 5.4, .034, .04, drop='zxXyY', tex=.4)
# the cats' corner, every year: a bowl of food and one of water (the cats themselves: lib/life/rush-render/look/courtCats.ts)
for yy, m in ((12.5, 'soil'), (12.2, 'pale')): cyl('steel', (3.75, yy, .064), .095, .06, 'Z', 14, r2=.125, tex=.8); cyl(m, (3.75, yy, .094), .108, .006, 'Z', 14, tex=.6)
# what the court has grown since: a deck of pallets with its fence, tubs, the white shed (`now`: from these years only)
NOW = 1
for i in range(9): z = .12 + i * .2; box('wood', .08, .13, 9.6, 13.6, z, z + .15, drop='x', tex=.8)
for i in range(6): z = .12 + i * .2; box('wood', 1.0, 3.3, D - .14, D - .1, z, z + .15, drop='Y', tex=.8)
for i in range(11): x = .2 + i * .27; box('wood', x, x + .22, 10.6, D - .2, .1, .15, drop='z', tex=.7)
box('wood', .2, 3.2, 10.5, 10.58, 0, .15, tex=.7, drop='z'); box('wood', 1.9, 3.1, 9.6, 10.5, 0, .14, tex=.8, drop='z')
box('white', .3, 2.6, 8.9, 9.5, 0, .5, drop='z'); box('soil', .35, 2.55, 8.95, 9.45, .5, .505, drop='zxXyY', tex=.5); box('dark', 2.75, 3.3, 9.0, 9.5, 0, .62, bev=.05, tex=.6)
box('white', 11.6, 13.7, D - 1.7, D - .15, 0, 1.95, drop='zY'); box('roof', 11.45, 13.8, D - 1.85, D - .1, 1.95, 2.02, tex=.7)
for x, yy in ((10.75, 13.0), (12.2, 12.6)): cyl('white', (x, yy, .2), .28, .4, 'Z', 14, r2=.5, tex=.8); cyl('soil', (x, yy, .4), .46, .01, 'Z', 14, tex=.4)
for f, yy, xs in ((1, D - 1.02, (4.2, 5.4, 9.1, 12.2)), (2, D - 1.02, (3.4, 4.6, 5.8, 8.3, 9.5, 10.7))):
    for x in xs: box('wood', x, x + .9 if f == 2 else x + .3, yy, yy + .26, f * S, f * S + .34, drop='z', tex=.8)
NOW = 0

# ─────────── the office behind the left window: a desk, a lit screen, and a man in the shade at his work. The window is at his
# side, he faces the door. He has no face and no name here
BIN = 'office'; y0, y1 = D + .1, D + 1.75; fl = .2; top = 2.6
box('paper', OA - .5, OB + .5, y1, y1 + .02, fl, top, drop='YxXzZ', tex=1.); box('paper', OA - .52, OA - .5, y0, y1, fl, top, drop='xyYzZ', tex=.6); box('paper', OB + .5, OB + .52, y0, y1, fl, top, drop='XyYzZ', tex=.6)
box('tile', OA - .5, OB + .5, y0, y1, fl - .02, fl, drop='xXyYz', tex=.4); box('white', OA - .5, OB + .5, y0, y1, top, top + .02, drop='xXyYZ', tex=.4)
box('wood', 5.75, 7.0, D + .35, D + 1.15, fl + .7, fl + .75, tex=.8)
for x in (5.8, 6.9): box('steel', x, x + .05, D + .4, D + 1.1, fl, fl + .7, tex=.4)
scr = ((6.5, D + .85, 0), math.radians(26)); box('shade', 6.47, 6.51, D + .56, D + 1.14, fl + .87, fl + 1.24, bev=.008, turn=scr); box('screen', 6.462, 6.47, D + .59, D + 1.11, fl + .9, fl + 1.21, turn=scr, drop='X', tex=.8); box('shade', 6.5, 6.54, D + .81, D + .89, fl + .75, fl + .9, tex=.5); box('shade', 6.4, 6.62, D + .74, D + .96, fl + .75, fl + .765, tex=.5)
box('shade', 6.0, 6.16, D + .62, D + 1.04, fl + .75, fl + .77, tex=.5); box('paper', 6.72, 6.95, D + .5, D + .8, fl + .75, fl + .81, tex=.5)
for i, m in enumerate(('door', 'shade', 'red', 'steel', 'door', 'frame', 'shade')): box(m, 4.75 + i * .09, 4.83 + i * .09, y1 - .26, y1, fl + 1.42, fl + 1.42 + .24 + .03 * (i % 3), tex=.6, drop='Y')   # the files on their shelf
box('wood', 4.65, 5.5, y1 - .28, y1, fl + 1.38, fl + 1.42, tex=.6, drop='Y'); box('frame', 5.95, 6.55, y1 - .02, y1, fl + 1.35, fl + 1.8, tex=.8, drop='Y'); box('pale', 5.99, 6.51, y1 - .025, y1 - .02, fl + 1.39, fl + 1.76, tex=.8, drop='Y')
def limb(a, b, r0, r1, seg=10, tex=.8):
    a, b = Vector(a), Vector(b); v = b - a; bm = bmesh.new(); T = Matrix.Translation((a + b) / 2) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4(); bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r0, radius2=r1, depth=v.length, matrix=T)
    for p, r in ((a, r0), (b, r1)): bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=6, radius=r, matrix=Matrix.Translation(p))
    for f in bm.faces: f.smooth = True
    return add(bm, 'shade', 'man', tex)
def ball(at, r, k): 
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=r, matrix=Matrix.Translation(at) @ Matrix.Rotation(k[3], 4, 'Y') @ Matrix.Diagonal((*k[:3], 1)))
    for f in bm.faces: f.smooth = True
    add(bm, 'shade', 'man', .8)
mx, my, mz = 5.42, D + .8, fl
limb((mx, my, mz + .52), (mx + .05, my, mz + .80), .15, .165); limb((mx + .05, my, mz + .80), (mx + .10, my, mz + .97), .165, .13)                      # the back, a little bent to the screen
for s in (-1, 1): limb((mx + .10, my + s * .10, mz + .97), (mx + .10, my + s * .19, mz + .955), .085, .075); limb((mx + .10, my + s * .20, mz + .94), (mx + .24, my + s * .23, mz + .72), .06, .05); limb((mx + .24, my + s * .23, mz + .72), (mx + .60, my + s * .12, mz + .80), .05, .035); limb((mx + .04, my + s * .10, mz + .50), (mx + .5, my + s * .11, mz + .50), .085, .07)
limb((mx + .12, my, mz + 1.0), (mx + .16, my, mz + 1.13), .058, .055); ball((mx + .185, my, mz + 1.23), .118, (.94, .80, 1.12, .10)); ball((mx + .285, my, mz + 1.205), .028, (1., .7, .9, .2)); ball((mx + .225, my, mz + 1.15), .072, (1.05, .8, .75, .25))
box('shade', mx - .26, mx - .19, my - .22, my + .22, mz + .62, mz + 1.02, bev=.025, tex=.6, turn=((mx - .2, my, mz + .6), math.radians(-6), 'Y')); box('shade', mx - .24, mx + .22, my - .23, my + .23, mz + .38, mz + .44, bev=.02, tex=.5); cyl('shade', (mx, my, mz + .2), .03, .38, 'Z', 8, tex=.4)

# ─────────── join, unwrap, bake, write
def join(name):
    o = parts[name]; bpy.ops.object.select_all(action='DESELECT')
    for q in o: q.select_set(True); 
    bpy.context.view_layer.objects.active = o[0]
    for q in o:
        me = q.data; at = me.attributes.new('tex', 'FLOAT', 'FACE'); at.data.foreach_set('value', [q['tex']] * len(me.polygons)); nw = me.attributes.new('now', 'INT', 'FACE'); nw.data.foreach_set('value', [q.get('now', 0)] * len(me.polygons))
    bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = name; return j
def unwrap(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False, correct_aspect=True); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; uv = me.uv_layers.active.data; k = me.attributes['tex'].data
    for p in me.polygons:
        for li in p.loop_indices: uv[li].uv = uv[li].uv * k[p.index].value
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0016, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
court, street, office = join('court'), join('street'), join('office')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = A.samples; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.use_adaptive_sampling = True; sc.render.threads_mode = 'AUTO'
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .87, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .9
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (court, street, office)})
for x, e in ((5.0, 16), (6.6, 16)):
    L = bpy.data.lights.new('t', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y, L.energy, L.color = 1.2, .1, e * 1.1, (1, .95, .86); q = bpy.data.objects.new('t', L); q.location = (x, D + 1.35, 2.46); sc.collection.objects.link(q)
def quads(name, qs):
    me = bpy.data.meshes.new(name); v, f, uv = [], [], []
    for q, (u0, v0, u1, v1) in qs: k = len(v); v += list(q); f.append((k, k + 1, k + 2, k + 3)); uv += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    me.from_pydata(v, [], f); l = me.uv_layers.new(name='UVMap')
    for i, t in enumerate(uv): l.data[i].uv = t
    m = bpy.data.materials.new('hartov-' + name); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def face(x0, x1, y, z0, z1): return ((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1))
def wall(a, b, z0, z1): return ((*a, z0), (*b, z0), (*b, z1), (*a, z1))
sign = quads('sign', [(face(DX - .16, DX + DW + .16, D - .104, 2.06, 2.74), (0, 0, 1, 1))])
# cutout.png: left half a curtain of leaves that hangs; right, above, a bush; right, below, two metres of the blue railing
RAIL, VINE, BUSH = (.5, .004, 1, .496), (.004, 0, .492, .996), (.512, .512, .996, .996)
def run(a, b, z0, z1, uv, step, wob=0.):
    a, b = Vector(a), Vector(b); n = max(1, round((b - a).length / step)); out = []
    for i in range(n):
        p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n); u = uv if rnd.random() < .5 or not wob else (uv[2], uv[1], uv[0], uv[3]); out.append((wall(tuple(p), tuple(q), z0 + wob * rnd.random(), z1), u))
    return out
rails, vines = [], []
for f in (1, 2):
    z = f * S
    for a, b in (((1.2, D - 1.2), (W - 1.2, D - 1.2)), ((1.2, F + .9), (1.2, D - 1.2)), ((W - 1.2, F + .9), (W - 1.2, D - 1.2)), ((1.2, F + .9), (W - 1.2, F + .9))): rails += run(a, b, z, z + 1.05, RAIL, 2.)
z = 2 * S
vines += run((1.6, D - 1.26), (W - 1.6, D - 1.26), z - 1.15, z + .45, VINE, 1.5, .45) + run((1.26, F + 1.5), (1.26, D - 2), z - .9, z + .35, VINE, 1.5, .4) + run((W - 1.26, F + 1.), (W - 1.26, D - 2.4), z - 1.3, z + .3, VINE, 1.5, .5)
def bush(x, y, z, w, h):
    for a in (.3, .3 + math.pi / 3, .3 + 2 * math.pi / 3): c, s = math.cos(a) * w / 2, math.sin(a) * w / 2; vines.append((wall((x - c, y - s), (x + c, y + s), z, z + h), BUSH))
for x, y, z, w, h in ((.9, 9.2, .45, 1.7, 1.9), (1.9, 9.2, .45, 1.6, 1.6), (3.02, 9.25, .6, 1.1, 1.3), (10.75, 13., .38, 1.1, .9), (12.2, 12.6, .38, 1.2, 1.0), (.8, 13.9, .15, 1.2, 2.), *[(x, D - .9, S + .3, .8, .8) for x in (4.35, 5.5, 9.3, 12.3)], *[(x, D - .9, 2 * S + .3, .9, .5) for x in (3.9, 5., 6.2, 8.7, 10., 11.2)]): bush(x, y, z, w, h)
rail, green = quads('rail', rails), quads('green', vines)
if A.look:
    def pic(o, f, alpha):
        im = bpy.data.images.load(f'{A.out}/{f}.png'); m = o.data.materials[0]; m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; p = m.node_tree.nodes['Principled BSDF']; m.node_tree.links.new(t.outputs[0], p.inputs['Base Color'])
        if alpha: m.node_tree.links.new(t.outputs[1], p.inputs['Alpha'])
    pic(sign, 'sign', 0); pic(rail, 'cutout', 1); pic(green, 'cutout', 1)
    for k in (-1, 1): q = street.copy(); q.location.x = -9.8 if k < 0 else W; sc.collection.objects.link(q)
    street.location.z = -99
    at, turn, lens = {1: ((7.4, 7.6, 1.7), (93, 0, 0), 19), 2: ((4., -11, 1.7), (97, 0, -12), 24), 3: ((7., -1., 1.7), (90, 0, 0), 20), 4: ((6.3, 12.6, 1.55), (91, 0, 5), 24)}[A.look]
    c = bpy.data.cameras.new('c'); c.lens = lens; q = bpy.data.objects.new('c', c); q.location = at; q.rotation_euler = [math.radians(v) for v in turn]; sc.collection.objects.link(q); sc.camera = q
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 2.6; L.angle = .02; k = bpy.data.objects.new('sun', L); k.rotation_euler = (math.radians(-32), math.radians(14), 0); sc.collection.objects.link(k)
    sc.render.resolution_x, sc.render.resolution_y = 1120, 760; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.filepath = f'{A.out}/look{A.look}.png'; bpy.ops.render.render(write_still=True); sys.exit()
def bake(o, name, kind, samples, px, onto=None, **kw):
    sc.cycles.samples = samples
    im = onto or bpy.data.images.new(name, px, px, float_buffer=False); im.colorspace_settings.name = 'sRGB'
    for m in o.data.materials: n = m.node_tree.nodes; t = n.get('bake') or n.new('ShaderNodeTexImage'); t.name = 'bake'; t.image = im; n.active = t
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=kind, margin=3, use_clear=onto is None, **kw); im.filepath_raw = f'{A.out}/{name}.png'; im.file_format = 'PNG'; im.save(); return im
import time; t0 = time.time(); tell = lambda w: print(w, round(time.time() - t0), 's', flush=True)
for o in (court, street, office): unwrap(o); tell('unwrapped ' + o.name)
# what came later is baked apart, so its shade is not on the wall in the years before it
bpy.ops.object.select_all(action='DESELECT'); court.select_set(True); bpy.context.view_layer.objects.active = court; nw = court.data.attributes['now'].data; pick = [nw[i].value > 0 for i in range(len(nw))]
court.data.polygons.foreach_set('select', pick); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); court.data.polygons.foreach_set('select', pick); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
now = next(o for o in sc.objects if o.name.startswith('court.')); now.name = 'now'
sc.world.light_settings.distance = 4.
street.location.y = 60; rail.hide_render = green.hide_render = sign.hide_render = True
for o, px, late in ((court, A.px, now), (street, A.px // 2, None)):
    for kind, n, kw in (('DIFFUSE', 4, dict(pass_filter={'COLOR'})), ('AO', A.samples, {})):
        name = o.name + ('-ao' if kind == 'AO' else '-colour'); now.hide_render = True; im = bake(o, name, kind, n, px, **kw)
        if late: now.hide_render = False; bake(late, name, kind, n, px, onto=im, **kw)
    tell('baked ' + o.name)
now.hide_render = True
bake(office, 'office', 'COMBINED', 96, 768); tell('baked office')
street.location.y = 0
for o in (court, street, now, office):
    keep = bpy.data.materials.new('hartov-' + o.name); o.data.materials.clear(); o.data.materials.append(keep)
    for a in ('tex', 'now'): o.data.attributes.remove(o.data.attributes[a])
    for p in o.data.polygons: p.material_index = 0
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (court, street, now, office, rail, green)})
bpy.ops.export_scene.gltf(filepath=A.out + '/hartov.glb', export_format='GLB', export_image_format='NONE', export_materials='EXPORT', export_yup=True, export_tangents=False)
