"""The grounds' shared bake (old Bloomfield, Leoforos): occlusion cast against a whole ground and laid in the vertex colours,
and the GLB's nodes. Used by <ground>/build.py; needs Blender's mathutils."""
import math, time
import numpy as np
import bpy  # noqa: F401  (as a module, it brings mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
t0 = time.time()
def directions(RAYS):
    """a fixed set of directions over the half sphere, weighted by the cosine"""
    return [(math.sqrt((i + .5) / RAYS) * math.cos(i * 2.39996), math.sqrt((i + .5) / RAYS) * math.sin(i * 2.39996), math.sqrt(1 - (i + .5) / RAYS)) for i in range(RAYS)]
THIN = ('cloth', 'fence', 'rails', 'steel', 'lamps', 'mesh', 'leaf', 'cut', 'wood', 'boards', 'net')                   # cast nothing, take one coarse sample a face


def occlusion(M, reach, rays=20):
    DIR = directions(rays)
    V, F = [], []
    for (la, mat), qs in M.q.items():
        if la.split('.')[1] in THIN: continue
        for q in qs: n = len(V); V += [Vector(p) for p in q[0]]; F.append((n, n + 1, n + 2, n + 3))
    tree = BVHTree.FromPolygons(V, F); cast = tree.ray_cast
    def ao(p, n, k=1, off=.03):
        n = Vector(n); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * off; hit = 0.; ds = DIR[::k]
        for x, y, z in ds:
            d = cast(o, t * x + b * y + n * z, reach)[3]
            if d is not None: hit += 1 - d / reach * .7
        return 1 - hit / len(ds)
    done = 0
    for (la, mat), qs in M.q.items():
        k = la.split('.')[1]; thin = k in THIN
        for i, (p, uv, col, nor) in enumerate(qs):
            c = (p[0] + p[1] + p[2] + p[3]) / 4; n = np.cross(p[1] - p[0], p[3] - p[0]) + np.cross(p[3] - p[2], p[1] - p[2]); n = n / max(np.linalg.norm(n), 1e-9); cs = col if len(col) == 4 else (col,) * 4
            if mat in ('lamp', 'mesh'): continue
            if thin or nor is not None: a = [ao(c, n, 3, getattr(M, 'lift', .03))] * 4        # `lift`: a twisted sheet's middle can lie under its own triangles
            else: a = [ao(x * .86 + c * .14, n) for x in p]
            f = [.30 + .70 * x for x in a]; qs[i] = (p, uv, tuple(tuple(v * g for v in cc) for cc, g in zip(cs, f)), nor); done += 1
    print('AO', done, 'faces', round(time.time() - t0), 's', flush=True)


def write(out, glb, name, M, node, drop=lambda la: False):
    parts = {}
    for key in M.q:
        if drop(key[0]): continue
        parts.setdefault((node(key[0]), key[1]), []).append(M.arrays(key))
    res, tris = [], {}
    for (n, mat), arrs in sorted(parts.items()):
        off, I = 0, []
        for a in arrs: I.append(a[3] + off); off += len(a[0])
        res.append((f'{n}.{mat}', mat, *[np.concatenate([a[k] for a in arrs]) for k in (0, 1, 2)], np.concatenate(I), np.concatenate([a[4] for a in arrs]))); tris[f'{n}.{mat}'] = int(sum(len(a[3]) for a in arrs) / 3)
    glb(out / f'{name}-raw.glb', res); print(name, sum(tris.values()), tris, flush=True); return tris
