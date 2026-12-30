"""SHAHOR, a black labrador: the source dog (its own body, sheet and relief) on our skeleton, in a black coat, with a collar.
blender -b -P labrador.py -- <source.glb> <out.blend> <size> <folder for the maps>, then clips.py -- lab. No lying shape: he walks, stands and sits."""
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from common import *
import rig, paint as pt

SCALE, SIZE = .74 / 2.76, .89  # the bones below are measured on a dog .74 m to the crown; the likeness makes him taller, this brings him back: .57 m at the withers
BONES = {
    'root': (None, (0, .24, .50), (0, .24, .57)),
    'hips': ('root', (0, .23, .50), (0, .34, .50)),
    'spine1': ('root', (0, .23, .50), (0, .08, .50)),
    'spine2': ('spine1', (0, .08, .50), (0, -.08, .49)),
    'chest': ('spine2', (0, -.08, .49), (0, -.30, .47)),
    'neck1': ('chest', (0, -.30, .47), (0, -.40, .56)),
    'neck2': ('neck1', (0, -.40, .56), (0, -.47, .63)),
    'head': ('neck2', (0, -.47, .63), (0, -.66, .61)),
    'ear.L': ('head', (.085, -.46, .705), (.115, -.47, .60)),
    'tail1': ('hips', (0, .33, .52), (0, .40, .485)),
    'tail2': ('tail1', (0, .40, .485), (0, .47, .455)),
    'tail3': ('tail2', (0, .47, .455), (0, .55, .435)),
    'tail4': ('tail3', (0, .55, .435), (0, .64, .435)),
    'tail5': ('tail4', (0, .64, .435), (0, .76, .47)),
    'scapula.L': ('chest', (.07, -.20, .54), (.11, -.31, .37)),
    'arm.L': ('scapula.L', (.11, -.31, .37), (.115, -.225, .275)),
    'fore.L': ('arm.L', (.115, -.225, .275), (.115, -.27, .10)),
    'wrist.L': ('fore.L', (.115, -.27, .10), (.12, -.30, .045)),
    'toes.L': ('wrist.L', (.12, -.30, .045), (.13, -.385, .015)),
    'thigh.L': ('hips', (.08, .27, .45), (.115, .19, .30)),
    'shin.L': ('thigh.L', (.115, .19, .30), (.115, .365, .165)),
    'hock.L': ('shin.L', (.115, .365, .165), (.12, .34, .045)),
    'foot.L': ('hock.L', (.12, .34, .045), (.135, .26, .015)),
}
HINGE, SHUT = (-.500, .586), math.radians(11.5)  # where the lower jaw turns (y, z), and how far it is brought up
EYES = ((697, 487), (315.3, 773.7))  # the pupils on the source's sheet of 1024


def shut(P):
    """the lower jaw brought up to the lips: he walks with his mouth closed"""
    x, y, z = P.T; line = .569 + (y + .533) * .20; w = smooth(-.488, -.535, y) * smooth(.004, -.004, z - line) * (z > .48); a = -SHUT * w; dy, dz = y - HINGE[0], z - HINGE[1]
    Q = P.copy(); Q[:, 1] = HINGE[0] + dy * np.cos(a) - dz * np.sin(a); Q[:, 2] = HINGE[1] + dy * np.sin(a) + dz * np.cos(a); Q[:, 0] *= 1 - .05 * w; return Q


def likeness(P, ears=0):
    """Shahor is a lean one: long legs, a deep narrow chest over a drawn-up belly, a longer neck, a long muzzle, large ears that hang below his jaw"""
    x, y, z = np.asarray(P, float).T.copy(); body = smooth(.26, .36, z)
    trunk = body * smooth(-.40, -.30, y)
    slim = trunk * (.17 * bump(.27, .24, y) + .19 * bump(.06, .24, y) + .11 * bump(-.20, .22, y)); neck = smooth(.50, .60, z) * bump(-.40, .13, y) * .10
    ear = ears * smooth(.735, .60, z)  # (known by their place on the sheet: the skin of the neck behind them stays where it is)
    nose = smooth(-.565, -.66, y) * (z > .5)
    X = x * (1 - slim - neck) * (1 - .10 * nose)
    Z = z + .055 * bump(.12, .20, y) * smooth(.47, .33, z) * smooth(.24, .32, z) * smooth(.13, .06, np.abs(x)) - .050 * ear
    # the legs, then the neck: what is above goes up with them
    Z = Z + .055 * smooth(.04, .34, z); up = smooth(-.02, .12, -(y + .33) * .55 + (z - .50) * .85); Z = Z + .030 * up; Y = y - .018 * up - .026 * nose
    return np.stack([X, Y, Z], 1)


