"""LIFE - our own products (MAVRO, LEAH, SUNNY, GATE 5, KOL, SIX O'CLOCK, LUCKY), modelled in Blender at their true size and
dressed in the labels labels.mjs draws. y is up, the front looks to +z, the foot stands on 0; metres.

  <python with bpy> scripts/life/products/build.py -- <work>     (work = labels.mjs's folder; writes public/life/products/<id>.glb and its
  phone copy <id>-m.glb, the same shape with a 256 label)
"""
import json, math, pathlib, sys
import bpy

work = pathlib.Path(sys.argv[sys.argv.index('--') + 1])
OUT = pathlib.Path(__file__).resolve().parents[3] / 'public/life/products'
OUT.mkdir(exist_ok=True)
PX = 512.0


class Mesh:
    def __init__(self):
        self.v, self.f, self.uv, self.mat, self.smooth = [], [], [], [], []

    def face(self, pts, uvs, mat=0, smooth=False):
        """points (x, y, z) with y up, and their places on the label in pixels, wound outwards"""
        i = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.uv.append([(a / PX, 1 - b / PX) for a, b in uvs]); self.mat.append(mat); self.smooth.append(smooth)

    def lathe(self, prof, n, x=0, z=0, rx=1, rz=1, mat=0, turn=0):
        """rings (radius, height, label row); the label's quarter faces +z"""
        P = lambda r, y, k: (x + rx * r * math.cos(turn - 2 * math.pi * k / n + math.pi), y, z + rz * r * math.sin(turn - 2 * math.pi * k / n + math.pi))
        for (r0, y0, t0), (r1, y1, t1) in zip(prof, prof[1:]):
            if t0 is None or t1 is None:
                continue
            for k in range(n):
                a, b = PX * k / n, PX * (k + 1) / n
                pts = [P(r0, y0, k), P(r0, y0, k + 1), P(r1, y1, k + 1), P(r1, y1, k)]
                self.face(pts, [(a, t0), (b, t0), (b, t1), (a, t1)], mat, True)

    def disc(self, r, y, n, c, cr, up=True, x=0, z=0, rx=1, rz=1, crz=None, mat=0):
        ks = range(n) if up else range(n - 1, -1, -1)
        ang = [2 * math.pi * k / n for k in ks]
        self.face([(x + rx * r * math.cos(a), y, z - rz * r * math.sin(a)) for a in ang],
                  [(c[0] + cr * math.cos(a), c[1] - (crz or cr) * math.sin(a)) for a in ang], mat)

    def box(self, lo, hi, front, side, top=None, back=None, bottom=None, mat=0, inside=False, move=None, skip=''):
        """six sides, each with its rectangle (x, y, w, h) on the label"""
        (x0, y0, z0), (x1, y1, z1) = lo, hi
        top, back, bottom = top or side, back or front, bottom or side
        S = {'f': ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], front), 'b': ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], back),
             'r': ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], side), 'l': ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], side),
             't': ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], top), 'd': ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], bottom)}
        for k, (pts, (a, b, w, h)) in S.items():
            if k in skip:
                continue
            uv = [(a, b + h), (a + w, b + h), (a + w, b), (a, b)]
            if inside:
                pts, uv = pts[::-1], uv[::-1]
            self.face([move(p) for p in pts] if move else pts, uv, mat)


def bottle(m, H, R, neck, shoulder, n, x=0, z=0, y=0, mat=0, turn=0, low=False):
    row = lambda h: 400 * (1 - h / H)
    s0, s1 = shoulder
    prof = [(R * .84, 0), (R, .005), (R, s0)] + [(neck + (R - neck) * (.5 + .5 * math.cos(math.pi * k / 4)), s0 + (s1 - s0) * k / 4) for k in ((2,) if low else (1, 2, 3))] + [(neck, s1), (neck * .92, H)]
    m.lathe([(r, y + h, row(h)) for r, h in prof], n, x, z, mat=mat, turn=turn)
    c = neck * 1.13
    m.lathe([(c, y + H - .004, 443), (c * .98, y + H + .004, 406)] + ([] if low else [(c * .8, y + H + .0065, 404)]), n, x, z, mat=mat, turn=turn)
    m.disc(c * (.98 if low else .8), y + H + (.004 if low else .0065), n, (56, 480), 31, True, x, z, mat=mat)
    if not low:
        m.disc(R * .84, y, n, (140, 480), 20, False, x, z, mat=mat)


