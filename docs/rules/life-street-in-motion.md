# LIFE — a street in motion (28.12.2026)

The owner (28.12.2026) asked for the polish of the picture in eight areas: hard-surface modelling, inverse kinematics,
procedural architecture, traffic simulation, dynamic lights, fracture, motion blur and a perfect game HUD. What the next
round may not undo:

1. **A car is driven, never moved.** `lib/life/rush/traffic.ts` drives every car within `DRIVEN` metres: it keeps its
   distance, slows for a corner, brakes for whoever stands in the road, gives way at a crossing and turns into the next
   street at the end of its own. In front of him no car appears, disappears or changes direction in one step
   (`tests/life-traffic.test.ts`, three minutes of both cities). The hard rule that no car goes through a body stays in `sim.ts`.
2. **What a car does is seen on it**: brake lamps by day and by night, the nose down as it brakes, and after dark its beams
   on the road (`look/beams.ts`). Light on the road is painted in one draw. A real lamp is never added to the scene for it
   (`lightKeeper.ts`), and none of it is yellow (life-light-no-yellow).
3. **Glass breaks as glass** (`look/shatter.ts`): one shape, one draw, shards that fall for themselves and lie still. It is
   used where the story breaks something. Nothing breaks for show.
4. **Motion blur is the rim's, never his.** The middle of the picture, where he is, stays sharp; a cut, a film and a talk
   have none; with reduced motion there is none; standing still it costs nothing.
5. **The HUD steps back while he walks** and is whole again the moment he stops, touches it, or somebody is near. On an
   upright phone the street rides up a little so his feet stand clear of the buttons. Every button has its name under it.

**The street has its own clock** (`rush/sim.ts → streetT`, 30.12.2026). While he talks and while a film plays his own time stands
still, and the street's does not: a man froze in the middle of a step behind the two who spoke. Nobody passes at his elbow
in a picture that is of him alone (`rush-render/lens.ts → inTheLens`), and a hand on its way to a small boy's shoulder is
looked at from his side, so that a sleeve never covers his face.
