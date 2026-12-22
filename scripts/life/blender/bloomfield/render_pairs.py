"""blender -b --factory-startup -t 3 -P render_pairs.py -- <out> [--trim <dir>] [--samples 24] [--photos <dir>]
The model from the photographs' own cameras (cameras.json), and, where the photographs are at hand, each beside its photograph."""
import sys, json, math, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bpy, numpy as np
from mathutils import Matrix, Vector
import bowl
argv = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(argv[0]); out.mkdir(parents=True, exist_ok=True)
arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 3
S.cycles.samples = int(arg('--samples', 16)); S.cycles.max_bounces = 3; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'
B = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
trim = arg('--trim')


def img(p, data=False):
    i = bpy.data.images.load(str(p)); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i


def material(name, col=(1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .85; b.inputs['Base Color'].default_value = (*col, 1)
    if name in ('cut', 'mesh', 'day'):
        t = N.new('ShaderNodeTexImage'); t.image = img(pathlib.Path(trim) / f'{"cutout" if name == "cut" else name}.png'); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(t.outputs[0], mx.inputs[6]); L.new(a.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color']); L.new(t.outputs[1], b.inputs['Alpha'])
    if name in ('trim', 'lamp'):
        a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; src = a.outputs[0]
        if trim and name == 'trim':
            t = N.new('ShaderNodeTexImage'); t.image = img(pathlib.Path(trim) / 'trim-color.png'); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(t.outputs[0], mx.inputs[6]); L.new(src, mx.inputs[7]); src = mx.outputs[2]
            n = N.new('ShaderNodeTexImage'); n.image = img(pathlib.Path(trim) / 'trim-normal.png', True); nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'UV'; L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], b.inputs['Normal'])
        L.new(src, b.inputs['Base Color'])
    return m


def obj(name, P, F, mat, U=None, C=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in B(np.asarray(P, float))], [], [tuple(f) for f in F]); me.materials.append(mat)
    if U is not None: uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.asarray(U, 'f4')[np.asarray(F).ravel()].ravel())
    if C is not None: c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel())
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o


ERA = arg('--era', 'seats'); G = bowl.Ground(era=ERA); EYE = arg('--eye'); M = bowl.build(G, ERA, outside=EYE not in ('family', 'ultras')); MAT = {k: material(k) for k in ('trim', 'lamp') + (('cut', 'mesh', 'day') if trim else ())}; STREET = EYE in ('street', 'gate7', 'terrace', 'gate7-day', 'gate7-front')
PAINT = {'doors': (.30, .026, .022), 'rails': (.42, .085, .055) if arg('--rails', 'red') == 'red' else (.62, .60, .56)}                 # the runtime paints these two by the story's year
if arg('--doors') == 'orange': PAINT['doors'] = (.52, .13, .025)
import under
M.layer = 'x.rails'; [under.rail_model(M, arg('--rails', 'red'), at=ab) for ab in M.rails if STREET]
if '--day' in argv and trim:                                      # what the day puts there; the barrow and the tub stood where the game stands them
    import life
    D_ = bowl.Mesh(); life.inside(D_, bowl.Ground(era='terrace')); L_ = life.street(D_, G.l, under.U['gates'])
    for k, q in D_.q.items():
        z = k[0].split('.')[0]
        if (EYE in ('family', 'ultras') and z in ('gate', 'cart', 'tub', 'family' if EYE == 'ultras' else 'ultras')) or (EYE not in ('family', 'ultras') and z in ('family', 'ultras')): continue
        spots = L_['put'].get(z)
        if spots is None: M.q[('day' + k[0], k[1])] = q; continue
        for x, zz, ry in spots:
            c, s_ = math.cos(ry), math.sin(ry); T_ = lambda p: np.array([x + p[0] * c + p[2] * s_, p[1] + .03, zz - p[0] * s_ + p[2] * c]); R_ = lambda n: np.array([n[0] * c + n[2] * s_, n[1], -n[0] * s_ + n[2] * c]); M.q.setdefault(('day' + k[0], k[1]), []).extend([([T_(p) for p in a], b, c_, None if n is None else [R_(v) for v in n]) for a, b, c_, n in q])
for key in M.q:
    if key[1] not in MAT: continue                             # the photographs' years: seats, no crush barriers
    if key[0].split('.')[0] in {None: ('own-family', 'own-ultras'), 'gate7-day': ('own-family', 'own-ultras'), 'gate7-front': ('own-family', 'own-ultras'), 'street': ('own-family', 'own-ultras'), 'gate7': ('own-family', 'own-ultras'), 'terrace': ('own-family', 'own-ultras'), 'family': ('east', 'canopy', 'own-ultras'), 'ultras': ('north', 'own-family')}[EYE]: continue
    if ERA == 'terrace' and key[0].startswith('roof') and '--roof' not in argv: continue
    P, U, C, I, _ = M.arrays(key); k = key[0].split('.')[1]; C = C * PAINT[k] if k in PAINT else C; obj(key[0], P, I.reshape(-1, 6)[:, [0, 1, 2, 5]], MAT[key[1]], U, C)
