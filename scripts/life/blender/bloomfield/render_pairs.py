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


G = bowl.Ground(); M = bowl.build(G); MAT = {k: material(k) for k in ('trim', 'lamp')}
for key in M.q:
    if key[0].endswith('barriers'): continue                                                   # the photographs' years: seats, no crush barriers
    P, U, C, I = M.arrays(key); obj(key[0], P, I.reshape(-1, 6)[:, [0, 1, 2, 5]], MAT[key[1]], U, C)
print('TRIS', sum(M.tris().values()), flush=True)
# the grass and its lines, the ground round it, a few plain stand-ins for the streets: only what the comparison needs
def flat(name, x0, x1, z0, z1, y, col): obj(name, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 3, 2, 1)], material(name, col))
flat('asphalt', -400, 400, -400, 400, -.03, (.16, .165, .18)); flat('grass', -38, 38, -56.5, 56.5, .03, (.045, .13, .02))
w = [(0, -52.5, 68, .12), (0, 52.5, 68, .12), (-34, 0, .12, 105), (34, 0, .12, 105), (0, 0, 68, .12)]
for s in (-1, 1): z = s * 52.5; w += [(0, z - s * 16.5, 40.3, .12), (0, z - s * 5.5, 18.3, .12)] + [(e * 20.15, z - s * 8.25, .12, 16.5) for e in (-1, 1)] + [(e * 9.16, z - s * 2.75, .12, 5.5) for e in (-1, 1)]
V, F = [], []
for x, z, sx, sz in w: i = len(V); V += [(x - sx / 2, .05, z - sz / 2), (x + sx / 2, .05, z - sz / 2), (x + sx / 2, .05, z + sz / 2), (x - sx / 2, .05, z + sz / 2)]; F.append((i, i + 3, i + 2, i + 1))
for k in range(48):
    a, b = k * math.pi / 24, (k + 1) * math.pi / 24; i = len(V); V += [(9.09 * math.cos(a), .05, 9.09 * math.sin(a)), (9.21 * math.cos(a), .05, 9.21 * math.sin(a)), (9.21 * math.cos(b), .05, 9.21 * math.sin(b)), (9.09 * math.cos(b), .05, 9.09 * math.sin(b))]; F.append((i, i + 3, i + 2, i + 1))
obj('lines', V, F, material('lines', (.8, .8, .8)))
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.2; sun.color = (1, .86, .68); sun.angle = math.radians(.6); so = bpy.data.objects.new('sun', sun); S.collection.objects.link(so); sd = json.loads((bowl.HERE / 'cameras.json').read_text()).get('sun', [.86, -.30, -.42]); so.rotation_euler = Vector((sd[0], -sd[2], sd[1])).to_track_quat('-Z', 'Y').to_euler()
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .95, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .55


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


for k, c in json.loads((bowl.HERE / 'cameras.json').read_text()).items():
    if k in ('south', 'east') and arg('--only', k) == k: shoot(k, c, f'model-from-{k}'); print('SHOT', k, flush=True)
