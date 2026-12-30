# LIFE — a photograph shows the game's own people (29.12.2026)

The owner (29.12.2026), about the printed things that came in with the held page: "Make designs that speak more of the
language of the game and of our graphics." Dad's photograph was a brown drawing of a man and a boy, while the words over it
said "Dad, young, no moustache, Yaakov beside him, and somebody you do not know"; the street's paper had stick figures.

1. **A picture inside the world is taken in the world.** A photograph, a picture in a paper or on a card is the game's own
   bodies, faces and wardrobe, posed by the game and printed in silver (`scripts/life/pose/photos.mjs`). No silhouettes, no
   stick figures, no drawing by code of somebody the game already has.
2. **It shows what is said over it**: the words are read first, the picture is built from them (`lib/life/photographs.ts`:
   `fence` for the photograph on the sideboard and what falls out of Dad's drawer, `shoulders` for the old photo by the
   door, a big hand on a small shoe, `together` for every picture of his own years).
3. **Black and white**, so nobody's colours are in it and one print serves every club. No real person, no date, no result.
4. **The paper is THE WORKER's**: the band of the town's ink, one large photograph, the headline in the terrace's letters
   (`scripts/life/paperwork/sheet.mjs`). In somebody's hands it is folded across the photograph, under the faces (`frontPage`).
5. Dad without his moustache is his own face with the lip bare (`scripts/life/pose/kobi-young.webp`), for these pictures only.
6. **A chapter about one picture says which one.** Films that are everybody's do not carry the chapter's name, so its row says
   it (`Won.photo` in `triumph.ts`). `view` is the old ground from where they always stood; `shirt` is him, and the shirt.
7. A pale face right under the sun has no features left: turn the photograph's `sun` down, never retouch the face.

Tests: `tests/life-photographs.test.ts`, `tests/life-paperwork.test.ts`.
