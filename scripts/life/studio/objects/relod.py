"""LIFE · studio: the two lighter shapes of one thing, from its full shape (called by relod.mjs).

    blender -b --factory-startup -P relod.py -- full.glb out.glb <triangles of lod1> <triangles of lod2> <vehicles|street|small>

lod1  its points welded, what is smaller than 5 cm gone, then Decimate: the weld is what keeps the body closed. The wheels
      are reduced by themselves and keep more, so they stay round.
lod2  a closed skin: what its outline from 40 sides leaves of a block (so no sheet of it can open), drawn onto the real
      surface; every triangle takes its picture from one island, so no paint runs over an edge. The wheels are drums.
"""
import sys
import bmesh, bpy
import numpy as np
import pyopenvdb as vdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SRC, OUT, N1, N2, KIND = sys.argv[sys.argv.index('--') + 1:][:5]  # KIND: vehicles, street or small
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for x in list(bpy.data.objects):
    if x is not o: bpy.data.objects.remove(x)
tris = lambda q: sum(len(p.vertices) - 2 for p in q.data.polygons)


def islands(bm, same=lambda e: True):
    """the parts that hang together, over the edges `same` lets through"""
    seen, out = set(), []
    for f in bm.faces:
        if f in seen: continue
        isl = [f]; seen.add(f)
        for g in isl:
            for e in g.edges:
                if not same(e): continue
                for h in e.link_faces:
                    if h not in seen: seen.add(h); isl.append(h)
        out.append(isl)
    return out


def welded(least, weld=.0015):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
    b = bmesh.new(); b.from_mesh(c.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=weld)
    dead = []
    for isl in islands(b):
        co = np.array([v.co for f in isl for v in f.verts])
        if np.linalg.norm(co.max(0) - co.min(0)) < least: dead += isl
    bmesh.ops.delete(b, geom=dead, context='FACES'); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(c.data); b.free()
    bpy.context.view_layer.objects.active = c
    if c.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    return c


def wheels(c):
    """the tyres, found by their shape: round from the side, thin, on the ground -> [(centre, radius, half width)]"""
    b = bmesh.new(); b.from_mesh(c.data); out = []; least = min(v.co.z for v in b.verts)
    for isl in islands(b):
        co = np.array([v.co for f in isl for v in f.verts]); lo, hi = co.min(0), co.max(0); d = hi - lo
        if .42 < d[2] < 1.15 and abs(d[1] - d[2]) < .12 * d[2] and .03 < d[0] < .5 and lo[2] < least + .09: out.append(((lo + hi) / 2, float(d[1] + d[2]) / 4, float(d[0]) / 2))
    b.free(); out.sort(key=lambda w: -w[1]); best = []
    for w in out:
        if all(np.linalg.norm((w[0] - u[0])[1:]) > .3 or abs(w[0][0] - u[0][0]) > .5 for u in best): best.append(w)
    return best if len(best) in (4, 6) else []


def inwheel(p, ws, k=1.03): return any(abs(p[0] - w[0][0]) < w[2] + .05 and np.hypot(p[1] - w[0][1], p[2] - w[0][2]) < w[1] * k for w in ws)


def part(c, ws, inside):
    """the wheels alone, or everything but the wheels"""
    p = c.copy(); p.data = c.data.copy(); bpy.context.scene.collection.objects.link(p); b = bmesh.new(); b.from_mesh(p.data)
    bmesh.ops.delete(b, geom=[f for isl in islands(b) if all(inwheel(v.co, ws) for g in isl for v in g.verts) != inside for f in isl], context='FACES'); b.to_mesh(p.data); b.free(); return p


def join(a, b):
    bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); return a


