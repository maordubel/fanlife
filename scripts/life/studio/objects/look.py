"""LIFE · studio: one source model on one sheet, to plan its refinement. blender -b -P look.py
For every row of $SRC/credits.json: front and rear three-quarter, side, and the same model with every material in its own
flat colour; its colour maps on a second sheet; materials and parts with triangles and boxes in $OUT/<n>-<name>.json."""
import colorsys, json, math, os, re
import bpy
from mathutils import Matrix, Vector
SRC, OUT = os.environ['SRC'], os.environ['OUT']
W, H = 760, 520


def pic(path, cam, centre, radius, az, el):
    v = Vector((math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    cam.location = centre + v * radius * 3.1; cam.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)


for i, r in enumerate(json.load(open(f'{SRC}/credits.json'))):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    f = r['file'] if r['file'].endswith('.glb') else next((os.path.join(r['file'], n) for n in os.listdir(r['file']) if n.endswith('.gltf')), None)
    if not f: continue
    tag = f"{i:02d}-{re.sub('[^a-z0-9]+', '-', r['name'].lower()).strip('-')[:28]}"
    try: bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e: print('SKIP', tag, e); continue
    bpy.context.view_layer.update()
    mesh = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.polygons]
    pts = [o.matrix_world @ Vector(c) for o in mesh for c in o.bound_box]
    lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts))); d = hi - lo; c = (lo + hi) / 2; k = 1 / max(d)
    fit = Matrix.Scale(k * 4, 4) @ Matrix.Translation(-Vector((c.x, c.y, lo.z)))
    for o in bpy.data.objects:
        if o.parent is None: o.matrix_world = fit @ o.matrix_world
    bpy.context.view_layer.update()
    mats, parts = {}, []
    for o in mesh:
        per = {}
        for p in o.data.polygons:
            m = o.material_slots[p.material_index].material if o.material_slots else None; n = m.name if m else '-'
            per[n] = per.get(n, 0) + len(p.vertices) - 2
        for n, t in per.items(): mats.setdefault(n, {'tri': 0})['tri'] += t
        b = [fit @ Vector(q) for q in []] or [o.matrix_world @ Vector(q) for q in o.bound_box]
        parts.append({'part': o.name, 'tri': sum(per.values()), 'mats': per, 'lo': [round(min(q[a] for q in b), 2) for a in range(3)], 'hi': [round(max(q[a] for q in b), 2) for a in range(3)], 'uv': len(o.data.uv_layers), 'skin': any(x.type == 'ARMATURE' for x in o.modifiers)})
    seen = []
    for m in bpy.data.materials:
        if m.name not in mats or not m.use_nodes: continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        ims = [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
        mats[m.name].update(blend=m.blend_method, images=[f'{x.name}:{x.size[0]}x{x.size[1]}' for x in ims])
        if b: mats[m.name].update(colour=[round(x, 3) for x in b.inputs['Base Color'].default_value], rough=round(b.inputs['Roughness'].default_value, 2), metal=round(b.inputs['Metallic'].default_value, 2), alpha=round(b.inputs['Alpha'].default_value, 2), base=(b.inputs['Base Color'].links[0].from_node.name if b.inputs['Base Color'].links else None))
        seen += [x for x in ims if x not in seen]
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.image_settings.file_format = 'JPEG'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .68, .78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9; sc.world = w
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.data.angle = .03; sun.rotation_euler = (math.radians(48), 0, math.radians(35)); sc.collection.objects.link(sun)
    cd = bpy.data.cameras.new('c'); cd.lens = 50; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    dd = d * k * 4; mid = Vector((0, 0, dd.z / 2)); rad = dd.length / 2
    front = 0 if dd.x > dd.y else 90
    shots = [(front + 38, 16), (front + 218, 16), (front + 90, 8)]
    files = []
    for n, (a, e) in enumerate(shots): p = f'/tmp/{tag}-{n}.jpg'; pic(p, cam, mid, rad, a, e); files.append(p)
    names = sorted(mats, key=lambda n: -mats[n]['tri'])
    for q, n in enumerate(names):
        m = bpy.data.materials.get(n)
        if not m: continue
        m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], u.inputs[0])
        col = colorsys.hsv_to_rgb(q * .381 % 1, .85 if q % 2 == 0 else .45, 1 if q % 3 else .6); e.inputs[0].default_value = (*col, 1); mats[n]['flat'] = [round(x * 255) for x in col]
    sc.view_settings.view_transform = 'Standard'; sc.cycles.samples = 4; sc.cycles.use_denoising = False
    p = f'/tmp/{tag}-3.jpg'; pic(p, cam, mid, rad, *shots[0]); files.append(p)
    tx = []
    for q, im in enumerate(seen[:15]):
        try:
            x = im.copy(); x.scale(256, 256); x.file_format = 'JPEG'; x.filepath_raw = f'/tmp/{tag}-t{q}.jpg'; x.save(); tx.append((x.filepath_raw, im.name))
        except Exception as e: print('no map', im.name, e)
    json.dump({**r, 'metres': [round(x, 3) for x in d], 'triangles': sum(p['tri'] for p in parts), 'materials': mats, 'parts': sorted(parts, key=lambda p: -p['tri'])[:90], 'files': files, 'maps': tx}, open(f'/tmp/look-{tag}.json', 'w'))
    print('OK', tag, sum(p['tri'] for p in parts), len(mats), flush=True)
