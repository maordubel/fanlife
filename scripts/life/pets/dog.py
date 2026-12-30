"""DUBEL: source dog -> his body, mouth, claws, skeleton. blender -b -P dog.py -- <source.glb> <out.blend>
(also runs with the bpy module). The coat is painted by dog_paint.py, the movements by dog_moves.py."""
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Matrix, Vector
from common import *
from dog_shape import shape, TAIL
import rig

BONES = {
    'root': (None, (0, .30, .455), (0, .30, .52)),
    'hips': ('root', (0, .29, .455), (0, .41, .43)),
    'spine1': ('root', (0, .29, .455), (0, .15, .465)),
    'spine2': ('spine1', (0, .15, .465), (0, .01, .455)),
    'chest': ('spine2', (0, .01, .455), (0, -.17, .425)),
    'neck1': ('chest', (0, -.17, .425), (0, -.255, .50)),
    'neck2': ('neck1', (0, -.255, .50), (0, -.335, .575)),
    'head': ('neck2', (0, -.335, .575), (0, -.48, .565)),
    'jaw': ('head', (0, -.352, .545), (0, -.465, .522)),
    'ear.L': ('head', (.068, -.345, .635), (.085, -.345, .69)),
    'lid.L': ('head', (.041, -.392, .609), (.043, -.404, .6165)),
    'tail1': ('hips', (0, 0.362, 0.424), (0, 0.402, 0.398)),
    'tail2': ('tail1', (0, 0.402, 0.398), (0, 0.445, 0.335)),
    'tail3': ('tail2', (0, 0.445, 0.335), (0, 0.47, 0.26)),
    'tail4': ('tail3', (0, 0.47, 0.26), (0, 0.515, 0.185)),
    'tail5': ('tail4', (0, 0.515, 0.185), (0, 0.605, 0.14)),
    'scapula.L': ('chest', (.055, -.13, .47), (.085, -.235, .325)),
    'arm.L': ('scapula.L', (.085, -.235, .325), (.095, -.155, .262)),
    'fore.L': ('arm.L', (.095, -.155, .262), (.105, -.185, .092)),
    'wrist.L': ('fore.L', (.105, -.185, .092), (.112, -.212, .035)),
    'toes.L': ('wrist.L', (.112, -.212, .035), (.118, -.272, .012)),
    'thigh.L': ('hips', (.065, .34, .41), (.095, .285, .265)),
    'shin.L': ('thigh.L', (.095, .285, .265), (.098, .455, .148)),
    'hock.L': ('shin.L', (.098, .455, .148), (.105, .452, .038)),
    'foot.L': ('hock.L', (.105, .452, .038), (.112, .388, .012)),
}


FOOT = {'toes': 14, 'foot': 10}  # degrees the paws point outwards


FACE = lambda c: 1.75 if c.y < -.33 and c.z > .48 else 1.15 if c.z < .05 else 1.0  # pixels for the face and the paws


def part(name, V, F, tag, bone=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V], [], F); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    a = m.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', [tag] * len(m.polygons)); o['bone'] = bone or ''
    return o


def tube(rings):
    """a closed skin through rings of equal length, caps at both ends"""
    n = len(rings[0]); V = [v for r in rings for v in r]; F = []
    for i in range(len(rings) - 1):
        for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    V += [np.mean(rings[0], 0), np.mean(rings[-1], 0)]; a, b = len(V) - 2, len(V) - 1; e = (len(rings) - 1) * n
    for j in range(n): F.append((a, (j + 1) % n, j)); F.append((b, e + j, e + (j + 1) % n))
    return V, F


