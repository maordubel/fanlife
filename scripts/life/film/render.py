"""LIFE · the film kit: python render.py <shot> <dump folder> <out folder> [--from a --to b --step n --scale 50 --samples 48]. One PNG a frame."""
import sys, os, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random
A = argparse.ArgumentParser(); A.add_argument('shot'); A.add_argument('dump'); A.add_argument('out'); A.add_argument('--from', dest='a', type=int, default=0); A.add_argument('--to', dest='b', type=int, default=0); A.add_argument('--step', type=int, default=1); A.add_argument('--scale', type=int, default=100); A.add_argument('--samples', type=int, default=48); o = A.parse_args()
S = reset(samples=o.samples, scale=o.scale); D = lambda n: os.path.join(o.dump, n)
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
def mast(x, z, top, power=900, color=(.86, .93, 1), at=(0, 1, 0), lamp=60):
    st = flat('steel', (.12, .13, .15), .5); box(x - .35, x + .35, -2, top, z - .35, z + .35, st); box(x - 3.4, x + 3.4, top - .3, top + 4.3, z - .5, z - .2, st)
    for i in range(5):
        for j in range(3): glow((x - 2.7 + i * 1.35, top + .6 + j * 1.4, z), (1.05, 1.05), color, lamp)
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
BARE = os.environ.get('BARE')
def derby(folder, crowd, tweak, sky, mode):
    global cam
    Q = Scene(D(folder), tweak=tweak); C = None if BARE else Crowd(crowd); con = flat('con', (.30, .28, .26), noise=.35); world(sky, 1)
    box(-9, 9, -.3, 0, -.8, 3, con); terrace(14, con)
    if C: fill(C, 14, 7.5)
    for s in (-1, 1) if C else (): # who stands beside them, half out of the frame
        C.put(s * 1.02, 0, -.12, -s * .1, 1 if s > 0 else 4); C.put(s * 1.62, 0, -.3, 0, 8 if s > 0 else 10)
    F = Flares(); K = Smoke(); live.extend([x for x in (Q, C, F, K) if x])
    mast(-6.5, -17, 9.5, 90, lamp=22); mast(6.8, -17, 9.5, 90, lamp=22)
    K.card(0, 5.2, -9, 22, 9, (.42, .02, .025), .8, .1, .35); K.card(-3, 4, -5.5, 11, 6, (.6, .035, .03), .5, .14, .35); K.card(3.4, 3.4, -4, 9, 5, (.5, .03, .03), .34, .17, .3)
    F.put(-2.3, 2.95, -3.2, 75); F.put(2.6, 3.5, -4.6, 95); F.put(-3.4, 4.1, -6.6, 95); F.put(1.1, 4.5, -7.6, 80)
    area((2.1, 3.3, 3.2), (0, 1.4, 0), 1.1, 62, (1, .87, .72)); area((-3.4, 2.4, 1.6), (0, 1.3, 0), 1.6, 26, (1, .25, .15)); area((0, 4.6, -2.3), (0, 1.5, 0), 1.6, 120, (.74, .86, 1))
    live.append(Flag(-3.6, 4.1, -4.2, 2.9, 1.9, seed=1)); live.append(Flag(2.1, 5.0, -6.2, 3.1, 2.0, seed=3.1, kind='h')); live.append(Confetti(240, ((-2.6, 2.6), (-.2, 4.4), (-2.6, 1.6)), ((.8, .78, .74), (.62, .02, .04))))
    if mode == 'pair':
        def cam_(i, n): u = ease(i / n); camera((.16 - .14 * u, 1.3 + .04 * u, 2.95 - .6 * u), (-.05, 1.62 + .02 * u, 0), 41, 2.0, 2.9 - .6 * u)
    elif mode == 'solo':
        def cam_(i, n): u = ease(i / n); camera((-.35 + .3 * u, 1.34 + .06 * u, 2.5 - .5 * u), (0, 1.66, 0), 41, 2.0, 2.45 - .5 * u)
    else:
        def cam_(i, n): u = ease(i / n); camera((.45 - .5 * u, 1.45 + .1 * u, 3.5 - .55 * u), (0, 1.92, 0), 44, 2.0, 3.45 - .55 * u)
    cam = cam_
if o.shot == 'h1994': derby('h1994', 'crowd90', people, (.012, .018, .045), 'pair')
elif o.shot == 'h2010': derby('h2010', 'crowd00', older, (.010, .014, .035), 'pair')
elif o.shot == 's2026': derby('s2026', 'crowd20', grown, (.012, .016, .04), 'solo')
elif o.shot == 'h2026': derby('h2026', 'crowd20', grown, (.012, .016, .04), 'kid')
n = {'h1994': 111, 'h2010': 141, 'h2026': 126, 's2026': 81}[o.shot]
for i in range(o.a, (o.b or n), o.step):
    f = os.path.join(o.out, f'{o.shot}-{i:04d}.png')
    if os.path.exists(f): continue
    t = time.time(); [x.frame(i) for x in live]; cam(i, n - 1); S.render.filepath = f; bpy.ops.render.render(write_still=True); print('frame', i, round(time.time() - t, 1), flush=True)
