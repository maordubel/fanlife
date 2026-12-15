# LIFE · one camera everywhere he walks (15.12.2026)

The owner, 15.12.2026: "you still haven't made one camera, identical on every screen. The camera at home is unbearable; I want one picture, one movement, one control" and "the game should look like GTA".

1. **One rig** (`lib/life/hood/places/frame.ts → chaseRig`): low and close behind him over his right shoulder, looking a few metres past him; it widens and drops back as he runs. The same rig, distance, height, lens and lag in the street, the flat, the school, the shops, the places and the ground, set on the floor he stands on.
2. **A room is not filmed by a lens of its own.** Its ceiling comes off and its walls come down (the dressers' `cut`), and the same rig looks in over them. The flat's home block above its ceiling is cut away by one clipping plane while he is inside (always one plane, so nothing recompiles at the door); what lies between the lens and the flat is cut by the near plane.
3. **The picture moves only because he does.** No corner lenses, no spring arm, no turn by itself toward a thing, no clamps. Only something solid outside the room he is in, standing between the lens and him, brings the lens in (the street's own rule); the cutaway and the room's furniture never do.
4. Supersedes rule life-interior-frame (the spring arm and the soft turn) and the lens part of life-one-lens-at-home. Locked by `tests/life-hood-frame.test.ts` and `tests/life-hood-one-lens.test.ts`; proved in the browser by `scripts/qa/life-camera-qa.mjs`.
