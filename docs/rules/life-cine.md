# LIFE: the big nights are staged films (owner, 8.12.2026)

The owner: "If the screenplay says the father takes him to the ground on his shoulders, the visual experience is: the boy on the father's shoulders, he enters the stand, he sees a match, he sees a GOAL, and you see the celebrations. A real experience."

- The screenplay's big nights are CINE films (`lib/life/hood/cine/`): data only (shots with eased camera keys, actors with paths and gestures, the match clock, the crowd's mood, sound cues, lines). The picture is `lib/life/rush-render/cine/` in its own canvas; the street's stage draws nothing while one plays.
- The people are the life's own: the same skinned bodies and looks as the street, at the age the chapter is lived (`CINE_AGE` = the mission's age; Dad is `DAD_GAP` older). A boy under `RIDE_UNDER` is carried on the shoulders where the screenplay says so; never older.
- A goal, a date and a score come only from the Fitter's READY archive night (`cine/night.ts`). READY without our goal: no goal is shown (the whistle). Not READY: a goal with no scoreline and no date. A future night (the last away day) prints nothing and names no ground.
- The players are anonymous: no face, no name, no number. Theirs wear a plain change kit, never a rival's colour. Flares only where the club's terraces and the era allow (`FLARES_FROM`).
- Every film is skippable after its first second, captions are always on, and with reduced motion it is its stills (one held frame a shot, with its line).
- Phone budget while a film plays: under 500 draw calls and 600k triangles; measured per film on `/qa/life-cine` and recorded in `cine/budget.ts`, held by `tests/life-cine.test.ts`.