def tail(bm):
    """the source's tail hangs against the rump and tears when lifted: cut it off and grow a new one out of the hole"""
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if abs(v.co.x) < .0275 and v.co.y > .378 and .16 < v.co.z < .458 or abs(v.co.x) < .034 and v.co.y > .40 and .10 < v.co.z < .44], context='VERTS')
    es = [e for e in bm.edges if e.is_boundary and min(v.co.y for v in e.verts) > .30 and max(abs(v.co.x) for v in e.verts) < .06]; adj = {}
    for e in es:
        a, b = e.verts; adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    st = max(adj, key=lambda v: v.co.z); loop = [st]
    while True:
        n = [w for w in adj[loop[-1]] if w not in loop]
        if not n: break
        loop.append(n[0])
    # close it, then draw the rump smooth
    H = np.array([v.co for v in loop]); c = H.mean(0); rg = [loop] + [[bm.verts.new(h + (c - h) * t) for h in H] for t in (.5,)]; mid = bm.verts.new(c); n = len(loop); f = []
    for a, b in zip(rg, rg[1:]):
        for j in range(n): f.append(bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])))
    f += [bm.faces.new((rg[-1][j], rg[-1][(j + 1) % n], mid)) for j in range(n)]; print('tail hole', n, 'closed'); uv = bm.loops.layers.uv.active
    for x in f:
        x.smooth = True
        for l in x.loops: l[uv].uv = (9 + l.vert.co.x, 9 + l.vert.co.z)
    bmesh.ops.recalc_face_normals(bm, faces=list(set(f) | {g for x in f for e in x.edges for g in e.link_faces}))
    q = [v for v in bm.verts if abs(v.co.x) < .062 and v.co.y > .345 and .33 < v.co.z < .475]
    for _ in range(45): bmesh.ops.smooth_vert(bm, verts=q, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    n = 10
    q = np.array([[0, *t] for t in TAIL]); pts = []
    for i in range(len(q) - 1):  # a smooth line through them
        p0, p1, p2, p3 = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
        for t in np.linspace(0, 1, 4)[:-1]: pts.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    pts = np.array(pts + [q[-1]]); D = np.gradient(pts, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; m = len(pts); rad = np.interp(np.linspace(0, 1, m), [0, .12, .3, .6, .9, 1], [.031, .0255, .0195, .0155, .0115, .0070])
    rows = []; an = np.arange(n) / n * 2 * math.pi
    for k in range(m): nn = np.cross([1, 0, 0], D[k]); rows.append([bm.verts.new(pts[k] + rad[k] * (math.cos(t) * np.array([1, 0, 0]) + math.sin(t) * nn)) for t in an])
    fs = []
    for a, b in zip(rows, rows[1:]):
        for j in range(n): fs.append((bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])), j))
    tip = bm.verts.new(pts[-1] + D[-1] * .006)
    for j in range(n): fs.append((bm.faces.new((rows[-1][j], rows[-1][(j + 1) % n], tip)), j))
    uv = bm.loops.layers.uv.active; row = {v: k for k, r in enumerate(rows) for v in r}; row[tip] = m; col = {v: j for r in rows for j, v in enumerate(r)}
    for f, j in fs:
        f.smooth = True
        for l in f.loops: jj = col.get(l.vert, j); l[uv].uv = (7 + (jj + (n if j == n - 1 and jj == 0 else 0)) * .010, 7 + row[l.vert] * .015)
    bmesh.ops.recalc_face_normals(bm, faces=[f for f, _ in fs])
    return [v for r in rows for v in r] + [tip]


