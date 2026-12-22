"""TUL: source cat -> her body, eyes, whiskers, skeleton. blender -b -P cat.py -- <source.glb> <out.blend>. Coat: cat_paint.py."""
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Matrix, Vector
from common import *
import rig
from dog import part, tube

SCALE = .91   # a slim young female: 30 cm to the ear tips
TAIL = [(.118, .232), (.150, .213), (.185, .183), (.220, .150), (.255, .122), (.285, .104), (.313, .095)]
BONES = {
    'root': (None, (0, .05, .235), (0, .05, .275)),
    'hips': ('root', (0, .05, .235), (0, .115, .225)),
    'spine1': ('root', (0, .05, .235), (0, -.03, .232)),
    'spine2': ('spine1', (0, -.03, .232), (0, -.10, .228)),
    'chest': ('spine2', (0, -.10, .228), (0, -.175, .222)),
    'neck1': ('chest', (0, -.175, .222), (0, -.205, .243)),
    'neck2': ('neck1', (0, -.205, .243), (0, -.235, .262)),
    'head': ('neck2', (0, -.235, .262), (0, -.305, .258)),
    'jaw': ('head', (0, -.245, .243), (0, -.295, .234)),
    'ear.L': ('head', (.032, -.262, .295), (.042, -.262, .330)),
    'lid.L': ('head', (.0195, -.286, .272), (.0195, -.300, .276)),
    **{f'tail{i + 1}': ('hips' if not i else f'tail{i}', (0, *TAIL[i]), (0, *TAIL[i + 1])) for i in range(6)},
    'scapula.L': ('chest', (.028, -.145, .238), (.042, -.195, .168)),
    'arm.L': ('scapula.L', (.042, -.195, .168), (.043, -.148, .132)),
    'fore.L': ('arm.L', (.043, -.148, .132), (.028, -.170, .035)),
    'wrist.L': ('fore.L', (.028, -.170, .035), (.026, -.178, .014)),
    'toes.L': ('wrist.L', (.026, -.178, .014), (.026, -.204, .008)),
    'thigh.L': ('hips', (.032, .085, .200), (.045, .045, .125)),
    'shin.L': ('thigh.L', (.045, .045, .125), (.025, .118, .062)),
    'hock.L': ('shin.L', (.025, .118, .062), (.022, .112, .018)),
    'foot.L': ('hock.L', (.022, .112, .018), (.022, .070, .008)),
}


def upright(P):
    """the source rests upside down and turned; stand it on its feet, on the middle line, facing -y"""
    from scipy.spatial import cKDTree
    from scipy.optimize import minimize
    P = (P - (P.min(0) + P.max(0)) / 2) * (.5 / np.ptp(P, 0).max()) * [1, -1, -1]
    def off(q): n = np.array([math.cos(q[0]), math.sin(q[0]), 0]); d = P @ n - q[1]; return cKDTree(P).query((P - 2 * d[:, None] * n)[::4])[0].mean() * 1e3
    a = min(range(0, 180, 3), key=lambda a: off([math.radians(a), (P @ [math.cos(math.radians(a)), math.sin(math.radians(a)), 0]).mean()])); a = math.radians(a)
    a, c = minimize(off, [a, (P @ [math.cos(a), math.sin(a), 0]).mean()], method='Nelder-Mead').x
    P = P @ np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) - [c, 0, 0]
    if P[P[:, 2] > P[:, 2].max() - .05][:, 1].mean() > P[:, 1].mean(): P = P * [-1, -1, 1]
    lo, hi = P.min(0), P.max(0); return (P - [0, (lo[1] + hi[1]) / 2, lo[2]]) * (.33 / (hi[2] - lo[2]))


def shape(P):
    P = P.copy(); x, y, z = P.T.copy()
    # smaller, softer head for a young female; small ears
    c = np.array([0, -.262, .262]); hd = smooth(.0, .05, -(y + .215) + (z - .25) * .3) * (z > .2)
    e = hd * smooth(.292, .302, z); P[:, 2] -= e * (z - .295) * .22; P[:, 0] -= np.sign(x) * e * (z - .295) * .10
    # smaller, almond eyes
    for sx in (1, -1):
        r = np.hypot(x - .0195 * sx, z - .272); w = (1 - smooth(.013, .030, r)) * smooth(-.262, -.275, y); P[:, 0] += w * (.0195 * sx - x) * .32; P[:, 2] += w * (.272 - z) * .54
    # slimmer trunk, tucked
    b = smooth(-.16, -.10, y) * (1 - smooth(.02, .07, y)) * (z > .1); P[:, 0] *= 1 + .04 * b; P[:, 2] -= .018 * smooth(.20, .13, z) * smooth(-.15, -.08, y) * (1 - smooth(.03, .08, y)) * (np.abs(x) < .06)
    # tail a little fuller
    A = np.c_[np.zeros(len(TAIL)), TAIL]; best = np.full(len(P), 9.0); q = P.copy(); s = np.zeros(len(P))
    for i in range(len(A) - 1): d, t, n = segment(P, A[i], A[i + 1]); k = d < best; best[k] = d[k]; q[k] = n[k]; s[k] = i + t[k]
    P += (P - q) * (.20 * smooth(.6, 2, s) * (best < .03) * (y > .13) * (z > .07))[:, None]
    return P


