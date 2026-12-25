# The two Athens rivals' grounds

`measure.py` writes the plans; everything else is Leoforos's kit (`../leoforos/ground.py`) reading them through `LIFE_GROUND`. What a ground has besides its banks is in its own file: `goumas.py`, `karaiskakis.py`. Needs `python3` with `bpy`, and `gltfpack`.

```
python3 scripts/life/blender/rivals/measure.py
LIFE_GROUND=goumas python3 scripts/life/blender/leoforos/rows.py
LIFE_GROUND=goumas python3 scripts/life/blender/rivals/boards.py
python3 scripts/life/blender/rivals/build.py goumas <work dir> --rays 12
GLTFPACK=<path> node scripts/life/blender/leoforos/pack.mjs <work dir> goumas "Nikos Goumas, Nea Filadelfeia (1979 to 2003)" rivals
node scripts/life/blender/bloomfield/game_shots.mjs <out> --ground goumas --crowd
```

The same with `karaiskakis` ("Karaiskakis as rebuilt in 2004"). In a plan `west` is always the end he stands in and `south` the family stand, whatever the compass says. `goumas-town.json` holds footprints of the blocks over the rim: © OpenStreetMap contributors, ODbL.
