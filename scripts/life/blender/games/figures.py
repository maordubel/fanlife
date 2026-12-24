"""LIFE · the studio's figures (owner, 23.12.2026: a free hand, with words, people and things from our own libraries).

Our own people and our own things, photographed in Blender under one hard lamp and cut into three stencils each, the way an
end cuts its cloth: the whole shape, its middle tone, its dark. Vectors, so the same figure is sharp on a phone, on a
banner thirty metres wide and on a poster; no colour of their own, he paints them.

First: node pose.mjs <tools> <folder> figures        (the people, from scripts/life/blender/games/figures.json)
       node unpack.mjs <folder>/things <the models>   (`THINGS`: meshopt off, Blender does not read it; run it beside <tools>)
Run:   python with bpy, opencv-python-headless, potracer, pillow → figures.py <folder> <out json> [names]
"""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

SRC, OUT = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else None
AGAIN = 'cut' in sys.argv[4:]  # only cut the pictures again, they are shot
SIZE = 720
OFF = ('Look_flag', 'Acc_backpack')

# name → how it is seen: `turn` degrees round him, `lo`/`hi` what of his height is on the cloth, `mid`/`dark` where the
# tones are cut (0 … 1 of the light), `sun` where the lamp stands
SEEN = {
    'up': dict(turn=8, lo=.86, mid=.5, dark=.2), 'flagman': dict(turn=-18, lo=.72, mid=.5, dark=.2), 'hand': dict(turn=180, mid=.4, dark=.17),
    'shoulders': dict(turn=14, lo=.7, mid=.46, dark=.17), 'hug': dict(turn=28, lo=.95, mid=.5, dark=.2), 'old': dict(turn=44, lo=.98, mid=.5, dark=.24),
    'mother': dict(turn=10, lo=.9, mid=.42, dark=.13), 'boy': dict(turn=-8, lo=.72, mid=.5, dark=.18), 'leader': dict(turn=58, lo=.8, mid=.5, dark=.2),
    'drummer': dict(turn=30, lo=.6, mid=.5, dark=.2), 'striker': dict(turn=52, mid=.5, dark=.2), 'crowd': dict(turn=0, lo=.95, mid=.45, dark=.18),
    'drum': dict(turn=32, tilt=8, mid=.52, dark=.24), 'megaphone': dict(turn=62, tilt=6, mid=.55, dark=.25), 'ball': dict(turn=20, tilt=14, mid=.6, dark=.25), 'boot': dict(turn=80, tilt=12, mid=.5, dark=.16),
    'scarf': dict(turn=0, mid=.55, dark=.25), 'cup': dict(turn=0, tilt=4, mid=.6, dark=.32), 'mast': dict(turn=24, tilt=-8, mid=.5, dark=.2), 'bus': dict(turn=58, tilt=8, mid=.5, dark=.22),
    'scooter': dict(turn=72, tilt=6, mid=.5, dark=.2), 'radio': dict(turn=18, tilt=8, mid=.45, dark=.16), 'dog': dict(turn=50, tilt=6, mid=.5, dark=.22),
}
THINGS = {'bus': 'bus-82', 'scooter': 'scooter', 'radio': 'boombox', 'dog': 'kiosk-dog', 'drum': 'drum'}


def paint(name, c, rough=.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; return m


def add(mesh, name, mat):
    o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    for m in (mat if isinstance(mat, list) else [mat]): mesh.materials.append(m)
    for p in mesh.polygons: p.use_smooth = True
    return o


def lathe(name, prof, mat, n=40, axis=None):
    """a turned piece: (radius, height) up its own z"""
    V = [(r * math.cos(t * 2 * math.pi / n), r * math.sin(t * 2 * math.pi / n), z) for r, z in prof for t in range(n)]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); o = add(me, name, mat)
    if axis is not None: o.matrix_world = axis
    return o


def pipe(name, pts, r, mat):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(mat); return o


