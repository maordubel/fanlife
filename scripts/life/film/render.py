"""LIFE · the film kit: python render.py <shot> <dump folder> <out folder> [--from a --to b --step n --scale 50 --samples 48]. One PNG a frame."""
import sys, os, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random
A = argparse.ArgumentParser(); A.add_argument('shot'); A.add_argument('dump'); A.add_argument('out'); A.add_argument('--from', dest='a', type=int, default=0); A.add_argument('--to', dest='b', type=int, default=0); A.add_argument('--step', type=int, default=1); A.add_argument('--wide', type=int, default=0); A.add_argument('--road', default=''); A.add_argument('--scale', type=int, default=100); A.add_argument('--samples', type=int, default=48); o = A.parse_args()
S = reset(*((1920, 1080) if o.wide else (1080, 1920)), samples=o.samples, scale=o.scale); CLOSE.append(1.18 if o.wide and (o.shot[0] == 'h' or o.shot[:2] in ('p1', 'p2')) and o.shot != 'hall' else 1); D = lambda n: os.path.join(o.dump, n)
os.makedirs(o.out, exist_ok=True); R = random.Random(7); ease = lambda x: (lambda u: u * u * (3 - 2 * u))(max(0, min(1, x)))

def calm(m, p, sat, val):
    l = p.inputs['Base Color'].links
    if l: h = m.node_tree.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; s = l[0].from_socket; m.node_tree.links.new(s, h.inputs['Color']); m.node_tree.links.new(h.outputs[0], p.inputs['Base Color'])
def people(m, p, a, group):
    """skin that lets light in, cloth with a nap, hair with a sheen"""
    n = a['name'] or ''
    if n == 'skin' or 'face' in n:
        calm(m, p, .8, 1.12); p.inputs['Subsurface Weight'].default_value = .14; p.inputs['Subsurface Radius'].default_value = (.9, .35, .2); p.inputs['Subsurface Scale'].default_value = .012; p.inputs['Roughness'].default_value = .5; p.inputs['Specular IOR Level'].default_value = .42
    elif 'hair' in n.lower() or 'groom' in n.lower() or 'wisp' in n.lower() or 'brows' in n or 'moustache' in n: p.inputs['Roughness'].default_value = .62; p.inputs['Specular IOR Level'].default_value = .22
    elif 'eyes' in n: p.inputs['Roughness'].default_value = .35; p.inputs['Coat Weight'].default_value = .35; p.inputs['Coat Roughness'].default_value = .06; p.inputs['Emission Strength'].default_value = 0
    elif 'mouth' in n: p.inputs['Roughness'].default_value = .3; p.inputs['Coat Weight'].default_value = .4
    else:
        p.inputs['Sheen Weight'].default_value = .22; p.inputs['Sheen Roughness'].default_value = .5; p.inputs['Roughness'].default_value = max(.72, p.inputs['Roughness'].default_value)
        T = m.node_tree; N, L = T.nodes, T.links
        if not p.inputs['Normal'].is_linked: # the folds and the weave
            g = N.new('ShaderNodeTexCoord'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 7; t.inputs['Detail'].default_value = 3; t.inputs['Distortion'].default_value = 1.2; L.new(g.outputs['UV'], t.inputs[0]); u = N.new('ShaderNodeBump'); u.inputs[0].default_value = .28; u.inputs[1].default_value = .012; L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], p.inputs['Normal'])
GREY = (.42, .40, .38)
def older(m, p, a, group):
    people(m, p, a, group); n = (a['name'] or '').lower()
    if group == 'dad' and n == 'groom':
        for l in list(p.inputs['Base Color'].links): m.node_tree.links.remove(l)
        p.inputs['Base Color'].default_value = (.24, .235, .23, 1)
    elif group == 'dad' and ('hair' in n or 'moustache' in n or 'brows' in n):
        for l in list(p.inputs['Base Color'].links): src = l.from_socket; m.node_tree.links.remove(l)
        p.inputs['Base Color'].default_value = (*(GREY if 'brows' not in n else (.2, .19, .18)), 1)
