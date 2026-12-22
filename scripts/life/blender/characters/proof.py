"""
LIFE · the proof of one character in the target's own angles (docs/rules/life-visual-target.md): squatting seen
three-quarter from behind (target 07), squatting from the side (06), standing from the front (10). Low warm sun, a
blue sky, a pavement under him. Poses come from the game's own clips, so this is the body the game will pose.

  blender -b --factory-startup -P scripts/life/blender/characters/proof.py -- <character.glb> <clips.glb> <ual.glb> <out-prefix>
"""
import sys, math
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, CLIPS, UAL, OUT = argv[:4]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.parent is None: bpy.data.objects.remove(o, do_unlink=True)
    elif o.get('accessory') or o.get('visible') is False or o.name.startswith(('Acc_', 'Look_')): o.hide_render = True
for m in bpy.data.materials:
    b = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b and m.name == 'skin':
        for l in list(b.inputs['Metallic'].links): m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0.0
    if b and m.name == 'tint_top': b.inputs['Base Color'].default_value = (0.62, 0.02, 0.03, 1)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
have = set(bpy.data.objects)
for f in (CLIPS, UAL): bpy.ops.import_scene.gltf(filepath=f, bone_heuristic='BLENDER', guess_original_bind_pose=True)
for o in set(bpy.data.objects) - have: bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1000, 1000
sc.view_settings.view_transform = 'AgX'
ground = bpy.data.meshes.new('g'); ground.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)])
g = bpy.data.objects.new('ground', ground); sc.collection.objects.link(g)
gm = bpy.data.materials.new('pave'); gm.use_nodes = True; gb = gm.node_tree.nodes['Principled BSDF']; gb.inputs['Base Color'].default_value = (0.32, 0.29, 0.25, 1); gb.inputs['Roughness'].default_value = 0.9
ground.materials.append(gm)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4.5; sun.data.angle = math.radians(2.5); sun.data.color = (1.0, 0.86, 0.7)
sun.rotation_euler = (math.radians(62), 0, math.radians(-40)); sc.collection.objects.link(sun)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
sky = sc.world.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(25); sky.sun_rotation = math.radians(220)
sc.world.node_tree.links.new(sky.outputs['Color'], sc.world.node_tree.nodes['Background'].inputs['Color'])
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 50; sc.collection.objects.link(cam); sc.camera = cam
rig.animation_data_create()


def pose(name, t):
    act = bpy.data.actions.get(name) or next((a for a in bpy.data.actions if a.name.startswith(name)), None)
    rig.animation_data.action = act
    f0, f1 = act.frame_range; sc.frame_set(int(f0 + (f1 - f0) * t))
    bpy.context.view_layer.update()
    low = min((o.matrix_world @ Vector(c)).z for o in [x for x in bpy.data.objects if x.type == 'MESH' and x.name != 'ground' and not x.hide_render] for c in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).bound_box)
    g.location.z = low


def shoot(tag, eye, at, lens=50):
    cam.data.lens = lens; cam.location = Vector(eye); cam.rotation_euler = (Vector(at) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}-{tag}.png'; bpy.ops.render.render(write_still=True); print('[proof]', sc.render.filepath)


# the character faces -Y in Blender (glTF +Z)
crouch = next((a.name for a in bpy.data.actions if 'crouch' in a.name and 'child' not in a.name), 'ual_crouch')
pose(crouch, 0.5)
shoot('squat-behind', (0.9, 1.6, 1.0), (0, 0, 0.45))
shoot('squat-side', (-2.1, -0.3, 0.75), (0, 0, 0.45))
pose('idle', 0.3)
shoot('stand-front', (0.35, -2.6, 0.95), (0, 0, 0.7))