STRIP = .045  # the foot of the sheet, given to the collar


def coat(img):
    """the tan of the source becomes black: its light and dark stay as the sheen of the hair; the mouth, the teeth and the eyes stay"""
    c = img[..., :3]; hi, lo = c.max(-1), c.min(-1); sat = (hi - lo) / np.maximum(hi, .02); r, g, b = c[..., 0], c[..., 1], c[..., 2]
    red = smooth(.30, .50, (r - g) / np.maximum(r, .05)); tooth = smooth(.62, .74, lo); keep = np.clip(red + tooth, 0, 1)
    v = (.3 * r + .55 * g + .15 * b); black = np.stack([.010 + .042 * v ** 1.6, .010 + .042 * v ** 1.6, .012 + .046 * v ** 1.6], -1)
    out = black * (1 - keep)[..., None] + c * np.array([.10, .05, .05]) * keep[..., None]; H = img.shape[0]; yy, xx = np.mgrid[0:H, 0:img.shape[1]]; wet = np.zeros(out.shape[:2])
    # his eyes: light amber round a black pupil, a dark rim
    for ex, ey in EYES:
        q = H / 1024; d = np.hypot(xx - ex * q, yy - (H - 1 - ey * q)) / q; t = smooth(6.5, 13.5, d)[..., None]; iris = srgb('#a0622a') * (1 - t) + srgb('#4e2810') * t; k = smooth(15.5, 13.2, d)[..., None]
        out = out * (1 - k) + iris * k; k = smooth(7.2, 5.8, d)[..., None]; out = out * (1 - k) + .006 * k; wet = np.maximum(wet, smooth(24, 19, d))
    return out, keep, wet


def flow(P, N):
    """the way his hair lies: back from the nose over the skull, back and down along the body, down the legs, along the tail"""
    x, y, z = P.T; leg = 1 - smooth(.26, .38, z); tail = smooth(.38, .44, y); chest = smooth(-.22, -.34, y) * (1 - smooth(.62, .70, z)) * (1 - leg)
    ear = smooth(.072, .084, np.abs(x)) * smooth(-.60, -.57, y) * (y < -.40) * (z > .60); leg = np.maximum(leg, ear)
    F = np.stack([np.sign(x) * .12 * (1 - tail), (1 - .85 * leg) * (1 - .9 * chest), -.42 - .9 * leg - .8 * chest + .3 * smooth(.66, .74, z)], -1)
    F -= N * (F * N).sum(1, keepdims=True); return F / (np.linalg.norm(F, axis=1, keepdims=True) + 1e-9)


def hair(o, size):
    """short hair on every pixel of the sheet: strands run with the flow (noise drawn out along it), tufts of them part and lift"""
    m = o.data; a = m.attributes.new('part', 'INT', 'FACE'); pos, nor, part = pt.canvas(o, size); m.attributes.remove(m.attributes['part']); M = part >= 0; P, N = pos[M], nor[M]
    F = flow(P, N); side = np.cross(N, F); wave = (fbm(P, 26, 9) - .5) * .5; F = F + side * wave[:, None]; F /= np.linalg.norm(F, axis=1, keepdims=True)
    run = lambda f, long, seed, n=11: sum(noise(P + F * t, f, seed) for t in np.linspace(-long, long, n)) / n
    norm = lambda v: np.clip((v - v.mean()) / (v.std() * 4) + .5, 0, 1)
    fine, tuft = norm(run(620, .009, 1)), norm(run(230, .016, 2)); face = smooth(-.55, -.62, P[:, 1]) * (P[:, 2] > .55); leg = 1 - smooth(.20, .34, P[:, 2]); ear = (np.abs(P[:, 0]) > .078) * (P[:, 2] > .60) * (P[:, 1] < -.40); k = 1 - .55 * face - .35 * leg - .4 * ear
    strand = np.full((size, size), .5); strand[M] = .5 + ((.6 * fine + .4 * tuft) - .5) * k; height = np.zeros((size, size)); height[M] = ((fine - .5) * .0007 + (tuft - .5) * .0016) * k
    return strand, pt.relief(o, pos, nor, height, size, 1.0), M


