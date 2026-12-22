"""
A contact sheet of the built pieces under the baked atlas, paint from the mask (for review only; nothing ships from here).

  blender -b --factory-startup --python scripts/life/blender/vehicles/preview.py -- --src <build dir> --out <png> [--pack vehicles|props] [--lod 0|1]
"""
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
arg = lambda n, d=None: argv[argv.index(n) + 1] if n in argv else d
SRC, OUT, PACK, LOD = arg('--src'), arg('--out'), arg('--pack', 'vehicles'), arg('--lod', '0')
# `--suffix _hd0` previews the desk's high-detail pack (build_hd.py, facade_hd.py)
SUFFIX = arg('--suffix', '_lod' + LOD)
PAINTS = [(0.80, 0.12, 0.10), (0.10, 0.18, 0.36), (0.85, 0.83, 0.78), (0.30, 0.34, 0.26), (0.55, 0.55, 0.57), (0.12, 0.12, 0.13), (0.62, 0.48, 0.30), (0.75, 0.72, 0.66), (0.85, 0.82, 0.74)]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, PACK + '.glb'))
img = lambda k, data: (lambda i: (setattr(i.colorspace_settings, 'name', 'Non-Color' if data else 'sRGB'), i)[1])(bpy.data.images.load(os.path.join(SRC, f'{PACK}-{k}.png')))
alb, orm, nrm = img('albedo', False), img('orm', True), img('normal', True)

def material(paint):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    p = N['Principled BSDF']
    ta = N.new('ShaderNodeTexImage'); ta.image = alb
    to = N.new('ShaderNodeTexImage'); to.image = orm
    tn = N.new('ShaderNodeTexImage'); tn.image = nrm
    sep = N.new('ShaderNodeSeparateColor'); L.new(to.outputs['Color'], sep.inputs['Color'])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mask = N.new('ShaderNodeMapRange'); mask.inputs['From Min'].default_value = 0.7; mask.inputs['From Max'].default_value = 0.95
    L.new(sep.outputs['Red'], mask.inputs['Value']); L.new(mask.outputs['Result'], mix.inputs['Factor'])
    L.new(ta.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*paint, 1)
    L.new(mix.outputs['Result'], p.inputs['Base Color'])
    L.new(sep.outputs['Green'], p.inputs['Roughness']); L.new(sep.outputs['Blue'], p.inputs['Metallic'])
    nm = N.new('ShaderNodeNormalMap'); L.new(tn.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], p.inputs['Normal'])
    return m

objs = sorted([o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name.endswith(SUFFIX)], key=lambda o: o.name)
for o in bpy.context.scene.objects:
    if o.type == 'MESH' and o not in objs: o.hide_render = True
x = 0.0
for i, o in enumerate(objs):
    o.data.materials.clear(); o.data.materials.append(material(PAINTS[i % len(PAINTS)]))
    w = max(o.dimensions.x, o.dimensions.y) * (0.95 if PACK == 'vehicles' else 1)
    o.location = (x + w / 2, 0, 0); o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, math.radians(-35 if PACK == 'vehicles' else 25)); x += w + 1.0
bpy.ops.mesh.primitive_plane_add(size=200, location=(x / 2, 0, 0))
g = bpy.context.active_object; gm = bpy.data.materials.new('g'); gm.use_nodes = True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.31, 0.30, 1); g.data.materials.append(gm)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1600, 560
w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.62, 0.72, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.data.color = (1.0, 0.95, 0.9)
sun.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = x + 1
cam.location = (x / 2, -30, 12 if PACK == 'vehicles' else 18); cam.rotation_euler = (math.radians(72), 0, 0)
sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
