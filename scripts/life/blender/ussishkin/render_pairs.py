"""LIFE · Ussishkin — reference/render pairs (designer handoff §9.6) from the built arena.

    blender -b -P scripts/life/blender/ussishkin/render_pairs.py -- <work-dir> <frames-dir> <out-dir> [shot ...] [--skin hapoel]

Opens <work-dir>/ussishkin-paint.blend (build.py), dresses it with a render-only skin (court print, seats, a simple
crowd for matchday, boards, pennants) and renders each shot at its reference's aspect, then puts the reference still
(read from <frames-dir>, extracted by the operator with ffmpeg: never committed) and the render side by side.
The skin layer here mirrors the game's own (lib/life/rush-render/look/hallBowl.ts): geometry is identical for every skin.
"""
import sys, os, math, pathlib, random
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
if os.environ.get('USSK_PYLIB'):
    sys.path.append(os.environ['USSK_PYLIB'])  # Pillow for Blender's own Python, installed with pip --target (README)
import bpy
import numpy as np
from common import P, SH, ST, FX, PLAN, srgb

argv = sys.argv[sys.argv.index('--') + 1:]
WORK, FRAMES, OUT = (pathlib.Path(a) for a in argv[:3]); OUT.mkdir(parents=True, exist_ok=True)
rest = argv[3:]
SKIN = rest[rest.index('--skin') + 1] if '--skin' in rest else 'hapoel'
SAMPLES = int(rest[rest.index('--samples') + 1]) if '--samples' in rest else 48
SHOTS = [a for a in rest if not a.startswith('--') and a not in (SKIN, str(SAMPLES))]

SKINS = {
    'unbranded': {'steel': '#8e9094', 'ink': '#7d7f83', 'paper': '#e6e6e6', 's1': ('#7d7f83', '#9a9ca0'), 's2': ('#c9c9c6', '#55575b'), 'e2': '#7d7f83', 'key': None, 'pennant': None, 'board': ('#d9d9d9', '#bdbdbd')},
    # 2003/04 (C) base: S1 red with blue running through it (A 03:45-03:51), S2 pale with a dark block (A 03:29-03:33), E2 red
    'hapoel': {'steel': '#ac252f', 'ink': '#c0222c', 'paper': '#f3efe6', 's1': ('#b92532', '#244d91'), 's2': ('#e2dac7', '#2b2c31'), 'e2': '#b92532', 'key': '#b3242d', 'pennant': ('#c0222c', '#f3efe6'), 'board': ('#f3efe6', '#2f6db0')},
    # one alternate club on the same mesh (green and white)
    'alternate': {'steel': '#1f5a3a', 'ink': '#13784a', 'paper': '#f1f1ec', 's1': ('#13784a', '#f1f1ec'), 's2': ('#e2dac7', '#2b2c31'), 'e2': '#13784a', 'key': '#13784a', 'pennant': ('#13784a', '#f1f1ec'), 'board': ('#f1f1ec', '#13784a')},
}
SK = SKINS[SKIN]
G, E2, E1, VU = SH['gable'], SH['endE2'], SH['endE1'], SH['upperV']

def fwd(yaw, pitch):
    return (-math.cos(yaw) * math.cos(pitch), math.sin(pitch), -math.sin(yaw) * math.cos(pitch))