# part numbers, read by the painter: 0 coat, 1 eye, 2 mouth inside, 3 tongue, 4 tooth, 5 claw, 6 collar leather, 7 metal
def main(src, out):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
    o = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons)); m = o.data.copy(); m.transform(o.matrix_world)
    for x in list(bpy.data.objects): bpy.data.objects.remove(x)
    m.materials.clear(); o = bpy.data.objects.new('dog', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    P = coords(o); lo, hi = P.min(0), P.max(0); put(o, (P - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * (.78 / (hi[2] - lo[2])))
    if m.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    put(o, shape(coords(o)))
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    tag = bm.faces.layers.int.new('part'); new = tail(bm)
    q = [v for v in bm.verts if abs(v.co.x) < .045 and .10 < v.co.y < .345 and v.co.z < .40]
    for _ in range(60): bmesh.ops.smooth_vert(bm, verts=q, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # eyes: their own part, pushed out a little and round
    left = set(bm.verts); comps = []
    while left:
        st = [left.pop()]; c = list(st)
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w in left: left.discard(w); st.append(w); c.append(w)
        comps.append(c)
    eyes = {}
    for c in comps:
        if len(c) < 200 and c[0].co.y < -.3:
            q = np.array([v.co for v in c]); ce = q.mean(0); eyes[np.sign(ce[0])] = ce
            for v in c:
                for f in v.link_faces: f[tag] = 1
    # ── the mouth: rings from the lips back to the throat
    adj = {}
    for e in bm.edges:
        if e.is_boundary and e.link_faces[0][tag] == 0:
            a, b = e.verts; adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    st = max(adj, key=lambda v: -v.co.y); loop = [st]
    while True:
        n = [w for w in adj[loop[-1]] if w not in loop]
        if not n: break
        loop.append(n[0])
    L = np.array([v.co for v in loop]); ang = L[:, 1] < -.4835
    # upper lip = the outer arc: from corner to corner through the frontmost point
    cl, cr = int(np.argmax(L[:, 0])), int(np.argmin(L[:, 0])); front = int(np.argmin(L[:, 1])); up = np.zeros(len(L), bool)
    n = len(L); i = front
    while i != cl and i != cr: up[i] = 1; i = (i + 1) % n
    up[i] = 1; i = front
    while i != cl and i != cr: up[i] = 1; i = (i - 1) % n
    up[i] = 1
    throat = np.array([0, -.368, .538]); rows = [loop]
    for k, (t, lift, squash) in enumerate(((.10, .007, .93), (.30, .015, .86), (.62, .014, .9), (.94, .004, 1))):
        r = []
        for j, v in enumerate(L):
            q = v + (throat - v) * t; q[0] = v[0] * (squash if t < .5 else squash * (1 - (t - .5) * .7)); q[2] += lift if up[j] else -lift * (.40 if t < .5 else .55)
            r.append(bm.verts.new(q))
        rows.append(r)
    fs = []
    for a, b in zip(rows, rows[1:]):
        for j in range(n): fs.append(bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])))
    c = bm.verts.new(throat + [0, .012, 0]); r = rows[-1]
    for j in range(n): fs.append(bm.faces.new((r[j], r[(j + 1) % n], c)))
    for f in fs: f[tag] = 2; f.smooth = True
    RING = [np.array(v.co) for r in rows[1:] for v in r] + [np.array(c.co)]
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f[tag] != 1])
    uvl = bm.loops.layers.uv.active
    for f in fs:
        for l in f.loops: l[uvl].uv = (3 + l.vert.co.x * 2, 3 + l.vert.co.y * 2 + (0 if l.vert.co.z < .52 else .4))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    GROWN = [np.array(v.co) for v in new]; bm.to_mesh(m); bm.free(); m.update()
    np.savez(out + '.npz', lips=L, up=up, eyeL=eyes[1.0], eyeR=eyes[-1.0])
    # ── skeleton and weights (the closed skin only)
    arm = rig.armature('dog-rig', BONES); names = [b.name for b in arm.data.bones if b.name != 'root']; arm.data.bones['root'].use_deform = False
    hand = ['jaw', 'lid.L', 'lid.R']
    rig.heat(o, arm, hand); W = rig.weights(o, names); P = coords(o); x, y, z = P.T; ix = {k: i for i, k in enumerate(names)}
    pt = np.zeros(len(P), int); fp = np.empty(len(m.polygons), int); m.attributes['part'].data.foreach_get('value', fp)
    for f, t in zip(m.polygons, fp):
        for v in f.vertices: pt[v] = max(pt[v], t)
    from scipy.spatial import cKDTree
    pt[cKDTree(P).query(L)[1]] = 0  # the lips themselves are coat
    head_only = lambda w: np.eye(len(names))[ix['head']][None] * w[:, None]
    bad = W.sum(1) < .05
    if bad.any():  # heat found no way there: take the neighbours'
        from scipy.spatial import cKDTree
        g = np.nonzero(~bad & (pt == 0))[0]; dd, j = cKDTree(P[g]).query(P[bad], k=5); w = 1 / (dd + 1e-4); W[bad] = (W[g][j] * w[..., None]).sum(1) / w.sum(1)[:, None]; print('no heat for', bad.sum())
    gr = cKDTree(np.array(GROWN)).query(P)[0] < 1e-5; grown = np.nonzero(gr)[0]
    # skin over the shoulder and flank slides: soften there
    soft = smooth(.20, .26, z) * smooth(-.30, -.2, y) * (1 - smooth(.44, .47, y)); W = rig.relax(o, W, soft, 10); W = rig.relax(o, W, smooth(.34, .38, y) * smooth(.36, .40, z) * (1 - smooth(.05, .08, np.abs(x))), 8); W /= W.sum(1, keepdims=True)
    # the tail bends along its own line
    tb = [np.array(BONES[f'tail{i}'][1]) for i in range(1, 6)] + [np.array(BONES['tail5'][2])]; td = np.full(len(P), 9.0); ts = np.zeros(len(P))
    for i in range(5): d, t, _ = segment(P, tb[i], tb[i + 1]); k = d < td; td[k] = d[k]; ts[k] = i + t[k]
    on = P[:, 1] > .36; w = np.zeros(len(P)); w[grown] = smooth(.0, .9, ts[grown]); T = np.zeros_like(W)
    for i in range(5): T[:, ix[f'tail{i + 1}']] = np.clip(1 - np.abs(np.clip(ts, .5, 4.5) - .5 - i), 0, 1)
    tw = [ix[f'tail{i}'] for i in range(1, 6)]; W[:, tw] = 0; W[:, ix['hips']] += 1e-6; W /= W.sum(1, keepdims=True); W = W * (1 - w)[:, None] + T * w[:, None]
    # the skull is one piece
    sk = smooth(-.02, .035, -(y + .345) + (z - .57) * .35) * (z > .45); ear = W[:, ix['ear.L']] + W[:, ix['ear.R']]
    keep = np.clip(ear, 0, 1) * smooth(.635, .655, z); W = W * ((1 - sk) + sk * keep)[:, None] + head_only(sk * (1 - keep)); W /= W.sum(1, keepdims=True)
    # jaw: everything under the lip line, fading back to the corner of the jaw and to the throat
    from scipy.interpolate import interp1d
    lo_ = L[~up]; cz = float(L[[cl, cr], 2].mean()); cy = float(L[[cl, cr], 1].mean())
    under = np.zeros(len(P)); 
    from scipy.spatial import cKDTree
    tr = cKDTree(L); d, j = tr.query(P); 
    coat = pt == 0
    # how near over the skin to the lower lip, against the upper: the cheek stretches between them
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    E = np.array([e.vertices[:] for e in m.edges]); E = E[(pt[E] == 0).all(1)]; ln = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); G = coo_matrix((ln, (E[:, 0], E[:, 1])), (len(P), len(P))).tocsr()
    at_ = np.array([np.argmin(np.where(coat, np.linalg.norm(P - q, axis=1), 9)) for q in L]); inner = [a for a in range(n) if a not in (cl, cr)]
    du = dijkstra(G, False, at_[[a for a in inner if up[a]]], min_only=True); dl = dijkstra(G, False, at_[[a for a in inner if not up[a]]], min_only=True)
    q = (du - dl) / np.maximum(du + dl, 1e-6); lx = np.interp(y, [-.478, -.473, -.46, -.4435, -.4354, -.4286, -.42, -.39, -.36, -.33], [-.012, .004, .013, .0214, .0275, .038, .046, .058, .066, .07])
    under = (1 - smooth(-.004, .004, np.abs(x) - lx)) * smooth(.538, .530, z); jw = np.maximum(np.nan_to_num(smooth(-.05, .40, q)), under) * coat * smooth(-.015, .045, -(y + .355)) * (1 - smooth(.550, .578, z)); jw[at_[[cl, cr]]] = .5
    # inside of the mouth: lower rows with the jaw, upper with the skull
    ri = cKDTree(P).query(np.array(RING))[1]
    for k in range(4):
        for a in range(n): jw[ri[k * n + a]] = (0 if up[a] else 1) * (1, 1, .85, .5)[k] if a not in (cl, cr) else .5
    jw[ri[-1]] = .4
    W = W * (1 - jw)[:, None]; W[:, ix['jaw']] += jw
    # eyelids: the skin just above the eye comes down over it
    for s, k in ((1, 'lid.L'), (-1, 'lid.R')):
        e = eyes[float(s)]; r = P - e; d = np.linalg.norm(r * [1, .8, 1], axis=1); w = (1 - smooth(.0150, .026, d)) * smooth(-.003, .003, r[:, 2]) * coat
        W = W * (1 - w)[:, None]; W[:, ix[k]] += w
    for t in (1,): W[pt == t] = np.eye(len(names))[ix['head']]
    rig.set_weights(o, W, names)
    extras(o, arm, L, up, names, ix)
    settle(o, arm)
    bpy.ops.wm.save_as_mainfile(filepath=out)


