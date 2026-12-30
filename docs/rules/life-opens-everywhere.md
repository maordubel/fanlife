# LIFE · it opens, on a phone and on a computer, on High (owner, 29.12.2026)

"On the computer the game does not open at all, the loading takes seven minutes and then it sticks on the opening film. On the phone it crashes every time. I want High, a full flow, and nothing taken from the work we did."

**What was found.** Every program of the street carried fourteen copies of the whole light sum, one for each small lamp, in about 146 programs. A computer sent all of them to its compiler in one breath and stopped waiting after six seconds, so the loading ended and the opening film stood still until the rest was built. Every face kept a picture of full floats on the card and a second copy in the page. No check had ever opened LIFE as a computer, and a computer that never opened left no report, because a page the player closes is not a page that was killed.

## The rules

1. **The lamps are one loop** (`rush-render/look/lightLoop.ts`), and a lamp that gives the pixel nothing is passed over. The picture is the same picture. A small lamp of the game never casts a shadow map.
2. **A computer gets its programs by the handful, nearest first**, and its loading ends after `DESK_COMPILE_MS` at the latest. What is not ready waits off the camera and joins when it is (`joinLater`); the film never waits for it.
3. **A computer's first picture goes up in portions too** (`layIn.ts`), behind the loading.
3b. **What people wear goes up in portions too** on a phone: whoever comes into the street is counted before the frame that draws him, and nobody draws the street twice in one frame.
4. **The shapes of a face are half floats and the page keeps no copy** (`look/morphCard.ts`).
5. **Nothing reads the picture back and waits for it while he plays.** What has to be read is asked for now and picked up later (`hood/glassProbe.ts`).
6. **A card taken in the last portions of the loading is waited for behind the loading card** (reports of 29.12.2026), and the gate takes it there too (`hapoel-card-taken-late`).
6b. **The gate opens a computer as well** (`hapoel-computer-opens`): it has to come out of the opening film by itself. Its limits (`DESK`) only go down, like the phone's.
6c. **A phone builds what is in reach first, on an empty card, and only then sends pictures.** The rest of the town is built while he plays, never beside a film. The card is waited for only when something new was built: 591 of the 705 things of the street needed nothing, and it was waited for after every six (report 20261230051938: taken 50 s into the loading, then 25 s of black before the film). The opening film's own set counts the same way.
6d. **In his own street the picture never stands still for something new** (owner, 30.12.2026: "it gets stuck all the time, without a crash"). A person or a wall that is not on the card yet is left out of the picture and steps in when it is ready. Only a cut, a film and a close-up wait. How often it stood, and every picture more than a third of a second late, is in the report after one minute and after five.
7. **A loading that passes a minute says so by itself**, from the owner's own session (`still opening after a minute`), with its steps and its card.

Held by `tests/life-light-loop.test.ts` and `npm run life:phone-gate`. Goes with `life-card-in-portions` and `life-desk-card`.
