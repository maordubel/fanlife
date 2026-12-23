"""LIFE · Ussishkin — reference/render pairs (designer handoff §9.6) from the built arena.

    python3 render_pairs.py -- <work-dir> <frames-dir> <out-dir> [shot ...] [--skin hapoel] [--samples 24] [--height 540]

Opens <work-dir>/ussishkin-paint.blend (build.py) and <work-dir>/seats.json (plan.ts --seats), dresses the building with a
render-only copy of the game's skin (lib/life/rush-render/look/hallBowl.ts: the same seats, seat by seat), and renders
each shot through the camera solved for its frame (cameras.json: position, angles, focal length, the lens's barrel
distortion). The reference still (read from <frames-dir>, extracted by the operator with ffmpeg: never committed) is put
beside it. No sponsor's mark is copied: every board is a blank panel in its place and colour.
"""
import sys, os, math, json, pathlib, random
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
if os.environ.get('USSK_PYLIB'):
    sys.path.append(os.environ['USSK_PYLIB'])  # Pillow for Blender's own Python, installed with pip --target (README)
import bpy
import numpy as np
from mathutils import Matrix
from PIL import Image, ImageDraw, ImageFont
from common import P, SH, ST, FX, PLAN, srgb

argv = sys.argv[sys.argv.index('--') + 1:]
WORK, FRAMES, OUT = (pathlib.Path(a) for a in argv[:3]); OUT.mkdir(parents=True, exist_ok=True)
rest, opt = [], {'skin': 'hapoel', 'samples': '24', 'height': '540'}
it = iter(argv[3:])
for a in it:
    if a.startswith('--'):
        opt[a[2:]] = next(it)
    else:
        rest.append(a)
SKIN, SAMPLES, H = opt['skin'], int(opt['samples']), int(opt['height'])
CAMS = json.loads((pathlib.Path(__file__).resolve().parent / 'cameras.json').read_text())['shots']
SHOTS = rest or list(CAMS)

SKINS = {
    'hapoel': dict(steel='#b0232c', a='#cf2b33', b='#6b6d72', letter='#2f66a0', pale='#d9d2b8', dark='#26272d', end='#c4262f', ink='#c0222c', paper='#f3efe6', key='#b3242d', board='#2a5f9e', words=True),
    'unbranded': dict(steel='#8e9094', a='#8f9195', b='#6b6d72', letter=None, pale='#d6d4cd', dark='#2b2c31', end='#8f9195', ink='#7d7f83', paper='#e6e6e6', key='#7d7f83', board='#bdbdbd', words=False),
    'alternate': dict(steel='#1f5a3a', a='#13784a', b='#6b6d72', letter=None, pale='#d9d7cf', dark='#26272d', end='#13784a', ink='#13784a', paper='#f1f1ec', key='#13784a', board='#13784a', words=False),
}
SK = SKINS[SKIN]
E1 = SH['endE1']

bpy.ops.wm.open_mainfile(filepath=str(WORK / 'ussishkin-paint.blend'))
sc = bpy.context.scene
col = bpy.data.collections.new('skin'); sc.collection.children.link(col)