def cloth(name, wide, high, at, mats, stripes=0, wave=.07, turn=0.0):
    nx, nz = 60, 16; V, F = [], []
    for j in range(nz + 1):
        for i in range(nx + 1): V.append((wide * i / nx, math.sin(i * .28 + j * .16) * wave * min(1, i / 8), -high * j / nz - .1 * high * math.sin(i * .16)))
    for j in range(nz):
        for i in range(nx): F.append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); o = add(me, name, mats); o.location = at; o.rotation_euler = (0, 0, turn)
    if stripes:
        for p in me.polygons: p.material_index = int((p.index % nx) * stripes / nx) % 2
    return o


def bring(path, keep=lambda n: True):
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in had]
    hub = bpy.data.objects.new('hub', None); bpy.context.collection.objects.link(hub)
    for o in new:
        if o.type == 'MESH' and (any(o.name.startswith(x) for x in OFF) or not keep(o.name)): o.hide_render = True
        if o.parent is None: o.parent = hub
    return hub, new


def verts(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    return [o.matrix_world @ v.co for o in objs if o.type == 'MESH' and not o.hide_render for v in o.evaluated_get(dg).data.vertices]


def hands(objs):
    """his two fists: the far ends of his bare arms, his right first"""
    b = next(o for o in objs if o.name.startswith('Body')); P = [b.matrix_world @ v.co for v in b.data.vertices]
    top = sorted(P, key=lambda p: -p.z)[:300]; L = [p for p in top if p.x > 0]; R = [p for p in top if p.x <= 0]
    mid = lambda Q: sum(Q, Vector()) / max(1, len(Q)); return mid(R), mid(L)


def scene(name):
    G = {'white': paint('white', (.9, .9, .88)), 'grey': paint('grey', (.36, .36, .36)), 'dark': paint('dark', (.02, .02, .02)), 'mid': paint('mid', (.2, .2, .2))}
    P = lambda i=0: f'{SRC}/{name}-{i}.glb'
    if name in ('up', 'old', 'mother', 'boy'): bring(P(), (lambda n: not n.startswith(('Acc_beanie', 'Acc_glasses_square'))))
    elif name == 'flagman':
        _, o = bring(P()); bpy.context.view_layer.update(); b = next(x for x in o if x.name.startswith('Body')); h = max((b.matrix_world @ v.co for v in b.data.vertices), key=lambda p: p.z) - Vector((0, 0, .06))
        pipe('pole', [h - Vector((-.12, 0, .55)), h + Vector((.36, 0, 1.6))], .016, G['dark']); cloth('flag', 1.35, .8, h + Vector((.36, 0, 1.58)), [G['grey'], G['white']], 0, .09)
    elif name == 'hand':
        bring(P()); hub, _ = bring(P(1)); hub.location = (.36, .05, 0)
    elif name == 'shoulders':
        bring(P()); hub, _ = bring(P(1)); hub.location = (.02, .07, 1.08)
    elif name == 'hug':
        bring(P()); hub, _ = bring(P(1)); hub.location = (0, -.3, 0)
    elif name == 'leader':
        _, o = bring(P()); bpy.context.view_layer.update(); m = next(x for x in o if x.name.startswith('Teeth')); q = sum((m.matrix_world @ v.co for v in m.data.vertices), Vector()) / len(m.data.vertices)
        horn(Matrix.Translation(q + Vector((0, -.1, 0))) @ Euler((math.pi / 2 + .12, 0, 0)).to_matrix().to_4x4() @ Matrix.Scale(.86, 4), G)
    elif name == 'drummer':
        bring(P()); hub, _ = bring(f'{SRC}/things/drum.glb'); hub.location = (.02, -.44, .12)
    elif name == 'striker':
        bring(P()); football(G, Matrix.Translation((-.5, -1.1, .62)) @ Matrix.Scale(.13, 4))
    elif name == 'crowd':
        for i, (x, y) in enumerate([(0, 0), (.62, .14), (-.6, .1), (1.22, 0), (-1.16, -.06), (-1.72, .12), (1.78, .1)]):
            hub, _ = bring(P(i)); hub.location = (x, y, .1 * math.sin(i * 2.1) + (.3 if i in (4,) else 0)); hub.rotation_euler = (0, 0, .2 * math.sin(i * 1.7))
    elif name == 'ball': football(G, Matrix.Identity(4))
    elif name in THINGS: bring(f'{SRC}/things/{THINGS[name]}.glb')
    elif name == 'megaphone': horn(Matrix.Identity(4), G, True)
    elif name == 'cup':
        lathe('cup', [(0, 0), (.3, 0), (.3, .06), (.2, .1), (.075, .16), (.06, .3), (.1, .36), (.075, .42), (.2, .5), (.33, .66), (.38, .86), (.39, 1.06), (.43, 1.1), (.41, 1.12), (.36, 1.06), (.3, .75), (0, .55)], paint('metal', (.62, .62, .62), .22))
        for s in (-1, 1): pipe('ear', [(s * .37, 0, 1.0), (s * .62, 0, 1.06), (s * .7, 0, .84), (s * .48, 0, .64), (s * .3, 0, .62)], .032, paint('metal', (.62, .62, .62), .22))
    elif name == 'boot': boot(G)
    elif name == 'scarf':
        nx = 90; w = .26; V, F = [], []
        at = lambda i: Vector((-1.5 + 3 * i / nx, 0, -.34 * math.cos(math.pi * (i / nx - .5)) + .05 * math.sin(i * .21)))
        for i in range(nx + 1):
            for j in range(7): V.append(at(i) + Vector((0, .035 * math.sin(i * .5 + j), w * (.5 - j / 6))))
        for i in range(nx):
            for j in range(6): F.append((i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1))
        me = bpy.data.meshes.new('scarf'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); add(me, 'scarf', [G['white'], G['mid']])
        for p in me.polygons: p.material_index = (p.index // 6 // 9) % 2
        for e, i in ((-1, 0), (1, nx)):
            for j in range(9): a = at(i) + Vector((0, 0, w * (.5 - j / 8))); pipe('fringe', [a, a + Vector((e * .1, 0, -.02)), a + Vector((e * .19, 0, -.07 - .01 * (j % 3)))], .011, G['mid'])
    elif name == 'mast':
        for x in (-.16, .16):
            pipe('leg', [(x, 0, 0), (x * .55, 0, 3.2)], .035, G['mid'])
        for k in range(8): z = .2 + k * .38; a = .16 - .072 * z / 3.2; pipe('rung', [(-a, 0, z), (a, 0, z + .34)], .018, G['mid']); pipe('rung', [(a, 0, z), (-a, 0, z + .34)], .018, G['mid'])
        me = bpy.data.meshes.new('plate'); me.from_pydata([(-.84, .06, 3.02), (.84, .06, 3.02), (.84, .06, 4.1), (-.84, .06, 4.1)], [], [(0, 1, 2, 3)]); add(me, 'plate', G['dark'])
        for r in range(3):
            pipe('bar', [(-.75, 0, 3.25 + r * .3), (.75, 0, 3.25 + r * .3)], .022, G['mid'])
            for c in range(5): lathe('lamp', [(0, 0), (.075, 0), (.135, .12), (.15, .13), (.13, .115), (0, .1)], [G['white']], 20, Matrix.Translation((-.62 + c * .31, -.05, 3.25 + r * .3)) @ Euler((math.pi / 2 + .25, 0, 0)).to_matrix().to_4x4())


def football(G, at):
    """the old black and white ball: twelve dark fives on a light one, a seam between every two"""
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=1); five = [v.co.normalized() for v in b.verts]; b.free()
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=6, radius=1); me = bpy.data.meshes.new('ball'); b.to_mesh(me); b.free(); o = add(me, 'ball', [G['white'], G['dark']]); o.matrix_world = at
    six = [((five[a] + five[b_] + five[c]) / 3).normalized() for a in range(12) for b_ in range(a) for c in range(b_) if all((five[x] - five[y]).length < 1.1 for x, y in ((a, b_), (b_, c), (a, c)))]
    for p in me.polygons:
        n = p.center.normalized(); a5 = max(n.dot(c) for c in five); s6 = sorted((n.dot(c) for c in six), reverse=True)
        p.material_index = 1 if a5 > .937 or (a5 < .95 and s6[0] - s6[1] < .022) else 0