def on_ear(v, uv):
    """the two ears' own islands on the source's sheet of 1024"""
    if abs(v.co.x) < .05: return 0.
    for l in v.link_loops:
        x, y = l[uv].uv.x * 1024, (1 - (l[uv].uv.y - STRIP) / (1 - STRIP)) * 1024
        if 775 < x < 930 and 105 < y < 275 or 868 < x < 1022 and 183 < y < 376: return 1.
    return 0.


def bones():
    """the skeleton takes the likeness with him"""
    return {k: (p, *[tuple(likeness([q])[0]) for q in ht]) for k, (p, *ht) in BONES.items()}


def sheet(name):
    im = bpy.data.images[name]; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4).astype(float)


def main(src, out, size, folder):
    from PIL import Image
    size = int(size); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o = bpy.data.objects['mesh_0']
    maps = {k: sheet(n) for k, n in (('colour', 'Image_0'), ('rough', 'Image_1'), ('relief', 'Image_2'))}
    m = o.data.copy()
    for x in list(bpy.data.objects): bpy.data.objects.remove(x)
    o = bpy.data.objects.new('dog', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.vertex_groups.clear()
    P = coords(o) * SCALE; P[:, 2] -= P[:, 2].min(); put(o, P)
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    uv = bm.loops.layers.uv.active
    for f in bm.faces:
        f.smooth = True
        for l in f.loops: l[uv].uv = (l[uv].uv.x, STRIP + l[uv].uv.y * (1 - STRIP))
    # the closed skin (the largest piece) takes the heat; claws, teeth and eyes follow the bone they sit on
    left = set(bm.verts); comps = []
    while left:
        st = [left.pop()]; c = list(st)
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w in left: left.discard(w); st.append(w); c.append(w)
        comps.append(c)
    # (the mouth is shut: no teeth, no tongue)
    skin = max(comps, key=len); bmesh.ops.delete(bm, geom=[v for c in comps if c is not skin and max(v.co.z for v in c) > .4 for v in c], context='VERTS'); comps = [c for c in comps if c[0].is_valid]
    for v, q in zip(bm.verts, likeness(shut(np.array([v.co[:] for v in bm.verts])), np.array([on_ear(v, uv) for v in bm.verts]))): v.co = q
    bm.verts.index_update(); piece = [[v.index for v in c] for c in comps if c is not skin]
    bm.to_mesh(m); bm.free(); m.update(); m.shape_keys and o.shape_key_clear()
    arm = rig.armature('lab-rig', bones()); names = [b.name for b in arm.data.bones if b.name != 'root']; arm.data.bones['root'].use_deform = False; ix = {k: i for i, k in enumerate(names)}
    # (the open mouth stops the heat: a closed copy of him takes it, and the skin reads it from there)
    q = o.copy(); q.data = m.copy(); bpy.context.collection.objects.link(q); r = q.modifiers.new('closed', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .010; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); q.data = me
    rig.heat(q, arm); Wq = rig.weights(q, names); Pq = coords(q); ok = Wq.sum(1) > .05; print('closed copy', len(Pq), 'no heat for', int((~ok).sum())); P = coords(o); x, y, z = P.T
    d, j = cKDTree(Pq[ok]).query(P, k=4); k = 1 / (d + 1e-4); W = (Wq[ok][j] * k[..., None]).sum(1) / k.sum(1)[:, None]; W /= np.maximum(W.sum(1, keepdims=True), 1e-9); bpy.data.objects.remove(q); o.parent = arm; o.modifiers.new('rig', 'ARMATURE').object = arm
    # a leg moves its own side only
    for n in names:
        if n.endswith(('.L', '.R')): W[(x < 0) == n.endswith('.L'), ix[n]] *= (np.abs(x[(x < 0) == n.endswith('.L')]) < .004)
    soft = smooth(.24, .32, z) * smooth(-.42, -.32, y) * (1 - smooth(.36, .40, y)); W = rig.relax(o, W, soft, 10); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    # the skull is one piece, the ears hang from it
    sk = smooth(-.02, .05, -(y + .483) + (z - .715) * .30) * (z > .58); ear = np.clip(W[:, ix['ear.L']] + W[:, ix['ear.R']], 0, 1) * smooth(.080, .100, np.abs(x)) * (y > -.57) * (z > .58)
    for s, n in ((1, 'ear.L'), (-1, 'ear.R')): W[:, ix[n]] = 0
    hd = np.zeros_like(W); hd[:, ix['head']] = 1; W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); W = W * (1 - sk)[:, None] + hd * sk[:, None]
    hang = ear * smooth(.785, .72, z); W *= (1 - hang)[:, None]; W[x > 0, ix['ear.L']] += hang[x > 0]; W[x <= 0, ix['ear.R']] += hang[x <= 0]
    for c in piece: W[c] = W[c].mean(0) if P[c][:, 2].max() < .2 else np.eye(len(names))[ix['head']]
    rig.set_weights(o, W, names)
    # the coat
    os.makedirs(folder, exist_ok=True); full = {}
    def fit(a): im = Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)); b = np.asarray(im.resize((size, size - int(size * STRIP)), Image.LANCZOS), float)[::-1] / 255; return b
    col, keep, wet = coat(maps['colour']); full['colour'] = fit(col); wet = fit(np.repeat(wet[..., None], 3, -1))[..., 0]; keep = fit(np.repeat(keep[..., None], 3, -1)); full['relief'] = fit(maps['relief'][..., :3])
    rg = fit(maps['rough'][..., :3]); lum = full['colour'].mean(-1); full['rough'] = np.stack([np.ones_like(lum), np.where(keep[..., 0] > .5, 0.38, .37 + .12 * (rg[..., 1] - .5)) * (1 - wet) + .10 * wet, np.zeros_like(lum)], -1)
    # the hair over it all: the light breaks on the strands, not on the body under them
    strand, rel, M = hair(o, size); h = full['colour'].shape[0]; strand, rel, M = strand[-h:], rel[-h:], M[-h:]; dry = (1 - wet) * (1 - keep[..., 0]) * M; q = (strand - .5)[..., None]
    full['colour'] = full['colour'] * (1 + 1.1 * q * dry[..., None]) + .020 * np.clip(q * 2, 0, 1) * dry[..., None]
    n0, n1 = full['relief'] * 2 - 1, rel * 2 - 1; nn = np.stack([n0[..., 0] + n1[..., 0], n0[..., 1] + n1[..., 1], n0[..., 2] * n1[..., 2]], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); full['relief'] = np.where(dry[..., None] > 0, nn * .5 + .5, full['relief'])
    full['rough'][..., 1] = np.where(dry > 0, 0.52 - .22 * (strand - .5), full['rough'][..., 1])
    n = size - full['colour'].shape[0]; u = np.arange(size) / size; grain = noise(np.stack([np.repeat(u[None], n, 0).ravel(), np.repeat(np.arange(n)[:, None] / size, size, 1).ravel(), np.zeros(n * size)], 1), 160, 3).reshape(n, size)
    rows = {'colour': srgb('#5b3b25') * (.86 + .28 * grain[..., None]), 'relief': np.tile([.5, .5, 1.], (n, size, 1)), 'rough': np.tile([1., .52, 0.], (n, size, 1))}
    metal = u > .9; rows['colour'][:, metal] = srgb('#c9c7c1'); rows['rough'][:, metal] = [1., .30, 1.]
    at = {k: np.concatenate([rows[k], full[k]]) for k in rows}
    pt.material(o, 'shahor', pt.save(at['colour'], f'{folder}/shahor-colour.png', 'shahor-colour'), pt.save(at['relief'], f'{folder}/shahor-relief.png', 'shahor-relief', False), pt.save(at['rough'], f'{folder}/shahor-rough.png', 'shahor-rough', False))
    collar(o, arm, names, ix)
    # his own size
    put(o, coords(o) * SIZE); bpy.context.view_layer.objects.active = arm
    for q in bpy.data.objects: q.select_set(q is arm)
    bpy.ops.object.mode_set(mode='EDIT')
    for e in arm.data.edit_bones: h, t = Vector(e.head) * SIZE, Vector(e.tail) * SIZE; e.head, e.tail = h, t
    bpy.ops.object.mode_set(mode='OBJECT')
    print('labrador', len(o.data.vertices), 'vertices', sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles'); bpy.ops.wm.save_as_mainfile(filepath=out)


def collar(o, arm, names, ix):
    """a wide leather band on the skin of the neck, a ring under the throat for the lead"""
    P = coords(o); tree = BVHTree.FromPolygons([tuple(v) for v in P], [p.vertices[:] for p in o.data.polygons]); a, b = likeness([[0, -.36, .50], [0, -.445, .595]]); ax = (b - a) / np.linalg.norm(b - a); c0 = (a + b) / 2 - ax * .012; sd = np.array([1., 0, 0]); up = np.array([0, ax[2], -ax[1]]); up = up if up[2] > 0 else -up
    N = 40; ths = np.linspace(0, 2 * math.pi, N, endpoint=False); prof = [(-.0150, .0), (-.0145, .0036), (.0145, .0036), (.0150, .0)]
    def skin(c, th): d = sd * math.sin(th) + up * math.cos(th); h = tree.ray_cast(Vector(c), Vector(d)); return np.linalg.norm(np.array(h[0]) - c), d
    R = np.array([[skin(c0 + ax * s, th)[0] for s, _ in prof] for th in ths]); K = np.array([np.exp(-((np.arange(N) - i + N / 2) % N - N / 2) ** 2 / 3.) for i in range(N)]); K /= K.sum(1, keepdims=True); R = np.maximum(R, K @ R)
    V, F, U = [], [], []
    for i in range(N + 1):
        th = ths[i % N]; d = sd * math.sin(th) + up * math.cos(th)
        for j, (s, h) in enumerate(prof): V.append(c0 + ax * s + d * (R[i % N, j] + h + .0022)); U.append((.02 + .84 * i / N, STRIP * (.15 + .7 * j / 3)))
    for i in range(N):
        for j in range(3): F.append((i * 4 + j, i * 4 + j + 1, (i + 1) * 4 + j + 1, (i + 1) * 4 + j))
    d = -up; c = c0 + d * (R[N // 2].mean() + .014); base = len(V)
    for t in np.linspace(0, 2 * math.pi, 14, endpoint=False):
        for q in np.linspace(0, 2 * math.pi, 5, endpoint=False): e = sd * math.cos(t) + d * math.sin(t); V.append(c + e * (.0115 + .0018 * math.cos(q)) + np.cross(sd, d) * .0018 * math.sin(q)); U.append((.95, STRIP * .5))
    for i in range(14):
        for j in range(5): F.append(tuple(base + v for v in (i * 5 + j, i * 5 + (j + 1) % 5, ((i + 1) % 14) * 5 + (j + 1) % 5, ((i + 1) % 14) * 5 + j)))
    me = bpy.data.meshes.new('collar'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); me.materials.append(o.data.materials[0]); q = bpy.data.objects.new('collar', me); bpy.context.collection.objects.link(q); l = me.uv_layers.new(name=o.data.uv_layers.active.name)
    for p in me.polygons:
        p.use_smooth = True
        for i in p.loop_indices: l.data[i].uv = U[me.loops[i].vertex_index]
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    Wb = rig.weights(o, names); w = Wb[cKDTree(P).query(np.array(V), k=6)[1]].mean(1); w = w * .3 + w.mean(0) * .7; rig.set_weights(q, w, names)
    for e in bpy.data.objects: e.select_set(e in (o, q))
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join()


if __name__ == '__main__': main(*sys.argv[-4:])
