"""
LIFE · the people's high tier (desktop): a shipped body, made closer to a real person, on the same skeleton.

  blender -b --factory-startup --python-exit-code 1 -P scripts/life/blender/characters/hi_tier.py -- \
      <unpacked.glb> <out.glb> --skins <MakeHuman skins dir> [--size 2048] [--samples 24] [--eye 0.93] [--shot out.png]

The input is one of LIFE's own character GLBs (public/life/assets/cast/*.glb: MakeHuman / MPFB2 bodies, CC0 assets only,
their sources in public/life/assets/manifest.json), unpacked by `unpack.mjs`. Nothing else comes in except the CC0
MakeHuman skin pictures at their full 2048 px (makehuman_system_assets_cc0.zip, the pack the body was built from).
What it does, in the order the diagnosis named the causes (docs/life/characters/realism.md):

  1. The eyes come back to a real person's size. The pipeline's house style enlarged the eye region (cast.json `style`,
     eye-scale +0.4); a smooth warp round each eyeball draws the region in again, the lids' and brows' morphs with it.
  2. The faceted surfaces go round. Head, body, clothes and shoes are joined back to quads and subdivided once
     (Catmull-Clark), the eyeballs twice. Subdivision is linear in the control points, so every ARKit and viseme morph
     is carried by subdividing each key's own shape; the weights are interpolated by Blender; the bones never move.
     The neck seam between the cut head and the body gets one shared normal.
  3. Hair shells (hair-groom: "hero close-up: layered shells") are optional (`--shells`): on MakeHuman's solid hair
     caps the shells darkened the hairline and opened at UV seams, so the default leaves the cards as they are and the
     game softens their edge instead (alpha to coverage on the high tier).
  4. The skin becomes a real material. Its picture goes to 2048 px with the source's own fine detail put back (the
     ship copy was the source at a quarter of its pixels); a tangent-space normal map of pores and fine creases, and an
     ORM picture (R ambient occlusion, G roughness, B thickness for the light that passes through ears and nostrils)
     are baked in Cycles on this very body. The game reads B as the subsurface term on the high tier (human/skin.ts).
  5. The export keeps every name the game looks up (nodes, materials, extras, morph names, the 55 bones, their rest).

The skeleton round-trips exactly through Blender's importer with its default bone heuristic (checked: worst bone
difference 0.00000 on boy.glb). The phone never loads this file: its tiers stay the shipped body, LOD1 and the far body.
"""
import math, sys
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
SKINS = Path(opt('--skins', ''))
SIZE = opt('--size', 2048)
SAMPLES = opt('--samples', 24)
EYE = opt('--eye', 0.93)
SHOT = opt('--shot', '')

SUBDIV = {'Head': 1, 'Body': 1, 'Clothes': 1, 'Shoes': 1, 'Eyes': 2, 'Acc_glasses_round': 1, 'Acc_glasses_square': 1}
HAIR = ('Hair', 'Hair_hat', 'Hair2')


def log(*a): print('[hi]', *a, flush=True)


# ------------------------------------------------------------------------------------------------ import
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True, merge_vertices=True)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.parent is None: bpy.data.objects.remove(o, do_unlink=True)   # bone display shapes
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
rig.data.pose_position = 'REST'
parts = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
tri0 = sum(len(p.vertices) - 2 for o in parts.values() for p in o.data.polygons)
log('parts', len(parts), 'triangles', tri0)


def key_coords(me):
    """every shape of a mesh as an (n_keys, n_verts, 3) array; key 0 is the basis (or the mesh itself)"""
    n = len(me.vertices)
    if not me.shape_keys:
        a = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(1, n, 3), ['Basis']
    out, names = [], []
    for k in me.shape_keys.key_blocks:
        a = np.empty(n * 3, np.float32); k.data.foreach_get('co', a); out.append(a.reshape(n, 3)); names.append(k.name)
    return np.stack(out), names


