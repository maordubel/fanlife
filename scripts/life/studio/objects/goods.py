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


# ── the pieces of the composed scenes (the set-… recipes in street.json) ──
def bistro(k, M=None, r=.32):
    """the small cafe table: a round marble top with a metal rim on a cast foot"""
    M = M or T(); f = mat('iron', '#33373a', .5, .7); top = mat('marble', '#d3cec3', .28)
    k.lathe([(0, .708), (r - .012, .708), (r, .714), (r, .728), (r - .006, .735), (r - .02, .738), (0, .738)], M, top, 44); k.lathe([(r - .004, .706), (r + .005, .706), (r + .005, .729), (r - .001, .729)], M, f, 44)
    k.lathe([(0, .085), (.05, .09), (.034, .12), (.024, .2), (.028, .4), (.024, .6), (.03, .66), (.1, .685), (.13, .7), (0, .7)], M, f, 20)
    for i in range(3):
        a = math.radians(i * 120 + 20); c, q = math.cos(a), math.sin(a); k.tube([tuple(M @ Vector((c * u, q * u, z))) for u, z in ((.03, .13), (.1, .115), (.17, .07), (.22, .02), (.25, .012))], .014, f, 9)


def board_table(k, a=.72, b=.72, h=.72):
    w = mat('wood-table', '#6e5138', .62)
    for i in range(6): k.slab((a, b / 6 - .004, .022), T(0, -b / 2 + b / 6 * (i + .5), h - .022), w, r=.003)
    for x in (-1, 1): k.slab((.02, b - .12, .07), T(x * (a / 2 - .06), 0, h - .092), w, r=.002)
    for y in (-1, 1): k.slab((a - .12, .02, .07), T(0, y * (b / 2 - .06), h - .092), w, r=.002)
    for x in (-1, 1):
        for y in (-1, 1): k.slab((.045, .045, h - .022), T(x * (a / 2 - .06), y * (b / 2 - .06), 0), w, r=.004)


def cup(k, M):
    w = mat('china', '#e6e1d6', .22); k.lathe([(0, 0), (.03, 0), (.055, .008), (.062, .013), (.055, .012), (.03, .006), (0, .006)], M, w, 24)
    k.lathe([(0, .008), (.02, .008), (.024, .016), (.032, .05), (.034, .06), (.0315, .06), (.03, .053)], M, w, 22); k.lathe([(.0305, .053), (0, .0535)], M, mat('coffee', '#2b1a10', .15), 20)
    k.tube([tuple(M @ Vector(v)) for v in ((.031, 0, .05), (.045, 0, .048), (.047, 0, .034), (.028, 0, .024))], .003, w, 6)


def glass(k, M, tea=True):
    c = mat('tea', '#7c3a17', .08) if tea else mat('water', '#a9bab8', .06); r = mat('rim', '#c7d0cd', .08)
    k.lathe([(0, 0), (.024, 0), (.0265, .012), (.0315, .074)], M, c, 18); k.lathe([(.0315, .074), (.033, .09), (.0312, .09), (.0302, .075), (0, .075)], M, r, 18)


def tray(k, M, r=.17): k.lathe([(0, 0), (r - .02, 0), (r, .014), (r + .006, .015), (r, .018), (r - .018, .005), (0, .006)], M, mat('tin', '#9a9b97', .35, .85), 36)


def ashtray(k, M):
    k.lathe([(0, 0), (.045, 0), (.052, .02), (.046, .022), (.038, .008), (0, .008)], M, mat('tin', '#9a9b97', .35, .85), 22)
    for i in range(3): k.tube([tuple(M @ Vector((.01 * i - .012, -.02, .012))), tuple(M @ Vector((.018 - .012 * i, .022, .016)))], .0036, mat('stub', '#d8d2c4', .9), 6)


def pack(k, M, n): k.slab((.056, .024, .088), M @ T(0, -.044, .012, rx=-90), None, face=f'pack{n}', side='own', r=.0022)


def cafe(k):
    """two coffees, two waters, the day's paper"""
    bistro(k); cup(k, T(-.13, -.12, .738, rz=30)); cup(k, T(.15, .1, .738, rz=200)); glass(k, T(-.02, -.19, .738), False); glass(k, T(.2, -.04, .738), False); ashtray(k, T(.04, .03, .738))
    k.paper('paper1', T(-.14, .1, .746, rz=24) @ T(0, -.13, 0, rx=-90), .2, .27, .01, .004)


def tavli(k):
    board_table(k, .8, .66); tray(k, T(-.29, -.19, .72), .085); glass(k, T(-.32, -.21, .726)); glass(k, T(.32, .22, .72)); glass(k, T(-.26, -.16, .726), False); ashtray(k, T(.3, -.22, .72)); pack(k, T(.35, -.06, .72, rz=20), 3)