print('TRIS', sum(M.tris().values()), flush=True)
# the grass and its lines, the ground round it, a few plain stand-ins for the streets: only what the comparison needs
def flat(name, x0, x1, z0, z1, y, col): obj(name, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 3, 2, 1)], material(name, col))
flat('asphalt', -400, 400, -400, 400, -.03, (.16, .165, .18)); flat('grass', -38, 38, -56.5, 56.5, .03, (.040, .115, .020))
sv = [z for z in np.linspace(-52.5, 52.5, 19)]; V, F = [], []                                  # the mower's stripes run across, as in the photograph from the east
for a, b in list(zip(sv, sv[1:]))[::2]: i = len(V); V += [(-37.9, .036, a), (37.9, .036, a), (37.9, .036, b), (-37.9, .036, b)]; F.append((i, i + 3, i + 2, i + 1))
obj('stripes', V, F, material('stripes', (.058, .155, .028)))
w = [(0, -52.5, 68, .12), (0, 52.5, 68, .12), (-34, 0, .12, 105), (34, 0, .12, 105), (0, 0, 68, .12)]
for s in (-1, 1): z = s * 52.5; w += [(0, z - s * 16.5, 40.3, .12), (0, z - s * 5.5, 18.3, .12)] + [(e * 20.15, z - s * 8.25, .12, 16.5) for e in (-1, 1)] + [(e * 9.16, z - s * 2.75, .12, 5.5) for e in (-1, 1)]
V, F = [], []
for x, z, sx, sz in w: i = len(V); V += [(x - sx / 2, .05, z - sz / 2), (x + sx / 2, .05, z - sz / 2), (x + sx / 2, .05, z + sz / 2), (x - sx / 2, .05, z + sz / 2)]; F.append((i, i + 3, i + 2, i + 1))
for k in range(48):
    a, b = k * math.pi / 24, (k + 1) * math.pi / 24; i = len(V); V += [(9.09 * math.cos(a), .05, 9.09 * math.sin(a)), (9.21 * math.cos(a), .05, 9.21 * math.sin(a)), (9.21 * math.cos(b), .05, 9.21 * math.sin(b)), (9.09 * math.cos(b), .05, 9.09 * math.sin(b))]; F.append((i, i + 3, i + 2, i + 1))
for s in (-1, 1):                                                                             # the penalty arcs, the goals
    for k in range(14):
        c = math.radians(53.1); a, b = -c + 2 * c * k / 14, -c + 2 * c * (k + 1) / 14; i = len(V); f = lambda r, t: (r * math.sin(t), .05, s * (41.5 - r * math.cos(t))); V += [f(9.09, a), f(9.21, a), f(9.21, b), f(9.09, b)]; F.append((i, i + 1, i + 2, i + 3) if s < 0 else (i, i + 3, i + 2, i + 1))
gm = bowl.Mesh(); gm.layer = 'goal'
for s in (-1, 1):
    z, k = s * 52.5, s * 2.0
    for x in (-3.72, 3.72): gm.bar((x, 0, z), (x, 2.5, z), .12, (.9, .9, .9)); gm.bar((x, 2.44, z), (x, 2.3, z + k * .5), .05, (.8, .8, .8)); gm.bar((x, 2.3, z + k * .5), (x, 0, z + k), .05, (.8, .8, .8))
    gm.bar((-3.72, 2.5, z), (3.72, 2.5, z), .12, (.9, .9, .9))
    for i in range(38): x = -3.7 + i * .2; gm.bar((x, 2.3, z + k * .5), (x, 0, z + k), .012, (.7, .7, .7)); gm.bar((x, 2.44, z), (x, 2.3, z + k * .5), .012, (.7, .7, .7))
    for i in range(12): t = i / 12; gm.bar((-3.7, 2.3 * (1 - t), z + k * (.5 + .5 * t)), (3.7, 2.3 * (1 - t), z + k * (.5 + .5 * t)), .012, (.7, .7, .7))
P, U, C, I, _ = gm.arrays(('goal', 'trim')); obj('goals', P, I.reshape(-1, 6)[:, [0, 1, 2, 5]], MAT['lamp'], U, C)
obj('lines', V, F, material('lines', (.8, .8, .8)))
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.0; sun.color = (1, .86, .68); sun.angle = math.radians(.6); so = bpy.data.objects.new('sun', sun); S.collection.objects.link(so); sd = json.loads((bowl.HERE / 'cameras.json').read_text()).get('sun', [.86, -.30, -.42]); so.rotation_euler = Vector((sd[0], -sd[2], sd[1])).to_track_quat('-Z', 'Y').to_euler()
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .95, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .75


