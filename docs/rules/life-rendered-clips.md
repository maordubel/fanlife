# LIFE: a few rendered clips, the rest from the live engine (owner, 31.12.2026)

The owner, on the renders of trailer 04: "can we put these in the game too, with no extra load, and use them for transition films?" and then "make one example".

1. A rendered clip is an exception to `life-films-live`, for a great moment of one club: at most four a club. Every other film stays with the engine, because a video does not change when a face, a shirt or a street does.
2. **The player is never in it.** His face, shirt and scarf are his own. A clip shows people of his end and hands over to the live game: its last words are the reason for the next picture.
3. It plays once in a life (`clip:<id>`), only at the age it fits, and never with reduced motion. It can be skipped.
4. It costs nothing until its day: the file is fetched on the matchday it can be due, in the shape of the screen (upright 4:5, wide 16:9), under 160 KB a second. Not here in time, or it does not play: the game goes on without it. The street is not drawn while it plays.
5. The words stand under it in the player's language. The voices are the trailer's.
6. The list is `lib/life/hood/clips.ts`; the glass is `ClipFilm.tsx`. A new clip is shown to the owner first.

First: `drum-ride` (Panathinaikos, from eighteen): two of the end bring the drum, "two entrances… and we meet inside", and the film of the gate is the next picture.

Guard: `tests/life-rendered-clips.test.ts`, `tests/life-films-live.test.ts`.
