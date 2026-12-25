"""LIFE · the rooms' QA picture (qa-review): the exported GLB, its bake multiplied in, from the game's high lens.

  blender -b --factory-startup --python scripts/life/blender/rooms/preview.py -- --glb flat-il-lod0.glb \
      --light flat-il-lod0-light.png --out shot.png [--cam x,z,y --look x,z,y]

A check of the file the game loads, not a beauty render: base colours only (the game lays the CC0 maps), the bake as a
multiply on the second UV, an even world light so the bake is what shows.
"""
import os
import sys

import bpy
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
o = dict(zip([k.lstrip('-') for k in a[0::2]], a[1::2]))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=o['glb'])
img = bpy.data.images.load(o['light'])
COL = {'floor': (0.55, 0.53, 0.5), 'formica': (0.5, 0.68, 0.62), 'clubp': (0.62, 0.1, 0.1), 'clubs': (0.92, 0.92, 0.9)}
for m in bpy.data.materials:
    if not m.use_nodes:
        continue
    nt = m.node_tree
    p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p:
        continue
    key = m.name.split('.')[-1]
    if key in COL:
        p.inputs['Base Color'].default_value = (*COL[key], 1)
    base = p.inputs['Base Color'].default_value[:]
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap.001'
    nt.links.new(uv.outputs[0], t.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs['A'].default_value = base
    nt.links.new(t.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    if o.get('glow'):  # a closed room lets no world light in: show the bake itself
        nt.links.new(mix.outputs['Result'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = float(o['glow'])
for ob in bpy.data.objects:
    if ob.type == 'MESH' and ob.data.uv_layers and len(ob.data.uv_layers) > 1:
        ob.data.uv_layers[1].name = 'UVMap.001'
s = bpy.context.scene
s.render.engine = 'CYCLES'; s.cycles.samples = int(o.get('samples', 24)); s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y = (int(v) for v in o.get('size', '1366x768').split('x'))
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
s.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
cam.data.lens = float(o.get('lens', 24))
def P(t):
    x, z, y = (float(v) for v in t.split(','))
    return Vector((x, -z, y))  # glTF import puts plan (x, y, z) at Blender (x, -z, y)
cam.location = P(o.get('cam', '-1.5,-6.5,5.2'))
d = P(o.get('look', '-6,0.5,0')) - cam.location
cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
s.render.filepath = o['out']
bpy.ops.render.render(write_still=True)
print('SHOT', o['out'])