def domino(k):
    """four old friends' game: the tiles run in a line over the table, two hands still stand"""
    board_table(k, .86, .86); w, d = mat('bone', '#ddd5c2', .3), mat('pip', '#1d1b19', .5); z = .72
    P = {0: (), 1: ((0, 0),), 2: ((-1, -1), (1, 1)), 3: ((-1, -1), (0, 0), (1, 1)), 4: ((-1, -1), (1, 1), (-1, 1), (1, -1)), 5: ((-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)), 6: ((-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1))}
    def tile(M, a, b):
        k.slab((.024, .048, .008), M, w, r=.0022); k.slab((.021, .0014, .0006), M @ T(0, 0, .0079), d, r=.0002)
        for v, y in ((a, .012), (b, -.012)):
            for px, py in P[v]: k.lathe([(.0021, .0079), (.0019, .0084), (0, .0085)], M @ T(px * .0058, y + py * .0058, 0), d, 6)
    x, a, L = -.24, 3, [6, 4, 4, 1, 5, 5, 2, 0, 3, 3]
    for b in L: double = a == b; x += .013 if double else .025; tile(T(x, .06, z, rz=0 if double else 90), b if double else a, b); x += .013 if double else .025; a = b
    for i in range(5): tile(T(-.05 + i * .027, -.34, z + .024, rx=78), i, 6 - i)
    for i in range(4): tile(T(.06 - i * .027, .34, z + .024, rx=78, rz=180), i + 2, i)
    for i in range(7): tile(T(.27 + k.rnd.random() * .07, -.1 + i * .036, z, rz=k.rnd.random() * 180), 0, 0)
    glass(k, T(-.32, -.27, z)); glass(k, T(.33, .3, z)); glass(k, T(-.3, .3, z)); cup(k, T(.3, -.3, z, rz=140)); ashtray(k, T(-.34, .02, z)); pack(k, T(.12, -.23, z, rz=-30), 1)


def drum(k, M, key='drum', col='#4a5c66', h=.88, r=.29):
    p = [(0, .03), (r - .02, .03), (r - .012, 0), (r, .004), (r, .02)]
    for z in (.3, .59): p += [(r - .004, z - .03), (r + .008, z - .012), (r + .008, z + .012), (r - .004, z + .03)]
    k.lathe(p + [(r, h - .02), (r + .004, h - .008), (r - .012, h), (r - .02, h - .02), (0, h - .02)], M, mat(key, col, .6, .3), 36); k.lathe([(.032, h - .02), (.03, h - .004), (0, h - .004)], M @ T(.16, .08, 0), mat('iron', '#33373a', .5, .7), 12)


def stand(k, M):
    f = mat('stand', '#6d3a2c', .55, .5)
    for a in range(4): c, s = math.cos(math.radians(45 + a * 90)), math.sin(math.radians(45 + a * 90)); k.tube([tuple(M @ Vector((c * .13, s * .13, 0))), tuple(M @ Vector((c * .03, s * .03, .24)))], .011, f, 8)
    k.tube([tuple(M @ Vector((x, y, .03))) for x, y in ((.085, .085), (-.085, .085), (-.085, -.085), (.085, -.085), (.085, .085))], .006, f, 6); k.lathe([(0, .2), (.03, .2), (.03, .25), (.018, .25), (.018, .31), (.036, .32), (.036, .335), (0, .335)], M, f, 14)


def wrench(k, M):
    m = mat('steel', '#8f9192', .35, .9); k.slab((.018, .2, .007), M, m, r=.002); k.lathe([(.009, 0), (.019, 0), (.019, .009), (.009, .009), (.009, 0)], M @ T(0, .11, -.001), m, 12); k.slab((.034, .03, .008), M @ T(0, -.11, 0), m, r=.004)


def garage(k):
    """round a car on its stands: the oil drums, tins, the basin with the old oil, the tools on a sheet of newspaper"""
    for x in (-.52, .52):
        for y in (-1.02, 1.02): stand(k, T(x, y, 0))
    drum(k, T(1.62, .95, 0)); drum(k, T(1.72, .33, 0, rz=70), 'drum-b', '#6e4a3a')
    for i, (x, y, r, h) in enumerate(((1.52, .9, .055, .15), (1.7, 1.03, .05, .12), (1.66, .3, .06, .17))): tin(k, T(x, y, .86), f'tin{i}', r, h)
    k.lathe([(0, 0), (.2, 0), (.24, .07), (.25, .072), (.232, .066), (.195, .012), (0, .012)], T(.1, -.2, 0), mat('iron', '#33373a', .5, .7), 32); k.lathe([(.21, .03), (0, .031)], T(.1, -.2, 0), mat('oil', '#14100c', .06), 28)
    k.paper('paper0', T(1.3, -.45, .006, rz=18) @ T(0, -.2, 0, rx=-90), .56, .4, .003, .002)
    for i in range(5): wrench(k, T(1.12 + i * .07, -.38 + (i % 2) * .03, .012, rz=12 + i * 9))


