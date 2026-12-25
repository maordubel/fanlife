# LIFE · the phone's card holds what is round him (25.12.2026)

The game stopped on the owner's phone. The reports of 24 and 25.12 count 376 pictures on the graphics card when the street opens, 606 to 792 after a few minutes and 1,331 after twenty: every place he had been stayed on the card for the rest of the day, and at the end the phone closes the page.

1. **Nothing stays that he cannot see.** A picture or a shape no drawn thing has used for a while is put down, and goes up again, cut for the device, before the frame that shows it (`lib/life/rush-render/look/cold.ts`). What he has not been near yet does not go up at all.
2. **It is never seen.** What is in the picture goes up at once, what is only near goes up two things a frame, and the look round the street is spread over frames.
3. **A phone whose card gave out before** holds a smaller circle and lets go sooner.
4. New pictures need nothing special: whatever hangs on a material of the street is followed. A picture read by a material's own shader is named in `userData.pictures`.
5. A round that adds places is measured by a walk, not by the first frame: `window.__hoodGl().textures` at the start, after ten places, and back at the start.

Held by `tests/life-cold.test.ts`.