def horn(at, G, stand=False):
    """the megaphone: the bell in front, the grip under it"""
    lathe('horn', [(0, -.02), (.045, -.02), (.05, .05), (.075, .16), (.13, .34), (.2, .46), (.215, .47), (.19, .46), (.12, .33), (.05, .18), (0, .16)], G['white'], 36, at)
    lathe('band', [(.139, .335), (.16, .36), (.17, .385), (.165, .39)], G['mid'], 36, at @ Matrix.Scale(1.05, 4, (1, 0, 0)) @ Matrix.Scale(1.05, 4, (0, 1, 0)))
    pipe('grip', [at @ Vector((0, -.06, .1)), at @ Vector((0, -.17, .08)), at @ Vector((0, -.27, .06))], .026, G['dark'])


def boot(G):
    """the old high boot: a last turned into a shoe, its sole, its studs and the laces"""
    n, m = 40, 18; V, F = [], []
    for i in range(n + 1):
        t = i / n; y = -.62 + 1.14 * t                                   # toe … heel
        w = .165 * (math.sin(math.pi * min(1, (t + .03) * 1.6) / 2) ** .6) * (1 - .22 * math.exp(-((t - .55) / .16) ** 2)) * (1 - max(0, t - .9) * 2.6)
        h = .13 * min(1, (t + .02) / .1) ** .5 + .07 * min(1, t / .3) + (.34 / (1 + math.exp(-(t - .64) * 15)))
        if t > .86: h -= .1 * ((t - .86) / .14) ** 2
        for j in range(m + 1):
            a = math.pi * j / m; V.append((math.cos(a) * w * (1 if j not in (0, m) else 1.02), y, .06 + (math.sin(a) ** .62) * h))
    for i in range(n):
        for j in range(m): F.append((i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1))
    me = bpy.data.meshes.new('boot'); me.from_pydata(V, [], F); me.update(); add(me, 'boot', [G['mid'], G['white']])
    for p in me.polygons:
        i, j = p.index // m, p.index % m
        if 17 <= i <= 27 and (i - 17) % 4 < 2 and j in (3, 4, 5, 12, 13, 14, 2, 15): p.material_index = 1
    sole = [(x * 1.05, y, z) for x, y, z in [(.165 * (math.sin(math.pi * min(1, (k / 30 + .03) * 1.6) / 2) ** .6) * (1 - max(0, k / 30 - .9) * 2.6), -.63 + 1.15 * k / 30, 0) for k in range(31)]]
    V = [(s * x, y, z) for z in (.02, .085) for s in (-1, 1) for x, y, _ in sole]; F = []
    for k in range(30):
        a, b, c, d = k, 31 + k, 62 + k, 93 + k; F += [(a, a + 1, b + 1, b), (c, d, d + 1, c + 1), (a, c, c + 1, a + 1), (b, b + 1, d + 1, d)]
    me = bpy.data.meshes.new('sole'); me.from_pydata(V, [], F); me.update(); add(me, 'sole', G['dark'])
    for y, xs in ((-.45, (-.1, .1)), (-.2, (-.12, .12)), (.3, (-.09, .09)), (.42, (-.08, .08))):
        for x in xs: lathe('stud', [(0, 0), (.022, 0), (.032, .08)], G['grey'], 14, Matrix.Translation((x, y, -.06)))
    for k in range(6):
        t = .36 + k * .055; y = -.62 + 1.14 * t; h = .2 + .34 / (1 + math.exp(-(t - .64) * 15)) + .068
        pipe('lace', [(-.085, y, h - .03), (0, y + .01, h + .012), (.085, y + .035, h - .03)], .012, G['white'])


