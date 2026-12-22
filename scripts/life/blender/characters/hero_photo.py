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
CLASS = {'skin': 'skin', 'look-hta-pogi-8_clothes_0': 'trousers'}
FLAT = {'look-hta-pogi-8_brows': [0.07, 0.045, 0.03]}
CLOTH = {'tint_top', 'tint_trim'}
TINT = {'look-hta-pogi-8_shoes': meta['flat']['shoes']}
for o in parts.values():
    for uvn, cam in (('proj', cam_f), ('projb', cam_b)):
        if uvn not in o.data.uv_layers: o.data.uv_layers.new(name=uvn)
        md = o.modifiers.new(uvn, 'UV_PROJECT'); md.uv_layer = uvn; md.projector_count = 1; md.projectors[0].object = cam
        md.aspect_x, md.aspect_y = (W / H, 1) if W > H else (1, H / W)
    o.data.uv_layers.active = o.data.uv_layers[0]
    o['is_head'] = 1.0 if o.name == 'Head' else 0.0
# the shirt as one cloth (coordinator, 22.12.2026: front and back projections met in pale pinched patches at the shoulders):
# one red sampled from the photo, the knit's own light and dark, and the cloth's folds from its own occlusion
RED = [c ** 2.2 for c in meta['red']]
log('shirt red (linear)', [round(c, 3) for c in RED])
TRIM = [c ** 2.2 for c in meta['flat']['trim']]; CREAM = [c ** 2.2 for c in meta['flat']['shoes']]
# the sleeve reaches mid upper arm (the look's shirt stops at the shoulder): painted on the arm's skin, with its white cuff
body = parts['Body']; bv = verts(body)
sleeve = np.zeros(len(bv)); cuff = np.zeros(len(bv))
for side in ('l', 'r'):
    b = pb['upperarm_' + side]; hd = np.array(rig.matrix_world @ b.head); tl = np.array(rig.matrix_world @ b.tail)
    ax = tl - hd; ln = np.linalg.norm(ax); ax /= ln
    g = body.vertex_groups.get('upperarm_' + side)
    w = np.zeros(len(bv))
    if g:
        for v in body.data.vertices:
            for ge in v.groups:
                if ge.group == g.index: w[v.index] = ge.weight
    t = ((bv - hd) @ ax) / ln
    on = w > 0.25
    sleeve[on & (t < 0.40)] = 1.0
    cuff[on & (t >= 0.40) & (t < 0.47)] = 1.0
for nm_, arr in (('sleeve', sleeve), ('cuff', cuff)):
    at = body.data.attributes.new(nm_, 'FLOAT', 'POINT'); at.data.foreach_set('value', arr.astype(np.float32))
