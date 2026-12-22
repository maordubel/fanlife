"""
LIFE · the hero from his picture (owner, 22.12.2026: target/hero9-apose.jpg is the standard for every person).

  blender -b --factory-startup --python-exit-code 1 -P scripts/life/blender/characters/hero_photo.py -- \
      <look.raw.glb> <photo-dir from photo_classes.py> <out.glb> [--size 1024] [--samples 8] [--shots <prefix>]

  1. fit: the body stands in the picture's frame (soles and eye line on the photo's), its arms turned to the photo's;
  2. paint: every part takes its own picture (photo_classes.py) projected from the front; its back takes the same picture
     seen from behind (the face never: the back of the head and neck take skin), blended across the sides by the surface's
     own direction; the trim and the shoes take flat colours sampled from the photo; baked into each part's own UV map;
  3. relief and roughness from the painted pictures (fine fabric and skin relief from their own light and dark);
  4. hair: layered cards with a strand picture, in clumps that fall from the crown and curl, over a dark cap (no fused locks);
  5. the export keeps the skeleton, every node and material name and the face's morphs (the hero's look file, as before).
"""
import math, sys, json, random
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, PHOTO, OUT = argv[0], Path(argv[1]), argv[2]
def opt(name, default): return type(default)(argv[argv.index(name) + 1]) if name in argv else default
SIZE, SAMPLES, SHOTS = opt('--size', 1024), opt('--samples', 8), opt('--shots', '')
meta = json.load(open(PHOTO / 'meta.json')); W, H = meta['size']
def log(*a): print('[hero]', *a, flush=True)
random.seed(9)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True, merge_vertices=True)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); pb = rig.pose.bones
for o in list(bpy.data.objects):
    if o.type == 'MESH' and (o.name in ('Acc_backpack', 'Look_scarf', 'Hair') or o.name.startswith(('Acc_', 'Look_'))): bpy.data.objects.remove(o, do_unlink=True)
parts = {o.name: o for o in bpy.data.objects if o.type == 'MESH' and o.parent == rig}
log('parts', sorted(parts))
dg = lambda: bpy.context.evaluated_depsgraph_get()
def verts(o):
    e = o.evaluated_get(dg()); m = e.to_mesh(); mw = np.array(o.matrix_world)
    co = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', co); e.to_mesh_clear()
    return co.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]
allv = lambda: np.vstack([verts(o) for o in parts.values()])

# ------------------------------------------------------------------------------------------------ 1. fit to the picture
v = allv(); zmin = v[:, 2].min()
eyez = verts(parts['Eyes'])[:, 2].mean()
mpp = (eyez - zmin) / (meta['bottom'] - meta['eye_y'])          # metres per photo pixel
cx = meta['face']['centre'][0]
def to_img(p):  # a world point (front view, looking +Y) to photo pixels
    return (cx + p[0] / mpp, meta['bottom'] - (p[2] - zmin) / mpp)
cam_f = bpy.data.objects.new('cam_front', bpy.data.cameras.new('cam_front')); sc.collection.objects.link(cam_f)
cam_f.data.type = 'ORTHO'; cam_f.data.ortho_scale = max(W, H) * mpp
# the camera's centre in world: photo centre (W/2, H/2)
cxw = (W / 2 - cx) * mpp; czw = zmin + (meta['bottom'] - H / 2) * mpp
cam_f.location = (cxw, -4, czw); cam_f.rotation_euler = (math.radians(90), 0, 0)
cam_b = bpy.data.objects.new('cam_back', bpy.data.cameras.new('cam_back')); sc.collection.objects.link(cam_b)
cam_b.data.type = 'ORTHO'; cam_b.data.ortho_scale = cam_f.data.ortho_scale
cam_b.location = (-cxw, 4, czw); cam_b.rotation_euler = (math.radians(90), 0, math.radians(180))
sc.render.resolution_x, sc.render.resolution_y = W, H

def turn(name, ang):
    b = pb[name]; b.rotation_mode = 'QUATERNION'
    axis = (rig.matrix_world.to_quaternion() @ b.bone.matrix_local.to_quaternion()).inverted() @ Vector((0, 1, 0))
    b.rotation_quaternion = Quaternion(axis, ang) @ b.rotation_quaternion; bpy.context.view_layer.update()
