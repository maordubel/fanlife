"""LIFE · studio: one source vehicle made ours, step one: geometry and raw maps. Step two (wear, paint mask) is dress.py.

  blender -b --factory-startup -P refine.py -- <recipe.json> <id> [--px 2048] [--quick]

The recipe (vehicles.json) says what the source is and what it becomes: real length in metres, which way it looks, what
is dropped (badges, plates, luggage), which class each material is. Then:
 1 the high copy: joined, turned to look down -Y, scaled to its real length, on the ground, centred
 2 the low copy: faces no outside ray can reach are removed (the cabin, the engine), coincident points welded, collapsed to
   the triangle target; a symmetrical car keeps its left half, so the same map gives the half twice the texels
 3 its own UVs, then baked from the high copy in Cycles: colour (through the glass, so the dark cabin is in the pane),
   class, roughness and metal, tangent relief, occlusion with a ground plane, position and facing (for dust and fading)
 4 mirrored back, two lighter levels; <id>.glb (lod0, lod1, lod2) and <id>-raw.npz in $OUT
"""
import json, math, os, re, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

A = sys.argv[sys.argv.index('--') + 1:]
R = next(r for r in json.load(open(A[0]))['vehicles'] if r['id'] == A[1])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
QUICK = '--quick' in A
PX = int(A[A.index('--px') + 1]) if '--px' in A else (512 if QUICK else 2048)
SRC, OUT = os.environ['SRC'], os.environ['OUT']
CLASS = ['trim', 'paint', 'glass', 'tyre', 'chrome', 'lamp', 'tail', 'amber', 'cabin', 'second', 'print', 'mixed']
CAR = R.get('kind') in (None, 'bus'); MIRROR = R.get('mirror', CAR)


def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)


def straight(o):
    """a wheel left turned by its maker is set straight ahead: its axle is the way most of its broad faces look"""
    me = o.data; best = max(range(0, 180, 2), key=lambda a: sum(p.area * abs(p.normal.x * math.cos(math.radians(a)) + p.normal.y * math.sin(math.radians(a))) ** 8 for p in me.polygons))
    axis = 0 if R.get('front', '-y') in ('-y', 'y') else 90; d = (best - axis + 90) % 180 - 90
    if 3 < abs(d) < 45:
        c = sum((Vector(q) for q in o.bound_box), Vector()) / 8; me.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(-d), 4, 'Z') @ Matrix.Translation(-c)); print('straight', o.name, d)


