"""LIFE · the opening picture, "the way to the light": the street that goes down to the ground at dusk, the crowd going
the same way, and the two of them in front, seen from behind. It stands under the loading, the title and the name, and
it grows old with him: `child` (hand in hand), `grown` (side by side), `father` (his own on his shoulders, the
grandfather beside them). The people are the street's own bodies, posed by the game's own clips (pose.mjs). What belongs
to a club is a mask the page colours.

  python with the `bpy` wheel -> walk.py <out> <folder pose.mjs wrote> <child|grown|father> <p|l> <width> <samples>
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector
OUT, SRC, ERA, SHAPE, W, SPP = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
T = {}; TOWERS = []


def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


def mat(name, col, rough=.7, glow=0, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = hexc(col); b.inputs['Emission Strength'].default_value = glow
    return m


def haze(name, col, strength, shape):
    """light hanging in the air: an emission that fades, never a solid. shape 'spot' = round, 'low' = thick at the foot"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); add = n.new('ShaderNodeAddShader'); tr = n.new('ShaderNodeBsdfTransparent'); em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = hexc(col)
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); g = n.new('ShaderNodeTexGradient'); r = n.new('ShaderNodeValToRGB'); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = strength
    if shape == 'spot': g.gradient_type = 'SPHERICAL'; mp.inputs['Location'].default_value = (-1, -1, 0); mp.inputs['Scale'].default_value = (2, 2, 1); r.color_ramp.interpolation = 'EASE'; r.color_ramp.elements.new(.55).color = (.12, .12, .12, 1)
    else: mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2); mp.inputs['Location'].default_value = (1, 0, 0); r.color_ramp.interpolation = 'EASE'
    l.new(tc.outputs['UV'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], g.inputs['Vector']); l.new(g.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], mu.inputs[0]); l.new(mu.outputs[0], em.inputs['Strength'])
    l.new(tr.outputs[0], add.inputs[0]); l.new(em.outputs[0], add.inputs[1]); l.new(add.outputs[0], out.inputs['Surface']); return m


M = {'road': mat('road', '#23272d', .3), 'walk': mat('walk', '#3a3c40', .6), 'kerb': mat('kerb', '#6b6a66', .7), 'wall': mat('wall', '#8d8272', .9), 'wall2': mat('wall2', '#7c7468', .9), 'wall3': mat('wall3', '#9a8d78', .9), 'dark': mat('dark', '#1d2228', .7),
     'win': mat('win', '#ffc98a', .5, 2.6), 'win2': mat('win2', '#ffdcae', .5, 1.2), 'off': mat('off', '#1a2430', .2), 'shut': mat('shut', '#3c5a50', .7), 'conc': mat('conc', '#6d6f70', .85), 'steel': mat('steel', '#5a6168', .5), 'lamp': mat('lamp', '#f3f7ff', .5, 60), 'cloth': mat('cloth', '#e2e0da', .9), 'club': mat('club', '#dcdcd8', .85),
     'c0': mat('c0', '#2b3440', .9), 'c1': mat('c1', '#4a4640', .9), 'c2': mat('c2', '#39423c', .9), 'c3': mat('c3', '#5d5a55', .9), 'coat': mat('coat', '#33424f', .85),
     'cream': mat('cream', '#e9e2cf', .9), 'inside': mat('inside', '#eaf0f4', .5, 5), 'street': mat('street', '#ffdcae', .5, 30), 'leaf': mat('leaf', '#26352c', .9), 'trunk': mat('trunk', '#3a3029', .9),
     'warm': haze('warm', '#ffcf96', .5, 'spot'), 'mist': haze('mist', '#a9bcd2', .16, 'low')}


def solid(kind, make, c, rot=(0, 0, 0), scale=(1, 1, 1)):
    """one mesh a kind, copied: thousands of small things without the operators' price"""
    if kind not in T: bm = bmesh.new(); make(bm); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); T[kind] = me
    o = bpy.data.objects.new('o', T[kind].copy()); o.location = c; o.rotation_euler = rot; o.scale = scale; S.collection.objects.link(o); return o