def leah_bottle(m, n, x=0, z=0, y=0, mat=0, turn=0, glass=None):
    """Leah's own bottle: the drink and the label from the picture; with `glass`, a clear skin over them"""
    H, S, (l0, l1) = LEAH['H'], LEAH['shape'], LEAH['label']
    row = lambda h: 400 * (1 - h / H)
    if glass is None:   # one of twelve in a crate: the picture alone, on fewer rings
        m.lathe([(r, y + h, row(h)) for r, h in S if (r, h) in [tuple(S[k]) for k in (0, 2, 3, 4, 6, 8, 10, 15, 17, 19)]], n, x, z, mat=mat, turn=turn)
    else:
        at = lambda h: next(a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1]) for a, b in zip(S, S[1:]) if a[1] <= h <= b[1])
        body = [(r * .93, max(.003, h)) for r, h in S if h < LEAH['fill']] + [(at(LEAH['fill']) * .93, LEAH['fill'])]
        m.lathe([(r, y + h, row(h)) for r, h in body], n, x, z, mat=mat, turn=turn)
        m.disc(body[-1][0], y + LEAH['fill'], n, (140, 480), 14, True, x, z, mat=mat)
        band = [(at(l0), l0)] + [tuple(p) for p in S if l0 < p[1] < l1] + [(at(l1), l1)]
        m.lathe([(r + .0005, y + h, row(h)) for r, h in band], n, x, z, mat=mat, turn=turn)
        m.lathe([(r, y + h, row(h)) for r, h in S], n, x, z, mat=glass, turn=turn)
    c = S[-1][0] * 1.13
    m.lathe([(c, y + H - .004, 443), (c * .98, y + H + .004, 406)], n, x, z, mat=mat, turn=turn)
    m.disc(c * .98, y + H + .004, n, (56, 480), 31, True, x, z, mat=mat)


def leah(n=24):
    m = Mesh(); leah_bottle(m, n, glass=1); return m, ['leah-bottle', 'glass']


def sunny(n=20):
    m = Mesh(); bottle(m, .226, .0305, .0135, (.13, .172), n); return m, ['sunny-bottle']


def crate(kind, n=9):
    """twelve in a plastic crate: a wall all round, its inside, a floor"""
    m = Mesh(); W, D, H = .2, .15, (.125 if kind == 'leah' else .17)
    long, short, dark = (0, 0, 512, 300), (64, 0, 384, 300), (0, 320, 512, 180)
    m.box((-W, 0, -D), (W, H, D), long, short, bottom=dark, skip='t')
    t = .011
    m.box((-W + t, .012, -D + t), (W - t, H, D - t), dark, dark, inside=True, skip='t')
    for a, b in (((-W, -D), (W, -D + t)), ((-W, D - t), (W, D)), ((-W, -D + t), (-W + t, D - t)), ((W - t, -D + t), (W, D - t))):
        m.face([(a[0], H, b[1]), (b[0], H, b[1]), (b[0], H, a[1]), (a[0], H, a[1])], [(4, 12), (500, 12), (500, 2), (4, 2)])
    for i in range(4):
        for j in range(3):
            at, tr = (-.135 + .09 * i, -.088 + .088 * j), .5 * ((i * 7 + j * 5) % 9)
            if kind == 'leah':
                leah_bottle(m, n, *at, .012, 1, tr)
            else:
                bottle(m, .226, .0305, .0135, (.13, .172), n, *at, .012, 1, turn=tr, low=True)
    return m, [kind + '-crate', kind + '-bottle']