def bring(Q):
    """one source's meshes as plain copies in the world, each material carrying its class"""
    old = set(bpy.data.objects); kind, ref = Q['src'].split(':'); ref = ref.split('@')[0]
    if kind == 'own': import goods; goods.build(ref, Q.get('lang', 'he'))
    else:
        f = f'{SRC}/{ref}'; f = f + '.glb' if os.path.exists(f + '.glb') else next(os.path.join(f, n) for n in os.listdir(f) if n.endswith('.gltf'))
        bpy.ops.import_scene.gltf(filepath=f)
    bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in old]; keep = []
    def cls(name, part=''): return next((c for rx, c in Q.get('classes', []) if re.search(rx, name) or re.search(rx, part)), 'trim')
    for o in [o for o in new if o.type == 'MESH' and o.data.polygons]:
        if any(re.search(rx, o.name) for rx in Q.get('dropParts', [])): continue
        if Q.get('onlyParts') and not any(re.search(rx, o.name) for rx in Q['onlyParts']): continue
        if 'within' in Q:
            c = sum((o.matrix_world @ Vector(q) for q in o.bound_box), Vector()) / 8
            if not all(Q['within'][0][i] <= c[i] <= Q['within'][1][i] for i in range(3)): continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        n = bpy.data.objects.new(o.name, me); bpy.context.scene.collection.objects.link(n); n.matrix_world = o.matrix_world.copy()
        me.transform(n.matrix_world); n.matrix_world = Matrix()
        if o.matrix_world.determinant() < 0: me.flip_normals()
        # its materials carry the part's class, so parts of one material can differ
        for i, sl in enumerate(o.material_slots):
            m = sl.material
            if m is None: m = bpy.data.materials.new('none'); m.use_nodes = True
            c = m['klass'] if kind == 'own' else cls(m.name, o.name)
            if m.get('klass', c) != c: m = m.copy()
            m['klass'] = c
            if i < len(me.materials): me.materials[i] = m
        if not me.materials: m = bpy.data.materials.new('none'); m.use_nodes = True; m['klass'] = cls('-', o.name); me.materials.append(m)
        uv = me.uv_layers.active
        if uv is None: uv = me.uv_layers.new(name='src')
        # parts that share one material and differ only by their place on its map: [material, u0, v0, u1, v1, class], v from the top
        for rx, u0, v0, u1, v1, c in Q.get('regions', []):
            made = {}
            for f in me.polygons:
                m = me.materials[f.material_index]
                if m is None or not re.search(rx, m.name.split('|')[0]): continue
                q = sum((uv.data[l].uv for l in f.loop_indices), Vector((0, 0))) / f.loop_total
                if u0 <= q.x % 1 <= u1 and v0 <= (1 - q.y) % 1 <= v1:
                    if m.name not in made: n2 = m.copy(); n2.name = f'{m.name}|{c}'; n2['klass'] = c; me.materials.append(n2); made[m.name] = len(me.materials) - 1
                    f.material_index = made[m.name]
        uv.name = 'src'
        for name in [l.name for l in me.uv_layers if l.name != 'src']: me.uv_layers.remove(me.uv_layers[name])
        if any(re.search(rx, o.name) for rx in Q.get('wheels', [])): straight(n)
        keep.append(n)
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
    if 'fit' in Q or 'at' in Q or 'copies' in Q:
        # a piece of a composition: [axis, metres] sets its size, then it stands at `at`, turned by rx, rz; `copies` repeats it
        rot = Matrix.Rotation(math.radians(Q.get('rz', 0)), 4, 'Z') @ Matrix.Rotation(math.radians(Q.get('rx', 0)), 4, 'X') @ Matrix.Rotation(math.radians(Q.get('ry', 0)), 4, 'Y')
        for n in keep: n.data.transform(rot)
        v = [x.co for n in keep for x in n.data.vertices]; a, b = Vector(map(min, zip(*v))), Vector(map(max, zip(*v))); d = b - a
        k = Q['fit'][1] / d['xyz'.index(Q['fit'][0])] if 'fit' in Q else 1; c = Vector(((a.x + b.x) / 2, (a.y + b.y) / 2, a.z)); base = Matrix.Scale(k, 4) @ Matrix.Translation(-c); more = []
        for i, at in enumerate(Q.get('copies') or [Q.get('at', [0, 0, 0])]):
            M = Matrix.Translation(at[:3]) @ Matrix.Rotation(math.radians(at[3] if len(at) > 3 else 0), 4, 'Z') @ Matrix.Scale(at[4] if len(at) > 4 else 1, 4) @ base
            for n in keep: q = bpy.data.objects.new(n.name, n.data.copy()); bpy.context.scene.collection.objects.link(q); q.data.transform(M); more.append(q)
        for n in keep: bpy.data.objects.remove(n, do_unlink=True)
        keep = more
    return keep


