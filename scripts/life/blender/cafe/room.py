"""LIFE · the supporters' cafe seen from his chair (owner's plan, wave 6: every table of the cafe is a game he knows).
One wide picture he moves with his finger: the board of the roads and the paper, the quiz machine and the album, the
counter with its screen and slate over the cards, the wall with the covered picture and the ballot box over the tactics
board. Two of it: `then` (the wooden set and its aerial) and `now` (the flat screen). What belongs to a club is a mask
of its own, coloured by the page; what is written is written by the page, in his language, on faces that look straight
at the lens. Everything is modelled here or is a prop the street already has.

  python with the `bpy` wheel -> room.py <out folder> <folder of plain glbs> <europe.png> <then|now> <width> <samples>
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector
OUT, SRC, MAP, ERA, W, SPP = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
rnd = random.Random(1923)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
CLUB = []
EYE, WALL = 1.55, 5.2


def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


def mat(name, col, rough=.6, metal=0, glow=0, noise=0, grain=None, clear=0, bump=.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if clear: b.inputs['Coat Weight'].default_value = clear; b.inputs['Coat Roughness'].default_value = .12
    if glow: b.inputs['Emission Color'].default_value = hexc(col); b.inputs['Emission Strength'].default_value = glow
    if noise or grain:
        tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); t = n.new('ShaderNodeTexNoise'); r = n.new('ShaderNodeValToRGB')
        mp.inputs['Scale'].default_value = grain or (3, 3, 3); t.inputs['Scale'].default_value = 3 if grain else 5; t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .62
        c = hexc(col); k = noise or .35
        r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72
        r.color_ramp.elements[0].color = tuple(x * (1 - k) for x in c[:3]) + (1,); r.color_ramp.elements[1].color = tuple(min(1, x * (1 + k * .7)) for x in c[:3]) + (1,)
        l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], t.inputs['Vector']); l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
        bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump or .12; bu.inputs['Distance'].default_value = .01; l.new(t.outputs['Fac'], bu.inputs['Height']); l.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m


def picture(name, path, rough=.7):
    m = mat(name, '#ffffff', rough); n = m.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); m.node_tree.links.new(t.outputs['Color'], n['Principled BSDF'].inputs['Base Color']); return m


M = {
    'plaster': mat('plaster', '#c9bfab', .92, noise=.1, bump=.25), 'panel': mat('panel', '#5b3a28', .5, grain=(14, 1, .8), noise=.4), 'table': mat('table', '#7a4a2e', .32, grain=(.7, 9, 9), noise=.42, clear=.5),
    'dark': mat('dark', '#1c2126', .5), 'steel': mat('steel', '#a9b0b2', .28, 1), 'brass': mat('brass', '#a98a63', .3, 1), 'glass': mat('glass', '#0c1216', .06, 0, clear=1),
    'tv': mat('tv', '#6f8f98', .4, glow=1.5), 'quiz': mat('quiz', '#1e4a54', .4, glow=1.2), 'slate': mat('slate', '#20292a', .95, noise=.25), 'cork': mat('cork', '#9b7350', .95, noise=.45, bump=.5),
    'paper': mat('paper', '#e9e1cd', .9, noise=.05), 'ink': mat('ink', '#4b4a46', .9), 'grey': mat('grey', '#a29b8c', .9), 'cream': mat('cream', '#e8dfc8', .55), 'teal': mat('teal', '#22444b', .42, clear=.4), 'teal2': mat('teal2', '#2f5d64', .5),
    'cloth': mat('cloth', '#d9d9d6', .95, noise=.08), 'clubpaint': mat('clubpaint', '#d9d9d6', .45, clear=.3), 'white': mat('white', '#efece4', .5), 'felt': mat('felt', '#2f5a45', .95, noise=.12), 'coffee': mat('coffee', '#2a1710', .12, clear=1), 'cup': mat('cup', '#efeae0', .2, clear=.8),
    'bulb': mat('bulb', '#ffe9cf', .4, glow=14), 'marquee': mat('marquee', '#fff1dd', .4, glow=2.2), 'floor': mat('floor', '#5e5148', .55, noise=.3), 'back': mat('back', '#cfd6d4', .5), 'skin': mat('skin', '#b8a48c', .8), 'red': mat('red', '#4f6a72', .5), 'thread': mat('thread', '#d9d9d6', .8), 'magnet': mat('magnet', '#24343a', .3, clear=.6),
    'map': picture('map', MAP),
}
g = M['glass'].node_tree.nodes['Principled BSDF']


def add(o, m, club=False):
    o.data.materials.clear(); o.data.materials.append(M[m] if isinstance(m, str) else m)
    if club: CLUB.append(o)
    return o


def box(c, s, m, bev=.006, club=False, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, min(s) * .45); b.segments = 3
    for p in o.data.polygons: p.use_smooth = bool(bev)
    return add(o, m, club)


def cyl(c, r, h, m, club=False, rot=(0, 0, 0), r2=None, n=40):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=c, rotation=rot); o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(.004, h * .3); b.segments = 2; b.limit_method = 'ANGLE'
    return add(o, m, club)


def ball(c, r, m, club=False, s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=c, segments=24, ring_count=14); o = bpy.context.object; o.scale = s
    for p in o.data.polygons: p.use_smooth = True
    return add(o, m, club)


def tube(pts, r, m, club=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', cu); S.collection.objects.link(o); cu.materials.append(M[m])
    if club: CLUB.append(o)
    return o


def prop(name, c, h=None, w=None, rot=0, tint=None):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb')); new = [o for o in bpy.data.objects if o not in old]
    ms = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(v) for o in ms for v in o.bound_box]; lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); d = hi - lo
    k = h / d.z if h else w / max(d.x, d.y); mid = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    e = bpy.data.objects.new('e_' + name, None); S.collection.objects.link(e)
    for o in new:
        if o.parent is None: mw = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw
    e.scale = (k,) * 3; e.rotation_euler = (0, 0, rot); v = Vector((mid.x * k, mid.y * k, mid.z * k)); v.rotate(e.rotation_euler); e.location = Vector(c) - v
    return ms


# the shell: plaster over a panelled dado, a rail with coats and scarves, the floor behind the table
box((0, WALL + .1, 1.6), (9, .2, 3.6), 'plaster', 0); box((0, WALL + 3, -.05), (9, 9, .1), 'floor', 0); box((0, 3.6, -.05), (9, 3.4, .1), 'floor', 0); box((0, 3.4, 3.15), (9, 4, .1), 'plaster', 0)
box((0, WALL - .02, .55), (9, .06, 1.1), 'panel', 0); box((0, WALL - .05, 1.12), (9, .1, .05), 'panel', .01)
for i in range(31): box((-4.5 + i * .3, WALL - .055, .55), (.018, .03, 1.06), 'panel', .004)
for x in (-4, 4): box((x + (.1 if x > 0 else -.1), 3.4, 1.6), (.2, 4, 3.6), 'plaster', 0)

# ── his table: long, varnished, worn at the edge
for i in range(5): box((0, 1.78 + i * .3, .775), (6.6, .296, .05), 'table', .008)
box((0, 1.62, .73), (6.6, .05, .1), 'panel', .01); box((0, 3.14, .73), (6.6, .05, .1), 'panel', .01)
T = .801

# ── 1 · the board of the roads
X = -2.5
box((X, WALL - .02, 1.93), (1.42, .05, 1.1), 'panel', .012); box((X, WALL - .055, 1.93), (1.32, .03, 1.0), 'cork', 0)
bpy.ops.mesh.primitive_plane_add(size=1, location=(X, WALL - .074, 1.93), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (1.2, .912, 1); add(o, 'map')
at = lambda px, py: (X + (px / 1250 - .5) * 1.2, WALL - .11, 1.93 + (.5 - py / 950) * .912)
home = at(860, 745)
for i, q in enumerate([(434, 428), (535, 560), (336, 629), (596, 426), (690, 574), (453, 483)]):
    p = at(*q); cyl((p[0], p[1] + .015, p[2]), .003, .05, 'steel', rot=(math.pi / 2, 0, 0)); ball((p[0], p[1] - .008, p[2]), .026, 'clubpaint', True)
    tube([(home[0] + (p[0] - home[0]) * t, p[1] + .004, home[2] + (p[2] - home[2]) * t - .05 * math.sin(math.pi * t)) for t in [j / 14 for j in range(15)]], .0055, 'thread', True)
ball((home[0], home[1] - .01, home[2]), .034, 'white')
for (dx, dz, r) in ((-.56, .42, .1), (.57, .36, -.14), (.56, -.4, .07)): box((X + dx, WALL - .08, 1.93 + dz), (.17, .004, .1), 'cream', .001, rot=(0, r, 0)); ball((X + dx, WALL - .09, 1.93 + dz + .035), .009, 'magnet')

# ── the paper, folded once, read by somebody already
def sheet(x, y, z, w, d, m, rot, curl=.0):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=16, size=1, location=(x, y, z), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (w, d, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v in o.data.vertices: v.co.z += curl * ((abs(v.co.x) / (w / 2)) ** 3 * .03 + .004 * math.sin(v.co.x * 9 + v.co.y * 5))
    for p in o.data.polygons: p.use_smooth = True
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .0014
    return add(o, m)


def flat(px, py, w, d, m, x, y, z, rot, club=False):
    c, s = math.cos(rot), math.sin(rot); return box((x + px * c - py * s, y + px * s + py * c, z), (w, d, .0012), m, 0, club, (0, 0, rot))


px, py, pr = -1.12, 2.28, .1
for k in range(3): sheet(px + .004 * k, py - .003 * k, T + .003 + .004 * k, .5, .62, 'paper', pr + .012 * k, .35)
z = T + .0165
flat(0, .262, .44, .012, 'ink', px, py, z, pr); flat(0, .1, .27, .19, 'grey', px - .085, py, z, pr); flat(0, .1, .25, .17, 'red', px - .085, py, z + .0008, pr)
for c in range(4):
    for r in range(15):
        if c < 2 and r < 9: continue
        flat(-.17 + c * .113, .185 - r * .03, .1 if r % 5 else .07, .007, 'grey', px, py, z, pr)
flat(.13, .215, .2, .02, 'ink', px, py, z, pr); flat(-.085, -.03, .27, .018, 'ink', px, py, z, pr)
prop('tea-set', (-1.62, 2.75, T), w=.42, rot=.4)

# ── 2 · the quiz machine
X, F = -.86, 4.42
box((X, F + .31, .92), (.74, .6, 1.84), 'teal', .02); box((X, F + .02, 1.9), (.8, .66, .28), 'teal2', .02); box((X, F - .312, 1.9), (.7, .012, .2), 'marquee', .004)
for sx in (-1, 1): box((X + sx * .385, F + .28, .95), (.03, .7, 1.95), 'clubpaint', .01, True)
box((X, F - .005, 1.42), (.66, .04, .56), 'dark', .02); box((X, F - .03, 1.42), (.56, .012, .44), 'quiz', .01)
box((X, F - .12, 1.045), (.72, .3, .06), 'teal2', .015, rot=(.18, 0, 0))
for i in range(4): cyl((X - .24 + i * .105, F - .17, 1.075), .034, .03, 'cream', rot=(.18, 0, 0)); cyl((X - .24 + i * .105, F - .172, 1.092), .025, .02, 'white', rot=(.18, 0, 0))
cyl((X + .24, F - .16, 1.08), .062, .03, 'dark', rot=(.18, 0, 0)); ball((X + .24, F - .165, 1.1), .05, 'clubpaint', True, (1, 1, .55))
box((X, F - .01, .72), (.34, .02, .22), 'steel', .01); box((X, F - .025, .74), (.05, .01, .008), 'dark', 0)

# ── the album on the table, a page of men and the ones still loose
ax, ay, ar = -.4, 2.28, -.08
box((ax, ay, T + .008), (.62, .43, .014), 'clubpaint', .004, True, (0, 0, ar))
for sx in (-1, 1):
    sheet(ax + sx * .149 * math.cos(ar), ay + sx * .149 * math.sin(ar), T + .022, .296, .4, 'paper', ar, .3)
    for r in range(3):
        for c in range(3):
            if (sx, r, c) in ((1, 1, 1), (1, 2, 2), (-1, 0, 2)): flat(sx * .149 - .09 + c * .09, .125 - r * .125, .07, .1, 'back', ax, ay, T + .0325, ar); continue
            flat(sx * .149 - .09 + c * .09, .125 - r * .125, .07, .1, ('teal2', 'red', 'grey')[(r * 2 + c + sx) % 3], ax, ay, T + .0325, ar)
            flat(sx * .149 - .09 + c * .09, .11 - r * .125, .036, .05, 'skin', ax, ay, T + .0335, ar); flat(sx * .149 - .09 + c * .09, .083 - r * .125, .06, .014, 'cream', ax, ay, T + .0337, ar)
for i in range(6):
    r = rnd.uniform(-.7, .7); x, y = ax - .24 + i * .105 + rnd.uniform(-.02, .02), ay - .31 + rnd.uniform(-.05, .03); box((x, y, T + .004 + .002 * i), (.074, .104, .002), 'cream', .001, rot=(0, 0, r)); flat(0, .008, .06, .07, ('red', 'teal2', 'grey')[i % 3], x, y, T + .0062 + .002 * i, r); flat(0, .012, .03, .04, 'skin', x, y, T + .0072 + .002 * i, r)

# ── 3 · the counter: bottles, the machine, the slate and the screen
X = .92
box((X, 4.42, .53), (1.5, .5, 1.06), 'panel', .015); box((X, 4.15, .52), (1.3, .03, .7), 'clubpaint', .01, True); box((X, 4.4, 1.08), (1.62, .62, .05), 'table', .012)
box((X, WALL - .1, 1.2), (1.5, .22, .03), 'panel', .006)
prop('bottles', (X - .5, WALL - .14, 1.215), h=.3); prop('bottles', (X + .53, WALL - .14, 1.215), h=.3, rot=math.pi)
box((X, WALL - .05, 1.6), (.86, .04, .56), 'panel', .012); box((X, WALL - .075, 1.6), (.78, .012, .48), 'slate', 0); box((X - .2, WALL - .085, 1.345), (.07, .02, .014), 'white', .004)
# the coffee machine and its cups
box((X + .47, 4.42, 1.27), (.46, .34, .32), 'steel', .035); box((X + .47, 4.235, 1.33), (.4, .02, .09), 'dark', .01)
for i in range(2): cyl((X + .37 + i * .2, 4.2, 1.235), .028, .035, 'dark'); box((X + .37 + i * .2, 4.12, 1.228), (.022, .13, .02), 'dark', .008); cyl((X + .37 + i * .2, 4.2, 1.135), .022, .045, 'cup', r2=.032)
for i in range(4): cyl((X + .3 + i * .1, 4.42, 1.455), .03, .05, 'cup', r2=.038)
for i in range(3): cyl((X - .62 + i * .085, 4.3, 1.165), .026, .12, 'glass', r2=.032)
cyl((X - .3, 4.36, 1.112), .1, .012, 'cup'); ball((X - .3, 4.36, 1.14), .055, 'skin', s=(1.2, 1, .55))
if ERA == 'then':
    box((X, WALL - .24, 2.02), (.98, .5, .03), 'panel', .006); box((X, WALL - .22, 2.345), (.92, .46, .6), 'panel', .03); box((X - .09, WALL - .455, 2.345), (.7, .02, .54), 'dark', .02); box((X - .09, WALL - .468, 2.345), (.62, .012, .46), 'tv', .03)
    for i in range(2): cyl((X + .345, WALL - .46, 2.5 - i * .13), .036, .03, 'brass', rot=(math.pi / 2, 0, 0))
    for i in range(6): box((X + .345, WALL - .455, 2.27 - i * .025), (.12, .01, .008), 'dark', 0)
else:
    box((X, WALL - .1, 2.2), (.1, .3, .1), 'dark', .01); box((X, WALL - .3, 2.2), (1.02, .05, .6), 'dark', .012); box((X, WALL - .328, 2.205), (.97, .006, .545), 'tv', 0)

# ── the cards on the table and two coffees over them
def card(x, y, z, r, m, face=False):
    box((x, y, z), (.13, .185, .0026), 'white', .001, rot=(0, 0, r)); flat(0, 0, .112, .167, m, x, y, z + .0018, r, m == 'clubpaint')
    if face: flat(0, .02, .086, .1, 'teal2', x, y, z + .003, r); flat(0, .015, .044, .065, 'skin', x, y, z + .0042, r); flat(0, -.056, .086, .02, 'ink', x, y, z + .003, r)
cx, cy = .42, 2.12
for i in range(5): a = .42 - i * .21; card(cx + .1 * (i - 2) * .92, cy - .012 * (i - 2) ** 2, T + .004 + .003 * i, a, 'cream', True)
for i in range(5): card(cx - .28 + .003 * i, cy + .42 - .002 * i, T + .003 + .0027 * i, .12 + .02 * i, 'clubpaint')
for i in range(3): card(cx - .03 + .15 * i, cy + .43, T + .003, .03 * (i - 1), 'clubpaint')
for (x, y) in ((cx + .33, cy + .3), (cx - .5, cy + .56)): cyl((x, y, T + .004), .075, .008, 'cup'); cyl((x, y, T + .045), .032, .07, 'cup', r2=.043); cyl((x, y, T + .078), .038, .004, 'coffee')

# ── 4 · the wall: the covered picture, the ballot box, the faces
X = 2.52
box((X - .3, WALL - .03, 2.05), (.6, .05, .78), 'brass', .015); box((X - .3, WALL - .055, 2.05), (.5, .02, .68), 'cream', 0)
# the man under the cloth
o = bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=50, size=1, location=(X - .3, WALL - .1, 2.1), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (.66, .74, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
for v in o.data.vertices: h = v.co.y; v.co.z += .018 * math.sin(v.co.x * 34 + 2 * math.sin(h * 5)) * (.45 - h) + .008 * math.sin(v.co.x * 71); v.co.y += .03 * math.sin(v.co.x * 9) * (.37 - h)
for p in o.data.polygons: p.use_smooth = True
add(o, 'cloth', True)
prop('frame-fancy', (X + .36, WALL - .03, 2.12), w=.42); prop('frame-hanging', (X + .36, WALL - .03, 1.62), w=.46); box((X + .36, WALL - .048, 1.78), (.36, .006, .2), 'grey', 0); [ball((X + .24 + i * .06, WALL - .05, 1.76 + .012 * (i % 2)), .02, 'ink', s=(1, .1, 1.1)) for i in range(5)]
box((X + .02, WALL - .16, 1.2), (1.1, .32, .035), 'panel', .008)
box((X - .27, WALL - .17, 1.38), (.34, .24, .32), 'panel', .012); box((X - .27, WALL - .17, 1.545), (.36, .26, .02), 'brass', .006); box((X - .27, WALL - .17, 1.557), (.17, .02, .006), 'dark', 0); box((X - .25, WALL - .165, 1.6), (.13, .003, .13), 'paper', 0, rot=(.12, .16, 0)); box((X - .27, WALL - .295, 1.38), (.2, .006, .13), 'cream', .002)
for i in range(4): box((X + .22 + .012 * i, WALL - .17 + .01 * i, 1.224 + .005 * i), (.16, .1, .004), 'paper', 0, rot=(0, 0, .3 * i))
# ── the tactics board: magnets, a pen, one of them still in his hand's place
bx, by, br = 1.14, 2.26, -.1
box((bx, by, T + .012), (.66, .5, .022), 'steel', .006, rot=(0, 0, br)); flat(0, 0, .62, .46, 'felt', bx, by, T + .0235, br)
for q in ((0, 0, .004, .46), (0, .226, .6, .004), (0, -.226, .6, .004), (.298, 0, .004, .45), (-.298, 0, .004, .45), (.24, .13, .11, .004), (.24, -.13, .11, .004), (.185, 0, .004, .264), (-.24, .13, .11, .004), (-.24, -.13, .11, .004), (-.185, 0, .004, .264)): flat(*q[:2], q[2], q[3], 'white', bx, by, T + .0243, br)
c, s = math.cos(br), math.sin(br)
for (u, v) in ((-.27, 0), (-.17, .15), (-.18, .05), (-.18, -.06), (-.17, -.16), (-.05, .1), (-.06, 0), (-.05, -.11), (.1, .13), (.13, -.01), (.09, -.13)): cyl((bx + u * c - v * s, by + u * s + v * c, T + .031), .018, .014, 'clubpaint', True)
for (u, v) in ((.03, .06), (.05, -.05), (.17, .09), (.2, -.07)): cyl((bx + u * c - v * s, by + u * s + v * c, T + .031), .018, .014, 'magnet')
cyl((bx + .4, by - .1, T + .009), .008, .13, 'white', rot=(math.pi / 2, 0, .5))
prop('plant', (1.72, 2.9, T), h=.34)

# ── what every such room collects: a scarf along the wall, pennants, a clock, the lamps
def scarf(x0, x1, z, y=WALL - .06):
    n = 40; me = bpy.data.meshes.new('s'); bm = bmesh.new(); rows = []
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; d = .07 * math.sin(math.pi * t); rows.append([bm.verts.new((x, y - .012 * math.sin(t * 21), z - d + e)) for e in (-.085, .085)])
    fs = [bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1])) for i in range(n)]
    me.materials.append(M['cloth']); me.materials.append(M['white'])
    for i, f in enumerate(fs): f.smooth = True; f.material_index = 1 if (i // 4) % 2 and 4 < i < 36 else 0
    bm.to_mesh(me); o = bpy.data.objects.new('scarf', me); S.collection.objects.link(o); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .008; CLUB.append(o)
    for t, x in ((0, x0), (1, x1)):
        for k in range(8): cyl((x + (-.03 if t == 0 else .03), y, z - .075 + k * .021), .0045, .07, 'white', rot=(0, math.pi / 2, 0), n=6)
scarf(-1.72, -.02, 2.42)
scarf(1.72, 1.98, 1.95)
prop('clock', (1.72, WALL - .04, 2.36), w=.26)
prop('dartboard', (-1.62, WALL - .04, 1.62), w=.36)
prop('wooden-stool', (-1.66, 4.7, 0), h=.72); prop('metal-stool', (.02, 3.9, 0), h=.8); prop('metal-stool', (1.86, 3.95, 0), h=.8)
for i in range(26):
    x = -3.25 + i * .26; z = 2.78 - .06 * abs(math.sin(i * math.pi / 6.5)); me = bpy.data.meshes.new('p'); me.from_pydata([(x - .09, WALL - .25, z), (x + .09, WALL - .25, z), (x, WALL - .26, z - .2)], [], [(0, 1, 2)]); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); add(o, 'cloth' if i % 2 else 'white', bool(i % 2)); o.modifiers.new('s', 'SOLIDIFY').thickness = .003
tube([(-3.4 + i * .13, WALL - .25, 2.785 - .06 * abs(math.sin(i * math.pi / 13))) for i in range(53)], .003, 'white')
for x in (-1.75, 0, 1.75):
    cyl((x, 3.55, 2.72), .008, .5, 'dark'); cyl((x, 3.55, 2.5), .17, .15, 'teal2', r2=.05); ball((x, 3.55, 2.43), .04, 'bulb')
    li = bpy.data.lights.new('l', 'SPOT'); li.energy = 150; li.spot_size = 2.1; li.spot_blend = .7; li.color = (1, .86, .72); li.shadow_soft_size = .12; o = bpy.data.objects.new('l', li); o.location = (x, 3.45, 2.38); S.collection.objects.link(o)


def area(loc, to, size, e, col):
    li = bpy.data.lights.new('a', 'AREA'); li.energy = e; li.size = size; li.color = col; o = bpy.data.objects.new('a', li); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
area((-3.6, 1.2, 2.6), (1, 5, 1.2), 1.4, 120, (1, .78, .62)); area((3.4, .6, 2.8), (-.6, 4.4, 1.3), 1.8, 34, (.66, .84, 1)); area((0, .2, 3), (0, 3.4, .8), 2.4, 20, (1, .93, .85))
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .7, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = .12

# ── the lens: straight at the wall, lowered by its shift, so what hangs there keeps its corners
cam = bpy.data.cameras.new('c'); cam.sensor_width = 36; half = .645; cam.lens = 18 / half; cam.shift_y = -(.0625) / (2 * half); o = bpy.data.objects.new('c', cam); o.location = (0, 0, EYE); o.rotation_euler = (math.pi / 2, 0, 0); S.collection.objects.link(o); S.camera = o
cam.dof.use_dof = False
r = S.render; r.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 6; S.cycles.caustics_reflective = False; S.cycles.caustics_refractive = False
r.resolution_x, r.resolution_y = W, W // 2; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .3
r.image_settings.file_format = 'PNG'; r.filepath = os.path.join(OUT, f'cafe-{ERA}.png'); bpy.ops.render.render(write_still=True)

# ── the club's own things: a mask, one pass, white on black
on = bpy.data.materials.new('on'); on.use_nodes = True; nt = on.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], u.inputs[0])
off = on.copy(); off.node_tree.nodes['Emission'].inputs[0].default_value = (0, 0, 0, 1)
mine = set(CLUB); white = {M['white'].name}
for ob in S.objects:
    if ob.type not in ('MESH', 'CURVE'): continue
    for sl in ob.material_slots: sl.material = on if ob in mine and sl.material and sl.material.name not in white else off
for ob in list(S.objects):
    if ob.type == 'LIGHT': bpy.data.objects.remove(ob)
S.world.node_tree.nodes['Background'].inputs[1].default_value = 0; S.cycles.samples = 12; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = 0
r.filepath = os.path.join(OUT, f'club-{ERA}.png'); bpy.ops.render.render(write_still=True)
print('ROOM', ERA)
