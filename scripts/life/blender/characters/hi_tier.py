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

# life-3d-standard: a person is 18,000 to 45,000 triangles and 1.7 MB; the detail lives in the maps, so only the eyes
# (172 triangles) are subdivided unless --subdiv asks for the whole body (a film close-up, never the game)
SUBDIV = {'Eyes': 2} if '--subdiv' not in argv else {'Head': 1, 'Body': 1, 'Clothes': 1, 'Shoes': 1, 'Eyes': 2, 'Acc_glasses_round': 1, 'Acc_glasses_square': 1}
HAIR = ('Hair', 'Hair_hat', 'Hair2')


def log(*a): print('[hi]', *a, flush=True)


# ------------------------------------------------------------------------------------------------ import
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True, merge_vertices='--no-merge' not in argv)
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


# ------------------------------------------------------------------------------------------------ 1b. the face (target §2)
def landmarks():
    """the face's points in the world, found from the eyes and the head's own surface"""
    head = parts.get('Head')
    if not head or len(EYES) < 2: return None
    mw = head.matrix_world; ew = parts['Eyes'].matrix_world
    cl, cr = (ew @ Vector(EYES[0][0])), (ew @ Vector(EYES[1][0]))
    if cl.x < cr.x: cl, cr = cr, cl
    co = np.array([mw @ v.co for v in head.data.vertices]); mid = (cl + cr) / 2; e = (cl - cr).length
    centre = co.mean(0); F = Vector((0, 1 if mid.y > centre[1] else -1, 0)); U = Vector((0, 0, 1)); Lx = Vector((1, 0, 0))
    rel = co - np.array(mid); fwd = rel @ np.array(F); up = rel[:, 2]; side = rel[:, 0]
    m = (np.abs(side) < 0.2 * e) & (up < -0.3 * e) & (up > -1.3 * e)
    nose = co[np.where(m)[0][fwd[m].argmax()]]
    m = (np.abs(side) < 0.25 * e) & (fwd > 0.3 * e) & (up < -1.3 * e)
    chin = co[np.where(m)[0][up[m].argmin()]] if m.any() else np.array(mid - U * 2.0 * e + F * 0.6 * e)
    ears = []
    for sg in (1, -1):
        m = (up > -0.7 * e) & (up < 0.3 * e) & (side * sg > 0)
        ears.append(co[np.where(m)[0][(side[m] * sg).argmax()]])
    return dict(mid=np.array(mid), cl=np.array(cl), cr=np.array(cr), e=e, F=np.array(F), U=np.array(U), L=np.array(Lx), nose=nose, chin=chin, ears=ears)


def gauss(p, c, r):
    d = np.linalg.norm(p - c, axis=-1); return np.exp(-(d / r) ** 2)


def shape_face(lm):
    """fuller cheeks, a defined chin and jaw, a nose with a bridge; every morph moves with it, the neck seam stays put"""
    head = parts['Head']; me = head.data; mw = head.matrix_world; inv = mw.inverted().to_3x3()
    shapes, names = key_coords(me)
    P = np.array([mw @ Vector(v) for v in shapes[0]]); Nn = np.array([(mw.to_3x3() @ v.normal).normalized() for v in me.vertices])
    e, F, U, Lx = lm['e'], lm['F'], lm['U'], lm['L']
    d = np.zeros_like(P)
    for c, sg in ((lm['cl'], 1), (lm['cr'], -1)):
        ck = c - U * 0.75 * e + Lx * sg * 0.12 * e + F * 0.05 * e
        d += Nn * (0.055 * e * gauss(P, ck, 0.5 * e))[:, None]                                      # cheeks
        jw = lm['chin'] + U * 0.35 * e + Lx * sg * 0.85 * e - F * 0.45 * e
        d += Nn * (0.03 * e * gauss(P, jw, 0.4 * e))[:, None]                                       # the jaw's corner
    nb = lm['nose'] - F * 0.45 * e
    d += (P - nb) * (0.12 * gauss(P, lm['nose'] - F * 0.12 * e, 0.42 * e))[:, None]                 # a bigger nose
    br = lm['mid'] - U * 0.35 * e + F * 0.15 * e
    d += F * (0.03 * e * gauss(P, br, 0.25 * e))[:, None]                                          # its bridge
    d += (F * 0.04 * e - U * 0.02 * e) * gauss(P, lm['chin'], 0.38 * e)[:, None]                    # the chin
    # the neck seam (the head's open edge) never moves
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    edge = np.array([v.co for v in bm.verts if v.is_boundary and (mw @ v.co).z < lm['mid'][2] - 1.2 * e]); bm.free()
    if len(edge):
        from mathutils.kdtree import KDTree as KD
        kd = KD(len(edge))
        for i, q in enumerate(edge): kd.insert(mw @ Vector(q), i)
        kd.balance()
        guard = np.array([min(kd.find(Vector(p))[2] / (0.35 * e), 1.0) for p in P])
        d *= guard[:, None] ** 2
    dl = np.array([inv @ Vector(x) for x in d])
    set_key_coords(head, shapes + dl[None], names)
    # brows with thickness: each brow a third taller about its own middle
    b = parts.get('Brows')
    if b:
        s, nm = key_coords(b.data)
        for sg in (1, -1):
            m = s[0][:, 0] * sg > 0.004
            if m.any(): zc = s[0][m, 2].mean(); s[:, m, 2] = zc + (s[:, m, 2] - zc) * 1.35
        set_key_coords(b, s, nm)
    log('face shaped: cheeks, jaw, nose, bridge, chin, brows; e', round(e, 4))


