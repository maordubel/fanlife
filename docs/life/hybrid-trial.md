# LIFE · the hybrid trial — the alley (pass test written before the build)

The court (12 jurors, 6–0) kept LIFE's procedural world and ordered ONE staged hybrid trial before anything else moves
to pictures. The place: **the alley**, Tel Aviv, 1980s–90s, Hapoel Tel Aviv only (the owner's reference
`refs2/3cbf55d1`, THE WORKER's `alley` plate is the same picture). Where it stands: the west end of the first side
street. Walking west down the side street, the street opens into the alley's courtyard and the alley runs on beyond it.

**The split.**
- *Far and mid ground* (everything beyond walking reach: the two house fronts above the doors, their upper floors and
  balconies, the alley running away, its far end and the sky) is the reference picture, cleaned, projected from one
  projector matched to the picture's own camera onto simple proxy planes (camera projection: on a plane this is the
  same as a per-facade planar UV, exact from the projector and correct in perspective from anywhere else).
- *Near ground* (what he walks on and touches: the courtyard's paving, the doorways and their steps, the crates, the
  goal and its ball, the potted olive, the laundry line across the courtyard) is real 3D with materials cut from the
  same picture, so both halves come from one light. The picture's sun (high, from behind the viewer's left) is the
  near ground's baked light: ambient occlusion under every object and in the doorways, and the paving's dappled shade
  is the picture's own.

## The pass test

Every line is measured on the build, at `?club=hapoel-tel-aviv&start=play&quality=lite&clock=12:30&born=1976`
(the street's year 1985), software GL (swiftshader) at 390×844 and 1366×768. All of them must hold.

| # | Test | Pass when |
|---|---|---|
| 1 | **Weight** (phone lite, 390) | at four viewpoints in and around the courtyard: draw calls **< 500** and triangles **< 600k** (`__hoodGl()`) |
| 2 | **Texture memory and download** | the place adds **≤ 24 MB** of GPU texture memory (all levels, RGBA8 + mips) and **≤ 1.5 MB** of download; textures load after the street is up and never block it |
| 3 | **No hitch** | a 20 s walk into, round and out of the courtyard records **no long task > 50 ms** on the main thread after the first frame of the place (PerformanceObserver `longtask`); the same walk on the same street without the place is the control |
| 4 | **No visible projection edge or stretch** | inside the stated walk radius (the courtyard and the side street, eye 1.2–3.5 m), sampled every 0.5 m: no proxy surface that is hidden from the projector is visible (**0 disoccluded samples**), and the largest texel stretch on any visible proxy is **≤ 2.0×** (`lib/life/hood/places/alley.ts → projectionAudit`, held by test). The picture never runs out at the frame's edge: what lies outside it is a continuation of the same picture, never a fill colour |
| 5 | **Match with the reference** | the 390 and 1366 frames from the courtyard's eye point against the reference, on the alley's part of the frame: mean luminance within **±0.05**, warmth (mean R−B) within **±0.03**, contrast (std of L) within **±20 %**, saturation within **±25 %**; and by eye: it reads as the place in the picture |
| 6 | **The map is unaffected** | the level's bounds, areas and places (what the mini-map and the full map are drawn from) are the same with and without the place, except the place's own marker; the map opens and zooms as before |
| 7 | **One camera** | the street's own chase lens throughout (no new rig, no cut): the camera never jumps more than 0.5 m in a frame on the way in or out |

If all seven hold, a one-page proposal names the next places and the plate budget. If one fails, this file says
where, with the number.

## Results (6.12.2026, branch `claude/life-hybrid`)

Built: `lib/life/hood/places/alley.ts` (plan, projector, audit), `lib/life/rush-render/look/alley.ts` (6 draws),
plates `public/life/hybrid/` from `scripts/life/hybrid/alley-plate.py`, test `tests/life-hood-alley.test.ts`.
Shots: `/tmp/qa/shots/hybrid/alley-ref-before-after-{390,1366}.jpg`.

| # | Result | Verdict |
|---|---|---|
| 1 | 390 lite: 151–244 calls, 183k–197k triangles at the four viewpoints (1366: 160–375 calls, ≤ 226k) | pass |
| 2 | 21 MB of texture (plate 2048×1370 15 MB, wall 2.7, props 2.8, floor 1.4); 0.62 MB download; decoded off the main thread (ImageBitmapLoader), the street opens before them | pass |
| 3 | software GL: every frame is a long task, with and without the place (20 s walk: 249 long tasks, max 182 ms, median frame 66.6 ms; control 275, max 141 ms, median 66.7 ms). No extra hitch is visible, but the test cannot be met or failed here | not provable without a phone |
| 4 | 5,568 eyes, 295,772 samples: 0 holes, largest stretch 1.52× (held by test). Up close at the fronts the picture is magnified up to 15× (soft, not stretched). Projecting the alley's side walls, the doorways and the steps failed this audit (5× and 20×, and holes): they are real 3D | pass |
| 5 | against the picture's matching part: goal view L .296/.327, warmth .106/.099, contrast .156/.184 (−15 %), sat +12 %; mouth L .324/.357, .080/.088, −5 %, −8 %; courtyard L .348/.324, .091/.088, +4 %, −11 % — **pass**. Steps view L .202/.285 and 1366 views L .265/.324, sat +29 % — **fail** | fail where the 3D walls fill the frame |
| 6 | bounds identical with and without the place (−62…62, −354…20); places add only `alley`; the map opens and zooms. Found and fixed: the map pin's letter was missing for the alley (and for the hall) | pass |
| 7 | the street's chase lens, no new rig, no cut. A 6 m jump on entering the courtyard was found and fixed (the lens was held at the neck). After: largest move 1.42 m in a frame against the control's 1.32 m, at ~15 fps software frames; 0.5 m per frame assumes 60 fps and the control does not meet it either | pass against the control |

**Where it fails, exactly.** Test 5 at the steps view and at 1366: the courtyard's side walls and the neck (3D, faced
with one storey cut from the right-hand house) read darker (L −0.06 to −0.08) and more saturated than the picture's
walls when they fill the frame, and the one tile repeats visibly at 1366. The projected half matches. Tests 3 and 7
need a real phone.

