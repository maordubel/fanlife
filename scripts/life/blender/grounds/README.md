# LIFE · the three away grounds in Blender

Three generic grounds that every club visits (rule `docs/rules/life-three-away-grounds.md`): `quarter`, `bowl`, `europe`.
Each has three zones: `near` (the visitors' end), `far` (the rest of the ground) and `way` (the road to it).

- `kit.py`: the parts (steps with worn edges, rails, wire, masts, houses, a stand that goes round) and a small GLB writer.
- `quarter.py`, `bowl.py`, `europe.py`: one ground each, from the measures in `lib/life/hood/away/plan.json`.
- `build.py`: writes the GLBs (desk, and a lighter one for phones without the `detail` faces) and bakes the light with Cycles into one map a zone, wear and corner dirt multiplied in.
- `textures.mjs`: the shared tiling surfaces, from ambientCG's CC0 colour maps.
- `preview.py`: a quick look at a raw build. It is not proof; the game's own frame is.
- `pack.mjs`: meshopt, WebP, `public/life/grounds/manifest.json`.

```
node scripts/life/blender/grounds/textures.mjs <folder of ambientCG 1K colour maps, one folder an id>
blender -b --factory-startup --python scripts/life/blender/grounds/build.py -- <work> quarter --size 2048 --samples 48
GLTFPACK=<path to gltfpack> node scripts/life/blender/grounds/pack.mjs <work> quarter
BENCH_AWAY=only BENCH_LITE=1 BENCH_FRAME=1 BENCH_SIZE=390x844 BENCH_CLUBS=celtic npm run life:city-bench
```

`<work>` is a scratch folder; nothing in it is committed. A mood's `scale` and its light direction are repeated in
`lib/life/rush-render/look/awayGround.ts` (`LIGHT`) and `lib/life/hood/away/slots.ts` (`GROUND_LIGHT`): change them together.