def put(o, m, club=False):
    o.data.materials.clear(); o.data.materials.append(M['club' if club else m]); return o


def box(c, s, m, club=False, rot=(0, 0, 0), bev=0):
    o = solid('box', lambda b: bmesh.ops.create_cube(b, size=1), c, rot, s)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2
    return put(o, m, club)


def cyl(a, b, r, m, club=False):
    a, b = Vector(a), Vector(b); d = b - a; return put(solid('cyl', lambda q: bmesh.ops.create_cone(q, cap_ends=True, segments=12, radius1=1, radius2=1, depth=1), (a + b) / 2, d.to_track_quat('Z', 'Y').to_euler(), (r, r, d.length)), m, club)


def card(c, w, h, m, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = (w, h, 1); o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; return put(o, m)


# ── the road goes a little down to the ground, so the light is always in front of them
box((0, 40, -.05), (6.0, 110, .1), 'road')
for s in (-1, 1): box((s * 4.5, 40, .03), (3.0, 110, .16), 'walk'); box((s * 3.02, 40, .035), (.16, 110, .17), 'kerb')
for i in range(26): box((0, -2 + i * 3.4, .004), (.12, 1.5, .012), 'kerb')

# ── the houses: plaster, balconies, shutters, somebody still home
for side in (-1, 1):
    y = -6
    while y < 66:
        d = R.uniform(8, 12); fl = R.choice([3, 4, 4]); h = fl * 3.05 + .7; x = side * (5.9 + R.uniform(0, .4)); w = R.choice(['wall', 'wall2', 'wall3'])
        box((x + side * 3, y + d / 2, h / 2), (6, d - .25, h), w); box((x + side * 3, y + d / 2, h + .12), (6.3, d - .1, .24), 'kerb')
        for f in range(fl):
            z = 1.7 + f * 3.05; n = 3 if d > 9.5 else 2
            for k in range(n):
                yy = y + (k + .5) * d / n
                lit = R.random() < (.3 if f else .16); box((x - side * .02, yy, z), (.06, 1.15, 1.45 if f else 1.6), R.choice(['win', 'win2']) if lit else 'off')
                if not lit and R.random() < .6: box((x - side * .05, yy, z), (.05, 1.2, 1.5), 'shut')
                if f and R.random() < .62:
                    box((x - side * .55, yy, z - 1.0), (1.15, 2.0, .12), 'kerb')
                    for q in range(9): box((x - side * 1.1, yy - .92 + q * .23, z - .5), (.025, .025, .9), 'dark')
                    box((x - side * 1.1, yy, z - .05), (.04, 2.0, .04), 'dark')
                    if R.random() < .34: box((x - side * 1.14, yy + .1, z - .55), (.015, 1.3, .85), 'cloth', True)
        y += d
for y in (3, 21, 39): # street lamps, warm
    for s in (-1, 1):
        q = y + (6 if s > 0 else 0); cyl((s * 3.5, q, 0), (s * 3.5, q, 5.4), .05, 'dark'); cyl((s * 3.5, q, 5.4), (s * 2.6, q, 5.6), .035, 'dark'); box((s * 2.55, q, 5.56), (.5, .16, .07), 'street'); card((s * 2.55, q - .1, 5.5), 4.2, 4.2, 'warm')
        L = bpy.data.lights.new('s', 'POINT'); L.energy = 130; L.color = (1, .74, .46); L.shadow_soft_size = .2; o = bpy.data.objects.new('s', L); o.location = (s * 2.55, q, 5.3); S.collection.objects.link(o)
for i, y in enumerate((6, 9, 14.5, 19, 24, 30)): # bunting over the road, in the club's colour, sagging
    if i % 2: continue
    for k in range(17):
        x = -7 + k * .875; z = 7.2 - 1.1 * (1 - (x / 7) ** 2)
        o = solid('tri', lambda q: q.faces.new([q.verts.new(v) for v in ((-.2, 0, 0), (.2, 0, 0), (0, 0, -.42))]), (x, y + 4, z)); put(o, 'cloth' if k % 2 else 'cream', bool(k % 2))
    cyl((-7, y + 4, 7.35), (0, y + 4, 6.28), .012, 'dark'); cyl((0, y + 4, 6.28), (7, y + 4, 7.35), .012, 'dark')

# ── the ground: a dark wall of concrete with the light coming over it and out of its mouths
G = 72
box((0, G + 4, 6.2), (70, 8, 12.4), 'conc'); box((0, G + 6, 12.8), (72, 13, .5), 'dark')
for x in range(-30, 31, 5): box((x, G - .5, 6.2), (.7, 1.2, 12.4), 'conc')
for x in (-4.6, 0, 4.6): box((x, G - .15, 2.1), (3.3, .5, 4.2), 'inside')
box((0, G - .3, 9.6), (60, .3, 1.5), 'inside'); box((0, G - 1.1, 5.4), (17, .3, 1.7), 'cloth', True)
for (x, y, h) in ((-13, G + 2, 26), (13, G + 2, 26), (-7.4, G + 44, 33), (7.4, G + 44, 33)):
    for s in (-1, 1): cyl((x + s * .9, y, 0), (x + s * .55, y, h), .14, 'steel')
    for k in range(12): cyl((x - .9 + .03 * k, y, 2 + k * 2.4), (x + .9 - .03 * k, y, 3.6 + k * 2.4), .06, 'steel')
    box((x, y, h + 1.6), (5.6, .5, 3.9), 'dark')
    for a in range(6):
        for b in range(4): put(solid('ball', lambda q: bmesh.ops.create_icosphere(q, subdivisions=2, radius=.34), (x - 2.25 + a * .9, y - .4, h + .25 + b * .9)), 'lamp')
    TOWERS.append(Vector((x, y - .4, h + 1.6)))
    L = bpy.data.lights.new('f', 'SPOT'); L.energy = 9000; L.color = (.86, .93, 1); L.spot_size = 1.1; L.spot_blend = .6; L.shadow_soft_size = 1.6; o = bpy.data.objects.new('f', L); o.location = (x, y - 1, h + 1); o.rotation_euler = (Vector((0, 4, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
for y in (14, 24, 36, 50, 64): card((0, y, 3.4), 40, 7, 'mist')


# ── people: the street's own bodies
P = {}; Q = {}


def person(name, at, yaw=0, k=1.0, top=None, trim=None):
    if name not in P:
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb')); P[name] = [o for o in bpy.data.objects if o not in old]; new = P[name]
    else:
        new = []
        for q in P[name]:
            if q.type == 'MESH': o = q.copy(); o.parent = None; o.matrix_world = Q.get(q, q.matrix_world.copy()); S.collection.objects.link(o); new.append(o)
    e = bpy.data.objects.new('p', None); S.collection.objects.link(e)
    for o in new:
        if o.parent is None: Q.setdefault(o, o.matrix_world.copy()); o.parent = e
        if o.type != 'MESH': continue
        for s in o.material_slots:
            n = s.material.name.split('.')[0]
            if s.link != 'OBJECT': m = s.material; s.link = 'OBJECT'; s.material = m
            if n in ('tint_top', 'c0', 'c1', 'c2', 'c3', 'club', 'cream') and top: s.material = M[top]
            if n.endswith('_shoes'): s.material = M['cream' if k > 1.05 or name.startswith('boy') else 'dark']
            if n in ('tint_trim', 'coat') and (trim or top): s.material = M[trim or top]
    # the clips face +z of glTF, which Blender has as -y; they walk away from the lens (+y)
    e.rotation_euler = (0, 0, math.pi + yaw); e.scale = (k,) * 3; e.location = at; bpy.context.view_layer.update(); J = json.load(open(os.path.join(SRC, name + '.json')))
    return e, {b: e.matrix_world @ Vector((p[0], -p[2], p[1])) for b, p in J.items()}


def scarf(neck, back, r=.095, tail=.6, w=.15, sway=0, out=0):
    """round the neck and one end down the back, in bars of the club's colour and cream"""
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.042, location=neck, rotation=(.25, 0, 0)); o = bpy.context.object; o.scale = (1.12, .95, 1.25); put(o, 'cloth', True)
    # one strip of cloth, over the shoulder and down: bars woven into it, not laid on it
    n, m = 42, 6; bm = bmesh.new(); V = []
    for a in range(n + 1):
        t = a / n; z = neck.z + .035 - t * tail; x = neck.x + .055 + .02 * math.sin(t * 5 + sway); y = min(neck.y, back.y) - .078 - .052 * math.sin(min(1, t * 2.2) * math.pi / 2) + .05 * t * t - out * min(1, t * 2.5)  # out: over a coat
        V.append([bm.verts.new((x + (b / m - .5) * w * (1 - .12 * t), y + .012 * math.cos((b / m - .5) * math.pi * 1.4 + sway) - .004 * math.sin(t * 17 + b), z - .004 * b * math.sin(sway)) ) for b in range(m + 1)])
    for a in range(n):
        for b in range(m): f = bm.faces.new((V[a][b], V[a][b + 1], V[a + 1][b + 1], V[a + 1][b])); f.smooth = True; f.material_index = (a // 7) % 2
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); me.materials.append(M['club']); me.materials.append(M['cream']); o = bpy.data.objects.new('s', me); S.collection.objects.link(o); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .014
    for i in range(9): f = (i + .5) / 9; cyl((x + (f - .5) * w * .88, y - .004, z), (x + (f - .5) * w * .92, y - .004, z - .05), .0045, 'cream')


def flag(at, h, w, d, lean=0, seed=0):
    a = Vector(at); b = a + Vector((lean, 0, h)); cyl(a, b, .018, 'cream')
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=26, y_subdivisions=12, size=1); o = bpy.context.object
    for v in o.data.vertices:
        u = v.co.x + .5; q = v.co.y; v.co = Vector((u * w, math.sin(u * 7 + seed) * .16 * u + math.sin(q * 4 + u * 3) * .05, q * d - u * u * .22 * w))
    for p in o.data.polygons: p.use_smooth = True
    o.location = b - Vector((0, 0, d / 2)); o.data.materials.clear(); o.data.materials.append(M['club'])


crowd = sorted(f[:-4] for f in os.listdir(SRC) if f.startswith('c-') and f.endswith('.glb'))
spot = []
for i in range(140):
    for _ in range(60):
        y = 3.4 + (i / 140) ** 1.25 * 58; x = R.uniform(-1, 1) * 4.3; lane = 1.3 if y < 9 else .7 if y < 15 else 0
        if abs(x) > lane + .1 and all((x - a) ** 2 + (y - b) ** 2 > .5 for a, b in spot): break
    spot.append((x, y)); e, J = person(crowd[i % len(crowd)], (x, y, 0), R.uniform(-.14, .14), R.uniform(.96, 1.05), R.choice(['club', 'club', 'cream', 'c0', 'c1', 'c2', 'c3']))
    if R.random() < .4: scarf(J['neck_01'], J['spine_03'], sway=i)
flag((-2.6, 12.5, 1.5), 2.7, 1.9, 1.25, -.25, 1); flag((3.0, 20, 1.5), 3.1, 2.3, 1.5, .2, 3); flag((-1.6, 30, 1.6), 3.4, 2.4, 1.6, .1, 5); flag((2.2, 42, 1.6), 3.6, 2.6, 1.7, -.2, 2)

# ── the two of them
Y = 0
if ERA == 'child':
    d, DJ = person('dad-hand', (-.3, Y, 0), 0, 1, 'coat'); b, BJ = person('boy-hand', (0, 0, 0), 0, 1.07, 'cream', 'club')
    # his hand is in his father's: he stands where the two hands are one
    v = DJ['hand_r'] - BJ['hand_l'] + Vector((.035, 0, 0)); v.z = 0; b.location = v; BJ = {q: p + v for q, p in BJ.items()}
    scarf(DJ['neck_01'], DJ['spine_03'])
elif ERA == 'grown':
    d, DJ = person('dad-old', (-.42, Y, 0), .05, .98, 'c3'); b, BJ = person('me-grown', (.42, Y + .06, 0), -.05, 1.02, 'coat'); scarf(DJ['neck_01'], DJ['spine_03'], out=.07); scarf(BJ['neck_01'], BJ['spine_03'], sway=2)
else:
    b, BJ = person('me-up', (.3, Y, 0), 0, 1.02, 'coat'); k, KJ = person('boy-up', (0, 0, 0), 0, 1, 'cream', 'club')
    # the small one sits on his shoulders: hips a hand behind the neck, over it
    k.location = BJ['neck_01'] - KJ['pelvis'] + Vector((0, -.06, .1)); d, DJ = person('dad-old', (-.62, Y + .05, 0), .06, .97, 'c3'); scarf(DJ['neck_01'], DJ['spine_03'], out=.07)
print('hands', {k: tuple(round(x, 3) for x in v) for k, v in DJ.items() if 'hand' in k}, {k: tuple(round(x, 3) for x in v) for k, v in BJ.items() if 'hand' in k})

# ── dusk
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; n = S.world.node_tree.nodes; l = S.world.node_tree.links
tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs['Z'], r.inputs['Fac']); l.new(r.outputs['Color'], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = .62
e = r.color_ramp.elements; e[0].position = 0; e[0].color = hexc('#d9a58c'); e[1].position = .9; e[1].color = hexc('#0f1b33')
for p, c in ((.1, '#b98f95'), (.24, '#6b7296'), (.48, '#2f4268')): e.new(p).color = hexc(c)
L = bpy.data.lights.new('k', 'AREA'); L.energy = 60; L.size = 4; L.color = (1, .82, .68); o = bpy.data.objects.new('k', L); o.location = (-2.6, -4.2, 3.4); o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)

c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam; c.sensor_fit = 'VERTICAL'
tall = {'child': 0, 'grown': .12, 'father': .4}[ERA]
if SHAPE == 'p': cam.location = (.05, -5.3 - tall * 2, 1.45); c.angle = math.radians(56); look = (0, 6, 2.55 + tall * .4)
else: cam.location = (-1.5, -5.4 - tall * 2, 1.3); c.angle = math.radians(38); look = (-1.7, 6, 1.95 + tall * .4)
cam.rotation_euler = (Vector(look) - cam.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof = True; c.dof.focus_distance = 6.6 + tall * 2; c.dof.aperture_fstop = 2.4

bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.cycles.transparent_max_bounces = 24; S.cycles.sample_clamp_indirect = 4
S.render.resolution_x = W; S.render.resolution_y = round(W * (1860 / 860 if SHAPE == 'p' else 900 / 1600)); S.render.resolution_percentage = 100
json.dump([[round(q.x, 4), round(1 - q.y, 4), round(1 / q.z, 5)] for q in (world_to_camera_view(S, cam, t) for t in TOWERS)], open(os.path.join(OUT, f'towers-{ERA}-{SHAPE}.json'), 'w'))
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
S.render.filepath = os.path.join(OUT, f'walk-{ERA}-{SHAPE}.png'); bpy.ops.render.render(write_still=True)
# ── the club's own things: a mask, white on black
wh = bpy.data.materials.new('wh'); wh.use_nodes = True; n = wh.node_tree.nodes; n.clear(); em = n.new('ShaderNodeEmission'); ou = n.new('ShaderNodeOutputMaterial'); wh.node_tree.links.new(em.outputs[0], ou.inputs[0])
bk = bpy.data.materials.new('bk'); bk.use_nodes = True; n = bk.node_tree.nodes; n.clear(); em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 0; ou = n.new('ShaderNodeOutputMaterial'); bk.node_tree.links.new(em.outputs[0], ou.inputs[0])
for o in S.objects:
    if o.type != 'MESH': continue
    if any(s.material and s.material.name.startswith(('warm', 'mist')) for s in o.material_slots): o.hide_render = True; continue
    for s in o.material_slots: s.material = wh if s.material and s.material.name in ('club', 'wh') else bk
S.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; S.cycles.samples = 24; S.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = 0
S.render.filepath = os.path.join(OUT, f'club-{ERA}-{SHAPE}.png'); bpy.ops.render.render(write_still=True)
