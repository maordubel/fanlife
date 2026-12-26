# LIFE · hair grows from the head (owner, 25.12.2026)

"The characters' hair must be put right." A helmet of hair, a step at the forehead and a crown with holes were seen in his screenshots.

1. Under every haircut the skin itself carries painted hair with a hairline of single hairs (`human/hairline.ts`). No shell, no cap. Short hair (Ofir, Barry) is short locks over it, never paint alone.
2. Everybody has a haircut of locks (`human/groom.ts`): each grows from the skin inside the hairline, is combed as his sheet shows, falls by its weight, and never enters the head or the clothes. No bald patch can show.
3. Grey comes with the years (`AGED`), and an old head may have another cut.
4. A phone carries at most 9,100 triangles of it, a computer 15,000. A hat hides what is above its brim.
5. Seen in a dim room too: dark hair keeps its locks where there is little light (`hairMaterial`), never one black shape.
6. Hair is matt (owner, 26.12.2026: "glass shine on many kinds of hair"): roughness 1, no sky and no lamp mirrored, only a wide soft light along the hair in its own colour. The same for the plain bodies' hair (`human/finish.ts`).
7. A curl is a lock that turns, hangs and comes to a point, over a dark coat close to the skin; never a leaf laid on the head. A forehead ends in down, finer than a lock (the eighth picture of `strands.webp`), never in a cut edge.
8. A change of hair is seen in `scripts/life/pose/heads.mjs` at 7, 14, 38 and 55 beside the portraits, and once in the street, before it ships.
9. **Hair comes after the head** (owner, 26.12.2026). One weight on one spring for a head of hair (`human/hairSwing.ts`): it stays behind when he runs, goes on when he stops, hangs when he bows, and settles. A lock takes its share by its length (`free` in `groom.ts`): none at the root, almost none on a crop. It never goes further than `HANG.most`, never flies after a cut, never bares the scalp (`tests/life-hair-swing`, `life-hair-whole`), and is quieter under reduced motion. See it: `heads.mjs --rush 6 --after 0.12`, `--whirl 7`.
10. **Everyone of the cast book has a haircut of their own** (`human/castHair.ts`), read from the plate where there is one. A beard is planted on the face and carries the face's movement (`beardFor`), never a net hung on a chin.

Held by `tests/life-hair-whole.test.ts` and `tests/life-hair-swing.test.ts`.
