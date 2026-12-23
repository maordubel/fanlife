"""LIFE · Ussishkin — build the shared arena in Blender, bake its light, export it for the game.

    blender -b -P scripts/life/blender/ussishkin/build.py -- <work-dir> [--no-bake] [--size 2048]

Writes into <work-dir> (scratch, never the repository): ussishkin.blend, the raw bakes, arena-raw.glb.
`pack.py` then turns those into public/life/ussishkin/. Geometry comes only from plan.json (lib/life/hood/places/hall.ts);
every surface is procedural (no image texture enters the file), so the only licence involved is our own.
"""
import sys, pathlib, math
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bpy
import numpy as np
from common import Acc, reset, PAINT, srgb
import geometry

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WORK = pathlib.Path(argv[0] if argv else '/tmp/ussishkin-work'); WORK.mkdir(parents=True, exist_ok=True)
BAKE = '--no-bake' not in argv
SIZE = int(argv[argv.index('--size') + 1]) if '--size' in argv else 2048
BAKED = {'envelope': True, 'roof': True, 'stands': False, 'steel': False, 'fixtures': False, 'exterior': True}  # value: has a normal map
SIZES = {'fixtures': SIZE // 2, 'steel': SIZE}

sc = reset()
col = bpy.data.collections.new('arena'); sc.collection.children.link(col)
acc = {k: Acc(k) for k in geometry.ATLASES}
geometry.build(acc)
obs = {k: a.build(col) for k, a in acc.items() if a.faces}
tris = {k: sum(len(p.vertices) - 2 for p in o.data.polygons) for k, o in obs.items()}
print('TRIS', tris, sum(tris.values()))

# ---- UVs: one atlas per object, islands at a shared texel density inside it ----
for k in BAKED:
    ob = obs[k]
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(False)

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
sc.world.light_settings.distance = 1.6


def bake_into(ob, kind, size):
    img = bpy.data.images.new(f'{ob.name}-{kind}', size, size, alpha=False, float_buffer=True)
    if kind == 'normal':
        img.colorspace_settings.name = 'Non-Color'
    nodes = []
    for slot in ob.material_slots:
        nt = slot.material.node_tree
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n; nodes.append((nt, n))
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    sc.render.bake.margin = 8
    if kind == 'color':
        sc.cycles.samples = 4
        sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True
        bpy.ops.object.bake(type='DIFFUSE')
    elif kind == 'ao':
        sc.cycles.samples = 32
        bpy.ops.object.bake(type='AO')
    else:
        sc.cycles.samples = 4
        sc.render.bake.normal_space = 'TANGENT'
        bpy.ops.object.bake(type='NORMAL')
    for nt, n in nodes:
        nt.nodes.remove(n)
    a = np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4)
    return a


def save_png(a, path, linear_to_srgb):
    rgb = np.clip(a[..., :3], 0, 1)
    if linear_to_srgb:
        rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    im = bpy.data.images.new(path.stem, a.shape[1], a.shape[0], alpha=False)
    im.pixels[:] = np.concatenate([rgb, np.ones(rgb.shape[:2] + (1,), np.float32)], -1).ravel()
    im.filepath_raw = str(path); im.file_format = 'PNG'; im.save()


if BAKE:
    for k, has_normal in BAKED.items():
        ob = obs[k]; size = SIZES.get(k, SIZE)
        colr = bake_into(ob, 'color', size)
        ao = bake_into(ob, 'ao', size)
        aov = ao[..., :1]
        if k == 'steel':
            colr[..., :3] = 1.0   # white x AO: the skin tints it (Hapoel: the hall's red)
        out = colr.copy(); out[..., :3] = colr[..., :3] * (0.32 + 0.68 * aov)   # AO into colour; no sun is baked
        save_png(out, WORK / f'{k}-color.png', True)
        if has_normal:
            save_png(bake_into(ob, 'normal', size), WORK / f'{k}-normal.png', False)
        print('BAKED', k, size)

bpy.ops.wm.save_as_mainfile(filepath=str(WORK / 'ussishkin-paint.blend'))
# ---- export: one material per atlas, named for the game; no image goes into the GLB (the game loads the WebP by tier) ----
interior = bpy.data.objects.new('interior', None); col.objects.link(interior)
if 'exterior' in obs:
    obs['exterior'].name = 'shell'   # or the parent below is named exterior.001 and the game finds only this mesh, without the billboard
exterior = bpy.data.objects.new('exterior', None); col.objects.link(exterior)
for k, ob in obs.items():
    m = bpy.data.materials.new('ussk-' + k); m.use_nodes = True
    base = {'glass': PAINT['glass'][0], 'window': PAINT['window'][0], 'billboard': PAINT['skin-billboard'][0]}.get(k)
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(base) if base else (1, 1, 1, 1)
    ob.data.materials.clear(); ob.data.materials.append(m)
    ob.parent = exterior if k in ('exterior', 'billboard') else interior
bpy.ops.wm.save_as_mainfile(filepath=str(WORK / 'ussishkin.blend'))
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=str(WORK / 'arena-raw.glb'), export_format='GLB', export_image_format='NONE',
                          export_texcoords=True, export_normals=True, export_materials='EXPORT', export_yup=True, export_apply=True)
(WORK / 'tris.json').write_text(__import__('json').dumps(tris))
print('DONE', WORK)
