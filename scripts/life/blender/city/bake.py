"""
LIFE · the city kit for the game: every piece of geo.py in its two levels as one .glb, the shade each piece throws on its own
wall, and the picture a bay turns into down the street.

  blender -b --factory-startup -P bake.py -- <atlases> <tiles> <out> [rays] [far px]

  kit.glb        meshes <piece>.<level>.<kit|leaf>: position (int16, 1/2000 m), normal, uv, _kit = kind, paint, shade, cell
  kit-ao.png     64 cells of 64 px: how much sky each point of a piece's wall sees (balconies, awnings, shutters shade it)
  far-col.png    the same cells: the piece straight on, its trims' colour; far-mask.png: red wall, green paint, blue shade
  kit.json       pieces: size, cell, triangles
"""
import bpy, sys, os, math, json, struct, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geo, regions as R
from mathutils import Vector
from mathutils.bvhtree import BVHTree

A = sys.argv[sys.argv.index('--') + 1:]
AT, TI, OUT = A[:3]; RAYS = int(A[3]) if len(A) > 3 else 96; FAR = int(A[4]) if len(A) > 4 else 1024
os.makedirs(OUT, exist_ok=True); N, AOPX = 8, 64

# ---------------------------------------------------------------- cells: a bay of a front each; a wide piece takes two
FRONT = [n for n in geo.KIT if n[:2] in ('t_', 'g_', 's_', 'a_', 'r_', 'y_') and n not in ('r_solar', 'r_tank', 'r_aerial', 'r_wash', 'r_hut', 'y_gate', 'y_pier', 'a_ret')]
CELL, k = {}, 0
for n in FRONT: w = geo.KIT[n][1]; CELL[n] = k; k += 2 if w > 5 else 1
assert k <= N * N, k


def tree(p):
    v, f = [], []
    for m in ('kit',): o = len(v); v += [q[0] for q in p.v[m]]; f += [tuple(i + o for i in t) for t in p.f[m]]
    if not f: return None
    def add(dx, dy): o = len(v); v.extend([(a + dx, b + dy, c) for a, b, c in V0]); f.extend([tuple(i + o for i in t) for t in F0])
    V0, F0 = list(v), list(f)
    if p.stack: add(0, p.h); add(0, -p.h)
    if p.side: add(p.w, 0); add(-p.w, 0)
    big = lambda q: (v.extend(q), f.append(tuple(range(len(v) - 4, len(v)))))
    if p.name[0] in 'tasg' and p.name[1] == '_' or p.name.startswith('r_') and p.side:
        for s in (-1, 1):   # the wall runs on either side of it
            if not p.side: x0, x1 = sorted((s * p.w / 2, s * (p.w / 2 + 4))); big([(x0, -4, 0), (x1, -4, 0), (x1, 8, 0), (x0, 8, 0)])
    if not p.stack and p.name[0] in 'gsy': big([(-9, 0, 9), (9, 0, 9), (9, 0, -3), (-9, 0, -3)])
    return BVHTree.FromPolygons(v, f)


rnd = random.Random(2); DIRS = []
for i in range(RAYS): u = (i + .5) / RAYS; t = i * 2.39996323; r = math.sqrt(u); DIRS.append((r * math.cos(t), r * math.sin(t), math.sqrt(1 - u)))
def seen(bvh, p, n, reach=1.9):
    """how much of the sky over a point is open, near things weighing most"""
    n = Vector(n).normalized(); a = Vector((0, 1, 0)) if abs(n.y) < .9 else Vector((1, 0, 0)); x = n.cross(a).normalized(); y = n.cross(x); o = Vector(p) + n * .006; s = 0
    for d in DIRS:
        h = bvh.ray_cast(o, x * d[0] + y * d[1] + n * d[2], reach); s += 1 if h[0] is None else (h[3] / reach) ** .8 * .75
    return s / RAYS


blob, views, acc, meshes, nodes, info = bytearray(), [], [], [], [], {}
def push(data, comp, typ, count, norm=False, target=34962, mm=None):
    while len(blob) % 4: blob.append(0)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target}); blob.extend(data)
    a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': count, 'type': typ}
    if norm: a['normalized'] = True
    if mm: a['min'], a['max'] = mm
    acc.append(a); return len(acc) - 1


