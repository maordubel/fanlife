## LIFE: a game takes its people from the cast, never its own (25.12.2026)

Owner, 25.12.2026, in meaning: the characters are being tightened in another chat at the same time; what matters is that a game always pulls the newest version of a character, and that no game is adjusted by hand to one character. The same evening, of pictures with twisted hands and things held in the air: look at the details that matter, how could you approve that.

1. **One question, one answer.** `lookOf(id)` in `lib/life/rush-render/stage.ts` says who wears what: the street, the talks, the films and every game ask it. A game never names a look file, a hair, a colour of skin or a shirt of its own.
2. **A game writes a pose, never a body.** It says where he stands, where he looks and what his hand is on. How a body gets there (arms, back, knees, palm) is the engine's (`human/*`), the same for everybody, so a new body needs no change in a game.
3. **What a hand reaches for goes into the palm.** A reach is the middle of the palm, not the wrist (`Pose.palm`); a hand on a table, a counter or a set is laid flat (`flat`). What is carried is drawn at the hands as they came out, not at numbers beside them.
4. **The body decides which hand.** `acts3d/handed.ts` gives each point to the hand on its side; arms never cross the chest to reach what the other hand is nearer to.
5. **Whoever an act puts on a step stands on it.** The stage takes the height the act wrote (the players behind the wall of "the ball back" stood on the ground behind it, and nobody saw them).
6. **The baked crowd is the cast too.** The far crowd, the walkers and the near bodies are baked from `public/life/assets/cast`. `scripts/life/blender/games/stamp.mjs` writes down from which bytes; `tests/life-games-one-cast.test.ts` is red when a body changed and the crowd was not baked again.
7. **A held thing lies in the hollow of the fist, and an empty hand hangs open.** The engine closes the fingers round what the act says he holds (`W.grasp`); a hand that holds nothing any more has no reach and no grip.
8. **The last picture is a picture.** The faces in it are turned to the lens and awake, no cue, ring or arrow is drawn in it, and the lens never stands behind a wall or behind the hero (`film.ts`, `tests/life-faces-in-picture.test.ts`).
9. **Light is said anew every frame.** An act raises the street's lamps for its own picture; what it raised is gone on the next frame. (They went on rising until a red burned orange.) Whoever stands in the dark and matters to the game has a lamp.
10. **She is a woman in every year.** Whoever the words call "she" is one (`lookOf('her')`), whatever the street's neighbour is that year; the mother has legs under her skirt in every baked crowd.
11. **Nobody approves from the code.** A game is judged from pictures taken on a phone's screen in its real place, age and hour: the whole picture first (does it say where he is and what to do), then every hand close up, then everything that is held. One twisted hand or one thing in the air, and it is not approved and not sent.

Proof: `tests/life-faces-in-picture.test.ts` looks at every last picture, and `tests/life-hands-reach.test.ts` plays every act on a man and on a boy and measures palms, crossings and laps.