LM = landmarks()
if LM and '--no-face' not in argv: shape_face(LM)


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
        if n in INFLATE and n != 'Eyes': inflate(parts[n], INFLATE[n])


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


def tex_node_any(mat):
    return next((n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None)


def pixels_any(im):
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)


def hair_colour(obj):
    """what the cards look like on average, then dark and matt (target §2: dark hair, never grey): luminance at most 0.016"""
    c = np.array([0.03, 0.02, 0.015])
    for m in obj.data.materials:
        node = m and m.node_tree and tex_node_any(m)
        if node:
            px = pixels_any(node.image); a = px[..., 3] > 0.5
            if a.sum() > 50: c = px[..., :3][a].mean(0) * np.array(FACTORS.get(m.name, [1, 1, 1])); break
    lum = float(c @ np.array([0.2126, 0.7152, 0.0722]))
    if lum > 0.016: c = c * (0.016 / lum)
    g = c.mean(); c = c * 0.8 + g * 0.2
    return tuple(float(x) for x in c)


def scalp(hair, head, lm):
    """the part of the head the hair covers: faces whose normal ray meets the cards within 5 cm, never round the eyes"""
    mw_h = head.matrix_world
    cards = bmesh.new(); cards.from_mesh(hair.data); cards.transform(hair.matrix_world); bvh = BVHTree.FromBMesh(cards)
    e, F = lm['e'], Vector(lm['F']); eye_z = lm['mid'][2]; eye_f = float(np.array(lm['mid']) @ lm['F'])
    bm = bmesh.new(); bm.from_mesh(head.data)
    for l in list(bm.verts.layers.shape): bm.verts.layers.shape.remove(l)
    bm.transform(mw_h); bm.normal_update(); bm.faces.ensure_lookup_table()
    keep = set()
    for f in bm.faces:
        c = f.calc_center_median(); n = f.normal
        if c.z < eye_z + 0.55 * e and c.dot(F) > eye_f - 1.0 * e: continue          # the brow, the eyes and the cheeks: never hair
        if c.z < eye_z - 1.6 * e: continue
        if bvh.ray_cast(c - n * 0.002, n, 0.05)[0] is not None: keep.add(f.index)
    faces = list(bm.faces)
    for _ in range(2):
        keep |= {g.index for i in keep for v in faces[i].verts for g in v.link_faces}
    for _ in range(2):
        keep = {i for i in keep if sum(1 for v in faces[i].verts for g in v.link_faces if g.index in keep) > 3 * len(faces[i].verts)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    cards.free(); bm.normal_update()
    return bm


def lock_solids(bm, lm, head_bvh, seed=7):
    """
    12 to 16 thick overlapping locks, each a tapered curved solid laid on the scalp from the crown toward its own edge:
    a fringe swept to one side that breaks the forehead line, locks over the sides, one in front of each ear, a tapered
    nape and lift at the crown. Ends sit just past the hairline, so the mass reads as cut hair, not a cap.
    """
    rnd = np.random.default_rng(seed)
    bvh = BVHTree.FromBMesh(bm)
    co = np.array([v.co for v in bm.verts]); C = Vector(co.mean(0)); C.z -= 0.02
    F, U, Lx = Vector(lm['F']), Vector((0, 0, 1)), Vector((1, 0, 0))
    def direc(az, el):
        a, b = math.radians(az), math.radians(el)
        return (F * (math.cos(b) * math.cos(a)) + Lx * (math.cos(b) * math.sin(a)) + U * math.sin(b)).normalized()
    # the hairline: for each azimuth, the lowest elevation the scalp reaches
    rel = co - np.array(C); azs = np.degrees(np.arctan2(rel @ np.array(Lx), rel @ np.array(F))); els = np.degrees(np.arcsin(rel[:, 2] / np.linalg.norm(rel, axis=1)))
    def hairline(az):
        m = np.abs(((azs - az + 180) % 360) - 180) < 12
        return float(els[m].min()) if m.any() else 0.0
    def surf(d):
        hit = bvh.ray_cast(C + d * 0.2, -d, 0.2)
        if hit[0] is not None: return hit[0]
        hit = head_bvh.ray_cast(C + d * 0.2, -d, 0.2)
        return hit[0] + d * 0.0012 if hit[0] is not None else C + d * 0.08
    # (start az, start el, end az, width mm, height mm, overlap past the hairline in degrees)
    hl0 = hairline(0)
    locks = [(-35, 72, -8, 22, 7, 7), (-12, 76, 14, 24, 8, 9), (12, 74, 34, 22, 7, 8), (35, 68, 55, 20, 6, 5),          # the fringe, swept
             (60, 64, 78, 22, 6, 2), (95, 60, 102, 22, 6, 2), (72, 40, 70, 12, 4, 4),                                       # his left, the sideburn
             (-60, 64, -80, 22, 6, 2), (-95, 60, -104, 22, 6, 2), (-72, 40, -70, 12, 4, 4),                               # his right
             (135, 66, 140, 24, 6, 2), (175, 70, 178, 24, 6, 3), (-135, 66, -142, 24, 6, 2),                              # the back, to the nape
             (180, 86, 20, 26, 9, -30), (90, 84, -160, 22, 7, -40), (-90, 84, 150, 22, 7, -40)]                           # the crown, lifted
    verts, faces = [], []
    K, R = 16, 8
    for az0, el0, az1, w0, h0, over in locks:
        el1 = hairline(az1) - over if over >= 0 else el0 + over
        az0 += rnd.uniform(-5, 5); w0 *= rnd.uniform(0.9, 1.1)
        crown = over < 0
        pts = []
        for i in range(K + 1):
            s = i / K
            az = az0 + (az1 - az0) * s; el = el0 + (el1 - el0) * (s ** 0.85 if not crown else s)
            d = direc(az, el); p = surf(d)
            h = h0 * 0.001 * (1 - s ** 2.2) + 0.0008
            lift = (0.004 if crown else 0.0015) * math.sin(math.pi * min(s * 1.6, 1.0))
            curl = 0.003 * max(0, s - 0.75) / 0.25 if not crown else 0
            pts.append((p + d * (h * 0.5 + lift + curl - 0.0006), d, h, w0 * 0.001 * (0.7 + 0.3 * math.sin(math.pi * min(s * 2, 1) / 2)) * (1 - s) ** 0.6 + 0.0006))
        base = len(verts)
        for i, (p, d, h, w) in enumerate(pts):
            t = (pts[min(i + 1, K)][0] - pts[max(i - 1, 0)][0]).normalized()
            b = t.cross(d).normalized(); n = b.cross(t).normalized()
            for k in range(R):
                a = 2 * math.pi * k / R
                verts.append(p + b * (math.cos(a) * w * 0.5) + n * (math.sin(a) * h * 0.5))
        for i in range(K):
            for k in range(R):
                a, b2 = base + i * R + k, base + i * R + (k + 1) % R
                faces.append((a, b2, b2 + R, a + R))
        faces.append(tuple(base + k for k in range(R))[::-1]); faces.append(tuple(base + K * R + k for k in range(R)))
    return verts, faces, len(locks)


def sculpt_hair(hair, head, lm, shell=0.0025):
    """
    target §2: one sculpted mass of cut locks, dark and matt, seated on the skull with no gap. The scalp is lifted a few
    millimetres (1.5 at the hairline), the locks are laid over it, and the two are fused by a voxel remesh, smoothed and
    brought down to a game's count. The hair takes the head bone's weight; its material is a flat dark matt colour.
    """
    col = hair_colour(hair)
    bm = scalp(hair, head, lm)
    if len(bm.faces) < 50: bm.free(); return False
    bm.verts.ensure_lookup_table()
    edge = np.array([v.is_boundary for v in bm.verts], np.float32); nbr = [[x.other_vert(v).index for x in v.link_edges] for v in bm.verts]
    ring = edge.copy()
    for _ in range(3): ring = np.maximum(ring, np.array([ring[nb].max() * 0.5 if nb else 0 for nb in nbr], np.float32))
    for v in bm.verts: v.co = v.co + v.normal * float(shell * (1 - ring[v.index]) + 0.0012 * ring[v.index])
    hb = bmesh.new(); hb.from_mesh(head.data)
    for l in list(hb.verts.layers.shape): hb.verts.layers.shape.remove(l)
    hb.transform(head.matrix_world); head_bvh = BVHTree.FromBMesh(hb); hb.free()
    lv, lf, n = lock_solids(bm, lm, head_bvh)
    off = len(bm.verts)
    # the shell as a closed solid: its own surface, and a copy 2 mm under it, joined at the edge
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.002)
    vs = [bm.verts.new(p) for p in lv]
    for f in lf:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    me = bpy.data.meshes.new('hair_fuse'); bm.to_mesh(me); bm.free()
    tmp = bpy.data.objects.new('_fuse', me); bpy.context.scene.collection.objects.link(tmp)
    rm = tmp.modifiers.new('rm', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0018; rm.adaptivity = 0
    sm = tmp.modifiers.new('sm', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 4
    dc = tmp.modifiers.new('dc', 'DECIMATE'); dc.ratio = 1.0
    dg = bpy.context.evaluated_depsgraph_get(); full = len(tmp.evaluated_get(dg).data.polygons)
    dc.ratio = min(1.0, 4500 / max(full, 1)); dg.update()
    new = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(tmp, do_unlink=True)
    new.transform(hair.matrix_world.inverted())
    for p in new.polygons: p.use_smooth = True
    # weights: the bone that carries most of the cards
    groups = {}
    for v in hair.data.vertices:
        for g in v.groups: groups[g.group] = groups.get(g.group, 0) + g.weight
    gname = hair.vertex_groups[max(groups, key=groups.get)].name if groups else 'head'
    mats = list(hair.data.materials)
    if hair.data.shape_keys: hair.shape_key_clear()
    hair.data = new
    for m in mats: new.materials.append(m)
    for g in list(hair.vertex_groups): hair.vertex_groups.remove(g)
    vg = hair.vertex_groups.new(name=gname); vg.add(list(range(len(new.vertices))), 1.0, 'REPLACE')
    for m in mats:
        b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        for l in list(b.inputs['Base Color'].links) + list(b.inputs['Alpha'].links): m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value = (*col, 1.0); b.inputs['Alpha'].default_value = 1.0
        b.inputs['Roughness'].default_value = 0.62; m.blend_method = 'OPAQUE'
        if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.35
    log('hair sculpted:', n, 'locks fused on the scalp,', len(new.polygons), 'faces, colour', [round(x, 3) for x in col], 'bone', gname)
    return True


if '--cards' not in argv and 'Head' in parts and LM:
    for nm_ in ('Hair', 'Hair2'):
        if nm_ in parts: sculpt_hair(parts[nm_], parts['Head'], LM)


# ------------------------------------------------------------------------------------------------ 3c. cloth (target §2)
def bone_pt(name, tail=False):
    b = rig.data.bones.get(name)
    return np.array(rig.matrix_world @ (b.tail_local if tail else b.head_local)) if b else None


def fit_clothes(cl, body, gap=0.003, pull=0.85, reach=0.07):
    """
    a shirt that fits: where the garment stands off the body by more than `gap`, it is drawn in by `pull` of the excess,
    fading out by `reach`, so a sleeve hugs the upper arm and the body is no longer a bell; a hem that hangs free stays free
    """
    bb = bmesh.new(); bb.from_mesh(body.data)
    for l in list(bb.verts.layers.shape): bb.verts.layers.shape.remove(l)
    bb.transform(body.matrix_world); bvh = BVHTree.FromBMesh(bb); bb.free()
    mw = cl.matrix_world; inv = mw.inverted().to_3x3()
    shapes, names = key_coords(cl.data)
    d = np.zeros_like(shapes[0])
    for i, v in enumerate(shapes[0]):
        p = mw @ Vector(v); hit = bvh.find_nearest(p)
        if hit[0] is None: continue
        ex = hit[3] - gap
        if ex <= 0: continue
        w = pull * max(0.0, 1 - ex / reach)
        d[i] = inv @ ((hit[0] - p).normalized() * ex * w)
    set_key_coords(cl, shapes + d[None], names)
    return float(np.linalg.norm(d, axis=1).mean())


def edge_band(cl, width=0.016):
    """distance from every vertex to the garment's open edges (collar, cuffs, hem) along the surface, as a colour layer"""
    me = cl.data; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    import heapq
    dist = np.full(len(bm.verts), 1e9); hq = []
    for v in bm.verts:
        if v.is_boundary: dist[v.index] = 0; heapq.heappush(hq, (0.0, v.index))
    while hq:
        dv, i = heapq.heappop(hq)
        if dv > dist[i] or dv > width: continue
        for e in bm.verts[i].link_edges:
            o = e.other_vert(bm.verts[i]); nd = dv + e.calc_length()
            if nd < dist[o.index]: dist[o.index] = nd; heapq.heappush(hq, (nd, o.index))
    bm.free()
    band = np.clip(1 - dist / width, 0, 1)
    if 'band' in me.color_attributes: me.color_attributes.remove(me.color_attributes['band'])
    a = me.color_attributes.new('band', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.repeat(band, 4).astype(np.float32))
    # the edge rolls over itself: a ribbed band stands a millimetre proud
    n = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', n)
    shapes, names = key_coords(me)
    set_key_coords(cl, shapes + (n.reshape(-1, 3) * (0.0012 * band[:, None]))[None], names)
    return int((band > 0).sum())


def cloth_height(nt, P):
    """the cloth's relief in the material's own nodes: rib in the edge bands, seams at the shoulders, folds at armpit and waist"""
    N, L = nt.nodes, nt.links
    made = []
    def node(t, **kw):
        n = N.new(t); made.append(n)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def mathop(op, a, b=None):
        m = node('ShaderNodeMath', operation=op)
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): m.inputs[i].default_value = x
            else: L.new(x, m.inputs[i])
        return m.outputs[0]
    geo = node('ShaderNodeNewGeometry')
    band = node('ShaderNodeAttribute', attribute_name='band')
    sep = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    # rib: 2.2 mm stripes across the band (along x at the collar, round the arm at the cuffs)
    ribx = node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X'); ribx.inputs['Scale'].default_value = 1 / 0.0022 / 2; ribx.inputs['Distortion'].default_value = 0
    L.new(geo.outputs['Position'], ribx.inputs['Vector'])
    ribyz = node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z'); ribyz.inputs['Scale'].default_value = 1 / 0.0022 / 2
    L.new(geo.outputs['Position'], ribyz.inputs['Vector'])
    side = mathop('SMOOTH_MIN', mathop('ABSOLUTE', sep.outputs['X']), 0.12); armish = mathop('GREATER_THAN', side, 0.11)
    rib = mathop('ADD', mathop('MULTIPLY', ribyz.outputs['Fac'], armish), mathop('MULTIPLY', ribx.outputs['Fac'], mathop('SUBTRACT', 1.0, armish)))
    h = mathop('MULTIPLY', mathop('MULTIPLY', rib, band.outputs['Fac']), 0.6)
    # the band's own edge: a step where the rib meets the cloth
    h = mathop('ADD', h, mathop('MULTIPLY', mathop('GREATER_THAN', band.outputs['Fac'], 0.02), 0.25))
    # seams: a groove round each armhole and along the top of each shoulder
    for sh in P['shoulders']:
        if sh is None: continue
        dn = node('ShaderNodeVectorMath', operation='DISTANCE'); dn.inputs[1].default_value = tuple(float(x) for x in sh['c'])
        L.new(geo.outputs['Position'], dn.inputs[0])
        g = mathop('ABSOLUTE', mathop('SUBTRACT', dn.outputs['Value'], sh['r']))
        groove = mathop('MULTIPLY', mathop('SUBTRACT', 1.0, mathop('MINIMUM', mathop('DIVIDE', g, 0.0016), 1.0)), -0.7)
        h = mathop('ADD', h, groove)
    # folds: long soft waves under the arms and over the waist, broken up by noise
    for c, r, sc_, dirn in P['folds']:
        dn = node('ShaderNodeVectorMath', operation='DISTANCE'); dn.inputs[1].default_value = tuple(float(x) for x in c)
        L.new(geo.outputs['Position'], dn.inputs[0])
        m = mathop('POWER', mathop('MAXIMUM', mathop('SUBTRACT', 1.0, mathop('DIVIDE', dn.outputs['Value'], r)), 0.0), 2.0)
        wv = node('ShaderNodeTexWave', wave_type='BANDS', bands_direction=dirn, wave_profile='SIN'); wv.inputs['Scale'].default_value = sc_; wv.inputs['Distortion'].default_value = 6.0; wv.inputs['Detail'].default_value = 2.0
        L.new(geo.outputs['Position'], wv.inputs['Vector'])
        h = mathop('ADD', h, mathop('MULTIPLY', mathop('MULTIPLY', wv.outputs['Fac'], m), 1.4))
    # the weave
    noi = node('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = 2500.0; noi.inputs['Detail'].default_value = 2.0
    L.new(geo.outputs['Position'], noi.inputs['Vector'])
    h = mathop('ADD', h, mathop('MULTIPLY', noi.outputs['Fac'], 0.12))
    return h, made


def bake_cloth(cl):
    """one normal picture for the garment, shared by all its materials (they share one layout)"""
    if not cl.data.uv_layers: return
    up = bone_pt('upperarm_l'), bone_pt('upperarm_r'); pel = bone_pt('pelvis'); sp = bone_pt('spine_02')
    co = np.array([cl.matrix_world @ v.co for v in cl.data.vertices])
    sh = []
    for u in up:
        if u is None: sh.append(None); continue
        d = np.linalg.norm(co - u, axis=1); top = co[np.abs(co[:, 0] - u[0]) < 0.01]
        r = float(np.median(np.linalg.norm(top - u, axis=1))) if len(top) > 5 else float(np.percentile(d, 2)) + 0.02
        sh.append({'c': u, 'r': r * 1.05})
    folds = []
    for u in up:
        if u is not None: folds.append((u - np.array([0, 0, 0.06]) * 1 + np.array([-np.sign(u[0]) * 0.03, 0, 0]), 0.07, 70.0, 'Z'))
    if pel is not None and sp is not None: folds.append(((pel + sp) / 2, 0.14, 45.0, 'Z'))
    for u, s_ in zip(up, (1, -1)):
        if u is not None: folds.append((u + np.array([s_ * 0.16, 0, -0.02]), 0.06, 80.0, 'X'))   # the elbow-side crease of a sleeve
    S = SIZE // 2
    im = bpy.data.images.new('cloth_normal', S, S, alpha=False); im.colorspace_settings.name = 'Non-Color'
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 2; sc.render.bake.normal_space = 'TANGENT'
    undo = []
    for m in cl.data.materials:
        if not m or not m.node_tree: continue
        nt = m.node_tree; b = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        h, made = cloth_height(nt, {'shoulders': sh, 'folds': folds})
        bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.8; bump.inputs['Distance'].default_value = 0.0012
        nt.links.new(h, bump.inputs['Height']); had = [l.from_socket for l in b.inputs['Normal'].links]; nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
        undo.append((nt, b, made + [bump], t, had))
    bpy.ops.object.select_all(action='DESELECT'); cl.select_set(True); bpy.context.view_layer.objects.active = cl
    for o in parts.values():
        o.hide_render = o is not cl and (o.hide_get() or o.name.startswith(('Acc_', 'Hair_hat', 'Hair2')))
    bpy.ops.object.bake(type='NORMAL', use_clear=True, margin=6)
    im.pack()
    for nt, b, made, t, had in undo:
        for n in made: nt.nodes.remove(n)
        for s in had: nt.links.new(s, b.inputs['Normal'])
        nmap = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nmap.inputs['Color']); nt.links.new(nmap.outputs['Normal'], b.inputs['Normal'])
    log('cloth baked: rib, seams, folds,', S, 'px over', len(undo), 'materials')


if 'Clothes' in parts and 'Body' in parts and '--no-cloth' not in argv:
    mv = fit_clothes(parts['Clothes'], parts['Body'])
    nb = edge_band(parts['Clothes'])
    log('clothes fitted (mean pull', round(mv * 1000, 1), 'mm), edge bands on', nb, 'vertices')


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


def warm_skin(mat, lm):
    """
    target §2: warm olive skin, redder at the cheeks, the nose and the ears. The redness is a mask baked from the face's
    own points (world position, soft spheres) into the skin's layout, then laid over the warmed picture.
    """
    node = tex_node(mat)
    if not node or not lm: return
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1
    nt = mat.node_tree; N = nt.nodes; L = nt.links
    out_node = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    keep = [l.from_socket for l in out_node.inputs['Surface'].links]
    geo = N.new('ShaderNodeNewGeometry'); acc = None; tmp = [geo]
    e = lm['e']; U = lm['U']; F = lm['F']; Lx = lm['L']
    spots = [(lm['cl'] - U * 0.8 * e + Lx * 0.15 * e + F * 0.1 * e, 0.62 * e, 1.0), (lm['cr'] - U * 0.8 * e - Lx * 0.15 * e + F * 0.1 * e, 0.62 * e, 1.0),
             (lm['nose'], 0.38 * e, 0.8), (lm['ears'][0], 0.45 * e, 0.9), (lm['ears'][1], 0.45 * e, 0.9), (lm['chin'], 0.3 * e, 0.35)]
    for c, r, k in spots:
        dn = N.new('ShaderNodeVectorMath'); dn.operation = 'DISTANCE'; dn.inputs[1].default_value = tuple(float(x) for x in c)
        L.new(geo.outputs['Position'], dn.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0; mr.inputs['From Max'].default_value = r
        mr.inputs['To Min'].default_value = k; mr.inputs['To Max'].default_value = 0; mr.interpolation_type = 'SMOOTHSTEP'
        L.new(dn.outputs['Value'], mr.inputs['Value']); tmp += [dn, mr]
        if acc is None: acc = mr.outputs['Result']
        else:
            mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; L.new(acc, mx.inputs[0]); L.new(mr.outputs['Result'], mx.inputs[1]); acc = mx.outputs['Value']; tmp.append(mx)
    em = N.new('ShaderNodeEmission'); L.new(acc, em.inputs['Color']); L.new(em.outputs['Emission'], out_node.inputs['Surface']); tmp.append(em)
    S = 512
    im = bpy.data.images.new('skin_red', S, S, alpha=False); im.colorspace_settings.name = 'Non-Color'
    t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t; tmp.append(t)
    skinned = [o for o in (parts.get('Head'), parts.get('Body')) if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in skinned: o.select_set(True)
    bpy.context.view_layer.objects.active = skinned[0]
    bpy.ops.object.bake(type='EMIT', use_clear=True, margin=8)
    for n in tmp: N.remove(n)
    for s in keep: L.new(s, out_node.inputs['Surface'])
    W = node.image.size[0]; im.scale(W, W); red = pixels(im)[..., 0:1]; bpy.data.images.remove(im)
    px = pixels(node.image); rgb = px[..., :3]
    rgb = rgb * np.array([1.0, 0.9, 0.76]) * 0.92                                   # warm olive
    rgb = rgb * (1 - 0.5 * red) + rgb * np.array([1.14, 0.8, 0.74]) * 0.5 * red     # blood under the thin places
    px[..., :3] = np.clip(rgb, 0, 1); node.image.pixels.foreach_set(px.ravel()); node.image.pack()
    log('skin warmed; redness at cheeks, nose, ears')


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
    if '--no-warm' not in argv: warm_skin(mat, LM)
    bake_skin(mat)
if 'Clothes' in parts and '--no-cloth' not in argv: bake_cloth(parts['Clothes'])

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
