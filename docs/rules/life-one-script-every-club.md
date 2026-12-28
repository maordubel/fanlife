# LIFE: one script for every club, and Panathinaikos is where it is written

Owner, 28.12.2026: "Work on the two scripts in parallel and make a full game for the two clubs, where the Panathinaikos script has to fit every future club."

1. **Two full games side by side.** Hapoel Tel Aviv keeps its own script (THE WORKER's life). Whatever is built for one is built for the other in the same change, and seen in both.
2. **The shared script names nobody's club.** A line, a mission or a film shared by the clubs says no club, city, ground, rival or player. Those come from the club's own pack, track, map and names, in its own language.
3. **What is Panathinaikos's alone is data of Panathinaikos**: its nights (`story/tracks/panathinaikos.ts`), its archive, its street names. A future club brings its own file of the same shape and gets the same game, with no new code.
4. **A club that opens has every night of its own lived.** A station at the ground says how it is lived (`Station.lived`, `story/lived.ts`): when it asks him and where it ends. The guard walks every pilot's track, so a club cannot open with a night that sends him home before kick-off.

Guard: `tests/life-one-script.test.ts`, `tests/life-club-nights-lived.test.ts`.