def grown(m, p, a, group):
    people(m, p, a, group); n = (a['name'] or '').lower()
    if group in ('hero', 'solo') and n == 'groom': [m.node_tree.links.remove(l) for l in list(p.inputs['Base Color'].links)]; p.inputs['Base Color'].default_value = (.06, .055, .052, 1)

class Crowd:
    """sixteen people, each one mesh; hundreds of places"""
    def __init__(self, name):
        self.q = Scene(D(name), tweak=people); self.src = []
        for g, objs in self.q.groups.items():
            col = bpy.data.collections.new(name + g)
            for x in objs: bpy.context.scene.collection.objects.unlink(x); col.objects.link(x)
            self.src.append(col)
    def put(self, x, y, z, turn=0, i=None, s=1.0):
        e = bpy.data.objects.new('p', None); e.instance_type = 'COLLECTION'; e.instance_collection = self.src[(R.randrange(16) if i is None else i) % 16]; e.location = b(x, y, z); e.rotation_euler = (0, 0, turn); e.scale = (s,) * 3; bpy.context.scene.collection.objects.link(e); return e
    def frame(self, i): k = i % 118; self.q.frame(k if k < 60 else 118 - k)

def glow(pos, size, color, power, look=None):
    """a lamp that is seen"""
    m = flat('lamp', color, glow=power); x, y, z = pos; w, h = size; box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - .1, z + .1, m)
def mast(x, z, top, power=900, color=(.86, .93, 1), at=(0, 1, 0), lamp=60, s=1.0):
    st = flat('steel', (.12, .13, .15), .5); box(x - .35 * s, x + .35 * s, -2, top, z - .35, z + .35, st); box(x - 3.4 * s, x + 3.4 * s, top - .3 * s, top + 4.3 * s, z - .5, z - .2, st)
    for i in range(5):
        for j in range(3): glow((x + (i * 1.35 - 2.7) * s, top + (.6 + j * 1.4) * s, z), (.98 * s, .98 * s), color, lamp)
    area((x, top + 2, z + .5), at, 5, power * 100, color, 60)