def load():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    keep = [o for q in (R.get('sources') or [R]) for o in bring(q)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in keep: o.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]; len(keep) > 1 and bpy.ops.object.join(); hi = keep[0]; hi.name = 'hi'
    drop = [i for i, m in enumerate(hi.data.materials) if m and any(re.search(rx, m.name) for rx in R.get('dropMats', []))]
    bm = bmesh.new(); bm.from_mesh(hi.data)
    if drop: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in drop], context='FACES')
    turn = {'-y': 0, 'x': -90, 'y': 180, '-x': 90}[R.get('front', '-y')] + R.get('turn', 0)
    bm.transform(Matrix.Rotation(math.radians(turn), 4, 'Z'))
    v = [x.co for x in bm.verts if x.link_faces]
    lo, up = Vector(map(min, zip(*v))), Vector(map(max, zip(*v))); k = R['length'] / (up.y - lo.y) if 'length' in R else 1; cx = R.get('cx', (lo.x + up.x) / 2)
    S = Matrix.Diagonal((k * R.get('sx', 1), k, k * R.get('sz', 1), 1))
    bm.transform(S @ Matrix.Translation(-Vector((cx, (lo.y + up.y) / 2, lo.z))))
    # what sticks out where a badge or a source's own plate was: boxes in metres of the finished car
    # (whole loose pieces only, so no hole is left), and by itself every small piece on the centre line of bonnet, grille and lid
    L = R.get('length', 0) / 2; off = [(Vector(a), Vector(b)) for a, b in R.get('cut', [])]; todo = set(bm.faces); gone = []
    if R.get('badges', CAR): off += [(Vector((-.11, s * L - (0 if s > 0 else .12), .5)), Vector((.11, s * L + (.12 if s > 0 else 0), 1.12))) for s in (-1, 1)] + [(Vector((-.09, -L, .5)), Vector((.09, -L * .72, 1.1))), (Vector((-.09, L * .66, .5)), Vector((.09, L + .02, 1.12)))]
    while todo and off:
        f = todo.pop(); isl, st = [f], [f]
        while st:
            for v in st.pop().verts:
                for n in v.link_faces:
                    if n in todo: todo.discard(n); st.append(n); isl.append(n)
        vs = [v.co for q in isl for v in q.verts]; a, b = Vector(map(min, zip(*vs))), Vector(map(max, zip(*vs)))
        if any(all(p[i] <= a[i] and b[i] <= q[i] for i in range(3)) for p, q in off): gone += isl
    if gone: print('badges off', len(gone)); bmesh.ops.delete(bm, geom=gone, context='FACES')
    # faces that are another class than their material says (a tail lens inside a painted map): [class, lo, hi, (only from)]
    for q in R.get('mark', []):
        for f in bm.faces:
            c = f.calc_center_median(); c.x = abs(c.x)
            if not all(q[1][i] <= c[i] <= q[2][i] for i in range(3)): continue
            m = hi.data.materials[f.material_index]
            if m['klass'] == q[0] or (len(q) > 3 and m['klass'] != q[3]): continue
            n = f"{m.name}~{q[0]}"; k = next((i for i, x in enumerate(hi.data.materials) if x.name == n), None)
            if k is None: x = m.copy(); x.name = n; x['klass'] = q[0]; hi.data.materials.append(x); k = len(hi.data.materials) - 1
            f.material_index = k
    if CAR: plates(bm)
    bm.to_mesh(hi.data); bm.free(); hi.data.update()
    bpy.context.view_layer.update(); print("high", tris(hi), 'size', [round(x, 2) for x in hi.dimensions], flush=True)
    return hi


PLATES = {}


def plates(bm):
    """the source's own number plates: loose pieces the size of one, on the centre line at either end. They go, and where
    they hung is where ours hang ([y, z, lean in degrees]); the recipe's `plate` heights stand in where none is found"""
    todo, L = set(bm.faces), max(v.co.y for v in bm.verts)
    for f in list(todo):
        if f not in todo: continue
        isl, st = [], [f]; todo.discard(f)
        while st:
            q = st.pop(); isl.append(q)
            for v in q.verts:
                for n in v.link_faces:
                    if n in todo: todo.discard(n); st.append(n)
        vs = [v.co for q in isl for v in q.verts]; a, b = Vector(map(min, zip(*vs))), Vector(map(max, zip(*vs))); d = b - a
        if R.get('show') and abs(a.x + b.x) < .06 and abs(a.y + b.y) / 2 > L * .8 and d.x < .7: print('piece', len(isl), [round(x, 2) for x in (*a, *b)])
        if .26 < d.x < .62 and .07 < math.hypot(d.z, d.y) < .2 and d.y < .14 and abs(a.x + b.x) < .08 and abs((a.y + b.y) / 2) > L * .78 and a.z < 1.05:
            end = 'front' if a.y < 0 else 'rear'
            if d.x > .4 or end in PLATES or R.get('plates') != 'keep':
                n = max((q.normal * (1 if q.normal.y * a.y > 0 else -1) * q.calc_area() for q in isl), key=lambda x: x.length); n = n.normalized()
                if abs(n.z) > .75: continue  # a flat lid or a lip, not a plate
                y = a.y if a.y < 0 else b.y
                if end not in PLATES or abs(y) > abs(PLATES[end][0]): PLATES[end] = [round((a.y + b.y) / 2 + (-.012 if a.y < 0 else .012), 3), round((a.z + b.z) / 2, 3), round(math.degrees(math.asin(max(-1, min(1, n.z)))), 1)]
                print('plate off', end, [round(x, 2) for x in d], PLATES[end]); bmesh.ops.delete(bm, geom=isl, context='FACES')
    tree = BVHTree.FromBMesh(bm)
    for end, z in R.get('plate', {}).items():
        if end in PLATES: continue
        s = -1 if end == 'front' else 1; h = [tree.ray_cast(Vector((x, s * 9, z + dz)), Vector((0, -s, 0)))[0] for x in (-.2, 0, .2) for dz in (-.045, .045)]
        y = max([abs(q.y) for q in h if q and abs(q.y) > L * .7] or [L]); PLATES[end] = [round(s * (y + .008), 3), z, 0]


