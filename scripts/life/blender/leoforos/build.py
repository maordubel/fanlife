"""blender -b --factory-startup -t 3 -P build.py -- <out dir> [--rays 14]   (or python3 with bpy)
Leoforos before packing: inside-terrace and inside-seats (the ground as he sees it from his two ends), outside (from the
street). Occlusion is cast
against the whole model and laid in the vertex colours (../ground_bake.py). Nodes are `<zone>.<material>`; the two seat
palettes are nodes of their own (`<zone>-mix`, `<zone>-late`), as are both roofs and each end's pylons."""
import json, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); sys.path.insert(1, str(pathlib.Path(__file__).resolve().parents[1]))
import ground as g
import ground_bake
import outside
argv = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(argv[0]); out.mkdir(parents=True, exist_ok=True); rays = int(argv[argv.index('--rays') + 1]) if '--rays' in argv else 14; t0 = time.time()
KEEP = ('west', 'south', 'own-family', 'own-ultras', 'roof-south', 'roof-north', 'masts', 'far')
def node(la):
    z, k = la.split('.'); z = z if z in KEEP else 'bowl'; return z + '-' + k[6:] if k.startswith('seats-') else z
T = {}
for era in ('terrace', 'seats'):
    M = g.build(era); ground_bake.occlusion(M, 6.0, rays); T[f'inside-{era}'] = ground_bake.write(out, g.glb, f'inside-{era}', M, node)
M = outside.outside(); ground_bake.occlusion(M, 5.0, rays); T['outside'] = ground_bake.write(out, g.glb, 'outside', M, lambda la: la.split('.')[0])
(out / 'tris.json').write_text(json.dumps(T, indent=1)); print('BUILT', round(time.time() - t0), 's')
