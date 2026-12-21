# Ussishkin · the supporter's seat camera (B 00:00)

The 'bank' shot is the seat from video B: a real row of S1 (`SEAT` in `lib/life/hood/places/hall.ts`), the eye 1.2 m
over that row's tread (spec range 1.15-1.25), and a lens fitted to B 00:00 by least squares
(`scripts/life/blender/ussishkin/fit_seat.py` -> `seat-fit.json` -> `SEAT_VIEW`).

Landmarks: the halfway line's far end, the centre circle, E2's rim, the top corners of E2's backboard, and the
halfway line as a line (its near end is hidden by heads). Free: position along the row, yaw, pitch, vertical FOV;
fixed: the row's height and depth. Result: row index 2, u 4.0, yaw 0.775, pitch -0.095, vertical FOV 43.8 deg,
median error 1.71 % of image width (spec target < 2 %). The front row fits slightly better (1.04 %) but cannot
have the rows of heads that B shows in front of the camera, so the third row was chosen (`seat-fit.json` keeps the
alternatives).

Screens: at 16:9 the lens is B's. Wider screens keep B's horizontal field. A portrait screen keeps the seat and the
eye, turns 0.16 rad toward the near basket, tips 0.05 rad down and opens the vertical field (at most 78 deg), so
the hall is not flattened (`seatView` in `lib/life/rush-render/look/hallBowl.ts`). The game never cuts to a
broadcast view during supporter play; the shot only starts when he sits still at the seat.

The red-digit scoreboard is placed from the same lens: B 00:00 shows its centre at about pixel (1468, 115) and
245 px wide. Back through `SEAT_VIEW`, a 3.6 m board sits 19.7 m deep: u -5.2, v -8.9 (over S2's front), 6.8 m up.
`tests/life-ussishkin-asset.test.ts` keeps all four corners in the seat frame at 16:9 and in portrait.
