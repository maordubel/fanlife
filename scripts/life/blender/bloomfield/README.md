# Old Bloomfield: how the model is made

Bloomfield before the rebuild of 2016–2019, in real metres, one unit a metre. The measures are data in `lib/life/hood/bloomfield/plan.json`, read by these scripts and by the game. What was measured, what is a guess and how sure each is: `docs/life/bloomfield-reference.md`. The rule: `docs/rules/life-bloomfield-before-the-rebuild.md`.

| Script | What it does |
|---|---|
| `fit_photos.py` | solves the two photographs' cameras against the pitch's lines → `cameras.json`. The photographs are not in the repository. |
| `bowl.py`, `under.py`, `street.py` | the geometry, in numpy alone: the bowl by era, the piers and the undercroft, the ground on the street's own outline |
| `trim.py` | a dense source of every surface, baked to one sheet of 8 × 12 m: colour, normal, and occlusion/roughness/metal |
| `cutout.py` | posters, gate numbers, leaves, the manhole, the fence's mesh |
| `rows.py` | `rows.json`: where the rows run, for the crowd |
| `build.py` | casts the occlusion into the vertex colours and writes three GLBs |
| `pack.mjs` | gltfpack, WebP at two sizes, no yellow, `manifest.json` |
| `render_pairs.py`, `pairs.py` | the model through a photograph's camera, and the two side by side |

```
B="blender -b --factory-startup -t 3 -P"; D=scripts/life/blender/bloomfield
python3 $D/cutout.py <work>/trim
$B $D/trim.py -- <ambientCG folder> <work>/trim --px 2048 --samples 16
python3 $D/rows.py
$B $D/build.py -- <work>/build
GLTFPACK=<gltfpack> node $D/pack.mjs <work>/build <work>/trim
```

The ambientCG folder holds Concrete034, Concrete044B, PaintedPlaster017 and Metal049A (CC0 1.0), one folder each.

Nodes are `<zone>.<material>`; the game shows zones by year and by the stand he is in (`lib/life/rush-render/look/bloomfieldOld.ts`). Doors and rails are near-white here and painted by the year at run time.

**Matchday** (`life.py` → `day.png`, `matchday.glb`, `lib/life/hood/bloomfield/day.json`): the barrow and the tub are modelled once and stood by the game; round each gate a ticket hut, three turnstiles, two sheets between the piers, litter; inside, sheets on the wall at the grass, flags on the rim, and on his own steps cushions, radios, flasks, newspapers and shells. `day.json` also holds where the sellers, the queue and the fathers with a child up stand (`oldGatePeople` in slots.ts); the people themselves are the crowd's.
