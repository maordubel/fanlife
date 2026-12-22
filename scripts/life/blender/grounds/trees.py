"""blender -b --factory-startup --python trees.py -- <src folder of one Poly Haven tree> <out.glb> <triangles> [height m]
A real tree made light enough to stand by the dozen: its leaf cards thinned and grown so the crown keeps its fullness, its
wood reduced, one small colour map a material. The way a crown is lit is baked into its vertex colours from its own shape."""
import sys, pathlib, random, math
import bpy, bmesh
from mathutils import Vector
src, out, want = sys.argv[sys.argv.index('--') + 1:][:3]; want = int(want); R = random.Random(3)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(next(pathlib.Path(src).glob('*.gltf'))))
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; print('PARTS', [(o.name, len(o.data.polygons), [m.name for m in o.data.materials], [round(v, 1) for v in o.dimensions]) for o in obs], flush=True)
# a file that holds several trees side by side: the first of them (its parts share the start of the name)
one = sorted(obs, key=lambda o: -o.dimensions.z)[0]; near = [o for o in obs if (o.matrix_world.translation - one.matrix_world.translation).length < .5]
for o in obs:
    if o not in near: bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in near: o.select_set(True)
bpy.context.view_layer.objects.active = one; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
parts = [o for o in bpy.context.scene.objects if o.type == 'MESH' and len(o.data.polygons)]
def leafy(o):
    n = o.data.materials[0].name.lower(); m = o.data.materials[0]; return any(k in n for k in ('leaf', 'leaves', 'flower', 'twig', 'branch')) and 'bark' not in n and 'trunk' not in n or m.blend_method != 'OPAQUE'
leaves, wood = [o for o in parts if leafy(o)], [o for o in parts if not leafy(o)]; print('LEAVES', [o.name for o in leaves], 'WOOD', [o.name for o in wood], flush=True)
tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
for o in wood:
    k = want * .28 / max(1, len(wood)) / max(1, tri(o))
    if k < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
total = sum(tri(o) for o in leaves) or 1; keep = min(1, want * .72 / total); grow = min(2.6, (1 / keep) ** .42)
for o in leaves:
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen = set(); isl = []
    for f in bm.faces:
        if f.index in seen: continue
        st, g = [f], []; seen.add(f.index)
        while st:
            c = st.pop(); g.append(c)
            for e in c.edges:
                for n in e.link_faces:
                    if n.index not in seen: seen.add(n.index); st.append(n)
        isl.append(g)
    print('ISLANDS', o.name, len(isl), flush=True); drop = []
    for g in isl:
        if R.random() > keep: drop += g; continue
        vs = {v for f in g for v in f.verts}; c = sum((v.co for v in vs), Vector()) / len(vs)
        for v in vs: v.co = c + (v.co - c) * grow
    bmesh.ops.delete(bm, geom=drop, context='FACES'); bm.to_mesh(o.data); bm.free()
allp = leaves + wood; zs = [v.co.z for o in allp for v in o.data.vertices]; lo, hi = min(zs), max(zs); cr = [v.co for o in leaves for v in o.data.vertices] or [Vector((0, 0, hi))]
cen = sum(cr, Vector()) / len(cr); rad = max(.1, sorted((v - cen).length for v in cr)[int(len(cr) * .95)])
for o in allp:
    a = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for l in o.data.loops:
        p = o.data.vertices[l.vertex_index].co; d = (p - cen) / rad; k = (.34 + .42 * min(1, d.length) + .24 * max(-1, min(1, d.z))) if o in leaves else .62; k *= R.uniform(.92, 1.06); a.data[l.index].color = (k, k, k, 1)
    a2 = o.data.attributes.active_color = a
    mt = o.data.materials[0]; bs = next((n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    for name in ('Normal', 'Roughness', 'Metallic'):
        for l in list(bs.inputs[name].links): mt.node_tree.links.remove(l)
    for n in mt.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image and max(n.image.size) > 512: s = 512 / max(n.image.size); n.image.scale(int(n.image.size[0] * s), int(n.image.size[1] * s))
    mt.name = 'leaf' if o in leaves else 'bark'
    for v in o.data.vertices: v.co.z -= lo
print('TREE', sum(tri(o) for o in allp), 'tris, height', round(hi - lo, 2), 'grow', round(grow, 2), flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in allp: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=80, export_yup=True, export_normals=False)
# a look at it
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.render.resolution_x = 700; S.render.resolution_y = 900; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, 1, 1)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera = c; h = hi - lo; c.location = (0, -h * 1.9, h * .55); c.rotation_euler = (math.radians(89), 0, 0)
l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3; l.rotation_euler = (.8, .2, .6); S.collection.objects.link(l); S.render.filepath = out.replace('.glb', '.png'); bpy.ops.render.render(write_still=True)