S = PLAN['seat']; SEAT_ID = S['stand']
# shot: reference file, position (u, y, v), aim (yaw, pitch) or target point, vertical FOV, mood, crowd
SHOTS_DEF = {
    'A0017': dict(ref='A_0017.jpg', pos=(G - 24, 1.7, 34), target=(G + 10, 5.5, 6), vfov=38, mood='ext'),
    'A0135': dict(ref='A_0135.jpg', pos=(3.0, 6.6, -15.6), target=(-9, 0.2, 6), vfov=50, mood='day'),
    'A0329': dict(ref='Ap_0003290.jpg', pos=(2.5, 1.5, 0.5), aim=(math.pi / 2 - 0.45, 0.12), vfov=48, mood='day'),
    'A0339': dict(ref='Ap_0003390.jpg', pos=(2.5, 1.5, 0.5), aim=(math.pi + 0.05, 0.14), vfov=48, mood='day'),
    'A0347': dict(ref='Ap_0003470.jpg', pos=(2.5, 1.5, 0.5), aim=(-math.pi / 2 - 0.15, 0.12), vfov=48, mood='day'),
    'A0355': dict(ref='Ap_0003550.jpg', pos=(2.5, 1.5, 0.5), aim=(0.25, 0.1), vfov=48, mood='day'),
    # the supporter's seat: position and lens straight from the fit (fit_seat.py -> hall.ts SEAT / SEAT_VIEW)
    'B0000': dict(ref='B_0000.jpg', pos=(S['u'], S['y'] + S['eye'], S['v']), aim=(PLAN['seatView']['yaw'], PLAN['seatView']['pitch']), vfov=PLAN['seatView']['vfov'], mood='night', crowd=2005),
    'B0006': dict(ref='B_0006.jpg', pos=(S['u'], S['y'] + S['eye'], S['v']), aim=(PLAN['seatView']['yaw'], PLAN['seatView']['pitch']), vfov=PLAN['seatView']['vfov'], mood='night', crowd=2005),
    'C0630': dict(ref='C_0630.jpg', pos=(-7.5, 3.6, -11.5), target=(-12.6, 2.6, 0.2), vfov=27, mood='night', crowd=2004),
    'C1500': dict(ref='C_1500.jpg', pos=(-14.5, 4.6, -14.2), target=(-15.5, 1.0, 3.0), vfov=52, mood='night', crowd=2004),
    'C1630': dict(ref='C_1630.jpg', pos=(0.5, 5.8, -15.2), target=(0.5, 2.2, 9), vfov=42, mood='night', crowd=2004),
    'C2030': dict(ref='C_2030.jpg', pos=(1.0, 4.4, -13.0), target=(10, 4.2, 6), vfov=52, mood='night', crowd=2004),
    'SKIN': dict(ref=None, pos=(1.5, 6.4, -15.6), target=(-3, 1.2, 9), vfov=50, mood='day'),
}

bpy.ops.wm.open_mainfile(filepath=str(WORK / 'ussishkin-paint.blend'))
sc = bpy.context.scene
col = bpy.data.collections.new('skin'); sc.collection.children.link(col)


