# LIFE: nothing stands in a wall, and every edge is checked (owner, 23.12.2026)

A picture showed a parked car half inside a house. Every detail and every boundary counts.

1. **Every thing has its own place.** A car, a bin, a bicycle, a bench, a kiosk or a stall stands, at its real size and turn, clear of every house, of the plots the played rooms stand on and of the ground's own wall; off the road unless it belongs there; and never through another thing.
2. **The street is laid by the rule, not corrected after.** `lib/life/hood/district/clear.ts` is where a place is found: a step or two aside, or the thing is left out. A new dresser asks it before it puts anything down.
3. **The whole city is checked, not the picture.** `tests/life-street-clear.test.ts` dresses both pilot cities as the game does, in an early and a late year, and holds every car and thing against every wall, road and neighbour. A thing with a new way of being placed joins that test.
4. **Then the picture is read at full size.** Before a frame is shown, its edges are looked at enlarged: what touches a wall, what floats, what is cut, what is a flat colour where a material should be.
5. **People too.** Whoever waits on the street stands on its pavement with his shoulders out of the plaster (`district/level.ts`, held by the same test).
6. **The drawn street's furniture stays in the drawn street.** `hood.ts`, `life.ts` and `era.ts` place by that street's straight edge; in a real city that edge is a wall, a road or thin air. What they add there asks `hood.city` first, and the city brings its own.

7. **A tree was there first.** Every street tree's trunk is laid before anything else is set down, and no café table takes a place with a trunk in its chairs' reach (seen in Athens: a trunk up through a table). Held by `tests/life-street-clear.test.ts` in both cities.
8. **Nothing through a person either.** No scalp through the hair after the game has cut it to him, no shoe through the trousers as the ankle works, no apron tied to the arms. Made by `scripts/life/blender/characters/scalp.mjs` and `apron.mjs`, held by `tests/life-hair-whole.test.ts` on the bodies as the game loads them.
9. **Passers-by walk the pavement.** A walk is the piece of a pavement that starts and ends on it, and a road is only crossed, never followed (`pavementRun`; held by `tests/life-people-on-pavement.test.ts`). A kerb stone stops where the next road's asphalt begins (`kerbFit`).