def set_key_coords(obj, shapes, names):
    me = obj.data
    if obj.data.shape_keys: obj.shape_key_clear()
    me.vertices.foreach_set('co', shapes[0].ravel())
    if len(names) > 1:
        obj.shape_key_add(name=names[0], from_mix=False)
        for s, nm in zip(shapes[1:], names[1:]):
            k = obj.shape_key_add(name=nm, from_mix=False); k.data.foreach_set('co', s.ravel())
    me.update()


# ------------------------------------------------------------------------------------------------ 1. the eyes' size
def eye_centres():
    e = parts.get('Eyes')
    if not e: return []
    co = np.empty(len(e.data.vertices) * 3, np.float32); e.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    out = []
    for side in (co[:, 0] > 0, co[:, 0] <= 0):
        p = co[side]
        if len(p): c = p.mean(0); out.append((c, float(np.linalg.norm(p - c, axis=1).max())))
    return out


def warp(p, eyes, k):
    """draw everything round each eyeball toward its centre by k, fading out at 2.4 eye radii (smoothstep)"""
    q = p.copy()
    for c, r in eyes:
        d = np.linalg.norm(p - c, axis=-1)
        u = np.clip((d - r * 1.05) / (r * 2.4 - r * 1.05), 0, 1); f = 1 - u * u * (3 - 2 * u)
        s = 1 - (1 - k) * f
        q = c + (q - c) * s[..., None]
    return q


EYES = eye_centres()
if EYES and EYE < 0.999:
    for n in ('Head', 'Eyes', 'Lashes', 'Brows'):
        o = parts.get(n)
        if not o: continue
        shapes, names = key_coords(o.data)
        set_key_coords(o, warp(shapes, EYES, EYE), names)
    log('eyes drawn in to', EYE, 'radius', round(EYES[0][1], 4))


# ------------------------------------------------------------------------------------------------ 2. subdivision
def quads(me):
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.join_triangles(bm, faces=bm.faces[:], angle_face_threshold=math.radians(30), angle_shape_threshold=math.radians(35),
                             cmp_seam=False, cmp_sharp=False, cmp_uvs=True, cmp_vcols=False, cmp_materials=True)
    bm.to_mesh(me); bm.free()


def subdivide(obj, levels):
    me = obj.data
    shapes, names = key_coords(me)
    if me.shape_keys: obj.shape_key_clear()
    me.vertices.foreach_set('co', shapes[0].ravel()); me.update()
    quads(me)
    tmp = bpy.data.objects.new('_sub', me.copy()); bpy.context.scene.collection.objects.link(tmp)
    mod = tmp.modifiers.new('sub', 'SUBSURF'); mod.levels = mod.render_levels = levels
    mod.uv_smooth = 'PRESERVE_BOUNDARIES'; mod.boundary_smooth = 'ALL'; mod.use_limit_surface = True; mod.quality = 3
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    out = []
    for s in shapes:
        tmp.data.vertices.foreach_set('co', s.ravel()); tmp.data.update(); dg.update()
        ev = tmp.evaluated_get(dg); m = ev.to_mesh(); a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', a); ev.to_mesh_clear()
        out.append(a.reshape(-1, 3))
    old = obj.data; obj.data = new; nm = old.name; old.name = nm + '_old'; new.name = nm
    bpy.data.objects.remove(tmp, do_unlink=True)
    for p in new.polygons: p.use_smooth = True
    set_key_coords(obj, np.stack(out), names)
    return len(new.polygons)


INFLATE = {'Clothes': 0.0028, 'Shoes': 0.0012}


def inflate(obj, d):
    """subdivision draws a garment in toward its middle; push it back out so the skin under a collar never shows through"""
    me = obj.data; n = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', n)
    shapes, names = key_coords(me)
    set_key_coords(obj, shapes + n.reshape(1, -1, 3) * d, names)


for n, lv in SUBDIV.items():
    if n in parts:
        subdivide(parts[n], lv)
        if n in INFLATE: inflate(parts[n], INFLATE[n])