def mat(name, hexs, rough=0.8, emit=None, alpha=None, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(hexs); b.inputs['Roughness'].default_value = rough
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = srgb(emit[0]); b.inputs['Emission Strength'].default_value = emit[1]
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    return m


def vcol_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.6
    m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m


def mesh_obj(name, verts, faces, cols=None, material=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    if cols is not None:
        attr = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER')
        k = 0
        for poly, c in zip(me.polygons, cols):
            for li in poly.loop_indices:
                attr.data[li].color = c
    ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    if material:
        me.materials.append(material)
    return ob


# ---- recolour the shared mesh's paints for this skin: only steel (the skin's accent) changes ----
bpy.data.materials['paint:steel'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(SK['steel'])
for n in ('glass',):
    m = bpy.data.materials.get('paint:' + n)
    if m:
        b = m.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = 0.18; b.inputs['Transmission Weight'].default_value = 0.0
        m.blend_method = 'BLEND'

# ---- the court print (one skin decal, like the game's printFloor): 2003/04 FIBA lines, trapezoid keys, 6.25 m arcs ----
def court_image():
    from PIL import Image, ImageDraw
    sc_ = 64; W, H = 32 * sc_, 20 * sc_
    rng = random.Random(7)
    im = Image.new('RGB', (W, H), (138, 90, 56)); d = ImageDraw.Draw(im)
    y = 0.0
    while y < 20:
        x = -rng.random() * 2
        while x < 32:
            w = 0.8 + rng.random() * 1.8; a = rng.randint(-18, 20)
            d.rectangle([x * sc_, y * sc_, (x + w) * sc_ - 1, (y + 0.114) * sc_], fill=(192 + a, 124 + a, 72 + a))
            x += w
        y += 0.119
    X = lambda u: (u + 16) * sc_; Y = lambda v: (v + 10) * sc_
    line = (255, 246, 219); lw = int(0.068 * sc_)
    def L(pts):
        d.line([(X(a), Y(b)) for a, b in pts], fill=line, width=lw)
    for sgn in (-1, 1):
        key = [(sgn * 14, -3), (sgn * 8.2, -1.8), (sgn * 8.2, 1.8), (sgn * 14, 3)]
        if SK['key']:
            d.polygon([(X(a), Y(b)) for a, b in key], fill=SK['key'])
        L(key)
        r = 6.25; pts = [(sgn * (12.425 - r * math.cos(t)), r * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 60)]
        L([(sgn * 14, -6.25)] + pts + [(sgn * 14, 6.25)])
        pts = [(sgn * (8.2 - 1.8 * math.cos(t)), 1.8 * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 30)]
        L(pts)
    L([(-14, -7.5), (14, -7.5), (14, 7.5), (-14, 7.5), (-14, -7.5)]); L([(0, -7.5), (0, 7.5)])
    d.ellipse([X(-1.8), Y(-1.8), X(1.8), Y(1.8)], outline=line, width=lw)
    p = WORK / f'court-{SKIN}.png'; im.save(p); return bpy.data.images.load(str(p))

court = court_image()
mesh_obj('court', [P(-16, 0.01, -10), P(16, 0.01, -10), P(16, 0.01, 10), P(-16, 0.01, 10)], [(0, 1, 2, 3)], material=mat('court', '#ffffff', 0.25, image=court))
cm = bpy.data.objects['court'].data
uv = cm.uv_layers.new();
for li, (a, b) in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]):
    uv.data[li].uv = (a, 1 - b) if False else (a, b)


def row_height(s, r):
    L = s.get('landing')
    return L['after'] * s['rise'] + (r + 1 - L['after']) * L['rise'] if L and r >= L['after'] else (r + 1) * s['rise']


def row_depth(s, r):
    L = s.get('landing')
    return (r + 1) * s['tread'] + (L['depth'] if L and r >= L['after'] else 0)


# ---- seats (shells) and crowd: render-only stand-ins for the game's instanced seats and people ----
crowd_year = None
def seats_and_people(crowd):
    rng = random.Random(1978)
    V, F, C = [], [], []
    PV, PF, PC = [], [], []
    def box(store, c0, c1, colr):
        (vs, fs, cs) = store
        x0, y0, z0 = c0; x1, y1, z1 = c1
        i = len(vs)
        vs += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            fs.append(tuple(i + j for j in f)); cs.append(colr)
    seat_store, ppl_store = (V, F, C), (PV, PF, PC)
    shirts = ['#b8242e', '#c0222c', '#a61f29', '#f1ede4', '#2a2b33', '#5b6170', '#7a5c48', '#d9d4c8', '#3e5576']
    for s in ST:
        face = s['face']; gap = PLAN['hall']['aisle']
        if face == 'x0':
            a0, a1 = s['v0'], s['v1']
        else:
            a0, a1 = s['u0'], s['u1']
        for r in range(s['rows'] - (0 if face == 'x0' else 1)):
            h = row_height(s, r); d = row_depth(s, r) - s['tread'] * 0.55
            a = a0 + 0.35
            k = 0
            while a < a1 - 0.3:
                blocked = any(abs(a - m) < gap + 0.25 for m in s['aisles']) or (s.get('tunnel') and abs(a - s['aisles'][0]) < s['tunnel'] + 0.25)
                if not blocked:
                    if face == 'near':
                        pos = (a, h, s['v0'] + d); back = (0, 0, 1)
                    elif face == 'z':
                        pos = (a, h, s['v1'] - d); back = (0, 0, -1)
                    else:
                        pos = (s['u1'] - d, h, a); back = (-1, 0, 0)
                    if s['id'] == 'near':   # S1: red and grey shells, blue running through them in diagonals (A 03:45-03:51)
                        colr = SK['s1'][1] if ((k + r) % 6) < 2 else (SK['s1'][0] if (k + r) % 2 else ('#6f7178' if SKIN == 'hapoel' else SK['s1'][0]))
                    elif s['id'] == 'far':  # S2: pale with a dark block in the upper middle (A 03:29-03:33)
                        dark = r >= 7 and -12 < a < -2
                        colr = SK['s2'][1] if dark else SK['s2'][0]
                    else:
                        colr = SK['e2']
                    c = srgb(colr)
                    u, y, v = pos; bu, _, bv = back
                    # seat pan and back
                    if face == 'x0':
                        box(seat_store, P(u - 0.2, y + 0.36, v + 0.21), P(u + 0.2, y + 0.42, v - 0.21), c)
                        box(seat_store, P(u - 0.24, y + 0.42, v + 0.21), P(u - 0.19, y + 0.82, v - 0.21), c)
                    else:
                        sb = 1 if face == 'z' else -1
                        box(seat_store, P(u - 0.21, y + 0.36, v + 0.2), P(u + 0.21, y + 0.42, v - 0.2), c)
                        vb = v - sb * 0.2
                        box(seat_store, P(u - 0.21, y + 0.42, vb + 0.03), P(u + 0.21, y + 0.84, vb - 0.03), c)
                    occ = {'near': 0.9, 'far': 0.62, 'end-w': 0.55}[s['id']] if crowd else 0
                    if s['id'] == SEAT_ID and abs(u - S['u']) < 0.6 and abs(v - S['v']) < 0.5:
                        occ = 0   # the supporter's own seat
                    if rng.random() < occ:
                        sh = srgb(shirts[0] if rng.random() < 0.45 else rng.choice(shirts)) if SKIN == 'hapoel' else srgb(rng.choice(shirts[3:]) if rng.random() < .5 else SK['ink'])
                        near_cam = math.hypot(u - S['u'], v - S['v']) < 2.5
                        stand = rng.random() < (0.0 if near_cam else 0.25)
                        top = y + (1.55 if stand else 1.18) * (0.92 + rng.random() * 0.12)
                        box(ppl_store, P(u - 0.2, y + (0.05 if stand else 0.42), v + 0.14), P(u + 0.2, top - 0.26, v - 0.14), sh)
                        skin = srgb(rng.choice(['#d9a07a', '#b07250', '#e8b896', '#8d5a40']))
                        box(ppl_store, P(u - 0.11, top - 0.26, v + 0.11), P(u + 0.11, top, v - 0.11), skin)
                a += 0.5; k += 1
    mesh_obj('seats', V, F, C, vcol_mat('seats'))
    if PV:
        mesh_obj('people', PV, PF, PC, vcol_mat('people'))


def boards():
    from PIL import Image, ImageDraw, ImageFont
    def panel_img(name, w, h, colours, text=None):
        im = Image.new('RGB', (w, h), colours[0]); d = ImageDraw.Draw(im)
        if text:
            try:
                f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(h * 0.55))
            except Exception:
                f = None
            d.text((w // 2, h // 2), text, fill=colours[1], anchor='mm', font=f)
        else:
            d.rectangle([w * 0.06, h * 0.18, w * 0.94, h * 0.82], outline=colours[1], width=max(2, h // 12))
        p = WORK / f'{name}-{SKIN}.png'; im.save(p); return bpy.data.images.load(str(p))
    # S1's low boards: the club's own name for Hapoel (A 03:45-03:51: the club's slogan boards), plain for the others
    b = FX['boardsS1']
    img = panel_img('s1board', 2048, 80, (SK['paper'], SK['ink']), 'HAPOEL TEL AVIV' if SKIN == 'hapoel' else None)
    m = mat('s1board', '#ffffff', 0.6, image=img)
    ob = mesh_obj('s1boards', [P(b['u0'], 0.02, b['v'] - 0.07), P(b['u1'], 0.02, b['v'] - 0.07), P(b['u1'], b['h'], b['v'] - 0.07), P(b['u0'], b['h'], b['v'] - 0.07)], [(0, 1, 2, 3)], material=m)
    uvl = ob.data.uv_layers.new()
    for li, t in enumerate([(1, 0), (0, 0), (0, 1), (1, 1)]):   # read from the court (looking +v, u runs right to left)
        uvl.data[li].uv = t
    # E2's boards: neutral alternating panels (the era's sponsor boards, never a real brand)
    e = FX['boardsE2']; n = 6
    for i in range(n):
        v0 = e['v0'] + (e['v1'] - e['v0']) * i / n; v1 = e['v0'] + (e['v1'] - e['v0']) * (i + 1) / n
        c = SK['board'][i % 2]
        mesh_obj(f'e2b{i}', [P(e['u'] + 0.08, 0.02, v0), P(e['u'] + 0.08, 0.02, v1), P(e['u'] + 0.08, e['h'], v1), P(e['u'] + 0.08, e['h'], v0)], [(0, 1, 2, 3)], material=mat(f'e2b{i}', c, 0.6))
    # E1's big panel beside the basket and the blue panels beyond it (A 03:37-03:41), brandless
    for v0, v1, c in ((2.0, 5.6, '#c0222c' if SKIN == 'hapoel' else SK['ink']), (5.8, 7.6, '#2f6db0')):
        mesh_obj(f'e1p{v0}', [P(E1 - 0.08, 0.4, v0), P(E1 - 0.08, 0.4, v1), P(E1 - 0.08, 2.5, v1), P(E1 - 0.08, 2.5, v0)], [(0, 1, 2, 3)], material=mat(f'e1p{v0}', c, 0.6))


def pennants(cam=None):
    if not SK['pennant']:
        return
    V, F, C = [], [], []
    # strings along both banks near the roof line (A 03:45-03:53; B 00:00 shows them across the far bank)
    for sgn in (-1, 1):
        v = sgn * (VU - 3.2)
        for j in range(96):
            u = E2 + 0.4 + j * 0.38
            if cam and math.dist((u, v), (cam[0], cam[2])) < 4.0:
                continue   # a string right in front of a high camera would fill the frame
            sag = SH['clerestory'][0] - 0.2 - 0.35 * math.sin(math.pi * (j % 16) / 16)
            i = len(V)
            V += [P(u, sag, v), P(u + 0.3, sag, v), P(u + 0.15, sag - 0.36, v)]
            F.append((i, i + 1, i + 2)); C.append(srgb(SK['pennant'][j % 2]))
    mesh_obj('pennants', V, F, C, vcol_mat('pennants'))


def lights(mood):
    w = sc.world.node_tree.nodes['Background']
    win = bpy.data.materials.get('paint:window')
    wb = win.node_tree.nodes['Principled BSDF'] if win else None
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    if mood == 'ext':
        w.inputs['Color'].default_value = srgb('#a9c4e6'); w.inputs['Strength'].default_value = 1.0
        sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.0; o = bpy.data.objects.new('sun', sun); col.objects.link(o)
        o.rotation_euler = (math.radians(35), 0, math.radians(-60))
        g = mesh_obj('ground', [P(-120, -0.01, -90), P(80, -0.01, -90), P(80, -0.01, 90), P(-120, -0.01, 90)], [(0, 1, 2, 3)], material=mat('asphalt', '#55575a', 0.9))
        return
    if wb:
        wb.inputs['Emission Color'].default_value = srgb('#f4f6f2'); wb.inputs['Emission Strength'].default_value = 6.0 if mood == 'day' else 0.05
    w.inputs['Color'].default_value = srgb('#ffffff'); w.inputs['Strength'].default_value = 0.0
    L = FX['lamps']
    for u in L['u']:
        for v in L['v']:
            y = SH['upper'] + (SH['ridge'] - SH['upper']) * (1 - abs(v) / VU) - L['drop']   # the housing's underside (geometry.roof_y)
            lt = bpy.data.lights.new('lamp', 'SPOT'); lt.energy = 2600 if mood == 'night' else 500; lt.spot_size = math.radians(110); lt.spot_blend = 0.6
            lt.color = (1.0, 0.93, 0.84)
            o = bpy.data.objects.new('lamp', lt); col.objects.link(o); o.location = P(u, y - 0.12, v); o.rotation_euler = (0, 0, 0)
    if mood == 'day':
        # daylight through the clerestory: broad area lights along each upper wall, a little skylight
        for sgn in (-1, 1):
            a = bpy.data.lights.new('clere', 'AREA'); a.shape = 'RECTANGLE'; a.size = 36; a.size_y = 1.0; a.energy = 9000; a.color = (0.97, 0.98, 1.0)
            o = bpy.data.objects.new('clere', a); col.objects.link(o); o.location = P(-2, 9.4, sgn * (VU - 0.6))
            o.rotation_euler = (math.radians(90 + sgn * 40), 0, 0)
        w.inputs['Color'].default_value = srgb('#d9dde2'); w.inputs['Strength'].default_value = 0.35


def camera(d, aspect):
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(d['vfov']); cam.clip_start = 0.05
    o = bpy.data.objects.new('cam', cam); col.objects.link(o); sc.camera = o
    pos = d['pos']; o.location = P(*pos)
    if 'target' in d:
        t = d['target']; f = [t[i] - pos[i] for i in range(3)]
    else:
        f = fwd(*d['aim'])
    from mathutils import Vector
    o.rotation_euler = Vector(P(*f)).to_track_quat('-Z', 'Y').to_euler()
    return o


seats_and_people(False)
boards()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
for shot in SHOTS:
    d = SHOTS_DEF[shot]
    crowd = d.get('crowd')
    for nme in ('seats', 'people'):
        o = bpy.data.objects.get(nme)
        if o:
            bpy.data.objects.remove(o)
    seats_and_people(bool(crowd))
    o = bpy.data.objects.get('pennants')
    if o:
        bpy.data.objects.remove(o)
    pennants(d['pos'])
    lights(d['mood'])
    ref = FRAMES / d['ref'] if d.get('ref') else None
    from PIL import Image
    if ref and ref.exists():
        rim = Image.open(ref); rw, rh = rim.size
    else:
        rim = None; rw, rh = 1280, 720
    H = 540; Wd = int(round(H * rw / rh))
    sc.render.resolution_x, sc.render.resolution_y = Wd, H; sc.render.resolution_percentage = 100
    for o in [o for o in bpy.data.objects if o.type == 'CAMERA']:
        bpy.data.objects.remove(o)
    camera(d, Wd / H)
    path = OUT / f'render-{shot}-{SKIN}.png'
    sc.render.filepath = str(path); bpy.ops.render.render(write_still=True)
    if rim is not None:
        from PIL import ImageDraw
        r2 = Image.open(path).convert('RGB'); a = rim.convert('RGB').resize((Wd, H))
        pair = Image.new('RGB', (Wd * 2 + 12, H + 34), (18, 18, 20)); pair.paste(a, (0, 34)); pair.paste(r2, (Wd + 12, 34))
        dr = ImageDraw.Draw(pair)
        dr.text((8, 10), f'REFERENCE {shot[0]} {shot[1:3]}:{shot[3:5]} (still from the supplied video, not shipped)', fill=(230, 230, 230))
        dr.text((Wd + 20, 10), f'LIFE render, skin: {SKIN}, same mesh for every club', fill=(230, 230, 230))
        pair.save(OUT / (f'pair-{shot}.jpg' if SKIN == 'hapoel' else f'pair-{shot}-{SKIN}.jpg'), quality=90)
    print('RENDERED', shot, path)
