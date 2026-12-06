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

## Results

(filled in after the build: see below)
