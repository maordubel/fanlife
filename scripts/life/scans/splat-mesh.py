# Jaffa3: the space's own collision mesh, coloured from its Gaussian splat. Floors get a top-down texture baked from the
# splats lying on them; walls get vertex colours from the nearest splats. Writes a Y-up GLB (metres) for build.mjs.
# usage: splat-mesh.py <collision.glb> <splats.npz> <out.glb> [texture px]
# Offline only (rule life-real-scans-cc-by): the arrival.space originals stay outside the repository; run with python -I.
import sys, os, io, json, struct, numpy as np
def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    off = 20 + n; bl = struct.unpack('<I', b[off:off + 4])[0]; bin_ = b[off + 8: off + 8 + bl]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        st = bv.get('byteStride'); o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        if st and st != k * np.dtype(dt).itemsize:
            raw = np.frombuffer(bin_, np.uint8, count=st * a['count'], offset=o).reshape(a['count'], st)
            return raw[:, :k * np.dtype(dt).itemsize].copy().view(dt).reshape(a['count'], k)
        return np.frombuffer(bin_, dt, count=a['count'] * k, offset=o).reshape(a['count'], k) if k > 1 else np.frombuffer(bin_, dt, count=a['count'], offset=o)
    return j, acc

from scipy.spatial import cKDTree
from scipy.ndimage import grey_dilation, binary_dilation, distance_transform_edt
from PIL import Image
src, pts, out = sys.argv[1], sys.argv[2], sys.argv[3]; PX = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
j, acc = read(src)
mi = [i for i, m in enumerate(j['meshes']) if 'collision' in m['name']][0]
pr = j['meshes'][mi]['primitives'][0]
V = acc(pr['attributes']['POSITION']).astype(np.float64); I = acc(pr['indices']).astype(np.int64).reshape(-1, 3)
V = np.c_[V[:, 0], V[:, 2], -V[:, 1]]                     # the splat's frame (z up)
# the scanned square itself: the mesh's far fringe (the capture's stray rays) is left out
BOX = [float(v) for v in os.environ.get('SCAN_BOX', '-62,44,-18,79').split(',')]
cen = V[I].mean(1); I = I[(cen[:, 0] > BOX[0]) & (cen[:, 0] < BOX[1]) & (cen[:, 1] > BOX[2]) & (cen[:, 1] < BOX[3])]
d = np.load(pts); P = d['p'].astype(np.float64); C = d['c'].astype(np.float64)
keep = C[:, 3] > 0.35; P, C = P[keep], C[keep]
used0 = np.unique(I); lo, hi = V[used0].min(0) - 1, V[used0].max(0) + 1
inside = np.all((P > lo) & (P < hi), axis=1); P, C = P[inside], C[inside]
print('mesh', len(V), 'tris', len(I), 'splats', len(P), 'extent', (hi - lo).round(1))
n = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); area = np.linalg.norm(n, axis=1); n = n / np.maximum(area[:, None], 1e-9)
floor = n[:, 2] > 0.75
# 1. vertex colours from the nearest splats (alpha and distance weighted)
T = cKDTree(P)
dist, idx = T.query(V, k=12, distance_upper_bound=0.9)
w = np.where(np.isfinite(dist), C[np.minimum(idx, len(P) - 1), 3] / (dist + 0.05), 0)
col = (w[..., None] * C[np.minimum(idx, len(P) - 1), :3]).sum(1) / np.maximum(w.sum(1, keepdims=True), 1e-9)
col[w.sum(1) == 0] = [0.62, 0.57, 0.5]
# 2. the floors' texture: a height map of the floor triangles, then the splats lying within 0.35 m of it, top down
used = np.unique(I); x0, y0 = V[used, 0].min(), V[used, 1].min(); S = max(V[used, 0].max() - x0, V[used, 1].max() - y0) / PX
H = np.full((PX, PX), np.nan)
for t in I[floor]:
    a, b, c = V[t]; xs = np.array([a[0], b[0], c[0]]); ys = np.array([a[1], b[1], c[1]])
    i0, i1 = int((xs.min() - x0) / S), int((xs.max() - x0) / S) + 1; j0, j1 = int((ys.min() - y0) / S), int((ys.max() - y0) / S) + 1
    gx, gy = np.meshgrid(x0 + (np.arange(max(i0, 0), min(i1, PX)) + .5) * S, y0 + (np.arange(max(j0, 0), min(j1, PX)) + .5) * S)
    if not gx.size: continue
    den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-12: continue
    l1 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den; l2 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den; l3 = 1 - l1 - l2
    m = (l1 >= -1e-6) & (l2 >= -1e-6) & (l3 >= -1e-6)
    z = l1 * a[2] + l2 * b[2] + l3 * c[2]
    sub = H[max(j0, 0):min(j1, PX), max(i0, 0):min(i1, PX)]
    sub[m] = np.fmax(sub[m], z[m])
