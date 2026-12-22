"""blender -b --factory-startup --python trees.py -- <src folder of one Poly Haven tree> <out.webp>
A real tree seen from three sides, a third of a turn apart, on one sheet with a clear background: the game stands three crossed
cards of it well away from him (nobody walks up to one). The scanned tree itself is 1.6 million triangles."""
import sys, pathlib, math
import bpy
from mathutils import Vector
src, out = sys.argv[sys.argv.index('--') + 1:][:2]; N = 512
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(next(pathlib.Path(src).glob('*.gltf')))); S = bpy.context.scene
obs = [o for o in S.objects if o.type == 'MESH']; bpy.context.view_layer.update(); one = max(obs, key=lambda o: o.dimensions.z)
for o in obs:
    if o is not one: bpy.data.objects.remove(o, do_unlink=True)
B = [one.matrix_world @ Vector(c) for c in one.bound_box]; lo, hi = [min(b[i] for b in B) for i in range(3)], [max(b[i] for b in B) for i in range(3)]; cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2; r = max(hi[2] - lo[2], math.hypot(hi[0] - lo[0], hi[1] - lo[1]) * .8)
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = False; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = N; S.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 2.6; L.rotation_euler = (.35, .1, 0); S.collection.objects.link(L)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = r * 1.02; S.collection.objects.link(cam); S.camera = cam
for k in range(3):
    t = k * math.pi / 3; cam.location = (cx - math.sin(t) * -30, cy - math.cos(t) * 30, lo[2] + r / 2); cam.rotation_euler = (math.pi / 2, 0, t); S.render.filepath = f'{out}.{k}.png'; bpy.ops.render.render(write_still=True)
print('TREE', pathlib.Path(src).name, 'card', round(r, 2), 'm, height', round(hi[2] - lo[2], 2), flush=True)
