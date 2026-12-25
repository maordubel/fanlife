# LIFE: he dresses as he likes, and every thing he wears is one of the game's own (owner, 25.12.2026)

The owner asked for a real wardrobe: club shirts, our shop's designs, street tops, several trousers and several pairs of shoes, bought in the game's store or won on the way.

1. **One catalogue**: `lib/life/hood/closet.ts`. A line is a slot, the first year it was worn, how it comes to him (his from day one, a price, or a chapter) and a cut of the tailor that already dresses the street. There is no second list and no second tailor.
2. **It is sewn, not stuck on.** Trousers and tops are cuts of `human/coat.ts`, shoes are makes of `human/shoes.ts`, hats and bags are pieces of `human/outfit.ts`. A partial outfit names its `parts`, so jeans go on under the season's shirt and the shirt stays the season's.
3. **It recalls the period, never a maker.** The cut, the colours and the years do the work: a zipped track top with a V, a low suede-looking runner, a high basketball pair. Our mark on a shoe is two slanting bars. No registered name, logo, three-stripe or wave mark, star or laurel is drawn, on a tile or on a body, and no word of the game names a brand.
4. **The picture on the tile is the thing itself**, taken off the body the game dresses (`node scripts/life/closet-shots.mjs tiles`). After a change to a cut or a colour the tiles are taken again.
5. **A tap and it is on him.** The changing room (`Dressing.tsx`) shows him as he is dressed this moment; the street behind it stands still, so he is dressed by hand (`stage.dress`) before the picture is taken.
6. **The top is one place.** The season's shirt, the shop's design and a street top take each other's place; his first shirt's own film takes everything else off.
7. **Clothes change nothing in the game**: no price, no result, no talk. Money leaves his pocket only through `stores.commit`.
8. No yellow for Hapoel, and nothing in a rival's colour: every colour goes through `hueOf`.
