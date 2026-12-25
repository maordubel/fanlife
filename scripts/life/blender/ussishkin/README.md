# LIFE · Ussishkin Arena (2003-2005) in Blender

The shared hall building for LIFE: one GLB for every club, the club's look laid on at runtime by
`lib/life/rush-render/look/hallBowl.ts`. Evidence, estimates and open questions: `docs/life/ussishkin/`.

Nothing from the reference videos is in the repository: frames live in a scratch folder and are used only to trace
shapes and to fit the seat camera. Every texture is a procedural Blender node material (`common.py`); there is no
third-party asset, no photograph and no sponsor mark.

## Pipeline

```
# 1. the numbers (from lib/life/hood/places/hall.ts; the game walks on the same ones) and every seat (hallSeats.ts)
node --import tsx scripts/life/blender/ussishkin/plan.ts --seats <work>/seats.json   # -> plan.json (held by test) + the seats for the pairs

# 2. the seat camera from B 00:00 (needs numpy + scipy; no frame is read, the landmarks are in the file)
python3 scripts/life/blender/ussishkin/fit_seat.py                            # -> seat-fit.json; copy into SEAT / SEAT_VIEW

# 3. graybox + materials + bake (Cycles on CPU; about 75 s at 1024 on 4 cores)
#    Blender 4.2+ headless, or the same Blender as a Python module: pip install bpy numpy pillow scipy
blender -b -t 4 -P scripts/life/blender/ussishkin/build.py -- <work> --size 1024   # or: python build.py -- <work> ...; --no-bake for a graybox

# 4. pack for the web: gltfpack (meshopt, names kept) + WebP 1024/512 + de-yellow (checked again after encoding) + manifest
GLTFPACK=<path to gltfpack> node scripts/life/blender/ussishkin/pack.mjs <work>  # -> public/life/ussishkin/ (gltfpack on PATH if unset)

# 5. pairs, Blender: reference still beside a Cycles render from the solved camera (cameras.json), per skin
blender -b -P scripts/life/blender/ussishkin/render_pairs.py -- <work> <frames> <out> [A0347 B0000 ...] --skin hapoel|unbranded|alternate --samples 24

# 6. pairs, game: the same cameras through the game's own renderer, with draw calls and triangles
node scripts/life/blender/ussishkin/game_shots.mjs <out> [A0347 bank door ...] --frames <frames> [--lite] [--code] [--skin other]

# 7. the posters' sheet (FAN LIFE's own art, one WebP per tier; the places are lib/life/hood/places/hallAds.ts)
node --import tsx scripts/life/blender/ussishkin/ads.mjs                      # -> public/life/hall-ads/ and AD_BUILD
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
| `cameras.json` | one solved camera per reference frame (position, angles, focal length, distortion) |
| `game_shots.mjs`, `game/entry.ts` | the game's hall from those cameras, or from its own shots, beside the stills |
| `fit_seat.py` | least-squares fit of the supporter's seat camera to B 00:00, constrained onto S1's real rows |
| `render_pairs.py` | the review pairs: reference still beside a Cycles render from the matched camera, per skin |

## Rules it keeps

- Shared geometry: the GLB never carries a club. Steel is baked white x AO and painted by the skin.
- No yellow: `pack.mjs` checks every texel against `lib/isYellow`'s band; the test decodes the shipped WebP again.
- Fallback: if any file fails, `loadHallAsset` answers null and the hall drawn in code stays.