EYES = {}


def grow(P):
    """a young cat's head is large for her body; the painter keeps the coordinates of before (attribute `was`)"""
    P = P.copy()
    for e in EYES.values(): r = np.linalg.norm(P - e, axis=1); k = 1 - smooth(.0125, .027, r); P = P + (e - P) * k[:, None] * [.24, .1, .30]
    x, y, z = P.T.copy(); P[:, 2] += np.clip(.2415 - z, 0, .03) * .42 * smooth(-.246, -.275, y) * (z > .205); P[:, 0] *= 1 - .16 * smooth(.250, .232, z) * smooth(-.235, -.27, y) * (z > .205)
    c = np.array([0, -.232, .250]); w = smooth(-.01, .03, -(P[:, 1] + .232) + (P[:, 2] - .262) * .3) * (P[:, 2] > .205); return P + (P - c) * (.14 * w)[:, None]


def main(src, out):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
    o = max((o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'Icosphere'), key=lambda o: len(o.data.polygons)); m = o.data.copy()
    for x in list(bpy.data.objects): bpy.data.objects.remove(x)
    m.materials.clear(); o = bpy.data.objects.new('cat', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if m.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    put(o, shape(upright(coords(o))))
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    # the lining behind the lips goes deeper, so the lighter mesh never lets it through
    from mathutils.bvhtree import BVHTree
    P = coords(o); tree = BVHTree.FromPolygons([tuple(v) for v in P], [tuple(p.vertices) for p in m.polygons]); hid = np.zeros(len(P), bool)
    for i in np.nonzero((P[:, 1] < -.262) & (P[:, 2] > .221) & (P[:, 2] < .243) & (np.abs(P[:, 0]) < .027))[0]: hid[i] = all(tree.ray_cast(Vector(P[i]) + Vector(d) * .0004, Vector(d))[0] is not None for d in ((0, -1, 0), (0, -.8, -.6), (0, -.9, .43), (np.sign(P[i][0]) * .7, -.7, 0)))
    P[hid, 1] += .007; put(o, P)
    # rounder: one subdivision, then back to a phone's count
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = 1; bpy.ops.object.modifier_apply(modifier='s'); dc = o.modifiers.new('d', 'DECIMATE'); dc.ratio = 13200 / sum(len(p.vertices) - 2 for p in m.polygons); bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.triangulate(bm, faces=bm.faces); tag = bm.faces.layers.int.new('part'); bm.to_mesh(m); bm.free()
    arm = rig.armature('cat-rig', BONES); names = [b.name for b in arm.data.bones if b.name != 'root']; arm.data.bones['root'].use_deform = False
    rig.heat(o, arm, ['jaw', 'lid.L', 'lid.R']); W = rig.weights(o, names); P = coords(o); x, y, z = P.T; ix = {k: i for i, k in enumerate(names)}
    from scipy.spatial import cKDTree
    bad = W.sum(1) < .05
    if bad.any(): g = np.nonzero(~bad)[0]; W[bad] = W[g[cKDTree(P[g]).query(P[bad])[1]]]
    W /= W.sum(1, keepdims=True)
    W = rig.relax(o, W, smooth(.10, .14, z) * smooth(-.215, -.18, y) * (1 - smooth(.10, .13, y)), 6)
    H = np.eye(len(names))[ix['head']][None]; sk = smooth(.0, .02, -(y + .232) + (z - .262) * .3) * (z > .215); ear = np.clip(W[:, ix['ear.L']] + W[:, ix['ear.R']], 0, 1) * smooth(.293, .303, z)
    W = W * ((1 - sk) + sk * ear)[:, None] + H * (sk * (1 - ear))[:, None]; W /= W.sum(1, keepdims=True)
    jw = smooth(.2395, .2355, z - (y + .29) * -.05) * smooth(-.245, -.27, y) * (z > .21); W = W * (1 - jw)[:, None]; W[:, ix['jaw']] += jw
    # eyes in the sockets
    parts = []; eyes = {}
    for sx in (1, -1):
        c = np.array([.0195 * sx, 0, .272]); k = (np.linalg.norm((P - c)[:, [0, 2]], axis=1) < .0135) & (y < -.27); rim = P[k & (np.linalg.norm((P - c)[:, [0, 2]], axis=1) > .0075)]; r = .0098
        ce = np.array([c[0], np.percentile(rim[:, 1], 45) + r * .97, c[2]]); eyes[sx] = ce; print('eye', sx, ce.round(4))
        V, F = [], []
        for i in range(9):
            t = math.pi * i / 16
            for j in range(16): a = 2 * math.pi * j / 16; V.append(ce + r * np.array([math.sin(t) * math.cos(a), -math.cos(t), math.sin(t) * math.sin(a)]))
        for i in range(8):
            for j in range(16): F.append((i * 16 + j, i * 16 + (j + 1) % 16, (i + 1) * 16 + (j + 1) % 16, (i + 1) * 16 + j))
        q = part('eye', V, F, 1, 'head'); q.data.flip_normals() if q.data.polygons[40].normal.dot(Vector(np.mean([V[i] for i in F[40]], 0) - ce)) < 0 else None; parts.append(q)
        d = np.linalg.norm((P - ce) * [.9, .7, 1.1], axis=1); w = (1 - smooth(.0105, .019, d)) * smooth(-.001, .004, z - ce[2]) * (y < -.262); kk = ix['lid.L' if sx > 0 else 'lid.R']; W = W * (1 - w)[:, None]; W[:, kk] += w
    EYES.update(eyes); rig.set_weights(o, W, names); np.savez(out + '.npz', eyeL=eyes[1], eyeR=eyes[-1])
    # whiskers: thin, white, curved
    rng = np.random.default_rng(4)
    for sx in (1, -1):
        for i in range(8):
            a = np.array([.0125 * sx + rng.normal(0, .001), -.300 + .0045 * (i % 4), .2475 + .0035 * (i // 4) + rng.normal(0, .0006)]); L = .045 + .012 * rng.random(); d = np.array([sx * 1, .35 + .22 * (i % 4) / 3, .28 * (i // 4) - .20 + rng.normal(0, .06)]); d /= np.linalg.norm(d); V = []
            for t in np.linspace(0, 1, 4): p = a + d * L * t + np.array([0, .010 * t * t, -.012 * t * t]); w = .00028 * (1 - t * .8); V += [p + [0, 0, w], p - [0, 0, w]]
            F = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(3)]; parts.append(part('whisker', V + V, F + [tuple(8 + i for i in reversed(f)) for f in F], 4, 'head'))
    M = len(names)
    for q in parts:
        Q = np.zeros((len(q.data.vertices), M)); Q[:, ix[q['bone']]] = 1; rig.set_weights(q, Q, names)
    for x_ in bpy.data.objects: x_.select_set(x_ in parts or x_ is o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    # one sheet, the head larger
    m = o.data
    while m.uv_layers: m.uv_layers.remove(m.uv_layers[0])
    m.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    import dog; dog.FACE = lambda c: 1.7 if c.y < -.235 and c.z > .215 else 1.0; dog.unwrap(o)
    P = coords(o); w = m.attributes.new('was', 'FLOAT_VECTOR', 'POINT'); w.data.foreach_set('vector', P.ravel()); put(o, grow(P) * SCALE)
    for x_ in bpy.data.objects: x_.select_set(x_ is arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    E = {e.name: (e.head.copy(), e.tail.copy()) for e in arm.data.edit_bones}
    for e in arm.data.edit_bones: e.head, e.tail = [Vector(v) for v in grow(np.array([E[e.name][0][:], E[e.name][1][:]])) * SCALE]
    bpy.ops.object.mode_set(mode='OBJECT'); print('cat', len(m.vertices), 'vertices', sum(len(p.vertices) - 2 for p in m.polygons), 'triangles')
    # asleep her eyes are shut: a shape key, as the dog's
    import fold; Q = coords(o); tag = np.zeros(len(Q), int); E = []
    for p in m.polygons: tag[list(p.vertices)] = m.attributes['part'].data[p.index].value
    for s in (1, -1): k = (tag == 1) & (np.sign(Q[:, 0]) == s); E.append((Q[k].mean(0), float(np.ptp(Q[k][:, 0])) / 2))
    o.shape_key_add(name='Basis'); fold.shut(o, E, tag, sink=1.6)
    bpy.ops.wm.save_as_mainfile(filepath=out)


if __name__ == '__main__': main(*sys.argv[-2:])
