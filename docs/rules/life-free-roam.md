# LIFE · free roam: his time is his (owner, 30.12.2026)

"When the player chooses to walk the map, the game must not suddenly throw him, in a film, to the mission and back to the place he gets it. Let him really roam, by the real minutes of the clock, so he feels an open world and GTA. Yes, lead him on gently and cleverly, but let him also miss moments, because he chose the free world and the clock went on."

**How the two games do it.** In GTA a mission waits at its mark and nothing begins until the player comes to it; the time between missions is the game too, and small encounters on the road come once and are gone. In The Sims the clock never stops for anybody: a call or a note says something is on, and whoever does not come has missed it, and life goes on. LIFE does both.

1. **He walks off, and the street is his.** Once he has gone 22 metres by his own hand he is roaming (`lib/life/hood/roam.ts`). No film of hours going by plays over him, nobody is sent after him, and nothing moves him. Whoever walks is never cut, wherever he is.
2. **It goes on where it goes on.** The hours before a scene go by when he stands still beside whoever has it, at his own door or in his room; when he speaks to them; or when he asks ("Let the hours go by", on the objective). Standing at a window in another street is not waiting.
3. **The clock always runs.** Ten real minutes are almost seven hours of his day. The light, the people and the night change around him. A night spent in the street is a night: the new day begins where he stands.
4. **He can miss.** After ten real minutes of roaming, a small thing a person had for him is gone once its hour has passed. One quiet line says so and nobody scolds him. A chapter, his club's nights, a year's own chapter and a matchday's scenes are never lost: they wait for their next day.
5. **Led, never pushed.** Whoever covers new ground gets three quiet words in ten minutes: where and when (2.5 min), the way (5 min), that it will not wait, or how a day is moved on (8 min). Whoever goes round in circles, few new squares in forty seconds of walking, is lost: he gets the way on the ground and the first tip at once. Tips can be turned off.
6. **People still come.** To a man who has stood still for fourteen seconds somebody may walk over. To a man who walks, never; if he walks off while they are on their way they let him go and keep it for him.
7. **A child's long road is cut only toward where it leads.** A boy who goes the other way to look at the town is left to look.

Amends `life-a-day-is-a-day` (point 5: walking about no longer brings the hour), `life-guidance` (the tips of a man who roams), `life-they-come-themselves` and `life-near-home` (the child's cut). A way with a clock he said yes to is failed by `life-missed-it-and-retry` as before.

## Through his eyes (owner, 30.12.2026)

"It is out of control, very hard to steer, and the hands are not our hero's hands."

1. **The look is the player's own.** A drag, the mouse, the arrow keys or a pad's right stick turn it, and nothing else spins it. The body stands under the look.
2. **The stick is read against the look at every step.** Up is where he looks, sideways is a step to the side. With one thumb a push to the side also turns him, gently.
3. **The hands are his body's.** There is no second pair: his own arms, skin, sleeves, trousers and shoes. They hang when he stands and come into the foot of the picture as he goes. His head is off the lens and still throws its shadow.
4. **A move, not a cut.** In and out is one short glide (0.45 s) through his shoulder, and coming out the street's lens looks where he looked.
5. **No fisheye, no sway.** The lens is as wide as the glass allows. The step is a centimetre, and none with reduced motion.
6. **A talk, a film, a ride and a game are seen from outside him,** and his eyes open again after.

Held by `tests/life-free-roam.test.ts` and `tests/life-eyes.test.ts`.