class Smoke:
    """slow red smoke: soft cards of moving noise, thin in front, thick behind"""
    def __init__(self): self.t = []
    def card(self, x, y, z, w, h, color, dens=.5, speed=.12, glow=1.0):
        me = bpy.data.meshes.new('s'); me.from_pydata([tuple(b(x + a * w / 2, y + c * h / 2, z)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
        m = bpy.data.materials.new('smoke'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); g = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 2.6; n.inputs['Detail'].default_value = 7; n.inputs['Roughness'].default_value = .58; n.inputs['Distortion'].default_value = .7; L.new(g.outputs['UV'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); mp.inputs[1].default_value = (R.random() * 9, 0, R.random() * 9); mp.inputs[3].default_value = (1, h / w, 1)
        sp = N.new('ShaderNodeMapping'); sp.inputs[1].default_value = (-1, -1, 0); sp.inputs[3].default_value = (2, 2, 0); gr = N.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; L.new(g.outputs['UV'], sp.inputs[0]); L.new(sp.outputs[0], gr.inputs[0])
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .42; r.inputs[2].default_value = .78; L.new(n.outputs[0], r.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(r.outputs[0], q.inputs[0]); L.new(gr.outputs[0], q.inputs[1]); d = N.new('ShaderNodeMath'); d.operation = 'MULTIPLY'; d.inputs[1].default_value = dens * 1.7; d.use_clamp = True; L.new(q.outputs[0], d.inputs[0])
        e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = glow; t = N.new('ShaderNodeBsdfTransparent'); x_ = N.new('ShaderNodeMixShader'); L.new(d.outputs[0], x_.inputs[0]); L.new(t.outputs[0], x_.inputs[1]); L.new(e.outputs[0], x_.inputs[2]); u = N.new('ShaderNodeOutputMaterial'); L.new(x_.outputs[0], u.inputs[0])
        me.materials.append(m); ob = bpy.data.objects.new('s', me); ob.visible_shadow = False; ob.visible_diffuse = ob.visible_glossy = False; bpy.context.scene.collection.objects.link(ob); self.t.append((mp, n, speed, mp.inputs[1].default_value[0], R.random() * 9))
    def frame(self, i):
        for mp, n, v, x0, w0 in self.t: mp.inputs[1].default_value[0] = x0 + i / 30 * v * .35; mp.inputs[1].default_value[1] = -i / 30 * v; n.inputs['W'].default_value = w0 + i / 30 * v * .9

class Flares:
    def __init__(self): self.l = []
    def put(self, x, y, z, power=500):
        m = flat('fl', (1, .16, .08), glow=140); me = bpy.data.meshes.new('f'); import bmesh; q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=2, radius=.055); q.to_mesh(me); me.materials.append(m); ob = bpy.data.objects.new('f', me); ob.location = b(x, y, z); bpy.context.scene.collection.objects.link(ob)
        L = bpy.data.lights.new('f', 'POINT'); L.color = (1, .12, .06); L.shadow_soft_size = .16; k = bpy.data.objects.new('f', L); k.location = b(x, y + .05, z + .12); bpy.context.scene.collection.objects.link(k); self.l.append((L, power, R.random() * 9, m))
    def frame(self, i):
        for L, p, s, m in self.l: k = .8 + .22 * math.sin(i * .9 + s) + .18 * math.sin(i * 2.3 + s * 3); L.energy = p * k

class Confetti:
    def __init__(self, n, box_, colors):
        self.p = []; ms = [flat('cf', c, .6) for c in colors]
        for i in range(n):
            me = bpy.data.meshes.new('c'); w, h = R.uniform(.012, .022), R.uniform(.02, .035); me.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)]); me.materials.append(ms[i % len(ms)]); ob = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(ob); self.p.append((ob, [R.uniform(*box_[k]) for k in range(3)], [R.random() * 6.3 for _ in range(3)], R.uniform(.35, .7)))
        self.b = box_
    def frame(self, i):
        t = i / 30; lo, hi = self.b[1]
        for ob, (x, y, z), a, v in self.p: yy = lo + (y - lo - v * t) % (hi - lo); ob.location = b(x + .12 * math.sin(t * 2 + a[0]), yy, z + .08 * math.sin(t * 1.7 + a[1])); ob.rotation_euler = (a[0] + t * 5, a[1] + t * 3.4, a[2] + t * 4)

class Flag:
    """a big cloth on a pole, the club's two colours, swept from side to side"""
    def __init__(self, x, y, z, w=2.6, h=1.7, bands=((.55, .01, .03), (.86, .84, .79)), seed=0, kind='v'):
        self.c = (x, y, z, w, h, seed); self.nx, self.ny = 36, 22; self.me = bpy.data.meshes.new('flag'); X, Y = self.nx, self.ny
        self.me.from_pydata([(0, 0, 0)] * (X * Y), [], [(j * X + i, j * X + i + 1, (j + 1) * X + i + 1, (j + 1) * X + i) for j in range(Y - 1) for i in range(X - 1)]); ms = [flat('fg', c, .85) for c in bands]
        for m in ms: m.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0; self.me.materials.append(m)
        self.me.polygons.foreach_set('material_index', [int((i / (X - 1) if kind == 'v' else j / (Y - 1)) * (3 if len(bands) == 2 else 1)) % len(bands) for j in range(Y - 1) for i in range(X - 1)]); self.me.polygons.foreach_set('use_smooth', [True] * len(self.me.polygons)); o_ = bpy.data.objects.new('flag', self.me); bpy.context.scene.collection.objects.link(o_); self.pole = box(-.02, .02, -2.2, h * .55, -.02, .02, flat('pole', (.5, .4, .28), .6)); self.frame(0)
    def frame(self, i):
        x, y, z, w, h, s = self.c; t = i / 30; sw = math.sin(t * 2.1 + s) * .5; X, Y = self.nx, self.ny; u, v = np.meshgrid(np.linspace(0, 1, X), np.linspace(0, 1, Y)); wave = np.sin(u * 7 - t * 8 + s + v * 1.3) * .16 * u + np.sin(u * 13 - t * 11 + v * 3) * .04 * u; px = u * w * (.94 - .06 * abs(sw)); py = (v - .5) * h - u * .28 * w * (.4 + .3 * math.sin(t * 2.1 + s + 1)) * u + wave * .3; pz = wave * 1.6
        c, k = math.cos(sw), math.sin(sw); gx, gy = px * c - py * k, px * k + py * c; co = np.stack([x + gx, -(z + pz), y + gy], 2).reshape(-1, 3); self.me.vertices.foreach_set('co', co.astype(np.float32).ravel()); self.me.update(); self.pole.location = b(x, y, z); self.pole.rotation_euler = (0, -sw, 0)

def terrace(rows, m, w=16, z0=-.75, rise=.38, run=.78):
    for i in range(rows): box(-w, w, -.6, i * rise, z0 - i * run, z0 - (i + 1) * run - .02, m)
def fill(C, rows, w, gap=.52, z0=-1.05, rise=.38, run=.78, y0=0.0, hole=None, every=1.0):
    for r in range(rows):
        x = -w + R.random() * gap
        while x < w:
            if not (hole and hole(x, r)) and R.random() < every: C.put(x + R.uniform(-.06, .06), y0 + r * rise, z0 - r * run + R.uniform(-.08, .08), R.uniform(-.22, .22))
            x += gap * R.uniform(.9, 1.15)

live = []; cam = None
BARE = os.environ.get('BARE'); INK = dict(card=(.5, .022, .022), card2=(.62, .03, .03), bands=((.55, .01, .03), (.86, .84, .79)), paper=(.62, .02, .04), back=(1, .25, .15))
def derby(folder, crowd, tweak, sky, mode):
    global cam
    Q = Scene(D(folder), tweak=tweak); C = None if BARE else Crowd(crowd); con = flat('con', (.30, .28, .26), noise=.35); world(sky, 1)
    box(-9, 9, -.3, 0, -.8, 3, con); terrace(14, con)
    if C: fill(C, 14, 7.5)
    for s in (-1, 1) if C else (): # who stands beside them, half out of the frame
        C.put(s * 1.02, 0, -.12, -s * .1, 1 if s > 0 else 4); C.put(s * 1.62, 0, -.3, 0, 8 if s > 0 else 10)
    F = Flares(); K = Smoke(); live.extend([x for x in (Q, C, F, K) if x])
    mast(-3.7, -19, 9.4, 46, lamp=34, s=.42); mast(4.1, -19, 9.9, 46, lamp=34, s=.42)
    K.card(0, 5.2, -9, 22, 9, INK['card'], .95, .1, .5); K.card(-1.2, 6.4, -8, 15, 6, INK['card2'], .8, .12, .55); K.card(-3, 4, -5.5, 11, 6, INK['card2'], .5, .14, .35); K.card(3.4, 3.4, -4, 9, 5, INK['card'], .34, .17, .3)
    F.put(-1.55, 3.02, -3.2, 60); F.put(1.75, 3.62, -4.7, 80); F.put(-2.7, 4.5, -6.9, 90); F.put(.55, 4.85, -7.7, 80); F.put(3.1, 5.3, -8.6, 80)
    area((2.1, 3.3, 3.2), (0, 1.4, 0), 1.1, 62, (1, .87, .72)); area((-3.4, 2.4, 1.6), (0, 1.3, 0), 1.6, 26, INK['back']); area((0, 4.6, -2.3), (0, 1.5, 0), 1.6, 120, (.74, .86, 1))
    live.append(Flag(-3.6, 4.1, -4.2, 2.9, 1.9, bands=INK['bands'], seed=1)); live.append(Flag(2.1, 5.0, -6.2, 3.1, 2.0, bands=INK['bands'], seed=3.1, kind='h')); live.append(Confetti(240, ((-2.6, 2.6), (-.2, 4.4), (-2.6, .7)), ((.8, .78, .74), INK['paper'])))
    if mode == 'pair':
        def cam_(i, n): u = ease(i / n); camera((.16 - .14 * u, 1.3 + .04 * u, 2.95 - .6 * u), (-.05, 1.62 + .02 * u, 0), 41, 2.0, 2.9 - .6 * u)
    elif mode == 'solo':
        def cam_(i, n): u = ease(i / n); camera((-.35 + .3 * u, 1.34 + .06 * u, 2.5 - .5 * u), (0, 1.66, 0), 41, 2.0, 2.45 - .5 * u)
    else:
        def cam_(i, n): u = ease(i / n); camera((.45 - .5 * u, 1.45 + .1 * u, 3.5 - .55 * u), (0, 1.92, 0), 44, 2.0, 3.45 - .55 * u)
    cam = cam_
def hall():
    """Ussishkin: the hall full, then its lamps go one after the other over a single bouncing ball, and the hall comes back"""
    global cam
    def wood(m, p, a, group):
        n = (a.get('path') or '')
    SCREEN = ('hall-turning-ads',)
    H = Scene.__new__(Scene); src = json.load(open(os.path.join(D('hall'), 'geo.json')))
    def tweak(m, p, a, group):
        p.inputs['Roughness'].default_value = .62
    H.__init__(D('hall'), lit=True, tweak=tweak, skip=lambda m: False)
    me = src['meshes']; seats = next(m for m in me if m['inst'] and 1000 < m['inst'][1] // 16 < 1900 and m['n'] == 180); I = H.f(seats['inst']).reshape(-1, 4, 4)
    pads = [(*(float(v) for v in q[3, :3]), math.atan2(float(q[2, 0]), float(q[2, 2]))) for q in I]
    lamps = next(m for m in me if m['inst'] and m['n'] == 148); L4 = H.f(lamps['inst']).reshape(-1, 4, 4); LC = H.f(lamps['ic']).reshape(-1, 3); at = [tuple(map(float, q[3, :3])) for q, c in zip(L4, LC) if c[0] > .8]
    floor = [x for x in H.objs if x['path'].endswith('hall-bowl-ussishkin//') and abs(x.dimensions.x - 32) < 1.5]
    for x in floor:
        for s in x.data.materials: q = s.node_tree.nodes['Principled BSDF']; q.inputs['Roughness'].default_value = .2; q.inputs['Coat Weight'].default_value = .35; q.inputs['Coat Roughness'].default_value = .09
    C = Crowd('crowd00'); who = []
    for x, y, z, turn in pads:
        if R.random() < .05 or (z > 11.4 and math.hypot(x - 4.2, z - 14.8) < 2.1): continue # (the lens stands among them)
        who.append(C.put(x + math.sin(turn) * .24, y - .62, z + math.cos(turn) * .24, turn + R.uniform(-.2, .2)))
    print('seats', len(pads), 'lamps', len(at), 'floor', len(floor), flush=True)
    spots = []
    for k, (x, y, z) in enumerate(at):
        l = bpy.data.lights.new('sp', 'SPOT'); l.spot_size = math.radians(128); l.spot_blend = .7; l.color = (1, .9, .74); l.shadow_soft_size = .16; q = bpy.data.objects.new('sp', l); q.location = b(x, y - .32, z); bpy.context.scene.collection.objects.link(q)
        m = flat('bulb', (1, .88, .66), glow=30); import bmesh; g = bmesh.new(); bmesh.ops.create_icosphere(g, subdivisions=2, radius=.15); mm = bpy.data.meshes.new('b'); g.to_mesh(mm); mm.materials.append(m); u = bpy.data.objects.new('b', mm); u.location = b(x, y - .26, z); bpy.context.scene.collection.objects.link(u); u.visible_shadow = False
        spots.append((l, m, (x, y, z)))
    up = area((0, 4.2, 0), (0, 10, 0), 16, 1, (1, .8, .6), 180); up.visible_glossy = False
    ball = (0.0, 5.2); order = sorted(range(len(spots)), key=lambda k: -math.hypot(spots[k][2][0] - ball[0], spots[k][2][2] - ball[1])); key = bpy.data.lights.new('key', 'SPOT'); key.spot_size = math.radians(30); key.spot_blend = .8; key.color = (1, .9, .75); key.shadow_soft_size = .1; ko = bpy.data.objects.new('key', key); ko.location = b(ball[0], 8.6, ball[1]); bpy.context.scene.collection.objects.link(ko)
    import bmesh; g = bmesh.new(); bmesh.ops.create_uvsphere(g, u_segments=48, v_segments=32, radius=.121); mm = bpy.data.meshes.new('ball'); g.to_mesh(mm); mm.polygons.foreach_set('use_smooth', [True] * len(mm.polygons)); m = flat('ball', (.62, .19, .045), .55, noise=.12); mm.materials.append(m); mm.materials.append(flat('seam', (.02, .015, .012), .7)); bo = bpy.data.objects.new('ball', mm); bpy.context.scene.collection.objects.link(bo)
    for axis in range(3):
        w = bpy.data.meshes.new('seam'); g = bmesh.new(); N = 72; r0 = .1215
        vs = [[g.verts.new(tuple(np.roll([ (r0 + .0016 * math.cos(q / 6 * 6.283)) * math.cos(k / N * 6.283), (r0 + .0016 * math.cos(q / 6 * 6.283)) * math.sin(k / N * 6.283), .0026 * math.sin(q / 6 * 6.283)], axis))) for q in range(6)] for k in range(N)]
        for k in range(N):
            for q in range(6): g.faces.new((vs[k][q], vs[(k + 1) % N][q], vs[(k + 1) % N][(q + 1) % 6], vs[k][(q + 1) % 6]))
        g.to_mesh(w); w.materials.append(mm.materials[1]); x = bpy.data.objects.new('seam', w); x.parent = bo; bpy.context.scene.collection.objects.link(x)
    FULL, OFF, BACK = 60, 135, 195; per = 20 # the ball: a bounce every twenty frames
    class Show:
        def frame(self, i):
            bpy.data.scenes[0].world.node_tree.nodes['Background'].inputs[1].default_value = 1
            dark = FULL <= i < OFF; t = i - FULL
            for x in who: x.hide_render = FULL + 34 <= i < OFF
            for n, k in enumerate(order):
                l, m, p = spots[k]; on = 1.0
                if dark: off = 4 + n * 3.1; on = 1.0 if t < off else (.35 if t < off + 1 else 0)
                if i >= OFF: on = min(1, max(0, (i - OFF - (len(order) - n) * .35 + 1) / 2))
                l.energy = 5200 * on; m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .03 + 26 * on
            up.data.energy = 1500 * sum(s[0].energy for s in spots) / (5200 * len(spots))
            key.energy = 5200 if dark else 0; world((.05, .065, .1), 1.6 if not dark else max(.35, 1.6 - t * .06))
            u = ((i - FULL) % per) / per; h = 1.15 * 4 * u * (1 - u); bo.location = b(ball[0], .121 + h, ball[1]); bo.rotation_euler = (.5 + i * .11, .3 + i * .04, i * .02); bo.hide_render = i < FULL
            for x in bo.children: x.hide_render = bo.hide_render
    live.extend([H, C, Show()])
    def cam_(i, n):
        if i < FULL: u = i / FULL; camera((4.6 - .5 * u, 4.55 + .3 * u, 15.3 - .8 * u), (-1.2, 4.3, -3), 27, 5.6, 14)
        else: u = (i - FULL) / (BACK - FULL); camera((ball[0] + .9 - .25 * u, .62 + .06 * u, ball[1] + 3.3 - .5 * u), (ball[0] - .15, 1.75, ball[1] - 3), 27, 2.8, 3.35 - .5 * u)
    # the tour of the hall: along the boards, under the basket, up over the stand
    ROADS = {'floor': (((-9.5, .38, 5.5), (0, 1.3, -2), 24), ((5.5, .55, 6.4), (-1.5, 2.6, -7), 24)), 'hoop': (((10.2, 1.1, 1.6), (14.6, 3.0, 0), 26), ((7.2, 2.7, -1.8), (14.6, 3.2, 0), 26)), 'over': (((-13.5, 6.6, 11.5), (0, .6, -2), 22), ((4.5, 7.4, 13.2), (0, 1.2, -4), 24)), 'faces': (((-7.2, 2.0, -5.2), (-4.9, 2.7, -11), 32), ((-4.0, 2.15, -5.0), (-2.4, 2.8, -11), 32))}
    if o.road:
        (p0, l0, f0), (p1, l1, f1) = ROADS[o.road]
        def road_(i, n): u = i / 59; u = u * .8 + .2 * ease(u); m = lambda a, c: tuple(q + (w - q) * u for q, w in zip(a, c)); camera(m(p0, p1), m(l0, l1), f0 + (f1 - f0) * u, 5.6, 9)
        cam_ = road_
    cam = cam_
S.cycles.use_light_tree = o.shot.startswith('air') or o.shot in ('pdive', 'pring', 'pring80', 'pend', 'pacro')  # the stands: the same picture a fifth faster without it
if o.shot.startswith('air'):
    from air import FLY, town, fly
    N_, W_, C_, NT, SE, P_ = FLY[o.shot]; town(D(W_), (lambda: Crowd(C_)) if C_ != '0' else None, 'old' if W_ == 'strold' else 'new', NT); cam = lambda i, n: fly(i, n + 1, P_, SE)
elif o.shot in ('p1986', 'p2014', 'p2022', 'p2027'):
    INK.update(card=(.02, .30, .10), card2=(.03, .38, .13), bands=((.012, .19, .07), (.86, .84, .79)), paper=(.02, .3, .1), back=(.2, 1, .45)); derby(o.shot, 'pcrowd80' if o.shot == 'p1986' else 'pcrowd', {'p1986': people, 'p2014': older}.get(o.shot, grown), (.012, .017, .038), {'p2022': 'solo', 'p2027': 'kid'}.get(o.shot, 'pair'))
elif o.shot[0] == 'p':
    import pao; cam = pao.shoot(o, D, Crowd, Flares, Smoke, Flag, live)
elif o.shot == 'hall': hall()
elif o.shot == 'h1994': derby('h1994', 'crowd90', people, (.012, .018, .045), 'pair')
elif o.shot == 'h2010': derby('h2010', 'crowd00', older, (.010, .014, .035), 'pair')
elif o.shot == 's2026': derby('s2026', 'crowd20', grown, (.012, .016, .04), 'solo')
elif o.shot == 'h2026': derby('h2026', 'crowd20', grown, (.012, .016, .04), 'kid')
n = {'h1994': 111, 'h2010': 141, 'h2026': 126, 's2026': 81, 'hall': 195, 'airold': 90, 'airnew': 90, 'airtlv': 60, 'airend': 135, 'p1986': 111, 'p2014': 111, 'p2022': 111, 'p2027': 126, 'pin': 150, 'pold': 90, 'pover': 120, 'pdive': 180, 'pring': 150, 'pring80': 120, 'pend': 150, 'pacro': 150, 'pmavro': 48, 'psunny': 48}[o.shot]
for i in range(o.a, (o.b or n), o.step):
    f = os.path.join(o.out, f"{o.shot}{'w' if o.wide else ''}{o.road}-{i:04d}.png")
    if os.path.exists(f): continue
    t = time.time(); [x.frame(i) for x in live]; cam(i, n - 1); S.render.filepath = f; bpy.ops.render.render(write_still=True); print('frame', i, round(time.time() - t, 1), flush=True)
