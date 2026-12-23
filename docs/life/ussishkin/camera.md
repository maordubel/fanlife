# Ussishkin · the cameras

## The supporter's seat (B 00:00)

The 'bank' shot is the seat from video B: a real row of S1 (`SEAT` in `lib/life/hood/places/hall.ts`), the eye 1.2 m
over that row's tread (spec range 1.15-1.25), and a lens fitted to B 00:00 by least squares
(`scripts/life/blender/ussishkin/fit_seat.py` -> `seat-fit.json` -> `SEAT_VIEW`).

Landmarks: the halfway line's far end, the centre circle, E2's free-throw circle, rim and backboard, and the hall
itself: three columns and the string of shirts between two of them. Free: position along the row, yaw, pitch, roll,
vertical FOV; fixed: the row's height and depth. Result: row index 3, u 3.59, yaw 0.89, pitch -0.117, vertical FOV
40.9 deg, median error 0.95 % of image width (spec target < 2 %).

The first fit of this round used the court alone and closed to 0.28 %, but it put the columns and the hanging board
up to 8 % of the width away from where B shows them. A small error on five points is not a true camera; the columns
settle it. What stays off: the far end of the halfway line (about 4.7 % of the width) and the painted circle in front
of E2, whose size in the video is not the rule book's. Neither is used to move the building.

Screens: at 16:9 the lens is B's. Wider screens keep B's horizontal field. A portrait screen keeps the seat and the
eye, turns 0.16 rad toward the near basket, tips 0.05 rad down and opens the vertical field (at most 78 deg), so
the hall is not flattened (`seatView` in `lib/life/rush-render/look/hallBowl.ts`). The hand-held frame leans 3 degrees;
the game's horizon is level. The game never cuts to a broadcast view during supporter play; the shot only starts when
he sits still at the seat. The rows in front of him sit, as in B, so he looks over heads.

The four-sided board is placed from the same lens and from D 0:28 / A 01:37, which show it wound up under the roof.
`tests/life-ussishkin-asset.test.ts` keeps all its corners in the seat frame at 16:9 and in portrait.

## The review cameras

`scripts/life/blender/ussishkin/cameras.json`: one solved camera per reference frame (A 01:37, 03:28-03:55, D 0:19,
0:28, B 00:00) and three broadcast frames of C whose cameras are approximate. `render_pairs.py` lays a Cycles render
beside each still; `game_shots.mjs` lays the game's own picture beside it.
