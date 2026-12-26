# LIFE · the card holds what is round him, under a ceiling (25.12.2026, the ceiling 26.12.2026)

The game stopped on the owner's phone. The reports of 24 and 25.12 count 376 pictures on the graphics card when the street opens, 606 to 792 after a few minutes and 1,331 after twenty: every place he had been stayed on the card for the rest of the day, and at the end the phone closes the page.

1. **Nothing stays that he cannot see.** A picture or a shape no drawn thing has used for a while is put down, and goes up again, cut for the device, before the frame that shows it (`lib/life/rush-render/look/cold.ts`). What he has not been near yet does not go up at all.
2. **It is never seen.** What is in the picture goes up at once, what is only near goes up two things a frame, and the look round the street is spread over frames.
3. **A phone whose card gave out before** holds a smaller circle and lets go sooner.
4. New pictures need nothing special: whatever hangs on a material of the street is followed. A picture read by a material's own shader is named in `userData.pictures`.
5. A round that adds places is measured by a walk, not by the first frame: `window.__hoodGl().textures` at the start, after ten places, and back at the start.

## The ceiling (owner, 25.12.2026: "again there are crashes on the high level; find a solution that lasts, without losing the graphics"; "it must work on every iPhone and Samsung"; "and the computer")

What was round him still had no limit, each picture stayed a second time in the page's memory, and a card given back by the phone was filled with the whole town in one breath: the last step in two of the reports of 25.12.

6. **One ceiling in megabytes for the pictures on the card** (`lib/life/rush-render/look/stream.ts`, `CARD`): 190 on a phone, 120 on one that fell or has little memory, 900 on a computer, 450 on a small one. It is never raised to make a round fit: the round is made lighter.
7. **A picture is as large on the card as it is seen**, with three texels for each pixel. Nothing is lost to the eye, because the card would have read the smaller copy anyway. When a place asks for more than the ceiling, the farthest give first.
8. **Nothing large is kept twice.** The page keeps the small copies of a packed picture and reads the large ones again from the browser's store. One file is one picture, however many surfaces ask for it, and a sheet the game inks once (`inked`) is one sheet for the whole town. A picture painted when needed (`look/painted.ts`) is weighed by `userData.size`: to read its `image` is to paint it.
9. **After a film, and after the phone took the card**, only what is in reach goes up, a few a frame, and the street is drawn when it is there.
10. **No glass that bends light** (`transmission`): three draws the whole street a second time for it, in every frame. `plainGlass` in `look/packed.ts` takes it off every model.
11. High stays High. **"Sorry, we crashed"** (`components/clubs/life/hood/Sorry.tsx`) is the backup, never the answer: one button, back to where he was. A page the phone closed never sends him to the front door.
12. A round that adds pictures is measured on both clubs: `window.__hoodGl().card` says the megabytes, what the place asks for and how much was given up; the black box writes them down.

Held by `tests/life-cold.test.ts`, `tests/life-stream.test.ts`, `tests/life-packed-fallback.test.ts`, `tests/life-sorry.test.ts`.