def nodes(hi):
    """every material's own inputs, kept as sockets to send wherever a pass wants them"""
    out = []
    for m in hi.data.materials:
        m.use_nodes = True; t = m.node_tree; b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b is None: b = t.nodes.new('ShaderNodeBsdfPrincipled')
        o = next((n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'), None) or t.nodes.new('ShaderNodeOutputMaterial')
        for n in t.nodes:
            if n.type == 'TEX_IMAGE': n.interpolation = 'Linear'
        out.append({'m': m, 't': t, 'b': b, 'o': o, 'e': t.nodes.new('ShaderNodeEmission'), 'c': m['klass']})
    return out


def feed(n, socket, default):
    """a node output for a principled input (its link, or its value)"""
    t, s = n['t'], n['b'].inputs[socket]
    if s.links: return s.links[0].from_socket
    v = t.nodes.new('ShaderNodeRGB' if socket == 'Base Color' else 'ShaderNodeValue')
    v.outputs[0].default_value = s.default_value if socket != 'Base Color' else s.default_value[:]
    return v.outputs[0]


def solid(n):
    q = n['t'].nodes.new('ShaderNodeMath'); q.operation = 'GREATER_THAN'; q.inputs[1].default_value = R.get('solid', .9); n['t'].links.new(feed(n, 'Alpha', 1), q.inputs[0]); return q.outputs[0]


def mode(ns, what):
    for n in ns:
        t, e, o = n['t'], n['e'], n['o']
        surf = e.outputs[0]
        for l in list(e.inputs[0].links): t.links.remove(l)
        if what == 'colour':
            if n['c'] == 'glass': tr = t.nodes.new('ShaderNodeBsdfTransparent'); surf = tr.outputs[0]
            else: t.links.new(feed(n, 'Base Color', None), e.inputs[0])
            if n['c'] == 'mixed': tr = t.nodes.new('ShaderNodeBsdfTransparent'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(solid(n), mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(e.outputs[0], mx.inputs[2]); surf = mx.outputs[0]
        elif what == 'pane':
            if n['c'] != 'glass': e.inputs[0].default_value = (0, 0, 0, 1)
            else: t.links.new(feed(n, 'Base Color', None), e.inputs[0])
        elif what == 'class' and n['c'] == 'mixed':
            # one material holds the panes and what frames them: its alpha tells which is which
            a, b = (CLASS.index(x) / 16 + 1 / 32 for x in ('glass', R.get('mixed', 'trim'))); q = t.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'
            t.links.new(solid(n), q.inputs[0]); q.inputs[1].default_value = b - a; q.inputs[2].default_value = a; t.links.new(q.outputs[0], e.inputs[0])
        elif what == 'class': v = CLASS.index(n['c']) / 16 + 1 / 32; e.inputs[0].default_value = (v, v, v, 1)
        elif what == 'rm':
            c = t.nodes.new('ShaderNodeCombineColor'); t.links.new(feed(n, 'Metallic', 0), c.inputs[2]); t.links.new(feed(n, 'Roughness', 0), c.inputs[1]); t.links.new(c.outputs[0], e.inputs[0])
        elif what in ('pos', 'facing'):
            g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'
            k = 1 / 16 if what == 'pos' else .5; a.inputs[1].default_value = (k,) * 3; a.inputs[2].default_value = (.5,) * 3
            t.links.new(g.outputs['Position' if what == 'pos' else 'True Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
        elif what == 'shade': surf = n['b'].outputs[0]
        t.links.new(surf, o.inputs['Surface'])


def lowmesh(hi):
    lo = hi.copy(); lo.data = hi.data.copy(); lo.name = 'lod0'; bpy.context.scene.collection.objects.link(lo)
    kl = [m['klass'] for m in hi.data.materials]
    bm = bmesh.new(); bm.from_mesh(lo.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if kl[f.material_index] == 'cabin'], context='FACES')
    if R.get('hidden', True):
        # an outside ray: up to 40 ways off the face over the ground; none gets out = never seen
        tree = BVHTree.FromBMesh(bm, epsilon=0); rng = np.random.default_rng(3); d = rng.normal(size=(40, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
        d = [Vector(x) for x in d if x[2] > -.25]; gone = []
        for f in bm.faces:
            c, seen = f.calc_center_median(), False
            pts = [c] + ([c.lerp(v.co, .7) for v in f.verts] if f.calc_area() > .002 else [])
            for q in pts:
                for x in d:
                    s = 1 if x.dot(f.normal) > 0 else -1
                    if tree.ray_cast(q + f.normal * s * .004, x, 30)[0] is None: seen = True; break
                if seen: break
            if not seen: gone.append(f)
        bmesh.ops.delete(bm, geom=gone, context='FACES')
    if MIRROR:
        g = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=g, plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True, dist=1e-4)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=R.get('weld', .0012))
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(lo.data); bm.free(); only(lo)
    want = R.get('tri', 14000) // (2 if MIRROR else 1); had = tris(lo)
    if had > want:
        if MIRROR:
            # the cut edge stays on the plane, so the halves meet
            vg = lo.vertex_groups.new(name='seam'); vg.add([v.index for v in lo.data.vertices if v.co.x > 2e-4], 1, 'REPLACE')
        d = lo.modifiers.new('d', 'DECIMATE'); d.ratio = want / had
        if MIRROR: d.vertex_group = 'seam'; d.vertex_group_factor = 1.0
        bpy.ops.object.modifier_apply(modifier='d')
    lo.vertex_groups.clear()
    # a source with bare corners: every hard edge gets the small round a pressed panel or a planed board has (the standard's
    # least shape, scripts/life/studio/check-models.mjs), so light runs along it
    least = {'street': 950, 'small': 280}.get(R.get('kind'), 6600) // (2 if MIRROR else 1)
    if tris(lo) < least:
        for seg in (1, 2, 3):
            keep = lo.data.copy(); b = lo.modifiers.new('b', 'BEVEL'); b.width = R.get('round', .006 if R.get('kind') else .012); b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(26); b.use_clamp_overlap = True; b.harden_normals = False
            t = lo.modifiers.new('t', 'TRIANGULATE')
            for m in ('b', 't'): bpy.ops.object.modifier_apply(modifier=m)
            if tris(lo) >= least or seg == 3: break
            lo.data = keep
        while tris(lo) < least:
            # broad flat panels: their longest edges are cut, the shape stays
            bm = bmesh.new(); bm.from_mesh(lo.data); e = sorted(bm.edges, key=lambda q: -q.calc_length())[:max(40, len(bm.edges) // 6)]
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(lo.data); bm.free()
        if MIRROR:
            bm = bmesh.new(); bm.from_mesh(lo.data)
            for v in bm.verts:
                if abs(v.co.x) < 2e-3: v.co.x = 0
            bm.to_mesh(lo.data); bm.free()
    print('low half' if MIRROR else 'low', had, '->', tris(lo), flush=True)
    return lo, kl


def smooth(o, deg):
    only(o)
    if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))


def unwrap(lo, kl):
    for l in list(lo.data.uv_layers): lo.data.uv_layers.remove(l)
    lo.data.uv_layers.new(name='UVMap'); only(lo)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(R.get('uvAngle', 58)), island_margin=0, area_weight=.4, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    # texels go where the eye goes: the underside and the arches get a third
    bm = bmesh.new(); bm.from_mesh(lo.data); u = bm.loops.layers.uv.active; top = max(v.co.z for v in bm.verts)
    for f in bm.faces:
        k = .3 if CAR and f.normal.z < -.75 and f.calc_center_median().z < top * .3 else 1
        if k != 1:
            for l in f.loops: l[u].uv *= k
    bm.to_mesh(lo.data); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0025, shape_method='CONCAVE' if len(lo.data.polygons) < 16000 else 'AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    # how much of a metre a texel is, for the standard
    me = lo.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
    a = np.abs(np.cross(uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0])).sum() / 2; s = sum(p.area for p in me.polygons)
    print('uv filled %.2f, texels a metre at 1024: %d' % (a, 1024 * math.sqrt(a / s)), flush=True)


def bake(hi, lo, ns):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 8; sc.cycles.transparent_max_bounces = 24
    w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w; w.light_settings.distance = .9
    t = bpy.data.materials.new('target'); t.use_nodes = True; tx = t.node_tree.nodes.new('ShaderNodeTexImage'); t.node_tree.nodes.active = tx
    lo.data.materials.clear(); lo.data.materials.append(t)
    for p in lo.data.polygons: p.material_index = 0
    for a in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(lo, 'visible_' + a, False)
    bpy.ops.mesh.primitive_plane_add(size=30); ground = bpy.context.object; ground.data.materials.append(bpy.data.materials.new('g'))
    ex = R.get('cage', .012); raw = {}
    for key, kind, n in (('colour', 'EMIT', 4), ('class', 'EMIT', 1), ('rm', 'EMIT', 2), ('pos', 'EMIT', 1), ('facing', 'EMIT', 1), ('normal', 'NORMAL', 4), ('ao', 'AO', 8 if QUICK else 48)):
        mode(ns, 'shade' if kind in ('NORMAL', 'AO') else key)
        ground.hide_render = kind != 'AO'
        im = bpy.data.images.new(key, PX, PX, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
        im.pixels.foreach_set(np.zeros(PX * PX * 4, np.float32)); tx.image = im; sc.cycles.samples = n
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        kw = dict(type=kind, use_selected_to_active=True, cage_extrusion=ex, max_ray_distance=ex * 3.2, margin=0, use_clear=True, target='IMAGE_TEXTURES')
        if kind == 'NORMAL': kw['normal_space'] = 'TANGENT'
        bpy.ops.object.bake(**kw)
        a = np.empty(PX * PX * 4, np.float32); im.pixels.foreach_get(a); raw[key] = a.reshape(PX, PX, 4).astype(np.float16); print('baked', key, flush=True)
    bpy.data.objects.remove(ground, do_unlink=True)
    return raw


def finish(lo):
    if MIRROR:
        bm = bmesh.new(); bm.from_mesh(lo.data)
        for v in bm.verts:
            if v.co.x < .004: v.co.x = 0
        bm.to_mesh(lo.data)
        d = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])['geom']
        vs = [x for x in d if isinstance(x, bmesh.types.BMVert)]; fs = [x for x in d if isinstance(x, bmesh.types.BMFace)]
        for v in vs: v.co.x = -v.co.x
        bmesh.ops.reverse_faces(bm, faces=fs)
        bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v.co.x) < 1e-5], dist=1e-5)
        bm.to_mesh(lo.data); bm.free()
    out = [lo]
    for i, n in enumerate(R.get('lods', [2600, 480]), 1):
        o = lo.copy(); o.data = lo.data.copy(); o.name = f'lod{i}'; bpy.context.scene.collection.objects.link(o); only(o)
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / tris(lo)); d.use_symmetry = MIRROR; d.symmetry_axis = 'X'; bpy.ops.object.modifier_apply(modifier='d'); o.data.validate(); smooth(o, 50); out.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in out:
        o.select_set(True); o.data.name = o.name
        for a in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(o, 'visible_' + a, True)
        print(o.name, tris(o), flush=True)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{R['id']}.glb", export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_apply=False)
    return {o.name: tris(o) for o in out}


hi = load(); ns = nodes(hi); lo, kl = lowmesh(hi); smooth(lo, R.get('smooth', 42)); unwrap(lo, kl)
raw = bake(hi, lo, ns); size = [round(x, 3) for x in hi.dimensions]; st = finish(lo)
half = lambda a: a[::2, ::2]; u8 = lambda a: (np.clip(a.astype(np.float32), 0, 1) * 255 + .5).astype(np.uint8)
np.savez_compressed(f"{OUT}/{R['id']}-raw.npz", colour=u8(np.clip(raw['colour'][..., :3].astype(np.float32), 0, 1) ** (1 / 2.2)), klass=(raw['class'][..., 0] * 16).astype(np.uint8), hit=raw['class'][..., 3] > .5, normal=u8(raw['normal'][..., :3]), rm=u8(raw['rm'][..., 1:3]), ao=u8(half(raw['ao'][..., 0])), facing=u8(half(raw['facing'][..., :3])), pos=half(raw['pos'][..., :3]))
json.dump({'id': R['id'], 'size': size, 'tris': st, 'plates': PLATES, 'mirror': MIRROR, 'px': PX}, open(f"{OUT}/{R['id']}.json", 'w'))
print('DONE', R['id'], flush=True)