def shoot(name, o):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 20; s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .22
    bpy.context.view_layer.update(); a, tilt = math.radians(o.get('turn', 0)), math.radians(o.get('tilt', 0))
    R = Euler((math.pi / 2 - tilt, 0, a)).to_matrix(); right, up, back = R @ Vector((1, 0, 0)), R @ Vector((0, 1, 0)), R @ Vector((0, 0, 1))
    pts = verts(s.objects); lo = o.get('lo', -9); pts = [p for p in pts if p.z >= lo]
    for c in (c for c in s.objects if c.type == 'CURVE'):
        pts += [c.matrix_world @ Vector(p.co[:3]) for sp in c.data.splines for p in sp.points if (c.matrix_world @ Vector(p.co[:3])).z >= lo]
    U = [p.dot(right) for p in pts]; W = [p.dot(up) for p in pts]; u0, u1, w0, w1 = min(U), max(U), min(W), max(W); span = max(u1 - u0, w1 - w0) * 1.02
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = span; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    co.rotation_euler = R.to_euler(); mid = Vector((0, 0, 0)) + right * (u0 + u1) / 2 + up * (w0 + w1) / 2; co.location = mid + back * 30; cam.clip_end = 100
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3.4; L.angle = .02; lo_ = bpy.data.objects.new('sun', L); s.collection.objects.link(lo_)
    d = right * .75 - up * -.62 + back * .75; lo_.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    k = max(u1 - u0, w1 - w0); s.render.resolution_x = round(SIZE * (u1 - u0) / k) + 8; s.render.resolution_y = round(SIZE * (w1 - w0) / k) + 8; cam.sensor_fit = 'AUTO'
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{SRC}/shot-{name}.png'; bpy.ops.render.render(write_still=True)
    return s.render.filepath


