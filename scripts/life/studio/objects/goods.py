"""LIFE · studio: the things of the street and the kiosk that no open model gives, modelled here (metres, front to -Y, z up).
Used by refine.py: a source `own:<name>`. Their faces come from prints.py's sheets ($OUT/prints-<lang>.png)."""
import json, math, os, random
import bpy, bmesh
from mathutils import Matrix, Vector
OUT = os.environ['OUT']; MATS = {}


def mat(key, col=None, rough=.6, metal=0, lang=None):
    if key in MATS and MATS[key].name: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if lang:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{OUT}/prints-{lang}.png', check_existing=True); m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    else:
        c = [(int(col[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
        n = m.node_tree.nodes; z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 14; z.inputs['Detail'].default_value = 9
        if key.startswith('wood'): g = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (1, 9, 9); m.node_tree.links.new(g.outputs['Object'], p.inputs[0]); m.node_tree.links.new(p.outputs[0], z.inputs[0])
        r = n.new('ShaderNodeMix'); r.data_type = 'RGBA'; r.inputs[6].default_value = (*[x * .55 for x in c], 1); r.inputs[7].default_value = (*[min(1, x * 1.35) for x in c], 1); m.node_tree.links.new(z.outputs[0], r.inputs[0]); m.node_tree.links.new(r.outputs[2], b.inputs['Base Color'])
    MATS[key] = m; return m


class Made:
    """one mesh under construction: every piece brings its faces, its material and, for a printed one, its place on the sheet"""
    def __init__(s, lang='he'):
        s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('src'); s.m = []; s.lang = lang; s.R = json.load(open(f'{OUT}/prints.json'))
        s.print = mat('print-' + lang, lang=lang, rough=.62); s.rnd = random.Random(11)

    def slot(s, m):
        if m not in s.m: s.m.append(m)
        return s.m.index(m)

    def add(s, verts, faces, M, m, uvs=None):
        k = s.slot(m); vs = [s.bm.verts.new(M @ Vector(v)) for v in verts]
        for i, f in enumerate(faces):
            try: q = s.bm.faces.new([vs[j] for j in f])
            except ValueError: continue
            q.material_index = k; q.smooth = True
            if uvs:
                for l, u in zip(q.loops, uvs[i]): l[s.uv].uv = u

    def at(s, name, u, v): a = s.R[name]; return (a[0] + (a[2] - a[0]) * u, a[1] + (a[3] - a[1]) * v)

    def slab(s, d, M, m, face=None, side='flat2', r=None):
        """a bevelled block w x d x h, centred, standing on 0; `face` prints its front (-Y) and its back"""
        w, e, h = d; r = r if r is not None else min(d) * .12; b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co = Vector((v.co.x * w, v.co.y * e, (v.co.z + .5) * h))
        bmesh.ops.bevel(b, geom=b.edges[:], offset=r, segments=2, affect='EDGES', profile=.6); b.normal_update(); b.verts.ensure_lookup_table()
        uv = None
        if face:
            uv = []
            for f in b.faces:
                front = abs(f.normal.y) > .6
                uv.append([s.at(face, *((l.vert.co.x * (1 if f.normal.y < 0 else -1) / w + .5, l.vert.co.z / h) if front else (.04 if side == 'own' else .5, l.vert.co.z / h))) if front or side == 'own' else s.at(side, .5, .5) for l in f.loops])
        s.add([v.co[:] for v in b.verts], [[v.index for v in f.verts] for f in b.faces], M, m if not face else s.print, uv); b.free()

    def lathe(s, prof, M, m, n=28, label=None, turn=0):
        """a turned thing: prof = [(r, z)...]; label = (name, z0, z1) prints the band between"""
        vs, fs, uv = [], [], []
        for r, z in prof: vs += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
        lab, luv = [], []
        for j in range(len(prof) - 1):
            z0, z1 = prof[j][1], prof[j + 1][1]; on = label and min(z0, z1) >= label[1] - 1e-4 and max(z0, z1) <= label[2] + 1e-4 and abs(z1 - z0) > 1e-4
            for i in range(n):
                q = [j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]
                if on: k = lambda a, z: s.at(label[0], ((a / n + turn) % 1 if a < n or turn else a / n), (z - label[1]) / (label[2] - label[1])); lab.append(q); luv.append([k(i, z0), k(i + 1 if (i + 1) / n + turn < 1 or turn == 0 else i + .99, z0), k(i + 1 if (i + 1) / n + turn < 1 or turn == 0 else i + .99, z1), k(i, z1)])
                else: fs.append(q)
        s.add(vs, fs, M, m)
        if lab: s.add(vs, lab, M, s.print, luv)

    def tube(s, pts, r, m, n=8):
        for a, b in zip(pts, pts[1:]):
            a, b = Vector(a), Vector(b); d = b - a; M = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            s.lathe([(0, -r * .3), (r, 0), (r, d.length), (0, d.length + r * .3)], M, m, n)

    def paper(s, name, M, w=.29, h=.4, t=.012, bow=.012):
        """a folded paper or a magazine: a front with its print, a spine, page edges, and the sag of paper"""
        n = 7; F, B = [], []; vs = []
        for j in range(n + 1):
            for i in range(n + 1): u, v = i / n, j / n; vs.append(((u - .5) * w, -t / 2 - bow * math.sin(math.pi * v) * (.6 + .4 * u), v * h))
        k = len(vs); vs += [(x, y + t, z) for x, y, z in vs]; fs, uv = [], []
        for j in range(n):
            for i in range(n):
                a = j * (n + 1) + i; q = [a, a + 1, a + n + 2, a + n + 1]; fs.append(q); uv.append([s.at(name, (x % (n + 1)) / n, (x // (n + 1)) / n) for x in q]); fs.append([x + k for x in q[::-1]]); uv.append([s.at('edge', (x % (n + 1)) / n, (x // (n + 1)) / n) for x in q[::-1]])
        rim = [i for i in range(n + 1)] + [j * (n + 1) + n for j in range(1, n + 1)] + [n * (n + 1) + i for i in range(n - 1, -1, -1)] + [j * (n + 1) for j in range(n - 1, 0, -1)]
        for a, b in zip(rim, rim[1:] + rim[:1]): fs.append([b, a, a + k, b + k]); uv.append([s.at('edge', .3, .1), s.at('edge', .3, .9), s.at('edge', .6, .9), s.at('edge', .6, .1)])
        s.add(vs, fs, M, s.print, uv)

    def bag(s, name, M, w=.13, h=.17, t=.05):
        """a filled bag with crimped ends, standing"""
        n = 8; vs, fs, uv = [], [], []
        for side in (-1, 1):
            o = len(vs)
            for j in range(n + 1):
                for i in range(n + 1):
                    u, v = i / n, j / n; p = (math.sin(math.pi * u) ** .5) * (max(0, math.sin(math.pi * min(1, max(0, (v - .07) / .86)))) ** .6); c = (s.rnd.random() - .5) * .006 * p
                    vs.append(((u - .5) * w * (1 - .06 * p), side * (t / 2 * p + .0006) + c, v * h))
            for j in range(n):
                for i in range(n):
                    a = o + j * (n + 1) + i; q = [a, a + 1, a + n + 2, a + n + 1]; q = q if side < 0 else q[::-1]; fs.append(q); uv.append([s.at(name, ((x - o) % (n + 1)) / n if side < 0 else 1 - ((x - o) % (n + 1)) / n, ((x - o) // (n + 1)) / n) for x in q])
        s.add(vs, fs, M, s.print, uv)

    def done(s, name):
        me = bpy.data.meshes.new(name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        for m in s.m: m['klass'] = m.get('klass') or ('print' if m == s.print else 'trim'); me.materials.append(m)
        return o


T = lambda x=0, y=0, z=0, rx=0, ry=0, rz=0: Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y')
CAN = lambda r=.033, h=.12: [(0, .002), (r * .8, 0), (r, .008), (r, .01), (r, h * .5), (r, h - .012), (r * .82, h - .002), (r * .8, h), (r * .76, h - .004), (0, h - .004)]
BOTTLE = lambda r=.036, h=.27: [(0, .004), (r * .85, 0), (r, .008), (r, h * .16), (r, h * .3), (r, h * .46), (r * .98, h * .56), (r * .7, h * .68), (r * .36, h * .8), (r * .32, h * .92), (r * .38, h * .925), (r * .38, h), (0, h)]


def pile(k, M, n=26, w=.29, h=.4):
    """newspapers lying on each other, tied with string"""
    z = 0
    for i in range(n):
        t = .010 + k.rnd.random() * .004; k.paper(f'paper{(i // 9 + (0 if i < n - 1 else 1)) % 4}', M @ T((k.rnd.random() - .5) * .014, -h / 2 + (k.rnd.random() - .5) * .014, z + t / 2, rx=-90) @ Matrix.Rotation(math.radians((k.rnd.random() - .5) * 3), 4, 'Y'), w, h, t, .003); z += t
    return z


def news_pile(k):
    pile(k, T(-.17, 0, 0, rz=3), 24); z = pile(k, T(.17, .01, 0, rz=-4), 15); s = mat('string', '#a89c84', .9)
    k.tube([(.165, -.205, 0), (.165, -.205, z + .004), (.185, .222, z + .004), (.185, .222, 0)], .002, s, 5); k.slab((.09, .06, .05), T(-.2, .02, .29, rz=20), mat('stone', '#8d877c', .9), r=.018)


def news_rack(k):
    """the wire stand at the kiosk: four sloped tiers of papers and magazines over a bundle"""
    f = mat('rack', '#5d6266', .45, .75); W2, z0 = .56, .12
    for x in (-W2, W2):
        k.tube([(x, -.24, 0), (x, -.20, .5), (x, .1, 1.62)], .011, f); k.tube([(x, .2, 0), (x, .1, 1.62)], .011, f); k.tube([(x, -.22, .06), (x, .2, .06)], .008, f)
    k.tube([(-W2, .1, 1.62), (W2, .1, 1.62)], .011, f); k.tube([(-W2, .2, .06), (W2, .2, .06)], .008, f)
    for r in range(4):
        z = z0 + .12 + r * .36; y = -.2 + r * .085
        k.tube([(-W2, y - .05, z), (W2, y - .05, z)], .006, f); k.tube([(-W2, y - .05, z + .07), (W2, y - .05, z + .07)], .005, f); k.tube([(-W2, y + .03, z), (W2, y + .03, z)], .006, f)
        for i in range(13): x = -W2 + 2 * W2 * i / 12; k.tube([(x, y + .03, z), (x, y - .05, z), (x, y - .05, z + .07)], .0025, f, 5)
        big = r in (0, 2); n = 4 if big else 5; w = .25 if big else .2; h = .34 if big else .27
        for i in range(n):
            x = -W2 + .13 + (2 * W2 - .26) * i / (n - 1)
            for d in range(3): k.paper(f'paper{(i + r) % 4}' if big else f'mag{(i + r * 2) % 6}', T(x + (k.rnd.random() - .5) * .02, y + .018 - d * .016, z + .006 + d * .001, rx=-12 - k.rnd.random() * 2, ry=(k.rnd.random() - .5) * 3), w, h, .012, .008)
    pile(k, T(-.24, -.02, .07), 12); pile(k, T(.22, -.03, .07, rz=2), 9)
    for i in range(9): x = -W2 + 2 * W2 * i / 8; k.tube([(x, -.22, .062), (x, .2, .062)], .003, f, 5)


def kiosk_shelf(k):
    """what stands behind the kiosk's window: packets above, bags in the middle, bottles and tins below"""
    w = mat('wood-shelf', '#a58d6a', .7); g = [mat('glass-g', '#2c4a30', .12), mat('glass-b', '#4a2c18', .12), mat('glass-c', '#9fb4b0', .1)]; al = mat('tin-end', '#b9b9b4', .35, .9); cap = mat('cap', '#8d3a34', .4, .3)
    for x in (-.8, .8): k.slab((.02, .26, 1.0), T(x, 0, 0), w)
    k.slab((1.6, .012, 1.0), T(0, .128, 0), w)
    for z in (0, .33, .57, .78, .99): k.slab((1.6, .26, .018), T(0, 0, z), w)
    x = -.76; i = 0
    while x < .77:
        for zz in (.80,):
            for d in range(2): k.slab((.056, .024, .088), T(x + (k.rnd.random() - .5) * .003, -.09 + d * .03, zz, rz=(k.rnd.random() - .5) * 3), None, face=f'pack{(i // 3) % 6}', side='own', r=.0022)
            if i % 5 != 4: k.slab((.056, .024, .088), T(x + (k.rnd.random() - .5) * .006, -.08, zz + .089, rz=(k.rnd.random() - .5) * 6), None, face=f'pack{(i // 3) % 6}', side='own', r=.0022)
        x += .0595; i += 1
    for i in range(11): k.bag(f'bag{(i // 2) % 6}', T(-.73 + i * .146, -.05 + (i % 2) * .02, .59, rx=-6 - k.rnd.random() * 5, rz=(k.rnd.random() - .5) * 12), .135, .175, .055)
    for i in range(12): k.lathe(BOTTLE(.034, .215) if i % 4 < 3 else BOTTLE(.038, .22), T(-.74 + i * .072, -.03, .35, rz=(k.rnd.random() - .5) * 40), g[(i // 4) % 3], 18, (f'can{(i // 4) % 4}', .215 * .16, .215 * .46))
    for i in range(12): k.lathe([(0, .2152), (.014, .2152), (.0145, .2), (.0145, .2)], T(-.74 + i * .072, -.03, .35), cap, 12)
    for i in range(9):
        for d in range(2 if i % 3 else 1): k.lathe(CAN(), T(.17 + i * .072, -.05, .35 + d * .119, rz=(k.rnd.random() - .5) * 40), al, 18, (f'can{(i // 3 + 1) % 5}', .01, .108))
    for i in range(14): k.lathe(BOTTLE(.043, .3), T(-.73 + i * .112, -.04, .018, rz=(k.rnd.random() - .5) * 40), g[(i // 5) % 3], 18, (f'can{(i // 5 + 2) % 4}', .3 * .16, .3 * .46))


def tin(k, M, name, r=.085, h=.2):
    a = mat('tin-end', '#a7a69e', .42, .85); p = [(0, .004), (r * .97, 0), (r, .006), (r * .975, .012)] + [(r * (.975 if q % 2 else .99), .012 + (h - .024) * q / 10) for q in range(1, 11)] + [(r, h - .006), (r * .97, h), (r * .93, h - .008), (r * .93, h - .04), (0, h - .035)]
    k.lathe(p, M, a, 28, (name, .012, h - .012)); k.lathe([(0, h - .022), (r * .5, h - .018), (r * .925, h - .024)], M, mat('soil', '#3a2c20', .98), 20)


def tins(k):
    tin(k, T(-.24, .02, 0), 'tin0', .1, .22); tin(k, T(.02, -.05, 0, rz=8), 'tin1', .085, .18); tin(k, T(.27, .03, 0, rz=-6), 'tin3', .11, .25)


def crate(k, M, a=.5, b=.34, h=.28):
    w = mat('wood-crate', '#a88a5e', .85); s = lambda d, m: k.slab(d, M @ m, w, r=.003)
    for x in (-1, 1):
        for y in (-1, 1): s((.03, .03, h), T(x * (a / 2 - .015), y * (b / 2 - .015), 0))
    for i in range(3):
        z = .015 + i * h / 3
        for y in (-1, 1): s((a + .004, .01, h * .24), T((k.rnd.random() - .5) * .006, y * (b / 2 + .004), z, ry=(k.rnd.random() - .5) * 1.2))
        for x in (-1, 1): s((.01, b, h * .24), T(x * (a / 2 + .004), 0, z))
    for i in range(5): s((a, b / 5 * .8, .01), T(0, -b / 2 + b / 5 * (i + .5), .006))


def box_crate(k): crate(k, T())


def post(k): m = mat('post', '#5c6468', .5, .6); k.lathe([(0, 0), (.11, 0), (.11, .02), (.04, .03), (.038, 1.62), (0, 1.63)], T(0, .1, 0), m, 24); k.slab((.42, .02, .62), T(0, .07, 1.02), m, r=.004); k.slab((.46, .3, .03), T(0, -.06, 1.66, rx=6), m, r=.008)


def crates(k): crate(k, T(-.28, 0, 0, rz=2)); crate(k, T(.27, .02, 0, rz=-3)); crate(k, T(-.02, .03, .29, rz=5))


def scarves(k):
    """a rail of knitted scarves; the paint is the club's"""
    r = mat('rack', '#5d6266', .4, .8); k.tube([(-.6, 0, 1.5), (.6, 0, 1.5)], .01, r)
    for x in (-.6, .6): k.tube([(x, 0, 0), (x, 0, 1.5)], .012, r); k.tube([(x, -.22, .01), (x, .22, .01)], .012, r)
    A, B = mat('knit-a', '#c8c4ba', .95), mat('knit-b', '#c8c4ba', .95); A['klass'], B['klass'] = 'paint', 'second'
    for i in range(6):
        x0 = -.47 + i * .188; n = 44; w = .15; ph = k.rnd.random() * 6; vs = []; L1, L2 = .62 + k.rnd.random() * .12, .55 + k.rnd.random() * .15; tot = L1 + L2 + .05
        for j in range(n + 1):
            d = tot * j / n; y, z = (-.016, 1.505 - (L1 - d)) if d < L1 else (.016, 1.505 - (d - L1 - .05)) if d > L1 + .05 else (-.016 * math.cos(math.pi * (d - L1) / .05), 1.505 + .014 * math.sin(math.pi * (d - L1) / .05))
            for c in range(9): u = c / 8 - .5; vs.append((x0 + u * w * (1 - .12 * math.sin(d * 7 + ph) ** 2), y - .012 * math.sin(u * 9 + ph + d * 2) * min(1, abs(z - 1.505) * 6), z))
        for q, m in ((0, A), (1, B)): fs = [[j * 9 + c, j * 9 + c + 1, j * 9 + c + 10, j * 9 + c + 9] for j in range(n) for c in range(8) if (j // 4) % 2 == q]; k.add(vs, fs, Matrix(), m); k.add([(a, b + .005, c) for a, b, c in vs], [f[::-1] for f in fs], Matrix(), m)


def build(name, lang='he'):
    MATS.clear(); k = Made(lang); globals()[name.replace('-', '_')](k); return k.done(name)