for arm, sign, hand in (('upperarm_l', 1, 'hand_right'), ('upperarm_r', -1, 'hand_left')):
    # the character's left is the picture's right (he faces us)
    for it in range(3):
        sh = rig.matrix_world @ pb[arm].head; v = allv(); side = v[(v[:, 0] * sign) > abs(sh.x)]
        tip = side[np.argmax(side[:, 0] * sign)]
        a_mesh = math.atan2(sh.z - tip[2], abs(tip[0] - sh.x))
        hx, hy = meta[hand]; sx, sy = to_img(sh)
        a_img = math.atan2(hy - sy, abs(hx - sx))
        turn(arm, sign * (a_mesh - a_img) * -1)
    log(f'{arm}: mesh {math.degrees(a_mesh):.1f}° → photo {math.degrees(a_img):.1f}°')

# ------------------------------------------------------------------------------------------------ 2. paint
def img(name, path=None, size=None, data=False):
    if path: im = bpy.data.images.load(str(path)); im.name = name
    else: im = bpy.data.images.new(name, size, size, alpha=False)
    if data: im.colorspace_settings.name = 'Non-Color'
    return im
photo = {k: img('ph_' + k, PHOTO / f'{k}.png') for k in ('face', 'skin', 'hair', 'top', 'trousers')}
CLASS = {'skin': 'skin', 'tint_top': 'top', 'look-hta-pogi-8_clothes_0': 'trousers', 'tint_inner': 'top'}
FLAT = {'tint_trim': meta['flat']['trim'], 'look-hta-pogi-8_brows': [0.07, 0.045, 0.03]}
TINT = {'look-hta-pogi-8_shoes': meta['flat']['shoes']}
for o in parts.values():
    for uvn, cam in (('proj', cam_f), ('projb', cam_b)):
        if uvn not in o.data.uv_layers: o.data.uv_layers.new(name=uvn)
        md = o.modifiers.new(uvn, 'UV_PROJECT'); md.uv_layer = uvn; md.projector_count = 1; md.projectors[0].object = cam
        md.aspect_x, md.aspect_y = (W / H, 1) if W > H else (1, H / W)
    o.data.uv_layers.active = o.data.uv_layers[0]
    o['is_head'] = 1.0 if o.name == 'Head' else 0.0
