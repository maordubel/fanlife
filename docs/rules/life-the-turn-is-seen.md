# A turn is seen before it is asked about

**The owner (27.12.2026, his words, translated):** "There is no direct link between pressing a choice and an act that happens in the game. No sync, no continuous and correct chronological order, no direct link between the story, the game and the picture." And: "All along the game visual links are needed that make the story stronger, straight from the engine, in the same screen, without leaving the flow."

What it means in the code:

- The turn of a mission (`complication`) is something that happens in front of him. `lib/life/hood/turns.ts` holds it as a live scene on the very pavement he stands on: a bigger boy takes the ball and goes left, the crossing is jammed and the roar comes over the roofs, the coins are counted twice.
- Each line is said over the thing it names. A line with nothing on the screen behind it is cut or rewritten.
- The answers come only after it, and the lines are not said again (`TalkNode.told`).
- Five to eight seconds, one lens that never cuts, a tap goes on. With reduced motion: held pictures.
- Where there is no ground for it (a doorway, a room with no scene of its own yet) the turn is told and asked as before. A turn is never lost for want of a picture.
- The scene never answers for him: nothing in it shows how it will end.

- **What the match asks him is seen too.** The question of a held night (`lived.turn`) happens on the step he stands on, beside whoever the night says is with him: the last kick and a friend with his back to it, a word that travels along the step and stops at him, a tall man between Dad and the grass. `lib/life/hood/stand-turns.ts`; one lens from behind them, by the barrier, never across the stand. No face, arm or roar in it tells how it goes. Each answer has its act in `answers.ts` as in the street.
- **A question that belongs in the ground is asked in the ground.** `her-seat` asked whose place it was while they were still in the street; now it is a night like the others (`lived`), with a match on the grass and the neighbour at his shoulder.

- **The one who is said to say it, says it.** A line of a turn's scene is told or spoken as it is staged (`speech/staged*.ts` through `beatSaid`): the commentary is nobody's bubble, Dad's line is Dad's, and what is only told has no face beside it.
- **An answer keeps everybody it is about in the picture** to its last frame. Whoever joins comes in from the lens's side of the street and stops with their face to it; nobody walks through the lens.

- **It is played in the open.** Out in the street a scene is given a place only where the lens, everybody in it and the air between them are clear for the whole turn and each of its answers (`film.ts → filmSees`, `turns.ts → turnRoom`); with no such place within three steps it is told. A scene that belongs on the grass is played on the grass, on its own floor, and he himself stays at the rail (`turn-lost`).
- **Nothing jumps as it opens.** A film that grows out of the game's picture takes the street's framing with it and lets it go on the way; the blur of a run ends where the film begins.

A new turn is a row in `TURN_FILMS` and its shots. People who are not kept by the street are called by name (`stage.ts → summon`).

Guard: `tests/life-turn-seen.test.ts`, `tests/life-turn-open.test.ts`, `tests/life-match-asks.test.ts`.