ao = np.ones((N * AOPX, N * AOPX), np.float32)
for name in geo.KIT:
    ps = [geo.make(name, l) for l in (0, 1)]; bvh = tree(ps[0]); cell = CELL.get(name, 63 if name not in CELL else 0); wide = ps[0].w > 5
    if name in CELL and bvh:
        for half in range(2 if wide else 1):
            c = cell + half; gx, gy = c % N * AOPX, c // N * AOPX; x0 = -ps[0].w / 2 + half * ps[0].w / 2; w = ps[0].w / (2 if wide else 1)
            for j in range(AOPX):
                for i in range(AOPX): ao[gy + j, gx + i] = seen(bvh, (x0 + w * (i + .5) / AOPX, 3.1 * (j + .5) / AOPX, 0.0), (0, 0, 1))
    tri = []
    for l, p in enumerate(ps):
        tri.append(sum(len(f) for f in p.f.values()))
        for m in ('kit', 'leaf'):
            V, F = p.v[m], p.f[m]
            if not F: continue
            memo, pos, nor, uv, kt, remap = {}, [], [], [], [], []
            mid = {}   # the shade is read a little in from a face's corner: the corner itself is often inside the next thing
            for f in F:
                c = [sum(V[i][0][k] for i in f) / len(f) for k in range(3)]
                for i in f: mid.setdefault(i, c)
            for vi, (q, n, t, kind, paint) in enumerate(V):
                L = math.sqrt(sum(c * c for c in n)) or 1; n = tuple(c / L for c in n); on = kind == 0 and abs(q[2]) < 1e-4 and n[2] > .9
                key = (round(q[0] * 2000), round(q[1] * 2000), round(q[2] * 2000), *(round(c * 127) for c in n), round(t[0] * 8192), round(t[1] * 8192), kind, round(paint * 255), on)
                if key not in memo:
                    memo[key] = len(pos); pos.append(key[:3]); nor.append((*key[3:6], 0)); uv.append(t); sh = 1.0
                    if m == 'kit' and not on and bvh: sh = seen(bvh, geo.V(q, mid.get(vi, q), .18), n)
                    elif m == 'leaf': sh = paint if 'rail' not in name else 1.0
                    kt.append((0 if on else 4 if kind == 0 else kind, (200 if wide else 255) if on else round(max(0, min(1, paint)) * 255), round(max(0, min(1, sh)) * 255), cell))
                remap.append(memo[key])
            idx = np.array([remap[i] for f in F for i in f], np.uint16 if len(pos) < 65536 else np.uint32); P = np.array(pos, np.int16); P4 = np.zeros((len(P), 4), np.int16); P4[:, :3] = P
            def strided(arr, comp, typ, stride, **k): i = push(arr.tobytes(), comp, typ, len(arr), **k); views[-1]['byteStride'] = stride; return i
            a = {'POSITION': strided(P4, 5122, 'VEC3', 8, mm=(P.min(0).tolist(), P.max(0).tolist())), 'NORMAL': strided(np.array(nor, np.int8), 5120, 'VEC3', 4, norm=True), 'TEXCOORD_0': strided(np.array(uv, np.float32), 5126, 'VEC2', 8), '_KIT': strided(np.array(kt, np.uint8), 5121, 'VEC4', 4)}
            meshes.append({'name': f'{name}.{l}.{m}', 'primitives': [{'attributes': a, 'indices': push(idx.tobytes(), 5123, 'SCALAR', len(idx), target=34963), 'material': 0 if m == 'kit' else 1}]}); nodes.append({'mesh': len(meshes) - 1, 'name': f'{name}.{l}.{m}', 'scale': [1 / 2000] * 3})
    info[name] = {'w': ps[0].w, 'h': ps[0].h, 'cell': cell if name in CELL else -1, 'tri': tri}; print(name, tri, flush=True)
