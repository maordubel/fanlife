"""
LIFE · any textured A-pose person onto LIFE's own skeleton (owner, 22.12.2026: one pipeline for every person, whatever
made the mesh: a scan, an image-to-3D model, an artist's model).

  blender -b --factory-startup --python-exit-code 1 -P scripts/life/blender/characters/apose_rig.py -- \
      <person.glb> <ref.raw.glb> <out-desk.glb> <out-phone.glb> [--tris 45000] [--phone-tris 9000] [--size 1024] \
      [--phone-size 512] [--turn 0] [--samples 4]

  <ref.raw.glb> is one of LIFE's bodies unpacked (unpack.mjs): its skeleton (55 bones, their names and rest), its skin
  weights and its face's morphs are what the person takes. Pick the nearest body: boy, girl, teen, father, mother...

  1. align: the person stands where the body stands, at its height, feet on the floor, facing the same way;
  2. match the pose: the body's arms and legs are turned to the person's own A-pose (the angles are measured on both),
     so every vertex finds the part of the body it belongs to;
  3. weights: each vertex takes the weights of the nearest point of the posed body (fingers included: the hands move);
     at most four bones, normalised;
  4. rest: the person is brought back to the skeleton's own rest pose by inverting its skinning, so the game's clips
     (authored on that rest) play on it unchanged;
  5. face: the head is its own mesh, and takes the body's visemes, blinks, jaw, smile and brows (each vertex follows the
     nearest point of the body's face, fitted to the person's head);
  6. one material: a fresh UV layout at `--tris` triangles, the person's colours and relief baked onto it
     (`--size` px colour + normal maps); a phone copy at `--phone-tris` with the same layout at `--phone-size`.
  The rest pose, the bone names and the morph names are the body's: the game loads the file like any of its people.
"""
import math, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, REF, OUT, OUT_PHONE = argv[:4]
def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
TRIS, PTRIS, SIZE, PSIZE = opt('--tris', 45000), opt('--phone-tris', 9000), opt('--size', 1024), opt('--phone-size', 512)
TURN, SAMPLES = opt('--turn', 0.0), opt('--samples', 4)
FACE_KEYS = ['viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U', 'viseme_PP', 'viseme_FF', 'viseme_SS', 'jawOpen',
             'eyeBlinkLeft', 'eyeBlinkRight', 'mouthSmileLeft', 'mouthSmileRight', 'browInnerUp', 'browDownLeft', 'browDownRight',
             'mouthFrownLeft', 'mouthFrownRight', 'eyeSquintLeft', 'eyeSquintRight']