log('sleeve verts', int(sleeve.sum()), 'cuff verts', int(cuff.sum()))
sh = verts(parts['Shoes']); FOOTX = float(np.abs(sh[:, 0]).mean())
baked = {}
def principled(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def setup(m):
    """the bake picture of one material: what it shows from the photo, through the front and back projections"""
    if m.name not in CLASS and m.name not in FLAT and m.name not in TINT and m.name not in CLOTH: return None  # eyes, lashes, teeth keep their own
    nt = m.node_tree; N = nt.nodes; L = nt.links
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    src_tex = next((n for n in N if n.type == 'TEX_IMAGE' and n.image and any(l.to_node.type == 'BSDF_PRINCIPLED' and l.to_socket.name == 'Base Color' for l in n.outputs[0].links)), None)
    emit = N.new('ShaderNodeEmission'); bake_out = N.new('ShaderNodeOutputMaterial'); bake_out.target = 'CYCLES'
    for n in N:
        if n.type == 'OUTPUT_MATERIAL' and n != bake_out: n.is_active_output = False
    bake_out.is_active_output = True; L.new(emit.outputs[0], bake_out.inputs['Surface'])
    name = m.name
    def rgb(c): n_ = N.new('ShaderNodeRGB'); n_.outputs[0].default_value = (*c, 1); return n_.outputs[0]
    def mix(fac, a, b, blend='MIX'):
        n_ = N.new('ShaderNodeMix'); n_.data_type = 'RGBA'; n_.blend_type = blend
        if isinstance(fac, float): n_.inputs['Factor'].default_value = fac
        else: L.new(fac, n_.inputs['Factor'])
        for i, x in ((6, a), (7, b)):
            if isinstance(x, (list, tuple)): n_.inputs[i].default_value = (*x, 1)
            else: L.new(x, n_.inputs[i])
        return n_.outputs[2]
    def math_(op, a, b=None, clamp=False):
        n_ = N.new('ShaderNodeMath'); n_.operation = op; n_.use_clamp = clamp
        for i, x in ((0, a), (1, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n_.inputs[i].default_value = x
            else: L.new(x, n_.inputs[i])
        return n_.outputs[0]
    def pos(i): g_ = N.new('ShaderNodeNewGeometry'); sp_ = N.new('ShaderNodeSeparateXYZ'); L.new(g_.outputs['Position'], sp_.inputs[0]); return sp_.outputs[i]
    def nrm_(i): g_ = N.new('ShaderNodeNewGeometry'); sp_ = N.new('ShaderNodeSeparateXYZ'); L.new(g_.outputs['Normal'], sp_.inputs[0]); return sp_.outputs[i]
    def cloth():
        """the shirt's red with the knit and the folds (occlusion)"""
        c = rgb(RED)
        if knit is not None: c = mix(0.28, c, knit, 'MULTIPLY')
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = 0.05
        shade = mix(math_('ADD', math_('MULTIPLY', ao.outputs['AO'], 0.4), 0.6), [0.0, 0.0, 0.0], [1, 1, 1])  # 0.6 in a fold, 1 in the open
        return mix(1.0, c, shade, 'MULTIPLY')
    knit = src_tex.outputs[0] if (src_tex and name == 'tint_top') else None
    if name == 'tint_top':
        L.new(cloth(), emit.inputs['Color'])
    elif name == 'tint_trim':  # the collar stays white; the old short sleeve's cuff, now inside the longer sleeve, is the cloth
        knit = None
        far = math_('GREATER_THAN', math_('ABSOLUTE', pos(0)), 0.10)
        L.new(mix(far, rgb(TRIM), cloth()), emit.inputs['Color'])
    elif name in TINT:  # canvas shoes: rubber sole and its tan stripe, cream canvas, white laces over the instep
        zs = math_('SUBTRACT', pos(2), float(zmin))
        canvas = mix(0.45, src_tex.outputs[0], CREAM) if src_tex else rgb(CREAM)
        sole = math_('LESS_THAN', zs, 0.022); stripe = math_('MULTIPLY', math_('GREATER_THAN', zs, 0.022), math_('LESS_THAN', zs, 0.029))
        lacezone = math_('MULTIPLY', math_('MULTIPLY', math_('GREATER_THAN', nrm_(2), 0.45), math_('GREATER_THAN', zs, 0.035)),
                         math_('LESS_THAN', math_('ABSOLUTE', math_('SUBTRACT', math_('ABSOLUTE', pos(0)), FOOTX)), 0.013))
        laces = math_('MULTIPLY', lacezone, math_('GREATER_THAN', math_('SINE', math_('MULTIPLY', pos(1), 420.0)), 0.2))
        gap = math_('MULTIPLY', lacezone, math_('LESS_THAN', math_('SINE', math_('MULTIPLY', pos(1), 420.0)), -0.6))
        c = mix(sole, canvas, [0.93, 0.92, 0.88]); c = mix(stripe, c, [0.36, 0.22, 0.12]); c = mix(gap, c, [0.35, 0.33, 0.30]); c = mix(laces, c, [0.97, 0.97, 0.95])
        L.new(c, emit.inputs['Color'])
    elif name in CLASS:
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
        mixn = N.new('ShaderNodeMix'); mixn.data_type = 'RGBA'; L.new(ramp.outputs[0], mixn.inputs['Factor'])
        L.new(back, mixn.inputs[6]); L.new(front, mixn.inputs[7]); res = mixn.outputs[2]
        if name == 'skin':
            bright = N.new('ShaderNodeBrightContrast'); bright.inputs['Bright'].default_value = 0.035; L.new(res, bright.inputs['Color'])
            res = bright.outputs[0]                                     # the skin a step lighter (coordinator)
            a1 = N.new('ShaderNodeAttribute'); a1.attribute_name = 'sleeve'; a2 = N.new('ShaderNodeAttribute'); a2.attribute_name = 'cuff'
            knit = None; res = mix(a1.outputs['Fac'], res, cloth()); res = mix(a2.outputs['Fac'], res, rgb(TRIM))
        L.new(res, emit.inputs['Color'])
    elif name in FLAT:
        emit.inputs['Color'].default_value = (*FLAT[name], 1)
        if src_tex:  # keep the knit's light and dark
            mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 0.35
            mul.inputs[6].default_value = (*FLAT[name], 1); L.new(src_tex.outputs[0], mul.inputs[7]); L.new(mul.outputs[2], emit.inputs['Color'])
    else: return None
    tgt = N.new('ShaderNodeTexImage'); tgt.image = img('hero_' + name, size=SIZE); N.active = tgt
    baked[name] = (tgt.image, src_tex, out, bake_out, emit)
    return tgt
for m in {s.material for o in parts.values() for s in o.material_slots if s.material}: setup(m)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.device = 'CPU'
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

# ------------------------------------------------------------------------------------------------ 4. hair: a modelled volume of locks
# (coordinator, 22.12.2026: dense, wavy, dark brown, with volume and a clean outline; no see-through crown. Ragged cards
#  over a cap showed the scalp.) The scalp above the hairline is lifted into a shell of thick locks: a volume that rises
#  toward the crown and the back, grooved into locks that fall from the crown and wave, opaque, with strand relief in its
#  pictures. A few short cards only at the hairline and the nape soften the outline.
from mathutils import noise as mnoise
head = parts['Head']; hv = verts(head)
browz = eyez + 0.022
y0 = hv[:, 1].min()
def on_scalp(p):
    if p[1] < y0 + 0.05: return p[2] > browz + 0.010          # the forehead: hair starts above the brow
    if p[1] < y0 + 0.09: return p[2] > eyez + 0.008           # the temples
    return p[2] > eyez - 0.080                               # behind the ears, down to the nape
bm = bmesh.new(); bm.from_mesh(head.data); bm.verts.ensure_lookup_table()
mw3 = head.matrix_world.to_3x3()
keep = [f for f in bm.faces if all(on_scalp(hv[v.index]) for v in f.verts)]
sb = bmesh.new(); vm = {}
for f in keep:
    vs = []
    for v_ in f.verts:
        if v_.index not in vm: vm[v_.index] = sb.verts.new(Vector(hv[v_.index]))
        vs.append(vm[v_.index])
    try: sb.faces.new(vs)
    except ValueError: pass
bm.free()
bmesh.ops.subdivide_edges(sb, edges=sb.edges[:], cuts=1, use_grid_fill=True, smooth=0.6)
bmesh.ops.recalc_face_normals(sb, faces=sb.faces[:])
sb.normal_update()
P = np.array([v.co[:] for v in sb.verts]); ctr = Vector((P[:, 0].mean(), P[:, 1].mean() + 0.005, P[:, 2].min() + 0.02))
crown = Vector((0, P[:, 1].mean() + 0.012, P[:, 2].max()))
zlo, zhi = P[:, 2].min(), P[:, 2].max()
edge = {v for e in sb.edges if e.is_boundary for v in e.verts}
# how far each vertex is from the hairline (rings), so the volume grows from a clean edge
dist = {v: (0 if v in edge else 99) for v in sb.verts}
frontier = list(edge)
for ring in range(1, 8):
    nxt = []
    for v in frontier:
        for e in v.link_edges:
            o = e.other_vert(v)
            if dist[o] > ring: dist[o] = ring; nxt.append(o)
    frontier = nxt
LOCKS = 22
uv_of = {}
for v in sb.verts:
    p = v.co; n = v.normal.copy()
    if n.dot(p - ctr) < 0: n = -n
    d = p - crown; az = math.atan2(d.x, -d.y)            # around the head, 0 at the face
    pol = (p - ctr).angle(Vector((0, 0, 1)))               # from the crown down
    h = (p.z - zlo) / max(zhi - zlo, 1e-4)
    back = max(0.0, (p.y - y0 - 0.06) / 0.1)
    vol = 0.010 + 0.016 * h ** 0.8 + 0.006 * min(back, 1.0)  # rises toward the crown and the back
    grow = min(dist[v], 4) / 4.0
    lock = math.cos(az * LOCKS / 2 + 1.7 * mnoise.noise(Vector((p.x, p.y, p.z)) * 18) + pol * 2.2)  # locks winding as they fall
    wave = mnoise.noise(Vector((az * 1.3, pol * 7.0, 0.3)))
    off = 0.0015 + grow * (vol + 0.006 * lock + 0.005 * wave)
    v.co = p + n * off
    uv_of[v] = ((az / (2 * math.pi) + 0.5) * 3.0, pol / math.pi * 2.0)
uvl = sb.loops.layers.uv.new('UVMap')
for f in sb.faces:
    us = [uv_of[l.vert][0] for l in f.loops]
    for l in f.loops:
        u, w = uv_of[l.vert]
        if max(us) - min(us) > 1.5 and u < 1.5: u += 3.0     # no stretched face across the seam at the back
        l[uvl].uv = (u, w)
for f in sb.faces: f.smooth = True
shell_me = bpy.data.meshes.new('Hair'); sb.to_mesh(shell_me); sb.free()
# strand relief: fine strands running down the locks (v), in clumps, lighter tips at the crown's sheen
def hair_pics(n=512):
    rng = np.random.default_rng(5)
    x = np.arange(n)
    rows = np.zeros(n)
    for f, a in ((3, 0.35), (11, 0.25), (37, 0.2), (97, 0.12), (211, 0.08)):
        rows += a * np.sin(2 * np.pi * (x * f / n) + rng.uniform(0, 6.3))
    rows += 0.15 * rng.normal(size=n)
    hgt = np.tile(rows, (n, 1))
    wav = (np.sin(np.arange(n)[:, None] / n * 2 * np.pi * 4) * 6).astype(int)  # the strands wave along their length
    hgt = np.stack([np.roll(hgt[i], wav[i, 0]) for i in range(n)])
    hgt = (hgt - hgt.min()) / (hgt.max() - hgt.min())
    base = np.array([0.135, 0.085, 0.052])                     # dark brown, as the picture (not black)
    col = base[None, None, :] * (0.62 + 0.7 * hgt[..., None])
    gx = np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)
    nrm = np.dstack([-gx * 2.2, np.zeros_like(hgt), np.ones_like(hgt)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    rough = 0.55 + 0.2 * (1 - hgt)
    c = img('hero_hair', size=n); c.pixels.foreach_set(np.dstack([col, np.ones_like(hgt)]).astype(np.float32).ravel())
    nm = img('hero_hair_n', size=n, data=True); nm.pixels.foreach_set(np.dstack([nrm * 0.5 + 0.5, np.ones_like(hgt)]).astype(np.float32).ravel())
    orm = img('hero_hair_orm', size=n, data=True); orm.pixels.foreach_set(np.dstack([np.ones_like(hgt), rough, np.zeros_like(hgt), np.ones_like(hgt)]).astype(np.float32).ravel())
    return c, nm, orm
hc, hn, ho = hair_pics()
hm = bpy.data.materials.new('hair'); hm.use_nodes = True; N = hm.node_tree.nodes; L = hm.node_tree.links; bs = N['Principled BSDF']
t = N.new('ShaderNodeTexImage'); t.image = hc; L.new(t.outputs['Color'], bs.inputs['Base Color'])
tn = N.new('ShaderNodeTexImage'); tn.image = hn; nmap = N.new('ShaderNodeNormalMap'); L.new(tn.outputs[0], nmap.inputs['Color']); L.new(nmap.outputs[0], bs.inputs['Normal'])
to = N.new('ShaderNodeTexImage'); to.image = ho; sp = N.new('ShaderNodeSeparateColor'); L.new(to.outputs[0], sp.inputs[0]); L.new(sp.outputs[1], bs.inputs['Roughness'])
bs.inputs['Metallic'].default_value = 0.0
shell_me.materials.append(hm)
hair = bpy.data.objects.new('Hair', shell_me); sc.collection.objects.link(hair)
# a few short cards at the hairline and the nape only: a soft edge, never the crown
def strands(n=256):
    a = np.zeros((n, n, 4), np.float32); rng = np.random.default_rng(3)
    for s in range(90):
        x0 = rng.uniform(0.1, 0.9) * n; amp = rng.uniform(1, 3); ph = rng.uniform(0, 6.3); length = rng.uniform(0.6, 1.0)
        for y in range(int(n * length)):
            t_ = y / n; xi = int(x0 + amp * math.sin(t_ * 8 + ph))
            if 0 <= xi < n:
                al = 0.9 * (1 - max(0, (t_ - length * 0.6) / (length * 0.4 + 1e-6)))
                a[y, xi, :3] = np.array([0.105, 0.068, 0.044]) * rng.uniform(0.7, 1.2); a[y, xi, 3] = max(a[y, xi, 3], al)
    im = img('hero_hair_edge', size=n); im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(a[::-1].ravel()); return im
em = bpy.data.materials.new('hair_edge'); em.use_nodes = True; N = em.node_tree.nodes; L = em.node_tree.links; bs = N['Principled BSDF']
t = N.new('ShaderNodeTexImage'); t.image = strands(); L.new(t.outputs['Color'], bs.inputs['Base Color']); L.new(t.outputs['Alpha'], bs.inputs['Alpha'])
bs.inputs['Roughness'].default_value = 0.45; em.blend_method = 'HASHED'; em.use_backface_culling = False
shell_me.materials.append(em)
cb = bmesh.new(); cb.from_mesh(shell_me); cuv = cb.loops.layers.uv.active
bnd = [e for e in cb.edges if e.is_boundary]
random.shuffle(bnd)
for e in bnd[:70]:
    a_, b_ = e.verts; mid = (a_.co + b_.co) / 2; nrm = ((a_.normal + b_.normal) / 2).normalized()
    if nrm.dot(mid - ctr) < 0: nrm = -nrm
    down = Vector((0, 0, -1)); down -= nrm * down.dot(nrm); down = down.normalized() if down.length > 1e-4 else Vector((0, 0, -1))
    if mid.y < y0 + 0.05: L_ = min(0.018, max(0.006, mid.z - browz - 0.002))   # the fringe's edge stays above the brows
    else: L_ = random.uniform(0.014, 0.028)
    side = (b_.co - a_.co).normalized() * 0.012
    q = [cb.verts.new(mid - side + nrm * 0.004), cb.verts.new(mid + side + nrm * 0.004),
         cb.verts.new(mid + side + down * L_ + nrm * 0.002), cb.verts.new(mid - side + down * L_ + nrm * 0.002)]
    f = cb.faces.new(q); f.material_index = 1; f.smooth = True
    for lp, uv in zip(f.loops, ((0, 1), (1, 1), (1, 0), (0, 0))): lp[cuv].uv = uv
cb.to_mesh(shell_me); cb.free()
hair.parent = rig; hair.matrix_parent_inverse = rig.matrix_world.inverted()
hg = hair.vertex_groups.new(name='head'); hg.add(list(range(len(hair.data.vertices))), 1.0, 'REPLACE')
md = hair.modifiers.new('rig', 'ARMATURE'); md.object = rig
parts['Hair'] = hair
log('hair: shell of locks,', len(hair.data.polygons), 'faces')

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