def sculpt(P, ear, lean=1.0):
    """the last measured change, over the finished animal: his own proportions. Skin, eyes, teeth, collar and bones all pass through it."""
    a, b = np.array([0, -.175, .43]), np.array([0, -.325, .565]); u = (b - a) / np.linalg.norm(b - a); P = P.copy(); x, y, z = P.T.copy()
    # ── belly level to the groin, the chest a little deeper
    low = np.interp(y, [-.26, -.18, -.06, .06, .12, .18, .24, .30], [0, .010, .012, .018, .028, .044, .040, 0]); tr = smooth(.44, .31, z) * smooth(.215, .25, z) * (1 - smooth(.06, .10, np.abs(x)) * smooth(.16, .24, y)) * (1 - smooth(.075, .10, np.abs(x)) * (1 - smooth(-.17, -.13, y))); P[:, 2] -= low * tr
    w = smooth(-.16, -.02, y) * (1 - smooth(.18, .30, y)) * smooth(.24, .30, z); P[:, 0] *= 1 + .10 * w
    # ── a round full thigh
    for s in (1, -1):
        r = np.linalg.norm((P - [.09 * s, .33, .36]) * [1, 1, .8], axis=1); w = (1 - smooth(.05, .17, r)) * (np.sign(x) == s) * smooth(.03, .07, np.abs(x)); P[:, 0] += s * .018 * w; P[:, 1] += .016 * w * np.clip((y - .33) / .07, -1, 1)
    # ── heavier shoulder
    w = bump(-.17, .13, y) * bump(.36, .15, z); P[:, 0] *= 1 + .12 * w
    # ── a full throat, the neck as thick as the skull
    w = bump(.455, .10, z) * smooth(-.20, -.28, y - (z - .455) * -.6) * (1 - smooth(.0, .06, -(y + .39))); P[:, 1] -= .016 * w; P[:, 0] *= 1 + .10 * bump(.48, .10, z) * smooth(-.16, -.24, y) * (1 - smooth(.0, .05, -(y + .36)))
    w = bump(.385, .085, z) * smooth(-.19, -.27, y) * (1 - smooth(.07, .11, np.abs(x))); P[:, 1] -= .026 * w
    # ── head: a wedge, not a block. Narrower skull, flat cheeks, a long deep muzzle, small eyes, tall upright ears
    hd = smooth(-.03, .05, -(y + .335) + (z - .60) * .45) * smooth(.47, .50, z); mz = smooth(-.405, -.455, y); f = np.interp(z, [.50, .54, .58, .63, .68], [.84, .85, .88, .88, .82]) * (1 - mz) + 1.10 * mz
    P[:, 0] *= 1 + (f - 1) * hd; P[:, 1] += hd * np.minimum(y + .415, 0) * .26; P[:, 2] += hd * mz * (z - .565) * .10
    P[:, 2] -= hd * (np.maximum(z - .635, 0) * .20 + 3.2 * np.maximum(np.abs(x) - .012, 0) ** 2 * smooth(.60, .64, z) * (1 - np.clip(ear * 2, 0, 1)))
    e = np.clip(ear, 0, 1) * smooth(.635, .67, z); P[:, 2] += e * (z - .645) * .30; P[:, 0] -= e * np.sign(x) * (z - .645) * .22; P[:, 1] += e * (y + .345) * .50
    # the head set close to the shoulders
    t = (np.c_[x, y, z] - a) @ u / np.linalg.norm(b - a); P = P - u * (.036 * smooth(0, 1, t))[:, None]; return P + (athlete(P) - P) * lean