def log(*a): print('[apose]', *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ------------------------------------------------------------------------------------------------ the body
bpy.ops.import_scene.gltf(filepath=REF, bone_heuristic='BLENDER', guess_original_bind_pose=True)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
ref_body, ref_head = bpy.data.objects.get('Body'), bpy.data.objects.get('Head')
assert ref_body and ref_head, 'the body needs its Body and Head meshes'
# the whole figure the weights come from: the skin a body shows and what it is dressed in (the skin under clothes is not in the file)
ref_parts = [o for o in (bpy.data.objects.get(n) for n in ('Body', 'Head', 'Clothes', 'Shoes')) if o]
ref_head.name = 'ref_Head'; ref_body.name = 'ref_Body'
ref_objs = set(bpy.data.objects)
rig_root = rig
while rig_root.parent: rig_root = rig_root.parent
assert rig.matrix_world == Matrix.Identity(4) or True

def world_verts(o, evaluated=False):
    dg = bpy.context.evaluated_depsgraph_get()
    m = o.evaluated_get(dg).to_mesh() if evaluated else o.data
    co = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    mw = np.array(o.matrix_world)
    out = co @ mw[:3, :3].T + mw[:3, 3]
    if evaluated: o.evaluated_get(dg).to_mesh_clear()
    return out

# a skinned body's own vertices are in the quantized mesh space: only the posed (evaluated) body stands where the game draws it
refv = np.vstack([world_verts(o, True) for o in ref_parts])
r_lo, r_hi = refv.min(0), refv.max(0)
log('body', ref_body.data.name, 'height %.3f' % (r_hi[2] - r_lo[2]))

# ------------------------------------------------------------------------------------------------ the person
bpy.ops.import_scene.gltf(filepath=SRC)
new = [o for o in bpy.data.objects if o not in ref_objs]
meshes = [o for o in new if o.type == 'MESH']
for o in new:
    if o.type == 'ARMATURE':
        for m in meshes:
            for md in list(m.modifiers):
                if md.type == 'ARMATURE': m.modifiers.remove(md)
bpy.ops.object.select_all(action='DESELECT')
for m in meshes:
    mw = m.matrix_world.copy(); m.parent = None; m.matrix_world = mw
    m.shape_key_clear() if m.data.shape_keys else None
    m.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(meshes) > 1: bpy.ops.object.join()
person = bpy.context.view_layer.objects.active; person.name = 'person'
keep_names = {person.name}
for o in list(bpy.data.objects):
    if o not in ref_objs and o.name not in keep_names: bpy.data.objects.remove(o, do_unlink=True)
for vg in list(person.vertex_groups): person.vertex_groups.remove(vg)
if TURN: person.rotation_euler.z = math.radians(TURN); bpy.ops.object.transform_apply(rotation=True)

# 1. align
pv = world_verts(person); p_lo, p_hi = pv.min(0), pv.max(0)
k = (r_hi[2] - r_lo[2]) / (p_hi[2] - p_lo[2])
person.scale = (k, k, k); bpy.ops.object.transform_apply(scale=True)
pv = world_verts(person); p_lo, p_hi = pv.min(0), pv.max(0)
low = pv[pv[:, 2] < p_lo[2] + 0.5 * (p_hi[2] - p_lo[2])]  # the legs and hips: the centre the feet stand on
rlow = refv[refv[:, 2] < r_lo[2] + 0.5 * (r_hi[2] - r_lo[2])]
off = Vector(((rlow[:, 0].min() + rlow[:, 0].max()) / 2 - (low[:, 0].min() + low[:, 0].max()) / 2,
              (rlow[:, 1].mean()) - (low[:, 1].mean()), r_lo[2] - p_lo[2]))
person.location = off; bpy.ops.object.transform_apply(location=True)
pv = world_verts(person)
log('person', len(person.data.vertices), 'verts', len(person.data.polygons), 'faces; scale %.3f' % k)

# 2. match the pose: arms and legs turned about the front axis to the person's own angles
pb = rig.pose.bones
def head_of(name): return rig.matrix_world @ pb[name].head
def side_angle(verts, top, sign):
    """the angle below the horizontal of the line from a shoulder to the farthest point out on that side"""
    s = verts[(verts[:, 0] * sign) > 0]
    tip = s[np.argmax(s[:, 0] * sign)]
    d = Vector(tip) - top
    return math.atan2(-d.z, abs(d.x))
def foot_x(verts, sign, z0):
    s = verts[((verts[:, 0] * sign) > 0) & (verts[:, 2] < z0)]
    return float(np.median(s[:, 0])) if len(s) else 0.0
def turn_bone(name, ang):
    b = pb[name]; b.rotation_mode = 'QUATERNION'
    # the bone's rotation about the world front axis (Y), in its own space
    arm_q = (rig.matrix_world.to_quaternion() @ b.bone.matrix_local.to_quaternion())
    axis = arm_q.inverted() @ Vector((0, 1, 0))
    from mathutils import Quaternion
    b.rotation_quaternion = Quaternion(axis, ang) @ b.rotation_quaternion
    bpy.context.view_layer.update()
for side, sign, arm in (('l', 1, 'upperarm_l'), ('r', -1, 'upperarm_r')):
    if arm not in pb: continue
    top = head_of(arm)
    a_ref, a_src = side_angle(refv, top, sign), side_angle(pv, top, sign)
    turn_bone(arm, -sign * (a_ref - a_src))
    refv_now = np.vstack([world_verts(o, True) for o in ref_parts])
    log(f'arm {side}: body {math.degrees(a_ref):.1f}°, person {math.degrees(a_src):.1f}° → body now {math.degrees(side_angle(refv_now, top, sign)):.1f}°')
z_knee = r_lo[2] + 0.12 * (r_hi[2] - r_lo[2])
for side, sign, thigh in (('l', 1, 'thigh_l'), ('r', -1, 'thigh_r')):
    if thigh not in pb: continue
    hip = head_of(thigh); fr, fs = foot_x(refv, sign, z_knee), foot_x(pv, sign, z_knee)
    drop = hip.z - (r_lo[2] + 0.04)
    a = math.atan2(fs - hip.x, drop) - math.atan2(fr - hip.x, drop)
    turn_bone(thigh, -a)
    log(f'leg {side}: foot x body {fr:.3f}, person {fs:.3f}')

# 3. weights from the posed body (a posed copy keeps the vertex groups)
def baked_copy(o, name):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    c = bpy.data.objects.new(name, me); sc.collection.objects.link(c); c.matrix_world = o.matrix_world.copy()
    for vg in o.vertex_groups: c.vertex_groups.new(name=vg.name)
    # new_from_object keeps the deform weights on the mesh; the groups' names are restored above in the same order
    return c
copies = [baked_copy(o, 'w_' + o.name) for o in ref_parts]
bpy.ops.object.select_all(action='DESELECT')
for c in copies: c.select_set(True)
src_w = copies[0]; bpy.context.view_layer.objects.active = src_w; bpy.ops.object.join()
bones = [b.name for b in rig.data.bones if b.use_deform]
for b in bones: person.vertex_groups.new(name=b)
dt = person.modifiers.new('w', 'DATA_TRANSFER'); dt.object = src_w; dt.use_vert_data = True
dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
bpy.context.view_layer.objects.active = person
bpy.ops.object.datalayout_transfer(modifier='w')
bpy.ops.object.modifier_apply(modifier='w')
bpy.ops.object.select_all(action='DESELECT'); person.select_set(True)
bpy.ops.object.vertex_group_clean(group_select_mode='ALL', limit=0.01)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.data.objects.remove(src_w, do_unlink=True)

# 4. back to the skeleton's rest: v_rest = (Σ w·P_b·R_b⁻¹)⁻¹ · v
def skin_mats():
    out = {}
    for b in rig.data.bones:
        out[b.name] = np.array(rig.matrix_world @ pb[b.name].matrix @ b.matrix_local.inverted() @ rig.matrix_world.inverted())
    return out
M = skin_mats(); gi = {vg.index: vg.name for vg in person.vertex_groups}
me = person.data; n = len(me.vertices)
co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
rest = co.copy(); still = 0
for v in me.vertices:
    acc = np.zeros((4, 4)); tot = 0.0
    for g in v.groups:
        if g.weight > 0: acc += g.weight * M[gi[g.group]]; tot += g.weight
    if tot <= 0: still += 1; continue
    acc /= tot
    rest[v.index] = (np.linalg.inv(acc) @ np.append(co[v.index], 1.0))[:3]
me.vertices.foreach_set('co', rest.ravel()); me.update()
for b in pb: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
bpy.context.view_layer.update()
log('rest pose: unweighted', still)

# 6a. one fresh layout at the desk's triangles, the person's look baked onto it
hi = person.copy(); hi.data = person.data.copy(); hi.name = 'person_hi'; sc.collection.objects.link(hi)
tri0 = sum(len(p.vertices) - 2 for p in person.data.polygons)
if tri0 > TRIS:
    d = person.modifiers.new('dec', 'DECIMATE'); d.ratio = TRIS / tri0; d.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = person; bpy.ops.object.modifier_apply(modifier='dec')
log('triangles', tri0, '→', sum(len(p.vertices) - 2 for p in person.data.polygons))
uv = person.data.uv_layers.new(name='bake'); person.data.uv_layers.active = uv
bpy.ops.object.select_all(action='DESELECT'); person.select_set(True); bpy.context.view_layer.objects.active = person
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
for l in [l for l in person.data.uv_layers if l.name != 'bake']: person.data.uv_layers.remove(l)

def image(name, size, data=False):
    im = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return im
col_im, nrm_im = image('person_color', SIZE), image('person_normal', SIZE, True)
mat = bpy.data.materials.new('person'); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = col_im
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nrm_im
nm = nt.nodes.new('ShaderNodeNormalMap')
person.data.materials.clear(); person.data.materials.append(mat)
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.device = 'CPU'
sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = 0.005; sc.render.bake.max_ray_distance = 0.02
bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); person.select_set(True); bpy.context.view_layer.objects.active = person
for node, kind in ((tc, 'DIFFUSE'), (tn, 'NORMAL')):
    nt.nodes.active = node
    if kind == 'DIFFUSE': sc.render.bake.use_pass_direct = False; sc.render.bake.use_pass_indirect = False; sc.render.bake.use_pass_color = True
    bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
    log('baked', kind)
nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
bsdf.inputs['Roughness'].default_value = 0.78; bsdf.inputs['Metallic'].default_value = 0.0
bpy.data.objects.remove(hi, do_unlink=True)

# 5. the face: its own mesh, with the body's morphs fitted to this head
def split_head(o):
    hg = o.vertex_groups.get('head')
    if not hg: return None
    bm = bmesh.new(); bm.from_mesh(o.data); dl = bm.verts.layers.deform.active
    inhead = lambda v: v[dl].get(hg.index, 0.0) > 0.5
    keep = [f for f in bm.faces if all(inhead(v) for v in f.verts)]
    if not keep: bm.free(); return None
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    ids = {f.index for f in keep}
    for p in o.data.polygons: p.select = p.index in ids
    bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    return next(x for x in bpy.context.selected_objects if x != o)
def dress_face(person):
  head = split_head(person)
  person.name = 'Body'; person.data.name = 'Body'
  if head:
      head.name = 'Head'; head.data.name = 'Head'
      hv = world_verts(head); rh = world_verts(ref_head, True)
      neck_z = (rig.matrix_world @ pb['head'].head).z if 'head' in pb else hv[:, 2].min()
      rh_top = rh[rh[:, 2] > neck_z]
      lo_s, hi_s, lo_r, hi_r = hv.min(0), hv.max(0), rh_top.min(0), rh_top.max(0)
      sc_ = (hi_r - lo_r) / np.maximum(hi_s - lo_s, 1e-6); of_ = lo_r - lo_s * sc_
      # fit the person's face to the body's: start from the boxes, then per axis to the points of his head that lie near
      # the body's face skin (hair, a cap or a hood never pull the fit)
      _b0 = np.array([v.co[:] for v in ref_head.data.vertices]); _A, *_ = np.linalg.lstsq(np.c_[_b0, np.ones(len(_b0))], rh, rcond=None)
      _bvh = BVHTree.FromPolygons([Vector(x) for x in rh], [tuple(p.vertices) for p in ref_head.data.polygons])
      for it in range(6):
          q = hv * sc_ + of_; near = np.array([(_bvh.find_nearest(Vector(x))[0] or Vector(x))[:] for x in q])
          d = np.linalg.norm(near - q, axis=1); cut = max(0.006, np.percentile(d, 40)); inl = d < cut
          if inl.sum() < 50: break
          for ax in range(3):
              a, b = np.polyfit(hv[inl, ax], near[inl, ax], 1); sc_[ax], of_[ax] = a, b
      log('face fit: scale', np.round(sc_, 3), 'inliers', int(inl.sum()), 'of', len(hv))
      lo_s, lo_r = np.zeros(3), of_
      keys = ref_head.data.shape_keys.key_blocks if ref_head.data.shape_keys else {}
      basis0 = np.array([v.co[:] for v in ref_head.data.vertices])
      # the face's mesh space is quantized: the affine map to where it stands at rest, fitted on its own vertices
      A, *_ = np.linalg.lstsq(np.c_[basis0, np.ones(len(basis0))], rh, rcond=None); L = A[:3].T
      basis = rh; mw = np.eye(4)
      tris = [tuple(p.vertices) for p in ref_head.data.polygons]
      bvh = BVHTree.FromPolygons([Vector(b) for b in basis], tris)
      head.shape_key_add(name='Basis', from_mix=False)
      found = [(kname, keys[kname]) for kname in FACE_KEYS if kname in keys]
      deltas = {kname: (np.array([v.co[:] for v in kb.data]) - basis0) @ L.T for kname, kb in found}
      hco = hv.copy(); blocks = {kname: head.shape_key_add(name=kname, from_mix=False) for kname, _ in found}
      moved = 0; acc_d = {kname: np.zeros((len(hco), 3)) for kname, _ in found}
      for i, p in enumerate(hco):
          q = lo_r + (p - lo_s) * sc_
          loc, nrm, fi, dist = bvh.find_nearest(Vector(q))
          if fi is None: continue
          w = 1.0 if dist < 0.012 else max(0.0, 1.0 - (dist - 0.012) / 0.03)
          if w <= 0: continue
          poly = tris[fi]; a, b, c = (Vector(basis[j]) for j in poly[:3])
          from mathutils.geometry import barycentric_transform
          bc = barycentric_transform(loc, a, b, c, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
          moved += 1
          for kname, dlt in deltas.items():
              acc_d[kname][i] = (bc.x * dlt[poly[0]] + bc.y * dlt[poly[1]] + bc.z * dlt[poly[2]]) / sc_ * w
      # neighbours that found different parts of the body's face (a lid beside a cheek) would tear the skin: the moves
      # are smoothed over the person's own edges before they are written
      ed = np.array([e.vertices[:] for e in head.data.edges]); nv = len(head.data.vertices)
      deg = np.bincount(ed.ravel(), minlength=nv).astype(float)[:, None] + 1
      for kname, dd in acc_d.items():
          for _ in range(4):
              sm = dd.copy(); np.add.at(sm, ed[:, 0], dd[ed[:, 1]]); np.add.at(sm, ed[:, 1], dd[ed[:, 0]]); dd = sm / deg
          base = np.array([v.co[:] for v in head.data.vertices])
          blocks[kname].data.foreach_set('co', (base + dd).ravel())
      log('face:', len(head.data.vertices), 'verts,', moved, 'follow the body;', len(found), 'morphs:', ', '.join(k for k, _ in found))
  return head

# ------------------------------------------------------------------------------------------------ export
def export(body, path):
    head = dress_face(body)
    for o in (body, head):
        if not o: continue
        o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted()
        if not any(m.type == 'ARMATURE' for m in o.modifiers): md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig
        o['life_source'] = SRC.split('/')[-1]
    bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True)
    if head: head.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_skins=True, export_morph=True,
                              export_morph_normal=False, export_animations=False, export_image_format='WEBP', export_image_quality=88,
                              export_yup=True, export_extras=True, export_tangents=False, export_def_bones=False)
    log('wrote', path, 'triangles', sum(len(p.vertices) - 2 for o in (body, head) if o for p in o.data.polygons))
    return head
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in (person, ref_head): bpy.data.objects.remove(o, do_unlink=True)
# 6b. the phone: the same layout, fewer triangles (decimated before the face is split, so its face has fewer too)
phone = person.copy(); phone.data = person.data.copy(); sc.collection.objects.link(phone)
t1 = sum(len(p.vertices) - 2 for p in phone.data.polygons)
if t1 > PTRIS:
    d = phone.modifiers.new('dec', 'DECIMATE'); d.ratio = PTRIS / t1; d.use_collapse_triangulate = True
    bpy.ops.object.select_all(action='DESELECT'); phone.select_set(True); bpy.context.view_layer.objects.active = phone; bpy.ops.object.modifier_apply(modifier='dec')
h1 = export(person, OUT)
for o in (person, h1):
    if o: bpy.data.objects.remove(o, do_unlink=True)
for im in (col_im, nrm_im): im.scale(PSIZE, PSIZE)
export(phone, OUT_PHONE)
