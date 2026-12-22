"""
LIFE · a close-up of one character GLB for the record (before / after): Cycles, three area lights, the head at 85 mm.
Accessories the game hides on load (node extras `accessory`) stay hidden, as in the game.

  blender -b --factory-startup -P scripts/life/blender/characters/shot.py -- <character.glb> <out.png> [--body]
"""
import sys
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.parent is None: bpy.data.objects.remove(o, do_unlink=True)
    elif o.get('accessory') or o.get('visible') is False: o.hide_render = True
# the high tier's skin carries thickness in the metal channel's place; the game zeroes metalness (metallicFactor 0)
for m in bpy.data.materials:
    b = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b and m.name == 'skin':
        for l in list(b.inputs['Metallic'].links): m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0.0
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
rig.data.pose_position = 'REST'
# arms down a little from the T/A pose, so the shoulders read
for side, k in (('l', 1), ('r', -1)):
    b = rig.pose.bones.get('upperarm_' + side)
    if b: b.rotation_mode = 'XYZ'
rig.data.pose_position = 'POSE'
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
body = '--body' in argv
sc.render.resolution_x, sc.render.resolution_y = (720, 1280) if body else (720, 900)
hb = rig.data.bones.get('head'); top = max((o.matrix_world @ Vector(c)).z for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render for c in o.bound_box)
hp = rig.matrix_world @ (hb.head_local if hb else Vector((0, 0, 1.6))) + Vector((0, 0, 0.07))
if body: hp = Vector((0, 0, top * 0.52))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 50 if body else 85; sc.collection.objects.link(cam); sc.camera = cam
cam.location = hp + (Vector((0.6, -3.4, 0.1)) * (top / 1.75) if body else Vector((0.3, -1.1, 0.03)))
cam.rotation_euler = (hp - cam.location).to_track_quat('-Z', 'Y').to_euler()
for nm, loc, e in (('key', (1.2, -1.6, 1.2), 160), ('fill', (-1.6, -1.2, 0.6), 45), ('rim', (0.2, 1.8, 1.2), 90)):
    l = bpy.data.objects.new(nm, bpy.data.lights.new(nm, 'AREA')); l.data.energy = e * (4 if body else 1); l.data.size = 1.0
    l.location = hp + Vector(loc) * (2 if body else 1); l.rotation_euler = (hp - l.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(l)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.25
sc.view_settings.view_transform = 'AgX'
sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
print('[shot]', OUT)
