# LIFE · a place from a photograph

How the alley was made to read as the owner's reference picture, written so the next places (Allenby in the 90s, the
street to the stadium, Gate 7, Ussishkin outside and in, the promenade by decade, the kiosk) are made the same way.
The trial and its numbers: `docs/life/hybrid-trial.md`. The alley's code: `lib/life/hood/places/alley.ts` (plan),
`lib/life/rush-render/look/alley.ts` (picture); scripts in `scripts/life/hybrid/`.

## The method, in order

1. **Pick the picture and measure its camera.** Use a doorway or a window of known width on a surface facing the lens
   (a door is about 1 m): its width in pixels at the wall gives pixels per metre there; the wall's foot under the
   horizon then gives the eye's height, and the focal length follows from the distance you choose for the wall
   (`ALLEY_CAM`: f 1100 px on a 2007 px picture, horizon at row 480, eye 0.8 m, fronts 9.6 m). Keep the picture's lens
   shift (verticals stay vertical): the horizon is not the picture's middle.
2. **Clean and extend the plate** (`alley-plate.py`). Paint out what will be rebuilt in 3D (here the goal, crates and
   the olive), extend the picture upward from its own rows (a storey, a parapet) so a phone held upright never sees
   past it, key the sky out (alpha) so the game's own sky stands behind, de-yellow (Hapoel) and encode until the
   decoded bytes hold no yellow pixel. Write a 2048 and a 1024 (phones).
3. **Lay the geometry where the picture's surfaces stand.** In the place's own frame (`a` forward, `s` right): the
   surfaces that face the lens (fronts, the far end) as planes at their measured depth; side walls as planes along
   their line. Everything the player touches (paving, doorways with their stairs, steps, things on the ground) is 3D in
   the picture's colours; the paving is a seamless tile, not the projected floor (a floor seen from 0.8 m is a grazing
   picture and smears).
4. **Project the plate from the matched camera** (one shader: a point's pixel is `cx + f·s/a`, `cy − f·(y−eye)/a`).
   On a plane facing the lens this is exact from anywhere; it fails only where the eye sees a surface far more
   squarely than the picture did.
5. **Measure that failure per bay, and hand those bays to the facade kit** (`place-kit.py`). The kit is bays (one door
   or window column, one storey, 2.6 m × 3.3 m) cut square-on out of the place's own picture and out of the references
   of the same city and decade, levelled to one light, mirrored to eight ground and eight upper bays, in one atlas.
   The shader decides per bay (stretch at the bay's middle over 1.6, or past the last bay the picture can hold, or the
   picture has sky there): a hard cut at the bay's edge, never a smeared blend. The kit's bays get their real depth in
   3D: balcony slabs with a rail and washing, air conditioners, down-pipes, seeded by bay so nothing repeats side by side.
6. **Cut the foliage out of the picture** (`place-kit.py`): leaves and bracts by colour inside the crown's own region,
   the top edge feathered where the picture's frame cut them, and stand each at its measured depth as two cards.
7. **Give the place its own light and lens.** Inside it, the street's grade, haze, grain and most of the vignette ease
   off (`uPlace` in `stage.ts`) and saturation comes down to the picture's; the lens looks along the place as the
   picture does, lower and closer, eased in over the first metres (never a cut).
8. **Measure against the picture.** The frame from the picture's own eye: lightness and warmth within 0.03; then walk
   in and look again. Phone weight under 500 draws and 600k triangles at 390, the download small.

## Running it for a new place

```
python3 scripts/life/hybrid/alley-plate.py <reference> <out>          # clean, extend, key the sky, de-yellow
python3 scripts/life/hybrid/place-kit.py <refs dir> <plate.png> <out>  # the facade kit and the foliage cards
```

Then a plan file beside `places/alley.ts` (its frame, its measured camera, where it stands in the hood, what blocks
the walk) and its look beside `look/alley.ts`. The crops in the scripts are the alley's; a new place gets its own crop
table, measured on its picture the same way. Never take a crop with readable lettering (paint it out first, as the
house number on Allenby's door was). Only references whose catalogue class allows the club are used (Hapoel's here).
