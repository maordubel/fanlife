# Ussishkin 2003-2005 · evidence manifest

Spec: designer handoff of 16.12.2026 (`USSISHKIN_LIFE_RECONSTRUCTION`, held by the owner, not in the repo).
References: A = XbKrhAbeIAw (4:36, empty hall, exterior), B = 8KaNSffDz4o (0:40, the supporter's seat, 2005),
C = Yh0ErlX7w6M (20:44, Hapoel v. BC Kyiv, 2003/04). Frames were taken at native resolution into a scratch folder
and are **not** in the repository (reference only, not licensed). The fourth video (jRIBFHcyS-E) was not supplied
and was **not** inspected.

Labels (working, not historic names): **E1** the solid-wall basket end (the big red panel in A), **E2** the shallow
seated end, **S1** the deep red/blue bank, **S2** the pale bank with dark blocks.
Bowl frame used everywhere (`lib/life/hood/places/hall.ts`): u along the court (E2 -, E1 +), v across
(S2 -, S1 +), y up, metres, centre circle at 0,0.

Status: **VERIFIED** = visible in a reference frame; **INFERRED** = from two or more views or from a fit;
**UNKNOWN** = provisional geometry, no reference.

## Handedness (corrects an earlier label)

| Evidence | What it shows |
|---|---|
| A 03:27-03:57 | the panorama pans right: E2 -> S2 -> E1 -> S1 -> E2 |
| A 01:35 | shot from the pale bank (S2), glass screen in the foreground, looking at the red/blue bank (S1); E2's shallow seats on the right |
| B 00:00 | shot from inside S1, across at S2's pale seats, E2's basket on the left |

**INFERRED (three views agree):** standing at E2 and looking down the court toward E1, S2 is on the left (-v) and
S1 on the right (+v). The previous build had S1 on the left. The owner's left/right description of the hall was
kept; only which bank carries which label moved. **Owner confirmed, 22.12.2026:** from the entrance facing in, the pale
bank is on the left (rule life-ussishkin-handedness; `tests/life-ussishkin-orientation.test.ts`).

## Building

| Component | Reference | Status | Built as |
|---|---|---|---|
| Rectangular low hall, pale lower wall, green sloped skirt, green ribbed upper wall, thin high window row | A 00:15-00:18 | VERIFIED | `geometry.py exterior()`, `HALL_SHELL.pale/skirt/upper` |
| Large billboard over the entrance, red double doors, blue horizontal sign | A 00:14, 00:17 | VERIFIED (shape) | billboard frame + blank face; sign is a blank blue plane (no slogan) |
| Red secondary doors and poster frames on the long flank | A 00:15-00:18 | VERIFIED | +v flank (behind S1). Which flank: INFERRED from the gable/entrance side |
| Large ad panels across a long upper wall | A 00:08-00:10 | VERIFIED panels, UNKNOWN flank | frames only on the -v flank |
| Demolition fence, rubble, exposed terraces | A 00:19-00:26, 00:35 | EXCLUDED | not modelled |
| E1 elevation, roof plan, rear facade, entrance count | none | UNKNOWN | neutral provisional geometry |
| Red steel portal frames, darker purlins, pale roof underside, low two-slope roof | A 00:45-00:50, 03:27-03:57 | VERIFIED (look), INFERRED (spacing: 8 frames over 37.3 m) | `HALL_SHELL.frames`, roof at 8.4 -> 10.2 |
| Clerestory: continuous bright band right under the roof | A 00:45, 03:45-03:51 | VERIFIED | `clerestory: [6.7, 7.6]` on all four walls |
| End walls white below, green ribbed above, red posts | A 03:33-03:41, 03:55 | VERIFIED | `white: 5.1` |
| Suspended individual lamps, dark structure round them | A 02:00, C 20:30 | VERIFIED (type), INFERRED (grid 7 x 4) | `HALL_FIXTURES.lamps` |
| Corridor behind E2 with kiosk (S2 side) and toilets (S1 side), way in under E2 | owner, 17.12.2026 | INFERRED (owner memory, no frame) | `hallPlan` corridor/kiosk/toilets, E2 tunnel |

## Seating and courtside

| Component | Reference | Status | Built as |
|---|---|---|---|
| S1: deep bank, red shells with blue running through in diagonals, dark stair aisles, steep rise | A 00:45-00:50, 03:45-03:51, A 01:35 | VERIFIED (look), INFERRED (14 rows, rise 0.42) | `HALL_STANDS near` |
| S2: pale shells with a dark block, red low front wall, red stair edges, a cross-aisle | A 03:29-03:33, B 00:00, C 15:00 | VERIFIED (look), INFERRED (13 rows, landing after 5) | `HALL_STANDS far` |
| S2 stops short of E1, the corner beyond is white wall | A 03:33-03:37 | VERIFIED | `far.u1 = 11.0` |
| E2: shallow red rows behind the basket | A 03:55-03:57, C 02:00, 03:00 | VERIFIED (look), INFERRED (6 rows) | `HALL_STANDS end-w` |
| E1: no seats, solid wall with panels and flags | A 03:37-03:41, C 17:30 | VERIFIED | none |
| Broad red diagonal at each bank end | A 03:27, 03:41, 03:51 | VERIFIED | steel atlas |
| Transparent divided courtside screen in front of S2 | C 13:00, 14:00, 16:30, 20:30 | VERIFIED | `screenS2`, 1.6 m panels |
| S1 low boards; E2 alternating boards | A 03:45-03:51, 03:55 | VERIFIED (planes) | neutral panels; club words only in the Hapoel skin |
| Bench shelter, red frame, angled glass, white chairs | C 05:30 | VERIFIED | skin (hallBowl) |
| Backboards: E1 off the wall on a post and arms; E2 hung from the roof steel | A 03:37-03:41, C 06:30, 12:30 | VERIFIED E1, INFERRED E2 mount | traced separately, not mirrored |
| Shot clocks above the boards; square clock over the centre | C 02:00, owner 17.12 | VERIFIED (presence), UNKNOWN (mounts) | `clock`, `boardE1` |
| Red-digit scoreboard hung over S2's front, toward E2 | B 00:00 (centre ~ px 1468,115, 245 px wide) | INFERRED: solved back through the seat lens for a 3.6 m board -> u -5.2, v -8.9, y 6.8 | `boardB`; test holds it in the seat frame |
| Red/white pennants near the roof line along both banks | A 03:45-03:53, B 00:00 | VERIFIED | skin, matchday only |

## Court and skin

2003/04 (C) is the base matchday skin: warm varnished maple, white lines, red keys, FIBA trapezoid key and 6.25 m arc
(pre-2010 rules). The court's 28 x 15 m is the regulation size used as a scale hypothesis (spec section 8), held by
the B fit. 2005 (B) skin is not built. No sponsor mark of the era is reproduced: boards are blank neutral panels, and
the club's own name/monogram appears only through the skin.