def mavro(n=8):
    """the pack open: the lid tipped back, the liner, the first row standing up"""
    m = Mesh(); w, d, h, full = .0275, .011, .062, .086
    cut = 340 * (1 - h / full)
    m.box((-w, 0, -d), (w, h, d), (0, cut, 220, 340 - cut), (440, cut, 72, 340 - cut), back=(220, cut, 220, 340 - cut), skip='t')
    m.face([(-w, h, d), (w, h, d), (w, h, -d), (-w, h, -d)], [(165, 420), (235, 420), (235, 355), (165, 355)])
    a, y0, z0 = math.radians(-112), h, -d
    turn = lambda p: (p[0], y0 + (p[1] - y0) * math.cos(a) - (p[2] - z0) * math.sin(a) * -1, z0 + (p[2] - z0) * math.cos(a) - (p[1] - y0) * math.sin(a) * -1)
    m.box((-w, h, -d), (w, full, d), (0, 0, 220, cut), (440, 0, 72, cut), top=(230, 2, 200, 60), back=(220, 0, 220, cut), move=turn, skip='d')
    i = .0009; m.box((-w + i, h, -d + i), (w - i, full - i, d - i), (165, 355, 70, 70), (165, 355, 70, 70), move=turn, skip='d', inside=True)
    for k in range(7):   # the row: filters up, two of them drawn out for whoever asks
        x, up = -.0222 + .0074 * k, h + (.021 if k == 4 else .013 if k == 2 else .006)
        for z in ((.0048, -.0044) if k not in (4,) else (.0048,)):
            u2 = up if z > 0 else h + .005
            m.lathe([(.0036, h - .001, 422), (.0036, u2, 356)], n, x, z)
            for i in range(len(m.uv) - n, len(m.uv)):   # the cork's own patch, not the whole width
                m.uv[i] = [((90 + 60 * u) / PX, v) for u, v in m.uv[i]]
            m.disc(.0036, u2, n, (280, 390), 20, True, x, z)
    return m, ['mavro-pack']


def seeds(cols=10, rows=12):
    m = Mesh(); W, H, T = .062, .185, .019
    def P(i, j, s):
        u, v = i / cols, j / rows; bulge = max(0, math.sin(math.pi * u)) ** .6 * max(0, math.sin(math.pi * min(1, max(0, (v - .06) / .88)))) ** .55
        y = .012 + H * v + ((.006 if i % 2 else -.002) if j in (0, rows) else 0)
        return ((u - .5) * 2 * W * (1 - .05 * math.sin(math.pi * v)), y, s * T * bulge + .006 * math.sin(6 * u + 3 * v) * bulge)
    for s, x0 in ((1, 0), (-1, 256)):
        for i in range(cols):
            for j in range(rows):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                if s < 0: q = q[::-1]
                m.face([P(a, b, s) for a, b in q], [(x0 + 256 * ((a / cols) if s > 0 else 1 - a / cols), 400 * (1 - b / rows)) for a, b in q], 0, True)
    for k, (x, z, a) in enumerate(((-.05, .05, .4), (-.02, .062, 1.9), (.018, .048, -.7), (.046, .066, 2.6), (.03, .085, .9))):   # a few that got away
        c, s = math.cos(a), math.sin(a); L, B, Y = .0065, .0033, .0032
        q = lambda l, b, y: (x + l * c - b * s, y, z + l * s + b * c)
        for b in (1, -1):
            pts = [q(-L, 0, .001), q(0, b * B, .001), q(L, 0, .001), q(0, 0, Y)]
            m.face(pts if b > 0 else pts[::-1], [(4, 460), (24, 440), (90, 460), (70, 480)] if b > 0 else [(70, 480), (90, 460), (24, 440), (4, 460)])
    return m, ['gate5-seeds']


