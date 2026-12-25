# Ussishkin 2003-2005 · evidence manifest

Spec: designer handoff of 16.12.2026 (`USSISHKIN_LIFE_RECONSTRUCTION`, held by the owner, not in the repo).
References: A = XbKrhAbeIAw (4:36, empty hall, exterior), B = 8KaNSffDz4o (0:40, the supporter's seat, 2005),
C = Yh0ErlX7w6M (20:44, Hapoel v. BC Kyiv, 2003/04). Frames were taken at native resolution into a scratch folder
and are **not** in the repository (reference only, not licensed). D = jRIBFHcyS-E (1:41, a 2020 film trailer with the
hall in 2004-05: the street corner at 0:19, the corridor at 0:21, S1 whole at 0:28) was inspected in the second round,
23.12.2026.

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
| Not a rectangle: a long oblique wall between E1 and the pale bank, E2's wall bending in | A 03:27-03:37 inside, A 00:07-00:10 outside | VERIFIED | `HALL_SHELL.cut`, `e2In`, `e2Out` |
| Roof ridge across the court, slope along the hall; the long flank shows the bend | D 0:19, D 0:28, A 00:17 | VERIFIED | `ridgeU`, `roof_y(u)` |
| Four red portal frames spanning the length, columns tapering to the knee, dark red purlins, pale roof sheets | A 03:27-03:57, D 0:28 | VERIFIED | `HALL_SHELL.frames`, `geometry.py frames()` |
| Green ribbed top, row of small panes, pale lean-to roof, green fascia, beige bays | D 0:19, A 00:14-00:18 | VERIFIED | `exterior()`, `HALL_SHELL.lean` |
| Billboard on struts, blue sign, recessed red doors in the deep bank's half of the front | D 0:19, A 00:14-00:17 | VERIFIED (shape and place) | billboard and sign faces are the skin's: the club's letters, the hall's name |
| White board over four posters, red doors on the long flank | D 0:19 | VERIFIED | blank planes |
| Two tiers of boards round the obtuse river corner | A 00:07-00:10 | VERIFIED (places) | blank planes |
| Demolition fence, rubble, exposed terraces | A 00:19-00:26, 00:35 | EXCLUDED | not modelled |
| E1's outside, roof from above | none | UNKNOWN | plain provisional geometry |
| White below, green ribs above, a bright strip under the roof: small framed panes at E1, some of them grey | A 03:35-03:41 | VERIFIED | `strip`, `walls()` |
| No daylight behind the pale bank; a red band over its top row | A 03:29-03:31 | VERIFIED | `walls()`, `frames()` |
| Red and dark cloths over E2's strip, the long board of old banners on its white wall | A 03:27, 03:55, B 00:00 | VERIFIED (planes) | `boardWall`; the words are the skin's |
| E1 thing by thing: double white door, big red panel, two panels above it, blue doors, scoreboard, flags, long banner, ladder, tubes | A 03:37-03:43 | VERIFIED (planes) | `e1_wall()` and the skin |
| Bell lamps on rods, loudspeakers | D 0:28, A 02:00 | VERIFIED (type), INFERRED (grid) | `HALL_FIXTURES.lamps` |
| Corridor behind E2 with kiosk (S2 side) and toilets (S1 side), ways in under E2 | owner, 17.12.2026; D 0:21-0:26 (its look) | INFERRED (its place) | `hallPlan` |

## Seating and courtside

| Component | Reference | Status | Built as |
|---|---|---|---|
| S1: 14 rows, red and grey shells in a checkerboard, the club's name in blue shells, seat by seat | A 01:37, D 0:28, D 0:30 | VERIFIED | `HALL_STANDS near`, `S1_LETTERS`, `hallSeats.ts` (letters in Hapoel's skin only) |
| S2: 14 even rows with nothing standing among them, pale shells, a dark block between the stairs, two red and white stairs | A 03:28, 03:31, 03:35 solved together, B 00:00; owner 25.12.2026 | VERIFIED | `HALL_STANDS far` |
| E2: red rows on a platform, fewer toward the pale bank | A 03:55, A 01:37, B 00:00 | VERIFIED (look), INFERRED (each row's end) | `HALL_STANDS end-w` |
| E1: no seats | A 03:37-03:41 | VERIFIED | none |
| Broad red parapets up the banks' slanting ends | A 03:27, 03:41, 03:51 | VERIFIED | `terraces()` |
| One perspex screen before S2, shielding the players' bench: a red wall, upright panes, a tier leaning to the court, taller in the middle | A 01:37, 03:28-03:35, B 00:00; owner 25.12.2026 | VERIFIED; the left stair's opening is the game's (it was shut) | `s2_front()` |
| The scorers' long red desk, a lower table and a red box; the boards on red legs; a short bench of red shells on a blue printed base | A 03:28-03:35 | VERIFIED (the bench was half across the stair, moved clear) | `s2_front()`, skin |
| A banner tied to the perspex behind the scorers on a match night | B 00:00 | VERIFIED | `HUNG_ADS`, match only |
| The two teams' benches, the table's instruments, the ball rack | B 00:00 (people seated there) | INFERRED | skin |
| Advertisements' places: E2's boards, S2's boards, E1's panels, the oblique wall, four squares and the strips on the floor | A 03:27-03:57, A 01:37, B 00:00 | VERIFIED (places); the art is FAN LIFE's | `hallAds.ts` |
| S1's low white boards with the club's own words | A 03:45-03:51 | VERIFIED | skin, Hapoel only; other clubs their letters |
| E2's four tall boards, blue and pale in turn | A 03:55, A 01:37 | VERIFIED (planes) | skin, FAN LIFE's posters |
| Glass partition up S1's middle stair; the players' corner by E1 with its curtain and handrails | A 03:43-03:53, D 0:30 | VERIFIED | `s1_front()` |
| Bench shelter, red frame, angled glass, white chairs | C 05:30 | read again 25.12.2026: it is the perspex screen itself | `s2_front()` |
| E1's basket on red arms over a padded post; E2's on white arms off the column | A 03:39-03:41; A 01:37, 03:55 | VERIFIED | `baskets()`, traced separately |
| Four-sided board over the centre, low on a match day and wound up when empty | B 00:00, C 20:30; A 01:37, D 0:28; owner 17.12 | VERIFIED (both heights) | `scoreboard.match / idle` |
| Strings of little red and white shirts: S1's front, E2's end, under the pale bank's frame; S1's lower and slantwise on a match day | A 01:37, 03:28-03:31, D 0:28; B 00:00 | VERIFIED | `pennants`, `pennantMatch` |
| Two long white cloths under the middle frame | D 0:28, B 00:00 | VERIFIED | `cloths` |
| The lobby under the stand, between E2's end and S2: doorway to the court, hamburger counter, a second way to the corridor | owner 25.12.2026, from memory ("this is really the main door in the original picture, but make adjustments") | OWNER; its sizes INFERRED | `HALL_LOBBY`, `lobby()`, `kiosk()` |
| The toilets, two doors in the corridor's inner wall | owner 25.12.2026 | OWNER | `hallBowl.ts` |
| S1's low boards change their advertisements | owner 25.12.2026 (ours, not a period fact) | FAN LIFE | `outdoorPrint.ts hangTurning` |

## Court and skin

2003/04 (C) is the base matchday skin: warm varnished maple, white lines, red keys, FIBA trapezoid key and 6.25 m arc
(pre-2010 rules). The court's 28 x 15 m is the regulation size used as a scale hypothesis (spec section 8), held by
the B fit. 2005 (B) skin is not built. No sponsor mark of the era is reproduced: boards are blank neutral panels, and
the club's own name/monogram appears only through the skin.