baked = {}
def principled(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def setup(m):
    """the bake picture of one material: what it shows from the photo, through the front and back projections"""
    if m.name not in CLASS and m.name not in FLAT and m.name not in TINT: return None  # eyes, lashes, teeth keep their own
    nt = m.node_tree; N = nt.nodes; L = nt.links
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    src_tex = next((n for n in N if n.type == 'TEX_IMAGE' and n.image and any(l.to_node.type == 'BSDF_PRINCIPLED' and l.to_socket.name == 'Base Color' for l in n.outputs[0].links)), None)
    emit = N.new('ShaderNodeEmission'); bake_out = N.new('ShaderNodeOutputMaterial'); bake_out.target = 'CYCLES'
    for n in N:
        if n.type == 'OUTPUT_MATERIAL' and n != bake_out: n.is_active_output = False
    bake_out.is_active_output = True; L.new(emit.outputs[0], bake_out.inputs['Surface'])
    name = m.name
    if name in CLASS:
        def proj(k, uvn, flip):
            uv = N.new('ShaderNodeUVMap'); uv.uv_map = uvn; t = N.new('ShaderNodeTexImage'); t.image = photo[k]; t.extension = 'EXTEND'
            if flip:
                sep = N.new('ShaderNodeSeparateXYZ'); inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
                comb = N.new('ShaderNodeCombineXYZ'); L.new(uv.outputs[0], sep.inputs[0]); L.new(sep.outputs[0], inv.inputs[1])
                L.new(inv.outputs[0], comb.inputs[0]); L.new(sep.outputs[1], comb.inputs[1]); L.new(comb.outputs[0], t.inputs[0])
            else: L.new(uv.outputs[0], t.inputs[0])
            return t.outputs[0]
        k = CLASS[name]
        front = proj(k, 'proj', False); back = proj(k, 'projb', True)
        if name == 'skin':  # the head's front takes the face picture
            att = N.new('ShaderNodeAttribute'); att.attribute_type = 'OBJECT'; att.attribute_name = 'is_head'
            mixf = N.new('ShaderNodeMix'); mixf.data_type = 'RGBA'; L.new(att.outputs['Fac'], mixf.inputs['Factor'])
            L.new(front, mixf.inputs[6]); L.new(proj('face', 'proj', False), mixf.inputs[7]); front = mixf.outputs[2]
        geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep.inputs[0])
        ramp = N.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = 0.25; ramp.inputs['From Max'].default_value = -0.2
        L.new(sep.outputs[1], ramp.inputs['Value'])  # normal.y < 0: facing the front camera (he faces -Y)
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(ramp.outputs[0], mix.inputs['Factor'])
        L.new(back, mix.inputs[6]); L.new(front, mix.inputs[7]); L.new(mix.outputs[2], emit.inputs['Color'])
    elif name in FLAT:
        emit.inputs['Color'].default_value = (*FLAT[name], 1)
        if src_tex:  # keep the knit's light and dark
            mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 0.35
            mul.inputs[6].default_value = (*FLAT[name], 1); L.new(src_tex.outputs[0], mul.inputs[7]); L.new(mul.outputs[2], emit.inputs['Color'])
    elif name in TINT and src_tex:
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs['Factor'].default_value = 0.55
        L.new(src_tex.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*TINT[name], 1); L.new(mix.outputs[2], emit.inputs['Color'])
    else: return None
    tgt = N.new('ShaderNodeTexImage'); tgt.image = img('hero_' + name, size=SIZE); N.active = tgt
    baked[name] = (tgt.image, src_tex, out, bake_out, emit)
    return tgt
for m in {s.material for o in parts.values() for s in o.material_slots if s.material}: setup(m)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'
bpy.ops.object.select_all(action='DESELECT')
todo = [o for o in parts.values() if any(s.material and s.material.name in baked for s in o.material_slots)]
for o in todo: o.select_set(True)
bpy.context.view_layer.objects.active = todo[0]
sc.render.bake.use_selected_to_active = False
bpy.ops.object.bake(type='EMIT', margin=8, use_clear=True)
log('painted', sorted(baked))

# ------------------------------------------------------------------------------------------------ 3. relief and roughness
def blur(a, r):
    k = 2 * r + 1; c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode='edge'), 0); a = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(a, ((0, 0), (r + 1, r)), mode='edge'), 1); return (c[:, k:] - c[:, :-k]) / k
