# Ussishkin 2003-2005 · dimension estimates

Nothing here is a measurement of the building. Every number is an estimate from the references, held to one scale
hypothesis: the court is 28 x 15 m (spec section 8). Source of truth in code: `lib/life/hood/places/hall.ts`
(`HALL_SHELL`, `HALL_STANDS`, `HALL_FIXTURES`, `SEAT`, `SEAT_VIEW`); Blender reads the same numbers through
`scripts/life/blender/ussishkin/plan.json`. Frame: u along the court (E2 -, E1 +), v across (S2 -, S1 +).

Second round (23.12.2026): twelve cameras of A and D were solved together (position, angles, focal length, lens
distortion) on one set of 3-D points: `scripts/life/blender/ussishkin/cameras.json`. What two of them see from two
places is now triangulated, not judged by proportion. That replaced most of the first round's numbers.

| Quantity | Estimate | How | Status |
|---|---|---|---|
| Court | 28 x 15 m | scale hypothesis | INFERRED |
| Outline | not a rectangle: E1's wall and the pale bank's back are joined by a long oblique wall (17.35, -6.6) to (2.15, -21.3); E2's wall turns in toward the pale bank in two bends | A 03:27-03:57 inside; A 00:07-00:10 and D 0:19 outside | VERIFIED (shape), INFERRED (corners) |
| E1 wall / E2 wall at the middle | u 17.35 / -20.2 | cameras | INFERRED |
| Backs of the banks | v +-21.3 | cameras | INFERRED |
| Street front, outer long wall | u -24.1, v 23.6 (lean-to) | D 0:19, corridor 3 m (owner) | INFERRED |
| Roof underside | 9.7 m at the ends, 10.6 m at a ridge that crosses the court at u -3: the slope runs along the hall | A 03:27, D 0:19, D 0:28 | VERIFIED (direction), INFERRED (heights) |
| Bright strip | E1 7.75-8.5, S1 8.6-9.5, oblique wall and S2 8.0-8.8, E2 8.75-9.35 m; none behind the pale bank | A 03:29-03:55 | INFERRED |
| White wall below green ribs | 4.55 m at E1 and the oblique wall, 5.7 m at E2 | A 03:37, 03:55 | INFERRED |
| Portal frames | 4, spanning the hall's length, at v -16.8, -6.6, 0, 9.3 | A 03:27-03:57 with D 0:28 | VERIFIED (count over the floor), INFERRED (planes) |
| S1 | 14 rows, tread 0.729 m, rise 0.455 m, lip v 10.86, stairs at u 2.8, -5.85, 11.75, -14.65, top 6.58 m | every row's ends in A 01:37 and D 0:28 (under a pixel) | INFERRED |
| S2 | 14 rows, tread 0.752, rise 0.456, lip v -10.3, stairs at u -4.65 and 4.7, top 6.23 m, E1 end cut by the oblique wall | A 03:28, 03:31, 03:35 with A 01:37 (0.8 px) | INFERRED |
| E2 | up to 5 rows on a 1.5 m platform, fewer toward the pale bank; tread 0.75, rise 0.45 | A 03:55, A 01:37, B 00:00 | INFERRED |
| Seat spacing | 0.456 m (17 shells between two stairs) | S1's lettering, A 01:37 | INFERRED |
| Seats drawn | 1,385 | the rows and the spacing above | INFERRED, not a capacity |
| Rim | 3.05 m, 1.575 m in from the baseline | regulation | VERIFIED (rule) |
| Backboard | 1.80 x 1.05 m, bottom 2.90 m | regulation | VERIFIED (rule) |
| S2's screen | red wall 0.69 m, upright panes to 1.34 m every 0.53 m, a tier leaning 0.42 m a metre to 1.89 m and to 2.27 m between u -2.7 and 3.5; v -10.2 | A 03:28-03:35, A 01:37 |
| Scorers' desk | u 0.47 to 2.66, 0.82 m high; side table 0.65 m, red box 0.97 m; v -9.4 to -8.8 | A 03:31 | INFERRED |
| Four-sided board | 2.05 x 1.4 m, centre u -0.9 v 0; 5.2 m up on a match day, 7.65 m when the hall is empty | B 00:00; A 01:37 with D 0:28 | INFERRED |
| Lamps | 7 x 4 grid, mouths 8.9 m up | D 0:28, A 02:00 | INFERRED |
| Street door and the way in under E2 | one line at v 10.2; door 1.9 m wide, 2.1 m high; way in 1.4 m wide, 1.95 m high, its mouth between the red column (v 9.3) and S1's end (v 10.86) | the gap in A 03:55; D 0:19 (the door's half of the front) | INFERRED |
| Supporter's eye (B) | S1 row 4 (index 3), u 3.59, eye 1.2 m over the tread | `fit_seat.py` | INFERRED |
| Seat lens (B, 16:9) | yaw 0.89, pitch -0.117 rad, vertical FOV 40.9 deg | same fit, median error 0.95 % of width | INFERRED |

Capacity: not stated, not derived (spec: no fabricated capacity number).