def lack(a, b):
    """how much of b's outline a leaves open or adds, by rays from 26 sides (a sheet seen from behind is not there)"""
    def look(c):
        q = bmesh.new(); q.from_mesh(c.data); tr = BVHTree.FromBMesh(q); q.free(); return tr
    A, B = look(a), look(b); P = np.array([v.co for v in b.data.vertices]); lo, hi = P.min(0), P.max(0); mid = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2; bad = all_ = 0
    for t in (.08, .5):
        for s in np.arange(13) * 2 * np.pi / 13:
            d = Vector((np.cos(s) * np.cos(t), np.sin(s) * np.cos(t), np.sin(t))); e = d.cross(Vector((0, 0, 1))).normalized(); u = e.cross(d)
            for x in np.linspace(-R, R, 90):
                for y in np.linspace(-R * .5, R * .5, 40):
                    p = Vector(mid) + e * x + u * y + d * (R + 1); hits = []
                    for tr in (A, B):
                        q, depth = p, None
                        for _ in range(6):
                            at, n, _i, _d = tr.ray_cast(q, -d, 40)
                            if at is None: break
                            if n.dot(d) > 0: depth = (at - p).length; break
                            q = at - d * 1e-3
                        hits.append(depth)
                    if hits[1] is not None: all_ += 1
                    if (hits[0] is None) != (hits[1] is None) or (hits[0] is not None and abs(hits[0] - hits[1]) > min(.22, R * .1)): bad += 1
    return bad / max(1, all_)


def sheets(n):
    """the welded body reduced, its wheels apart from it"""
    c = welded((.05 if n > 1500 else .14) if CAR else 0, .0015 if CAR else .0006)
    if not ws: reduce(c, n); return c
    tyres, body = part(c, ws, True), part(c, ws, False); bpy.data.objects.remove(c); whole = tyres.copy(); whole.data = tyres.data.copy(); reduce(tyres, min(tris(tyres), int(n * .29)))
    if lack(tyres, whole) > .1: bpy.data.objects.remove(tyres); tyres = paint(drums(c0 := welded(.05), ws), c0, .06); bpy.data.objects.remove(c0); said.append('drums')
    tyres.data.uv_layers[0].name = body.data.uv_layers[0].name; bpy.data.objects.remove(whole); reduce(body, n - tris(tyres)); return join(body, tyres)


def shade(c, angle):
    bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c; bpy.ops.object.shade_smooth_by_angle(angle=angle)


def reduce(c, n):
    bpy.context.view_layer.objects.active = c; m = c.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, n / max(1, tris(c))); bpy.ops.object.modifier_apply(modifier='d')


def drums(c, ws):
    """a wheel as a drum of twelve sides with its hub's ring"""
    m = bpy.data.meshes.new('drums'); s = bpy.data.objects.new('drums', m); bpy.context.scene.collection.objects.link(s); q = bmesh.new()
    for (cx, cy, cz), rad, half in ws:
        side = 1 if cx > 0 else -1; ring = lambda x, k: [q.verts.new((x, cy + rad * k * np.cos(a), cz + rad * k * np.sin(a))) for a in np.arange(12) * np.pi / 6]
        A, B2, C2 = ring(cx + side * half, 1), ring(cx - side * half, 1), ring(cx + side * half * .92, .6); mid = q.verts.new((cx + side * half * .92, cy, cz)); fs = []
        for i in range(12):
            j = (i + 1) % 12; fs += [q.faces.new((A[i], A[j], B2[j])), q.faces.new((A[i], B2[j], B2[i])), q.faces.new((A[i], C2[j], A[j])), q.faces.new((A[i], C2[i], C2[j])), q.faces.new((mid, C2[j], C2[i]))]
        for g in fs:
            g.normal_update(); want = Vector((side, 0, 0)) if abs(g.normal.x) > .7 else g.calc_center_median() - Vector((g.calc_center_median().x, cy, cz))
            if g.normal.dot(want) < 0: g.normal_flip()
    q.to_mesh(m); q.free(); return s


