"""blender -b --factory-startup -t 3 -P build.py -- <out dir> [--rays 20]
The three GLBs before packing: inside-terrace, inside-seats (the bowl as he sees it from his two ends, by era) and outside
(the ground on its street). Occlusion is cast against the whole model and laid in the vertex colours; layers that share a
picture and are shown together become one node, `<zone>.<material>`. Prints and writes tris.json."""
import sys, json, math, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import numpy as np
import bpy  # noqa: F401  (as a module, it brings mathutils)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bowl
argv = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(argv[0]); out.mkdir(parents=True, exist_ok=True); RAYS = int(argv[argv.index('--rays') + 1]) if '--rays' in argv else 20; t0 = time.time()
# a fixed set of directions over the half sphere, weighted by the cosine
DIR = [(math.sqrt((i + .5) / RAYS) * math.cos(i * 2.39996), math.sqrt((i + .5) / RAYS) * math.sin(i * 2.39996), math.sqrt(1 - (i + .5) / RAYS)) for i in range(RAYS)]
PAINTED = ('doors', 'rails')                                                                          # coloured by the story's year at run time: nodes of their own
THIN = ('cloth', 'fence', 'rails', 'steel', 'lamps', 'mesh', 'leaf', 'cut', 'wood', 'boards')                   # cast nothing, take one coarse sample a face


def occlusion(M, reach):
    V, F = [], []
    for (la, mat), qs in M.q.items():
        if la.split('.')[1] in THIN: continue
        for q in qs: n = len(V); V += [Vector(p) for p in q[0]]; F.append((n, n + 1, n + 2, n + 3))
    tree = BVHTree.FromPolygons(V, F); cast = tree.ray_cast
    def ao(p, n, k=1):
        n = Vector(n); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * .03; hit = 0.; ds = DIR[::k]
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
            if thin or nor is not None: a = [ao(c, n, 3)] * 4
            else: a = [ao(x * .86 + c * .14, n) for x in p]
            f = [.30 + .70 * x for x in a]; qs[i] = (p, uv, tuple(tuple(v * g for v in cc) for cc, g in zip(cs, f)), nor); done += 1
    print('AO', done, 'faces', round(time.time() - t0), 's', flush=True)


def write(name, M, node, drop=lambda la: False):
    parts = {}
    for key in M.q:
        if drop(key[0]): continue
        parts.setdefault((node(key[0]), key[1]), []).append(M.arrays(key))
    res, tris = [], {}
    for (n, mat), arrs in sorted(parts.items()):
        off, I = 0, []
        for a in arrs: I.append(a[3] + off); off += len(a[0])
        res.append((f'{n}.{mat}', mat, *[np.concatenate([a[k] for a in arrs]) for k in (0, 1, 2)], np.concatenate(I), np.concatenate([a[4] for a in arrs]))); tris[f'{n}.{mat}'] = int(sum(len(a[3]) for a in arrs) / 3)
    bowl.glb(out / f'{name}-raw.glb', res); print(name, sum(tris.values()), tris, flush=True); return tris


T = {}
for era in ('terrace', 'seats'):
    G = bowl.Ground(era=era); M = bowl.build(G, era, outside=False); occlusion(M, 6.0)
    zone = lambda la: (lambda z, k: z if z in ('east', 'north', 'own-family', 'own-ultras', 'roof', 'masts') else 'east' if z == 'canopy' else 'press' if z in ('press', 'board') else 'trees' if z == 'trees' else 'bowl')(*la.split('.'))
    T[f'inside-{era}'] = write(f'inside-{era}', M, zone, lambda la: la.split('.')[1] == 'rim')
import street
M, W = street.build(); occlusion(M, 9.0)
rails = [[round(float(v), 2) for v in ((a + b) / 2)[[0, 2]]] + [round(math.atan2(-(b - a)[2], (b - a)[0]), 3)] for a, b in M.rails]; import under
for kind in ('red', 'white'):
    for lod, lite in (('desk', False), ('lite', True)): M.layer = f'rail-{kind}-{lod}.rails'; under.rail_model(M, kind, lite)
(out / 'rails.json').write_text(json.dumps(rails, separators=(',', ':'))); print(len(rails), 'rails')
# matchday (life.py): what stands and hangs there on the day, in its own file, so the building stays the building
import life, under
G = bowl.Ground(era='terrace'); D = bowl.Mesh(); life.inside(D, G); day = life.street(D, W.line, under.U['gates']); occlusion(D, 1.2); (out / 'day.json').write_text(json.dumps(day, separators=(',', ':')))
T['matchday'] = write('matchday', D, lambda la: la.replace('.set', '').replace('.', '-'))
T['outside'] = write('outside', M, lambda la: (lambda z, k: z if z.startswith('rail-') else f'out-{k}' if k in PAINTED else z)(*la.split('.')))
(out / 'tris.json').write_text(json.dumps(T, indent=1)); print('BUILT', round(time.time() - t0), 's')