def weld_normals(a, b, eps=1e-5):
    """one normal across the neck seam: the head was cut from the body, each half would shade its own edge"""
    if not (a and b): return
    def vnorm(o):
        me = o.data; n = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('normal', n); return n.reshape(-1, 3)
    na, nb = vnorm(a), vnorm(b)
    kd = KDTree(len(b.data.vertices))
    for i, v in enumerate(b.data.vertices): kd.insert(v.co, i)
    kd.balance()
    pairs = []
    for i, v in enumerate(a.data.vertices):
        co, j, d = kd.find(v.co)
        if d is not None and d < eps: pairs.append((i, j))
    if not pairs: return
    for o, own, idx in ((a, na, 0), (b, nb, 1)):
        n = own.copy()
        for p in pairs:
            m = na[p[0]] + nb[p[1]]; n[p[idx]] = m / max(np.linalg.norm(m), 1e-9)
        o.data.normals_split_custom_set_from_vertices([tuple(x) for x in n])
    log('neck seam welded at', len(pairs), 'vertices')


weld_normals(parts.get('Head'), parts.get('Body'))


# ------------------------------------------------------------------------------------------------ 3. hair shells
def shells(obj, offsets=(-0.0015, 0.0025)):
    if obj.data.shape_keys: return 0
    bm = bmesh.new(); bm.from_mesh(obj.data); bm.normal_update()
    base = list(bm.faces); vnorm = {v: v.normal.copy() for v in bm.verts}
    for off in offsets:
        geo = bmesh.ops.duplicate(bm, geom=base)
        vmap = geo['vert_map']
        for v, nv in vmap.items():
            if isinstance(v, bmesh.types.BMVert) and v in vnorm and nv not in vnorm: nv.co = v.co + vnorm[v] * off
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
    return len(offsets)


if '--shells' in argv:
    for n in HAIR:
        if n in parts and shells(parts[n]): log('hair shells on', n)


# ------------------------------------------------------------------------------------------------ 3b. sculpted hair
from mathutils.bvhtree import BVHTree


def src_factors():
    import json, struct
    b = open(SRC, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl])
    return {m['name']: m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3] for m in j.get('materials', [])}


FACTORS = src_factors()


def hair_colour(obj):
    """what the cards look like on average (their picture where it is opaque, times the material's own colour), a little
    less saturated and a little darker: dark, matt hair (target §2)"""
    for m in obj.data.materials:
        node = m and m.node_tree and tex_node_any(m)
        if node:
            px = pixels_any(node.image); a = px[..., 3] > 0.5
            if a.sum() > 50:
                c = px[..., :3][a].mean(0) * np.array(FACTORS.get(m.name, [1, 1, 1])); g = c.mean(); c = (c * 0.75 + g * 0.25) * 0.8
                return tuple(float(x) for x in c)
    return (0.03, 0.02, 0.015)


def tex_node_any(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None)


def pixels_any(im):
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)