def paint(s, c, reach):
    """c's picture on s"""
    m = s.data; b = bmesh.new(); b.from_mesh(c.data); uv = b.loops.layers.uv.active; tree = BVHTree.FromBMesh(b)
    while m.uv_layers: m.uv_layers.remove(m.uv_layers[0])
    # the picture: the island of the face before a triangle's middle, and each corner's nearest place on that same island
    joined = lambda e: len(e.link_faces) == 2 and all(sum((l[uv].uv - x[uv].uv).length < 1e-4 for l in e.link_faces[0].loops if l.vert is vt for x in e.link_faces[1].loops if x.vert is vt) for vt in e.verts)
    b.faces.ensure_lookup_table(); b.faces.index_update(); isle = islands(b, joined); of = {f.index: i for i, isl in enumerate(isle) for f in isl}; trees = {}
    def island_tree(i):
        if i not in trees: trees[i] = BVHTree.FromPolygons([x.co[:] for f in isle[i] for x in f.verts], [(3 * j, 3 * j + 1, 3 * j + 2) for j in range(len(isle[i]))])
        return trees[i]
    lay = m.uv_layers.new(name=b.loops.layers.uv.active.name); q = bmesh.new(); q.from_mesh(m); q.normal_update(); L = q.loops.layers.uv.active
    for f in q.faces:
        c0 = f.calc_center_median(); hit = tree.ray_cast(c0 + f.normal * reach, -f.normal, 2.4 * reach); i = hit[2] if hit[2] is not None else tree.find_nearest(c0)[2]; isl = isle[of[i]]; t = island_tree(of[i])
        for l in f.loops:
            at, _n, j, _d = t.find_nearest(l.vert.co); src = isl[j]; A, B_, C = (x.vert.co for x in src.loops); U = [x[uv].uv for x in src.loops]
            e0, e1, e2 = B_ - A, C - A, at - A; d00, d01, d11, d20, d21 = e0.dot(e0), e0.dot(e1), e1.dot(e1), e2.dot(e0), e2.dot(e1); den = d00 * d11 - d01 * d01 or 1e-12
            y = (d11 * d20 - d01 * d21) / den; z = (d00 * d21 - d01 * d20) / den; l[L].uv = U[0] * (1 - y - z) + U[1] * y + U[2] * z
    q.to_mesh(m); q.free(); b.free(); return s


