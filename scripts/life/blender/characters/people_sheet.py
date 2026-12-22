"""
LIFE · several people side by side in game light (a warm low sun and a blue sky), for the record: one full-length row
and one row of faces.

  blender -b --factory-startup --python-exit-code 1 -P scripts/life/blender/characters/people_sheet.py -- \
      <out-prefix> <a.glb> <b.glb> ... [--samples 24]

Accessories the game hides on load (Acc_*) stay hidden; the arms come down from the A-pose so the shoulders read.
Writes <out-prefix>-body.png and <out-prefix>-face.png.
"""
import math, sys
import bpy
from mathutils import Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]; files = [a for a in argv[1:] if a.endswith('.glb')]
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
heads = []; x = 0.0; GAP = 0.85
for f in files:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f, bone_heuristic='BLENDER', guess_original_bind_pose=True)
    new = set(bpy.data.objects) - before
    rig = next(o for o in new if o.type == 'ARMATURE')
    for o in new:
        if o.type == 'MESH' and (o.parent is None or (o.get('accessory') and o.get('visible') is not True) or o.get('visible') is False or o.name.startswith('Hair_hat')): o.hide_render = True
    rig.location.x = x
    for side, k in (('l', 1), ('r', -1)):
        b = rig.pose.bones.get('upperarm_' + side)
        if not b: continue
        b.rotation_mode = 'QUATERNION'
        axis = (b.bone.matrix_local.to_quaternion()).inverted() @ Vector((0, 1, 0))
        b.rotation_quaternion = Quaternion(axis, math.radians(38 * k))
    bpy.context.view_layer.update()
    hb = rig.pose.bones.get('head'); hp = rig.matrix_world @ hb.head
    heads.append(hp); x += GAP
    if 'Look_flag' in [o.name.split('.')[0] for o in new]:  # a flag held up, not trailing on the ground
        b = rig.pose.bones.get('upperarm_r'); b.rotation_quaternion = (1, 0, 0, 0)
        b2 = rig.pose.bones.get('lowerarm_r')
        if b2: b2.rotation_mode = 'XYZ'; b2.rotation_euler = (0, 0, math.radians(-60))
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.6; sun.data.color = (1, 0.9, 0.78); sun.data.angle = math.radians(3)
sun.rotation_euler = (math.radians(52), 0, math.radians(-28)); sc.collection.objects.link(sun)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.62, 0.72, 0.86, 1); bg.inputs['Strength'].default_value = 0.75
g = bpy.data.meshes.new('g'); g.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
go = bpy.data.objects.new('ground', g); sc.collection.objects.link(go)
gm = bpy.data.materials.new('pave'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.36, 0.33, 0.29, 1); g.materials.append(gm)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
mid = (len(files) - 1) * GAP / 2; n = len(files)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = max(n * GAP + 0.4, 2.2)
sc.render.resolution_x = int(260 * n * GAP / 0.85 + 120); sc.render.resolution_y = int(sc.render.resolution_x * 2.3 / cam.data.ortho_scale)
cam.location = (mid, -8, 1.0); cam.rotation_euler = (math.radians(90), 0, 0)
sc.render.filepath = OUT + '-body.png'; bpy.ops.render.render(write_still=True)
# faces: a 3/4 view per person, tiled by the compositor-free way (one render per face, joined after)
cam.data.type = 'PERSP'; cam.data.lens = 85; sc.render.resolution_x, sc.render.resolution_y = 420, 480
for i, hp in enumerate(heads):
    at = hp + Vector((0, 0, 0.07)); eye = at + Vector((-0.35, -1.0, 0.03))
    cam.location = eye; cam.rotation_euler = (at - eye).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}-face{i}.png'; bpy.ops.render.render(write_still=True)
print('[sheet] done', len(files))
