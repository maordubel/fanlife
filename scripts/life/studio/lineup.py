"""LIFE · studio: a line-up of source models in one light, to choose by eye. blender -b -P lineup.py -- <size in metres> <columns>
Reads $SRC/credits.json; writes $OUT/lineup.jpg and $OUT/lineup.json (triangles, materials, largest texture of each)."""
import json, math, os, sys
import bpy
from mathutils import Matrix, Vector
size, cols = float(sys.argv[-2]), int(sys.argv[-1]); SRC, OUT = os.environ['SRC'], os.environ['OUT']
bpy.ops.wm.read_factory_settings(use_empty=True)
rows = json.load(open(f'{SRC}/credits.json')); info = []
gx, gy = size * 1.35, size * 1.7
for i, r in enumerate(rows):
    f = r['file'] if r['file'].endswith('.glb') else next((os.path.join(r['file'], n) for n in os.listdir(r['file']) if n.endswith('.gltf')), None)
    if not f: continue
    before = set(bpy.data.objects)
    try: bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e: print('SKIP', r['name'], e); continue
    new = [o for o in bpy.data.objects if o not in before]; mesh = [o for o in new if o.type == 'MESH']
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in mesh for c in o.bound_box]
    lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts))); d = hi - lo; k = size / max(d)
    turn = Matrix.Rotation(math.radians(-30), 4, 'Z')  # both libraries face -y in Blender: towards the lens, a little aside
    M = Matrix.Translation((i % cols * gx, -(i // cols) * gy, 0)) @ turn @ Matrix.Scale(k, 4) @ Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
    for o in new:
        if o.parent is None: o.matrix_world = M @ o.matrix_world
    mats = {s.material for o in mesh for s in o.material_slots if s.material}
    tex = [n.image.size[0] for m in mats if m.use_nodes for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
    info.append({**r, 'n': i, 'triangles': sum(len(p.vertices) - 2 for o in mesh for p in o.data.polygons), 'materials': len(mats), 'texture': max(tex, default=0), 'metres': [round(x, 2) for x in d]})
json.dump(info, open(f'{OUT}/lineup.json', 'w'), indent=1, ensure_ascii=False)
n = math.ceil(len(rows) / cols); cx, cy = (cols - 1) * gx / 2, -(n - 1) * gy / 2
bpy.ops.mesh.primitive_plane_add(size=400, location=(cx, cy, 0)); g = bpy.data.materials.new('g'); g.use_nodes = True
g.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.32, .3, .27, 1); bpy.context.object.data.materials.append(g)
w = bpy.data.worlds.new('w'); w.use_nodes = True; s = w.node_tree.nodes.new('ShaderNodeTexSky'); s.sun_elevation = math.radians(32); s.sun_rotation = math.radians(210)
w.node_tree.links.new(s.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .22; bpy.context.scene.world = w
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(cols * gx, n * gy * 1.5) * 1.02; co = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(co)
v = Vector((0, -1, .85)).normalized(); co.location = Vector((cx, cy, size * .2)) + v * 200; co.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 600
sc = bpy.context.scene; sc.camera = co; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.view_settings.view_transform = 'AgX'; sc.render.resolution_x = 2000; sc.render.resolution_y = int(2000 * min(1.4, n * gy * .72 / (cols * gx)))
sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = f'{OUT}/lineup.jpg'; bpy.ops.render.render(write_still=True)
