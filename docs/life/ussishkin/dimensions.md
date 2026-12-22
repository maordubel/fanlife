# Ussishkin 2003-2005 · dimension estimates

Nothing here is a measurement of the building. Every number is an estimate from the references, held to one scale
hypothesis: the court is 28 x 15 m (spec section 8). Source of truth in code: `lib/life/hood/places/hall.ts`
(`HALL_SHELL`, `HALL_STANDS`, `HALL_FIXTURES`, `SEAT`, `SEAT_VIEW`); Blender reads the same numbers through
`scripts/life/blender/ussishkin/plan.json`. Frame: u along the court (E2 -, E1 +), v across (S2 -, S1 +).

| Quantity | Estimate | How | Status |
|---|---|---|---|
| Court | 28 x 15 m | scale hypothesis; the B fit closes on it (1.71 % median) | INFERRED |
| Inside, E2 wall to E1 wall | 37.3 m (u -20.5 .. 16.8) | E2 rows behind the baseline (A 03:55, C 02:00), E1 wall ~2.8 m behind the baseline (A 03:39) | INFERRED |
| Gable (outer E2 face incl. corridor) | u -23.5 | corridor 3 m (owner memory) | INFERRED |
| Inside, S2 back to S1 back | 35.2 m (v +-17.6) | rows x tread from the lip | INFERRED |
| Outer wall | v +-20 | pale wall beyond the upper wall (A 00:17 section) | INFERRED |
| Pale wall / green skirt / upper wall top | 5.0 / 6.6 / 8.4 m | A 00:15-00:18 proportions against the door height (~2.4 m) | INFERRED |
| Clerestory band | 6.7 - 7.6 m | A 00:45, 03:45 against S1's back row | INFERRED |
| Ridge | 10.2 m | A 01:35, 03:47 roof slope | INFERRED |
| Portal frames | 8, every 5.33 m | count in the panorama, A 03:27-03:57 | INFERRED |
| S1 | 14 rows, tread 0.607 m, rise 0.42 m, lip at v 9.1, top 5.88 m | A 01:35 and 03:47 relative heights; B fit | INFERRED |
| S2 | 13 rows, tread 0.60 m, rise 0.26 m (0.40 above the cross-aisle after row 5), lip at v -8.9 | A 03:29-03:33, C 15:00 | INFERRED |
| E2 | 6 rows, tread 0.75 m, rise 0.36 m, lip at u -16, way in 1.9 m wide under it | A 03:55, C 02:00; owner | INFERRED |
| Rim | 3.05 m, 1.575 m in from the baseline | regulation | VERIFIED (rule) |
| Backboard | 1.80 x 1.05 m, bottom 2.90 m | regulation | VERIFIED (rule) |
| Courtside screen (S2) | 1.05 m high, 1.6 m panels, v -8.86 | C 13:00, 14:00 | INFERRED |
| Lamps | 7 x 4 grid, 1.8 m drop under the roof | A 02:00, C 20:30 | INFERRED |
| Supporter's eye (B) | S1 row 3 (index 2), u 4.0, eye 1.2 m over the tread (2.46 m over the floor) | least-squares fit, `fit_seat.py` | INFERRED |
| Seat lens (B, 16:9) | yaw 0.775 rad, pitch -0.095 rad, vertical FOV 43.8 deg | same fit, median error 1.71 % of width | INFERRED |

Capacity: not stated, not derived (spec: no fabricated capacity number).