def sculpt_hair(hair, head, locks=38, depth=0.005):
    """
    target (docs/rules/life-visual-target.md §2): hair is one sculpted mass with cut locks, dark and matt, seated on the
    skull with no gap. The scalp is the part of the head the hair cards cover (a ray along each face's normal meets the
    cards within 5 cm); it is lifted along its normal to the cards' own height (4 to 22 mm, smoothed), tapered to 1.5 mm
    at the hairline so it sits on the skin, and cut into locks that run from the crown. Weights are the head's own.
    """
    mw_h, mw_c = head.matrix_world, hair.matrix_world
    dg = bpy.context.evaluated_depsgraph_get()
    cards = bmesh.new(); cards.from_mesh(hair.data); cards.transform(mw_c)
    bvh = BVHTree.FromBMesh(cards)
    eyes_z = max((mw_h @ Vector(c)).z for c, r in EYES) if EYES else -1e9
    bm = bmesh.new(); bm.from_mesh(head.data)
    for l in list(bm.verts.layers.shape): bm.verts.layers.shape.remove(l)
    bm.transform(mw_h); bm.normal_update()
    keep = set()
    for f in bm.faces:
        c = f.calc_center_median(); n = f.normal
        if c.z < eyes_z - 0.01: continue
        hit = bvh.ray_cast(c - n * 0.002, n, 0.05)
        if hit[0] is not None: keep.add(f.index)
    # close small holes and bays in the selection (dilate, then erode)
    faces = list(bm.faces); bm.faces.ensure_lookup_table()
    for _ in range(2):
        grow = set(keep)
        for i in keep:
            for v in faces[i].verts:
                for g in v.link_faces: grow.add(g.index)
        keep = grow
    for _ in range(2):
        keep = {i for i in keep if all(all(g.index in keep for g in v.link_faces) for v in faces[i].verts) or
                sum(1 for v in faces[i].verts for g in v.link_faces if g.index in keep) > 3 * len(faces[i].verts)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    if len(bm.faces) < 50: bm.free(); cards.free(); return False
    bm.normal_update(); bm.verts.ensure_lookup_table()
    # height: the cards' distance along the normal, smoothed over the neighbours, zero at the hairline
    t = np.zeros(len(bm.verts), np.float32)
    for v in bm.verts:
        hit = bvh.ray_cast(v.co - v.normal * 0.002, v.normal, 0.06)
        t[v.index] = min(max((hit[3] - 0.002) if hit[0] is not None else 0.006, 0.004), 0.022)
    edge = np.array([v.is_boundary for v in bm.verts])
    nbr = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
    for _ in range(6):
        t = np.array([(t[i] + t[nb].mean()) / 2 if nb else t[i] for i, nb in enumerate(nbr)], np.float32)
    ring = edge.astype(np.float32)
    for _ in range(3):
        ring = np.maximum(ring, np.array([ring[nb].max() * 0.5 if nb else 0 for nb in nbr], np.float32))
    t = t * (1 - ring) + 0.0015 * ring
    # locks: grooves that run from the crown (the top of the scalp, a little to the back), cut deeper away from the hairline
    co = np.array([v.co for v in bm.verts]); crown = co[co[:, 2].argmax()].copy(); crown[1] += 0.03
    d = co - crown; phi = np.arctan2(d[:, 0], -d[:, 1])
    r = np.linalg.norm(d, axis=1)
    wob = np.sin(r * 90.0 + phi * 3.0) * 0.35
    groove = np.abs(np.sin((phi * locks + wob) * 0.5)) ** 0.6
    lift_ = t + depth * groove * (1 - ring) * np.clip(r / 0.05, 0, 1)
    for v in bm.verts: v.co = v.co + v.normal * float(lift_[v.index])
    bm.transform(mw_c.inverted())
    me = bpy.data.meshes.new(hair.data.name + '_sculpt'); bm.to_mesh(me); bm.free(); cards.free()
    for p in me.polygons: p.use_smooth = True
    mats = list(hair.data.materials); old = hair.data; hair.data = me
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.material_index = 0
    # the head's vertex groups came with the copy (names live on the mesh); the hair object needs the same names
    for g in head.vertex_groups:
        if g.name not in hair.vertex_groups: hair.vertex_groups.new(name=g.name)
    col = hair_colour_of.get(hair.name)
    for m in mats:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        for l in list(b.inputs['Base Color'].links) + list(b.inputs['Alpha'].links): m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value = (*col, 1.0); b.inputs['Alpha'].default_value = 1.0
        b.inputs['Roughness'].default_value = 0.78; m.blend_method = 'OPAQUE'
        if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.3
    log('hair sculpted', hair.name, len(me.polygons), 'faces, colour', [round(x, 3) for x in col])
    return True


hair_colour_of = {n: hair_colour(parts[n]) for n in ('Hair', 'Hair2') if n in parts}
if '--cards' not in argv and 'Head' in parts:
    for n in ('Hair', 'Hair2'):
        if n in parts: sculpt_hair(parts[n], parts['Head'])


# ------------------------------------------------------------------------------------------------ 4. the skin
def pixels(im):
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)


