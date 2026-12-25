# Leoforos: how the model is made

Real metres, x east along the pitch, z south. What was measured and what is a guess: `docs/life/leoforos-reference.md`. Rule: life-leoforos-measured.

| Script | What it does |
|---|---|
| `fit_photos.py` | solves the reference pictures' cameras on the pitch's lines → `cameras.json`. The pictures are not in the repository |
| `ground.py` | the bowl: banks, seats by era, roofs, masts, fences, benches |
| `outside.py` | the street side: ribs, piers, wall, fourteen gates, the avenue's cloth → `shell.json` |
| `town.py`, `town.json` | the blocks and hills seen over the rim (footprints © OpenStreetMap contributors, ODbL) |
| `rows.py`, `boards.py` | `rows.json` for the crowd, `boards.json` for the advertising places |
| `build.py` | casts the occlusion into the vertex colours and writes three GLBs (`../ground_bake.py`) |
| `pack.mjs` | gltfpack and `manifest.json`; the surfaces are old Bloomfield's own sheet |

```
D=scripts/life/blender/leoforos
python3 $D/rows.py && python3 $D/boards.py
python3 $D/build.py -- <work>/build
GLTFPACK=<gltfpack> node $D/pack.mjs <work>/build
node scripts/life/blender/bloomfield/game_shots.mjs --ground leoforos …
```

`python3` needs `bpy`. The street is looked at with `BENCH_CLUBS=panathinaikos node scripts/life/city/bench.mjs`.