def shoot(k, c, name):
    import numpy as np
    cy, sy, cp, sp, cr, sr = np.cos(c['yaw']), np.sin(c['yaw']), np.cos(c['pitch']), np.sin(c['pitch']), np.cos(c['roll']), np.sin(c['roll'])
    f = np.array([sy * cp, sp, -cy * cp]); r = np.array([cy, 0, sy]); u = np.cross(r, f); R, U_ = r * cr + u * sr, u * cr - r * sr; b = lambda v: Vector((v[0], -v[2], v[1]))
    cam = bpy.data.cameras.new(k); cam.sensor_width = 36; cam.lens = c['f'] * 36 / 1.06; cam.clip_end = 1500; o = bpy.data.objects.new(k, cam); S.collection.objects.link(o)
    m = Matrix((b(R), b(U_), -b(f))).transposed().to_4x4(); m.translation = b(np.array(c['pos'])); o.matrix_world = m; S.camera = o; W, H = c['size']; big = (round(W * 1.06), round(H * 1.06)); S.render.resolution_x, S.render.resolution_y = big
    S.render.filepath = str(out / f'_{name}.png'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(S.render.filepath); a = np.empty(big[0] * big[1] * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(big[1], big[0], 4)[::-1]
    X, Y = np.meshgrid(np.arange(W) + .5 - W / 2, np.arange(H) + .5 - H / 2); F_ = c['f'] * W; q = r0 = np.hypot(X, Y) / F_                                        # the lens's own slight curve
    for _ in range(12): q = r0 / (1 + c['k1'] * q * q)
    g = q / np.maximum(r0, 1e-9); xi = np.clip((X * g + big[0] / 2).astype(int), 0, big[0] - 1); yi = np.clip((Y * g + big[1] / 2).astype(int), 0, big[1] - 1); res = a[yi, xi]
    n = bpy.data.images.new(name, W, H); n.pixels.foreach_set(res[::-1].astype('f4').ravel()); n.filepath_raw = str(out / f'{name}.png'); n.file_format = 'PNG'; n.save(); (out / f'_{name}.png').unlink()


def eye(which, size):
    """where he stands: on the walkway of his own end, 1.62 m up, a phone held upright"""
    o = bowl.PLAN['own'][which]; h = bowl.GRASS + 1.62; p = (o['at'][0] + 1.5, h, 0) if which == 'family' else (0, h, o['at'][1] - 1.5); d = (-1, -.085, 0) if which == 'family' else (0, -.085, 1)
    cam = bpy.data.cameras.new(which); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(float(arg('--fov', 58))); cam.clip_end = 1500; ob = bpy.data.objects.new(which, cam); S.collection.objects.link(ob); ob.location = (p[0], -p[2], p[1]); ob.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler(); S.camera = ob
    S.render.resolution_x, S.render.resolution_y = size; S.render.filepath = str(out / f'eye-{which}{"-wide" if size[0] > size[1] else ""}.png'); bpy.ops.render.render(write_still=True)


def look(name, p, d, size, f, rise=0):
    cam = bpy.data.cameras.new(name); cam.sensor_width = 36; cam.lens = f * 36; cam.shift_y = rise; cam.clip_end = 1500; ob = bpy.data.objects.new(name, cam); S.collection.objects.link(ob); ob.location = (p[0], -p[2], p[1]); ob.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler(); S.camera = ob
    S.render.resolution_x, S.render.resolution_y = size; S.render.filepath = str(out / f'{name}.png'); bpy.ops.render.render(write_still=True)


sunto = lambda d: setattr(so, 'rotation_euler', Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler())
if STREET:                                                                                   # the owner's street and terrace pictures, from about where they were taken
    P = G.l.pt; s = G.l.near(66, -44); D = G.l.at(s)[4]
    if EYE == 'street': p = P(s, D + 2.6, 1.62); q = P(s + 26, G.l.at(s + 26)[4] + .6, 1.62); sunto((-.80, -.33, .50)); look('street', p, q - p, (1401, 595), .72, .10)
    if EYE == 'gate7':
        g = bowl.PLAN['under']['gates']['7']; s = G.l.near(*g); D = G.l.at(s)[4]; p = P(s - 9.5, D - 4.6, 1.62); q = P(s + 7, D - 7.0, 2.4); sunto((-.62, -.42, .60)); look('gate7', p, q - p, (1400, 788), .78)
    if EYE in ('gate7-day', 'gate7-front'):
        g = bowl.PLAN['under']['gates']['7']; s = G.l.near(*g); D = G.l.at(s)[4]; sunto((-.80, -.40, .42)); front = EYE == 'gate7-front'; p = P(s - (4 if front else 13), D + (13 if front else 4.6), 1.62); q = P(s + (1 if front else 9), D - (4 if front else 1.4), 2.7); look(EYE, p, q - p, (1400, 788), .72)
    if EYE == 'terrace': sunto((.66, -.42, -.62)); look('terrace', (-14, 1.75, 4), (1, .055, -.26), (1400, 788), .78); look('terrace-end', (0, 1.6, -28), (0, .09, -1), (1400, 788), .9)
elif EYE:
    if '--no-tall' not in argv: eye(EYE, (585, 1266))
    if '--wide' in argv: eye(EYE, (1366, 768))
else:
    for k, c in json.loads((bowl.HERE / 'cameras.json').read_text()).items():
        if k in ('south', 'east') and arg('--only', k) == k: shoot(k, c, f'model-from-{k}'); print('SHOT', k, flush=True)