def tyre(k, M, r=.29, w=.17):
    t = mat('rubber', '#22211f', .9); p = [(r * .62, -w * .4), (r * .66, -w * .48), (r * .8, -w * .52), (r * .94, -w * .46), (r, -w * .36), (r, -w * .13), (r - .008, -w * .12), (r - .008, -w * .08), (r, -w * .07), (r, w * .07), (r - .008, w * .08), (r - .008, w * .12), (r, w * .13), (r, w * .36), (r * .94, w * .46), (r * .8, w * .52), (r * .66, w * .48), (r * .62, w * .4), (r * .6, 0), (r * .62, -w * .4)]
    k.lathe(p, M @ T(0, 0, w * .52), t, 40)
    for i in range(40):
        for q, z in ((0, .16), (4, .72)): k.slab((.008, .05, .03), M @ T(0, 0, w * z, rz=i * 9 + q) @ T(r - .002, 0, 0), t, r=.001)


def tyres(k):
    for i in range(4): tyre(k, T((k.rnd.random() - .5) * .05, (k.rnd.random() - .5) * .05, i * .178, rz=i * 40))
    tyre(k, T(.32, -.12, .285, ry=76, rz=-32)); tyre(k, T(.62, .3, 0, rz=30))


def rings(k):
    """the ring seller's stand: a tray on crossed legs, the sesame rings threaded in towers"""
    w, g, s, f = mat('wood-stand', '#7b5a3c', .6), mat('ring', '#8d5c36', .8), mat('seed', '#d6bd94', .8), mat('iron', '#33373a', .5, .7)
    for y in (-.2, .2):
        for x in (-1, 1): k.tube([(x * .36, y, 0), (-x * .36, y, .78)], .014, w, 9)
    for x in (-.36, .36): k.tube([(x, -.2, .78), (x, .2, .78)], .012, w)
    k.slab((.98, .56, .03), T(0, 0, .785), w)
    for a, b in (((.98, .02), (0, -.27)), ((.98, .02), (0, .27)), ((.02, .52), (-.48, 0)), ((.02, .52), (.48, 0))): k.slab((*a, .07), T(*b, .815), w)
    for i in range(4):
        for j in range(2):
            x, y = -.345 + i * .23, -.125 + j * .25; k.tube([(x, y, .81), (x, y, 1.18)], .006, f, 8)
            for n in range(12 - (i * 3 + j * 5) % 7):
                z = .832 + n * .027; dx, dy = (k.rnd.random() - .5) * .014, (k.rnd.random() - .5) * .014; R0, q = .082 + k.rnd.random() * .006, .0145
                k.lathe([(R0 + q * math.cos(a * math.pi / 3), q * math.sin(a * math.pi / 3)) for a in range(-3, 4)], T(x + dx, y + dy, z, rx=(k.rnd.random() - .5) * 6), g, 18)
                for _ in range(10): a, e = k.rnd.random() * 6.283, .3 + k.rnd.random() * 1.6; k.slab((.005, .003, .002), T(x + dx + (R0 + q * math.cos(e)) * math.cos(a), y + dy + (R0 + q * math.cos(e)) * math.sin(a), z + q * math.sin(e) - .001, rz=k.rnd.random() * 180), s, r=.0005)


def heap(k):
    """the crates in front of the market stall, some two high"""
    for x, y, z, a in ((-.62, -.62, 0, 3), (-.05, -.64, 0, -2), (.55, -.6, 0, 4), (-.62, -.62, .29, -3), (.55, -.6, .29, 1)): crate(k, T(x, y, z, rz=a))


def scales(k):
    """the counter scale: two pans on an iron beam, its weights beside it"""
    f, b = mat('iron', '#33373a', .5, .7), mat('brass', '#8d6f45', .4, .8); k.slab((.34, .14, .05), T(), f, r=.012); k.slab((.05, .05, .1), T(0, 0, .05), f, r=.01); k.slab((.36, .02, .025), T(0, 0, .13), f, r=.006)
    for x in (-1, 1): k.lathe([(0, .144), (.02, .144), (.092, .16), (.128, .195), (.125, .195), (.09, .165), (.02, .15), (0, .15)], T(x * .17, 0, 0), b, 28)
    for i, r in enumerate((.026, .021, .017, .013)): k.lathe([(0, 0), (r, 0), (r, r * 1.8), (r * .4, r * 2), (r * .5, r * 2.6), (0, r * 2.7)], T(.27 + i * .055, -.02, 0), b, 14)


def basin(k): k.lathe([(0, 0), (.16, 0), (.21, .12), (.225, .124), (.21, .128), (.198, .118), (.152, .012), (0, .012)], T(), mat('basin', '#7f9aa3', .5), 36); k.lathe([(.182, .07), (0, .071)], T(), mat('water', '#8fa09d', .06), 28)


def build(name, lang='he'):
    MATS.clear(); k = Made(lang); globals()[name.replace('-', '_')](k); return k.done(name)