def mat(name, hexs, rough=0.8, image=None, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(hexs); b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = srgb(hexs); b.inputs['Emission Strength'].default_value = emit
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if emit:
            m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    return m


def vcol_mat(name, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'col'
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m


class Bits:
    """coloured quads and boxes gathered into one mesh"""
    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def face(self, pts, colour):
        i = len(self.v); self.v += [P(*p) for p in pts]; self.f.append(tuple(range(i, i + len(pts)))); self.c.append(srgb(colour))

    def box(self, u0, u1, y0, y1, v0, v1, c):
        a = [(u0, y0, v0), (u1, y0, v0), (u1, y0, v1), (u0, y0, v1)]; b = [(u, y1, v) for u, _, v in a]
        for k in range(4):
            j = (k + 1) % 4; self.face([a[k], a[j], b[j], b[k]], c)
        self.face(b, c); self.face(a, c)

    def obj(self, name, material):
        if not self.f:
            return None
        me = bpy.data.meshes.new(name); me.from_pydata(self.v, [], self.f)
        attr = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER')
        for poly, c in zip(me.polygons, self.c):
            for li in poly.loop_indices:
                attr.data[li].color = c
        ob = bpy.data.objects.new(name, me); col.objects.link(ob); me.materials.append(material); return ob


def picture(name, pts, img, **kw):
    """an image on four bowl points: bottom left, bottom right, top right, top left as it is read"""
    p = WORK / f'{name}-{SKIN}.png'; img.save(p)
    me = bpy.data.meshes.new(name); me.from_pydata([P(*q) for q in pts], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for li, t in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[li].uv = t
    ob = bpy.data.objects.new(name, me); col.objects.link(ob); me.materials.append(mat(name, '#ffffff', kw.pop('rough', .6), bpy.data.images.load(str(p)), **kw)); return ob


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


bpy.data.materials['paint:steel'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(SK['steel'])
if bpy.data.materials.get('paint:glass'):
    b = bpy.data.materials['paint:glass'].node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = 0.16; b.inputs['Transmission Weight'].default_value = 0.0


def court():
    """hallPrint.ts printFloor: orange maple, trapezoid keys, dark circles, the centre oval, blank advertising panels"""
    s, W, Hh = 64, 34, 20; rng = random.Random(7)
    im = Image.new('RGB', (W * s, Hh * s), (138, 80, 46)); d = ImageDraw.Draw(im)
    y = 0.0
    while y < Hh:
        x = -rng.random() * 2
        while x < W:
            w = 0.8 + rng.random() * 1.8; a = rng.randint(-13, 13)
            d.rectangle([x * s, y * s, (x + w) * s - 1, (y + 0.114) * s], fill=(190 + a, 108 + a, 56 + a)); x += w
        y += 0.119
    X = lambda u: (u + W / 2) * s; Y = lambda v: (v + Hh / 2) * s
    line, lw = (246, 240, 226), 4
    def L(pts, c=line):
        d.line([(X(a), Y(b)) for a, b in pts], fill=c, width=lw)
    d.rectangle([X(-9), Y(6.3), X(8), Y(7.42)], fill=(226, 230, 234)); d.rectangle([X(-14), Y(-8.95), X(14), Y(-8.0)], fill=(226, 230, 234))
    for k in range(9):
        for v in (6.55, -8.75):
            if v > 0 and not 1 < k < 7:
                continue
            d.rectangle([X(-13 + 3 * k), Y(v), X(-11.2 + 3 * k), Y(v + .6)], fill=(143, 172, 206) if SKIN == 'hapoel' else (190, 192, 196))
    for su in (-1, 1):
        for sv in (-1, 1):
            d.rectangle([X(min(su * 2.1, su * 5.8)), Y(min(sv * 4.0, sv * 5.6)), X(max(su * 2.1, su * 5.8)), Y(max(sv * 4.0, sv * 5.6))], fill=(228, 226, 220))
        d.polygon([(X(su * a), Y(b)) for a, b in ((14, -3), (8.2, -1.8), (8.2, 1.8), (14, 3))], fill=SK['key'])
        d.ellipse([X(su * 8.2 - 1.8), Y(-1.8), X(su * 8.2 + 1.8), Y(1.8)], fill=(46, 54, 84), outline=line, width=lw)
        L([(su * 14, -3), (su * 8.2, -1.8), (su * 8.2, 1.8), (su * 14, 3)])
        L([(su * 14, -6.25)] + [(su * (12.425 - 6.25 * math.cos(t)), 6.25 * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 60)] + [(su * 14, 6.25)])
    L([(-14, -7.5), (14, -7.5), (14, 7.5), (-14, 7.5), (-14, -7.5)]); L([(0, -7.5), (0, 7.5)])
    d.ellipse([X(-1.8), Y(-1.8), X(1.8), Y(1.8)], fill=(238, 236, 230))
    picture('court', [(-17, .012, 10), (17, .012, 10), (17, .012, -10), (-17, .012, -10)], im.transpose(Image.FLIP_TOP_BOTTOM), rough=.16)


def seats(crowd, eye):
    data = json.loads((WORK / 'seats.json').read_text()); rng = random.Random(1978)
    S, C = Bits(), Bits(); by = {s['id']: s for s in ST}
    shirts = ['#b8242e', '#c0222c', '#a61f29', '#f1ede4', '#2a2b33', '#5b6170', '#7a5c48', '#3e5576']
    for q in data:
        s = by[q['stand']]; f = s['face']; c = SK[q['paint']] or SK['a' if (q['row'] + int(q['a'] * 9)) % 2 else 'b']
        W = (lambda a, y, d: (a, y, s['v1'] - d)) if f == 'z' else (lambda a, y, d: (a, y, s['v0'] + d)) if f == 'near' else (lambda a, y, d: (s['u1'] - d, y, a))
        a, y, d = q['a'], q['y'], q['d']; h = .172
        if math.dist(W(a, y, d), eye) < 2.2 and not crowd:
            continue   # where the camera itself stood
        prof = [(-.2, .40), (.13, .385), (.19, .47), (.225, .68), (.24, .75)]   # the shell: a pan that turns up into a low back
        for (d0, y0), (d1, y1) in zip(prof, prof[1:]):
            k = 1 if y1 < .6 else .82   # the back narrows to a rounded top
            for lift, dd in ((0, 0), (-.03, .03)):
                S.face([W(a - h, y + y0 + lift, d + d0 + dd), W(a + h, y + y0 + lift, d + d0 + dd), W(a + h * k, y + y1 + lift, d + d1 + dd), W(a - h * k, y + y1 + lift, d + d1 + dd)], c)
        S.face([W(a - h, y + .365, d - .2), W(a + h, y + .365, d - .2), W(a + h, y + .4, d - .2), W(a - h, y + .4, d - .2)], c)
        if crowd and rng.random() < {'near': .93, 'far': .6, 'end-w': .4}[q['stand']]:
            if q['stand'] == PLAN['seat']['stand'] and abs(a - PLAN['seat']['u']) < .7 and abs(q['row'] - PLAN['seat']['row']) < 1:
                continue
            sh = rng.choice(shirts[:4] if rng.random() < .5 and SK['words'] else shirts); u, yy, v = W(a, y, d)
            top = y + 1.22 + rng.random() * .12
            skin = rng.choice(['#c98f6c', '#a06a4c', '#8a5a40']); hair = rng.choice(['#2b211d', '#3a2a20', '#4a3428', '#191516'])
            ring = lambda r, yy, n=8: [(u + r * math.cos(k * math.pi * 2 / n), yy, v + r * .72 * math.sin(k * math.pi * 2 / n)) for k in range(n)]
            rows = [(.19, y + .42, sh), (.215, top - .42, sh), (.2, top - .3, sh), (.07, top - .25, skin), (.085, top - .16, skin), (.1, top - .1, hair), (.085, top - .03, hair), (.01, top, hair)]
            for (r0, y0, _), (r1, y1, cc) in zip(rows, rows[1:]):
                A_, B_ = ring(r0, y0), ring(r1, y1)
                for k in range(8):
                    j = (k + 1) % 8; C.face([A_[k], A_[j], B_[j], B_[k]], cc)
    S.obj('seats', vcol_mat('seats', .45)); C.obj('people', vcol_mat('people'))


def boards():
    b = FX['boardsS1']; n = 12; w = (b['u1'] - b['u0']) / n
    for k in range(n):   # white panels, a blue rail over and under them; the club's own words only in its own skin (A 03:47)
        im = Image.new('RGB', (560, 236), '#ece8e0'); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 560, 14], fill='#3a6ea8' if SK['words'] else '#9b9da1'); d.rectangle([0, 226, 560, 236], fill='#3a6ea8' if SK['words'] else '#9b9da1')
        if SK['words']:
            d.text((330, 78), 'הפועל ת"א', fill='#c9474d', anchor='mm', font=font(62)); d.text((330, 162), 'אדום לכל החיים', fill='#c9474d', anchor='mm', font=font(50))
        u1 = b['u0'] + (k + 1) * w; u0 = u1 - w; v = b['v'] - .03
        picture(f's1b{k}', [(u1 - .02, .03, v), (u0 + .02, .03, v), (u0 + .02, b['h'], v), (u1 - .02, b['h'], v)], im)
    B = Bits(); e = FX['boardsE2']; w = (e['v1'] - e['v0']) / e['panels']
    for k in range(e['panels']):
        v = e['v1'] - k * w; B.box(e['u'], e['u'] + .06, .02, e['h'], v - w + .015, v - .015, SK['board'] if k % 2 == 0 else '#f1efea')
        B.box(e['u'] + .055, e['u'] + .065, .02, .3, v - w + .015, v - .015, '#f1efea' if k % 2 == 0 else SK['board'])
    # S2's side: the strip on the left, the chairs, the long signboards on the right (A 03:29, 03:31, 03:35)
    B.box(-11.6, -5.7, .7, 1.4, -9.36, -9.3, '#eeece6'); B.box(4.7, 10.6, .47, 1.3, -9.36, -9.3, '#eeece6')
    for k in range(7):
        B.box(-4.4 + k * .29, -4.14 + k * .29, .35, .85, -9.35, -9.0, SK['ink']); B.box(-4.4 + k * .29, -4.14 + k * .29, .1, .5, -9.0, -8.95, SK['board'])
    for u in (-11.4, -8.7, -5.9):
        B.box(u, u + .06, 0, .7, -9.35, -9.3, SK['steel'])
    # E1 (A 03:39-03:41): the big panel, the panels above, the flags' and banner's places
    I = SK['ink']
    B.box(E1 - .07, E1 - .01, .09, 2.6, .43, 6.1, I); B.box(E1 - .075, E1 - .07, .8, 2.2, 1.6, 4.9, SK['paper']); B.box(E1 - .08, E1 - .075, .95, 2.05, 1.85, 4.65, I)
    B.box(E1 - .07, E1 - .01, 2.9, 4.46, 3.9, 6.0, I)
    B.box(E1 - .05, E1 - .01, 4.6, 7.3, 6.8, 7.6, SK['paper'])
    for v0, v1, y0, y1 in ((-3.9, -2.5, 4.85, 6.85), (-6.7, -5.3, 6.3, 8.0)):
        B.box(E1 - .3, E1 - .28, y0, y1, v0, v1, SK['paper']); B.box(E1 - .31, E1 - .3, y0, y1, v0 + .15, v0 + .33, I); B.box(E1 - .31, E1 - .3, y0, y1, v1 - .33, v1 - .15, I)
    for rim in FX['rims']:   # the rim and its net
        for k in range(24):
            p = lambda j, r, y: (rim['u'] + r * math.cos(j * math.pi / 12), y, r * math.sin(j * math.pi / 12))
            B.face([p(k, .222, FX['rimY']), p(k + 1, .222, FX['rimY']), p(k + 1, .25, FX['rimY'] + .012), p(k, .25, FX['rimY'] + .012)], '#d8481f')
            B.face([p(k, .222, FX['rimY'] - .02), p(k + 1, .222, FX['rimY'] - .02), p(k + 1, .25, FX['rimY'] + .012), p(k, .25, FX['rimY'] + .012)], '#d8481f')
            for j in range(5):
                a, b_ = .226 - .023 * j, .226 - .023 * (j + 1); y0, y1 = FX['rimY'] - .09 * j, FX['rimY'] - .09 * (j + 1)
                B.face([p(k, a, y0), p(k + .12, a, y0), p(k + 1.12, b_, y1), p(k + 1, b_, y1)], '#efece4')
    B.obj('boards', vcol_mat('boards', .5))


def shirts(match):
    B = Bits()
    for q in ([FX['pennantMatch']] + FX['pennants'][1:] if match else FX['pennants']):   # little shirts on a sagging cord (B 00:00)
        a, b = np.array(q['a']), np.array(q['b']); L = float(np.linalg.norm(b - a)); n = int(L / .6)
        at = lambda t: tuple(a + (b - a) * t - np.array([0, q['sag'] * 4 * t * (1 - t), 0]))
        for k in range(n):
            t0, w = k / n, .42 / L
            p0, p1 = at(t0), at(t0 + w); c = SK['ink'] if k % 2 else SK['paper']
            g = lambda t, dy: tuple(np.array(at(t0 + w * t)) - np.array([0, dy, 0]))
            B.face([p0, p1, g(1, .13), g(.82, .14), g(.8, .37), g(.2, .37), g(.18, .14), g(0, .13)], c)
            e = at((k + 1) / n); s = lambda q_, dy: (q_[0], q_[1] + dy, q_[2])
            B.face([s(p0, -.01), s(e, -.01), s(e, .01), s(p0, .01)], '#d8d4cc')
    B.obj('shirts', vcol_mat('shirts'))


def scoreboard(match):
    f = FX['scoreboard']; y = f['match'] if match else f['idle']; w, h = f['w'] / 2, f['h'] / 2
    im = Image.new('RGB', (810, 510), '#17181c'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 810, 84], fill='#efeae0')
    if match:
        d.text((405, 160), '10:00', fill='#ff3b30', anchor='mm', font=font(86))
        for x in (190, 620):
            d.text((x, 290), '00', fill='#ff3b30', anchor='mm', font=font(110))
        d.text((405, 290), '1', fill='#ff3b30', anchor='mm', font=font(80))
    B = Bits(); B.box(f['u'] - w, f['u'] + w, y - h, y + h, -w, w, '#1c1d21')
    q = FX['clothY']; dy = q['match'] if match else 0
    for b in FX['cloths']:
        B.box(b['u0'], b['u1'], q['bottom'] + dy, q['top'] + dy, -.012, .012, '#f1ece2')
    for s in (-1, 1):
        B.box(f['u'] + s * w * .8 - .03, f['u'] + s * w * .8 + .03, y + h, 9.8, -.03, .03, '#2a2b30')
    B.obj('board4', vcol_mat('board4')); w += .01; u = f['u']; e = 1.6 if match else 0
    for k, pts in enumerate([[(u - w, w), (u + w, w)], [(u + w, -w), (u - w, -w)], [(u + w, w), (u + w, -w)], [(u - w, -w), (u - w, w)]]):
        (ua, va), (ub, vb) = pts
        picture(f'face{k}', [(ua, y - h, va), (ub, y - h, vb), (ub, y + h, vb), (ua, y + h, va)], im, emit=e)


def lights(mood):
    w = sc.world.node_tree.nodes['Background']
    win = bpy.data.materials.get('paint:window'); wb = win.node_tree.nodes['Principled BSDF']
    def light(kind, energy, at, colour=(1, 1, 1), **kw):
        l = bpy.data.lights.new('l', kind); l.energy = energy; l.color = colour
        for k, v in kw.items():
            setattr(l, k, v)
        o = bpy.data.objects.new('l', l); col.objects.link(o); o.location = P(*at); return o
    if mood == 'ext':
        w.inputs['Color'].default_value = srgb('#b9d3f2'); w.inputs['Strength'].default_value = .95
        light('SUN', 3.2, (0, 40, 0), (1, .97, .9), angle=.01).rotation_euler = (math.radians(-42), 0, math.radians(-35))
        B = Bits(); B.face([(-150, -.02, -150), (150, -.02, -150), (150, -.02, 150), (-150, -.02, 150)], '#8b8987'); B.obj('ground', vcol_mat('ground')); return
    wb.inputs['Emission Color'].default_value = srgb('#fbfdff'); wb.inputs['Emission Strength'].default_value = 14.0 if mood == 'day' else .03
    w.inputs['Color'].default_value = srgb('#ffffff'); w.inputs['Strength'].default_value = 0.0
    L = FX['lamps']; night = mood == 'night'
    for u in L['u']:
        for v in L['v']:
            if v < -9 and (u < -11 or u > 9.5):
                continue
            if night:
                light('SPOT', 1500, (u, L['y'] + .05, v), (1, .9, .76), spot_size=math.radians(135), spot_blend=.8)
    if not night:   # the day comes through the strips and is thrown up from the floor
        for y0, a, b in ((9.0, (-20, 20.9), (17, 20.9)), (8.4, (1, -19.5), (-12, -19.5)), (8.1, (17, 9), (17, -6))):
            o = light('AREA', 1500 if b[1] > 0 or a[1] > 0 else 350, ((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2), (.98, .99, 1), shape='RECTANGLE', size=math.dist(a, b), size_y=1.0)
            n = np.array([-(a[0] + b[0]) / 2, -6, -(a[1] + b[1]) / 2]); n = n / np.linalg.norm(n); from mathutils import Vector
            o.rotation_euler = Vector(P(*n)).to_track_quat('-Z', 'Y').to_euler()
        w.inputs['Color'].default_value = srgb('#dfe5ea'); w.inputs['Strength'].default_value = 0.0
        light('AREA', 900, (0, 9.2, 0), (1, .98, .95), shape='RECTANGLE', size=30, size_y=34)
        light('AREA', 420, (0, .3, 0), (1, .9, .8), shape='RECTANGLE', size=26, size_y=14).rotation_euler = (math.pi, 0, 0)


def shoot(c, path, Wd):
    """a pinhole frame wide enough for the lens, then the lens's own distortion on top"""
    yaw, pitch, roll = c['angles']; f, k = c['f'], c.get('k', 0)
    fw = np.array([math.cos(yaw) * math.cos(pitch), math.sin(pitch), math.sin(yaw) * math.cos(pitch)])
    r = np.array([-math.sin(yaw), 0, math.cos(yaw)]); u = np.cross(r, fw)
    cr, sr = math.cos(roll), math.sin(roll); r, u = cr * r + sr * u, -sr * r + cr * u
    X = (np.arange(Wd) + .5 - Wd / 2) / (f * Wd); Y = (H / 2 - np.arange(H) - .5) / (f * Wd)
    xd, yd = np.meshgrid(X, Y); rd = np.hypot(xd, yd); ru = rd.copy()
    for _ in range(60):
        ru = rd / np.maximum(.35, 1 + k * ru * ru)
    s = np.where(rd > 0, ru / np.maximum(rd, 1e-9), 1); xu, yu = xd * s, yd * s
    mx, my = float(np.abs(xu).max()), float(np.abs(yu).max())
    rx, ry = (Wd, H) if k == 0 else (int(Wd * mx / X.max()), int(H * my / Y.max()))
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = rx, ry, 100
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'HORIZONTAL'; cam.angle_x = 2 * math.atan(mx); cam.clip_start = .05
    o = bpy.data.objects.new('cam', cam); col.objects.link(o); sc.camera = o
    p = [np.array(P(*q)) for q in (r, u, -fw)]
    m = Matrix.Identity(4)
    for j in range(3):
        for i in range(3):
            m[i][j] = p[j][i]
    for i, q in enumerate(P(*c['pos'])):
        m[i][3] = q
    o.matrix_world = m
    sc.render.filepath = str(path); bpy.ops.render.render(write_still=True)
    im = np.asarray(Image.open(path).convert('RGB'), float)
    if k:
        from math import floor
        px = np.clip((xu / mx + 1) / 2 * rx - .5, 0, rx - 1.001); py = np.clip((1 - yu / my) / 2 * ry - .5, 0, ry - 1.001)
        x0, y0 = px.astype(int), py.astype(int); fx, fy = (px - x0)[..., None], (py - y0)[..., None]
        im = (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy
        Image.fromarray(im.astype('uint8')).save(path)
    return path


court(); boards()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
if opt.get('threads'):
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(opt['threads'])
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
state = None
for shot in SHOTS:
    c = CAMS[shot]
    if state != (c['mood'], c['pos']):
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT' or o.name.split('.')[0] in ('seats', 'people', 'board4', 'face0', 'face1', 'face2', 'face3', 'ground', 'shirts')]:
            bpy.data.objects.remove(o)
        lights(c['mood']); seats(c['mood'] == 'night', c['pos']); scoreboard(c['mood'] == 'night'); shirts(c['mood'] == 'night'); state = (c['mood'], c['pos'])
    sc.view_settings.exposure = c.get('exposure', 0)
    ref = FRAMES / c['ref'] if c.get('ref') else None
    rim = Image.open(ref).convert('RGB') if ref and ref.exists() else None
    Wd = int(round(H * (rim.width / rim.height if rim else 16 / 9)))
    path = shoot(c, OUT / f'render-{shot}-{SKIN}.png', Wd)
    if rim is not None:
        pair = Image.new('RGB', (Wd * 2 + 12, H + 34), (18, 18, 20)); pair.paste(rim.resize((Wd, H)), (0, 34)); pair.paste(Image.open(path).convert('RGB'), (Wd + 12, 34))
        dr = ImageDraw.Draw(pair)
        dr.text((8, 10), f"REFERENCE {c['at']} (still from the reference video, not shipped)", fill=(230, 230, 230))
        dr.text((Wd + 20, 10), f'LIFE render, skin: {SKIN}, same mesh for every club', fill=(230, 230, 230))
        pair.save(OUT / (f'pair-{shot}.jpg' if SKIN == 'hapoel' else f'pair-{shot}-{SKIN}.jpg'), quality=90)
    print('RENDERED', shot, path)
