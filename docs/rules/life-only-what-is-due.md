# LIFE · only what is about to be seen is in memory (owner, 30.12.2026)

"As usual, it crashes. One solution, strong, stable and reliable." And: "Load characters only at the moments they are due to appear, not in advance; many come only in the 2010s, and it is a pity they should take memory in 1994."

**What was found.** Before his first picture a phone built 183 programs and the picture used 58 of them; it read every kind of thing of the whole town, dressed people he had not come near, held 210,000 window and balcony pieces for walls he could not make out, and sent every shape of every face to the card twice, once in a form no program reads. Almost every report of a card taken away says 150 to 210 programs.

## The rules

1. **A program is built when its thing is about to be seen** (`rush-render/look/programs.ts`): in the picture, within 14 metres, or behind a door he is at. Over `PROGRAMS.most` the ones nobody has been near for a while are given back. A new material needs nothing: it is met, held and built by itself. A person is never half a person: his programs are built together.
2. **A person's body, face and clothes are read when he is about to come in** (`human/human.ts` `DUE`), or when a film or a talk asks whether he is ready. Who has gone far gives them back, and another year takes them all off. The hero and his father are the only ones read before the opening. Nobody is preloaded because he exists: a man of 2012 costs nothing in 1994.
3. **A thing's file is read on the way to the nearest of its kind** (`look/due.ts`), always from farther than it is drawn. A small thing in a room is asked for later than a wardrobe (`props.ts` `wakeOf`).
4. **A phone reads four models at a time** (`packed.ts` `AT_ONCE`), people first.
5. **What can be worked out again is not held**: a wall of the town makes its pieces when he comes near it and drops them when he leaves (`cityKit.ts`).
6. **The shapes of a face live once in the page, in half floats, and are never sent as points** (`look/morphCard.ts` `packShapes`).
7. **Nothing of this lowers the picture.** What he sees is the High picture; the saving is all in what he does not see.
8. **Over the ceiling, near means seen**: only what the lens shows, what stands round him and what is behind his door keep their programs; what is merely in the same street gives back. The hidden sets of the acts are no room behind a door: they are built when an act is asked of him.
9. **Nothing is drawn on first use** (`stage.ts` `lastLook`): right before every picture of a phone, what the card does not hold goes up a portion, and the rest steps out of that one picture. Whoever adds a new thing owes nothing; there is no way round it. Somebody who is in the picture already never steps out of it in parts: what he puts on goes up first, and the walls wait.
10. The gate counts the programs the card holds (`life-phone-limits.mjs` `built`). The limit only goes down.
11. **His picture in a glass is a picture too**: whatever draws the street outside its own frame (`heroPhoto`) passes `lastLook` first. It sends him alone: a round of the whole street made for one picture sent 34 MB in that frame. His rooms are a case of the gate (`panathinaikos-rooms`: the phone was closed on opening the wardrobe, 30.12.2026).
12. **A part of the game that did not arrive is asked for again** (`hood/fetched.ts`), three times over six seconds, before he is shown an error; and a failure is reported by its name (`failWhy`).
13. **A computer whose card sits inside its processor is kept like a phone** (`onSmallDesk`): it builds only what is about to be seen, and its pictures stop at `CARD.deskShared`, the farthest giving first. It has no memory of its own (Intel UHD 600, 31.12.2026: over a minute to open, 206 programs, 405 MB, 5 pictures a second).
14. **A picture says itself when it leaves the card.** "All of it is up" is written on a cloth once and looked at no more, so whatever takes one of its pictures down has to undo it. It hangs on the picture's own `dispose` (`stage.ts → allUp`), not on a list of who wears what: that list was behind, and a home's floor went up at first use, 12.6 MB beside the rest of a frame of the night's film (17.8 MB, 31.12.2026).

Held by `tests/life-fetched.test.ts`, `tests/life-only-what-is-due.test.ts` and `npm run life:phone-gate`. Goes with `life-opens-everywhere` and `life-card-in-portions`.
