# LIFE: every body moves like a person, near and far

Owner, 24.12.2026, with two pictures of tangled hands: heroes, characters and the people in the background never get such glitches. The method is his skill `fanlife-human-motion`: clips are the base, code corrects over them.

- **A body is measured, not guessed.** `human/anatomy.ts` reads trunk, thighs, palm and skirt from the body itself, once a file. A hand on a hip, crossed arms or a clasp is a pose on that surface (`human/holds.ts`), for every build, never a number tuned on one man.
- **An arm is laid whole** (`human/rig.ts`, `human/arms.ts`): shoulder, elbow, forearm roll and wrist inside human limits; out of the trunk, the thighs and the other hand; no joint turns faster than a joint turns (`PACE`), so two poses always have a way between them.
- **Feet are places on the ground** (`human/stance.ts`): who stands does not slide, who turns takes a step. The player's legs go by the ground he covered after walls and people, not by the pace he asked for (`stage.ts` `gaitSp`).
- **The first frame of a clip is checked at load** (`human/seams.ts`). 28 of the kit's 36 clips were exported with frame 0 in another pose, so everybody twitched once a loop. A new clip goes through the same function.
- **Cloth bends with what is in it** (`human/cloth.ts`): sleeves, the shirt inside a jacket, a skirt's waist under the top, its lap when she sits and its stride when she walks. A garment smoothed alone lets the layer under it through: the layer under takes the weights of the one above.
- **No piece of a body is missing.** `human/shins.ts` fills the leg between the sock and the hem where a dressed body was exported with the mask of long trousers (six files, the mother among them). A band or a watch is measured on the wrist that wears it (`human/accessories.ts`).
- **The background is the same people.** Whatever is baked from a clip (`look/crowd.ts`, `look/standPeople.ts`, and the terraces, pitch and films that use them) calls `settle` before it is skinned.
- **The bodies go to who is in the picture** (`human/human.ts` `update`). A phone affords eight whole bodies; they are given first to the people the lens holds, then to who stands near it unseen, and the next four in the picture wear the light body (`LIGHT_MORE`). Ordered by distance alone, seven people behind the camera at the stadium gate left the two in front of the boy as figures of a hundred triangles.
- **Look at it.** `npm run life:pose-bench -- <out> [pose ...]` draws all nine bodies in any pose, gesture or baked supporter; `--view hands`, `--yaw`, `--set canon`. A change to bodies, clips or clothes is looked at there before it ships.

Held by `tests/life-body-and-hands.test.ts`: the real troupe on the real files, every pose on every body, measured frame by frame.