def athlete(P):
    """the owner, 30.12.2026: he was an athlete, and a handsome one. The chest is the widest and the deepest of him, the waist is
    drawn in and up, the rump is narrower than the ribs and lean, the back runs level or a little down from the withers."""
    P = P.copy(); x, y, z = P.T.copy(); s = np.sign(x); ax = np.abs(x)
    # ── rump and thighs: everything outside the bone comes in; the hock and the paw stay where they are
    w = smooth(.17, .24, y) * smooth(.15, .25, z); inn = np.interp(z, [.18, .28, .36, .45, .50], [.060, .054, .054, .044, .040]); k = np.interp(z, [.18, .28, .36, .45, .50], [.60, .46, .46, .50, .55])
    P[:, 0] = np.where(ax > inn, s * (inn + (ax - inn) * (1 - w * (1 - k))), x)
    # the back of the thigh drawn forward, to a clean line from the tail to the hock; a hollow before the thigh
    w = smooth(.31, .44, y) * smooth(.17, .26, z); P[:, 1] -= .036 * w
    # ── the waist: in from the sides, and the belly drawn up from the last rib to the groin
    w = bump(.13, .13, y) * smooth(.22, .27, z); P[:, 0] *= 1 - .13 * w
    up = np.interp(y, [-.10, -.02, .06, .13, .20, .27, .33], [0, .010, .036, .062, .074, .058, 0]); P[:, 2] += up * smooth(.44, .27, z) * smooth(.20, .24, z) * (1 - smooth(.045, .078, ax) * smooth(.14, .21, y))
    # ── withers up, loin and croup down
    P[:, 2] += (np.interp(y, [-.26, -.17, -.09, .02, .12, .22, .32, .42], [0, .010, .014, .004, -.004, -.016, -.026, -.022])) * smooth(.28, .44, z)
    # ── the shoulder stands out from the ribs behind it, the back is two long muscles with a line between
    P[:, 0] += s * (.007 * bump(-.17, .075, y) - .006 * bump(-.075, .05, y)) * bump(.36, .12, z) * smooth(.05, .09, ax)
    P[:, 2] -= .0045 * (1 - smooth(.0, .020, ax)) * smooth(-.10, 0, y) * (1 - smooth(.28, .34, y)) * smooth(.42, .46, z)
    return P


