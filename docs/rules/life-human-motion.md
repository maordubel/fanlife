# LIFE · people who move like people (17.12.2026)

**Owner, 17.12.2026:** bring the characters close to GTA and Red Dead Redemption: weight, body language, walking, expression.

- LIFE's people move on captured motion: LIFE's own CMU stride and keyframed clips (`clips.glb`), plus Quaternius' **Universal Animation Library** (Standard, CC0) retargeted onto LIFE's skeleton by `scripts/life/assets/ual-retarget.mjs` (`clips/ual.glb`, provenance in `clips/ual.json`). The retarget matches every bone by direction from the source's T-pose; the head follows the source's turn from rest; the pelvis keeps height and bob, never travel.
- The library loads after the body and is **never waited for**: a person walks LIFE's own stride until his own walk arrives.
- Each person carries himself (`human/motion.ts`): his walk (casual, formal or LIFE's), his run, his idle, his lean, chest, chin and the swing of his hips, from his temperament (castWear), his body (the old shorten and stoop, the young jog) and, for the family, the script. The street's people are varied the same way. The player keeps his own.
- A person talking talks with his hands when nothing else has them; seated, he takes the seated talk.
- The phone's download stays under 7 MB with the library included (`tests/life-hood-people.test.ts`).
