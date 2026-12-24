"""LIFE · the close-up games' own cast and things: the street's bodies, posed by the game's clips (../walk/pose.mjs) and
photographed as cut-outs under one evening lamp, and the small things a hand holds. Every picture comes twice: as it is,
and as a mask of what belongs to a club (a shirt, a scarf, a cap), so one sheet dresses every club.

  node scripts/life/blender/walk/pose.mjs <tools> scripts/life/blender/hands/jobs.json <posed>
  python with the `bpy` wheel -> hands.py <posed> <out> [only,these]
  python -> pack.py <out>      (public/life/games/hands.webp, hands-club.webp, lib/life/hood/acts/scenes/hands-atlas.json)
"""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector
SRC, OUT, ONLY = sys.argv[1], sys.argv[2], (sys.argv[3].split(',') if len(sys.argv) > 3 else None)
os.makedirs(OUT, exist_ok=True)
PX = 190  # pixels a metre, people


def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)


def mat(name, col, rough=.7, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m


def flat(name, k):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); em = n.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = k; ou = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(em.outputs[0], ou.inputs[0]); return m


def stage():
    global S, M
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    M = {'club': mat('club', '#d6d6d2', .85), 'cream': mat('cream', '#e9e2cf', .9), 'dark': mat('dark', '#1d2228', .6), 'steel': mat('steel', '#9aa1a8', .35, .9), 'white': mat('white', '#efece4', .5), 'wood': mat('wood', '#8a5a36', .6), 'glass': mat('glass', '#a9bcc6', .1), 'tea': mat('tea', '#7a2c12', .2),
         'cone': mat('cone', '#c4532c', .55), 'tin': mat('tin', '#b3b8bd', .3, .8), 'card': mat('card', '#b08a62', .9), 'green': mat('green', '#2f5a45', .15), 'wh': flat('wh', 1), 'bk': flat('bk', 0)}
    S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; b = S.world.node_tree.nodes['Background']; b.inputs['Color'].default_value = hexc('#8fa0b8'); b.inputs['Strength'].default_value = .55
    for at, e, size, col in (((-2.4, -3.2, 3.6), 230, 2.2, (1, .86, .72)), ((2.8, 1.6, 2.8), 260, 1.4, (.78, .88, 1)), ((1.6, -3.4, .8), 40, 2.5, (1, .9, .8))):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.size = size; L.color = col; o = bpy.data.objects.new('l', L); o.location = at; o.rotation_euler = (Vector((0, 0, .9)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam; c.type = 'ORTHO'
    S.render.engine = 'CYCLES'; S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; S.render.resolution_percentage = 100


def shoot(name, at, w, h, px, pitch=8, spp=40, still=False):
    """the lens stands in front (−y), a little up; w × h metres round `at`"""
    cam = S.camera; a = math.radians(pitch)
    if not still: cam.data.ortho_scale = max(w, h); cam.location = Vector(at) + Vector((0, -6 * math.cos(a), 6 * math.sin(a))); cam.rotation_euler = (Vector(at) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    S.render.resolution_x, S.render.resolution_y = round(w * px), round(h * px)
    S.cycles.samples = spp; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .55
    S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
    was = []
    for o in S.objects:
        if o.type == 'MESH':
            for s in o.material_slots:
                was.append((s, s.material)); s.material = M['wh'] if s.material and s.material.name == 'club' else M['bk']
    S.cycles.samples = 8; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = 0
    S.render.filepath = os.path.join(OUT, name + '-club.png'); bpy.ops.render.render(write_still=True)
    for s, m in was: s.material = m


def palm(name, px=900):
    """an open hand seen by whoever it is held out to: the body as it stands, the lens before its palm, fingers up"""
    J = person(name, 0); w, e, i, m, p = (J[k] for k in ('hand_r', 'lowerarm_r', 'index_01_r', 'middle_01_r', 'pinky_01_r'))
    up = (m - w).normalized(); n = (i - w).cross(p - w).normalized(); r = up.cross(n).normalized(); k = (m - w).length; at = m + up * k * .05
    from mathutils import Matrix
    M4 = Matrix((r, up, n)).transposed()
    # only the hand and its sleeve: what lies behind the wrist is not in the picture
    cam = S.camera; cam.data.ortho_scale = k * 3.9; cam.location = at + n * 1.2; cam.rotation_euler = M4.to_euler(); cam.data.clip_start = 1.2 - k * 1.1; cam.data.clip_end = 1.2 + k * 1.1
    L = bpy.data.lights.new('palm', 'AREA'); L.energy = 14; L.size = .6; L.color = (1, .88, .76); o = bpy.data.objects.new('palm', L); o.location = at + n * .8 + up * .5 - r * .4; o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    return k * 3.9


def person(name, yaw, top='club', trim='cream', cap=None):
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb'))
    e = bpy.data.objects.new('p', None); S.collection.objects.link(e)
    for o in [o for o in S.objects if o.parent is None and o is not e and o.type not in ('LIGHT', 'CAMERA')]: o.parent = e
    for o in S.objects:
        if o.type != 'MESH': continue
        for s in o.material_slots:
            n = s.material.name.split('.')[0]
            if s.link != 'OBJECT': m = s.material; s.link = 'OBJECT'; s.material = m
            if n == 'tint_top': s.material = M[top]
            if n == 'tint_trim': s.material = M[trim]
            if n == 'acc_cap' and cap: s.material = M[cap]
    e.rotation_euler = (0, 0, yaw); bpy.context.view_layer.update(); J = json.load(open(os.path.join(SRC, name + '.json')))
    return {b: e.matrix_world @ Vector((p[0], -p[2], p[1])) for b, p in J.items()}


def cloth(rows, name='s'):
    """a strip of knitted cloth through the rows of points, in bars: the club's, cream"""
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rows]
    for a in range(len(V) - 1):
        for b in range(len(V[a]) - 1): f = bm.faces.new((V[a][b], V[a][b + 1], V[a + 1][b + 1], V[a + 1][b])); f.smooth = True; f.material_index = (a // 5) % 2
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(M['club']); me.materials.append(M['cream']); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .016; q.offset = 0; return o


def scarf(neck, chest):
    # round the neck, a roll of cloth, and two ends down the chest
    rows = []
    for a in range(41):
        t = a / 40 * math.tau; r = Vector((math.sin(t) * .112, -math.cos(t) * .108 + .005, 0)); rows.append([neck + r * (1 + .16 * math.cos(b / 6 * math.pi - math.pi / 2)) + Vector((0, 0, -.065 + b * .02 - .035 * math.cos(t))) for b in range(7)])
    cloth(rows)
    for s, tail in ((-1, .46), (1, .38)):
        rows = []
        for a in range(34):
            t = a / 33; z = neck.z - .04 - t * tail; y = min(neck.y, chest.y) - .13 - .05 * math.sin(min(1, t * 2) * math.pi / 2) + .02 * t; x = neck.x + s * (.055 + .03 * t); rows.append([Vector((x + (b / 5 - .5) * .115, y - .01 * math.cos((b / 5 - .5) * 3), z)) for b in range(6)])
        cloth(rows)


def add(prim, m, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, bev=0, **k):
    getattr(bpy.ops.mesh, 'primitive_' + prim + '_add')(location=at, rotation=rot, **k); o = bpy.context.object; o.scale = scale; o.data.materials.append(M[m])
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    if smooth: [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    return o


def turned(m, prof, at=(0, 0, 0), n=40):
    bm = bmesh.new(); V = [[bm.verts.new((r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z)) for i in range(n)] for r, z in prof]
    for a in range(len(V) - 1):
        for i in range(n): f = bm.faces.new((V[a][i], V[a][(i + 1) % n], V[a + 1][(i + 1) % n], V[a + 1][i])); f.smooth = True
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(M[m]); o = bpy.data.objects.new('t', me); o.location = at; S.collection.objects.link(o); return o


def prop(file, scale=1.0, at=(0, 0, 0), yaw=0):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'public/life/props/{file}.glb'); e = bpy.data.objects.new('g', None); S.collection.objects.link(e); new = [o for o in bpy.data.objects if o not in old and o is not e]
    for o in new:
        if o.parent is None: o.parent = e
    e.scale = (scale,) * 3; e.rotation_euler = (0, 0, yaw); e.location = at; bpy.context.view_layer.update(); return e, new


# ── the small things: name -> (build, width, height, middle, pixels a metre, pitch)
def cone():
    add('cube', 'cone', (0, 0, .015), scale=(.36, .36, .03), bev=.01, size=1, smooth=False); turned('cone', [(.145, .03), (.03, .5), (.022, .51), (0, .51)]); turned('white', [(.114, .16), (.084, .28)], (0, 0, 0)).scale = (1.02, 1.02, 1)


def mic():
    turned('dark', [(0, 0), (.016, 0), (.018, .02), (.02, .17), (.024, .2)]); add('uv_sphere', 'club', (0, 0, .25), scale=(.05, .05, .062), segments=48, ring_count=24, radius=1); add('cube', 'white', (0, 0, .165), scale=(.066, .066, .05), bev=.006, size=1, smooth=False)


def pen():
    turned('dark', [(0, 0), (.0012, .001), (.0045, .02), (.005, .03), (.005, .14), (0, .142)]).rotation_euler = (0, .7, .4); turned('steel', [(.0051, .1), (.0056, .102), (.0056, .108), (.0051, .11)]).rotation_euler = (0, .7, .4)


def salt():
    turned('glass', [(0, 0), (.03, 0), (.033, .01), (.028, .07), (.026, .085)]); turned('white', [(0, .055), (.026, .055), (.0295, .012), (0, .008)]); turned('steel', [(.028, .083), (.028, .095), (.02, .11), (0, .113)])


def cup(m):
    turned(m, [(0, 0), (.03, 0), (.036, .008), (.043, .09), (.041, .092), (.038, .088), (.034, .03), (0, .028)]); turned('tea', [(0, .076), (.0385, .076)]); add('torus', m, (.052, 0, .046), rot=(math.pi / 2, 0, 0), scale=(.72, 1, 1), major_radius=.027, minor_radius=.006)


def beer():
    turned('glass', [(0, 0), (.032, 0), (.034, .01), (.041, .15), (.039, .15), (.033, .02), (0, .018)]); turned('tea', [(0, .019), (.0325, .019), (.0385, .122), (0, .122)]); turned('white', [(.0385, .12), (.0395, .142), (.03, .15), (0, .152)])


def bottles():
    add('cube', 'club', (0, 0, .06), scale=(.46, .32, .12), bev=.012, size=1, smooth=False)
    for x in range(4):
        for y in range(3): turned('green', [(0, .02), (.034, .02), (.034, .17), (.014, .23), (.013, .28)], (-.165 + x * .11, -.1 + y * .1, 0)); turned('steel', [(.015, .278), (.016, .29), (0, .292)], (-.165 + x * .11, -.1 + y * .1, 0))


def cans():
    add('cube', 'card', (0, 0, .035), scale=(.46, .32, .07), bev=.008, size=1, smooth=False)
    for x in range(5):
        for y in range(3): q = (-.17 + x * .085, -.095 + y * .095, 0); turned('club' if (x + y) % 2 else 'white', [(.038, .02), (.038, .14), (.032, .152)], q); turned('tin', [(.032, .152), (.03, .158), (.028, .152), (0, .152)], q)


def badge():
    turned('steel', [(0, 0), (.03, 0), (.0315, .004), (.029, .009)]); turned('club', [(.0285, .0095), (.02, .0125), (0, .014)]); o = turned('cream', [(.0195, .0132), (.015, .0142)])


def folded():
    # a scarf folded twice, the ends out
    for j, (dy, z, ln) in enumerate(((.0, .012, .5), (.028, .034, .44), (-.012, .056, .36))):
        cloth([[Vector(((a / 40 - .5) * ln + (.04 if j == 1 else 0), dy + (b / 8 - .5) * .17, z + .003 * math.sin(a * .3 + j) + .006 * math.cos((b / 8 - .5) * 3))) for b in range(9)] for a in range(41)])


def drum():
    turned('club', [(.3, -.15), (.3, .15)]); turned('steel', [(.31, .13), (.315, .14), (.315, .165), (.305, .17)]); turned('steel', [(.31, -.165), (.315, -.15), (.31, -.13)]); turned('white', [(0, .158), (.302, .16)])
    for i in range(8): a = i / 8 * math.tau; add('cylinder', 'steel', (.317 * math.cos(a), .317 * math.sin(a), 0), scale=(.007, .007, .3), radius=1, depth=1)


def stick():
    turned('wood', [(0, 0), (.011, 0), (.012, .28), (.009, .33)]); add('uv_sphere', 'white', (0, 0, .36), scale=(.042, .042, .048), radius=1)


def ball():
    # the old one everybody drew: twelve dark fives, twenty white sixes, and the stitch between them
    q = (1 + 5 ** .5) / 2; five = [Vector(v).normalized() for a in (-1, 1) for b in (-q, q) for v in ((0, a, b), (a, b, 0), (b, 0, a))]
    six = [(a + b + c).normalized() for i, a in enumerate(five) for k, b in enumerate(five[:i]) for c in five[:k] if min(a.dot(b), a.dot(c), b.dot(c)) > .4]
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1); me = bpy.data.meshes.new('ball'); turn = Vector((.3, -.2, .5))
    from mathutils import Euler
    R = Euler(turn).to_matrix(); fs = [(R @ v, .9393, 1) for v in five] + [(R @ v, .9149, 0) for v in six]
    for v in bm.verts:
        d = v.co.normalized(); h = sorted(D / max(1e-6, d.dot(n)) for n, D, _ in fs if d.dot(n) > .3); v.co = d * (.11 * (1 - .03 * max(0, 1 - (h[1] - h[0]) / .02)))
    for f in bm.faces:
        d = f.calc_center_median().normalized(); h = sorted((D / d.dot(n), k) for n, D, k in fs if d.dot(n) > .3); f.material_index = h[0][1]; f.smooth = True
    bm.to_mesh(me); bm.free(); me.materials.append(M['white']); me.materials.append(M['dark']); S.collection.objects.link(bpy.data.objects.new('ball', me))


THINGS = {'cone': (cone, .5, .62, (0, 0, .24), 300, 16), 'mic': (mic, .16, .36, (0, 0, .155), 760, 6), 'pen': (pen, .14, .14, (.05, .02, .055), 1500, 30), 'salt': (salt, .1, .15, (0, 0, .055), 1500, 34), 'cup': (lambda: cup('club'), .16, .15, (.012, 0, .045), 1500, 38), 'cup2': (lambda: cup('white'), .16, .15, (.012, 0, .045), 1500, 38), 'beer': (beer, .12, .2, (0, 0, .075), 1400, 14),
          'bottles': (bottles, .62, .5, (0, 0, .12), 560, 24), 'cans': (cans, .62, .42, (0, 0, .06), 560, 28), 'badge': (badge, .08, .08, (0, 0, .004), 2400, 62), 'folded': (folded, .62, .28, (0, 0, .03), 560, 55), 'drum': (drum, .74, .76, (0, 0, .03), 560, 52), 'stick': (stick, .12, .46, (0, 0, .2), 620, 8), 'ball': (ball, .3, .3, (0, 0, .11), 600, 20)}
FRONT, SIDE, BACK = 0.0, math.pi / 2, math.pi
JOBS = [j['out'] for j in json.load(open(os.path.join('scripts/life/blender/hands', 'jobs.json')))]
for n in JOBS + list(THINGS):
    if ONLY and n not in ONLY: continue
    stage()
    if n in THINGS:
        f, w, h, at, px, pitch = THINGS[n]; f(); bpy.context.view_layer.update()
        if n == 'ball':
            pts = [o.matrix_world @ v.co for o in S.objects if o.type == 'MESH' for v in o.data.vertices]; lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]; at = [(a + b) / 2 for a, b in zip(lo, hi)]; w = h = (hi[2] - lo[2]) * 1.12; px = 170 / w
        shoot(n, at, w, h, px, pitch, 48); continue
    k = n.split('-')[0]
    if k == 'palm': w = palm(n); shoot(n, None, w, w, 760 / w, spp=64, still=True); continue
    if n in ('f-lad', 'f-near', 'f-star'): J = person(n, FRONT); head = J['head'].z; lo = head - (.62 if n == 'f-lad' else .5); hi = head + .26; shoot(n, (0, 0, (lo + hi) / 2), .8, hi - lo, 640, 6, 56); continue
    if n.startswith('friend'): J = person(n, FRONT, 'dark', 'dark'); scarf(J['neck_01'], J['spine_03'])
    elif k == 'cap': J = person(n, FRONT, 'dark', 'dark', 'club')
    else: J = person(n, {'w': SIDE, 'b': BACK, 'r': BACK, 'k': BACK}.get(k, FRONT))
    if k in ('f', 'u', 'friend', 'cap'):
        up = k == 'u' or n.endswith('up'); head = J['head'].z; lo = head - .62; hi = head + (.62 if up else .26); shoot(n, (0, 0, (lo + hi) / 2), 1.12 if up else .78, hi - lo, 250, 6)
    else: shoot(n, (J['pelvis'].x, 0, .92 if 'boy' not in n else .7), 1.16 if k in ('w', 'k') else .9, 1.98 if 'boy' not in n else 1.5, PX, 14)
