# LIFE · Ussishkin Arena (2003-2005) in Blender

The shared hall building for LIFE: one GLB for every club, the club's look laid on at runtime by
`lib/life/rush-render/look/hallBowl.ts`. Evidence, estimates and open questions: `docs/life/ussishkin/`.

Nothing from the reference videos is in the repository: frames live in a scratch folder and are used only to trace
shapes and to fit the seat camera. Every texture is a procedural Blender node material (`common.py`); there is no
third-party asset, no photograph and no sponsor mark.

## Pipeline

```
# 1. the numbers (from lib/life/hood/places/hall.ts; the game walks on the same ones)
node --import tsx scripts/life/blender/ussishkin/plan.ts                      # -> plan.json (held by test)

# 2. the seat camera from B 00:00 (needs numpy + scipy; frames from your own scratch folder)
python3 scripts/life/blender/ussishkin/fit_seat.py                            # -> seat-fit.json; copy into SEAT / SEAT_VIEW

# 3. graybox + materials + bake (Blender 4.2 LTS, headless, Cycles on CPU; ~15 min at 1024)
blender -b -t 4 -P scripts/life/blender/ussishkin/build.py -- <work> --size 1024   # add --no-bake for a graybox

# 4. pack for the web: gltfpack (meshopt, names kept) + WebP 1024/512 + de-yellow + manifest
GLTFPACK=<path to gltfpack> node scripts/life/blender/ussishkin/pack.mjs <work>  # -> public/life/ussishkin/ (gltfpack on PATH if unset)

# 5. reference/render pairs and skins (Pillow for Blender's Python: pip install --target <dir> pillow; USSK_PYLIB=<dir>)
blender -b -P scripts/life/blender/ussishkin/render_pairs.py -- <work> <frames> <out> [A0017 ... SKIN] --skin hapoel|unbranded|alternate --samples 24
```

`<work>` and `<out>` are scratch folders; nothing in them is committed. After a rebuild run
`node scripts/life/asset-provenance.mjs` and `npx vitest run tests/life-ussishkin-asset.test.ts`.

## Files

| File | Does |
|---|---|
| `plan.ts` / `plan.json` | the plan Blender builds from, generated from `hall.ts` |
| `common.py` | plan loading, the geometry accumulator, the procedural paints (ribs, joints, render, grain) |
| `geometry.py` | the envelope, roof and portal frames, the three banks, courtside screen and boards, baskets (each end traced separately), lamps, clocks, the exterior |
| `build.py` | builds the objects, bakes colour x AO (+ normal maps for envelope, roof, exterior; no sun), exports `arena-raw.glb` with nodes `interior` and `exterior` |
| `pack.mjs` | `arena.glb` (meshopt), WebP per atlas (1024 desk / 512 phone; fixtures half), the manifest with sha256, bytes, licence |
| `fit_seat.py` | least-squares fit of the supporter's seat camera to B 00:00, constrained onto S1's real rows |
| `render_pairs.py` | the review pairs: reference still beside a Cycles render from the matched camera, per skin |

## Rules it keeps

- Shared geometry: the GLB never carries a club. Steel is baked white x AO and painted by the skin.
- No yellow: `pack.mjs` checks every texel against `lib/isYellow`'s band; the test decodes the shipped WebP again.
- Fallback: if any file fails, `loadHallAsset` answers null and the hall drawn in code stays.