def kol(n=28):
    m = Mesh(); rx, rz, h = .042, .029, .017
    m.lathe([(.97, 0, 428), (1, .0015, 424), (1, .010, 380), (1.015, .0102, 376), (1.015, h - .0015, 372), (.97, h, 371)], n, rx=rx, rz=rz)
    m.disc(.97, h, n, (256, 180), 254, True, rx=rx, rz=rz, crz=178); m.disc(.97, 0, n, (256, 470), 60, False, rx=rx, rz=rz, crz=36)
    return m, ['kol-tin']


def ticket(cols=8):
    """a card that has been in a back pocket: it lies on its curl"""
    m = Mesh(); W, D = .075, .0325
    y = lambda u: .001 + .009 * (2 * u - 1) ** 2 + .002 * math.sin(7 * u)
    for i in range(cols):
        a, b = i / cols, (i + 1) / cols; xa, xb = (2 * a - 1) * W, (2 * b - 1) * W
        m.face([(xa, y(a), D), (xb, y(b), D), (xb, y(b), -D), (xa, y(a), -D)], [(512 * a, 222), (512 * b, 222), (512 * b, 0), (512 * a, 0)], 0, True)
        m.face([(xa, y(a) - .0004, -D), (xb, y(b) - .0004, -D), (xb, y(b) - .0004, D), (xa, y(a) - .0004, D)], [(512 * a, 230), (512 * b, 230), (512 * b, 452), (512 * a, 452)], 0, True)
    return m, ['coach-ticket']


def lucky():
    m = Mesh(); w, h, d = .13, .17, .02
    m.box((-w, 0, -d), (w, 2 * h, d), (0, 0, 390, 512), (398, 0, 112, 512), top=(398, 0, 112, 60), back=(398, 0, 112, 512))
    return m, ['lucky-box']


LEAH = json.loads((work / 'leah.json').read_text())
THINGS = {'leah-bottle': leah, 'sunny-bottle': sunny, 'leah-crate': lambda: crate('leah'), 'sunny-crate': lambda: crate('sunny'), 'mavro-pack': mavro, 'gate5-seeds': seeds, 'kol-tin': kol, 'coach-ticket': ticket, 'lucky-box': lucky}
ROUGH = {'bottle': .22, 'crate': .55, 'pack': .42, 'seeds': .38, 'tin': .3, 'ticket': .85, 'box': .5}

for name, make in THINGS.items():
    for tier, size in (('', 512), ('-m', 256)):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        m, labels = make(); me = bpy.data.meshes.new(name); me.from_pydata(m.v, [], m.f)
        for lab in labels:
            mat = bpy.data.materials.new(lab); mat.use_nodes = True; bsdf = mat.node_tree.nodes['Principled BSDF']
            if lab == 'glass':   # clear, a little cold
                bsdf.inputs['Base Color'].default_value = (.8, .9, .93, 1); bsdf.inputs['Alpha'].default_value = .24; bsdf.inputs['Roughness'].default_value = .06; mat.use_backface_culling = True; me.materials.append(mat); continue
            px = size if lab == labels[0] else size // 2
            src = work / f'{lab}-{max(256, px)}.webp'
            tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(str(src)); mat.node_tree.links.new(tex.outputs[0], bsdf.inputs['Base Color'])
            bsdf.inputs['Roughness'].default_value = ROUGH[lab.split('-')[-1]]; mat.use_backface_culling = True; me.materials.append(mat)
        uv = me.uv_layers.new(name='UVMap'); i = 0
        for p, uvs, mi, sm in zip(me.polygons, m.uv, m.mat, m.smooth):
            p.material_index, p.use_smooth = mi, sm
            for q in uvs: uv.data[i].uv = q; i += 1
        ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT')
        me.set_sharp_from_angle(angle=math.radians(34))   # a foot, a rim and a lid keep their edge
        bpy.ops.export_scene.gltf(filepath=str(OUT / f'{name}{tier}.glb'), export_format='GLB', export_image_format='AUTO', export_yup=True, export_apply=True)
    print('MADE', name, len(me.polygons))
