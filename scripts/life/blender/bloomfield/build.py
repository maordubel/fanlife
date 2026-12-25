"""blender -b --factory-startup -t 3 -P build.py -- <out dir> [--rays 20]
The three GLBs before packing: inside-terrace, inside-seats (the bowl as he sees it from his two ends, by era) and outside
(the ground on its street). Occlusion is cast against the whole model and laid in the vertex colours; layers that share a
picture and are shown together become one node, `<zone>.<material>`. Prints and writes tris.json."""
import sys, json, math, time, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(1, str(pathlib.Path(__file__).resolve().parents[1]))
import numpy as np
import ground_bake
import bowl
argv = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(argv[0]); out.mkdir(parents=True, exist_ok=True); RAYS = int(argv[argv.index('--rays') + 1]) if '--rays' in argv else 20; t0 = time.time()
PAINTED = ('doors', 'rails')                                                                          # coloured by the story's year at run time: nodes of their own
occlusion = lambda M, reach: ground_bake.occlusion(M, reach, RAYS)
write = lambda *a: ground_bake.write(out, bowl.glb, *a)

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