ix = ((P[:, 0] - x0) / S).astype(int); iy = ((P[:, 1] - y0) / S).astype(int)
ok = (ix >= 0) & (ix < PX) & (iy >= 0) & (iy < PX)
hz = np.full(len(P), np.nan); hz[ok] = H[iy[ok], ix[ok]]
on = ok & np.isfinite(hz) & (np.abs(P[:, 2] - hz) < 0.35)
acc_c = np.zeros((PX, PX, 3)); acc_w = np.zeros((PX, PX))
np.add.at(acc_c, (iy[on], ix[on]), C[on, :3] * C[on, 3:4]); np.add.at(acc_w, (iy[on], ix[on]), C[on, 3])
tex = acc_c / np.maximum(acc_w[..., None], 1e-9); have = acc_w > 0
far, (ny, nx) = distance_transform_edt(~have, return_indices=True); tex = tex[ny, nx]   # fill the gaps from the nearest texel
k = np.clip((far * S - 0.8) / 1.5, 0, 1)[..., None]; tex = tex * (1 - k) + np.array([0.6, 0.57, 0.52]) * k   # far from any splat: plain stone
img = Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM)
buf = io.BytesIO(); img.save(buf, 'PNG'); png = buf.getvalue()
print('floor tris', int(floor.sum()), 'texels covered', round(have.mean() * 100, 1), '%')
# 3. two primitives, Y up (x, z, -y), metres; the floor's UV is its top-down place in the texture
def yup(p): return np.c_[p[:, 0], p[:, 2], -p[:, 1]].astype(np.float32)
fl, wl = I[floor], I[~floor]
def sub_mesh(tris):
    u, inv = np.unique(tris.ravel(), return_inverse=True); return u, inv.reshape(-1, 3).astype(np.uint32)
uf, if_ = sub_mesh(fl); uw, iw = sub_mesh(wl)
pf = yup(V[uf]); pw = yup(V[uw])
uvf = np.c_[(V[uf, 0] - x0) / (S * PX), 1 - (V[uf, 1] - y0) / (S * PX)].astype(np.float32)
uvf[:, 1] = 1 - uvf[:, 1]  # image was flipped: v runs from the top of the picture
cw = np.c_[(np.clip(col[uw], 0, 1) * 255).astype(np.uint8), np.full(len(uw), 255, np.uint8)]
# flat-ish winding: make every triangle face its own normal's side in the Y-up frame (the conversion keeps handedness)
blobs, views, accs = [], [], []
def add(arr, target=None):
    b = arr.tobytes(); off = sum(len(x) for x in blobs); pad = (-len(b)) % 4; blobs.append(b + b'\0' * pad)
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1
def accessor(arr, typ, ct, target=None, norm=False, mm=False):
    v = add(arr, target); a = {'bufferView': v, 'componentType': ct, 'count': len(arr), 'type': typ}
    if norm: a['normalized'] = True
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
pa = accessor(pf, 'VEC3', 5126, 34962, mm=True); ua = accessor(uvf, 'VEC2', 5126, 34962); ia = accessor(if_.ravel(), 'SCALAR', 5125, 34963)
pb = accessor(pw, 'VEC3', 5126, 34962, mm=True); ca = accessor(cw, 'VEC4', 5121, 34962, norm=True); ib = accessor(iw.ravel(), 'SCALAR', 5125, 34963)
imv = add(np.frombuffer(png, np.uint8))
g = {'asset': {'version': '2.0', 'generator': 'FAN LIFE splat_mesh.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': 'jaffa3'}],
     'meshes': [{'name': 'jaffa3', 'primitives': [{'attributes': {'POSITION': pa, 'TEXCOORD_0': ua}, 'indices': ia, 'material': 0}, {'attributes': {'POSITION': pb, 'COLOR_0': ca}, 'indices': ib, 'material': 1}]}],
     'materials': [{'name': 'floor', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}},
                   {'name': 'walls', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 1}}],
     'textures': [{'source': 0}], 'images': [{'bufferView': imv, 'mimeType': 'image/png'}],
     'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': sum(len(x) for x in blobs)}]}
js = json.dumps(g).encode(); js += b' ' * ((-len(js)) % 4); binb = b''.join(blobs)
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binb))); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(binb), 0x004E4942)); f.write(binb)
print('wrote', out, os.path.getsize(out))
