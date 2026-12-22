"""LIFE · studio: finished vehicles in street light: asphalt, a kerb, worn plaster, a low warm sun and an open sky.
  blender -b --factory-startup -P street.py -- <vehicles.json> <view> [--ids a,b] [--px 1600] [--spp 64] [--lod 0]
Views: line (the fleet parked in two rows), close (the first of --ids as allenbyShops shows its car), one (a single car, three sides)."""
import json, math, os, random, sys
import bpy
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]; V = json.load(open(A[0]))['vehicles']; VIEW = A[1]; opt = lambda k, d: A[A.index(k) + 1] if k in A else d
OUT, SRC = os.environ['OUT'], os.environ.get('SRC', ''); ids = opt('--ids', ','.join(v['id'] for v in V)).split(','); LOD = opt('--lod', '0'); PXW, SPP = int(opt('--px', '1600')), int(opt('--spp', '64'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = random.Random(7)


def tex(t, f, data=False):
    n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f, check_existing=True)
    if data: n.image.colorspace_settings.name = 'Non-Color'
    return n


def carmat(i, paint, lens='#7e2a22'):
    lin = lambda h: tuple((int(h[k:k + 2], 16) / 255) ** 2.2 for k in (1, 3, 5)) + (1,)
    m = bpy.data.materials.new(i); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; L = t.links.new
    a, o, n = (tex(t, f'{OUT}/{i}-{k}.png', k != 'albedo') for k in ('albedo', 'orm', 'normal')); a.image.alpha_mode = 'CHANNEL_PACKED'
    s = t.nodes.new('ShaderNodeSeparateColor'); L(o.outputs[0], s.inputs[0]); inv = t.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L(a.outputs[1], inv.inputs[1])
    c = a.outputs[0]
    for f, h in ((s.outputs[0], paint), (inv.outputs[0], lens)):
        x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; L(f, x.inputs[0]); L(c, x.inputs[6]); x.inputs[7].default_value = lin(h); c = x.outputs[2]
    L(c, b.inputs['Base Color']); L(s.outputs[1], b.inputs['Roughness']); L(s.outputs[2], b.inputs['Metallic'])
    k = t.nodes.new('ShaderNodeNormalMap'); L(n.outputs[0], k.inputs[1]); L(k.outputs[0], b.inputs['Normal']); return m


def ground(name, col, rough, scale, size, loc, ref=None, up=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=up); o = bpy.context.object; o.scale = size; m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    d = f'{SRC}/{ref}' if ref else ''
    co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / scale,) * 3
    if ref and os.path.isdir(d):
        fs = os.listdir(d); pick = lambda *k: next((f'{d}/{f}' for f in fs if any(q in f for q in k)), None)
        for f, s, data in ((pick('Color.jpg', '_diff_', '_Diffuse'), 'Base Color', False), (pick('Roughness.jpg', '_rough_'), 'Roughness', True), (pick('NormalGL.jpg', '_nor_gl_'), 'Normal', True)):
            if not f: continue
            x = tex(t, f, data); x.projection = 'BOX'; x.projection_blend = .1; t.links.new(mp.outputs[0], x.inputs[0])
            if s == 'Normal': n = t.nodes.new('ShaderNodeNormalMap'); t.links.new(x.outputs[0], n.inputs[1]); t.links.new(n.outputs[0], b.inputs[s])
            elif s == 'Base Color': h = t.nodes.new('ShaderNodeMix'); h.data_type = 'RGBA'; h.blend_type = 'MULTIPLY'; h.inputs[0].default_value = 1; h.inputs[7].default_value = (*col, 1); t.links.new(x.outputs[0], h.inputs[6]); t.links.new(h.outputs[2], b.inputs[s])
            else: k = t.nodes.new('ShaderNodeMapRange'); k.inputs[3].default_value = .62; k.inputs[4].default_value = .98; t.links.new(x.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs[s])
    else:
        z = t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 3; z.inputs['Detail'].default_value = 8; t.links.new(mp.outputs[0], z.inputs[0]); r = t.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'; r.inputs[6].default_value = (*[c * .7 for c in col], 1); r.inputs[7].default_value = (*[min(1, c * 1.25) for c in col], 1); t.links.new(z.outputs[0], r.inputs[0]); t.links.new(r.outputs[2], b.inputs['Base Color'])
    o.data.materials.append(m); return o


