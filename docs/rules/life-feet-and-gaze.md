# LIFE: each sole on its own ground, and eyes that meet eyes

Owner, 28.12.2026: "כפות רגליים ומבט" (feet and gaze).

Measured on the shipped bodies before the change: across a kerb one sole hung 16 cm in the air; a walking foot went 18 cm into the stone; the hips fell 16 cm in one frame at a kerb; both feet jumped 7 to 29 cm each time a walk, a run or a carry came round; a father looked 28 degrees over his son's head, the son 33 degrees under his father's eyes.

1. **A body has one height, a sole has its own.** `human/ground.ts` asks for the ground under each ankle and toe, sees a step before the foot is on it, and lets the hips come down only as far as the lower leg needs. `footing.ts` still carries the whole person. On level ground nothing is written, to the last digit.
2. **A step higher than 21 cm under a standing man, 34 cm under a walking one, is an edge.** He keeps to his own level there and does not straddle it.
3. **A stride closes on itself.** Frame 0 of a clip is one frame for the whole body: once one bone shows it is stale, every bone's first key is mended (`human/seams.ts`). A new clip is held by the test.
4. **Who is asked to look at somebody looks at his eyes.** The scene still says only the direction (`gaze`, `lookY`); `human/gaze.ts` finds the face there, up or down. The head does most of it, each eye finishes it from its own place. No scene, act or game passes a height for a look.
5. **People look as people look.** Long while they listen, shorter while they speak, a second or two at a stranger, then away and back. A last picture (`awake`) and the player never look away. Somebody with nothing to look at notices who speaks beside him, then who goes by.
6. **What is directed stays directed.** An act's people (`palm`), a held face, a deliberate look down, a bicycle, shoulders: neither the feet nor the gaze touches them. So does a look with nobody there, and one the scene lifts well over the face (a roof, a lens): it goes where the scene points it. A thing that passes from hand to hand in a talk (`palm` with `pass`) directs the hands alone.
7. **The ground is read once a second for each 2 cm of it** (`keptFloor`), and only for bodies within 14 m. Never a ray per sole per frame.
8. **A slab he can walk on is in the floor map.** The slab before the home's door was drawn and missing from `roomFloors`, so he came out of his house 17 cm into the stone. Every door of a chapter was measured against its picture on 28.12.2026; that one was the only gap.
9. **To see it:** `node scripts/life/pose/bench.mjs <out> kerb step meet` (and `kerb:off` for how it was).

Held by `tests/life-feet-and-gaze.test.ts` and `tests/life-room-floor.test.ts`.