ROUGH = {'skin': 0.52, 'tint_top': 0.86, 'look-hta-pogi-8_clothes_0': 0.8, 'tint_trim': 0.84, 'look-hta-pogi-8_shoes': 0.62}
STR = {'skin': 1.2, 'tint_top': 3.0, 'look-hta-pogi-8_clothes_0': 4.0, 'tint_trim': 2.0, 'look-hta-pogi-8_shoes': 2.0}
for name, (im, src_tex, out, bake_out, emit) in baked.items():
    n = im.size[0]; px = np.empty(n * n * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(n, n, 4)
    lum = px[..., :3] @ np.array([0.3, 0.59, 0.11])
    hp = lum - blur(lum, 6); hp = hp / (np.abs(hp).max() + 1e-6)
    gx = np.roll(hp, -1, 1) - np.roll(hp, 1, 1); gy = np.roll(hp, -1, 0) - np.roll(hp, 1, 0)
    s_ = STR.get(name, 2.0); nrm = np.dstack([-gx * s_, -gy * s_, np.ones_like(hp)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    nm = img('hero_' + name + '_n', size=n, data=True); nm.pixels.foreach_set(np.dstack([nrm * 0.5 + 0.5, np.ones_like(hp)]).astype(np.float32).ravel())
    r0 = ROUGH.get(name, 0.8); rough = np.clip(r0 + 0.12 * (blur(np.abs(hp), 3) - 0.1) - 0.08 * (lum - lum.mean()), 0.25, 1.0)
    orm = img('hero_' + name + '_orm', size=n, data=True); orm.pixels.foreach_set(np.dstack([np.ones_like(hp), rough, np.zeros_like(hp), np.ones_like(hp)]).astype(np.float32).ravel())
    m = bpy.data.materials[name]; N = m.node_tree.nodes; L = m.node_tree.links; bs = principled(m)
    N.remove(bake_out); N.remove(emit); out.is_active_output = True
    col = N.new('ShaderNodeTexImage'); col.image = im; L.new(col.outputs[0], bs.inputs['Base Color'])
    if src_tex: N.remove(src_tex)
    tn = N.new('ShaderNodeTexImage'); tn.image = nm; nmap = N.new('ShaderNodeNormalMap'); L.new(tn.outputs[0], nmap.inputs['Color']); L.new(nmap.outputs[0], bs.inputs['Normal'])
    to = N.new('ShaderNodeTexImage'); to.image = orm; sp = N.new('ShaderNodeSeparateColor'); L.new(to.outputs[0], sp.inputs[0]); L.new(sp.outputs[1], bs.inputs['Roughness'])
    bs.inputs['Metallic'].default_value = 0.0
    for l in list(bs.inputs['Metallic'].links): m.node_tree.links.remove(l)
    for nd in list(N):
        if nd.type == 'TEX_IMAGE' and nd.image and nd.image.name.startswith('ph_'): N.remove(nd)
for o in parts.values():
    for md in [m for m in o.modifiers if m.type == 'UV_PROJECT']: o.modifiers.remove(md)
    for uvn in ('proj', 'projb'):
        if uvn in o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[uvn])
for b in pb: b.rotation_quaternion = (1, 0, 0, 0)
bpy.context.view_layer.update()

# ------------------------------------------------------------------------------------------------ 4. hair: cards over a dark cap
head = parts['Head']; hv = verts(head)
browz = eyez + 0.022
def strands(n=512):
    """a 2x2 atlas of hair clumps: many fine strands, tapered tips, darker roots, a few lighter hairs"""
    a = np.zeros((n, n, 4), np.float32); rng = np.random.default_rng(3); h2 = n // 2
    for q in range(4):
        ox, oy = (q % 2) * h2, (q // 2) * h2
        for s in range(140 + 40 * q):
            x0 = rng.uniform(0.08, 0.92) * h2; amp = rng.uniform(1, 5); ph = rng.uniform(0, 6.3); length = rng.uniform(0.6, 1.0)
            wv = rng.uniform(0.7, 1.6); shade = rng.uniform(0.6, 1.25)
            for y in range(int(h2 * length)):
                t = y / h2; x = x0 + amp * math.sin(t * 9 * wv + ph) + (t ** 2) * rng.normal(0, 0.3)
                xi = int(ox + x); yi = oy + y
                if 0 <= xi < n and 0 <= yi < n:
                    taper = 1 - max(0, (t - length * 0.7) / (length * 0.3 + 1e-6))
                    c = np.array([0.075, 0.048, 0.032]) * shade * (0.75 + 0.5 * t)
                    al = 0.9 * taper
                    a[yi, xi, :3] = a[yi, xi, :3] * (1 - al) + c * al; a[yi, xi, 3] = max(a[yi, xi, 3], al)
                    if xi + 1 < n: a[yi, xi + 1, :3] = c * 0.8; a[yi, xi + 1, 3] = max(a[yi, xi + 1, 3], al * 0.5)
    im = img('hero_hair_strands', size=n); im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(a[::-1].ravel()); return im
hair_im = strands()
hm = bpy.data.materials.new('hair'); hm.use_nodes = True; N = hm.node_tree.nodes; L = hm.node_tree.links; bs = N['Principled BSDF']
t = N.new('ShaderNodeTexImage'); t.image = hair_im; L.new(t.outputs['Color'], bs.inputs['Base Color']); L.new(t.outputs['Alpha'], bs.inputs['Alpha'])
bs.inputs['Roughness'].default_value = 0.42; bs.inputs['Metallic'].default_value = 0.0
hm.blend_method = 'HASHED'; hm.use_backface_culling = False
cap_m = bpy.data.materials.new('hair_cap'); cap_m.use_nodes = True; cap_m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.045, 0.028, 0.019, 1)
cap_m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
# the cap: the scalp's faces above the brow line and behind the face, pushed out 3 mm
bm = bmesh.new(); bm.from_mesh(head.data); bm.verts.ensure_lookup_table()
mwh = head.matrix_world; ev = hv
face_c = Vector((0, ev[:, 1].min(), eyez))
def on_scalp(i):
    p = ev[i]
    y0 = ev[:, 1].min()
    if p[1] < y0 + 0.05: return p[2] > browz + 0.012          # the forehead: hair starts above the brow
    if p[1] < y0 + 0.09: return p[2] > eyez + 0.01           # the temples
    return p[2] > eyez - 0.075                               # behind the ears, down to the nape
keep = [f for f in bm.faces if all(on_scalp(v.index) for v in f.verts)]
cap_bm = bmesh.new(); vm = {}
for f in keep:
    vs = []
    for v_ in f.verts:
        if v_.index not in vm:
            p = Vector(ev[v_.index]); nrm = (mwh.to_3x3() @ v_.normal).normalized()
            vm[v_.index] = cap_bm.verts.new(p + nrm * 0.003)
        vs.append(vm[v_.index])
    try: cap_bm.faces.new(vs)
    except ValueError: pass
cap_me = bpy.data.meshes.new('Hair'); cap_bm.to_mesh(cap_me); cap_bm.free(); bm.free()
cap_me.materials.append(cap_m)
cap = bpy.data.objects.new('Hair', cap_me); sc.collection.objects.link(cap)
cap_me.calc_loop_triangles()
cv = np.array([v.co[:] for v in cap_me.vertices]); crown = Vector((0, cv[:, 1].mean() + 0.01, cv[:, 2].max()))
bvh = BVHTree.FromObject(cap, dg())
tris = [(tuple(t.vertices), t.area) for t in cap_me.loop_triangles]; areas = np.array([a for _, a in tris]); areas /= areas.sum()
cards = bmesh.new(); uvl = cards.loops.layers.uv.new('UVMap')
def card(p, nrm, layer):
    flow = (p - crown); flow -= nrm * flow.dot(nrm)
    if flow.length < 1e-4: flow = Vector((0, -1, 0))
    flow.normalize(); grav = Vector((0, 0, -1)); grav -= nrm * grav.dot(nrm)
    if grav.length > 1e-4: flow = (flow * 0.6 + grav.normalized() * 0.4).normalized()
    if p.y < cv[:, 1].min() + 0.045: flow = (Vector((random.uniform(-0.5, 0.5), -0.25, -1))).normalized()  # the fringe falls forward and down  # the fringe falls forward
    side = nrm.cross(flow).normalized()
    L_ = random.uniform(0.035, 0.06) * (1.0 + 0.15 * layer); w_ = random.uniform(0.02, 0.032)
    front = p.y < cv[:, 1].min() + 0.045
    if front: L_ = min(L_, max(0.012, p.z - (browz + 0.004)))  # the fringe stops above the brows: the face stays open
    lift = 0.002 + 0.0035 * layer; curl = random.uniform(0.004, 0.009); ph = random.uniform(0, 6.3); segs = 5
    q = random.randrange(4); u0, v0 = (q % 2) * 0.5, (q // 2) * 0.5
    rows = []
    for i in range(segs + 1):
        t_ = i / segs
        c = p + nrm * (lift + 0.005 * t_ * (1 + 0.5 * layer) * math.sin(t_ * 2.4)) + flow * (L_ * t_) + side * (curl * math.sin(ph + t_ * 7.5)) + nrm * curl * 0.6 * math.cos(ph + t_ * 7.5)
        ww = w_ * (1 - 0.35 * t_)
        a_ = cards.verts.new(c - side * ww / 2); b_ = cards.verts.new(c + side * ww / 2); rows.append((a_, b_, t_))
    for i in range(segs):
        f = cards.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
        for lp, (uu, vv) in zip(f.loops, ((0, rows[i][2]), (1, rows[i][2]), (1, rows[i + 1][2]), (0, rows[i + 1][2]))):
            lp[uvl].uv = (u0 + 0.5 * uu, v0 + 0.5 * (1 - vv))
for layer, count in ((0, 220), (1, 160), (2, 90)):
    for k in range(count):
        ti = np.random.choice(len(tris), p=areas); (a_, b_, c_), _ = tris[ti]
        r1, r2 = random.random(), random.random()
        if r1 + r2 > 1: r1, r2 = 1 - r1, 1 - r2
        p = Vector(cv[a_]) * (1 - r1 - r2) + Vector(cv[b_]) * r1 + Vector(cv[c_]) * r2
        loc, nrm, _, _ = bvh.find_nearest(p)
        if loc is None: continue
        if nrm.dot(loc - Vector((0, cv[:, 1].mean(), cv[:, 2].mean()))) < 0: nrm = -nrm
        card(loc, nrm, layer)
cards_me = bpy.data.meshes.new('Hair_cards'); cards.to_mesh(cards_me); cards.free(); cards_me.materials.append(hm)
cards_o = bpy.data.objects.new('Hair_cards', cards_me); sc.collection.objects.link(cards_o)
bpy.ops.object.select_all(action='DESELECT'); cap.select_set(True); cards_o.select_set(True); bpy.context.view_layer.objects.active = cap
bpy.ops.object.join(); hair = cap
hair.parent = rig; hair.matrix_parent_inverse = rig.matrix_world.inverted()
hg = hair.vertex_groups.new(name='head'); hg.add(list(range(len(hair.data.vertices))), 1.0, 'REPLACE')
md = hair.modifiers.new('rig', 'ARMATURE'); md.object = rig
parts['Hair'] = hair
log('hair: cap + cards,', len(hair.data.polygons), 'faces')

tri = sum(len(p.vertices) - 2 for o in parts.values() for p in o.data.polygons)
log('triangles', tri)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=False, export_skins=True, export_morph=True, export_morph_normal=False,
                          export_animations=False, export_image_format='WEBP', export_image_quality=80, export_yup=True, export_extras=True,
                          export_tangents=False, export_def_bones=False)
log('wrote', OUT)

# ------------------------------------------------------------------------------------------------ 5. the picture in game light
if SHOTS:
    for c in (cam_f, cam_b): bpy.data.objects.remove(c, do_unlink=True)
    sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    sc.render.resolution_x, sc.render.resolution_y = 600, 900; sc.render.film_transparent = False
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.8; sun.data.color = (1, 0.9, 0.78); sun.data.angle = math.radians(3)
    sun.rotation_euler = (math.radians(50), 0, math.radians(-30)); sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bgn = sc.world.node_tree.nodes['Background']
    bgn.inputs['Color'].default_value = (0.62, 0.72, 0.86, 1); bgn.inputs['Strength'].default_value = 0.7
    g = bpy.data.meshes.new('g'); g.from_pydata([(-5, -5, zmin), (5, -5, zmin), (5, 5, zmin), (-5, 5, zmin)], [], [(0, 1, 2, 3)])
    go = bpy.data.objects.new('ground', g); sc.collection.objects.link(go)
    gm = bpy.data.materials.new('pave'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.36, 0.33, 0.29, 1); g.materials.append(gm)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    top = allv()[:, 2].max(); mid = (top + zmin) / 2
    def shoot(tag, eye, at, lens):
        cam.data.lens = lens; cam.location = Vector(eye); cam.rotation_euler = (Vector(at) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{SHOTS}-{tag}.png'; bpy.ops.render.render(write_still=True); log('shot', sc.render.filepath)
    shoot('back', (0.4, 3.6, mid + 0.25), (0, 0, mid), 50)
    shoot('front', (-0.3, -3.6, mid + 0.25), (0, 0, mid), 50)
    shoot('side', (3.6, -0.3, mid + 0.25), (0, 0, mid), 50)
    hz = eyez
    sc.render.resolution_x, sc.render.resolution_y = 600, 600
    shoot('face', (-0.12, -0.75, hz + 0.03), (0, 0, hz - 0.01), 70)