PL = None
def plate(M, y, z, lean, cell):
    global PL
    if PL is None:
        PL = bpy.data.materials.new('plates'); PL.use_nodes = True; t = PL.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .5; t.links.new(tex(t, f'{OUT}/plates.png').outputs[0], b.inputs['Base Color'])
    w, h, s = .26, .056, 1 if y > 0 else -1; me = bpy.data.meshes.new('plate'); me.from_pydata([(-w * s, 0, -h), (w * s, 0, -h), (w * s, 0, h), (-w * s, 0, h)] if s < 0 else [(w, 0, -h), (-w, 0, -h), (-w, 0, h), (w, 0, h)], [], [(0, 1, 2, 3)])
    if s < 0: me.clear_geometry(); me.from_pydata([(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [], [(0, 1, 2, 3)])
    u = me.uv_layers.new(); c, r = cell; x0, x1, y1, y0 = c / 4, (c + 1) / 4, 1 - r * 102 / 1024, 1 - (r + 1) * 102 / 1024
    for i, q in enumerate(((x0, y0), (x1, y0), (x1, y1), (x0, y1))): u.data[i].uv = q
    me.materials.append(PL); o = bpy.data.objects.new('plate', me); sc.collection.objects.link(o); o.matrix_world = M @ Matrix.Translation((0, y, z)) @ Matrix.Rotation(math.radians(lean) * s, 4, 'X')


def car(i, M, paint, n=0):
    r = next(v for v in V if v['id'] == i); old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{OUT}/{i}.glb')
    for o in [o for o in bpy.data.objects if o not in old]:
        if o.name.split('.')[0] != f'lod{LOD}': bpy.data.objects.remove(o); continue
        o.data.materials.clear(); o.data.materials.append(carmat(i, paint)); o.matrix_world = M @ o.matrix_world
        for p in o.data.polygons: p.material_index = 0
    row = 0 if r.get('to', 1990) < 1978 else 6 if r.get('from', 1980) >= 2010 else 2 + n % 4
    for end, (y, z, lean) in (json.load(open(f'{OUT}/{i}.json')).get('plates') or {}).items(): plate(M, y, z, lean, (n % 4, row))


ground('road', (.42, .4, .37) if not os.path.isdir(f'{SRC}/Asphalt026C') else (.8, .75, .7), .85, 3, (120, 60, .1), (0, 0, -.05), 'Asphalt026C')
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 4.6; sun.data.angle = .012; sun.data.color = (1, .82, .62)
w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w; t = w.node_tree; s = t.nodes.new('ShaderNodeTexSky'); s.sun_disc = False; s.sun_elevation = math.radians(24); s.sun_rotation = math.radians(230); t.links.new(s.outputs[0], t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value = .32
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
look = lambda e, t: (setattr(cam, 'location', e), setattr(cam, 'rotation_euler', (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler()))
paint = lambda i, k=0: (lambda p: p[k % len(p)])(next(v for v in V if v['id'] == i).get('paints', ['#8a2f26']))
sun.rotation_euler = Vector((-.62, .75, -.52)).to_track_quat('-Z', 'Y').to_euler()
if VIEW == 'one':
    L = json.load(open(f'{OUT}/{ids[0]}.json'))['size'][1] / 4.3
    for k, a in enumerate((28, 152, 90)): car(ids[0], Matrix.Translation((k * 4.6 * L - 4.6 * L, 0, 0)) @ Matrix.Rotation(math.radians(a), 4, 'Z'), paint(ids[0], k), k)
    cam.data.lens = 50; look((0, -15.5 * L, 3 * L), (0, 0, .5 * L)); asp = .34
elif VIEW == 'row':
    # street things and goods side by side, each from its front three-quarter, spaced by their own width
    J = {i: json.load(open(f'{OUT}/{i}.json'))['size'] for i in ids}; x = 0; at = []
    for i in ids: w_ = math.hypot(J[i][0], J[i][1]) + .25 * max(1, J[i][2] * .3); at.append(x + w_ / 2); x += w_
    for k, i in enumerate(ids): car(i, Matrix.Translation((at[k] - x / 2, 0, 0)) @ Matrix.Rotation(math.radians(24), 4, 'Z'), paint(i, k), k)
    top = max(J[i][2] for i in ids); cam.data.lens = 60; asp = min(1.2, (top + .5) / x * 1.05 + .06); look((0, -x * 1.68 - .6, top * .5 + x * .22), (0, 0, top * .45))
else:
    n = len(ids); per = math.ceil(n / 2) if VIEW == 'line' else 1; ang = math.radians(38)
    for k, i in enumerate(ids): car(i, Matrix.Translation(((k % per - (per - 1) / 2) * 3.3, (k // per) * 7.2, .0 if k // per == 0 else 0)) @ Matrix.Rotation(ang, 4, 'Z'), paint(i, k // per + k), k)
    ground('kerb', (.8, .75, .68), .8, 1, (120, .3, .15), (0, 11.6, .075), 'Concrete034'); ground('walk', (.75, .7, .62), .8, 2, (120, 4, .14), (0, 13.7, .07), 'PavingStones128'); ground('wall', (.86, .74, .58), .9, 3, (120, .4, 14), (0, 15.9, 7), 'PaintedPlaster017')
    if VIEW == 'close': cam.data.lens = 42; look((-1.2, -8.2, 1.65), (0, 0, .7)); asp = .62
    else: cam.data.lens = 40; look((0, -13.2 - per * .75, 4.6), (0, 3.0, .5)); asp = .46
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('--ev', '0'))
sc.render.resolution_x = PXW; sc.render.resolution_y = int(PXW * asp); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92; sc.render.filepath = f'{OUT}/{opt("--name", VIEW)}.jpg'; bpy.ops.render.render(write_still=True)
