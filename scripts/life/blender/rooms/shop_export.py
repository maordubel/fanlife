"""LIFE · the shop set, from Blender to the game (called by shop_set.py with `--export 1`; runs on the GitHub studio).

The set is cut into four groups, each ONE mesh with ONE material, so the room is four draws:
  shell     floor, walls, ceiling, pillars, the shopfront and the window frames
  fixtures  tables, shelves, the counter and till, rails and spots, frames, prints, stickers, the white wall and its words
  goods     the dressing: shirts on their hangers, folded stacks, caps, beanies, scarves, flags, the curtain, the torsos
  glass     the shop's glass (not baked: the game draws it see-through)
Each baked group gets its own UV atlas (`bake`) and four maps baked at --bake px (2048 on the studio), then written at
1024 (desk, and the phone's level of detail shares them) as WebP by the pack step:
  albedo  the surface's colour alone (every CC0 map and picture in it, no light)
  light   the light alone, grey (Cycles: the sun through the glass, the spots' pools, every contact shadow; no colour, rule 8)
  normal  the relief, tangent space (the brick's courses, the timber's grain, the cloth)
  rough   roughness
The game multiplies albedo by the light as a light map and lays the relief, so its own lamps still play on the room.
LOD1 (the phone) is the same groups decimated on the same atlases. Writes into --out's folder:
  shop-fanlife-lod0.glb, shop-fanlife-lod1.glb, shop-fanlife-<group>-<map>.png, shop-fanlife.json (triangles, parts).
"""
import json
import math
import os

import bmesh
import bpy

SHELL = ('floor', 'ceiling', 'ceil.', 'wall.', 'pillar.', 'win.sill', 'win.head', 'win.mull', 'win.rail', 'skirt.')
FIXTURES = ('table', 'tall.post', 'tall.board', 'backshelf', 'counter', 'till', 'card', 'fz.', 'capshelf', 'rail.', 'spot.',
            'scarfbar', 'duct', 'tube', 'frame', 'print', 'poster', 'sticker', 'whitewall', 'FAN', 'LIFE', 'STORE', 'booth.side',
            'booth.head', 'booth.rail', 'hook.', 'torso')
TARGET = {  # triangles per group: LOD0 (desk), LOD1 (phone); the shop alone may take 150k on the desk (owner's brief)
    'shell': (12000, 6000), 'fixtures': (45000, 20000), 'goods': (85000, 36000)}


def group_of(name):
    if name.startswith('win.glass'):
        return 'glass'
    if name.startswith('mirror'):
        return 'mirror'
    if name.startswith('front.'):
        return 'front'  # the shopfront: in the scene for the light it stops, not shipped (the street draws its own front)
    if name.startswith(SHELL):
        return 'shell'
    if name.startswith(FIXTURES) and not name.startswith('rail.hi') and not name.startswith('rail.lo'):
        return 'fixtures'
    return 'goods'


def bake_mesh(obs, name):
    """every object of a group as one mesh in world space, modifiers applied, text turned to faces, materials kept"""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    mats = []
    for ob in obs:
        ev = ob.evaluated_get(dg)
        try:
            me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        except RuntimeError:
            continue
        me.transform(ob.matrix_world)
        if not me.uv_layers:
            me.uv_layers.new(name='UVMap')
        remap = []
        for m in (me.materials or [None]):
            if m not in mats:
                mats.append(m)
            remap.append(mats.index(m))
        for pg in me.polygons:
            pg.material_index = remap[min(pg.material_index, len(remap) - 1)]
        first = me.uv_layers[0].name
        if first != 'UVMap':
            me.uv_layers[0].name = 'UVMap'
        tmp = bmesh.new()
        tmp.from_mesh(me)
        tmp_me = bpy.data.meshes.new('t')
        tmp.to_mesh(tmp_me)
        tmp.free()
        bm.from_mesh(tmp_me)
        bpy.data.meshes.remove(tmp_me)
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def select_only(ob):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def decimate(ob, target):
    me = ob.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    if n > target:
        md = ob.modifiers.new('dec', 'DECIMATE')
        md.ratio = target / n
        md.use_collapse_triangulate = True
        select_only(ob)
        bpy.ops.object.modifier_apply(modifier='dec')
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def atlas(ob, margin):
    me = ob.data
    lm = me.uv_layers.new(name='bake')
    me.uv_layers.active = lm
    select_only(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin, area_weight=1.0, correct_aspect=True,
                             scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['UVMap'].active_render = True


def bake(ob, kind, px, samples, path):
    s = bpy.context.scene
    s.cycles.samples = samples
    img = bpy.data.images.new(os.path.basename(path), px, px, alpha=False, float_buffer=(kind == 'light'))
    made = []
    if kind in ('normal', 'rough'):
        img.colorspace_settings.name = 'Non-Color'
    for m in ob.data.materials:
        if m is None or not m.use_nodes:
            continue
        nt = m.node_tree
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        u = nt.nodes.new('ShaderNodeUVMap')
        u.uv_map = 'bake'
        nt.links.new(u.outputs[0], n.inputs[0])
        nt.nodes.active = n
        made.append((nt, n, u))
    ob.data.uv_layers.active = ob.data.uv_layers['bake']
    select_only(ob)
    s.render.bake.margin = 8
    # a metal or a glass bakes BLACK in Cycles' diffuse passes (colour x (1 - metallic) x (1 - transmission)): the TV, the
    # lamps, the chair legs and the piping drew black in the game (frames run 51080113938). The game draws the bake unlit,
    # so for the colour and light passes every surface is a matte one of its own colour; the material is restored after.
    held = []
    if kind in ('albedo', 'light'):
        for m in ob.data.materials:
            if m is None or not m.use_nodes:
                continue
            for nd in m.node_tree.nodes:
                if nd.type != 'BSDF_PRINCIPLED':
                    continue
                for key in ('Metallic', 'Transmission Weight', 'Transmission'):
                    i = nd.inputs.get(key)
                    if i is None:
                        continue
                    lk = [l for l in m.node_tree.links if l.to_socket == i]
                    held.append((m.node_tree, i, i.default_value, [(l.from_socket, i) for l in lk]))
                    for l in lk:
                        m.node_tree.links.remove(l)
                    i.default_value = 0.0
    if kind == 'albedo':
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=8, use_clear=True)
    elif kind == 'light':
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
    elif kind == 'normal':
        bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=8, use_clear=True)
    else:
        bpy.ops.object.bake(type='ROUGHNESS', margin=8, use_clear=True)
    if kind == 'light':  # grey, its median at 0.5 of full, the sun patches and the brightest pools clip at 2x
        import numpy as np
        a = np.empty(px * px * 4, dtype=np.float32)
        img.pixels.foreach_get(a)
        a = a.reshape(px, px, 4)
        lum = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
        cov = lum > 1e-7
        med = float(np.median(lum[cov])) if cov.any() else 1.0
        v = np.where(cov, np.clip(lum / (med * 2.0), 0, 1), 0.5)
        out = np.dstack([v, v, v, np.ones_like(v)]).astype(np.float32)
        img2 = bpy.data.images.new(os.path.basename(path) + '8', px, px, alpha=False)
        img2.pixels.foreach_set(out.ravel())
        img = img2
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    for nt, i, v, lk in held:
        i.default_value = v
        for fs, ts in lk:
            nt.links.new(fs, ts)
    for nt, n, u in made:
        nt.nodes.remove(n)
        nt.nodes.remove(u)
    return path