def trace(png, o):
    import cv2, potrace
    im = cv2.imread(png, cv2.IMREAD_UNCHANGED); a = im[..., 3] / 255.; g = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2GRAY) / 255.
    # (straight alpha, and a breath of blur, so a stencil's edge is a knife's and not a pixel's)
    g = np.where(a > .5, g, 1); g = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 1.6); a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.2); h, w = a.shape
    k = 1000 / max(w, h); out = []
    for mask, turd in ((a > .5, 60), ((g < o['mid']) & (a > .5), 90), ((g < o['dark']) & (a > .5), 60)):
        pl = potrace.Bitmap(~mask).trace(turdsize=turd, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.1, opttolerance=.9)
        q = lambda p: f'{round(p.x * k)} {round(p.y * k)}'; d = ''
        for c in pl:
            d += 'M' + q(c.start_point)
            for sg in c.segments: d += ('L' + q(sg.c) + ' ' + q(sg.end_point)) if sg.is_corner else ('C' + q(sg.c1) + ' ' + q(sg.c2) + ' ' + q(sg.end_point))
            d += 'Z'
        out.append(d)
    return {'w': round(w * k), 'h': round(h * k), 'p': out}


book = json.load(open(OUT)) if os.path.exists(OUT) else {}
for name, o in SEEN.items():
    if ONLY and name not in ONLY: continue
    png = f'{SRC}/shot-{name}.png'
    if not AGAIN: bpy.ops.wm.read_factory_settings(use_empty=True); scene(name); shoot(name, o)
    book[name] = trace(png, o)
    print('figure', name, sum(map(len, book[name]['p'])), file=sys.stderr, flush=True)
json.dump({k: book[k] for k in SEEN if k in book}, open(OUT, 'w'), separators=(',', ':'))