while len(blob) % 4: blob.append(0)
g = {'asset': {'version': '2.0', 'generator': 'LIFE city kit'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': 'kit'}, {'name': 'leaf', 'alphaMode': 'MASK', 'doubleSided': True}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(f'{OUT}/kit.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
json.dump({'cells': N, 'pieces': info}, open(f'{OUT}/kit.json', 'w'), separators=(',', ':')); print('glb', round(os.path.getsize(f'{OUT}/kit.glb') / 1024), 'KB', flush=True)


def put(n, a, colour=False):
    h, w = a.shape[:2]; i = bpy.data.images.new(n, w, h, alpha=False); i.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
    b = np.ones((h, w, 4), np.float32); b[..., :3] = a if a.ndim == 3 else a[..., None]; i.pixels.foreach_set(np.clip(b, 0, 1).ravel()); i.filepath_raw = f'{OUT}/{n}.png'; i.file_format = 'PNG'; i.save()


put('kit-ao', ao)

# ---------------------------------------------------------------- the picture of a bay: the light level, seen straight on
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def flat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(build(nt), e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); return m
def tx(nt, f, data=False):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; t.image.alpha_mode = 'CHANNEL_PACKED'; u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; nt.links.new(u.outputs[0], t.inputs[0]); return t.outputs[0]
def at(nt, n): a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = n; return a.outputs['Fac']
def mix(nt, f, a, b):
    n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
    for i, v in ((0, f), (6, a), (7, b)):
        if isinstance(v, (int, float, tuple)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[2]
def masks(nt):
    s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tx(nt, f'{AT}/trim-paint.png', True), s.inputs[0]); q = nt.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; nt.links.new(s.outputs[0], q.inputs[0]); nt.links.new(at(nt, 'paint'), q.inputs[1])
    c = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(at(nt, 'iswall'), c.inputs[0]); r = nt.nodes.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; nt.links.new(q.outputs[0], r.inputs[0]); i = nt.nodes.new('ShaderNodeMath'); i.operation = 'SUBTRACT'; i.inputs[0].default_value = 1; nt.links.new(at(nt, 'iswall'), i.inputs[1]); nt.links.new(i.outputs[0], r.inputs[1]); nt.links.new(r.outputs[0], c.inputs[1]); nt.links.new(at(nt, 'shade'), c.inputs[2]); return c.outputs[0]
COL = flat('col', lambda nt: mix(nt, at(nt, 'iswall'), tx(nt, f'{AT}/trim-col.png'), (.5, .5, .5, 1))); MASK = flat('mask', masks)
def leafy(nt_col):
    m = bpy.data.materials.new('leaf'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{AT}/leaf-col.png', check_existing=True); t.image.alpha_mode = 'CHANNEL_PACKED'; u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; nt.links.new(u.outputs[0], t.inputs[0])
    if nt_col: nt.links.new(t.outputs[0], e.inputs[0])
    else: e.inputs[0].default_value = (0, 0, 1, 1)
    h = nt.nodes.new('ShaderNodeBsdfTransparent'); x = nt.nodes.new('ShaderNodeMixShader'); g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .45; nt.links.new(t.outputs[1], g.inputs[0]); nt.links.new(g.outputs[0], x.inputs[0]); nt.links.new(h.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(x.outputs[0], o.inputs[0]); return m
LC, LM = leafy(True), leafy(False)
objs = []
for name, c in CELL.items():
    p = geo.make(name, 0); bvh = tree(p); v, f, mi = [], [], []
    for mk, m in enumerate(('kit', 'leaf')): o = len(v); v += p.v[m]; f += [tuple(i + o for i in t) for t in p.f[m]]; mi += [mk] * len(p.f[m])
    wide = p.w > 5; sy = 3.4 / p.h if not name.startswith(('r_', 'y_')) else 3.4 / 3.1   # a storey fills its cell; a roof's edge keeps its size at the foot of it
    for half in range(2 if wide else 1):
        q = c + half; cx, cy = q % N, q // N; x0 = -p.w / 2 + half * p.w / 2; keep = [i for i, t in enumerate(f) if any(x0 - .001 <= v[j][0][0] <= x0 + 3.401 for j in t)]
        me = bpy.data.meshes.new(name); W = lambda s: ((s[0] - x0) / 3.4 + cx, s[1] * sy / 3.4 + cy, s[2] * .1)
        # what stands past the cell's edge is folded onto it
        cl = lambda s: (min(cx + 1, max(cx, s[0])), min(cy + 1, max(cy, s[1])), s[2]); me.from_pydata([cl(W(s[0])) for s in v], [], [f[i] for i in keep]); uv = me.uv_layers.new(name='uv')
        for l in me.loops: uv.data[l.index].uv = v[l.vertex_index][2]
        me.materials.append(COL); me.materials.append(LC); me.polygons.foreach_set('material_index', [mi[i] for i in keep])
        for an, fn in (('iswall', lambda s: 1.0 if s[3] == 0 else 0.0), ('paint', lambda s: float(s[4])), ('shade', lambda s: seen(bvh, s[0], s[1]) if s[3] != 3 else 1.0)):
            a = me.attributes.new(an, 'FLOAT', 'POINT'); a.data.foreach_set('value', [fn(s) for s in v])
        ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); objs.append(ob)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.transparent_max_bounces = 8; sc.view_settings.view_transform = 'Standard'
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = N; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); o.location = (N / 2, N / 2, 5); sc.camera = o; sc.render.resolution_x = sc.render.resolution_y = FAR; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
for f, mk, lf in (('far-col', COL, LC), ('far-mask', MASK, LM)):
    for ob in objs: ob.data.materials[0] = mk; ob.data.materials[1] = lf
    sc.view_settings.view_transform = 'Standard' if f == 'far-col' else 'Raw'; sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'; sc.render.filepath = f'{OUT}/{f}.png'; bpy.ops.render.render(write_still=True)
# the wall's shade comes from its own finer picture (kit-ao), storey for storey
i = bpy.data.images.load(f'{OUT}/far-mask.png'); i.colorspace_settings.name = 'Non-Color'; m = np.empty(FAR * FAR * 4, np.float32); i.pixels.foreach_get(m); m = m.reshape(FAR, FAR, 4)[..., :3].copy(); r = FAR // (N * AOPX); up = np.kron(ao, np.ones((r, r), np.float32)); m[..., 2] = np.where(m[..., 0] > .5, up, m[..., 2]); put('far-mask', m)
print('baked', len(CELL), 'cells', k)