def export(parts, path, tag='shop-fanlife'):
    """each part as one mesh, one plain material named after it, only the `bake` UV (the game lays the maps by name)"""
    for o in bpy.context.scene.objects:
        o.select_set(False)
    tris = {}
    for name, ob in parts.items():
        me = ob.data
        for uv in [u for u in me.uv_layers if u.name != 'bake']:
            me.uv_layers.remove(uv)
        for ca in list(me.color_attributes):  # the props' vertex colours: baked into the albedo already
            me.color_attributes.remove(ca)
        me.materials.clear()
        m = bpy.data.materials.get(f'{tag}.' + name) or bpy.data.materials.new(f'{tag}.' + name)
        me.materials.append(m)
        for pg in me.polygons:
            pg.material_index = 0
        ob.name = me.name = f'{tag}.' + name
        me.calc_loop_triangles()
        tris[name] = len(me.loop_triangles)
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=True, export_normals=True, export_tangents=False, export_materials='EXPORT',
                              export_image_format='NONE', export_lights=False, export_cameras=False, export_extras=False)
    return tris


def run(O, spots, tag='shop-fanlife', grouping=None, target=None):
    """`grouping(name)` names each object's group (default: the shop's); `target` the triangles per group {g: (lod0, lod1)}"""
    grouping, target = grouping or group_of, target or TARGET
    out = os.path.dirname(os.path.abspath(O.get('out', '/tmp/out/shop.png')))
    px, samples = int(O.get('bake', 2048)), int(O.get('samples', 96))
    groups = {}
    for ob in list(bpy.context.scene.objects):
        if ob.type in ('MESH', 'FONT') and ob.visible_get():
            groups.setdefault(grouping(ob.name), []).append(ob)
    meta = {'asset': tag, 'bake': px, 'samples': samples, 'lods': {}}
    merged = {g: bake_mesh(obs, f'{tag}.{g}') for g, obs in groups.items()}
    # the merged groups replace their sources for the bake: the sources leave the render (a coincident copy would shade
    # every surface it lies on), the merged groups light and shadow one another as the set did
    for ob in list(bpy.context.scene.objects):
        if ob.type in ('MESH', 'FONT', 'CURVE') and ob not in merged.values():
            ob.hide_render = True
    for g in ('glass', 'mirror'):
        if g in merged:
            merged[g].visible_shadow = False
    lod0 = {}
    for g, ob in merged.items():
        if g in ('glass', 'mirror'):
            lod0[g] = ob
            continue
        if g == 'front':
            continue
        tri = decimate(ob, target[g][0])
        atlas(ob, 0.004 if g != 'shell' else 0.008)
        for kind, smp in (('albedo', 1), ('light', samples), ('normal', 1), ('rough', 1)):
            bake(ob, kind, px, smp, os.path.join(out, f'{tag}-{g}-{kind}.png'))
            print('BAKED', g, kind, flush=True)
        lod0[g] = ob
        print('GROUP', g, tri, flush=True)
    # the phone's level: copies decimated further on the same atlas
    lod1 = {}
    for g, ob in lod0.items():
        c = ob.copy()
        c.data = ob.data.copy()
        bpy.context.scene.collection.objects.link(c)
        if g not in ('glass', 'mirror'):
            decimate(c, target[g][1])
        lod1[g] = c
    meta['lods']['0'] = export(lod0, os.path.join(out, f'{tag}-lod0.glb'), tag)
    meta['lods']['1'] = export(lod1, os.path.join(out, f'{tag}-lod1.glb'), tag)
    json.dump(meta, open(os.path.join(out, f'{tag}.json'), 'w'), indent=1)
    print('EXPORTED', json.dumps(meta), flush=True)