def skin_material():
    for o in (parts.get('Head'), parts.get('Body')):
        if o:
            for m in o.data.materials:
                if m and m.name == 'skin': return m
    return None


def tex_node(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None)


def finer_skin(mat):
    """the ship copy at 2048 px with the source's fine band put back: hi = up(ship) + (src − up(down(src)))"""
    node = tex_node(mat)
    if not node: return
    im = node.image; stem = im.name.split('.')[0]
    src = next(iter(sorted(SKINS.rglob(stem + '.png'))), None) if SKINS.is_dir() else None
    if not src: log('no source skin for', stem); return
    s = bpy.data.images.load(str(src))
    if s.size[0] != SIZE: s.scale(SIZE, SIZE)
    sp = pixels(s)
    lo = s.copy(); lo.scale(im.size[0], im.size[1]); lo.scale(SIZE, SIZE); lp = pixels(lo)
    up = im.copy(); up.scale(SIZE, SIZE); upx = pixels(up)
    hi = upx.copy(); hi[..., :3] = np.clip(upx[..., :3] + (sp[..., :3] - lp[..., :3]), 0, 1); hi[..., 3] = 1
    for x in (s, lo, up): bpy.data.images.remove(x)
    im.name = stem + '_ship'
    out = bpy.data.images.new(stem, SIZE, SIZE, alpha=False); out.pixels.foreach_set(hi.ravel()); out.pack()
    node.image = out
    log('skin', stem, '→', SIZE, 'from', src.name)


