"""python3 build.py <goumas|karaiskakis|oaka> <out dir> [--rays 12]   (python3 with bpy, or blender -b -P build.py -- ...)
A rival's ground before packing: inside-<era>, on Leoforos's kit (../leoforos/ground.py). Nodes are `<zone>.<material>`."""
import importlib.util, json, os, pathlib, sys, time
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; name, out = argv[0], pathlib.Path(argv[1]); out.mkdir(parents=True, exist_ok=True); rays = int(argv[argv.index('--rays') + 1]) if '--rays' in argv else 12
HERE = pathlib.Path(__file__).resolve().parent; os.environ['LIFE_GROUND'] = name; sys.path[:0] = [str(HERE.parent / 'leoforos'), str(HERE.parent)]
import numpy as np
import ground as g
import ground_bake
spec = importlib.util.spec_from_file_location('parts', HERE / f'{name}.py'); parts = importlib.util.module_from_spec(spec); spec.loader.exec_module(parts); t0 = time.time()
KEEP = {'west', 'east', 'south', 'own-family', 'own-ultras', 'deck', 'roof', 'gallery', 'trusses', 'screens', 'masts', 'far'}
def node(la):
    z, k = la.split('.'); z = z if z in KEEP else 'bowl'; return z + '-' + k[6:] if k.startswith('seats-') else z
T = {}
for era in ('terrace', 'seats') if name != 'karaiskakis' else ('seats',):
    M = g.Mesh(); parts.build(M, era, np.random.default_rng(13)); ground_bake.occlusion(M, 6.0, rays); T[f'inside-{era}'] = ground_bake.write(out, g.glb, f'inside-{era}', M, node)
if name == 'oaka':
    for era in ('terrace', 'seats'):
        M = g.Mesh(); parts.outside(M, era); ground_bake.occlusion(M, 6.0, rays); T[f'outside-{era}'] = ground_bake.write(out, g.glb, f'outside-{era}', M, node)
(out / 'tris.json').write_text(json.dumps(T, indent=1)); print('BUILT', name, round(time.time() - t0), 's')