def settle(o, arm):
    """last. The painter keeps the coordinates of before (attribute `was`)."""
    P = coords(o); w = o.data.attributes.new('was', 'FLOAT_VECTOR', 'POINT'); w.data.foreach_set('vector', P.ravel()); names = [g.name for g in o.vertex_groups]; W = rig.weights(o, names); ear = W[:, names.index('ear.L')] + W[:, names.index('ear.R')]
    pt = np.zeros(len(P), int); fp = np.empty(len(o.data.polygons), int); o.data.attributes['part'].data.foreach_get('value', fp)
    for p, t in zip(o.data.polygons, fp):
        for v in p.vertices: pt[v] = t
    eyes = {s: P[(pt == 1) & (np.sign(P[:, 0]) == s)].mean(0) for s in (1, -1)}
    for s, e in eyes.items():  # smaller eyes, set in
        r = np.linalg.norm(P - e, axis=1); k = (1 - smooth(.014, .032, r)) * .24; P = P + (e - P) * k[:, None] * [1, .3, 1.25]
    seated = sculpt(P, ear, .30)  # sitting, the thigh bunches into a full muscle
    put(o, sculpt(P, ear)); bpy.context.view_layer.objects.active = arm
    for x in bpy.data.objects: x.select_set(x is arm)
    bpy.ops.object.mode_set(mode='EDIT')
    for e in arm.data.edit_bones: h, t = sculpt(np.array([e.head[:], e.tail[:]]), np.array([e.name[:3] == 'ear'] * 2, float)); e.head, e.tail = h, t
    bpy.ops.object.mode_set(mode='OBJECT')
    import fold; fold.fold(o, arm); Q = coords(o); E = []
    for s in (1, -1): k = (pt == 1) & (np.sign(Q[:, 0]) == s); E.append((Q[k].mean(0), float(np.ptp(Q[k][:, 0])) / 2))
    fold.shut(o, E, pt, W[:, names.index('jaw')])
    cap = np.empty(len(P) * 3); o.data.attributes['cap'].data.foreach_get('vector', cap); cap = cap.reshape(-1, 3)[:, 0]
    for s in (1, -1): k = cap == s; c = Q[k].mean(0); seated[k] = [c[0] * .5, c[1], c[2]] + (Q[k] - c) * .1  # the patch of the lying shape stays inside
    q = o.shape_key_add(name='seated'); q.data.foreach_set('co', (Q + (seated - Q) * smooth(.02, .20, P[:, 1])[:, None]).ravel()); q.value = 0


def unwrap(o):
    """keep the source's islands (none is shared, so left and right can differ), give the face twice the pixels, pack into one sheet"""
    m = o.data; bm = bmesh.new(); bm.from_mesh(m); uv = bm.loops.layers.uv.active; tag = bm.faces.layers.int['part']; bm.faces.ensure_lookup_table(); seen = set()
    key = lambda l: (l.vert.index, round(l[uv].uv.x, 5), round(l[uv].uv.y, 5)); at = {}
    for f in bm.faces:
        for l in f.loops: at.setdefault(key(l), []).append(f)
    for f0 in bm.faces:
        if f0 in seen: continue
        st = [f0]; seen.add(f0); isl = []
        while st:
            f = st.pop(); isl.append(f)
            for l in f.loops:
                for g in at[key(l)]:
                    if g not in seen: seen.add(g); st.append(g)
        A = sum(f.calc_area() for f in isl); U = 0
        for f in isl:
            p = [l[uv].uv for l in f.loops]; U += abs(sum(p[i].x * p[(i + 1) % len(p)].y - p[(i + 1) % len(p)].x * p[i].y for i in range(len(p)))) / 2
        c = sum((f.calc_center_median() for f in isl), Vector()) / len(isl); t = isl[0][tag]
        want = FACE(c)
        want *= {0: 1, 1: 2.2, 2: .9, 3: .8, 4: .6, 5: .6, 6: 1.1, 7: .7}[t]
        k = want * math.sqrt(A / max(U, 1e-9))
        for f in isl:
            for l in f.loops: l[uv].uv = l[uv].uv * k
    bm.to_mesh(m); bm.free()
    for x in bpy.data.objects: x.select_set(x is o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0035); bpy.ops.object.mode_set(mode='OBJECT')