def bake_skin(mat):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.render.bake.margin = 8
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = 0.06
    skinned = [o for o in (parts.get('Head'), parts.get('Body')) if o]
    for o in parts.values(): o.hide_render = o.hide_get() or o.name.startswith(('Acc_', 'Hair_hat', 'Hair2'))
    nt = mat.node_tree; N = nt.nodes; L = nt.links
    out_node = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    bsdf = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    def target(name, size=SIZE):
        im = bpy.data.images.new(name, size, size, alpha=False); im.colorspace_settings.name = 'Non-Color'
        t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t; t.select = True
        return im, t
    def run(kind):
        bpy.ops.object.select_all(action='DESELECT')
        for o in skinned: o.select_set(True)
        bpy.context.view_layer.objects.active = skinned[0]
        bpy.ops.object.bake(type=kind, use_clear=True, margin=8)
    # ambient occlusion from everything he wears (collars, hair, the eyes in their sockets)
    import time; t0 = time.time()
    sc.cycles.samples = SAMPLES
    ao, t_ao = target('skin_ao', SIZE // 2); run('AO'); N.remove(t_ao); log('ao', round(time.time() - t0)); t0 = time.time()
    sc.cycles.samples = 4
    # thickness: occlusion seen from inside the body (thin = ears, nostrils, lids: the light passes there)
    keep = [l.from_socket for l in out_node.inputs['Surface'].links]
    aon = N.new('ShaderNodeAmbientOcclusion'); aon.inside = True; aon.only_local = True; aon.samples = 16; aon.inputs['Distance'].default_value = 0.035
    em = N.new('ShaderNodeEmission'); L.new(aon.outputs['AO'], em.inputs['Color'])
    L.new(em.outputs['Emission'], out_node.inputs['Surface'])
    th, t_th = target('skin_thick', SIZE // 2); run('EMIT'); N.remove(t_th); log('thickness', round(time.time() - t0)); t0 = time.time()
    for s in keep: L.new(s, out_node.inputs['Surface'])
    N.remove(aon); N.remove(em)
    # pores and fine creases, in metres on the body: pores about 1.1 mm apart, a finer grain over them
    tc = N.new('ShaderNodeTexCoord')
    vor = N.new('ShaderNodeTexVoronoi'); vor.feature = 'F1'; vor.inputs['Scale'].default_value = 900.0; vor.inputs['Randomness'].default_value = 0.9
    noi = N.new('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = 140.0; noi.inputs['Detail'].default_value = 6.0; noi.inputs['Roughness'].default_value = 0.6
    L.new(tc.outputs['Object'], vor.inputs['Vector']); L.new(tc.outputs['Object'], noi.inputs['Vector'])
    pore = N.new('ShaderNodeMapRange'); pore.inputs['From Min'].default_value = 0.0; pore.inputs['From Max'].default_value = 0.18
    L.new(vor.outputs['Distance'], pore.inputs['Value'])
    mix = N.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.35
    L.new(noi.outputs['Fac'], mix.inputs[0]); L.new(pore.outputs['Result'], mix.inputs[2])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.55; bump.inputs['Distance'].default_value = 0.0006
    L.new(mix.outputs['Value'], bump.inputs['Height'])
    had = [l.from_socket for l in bsdf.inputs['Normal'].links]
    L.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    sc.render.bake.normal_space = 'TANGENT'
    sc.cycles.samples = 2
    nm, t_nm = target('skin_normal'); run('NORMAL'); N.remove(t_nm); log('normal', round(time.time() - t0))
    for n in (tc, vor, noi, pore, mix, bump): N.remove(n)
    for s in had: L.new(s, bsdf.inputs['Normal'])
    # roughness: skin 0.5, a little rougher in its cavities, smoother where it is thin and taut
    # occlusion and thickness are soft: baked at half size, brought up to the normal map's size
    for x in (ao, th): x.scale(SIZE, SIZE)
    a, t = pixels(ao)[..., 0], pixels(th)[..., 0]
    rough = np.clip(0.47 + (1 - a) * 0.16 - (1 - t) * 0.04, 0.35, 0.75)
    orm = np.ones((SIZE, SIZE, 4), np.float32); orm[..., 0] = 0.25 + 0.75 * a; orm[..., 1] = rough; orm[..., 2] = t
    im = bpy.data.images.new('skin_orm', SIZE, SIZE, alpha=False); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(orm.ravel()); im.pack(); nm.pack()
    # wire the material so the exporter writes normalTexture, occlusionTexture and metallicRoughnessTexture
    t_n = N.new('ShaderNodeTexImage'); t_n.image = nm; nmap = N.new('ShaderNodeNormalMap')
    L.new(t_n.outputs['Color'], nmap.inputs['Color']); L.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    t_o = N.new('ShaderNodeTexImage'); t_o.image = im; sep = N.new('ShaderNodeSeparateColor')
    L.new(t_o.outputs['Color'], sep.inputs['Color'])
    L.new(sep.outputs['Green'], bsdf.inputs['Roughness']); L.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    grp = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if 'Occlusion' not in grp.interface.items_tree: grp.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    g = N.new('ShaderNodeGroup'); g.node_tree = grp; L.new(sep.outputs['Red'], g.inputs['Occlusion'])
    bsdf.inputs['Subsurface Weight'].default_value = 0.15
    bsdf.inputs['Subsurface Radius'].default_value = (1.0, 0.2, 0.1)
    for x in (ao, th): bpy.data.images.remove(x)
    log('skin baked', SIZE)


mat = skin_material()
if mat:
    finer_skin(mat)
    bake_skin(mat)

tri1 = sum(len(p.vertices) - 2 for o in parts.values() for p in o.data.polygons)
log('triangles', tri0, '→', tri1)

# ------------------------------------------------------------------------------------------------ 5. export
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=False, export_skins=True, export_morph=True, export_morph_normal=False,
                          export_animations=False, export_image_format='WEBP', export_image_quality=90, export_yup=True, export_extras=True,
                          export_tangents=False, export_def_bones=False)
log('wrote', OUT)

if SHOT:
    import subprocess
    subprocess.run([bpy.app.binary_path, '-b', '--factory-startup', '-P', str(Path(__file__).with_name('shot.py')), '--', OUT, SHOT], check=True)