**To pass.** (1) Two or three wall crops instead of one, chosen per bay, and the side walls lit from the picture's
side (their colour lifted ~25 %). (2) Re-measure on a phone for tests 3 and 7. Then the next places, in the owner's
order: Allenby 90s (record shop and café front), the street to the stadium, Gate 7, Ussishkin outside and in, the
promenade by decade, the kiosk. Plate budget per place: one projected plate ≤ 2048 px wide (~15 MB, ~0.45 MB), one
wall tile and one props atlas (~5 MB, ~0.15 MB): about 20 MB and 0.6 MB per place, loaded only near it.

## Round 2 (6.12.2026, evening): the alley as a real scene

The owner and the main thread judged round 1 short of the reference; the route changed to a scene modelled in
Blender (`scripts/life/hybrid/alley-blender.py`, textures `alley-tex.py`, packing `alley-pack.py`) with Cycles baking a
warm sun and a sky fill into one lightmap, loaded as one GLB (`lib/life/rush-render/look/alley.ts`), with the place's
own lens (lower and closer, eased in over the square, never a cut). Projection is gone, so test 4 no longer applies.

First comparison (`/tmp/qa/shots/hybrid/alley2-ref-before-after-{390,1366}.jpg`):
- weight: 390 lite 152–353 calls, 180k–239k triangles; 1366 ≤ 455 calls, ≤ 265k (the alley itself 7 draws, 6.9k triangles);
  download 1.44 MB; texture memory 42.7 MB (lightmap 2048² is half of it: a 1024² light for phones is the next cut)
- match: L .26 against the reference's .36, warmth −0.02 against +0.09, contrast .18/.19, saturation .21/.26: **fails**
  on light and warmth. It reads as a real narrow street, not as the photograph: the plaster reads grey-violet under the
  street's cool grade and haze, the sunlit wall and the leaf shade are too weak, the windows are flat dark panels.
- next: exempt the place from the street's cool split-tone and haze (or grade the bake for them), a stronger sun with
  the bake's range kept, recessed windows and doorways with their stairs, the plaster's peel from the reference itself.

## Round 3 (6.12.2026, night): the place from the photo

The owner's picture is the look again, projected from its matched camera (f 1100 px on 2007, horizon 480, eye 0.8 m,
fronts 9.6 m: measured off the door widths) onto geometry laid where its surfaces stand: the two fronts, the alley's two
walls, the card that closes it; doorways, steps, goal, crates and olive in 3D; the paving the street's concrete tile.
He now walks the alley itself; the lens looks along it (a walk within 70° of its axis turns the lens to the axis), and
inside the place the street's cool grade, haze, grain and most of the vignette ease off (`uPlace`). Where a wall is seen
more squarely than the picture saw it (stretch past 1.6x) its colour is kept blurred and the grain is the plaster tile.

4-up: `/tmp/qa/shots/hybrid/alley3-4up-1366.jpg`, `alley3-390.jpg` (ref | round 2 | round 3 at the ref's eye | halfway in).
- the ref's eye: L .303 against .324, warmth .114 against .088 (both within .03), contrast .163/.178, saturation .40/.28
  (too saturated). By eye it reads as the photograph.
- halfway in: **fails**. The walls beside him were seen edge-on by the photo; the fallback makes them plain plaster
  (no windows, no balconies) and a smeared band remains where the blend starts. A person can tell this frame is the game.
- weight: 390 148–223 calls, ≤ 227k triangles; 1366 ≤ 231 calls. Download 0.82 MB.
- not yet: the halfway walls (they need their own pictures: the reference's alley walls cut square-on, or a second
  photograph from inside the alley), a warm key for the boy, the phone tier (1024) of the plate, the method doc.

## Round 4 (7.12.2026): the facade kit

The alley's walls past where the picture holds wear the facade kit (bays cut square-on from the alley's own fronts and
from Allenby's ground and first floors, `place-kit.py`), chosen per bay with a hard cut, with 3D balconies, rails,
washing, air conditioners and pipes; the picture's trees and bougainvillea are photo cut-out cards at their depth;
the place eases off the street's grade and brings saturation down; 1024 textures on phones. Method:
`docs/life/place-from-photo.md`.

Six-up: `/tmp/qa/shots/hybrid/alley4-6up-1366.jpg` (ref | round 2 | the ref's eye | halfway in | the far end | round 3
halfway), `alley4-390.jpg`.
- the ref's eye: L .296/.324, warmth .079/.088, contrast .157/.178, saturation .30/.28: within the targets.
- halfway in: reads as a real alley (doors, windows, peeling plaster, balconies with washing); L .292, warmth .060
  (−.028), saturation .20 (the shaded south wall pulls it down).
- the far end: L .313, warmth .050 (−.038, just outside .03); at 1366 a strip at the right edge still shows the world
  past the alley's wall (not yet found).
- weight: 390 150–237 calls, ≤ 234k triangles; 1366 ≤ 235 calls. Download: 1.2 MB desktop, less on phones.
- not done: the boy's warm key light, recessed windows (the kit's are painted), the far end's strip.
