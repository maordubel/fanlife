"""blender -b --factory-startup --python pieces.py -- <src> <out folder> [name ...]
The matchday pieces that stand on the way to a ground: real models (Objaverse, CC BY 4.0; who made them is in PIECES and in
content/manual/asset-provenance.json), made light and neutral: the ground plate they were shown on is taken off, lettering and
loud paint are washed out, one 512 or 1024 colour map with its own shade baked in replaces all their materials."""
import sys, pathlib, math
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
src, out, *only = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
# name: model, metres along its longest side, turn (degrees) so that its front looks to +z in the game, triangles, map, colour left in it, tint
PIECES = {
    'scooter': ('5e9b5072b2224ba982366490ad5f31d9', 1.75, 0, 1700, 512, .12, (1.0, 1.45, 1.6)),
    'coach': ('14fe03d792914d51b6c6250b393c44fd', 11.8, 0, 3800, 1024, .1, (1, 1.02, 1.06)),
    'van': ('1c9a72bc6c77450194ad55c4b7ff7b5b', 4.6, 0, 2600, 512, .06, (1.9, 2.05, 2.2)),
    'foodvan': ('a350a422d200485ea57778dc42139edc', 4.5, 0, 2600, 512, .8, (1, .97, .9)),
    'tram': ('dd4aeab12b4b4c3891156d7662b79cc2', 13.6, 0, 4200, 1024, .7, (.8, .86, .8)),
    'cart': ('141db37d07fc4ccba84ab5f38a8181b5', 2.3, 0, 4200, 1024, .85, (1, 1, 1)),
    'umbrella': ('d6c9705a4f8e421ea473196ab9910088', 2.9, 0, 900, 256, .3, (1, .97, .93)),
}


def make(name):
    uid, size, turn, want, px, sat, tint = PIECES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{src}/{uid}.glb'); S = bpy.context.scene
    obs = [o for o in S.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world = Matrix.Identity(4); o.modifiers.clear()
    for m in [m for m in o.vertex_groups]: o.vertex_groups.remove(m)
    # the plate it was shown on: a flat island wider than the thing itself
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); seen, drop = set(), []; zs = [v.co.z for v in bm.verts]; H = max(zs) - min(zs); W = max(max(v.co.x for v in bm.verts) - min(v.co.x for v in bm.verts), max(v.co.y for v in bm.verts) - min(v.co.y for v in bm.verts))
    for v in bm.verts:
        if v.index in seen: continue
        st, g = [v], []; seen.add(v.index)
        while st:
            c = st.pop(); g.append(c)
            for e in c.link_edges:
                n = e.other_vert(c)
                if n.index not in seen: seen.add(n.index); st.append(n)
        h = max(q.co.z for q in g) - min(q.co.z for q in g); w = max(max(q.co.x for q in g) - min(q.co.x for q in g), max(q.co.y for q in g) - min(q.co.y for q in g))
        if h < .04 * H and w > .7 * W and max(q.co.z for q in g) < min(zs) + .15 * H: drop += g
    bmesh.ops.delete(bm, geom=drop, context='VERTS'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=W * 1e-5); bm.to_mesh(o.data); bm.free(); print(name, 'plate', len(drop), flush=True)
    lo = [min(v.co[i] for v in o.data.vertices) for i in range(3)]; hi = [max(v.co[i] for v in o.data.vertices) for i in range(3)]
    k = size / max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
    if hi[0] - lo[0] > hi[1] - lo[1]: turn += 90  # its length lies along the game's z
    o.data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    tri = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tri > want: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = want / tri; bpy.ops.object.modifier_apply(modifier='d')
    for m in o.data.materials:
        if not m or not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                for i in ('Metallic', 'Normal', 'Roughness', 'Alpha'):
                    for l in list(n.inputs[i].links): m.node_tree.links.remove(l)
                n.inputs['Metallic'].default_value = 0; n.inputs['Alpha'].default_value = 1; n.inputs['Roughness'].default_value = .8
                if n.inputs['Transmission Weight'].default_value: n.inputs['Transmission Weight'].default_value = 0
    uv = o.data.uv_layers.new(name='new'); o.data.uv_layers.active = uv; uv.active_render = False
    old = o.data.uv_layers[0]; old.active_render = True; o.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.device = 'CPU'; w = bpy.data.worlds.new('w'); S.world = w
    got = []
    for kind, f in (('DIFFUSE', {'COLOR'}), ('AO', None)):
        img = bpy.data.images.new(kind, px, px, float_buffer=True, alpha=False)
        for m in o.data.materials:
            if not m: continue
            m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
        bpy.ops.object.bake(type=kind, margin=6, use_clear=True, **({'pass_filter': f} if f else {})); a = np.empty(px * px * 4, 'f4'); img.pixels.foreach_get(a); got.append(a.reshape(px, px, 4)[:, :, :3].copy())
    c, ao = got; g = (c @ np.array([.2126, .7152, .0722], 'f4'))[:, :, None]; c = np.clip((g + (c - g) * sat) * np.array(tint, 'f4') * (.35 + .65 * ao), 0, 1)
    fin = bpy.data.images.new(name, px, px, alpha=False); s = np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - .055); fin.pixels.foreach_set(np.dstack([s, np.ones((px, px), 'f4')]).astype('f4').ravel()); fin.update(); fin.pack()
    o.data.materials.clear(); m = bpy.data.materials.new('piece'); m.use_nodes = True; N = m.node_tree; t = N.nodes.new('ShaderNodeTexImage'); t.image = fin; N.links.new(t.outputs[0], N.nodes['Principled BSDF'].inputs['Base Color']); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
    for u in [u.name for u in o.data.uv_layers if u.name != 'new']: o.data.uv_layers.remove(o.data.uv_layers[u])
    for a in [a.name for a in o.data.color_attributes]: o.data.color_attributes.remove(o.data.color_attributes[a])
    o.name = name; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out / f'{name}.glb'), export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=82, export_yup=True)
    print('PIECE', name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'metres', [round(x, 2) for x in o.dimensions], flush=True)
    # a look from its front quarter (the game's +z is Blender's -y)
    w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, 1, 1); L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 3; L.rotation_euler = (.8, .1, .5); S.collection.objects.link(L)
    q = max(o.dimensions); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.location = (q * .9, -q * 1.5, q * .7); cam.rotation_euler = (Vector((0, 0, o.dimensions.z * .4)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); S.cycles.samples = 8; S.render.resolution_x = 480; S.render.resolution_y = 360; S.render.filepath = str(out / f'{name}.png'); bpy.ops.render.render(write_still=True)


for n in only or PIECES: make(n)