def skin(c, n, ws, fine=110):
    body = part(c, ws, False) if ws else c; b = bmesh.new(); b.from_mesh(body.data); uv = b.loops.layers.uv.active
    tree = BVHTree.FromBMesh(b)
    P = np.array([[v.co[:] for v in f.verts] for f in b.faces]); lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0)
    h = float(max(hi - lo)) / fine; rng = np.random.default_rng(1); area = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2
    k = np.repeat(np.arange(len(P)), np.maximum(1, (area / (h * h) * 10).astype(int))); w = rng.dirichlet((1, 1, 1), len(k)); pts = np.concatenate([(P[k] * w[:, :, None]).sum(1), P.reshape(-1, 3)])
    dim = np.ceil((hi - lo) / h).astype(int) + 7; g = np.stack(np.meshgrid(*[np.arange(d) for d in dim], indexing='ij'), -1).reshape(-1, 3) * h + lo - 3 * h
    keep = np.ones(len(g), bool)
    views = [(np.cos(a) * np.cos(t), np.sin(a) * np.cos(t), np.sin(t)) for t in (0, .5, 1.05) for a in np.linspace(0, np.pi * (1 if t == 0 else 2), 12 if t == 0 else 14, endpoint=False)] + [(0, 0, 1)]
    for d in views:
        d = np.array(d, float); a = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0)); a /= np.linalg.norm(a); e = np.cross(d, a); A = np.stack([a, e], 1)
        q = pts @ A; s = q.min(0) - 4 * h; ij = ((q - s) / h).astype(int); sil = np.zeros(ij.max(0) + 6, bool); sil[ij[:, 0], ij[:, 1]] = True
        # a crack between two sheets is not a hole in the thing: closed by one cell
        big = sil.copy(); big[1:] |= sil[:-1]; big[:-1] |= sil[1:]; big[:, 1:] |= sil[:, :-1]; big[:, :-1] |= sil[:, 1:]
        fit = big.copy(); fit[1:] &= big[:-1]; fit[:-1] &= big[1:]; fit[:, 1:] &= big[:, :-1]; fit[:, :-1] &= big[:, 1:]; sil |= fit
        r = ((g @ A - s) / h).astype(int); ok = ((r >= 0) & (r < sil.shape)).all(1); r = np.clip(r, 0, np.array(sil.shape) - 1); keep &= ok & sil[r[:, 0], r[:, 1]]
    F = keep.reshape(dim).astype(np.float32); B = F.copy()
    for ax in range(3): B = (np.roll(B, 1, ax) + 2 * B + np.roll(B, -1, ax)) / 4
    grid = vdb.FloatGrid(); grid.copyFromArray(B); v, quads = grid.convertToQuads(isovalue=.42)
    v = v * h + lo - 3 * h + h / 2
    m = bpy.data.meshes.new('lod2'); m.from_pydata(v.tolist(), [], quads.tolist()); m.validate(); s = bpy.data.objects.new('lod2', m); bpy.context.scene.collection.objects.link(s)
    q = bmesh.new(); q.from_mesh(m)
    bmesh.ops.recalc_face_normals(q, faces=q.faces); bmesh.ops.triangulate(q, faces=q.faces); q.to_mesh(m); q.free(); reduce(s, n - 72 * len(ws))
    # onto the real surface, where that turns no triangle over
    q = bmesh.new(); q.from_mesh(m); q.normal_update()
    for x in q.verts:
        at, *_r, dist = tree.find_nearest(x.co)
        if at is None or dist > 1.6 * h: continue
        was, up = x.co.copy(), [g.normal.copy() for g in x.link_faces]; x.co = at
        for g in x.link_faces: g.normal_update()
        if any(g.normal.dot(u) < .55 or g.calc_area() < 1e-6 for g, u in zip(x.link_faces, up)):
            x.co = was
            for g in x.link_faces: g.normal_update()
    q.to_mesh(m); q.free()
    b.free()
    if ws: bpy.data.objects.remove(body); s = join(s, drums(c, ws))
    return paint(s, c, 3 * h)


CAR = KIND == 'vehicles'; far = welded(.12 if CAR else 0); full = tris(far); ws = wheels(far) if CAR else []; real = welded(0); said = []
def best(sizes, fine, most):
    for n in sizes:
        c = sheets(n); off = lack(c, real); said.append(f'{off:.3f}')
        if off < (most if n < sizes[-1] or len(sizes) == 1 else most * 1.55): return c
        bpy.data.objects.remove(c)
    # the skin fills what is open by right (a lorry's rails): there the nearer shape stands for the far one too
    if not CAR: s = one.copy(); s.data = one.data.copy(); bpy.context.scene.collection.objects.link(s); said[-1] += ' the nearer'; return s
    s = skin(far, sizes[0], ws, fine); off = lack(s, real); said.append(f'skin {off:.3f}')
    if off < .3 or len(sizes) == 1: return s
    bpy.data.objects.remove(s); s = one.copy(); s.data = one.data.copy(); bpy.context.scene.collection.objects.link(s); return s
one = best([int(N1)] if CAR else [int(N1), int(int(N1) * 1.3), int(int(N1) * 1.8)], 170, .16 if CAR else .32); one.name = 'lod1'; two = best([int(N2), int(int(N2) * 1.4), int(int(N2) * 1.8)], 110, .08); two.name = 'lod2'
if tris(two) > .92 * tris(one): two.data = one.data.copy()
bpy.data.objects.remove(far); bpy.data.objects.remove(real)
shade(one, .8); shade(two, .7)
bpy.ops.object.select_all(action='DESELECT'); one.select_set(True); two.select_set(True); print('LODS', full, tris(one), tris(two), 'wheels', len(ws), *said)
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_format='GLB', export_materials='NONE', export_apply=True)