def extras(o, arm, L, up, names, ix):
    """tongue, teeth, claws, collar: small real parts, each on its bone"""
    parts = []
    # tongue
    ys = np.linspace(-.375, -.462, 9); rings = []
    for i, y in enumerate(ys):
        t = i / 8; w = .026 * (1 - .18 * t) * math.sqrt(max(0, 1 - max(0, (t - .72) / .30) ** 2)) + .001; zc = np.interp(y, [-.465, -.44, -.375], [.5265, .5240, .529]); r = []
        for a in np.linspace(0, 2 * math.pi, 14, endpoint=False): r.append([w * math.cos(a), y, zc + .0042 * math.sin(a) * (1 - .5 * t) - (.0022 * math.exp(-(math.cos(a) / .22) ** 2) if math.sin(a) > 0 else 0)])
        rings.append(r)
    V, F = tube(rings); parts.append(part('tongue', V, F, 3, 'jaw'))
    # teeth along the lips
    def row(side):
        q = L[up == side]; return q[np.argsort(np.arctan2(q[:, 0], -(q[:, 1] + .43)))]
    for side, bone in ((True, 'head'), (False, 'jaw')):
        q = row(side); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; T = s[-1]; mid = np.interp(0, q[:, 0], s)
        def at(u): return np.array([np.interp(u, s, q[:, k]) for k in range(3)])
        d = -1 if side else 1
        plan = [(k * .0042, .0045, .0017) for k in (-2.5, -1.5, -.5, .5, 1.5, 2.5)] + [(k * .0165, .0125 if side else .0118, .0030) for k in (-1, 1)] + [(sg * (.0225 + .0068 * j), .0052 + .0007 * j, .0028 + .0004 * j) for sg in (-1, 1) for j in range(4)]
        for u, h, r in plan:
            p = at(mid + u * (1 if side else .95)); c = np.array([0, -.415, p[2]]); p = p + (c - p) * (.17 if side else .13); p[2] -= d * .0035; dr = np.array([0, 0, d * h])
            if abs(abs(u) - .0165) < 1e-6: dr += [np.sign(u) * .0014, -.002, 0]
            rr = []
            for t, k in ((0, 1), (.45, .9), (.8, .5), (1, .1)): rr.append([p + dr * t + [r * k * math.cos(a), r * k * math.sin(a), 0] for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)])
            V, F = tube(rr); parts.append(part('tooth', V, F, 4, bone))
    # claws: on every toe, found on the paw itself
    P = coords(o)
    for cy, bone in ((-.27, 'toes'), (.40, 'foot')):
        for sx in (1, -1):
            m = (np.sign(P[:, 0]) == sx) & (np.abs(P[:, 1] - cy) < .07) & (P[:, 2] < .05) & (P[:, 2] > .004); q = P[m]
            u, w = np.array([math.sin(math.radians(sx * FOOT[bone])), -math.cos(math.radians(FOOT[bone])), 0]), np.array([math.cos(math.radians(FOOT[bone])), math.sin(math.radians(sx * FOOT[bone])), 0])
            f = q @ u; g = q @ w; tips = [i for i in range(len(q)) if f[i] > f.max() - .05 and not ((np.abs(g - g[i]) < .0065) & (f > f[i] + 1e-7)).any()]
            tips = sorted(sorted(tips, key=lambda i: -f[i])[:2], key=lambda i: g[i]); st = g[tips[1]] - g[tips[0]]
            for at in (g[tips[0]] - st * .92, g[tips[1]] + st * .92): c = np.nonzero((np.abs(g - at) < .006) & (q[:, 2] < .03))[0]; tips.append(int(c[np.argmax(f[c])]))
            for i in tips:
                tip = q[i].copy(); tip[2] = .0135; rr = []
                for t, r, dz in ((-.6, .0032, .004), (.0, .0031, .003), (.55, .0022, -.0015), (.95, .0006, -.0075)):
                    rr.append([tip + u * (.009 * t) + w * (r * math.cos(a)) + np.array([0, 0, dz + r * 1.2 * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, 7, endpoint=False)])
                V, F = tube(rr); parts.append(part('claw', V, F, 5, f"{bone}.{'L' if sx > 0 else 'R'}"))
    # collar: a wide leather band round the middle of the neck, on the skin; eyelets, buckle, ring
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromPolygons([tuple(v) for v in P], [p.vertices[:] for p in o.data.polygons])
    a, b = np.array([0, -.232, .478]), np.array([0, -.318, .565]); ax = (b - a) / np.linalg.norm(b - a); c0 = a + (b - a) * .50; up_ = np.array([0, ax[2], -ax[1]]); up_ = -up_ if up_[2] < 0 else up_; sd = np.array([1.0, 0, 0]); N = 44
    def skin(c, th):
        d = sd * math.sin(th) + up_ * math.cos(th); h = bvh.ray_cast(Vector(c + d * .2), Vector(-d)); return np.array(h[0]), d
    prof = [(-.0165, .0005), (-.0160, .0034), (-.0150, .0040), (.0150, .0040), (.0160, .0034), (.0165, .0005)]; V = []; F = []; R = np.zeros((N, 6))
    ths = np.linspace(0, 2 * math.pi, N, endpoint=False)
    for i, th in enumerate(ths):
        for j, (s, h) in enumerate(prof): R[i, j] = np.linalg.norm(skin(c0 + ax * s, th)[0] - (c0 + ax * s))
    rr = R.mean(1); K = np.array([np.exp(-((np.arange(N) - i + N / 2) % N - N / 2) ** 2 / 3.0) for i in range(N)]); K /= K.sum(1, keepdims=True); base = K @ R
    for i, th in enumerate(ths):
        d = sd * math.sin(th) + up_ * math.cos(th)
        for j, (s, h) in enumerate(prof): V.append(c0 + ax * s + d * (max(base[i, j], base[i].mean() * .98) + h + .0012))
    for i in range(N):
        for j in range(5): F.append((i * 6 + j, i * 6 + j + 1, ((i + 1) % N) * 6 + j + 1, ((i + 1) % N) * 6 + j))
    parts.append(part('collar', V, F, 6, 'neck'))
    def on(th, s, h=.0048):
        r = np.interp(th % (2 * math.pi), np.r_[ths, 2 * math.pi], np.r_[base.mean(1), base.mean(1)[0]]); d = sd * math.sin(th) + up_ * math.cos(th); return c0 + ax * s + d * (r + h), d
    def ring(c, u, v, R1, r1, n=10, k=5):
        rr = [[c + (u * math.cos(t) + v * math.sin(t)) * (R1 + r1 * math.cos(q)) + np.cross(u, v) * r1 * math.sin(q) for q in np.linspace(0, 2 * math.pi, k, endpoint=False)] for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        V = [p for r in rr for p in r]; F = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)]; return V, F
    # the buckle sits low on his right side, the eyelets run up from it
    s0 = -math.pi / 2 - .62
    for k in range(5):
        if k == 1: continue
        p, d = on(s0 + (k - 1) * .20, 0, .0046); t = np.cross(ax, d); V, F = ring(p, ax, t, .0032, .0011); parts.append(part('eyelet', V, F, 7, 'neck'))
    p, d = on(s0 + .10, 0, .0058); t = np.cross(ax, d); t /= np.linalg.norm(t); cs = [p + ax * a_ * .0205 + t * b_ * .008 for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; rr = []
    for i in range(4):
        q0, q1 = cs[i], cs[(i + 1) % 4]; e = (q1 - q0) / np.linalg.norm(q1 - q0); g = np.cross(e, d); rr = [[q + (g * math.cos(a_) + d * math.sin(a_)) * .0014 for a_ in np.linspace(0, 2 * math.pi, 5, endpoint=False)] for q in (q0 - e * .001, q1 + e * .001)]; V, F = tube(rr); parts.append(part('buckle', V, F, 7, 'neck'))
    p, d = on(math.pi, 0, .004); V, F = ring(p + d * .011, d, sd, .0095, .0013, 14, 5); parts.append(part('ring', V, F, 7, 'neck'))
    # a patch asleep under the skin of each thigh: lying down it becomes the one round muscle (fold.py)
    from mathutils.bvhtree import BVHTree
    tr_ = BVHTree.FromPolygons([tuple(v) for v in P], [tuple(p.vertices) for p in o.data.polygons]); caps = []
    for sd, s in (('L', 1), ('R', -1)):
        V, C, F = [], [], []; nr_, na = 6, 16
        for i in range(nr_ + 1):
            for j in range(1 if i == 0 else na):
                r, t = i / nr_, 2 * math.pi * j / na; q = Vector((s * .4, .318 + .050 * r * math.cos(t), .375 + .070 * r * math.sin(t))); h = tr_.ray_cast(q, Vector((-s, 0, 0)))[0]; V.append((h.x - s * .014, q.y, q.z)); C += [s, r, t]
        at_i = lambda i, j: 0 if i == 0 else 1 + (i - 1) * na + j % na
        for i in range(nr_):
            for j in range(na):
                f = [at_i(i, j), at_i(i + 1, j), at_i(i + 1, j + 1)] + ([at_i(i, j + 1)] if i else []); F.append(f if s < 0 else f[::-1])
        q = part('cap', V, F, 0, 'thigh.' + sd); q.data.attributes.new('cap', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', C); parts.append(q)
        if q.data.polygons[30].normal.x * s < 0: q.data.flip_normals()
    # weights and join
    M = len(names); Wb = rig.weights(o, names)
    for q in parts:
        W = np.zeros((len(q.data.vertices), M)); b = q['bone']; pc = coords(q)
        if b == 'neck':
            from scipy.spatial import cKDTree
            d, i = cKDTree(P).query(pc, k=6); W = Wb[i].mean(1); m_ = W.mean(0); W = W * .35 + m_ * .65
        else: W[:, ix[b]] = 1
        rig.set_weights(q, W, names); q.data.polygons.foreach_set('use_smooth', [True] * len(q.data.polygons)); q.data.uv_layers.new(name=o.data.uv_layers[0].name)
        for x in bpy.data.objects: x.select_set(x is q)
        bpy.context.view_layer.objects.active = q; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.4); bpy.ops.object.mode_set(mode='OBJECT')
    for x in bpy.data.objects: x.select_set(False)
    for q in parts: q.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    unwrap(o)
    print('dog', len(o.data.vertices), 'vertices', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')


if __name__ == '__main__': main(*sys.argv[-2:])
